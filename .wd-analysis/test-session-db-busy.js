const fs = require('fs');
const os = require('os');
const path = require('path');
const { createSessionDb, isSqliteBusyError, normalizeBusyTimeoutMs } = require('../scripts/session-db.js');

let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); process.exitCode = 1; }
}

(async () => {
  ok(normalizeBusyTimeoutMs(undefined) === 250, '默认 busy_timeout 为 250ms（避免同步阻塞事件循环过久）');
  ok(normalizeBusyTimeoutMs(350) === 350 && normalizeBusyTimeoutMs(99999) === 30000 && normalizeBusyTimeoutMs(-5) === 250, 'busyTimeoutMs 自定义值与上下界归一化');
  ok(isSqliteBusyError(new Error('database is locked')) && isSqliteBusyError({ code: 'SQLITE_BUSY', message: 'x' }), '识别 busy/locked 错误');
  ok(!isSqliteBusyError(new Error('table has no column named busy_col')) && !isSqliteBusyError(new Error('syntax error')), '不误判列名含 busy 等非锁错误');

  // [B] mock node:sqlite 驱动：验证 pragma、重试次数、非 busy 不重试、句柄关闭
  function makeMockModule(plan) {
    const calls = { open: 0, close: 0, pragmas: [], attempts: 0, rollbacks: 0, commits: 0 };
    class FakeDb {
      constructor() { calls.open++; }
      exec(sql) {
        if (/^PRAGMA busy_timeout/.test(sql)) calls.pragmas.push(sql);
        if (sql === 'ROLLBACK') calls.rollbacks++;
        if (sql === 'COMMIT') calls.commits++;
      }
      prepare(sql) {
        return {
          all: () => [{ ok: 1 }],
          run: () => {
            calls.attempts++;
            const step = plan.shift();
            if (step instanceof Error) throw step;
            return step || { changes: 1, lastInsertRowid: 1 };
          },
        };
      }
      close() { calls.close++; }
    }
    return { module: { DatabaseSync: FakeDb }, calls };
  }

  {
    const m = makeMockModule([]);
    const db = createSessionDb({ dbPath: '/tmp/mock.db', nodeSqlite: m.module, busyTimeoutMs: 1500 });
    await db.all('SELECT 1');
    await db.run('UPDATE t SET a = ?', [1]);
    await db.transaction([{ sql: 'INSERT INTO t VALUES (?)', params: [2] }]);
    ok(m.calls.pragmas.filter((s) => s === 'PRAGMA busy_timeout = 1500').length === 3, 'all / run / transaction 连接都设置 busy_timeout');
    ok(m.calls.close === m.calls.open && m.calls.open === 3, '每次打开的句柄都正常关闭');
  }
  {
    const m = makeMockModule([new Error('database is locked'), Object.assign(new Error('busy'), { code: 'SQLITE_BUSY' }), { changes: 1, lastInsertRowid: 9 }]);
    const db = createSessionDb({ dbPath: '/tmp/mock.db', nodeSqlite: m.module, writeAttempts: 4, backoffBaseMs: 0 });
    const r = await db.run('UPDATE t SET a = 1');
    ok(r.changes === 1 && m.calls.attempts === 3, '连续两次 SQLITE_BUSY 后第三次写入成功');
    ok(m.calls.close === m.calls.open, '重试过程中失败句柄也已关闭');
  }
  {
    const m = makeMockModule([new Error('no such table: t')]);
    const db = createSessionDb({ dbPath: '/tmp/mock.db', nodeSqlite: m.module, writeAttempts: 4, backoffBaseMs: 0 });
    let err = '';
    try { await db.run('UPDATE t SET a = 1'); } catch (e) { err = e.message; }
    ok(m.calls.attempts === 1 && err.indexOf('sqlite 写入失败') === 0 && err.indexOf('no such table') > 0, '非 busy 错误不进入重试且保留原始原因');
  }
  {
    const m = makeMockModule([new Error('database is locked'), new Error('database is locked'), new Error('database is locked'), new Error('x')]);
    const db = createSessionDb({ dbPath: '/tmp/mock.db', nodeSqlite: m.module, writeAttempts: 3, backoffBaseMs: 0 });
    let err = '';
    try { await db.run('UPDATE t SET a = 1'); } catch (e) { err = e.message; }
    ok(m.calls.attempts === 3 && /^sqlite 写入失败:/.test(err), '持续锁竞争严格受 writeAttempts 上限约束');
  }
  {
    const m = makeMockModule([new Error('database is locked'), { changes: 1, lastInsertRowid: 5 }]);
    const db = createSessionDb({ dbPath: '/tmp/mock.db', nodeSqlite: m.module, writeAttempts: 3, backoffBaseMs: 0 });
    const r = await db.transaction([{ sql: 'INSERT INTO t VALUES (?)', params: [1] }]);
    ok(m.calls.rollbacks === 1 && m.calls.commits === 1 && r.length === 1 && r[0].changes === 1, '事务撞 busy 后回滚旧事务并重试成功');
  }
  {
    const m = makeMockModule([new Error('constraint failed')]);
    const db = createSessionDb({ dbPath: '/tmp/mock.db', nodeSqlite: m.module, writeAttempts: 4, backoffBaseMs: 0 });
    let err = '';
    try { await db.transaction([{ sql: 'INSERT INTO t VALUES (?)', params: [1] }]); } catch (e) { err = e.message; }
    ok(m.calls.attempts === 1 && m.calls.rollbacks === 1 && /^sqlite 事务失败:/.test(err), '事务非 busy 错误回滚且不重试');
  }

  // [C] 真实 node:sqlite 锁争用行为级验证
  const sqlite = require('node:sqlite');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-sdb-busy-'));
  const dbFile = path.join(tmp, 'sessions.db');
  let locker = null;
  try {
    locker = new sqlite.DatabaseSync(dbFile);
    locker.exec('CREATE TABLE t (v TEXT)');
    locker.exec('BEGIN IMMEDIATE');
    locker.prepare('INSERT INTO t VALUES (?)').run('in-tx');
    const sdb = createSessionDb({ dbPath: dbFile, busyTimeoutMs: 250, writeAttempts: 2, backoffBaseMs: 20 });

    let lockedErr = '';
    try { await sdb.run('INSERT INTO t VALUES (?)', ['blocked']); } catch (e) { lockedErr = e.message; }
    ok(/sqlite 写入失败/.test(lockedErr), '真实写锁持有时，超出 busy_timeout 与重试后明确报错');
    locker.exec('ROLLBACK');
    locker.exec('BEGIN IMMEDIATE');
    locker.prepare('INSERT INTO t VALUES (?)').run('in-tx2');

    const sdbWait = createSessionDb({ dbPath: dbFile, busyTimeoutMs: 150, writeAttempts: 6, backoffBaseMs: 80 });
    const pending = sdbWait.run('INSERT INTO t VALUES (?)', ['after-release']);
    let commitOk = false;
    setTimeout(() => { try { locker.exec('COMMIT'); commitOk = true; } catch (_) {} }, 450);
    const res = await pending;
    const rows = await sdbWait.all('SELECT v FROM t ORDER BY v');
    ok(commitOk && res.changes === 1 && rows.map((r) => r.v).join(',') === 'after-release,in-tx2', '跨多轮重试期间事件循环正常调度外部解锁回调，随后写入成功且不脏写');
  } finally {
    if (locker) { try { locker.close(); } catch (_) {} }
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  }

  console.log('test-session-db-busy: ' + pass + ' passed, ' + failed + ' failed');
})().catch((e) => { console.error(e); process.exit(1); });
