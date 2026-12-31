'use strict';
// 跨账号记忆：默认全局互通（懒人模式）；关闭后只有显式、限期、可撤销的列明源会话才进入目标账号检索范围。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { DatabaseSync } = require('node:sqlite');
const inh = require('../scripts/memory-inheritance');
const ck = require('../scripts/ck-memory');
const tmp = fs.mkdtempSync(path.join(__dirname, 'memory-inheritance-fixture-'));
const dataDir = path.join(tmp, 'data');
fs.mkdirSync(dataDir, { recursive: true });
const now = Date.now();
let passed = 0;
function check(name, ok) { assert.ok(ok, name); passed++; console.log('  ok  ' + name); }

const off = new DatabaseSync(path.join(tmp, 'workbuddy.db'));
off.exec('CREATE TABLE sessions(id TEXT PRIMARY KEY, user_id TEXT, title TEXT, deleted_at INTEGER, is_background_automation INTEGER)');
const addOff = off.prepare('INSERT INTO sessions VALUES(?,?,?,?,?)');
for (const [sid, uid, del, auto] of [
  ['a1', 'A', null, 0], ['a2', 'A', null, 0], ['a_del', 'A', now, 0], ['a_auto', 'A', null, 1],
  ['b1', 'B', null, 0], ['b2', 'B', null, 0],
]) addOff.run(sid, uid, sid, del, auto);
off.close();

ck.configure({ dataRoot: tmp, dataDir, log: () => {} });
const db = ck._internal.open();
const insSeg = db.prepare('INSERT INTO seg(sid,seq,ts,role,kind,text,h,dup,last_ts,pri,noise) VALUES(?,?,?,?,?,?,?,?,?,?,?)');
const insFts = db.prepare('INSERT INTO seg_fts(rowid,big) VALUES(?,?)');
for (const [sid, text] of [
  ['a1', 'ABC-991122 账号 A 会话 a1 的尾款记录'],
  ['a2', 'ABC-991122 账号 A 会话 a2 的备份约定'],
  ['b1', 'ABC-991122 账号 B 会话 b1 的私有记录'],
  ['a_del', 'ABC-991122 已删除会话内容'],
  ['a_auto', 'ABC-991122 后台自动化内容'],
]) {
  const info = insSeg.run(sid, 1, now, 'user', 'user', text, 'h_' + sid, 1, now, 1, 0);
  insFts.run(info.lastInsertRowid, ck.bigram(text));
}

function route() {
  const src = fs.readFileSync(path.join(__dirname, '../scripts/daemon.js'), 'utf8').replace(/\r\n/g, '\n');
  const i = src.indexOf("  if (p === '/api/memory-inheritance') {");
  const end = src.indexOf('\n  }\n', i);
  assert(i > 0 && end > i);
  const run = new vm.Script('(async()=>{' + src.slice(i, end + 4) + '})()');
  return (method, body, uid = 'B') => {
    let payload;
    const res = { setHeader() {}, end(t) { payload = t; }, writeHead() {} };
    return run.runInNewContext({
      res, req: { method }, p: '/api/memory-inheritance',
      readBody: async () => body, json: (_, code, obj) => ({ code, body: obj }),
      memoryAuditAccount: async () => ({ uid }), memoryInheritance: inh, DATA_DIR: dataDir,
      listAccounts: () => [{ uid: 'A' }, { uid: 'B' }, { uid: 'C' }],
      sqliteQuery: async (sql, args) => {
        const db = new DatabaseSync(path.join(tmp, 'workbuddy.db'), { readOnly: true });
        try {
          return db.prepare('SELECT id FROM sessions WHERE user_id=? AND deleted_at IS NULL AND COALESCE(is_background_automation,0)=0')
            .all(args[0]);
        } finally { db.close(); }
      },
    }).then(r => Object.assign({}, r.body, { code: r.code }));
  };
}

async function main() {
  const call = route();
  // 默认开启全局互通（长期懒人模式）：所有账号共享同一记忆范围
  check('默认开启全局互通且长期有效', !!inh.globalInfo(dataDir) && inh.globalInfo(dataDir).expiresAt === 0 &&
    inh.inheritedSids(dataDir, 'B', undefined, ['a1', 'a2', 'b1', 'b2']).size === 4);
  const beforeDefault = ck.searchForPrompt('ABC-991122 尾款', { sid: 'b1', max: 10, chars: 4000, gap: true, crossOnly: false });
  check('默认全局互通时账号 B 能召回账号 A 的记忆',
    beforeDefault.items.some(x => /账号 A/.test(x.text)) && beforeDefault.items.some(x => /账号 B/.test(x.text)));

  // 显式关闭全局互通后恢复按账号隔离，再验证按源账号授权
  inh.setGlobal(dataDir, { enabled: false });
  check('显式关闭全局互通后恢复隔离', inh.globalInfo(dataDir) === null &&
    inh.inheritedSids(dataDir, 'B', undefined, ['a1', 'a2', 'b1', 'b2']).size === 0);
  check('默认没有按源账号授权', inh.list(dataDir, 'B').length === 0);
  const before = ck.searchForPrompt('ABC-991122 尾款', { sid: 'b1', max: 10, chars: 4000, gap: true, crossOnly: false });
  check('关闭全局互通且未授权时账号 B 不能召回账号 A 的记忆', before.items.length === 1 && /账号 B/.test(before.items[0].text));

  const g = inh.grant(dataDir, { targetUid: 'B', sourceUid: 'A', sourceSids: ['a1', 'a2', 'a_del'], ttlMs: 3600000 });
  // Windows 的 stat().mode 不反映 POSIX 权限，0600 只在 POSIX 校验。
  const modeOk = process.platform === 'win32' || (fs.statSync(inh.file(dataDir)).mode & 0o777) === 0o600;
  check('创建授权并校验文件存在与权限', g.ok && fs.existsSync(inh.file(dataDir)) && modeOk);
  check('授权不会留下临时文件', !fs.readdirSync(dataDir).some(f => f.includes('.tmp-')));
  const scope = ck._internal.accountScope('b1', { fresh: true });
  check('授权只把列明且有效的源 SID 加入范围', scope.sids.has('a1') && scope.sids.has('a2') && !scope.sids.has('a_del') && !scope.sids.has('a_auto'));
  const after = ck.searchForPrompt('ABC-991122 尾款', { sid: 'b1', max: 10, chars: 4000, gap: true, crossOnly: false });
  check('授权后能召回 A 的会话记忆，且不含已删除/后台内容',
    after.items.some(x => /账号 A/.test(x.text)) && !after.items.some(x => /已删除|后台自动化/.test(x.text)));

  check('API 列出当前账号授权', (await call('GET')).grants.length === 1);
  check('跨账号事实检索也遵循授权', ck._internal.searchFacts('b1', 'ABC-991122', 10, { crossSid: true }).items.length === 0);
  check('不能授权给自己', (() => { try { inh.grant(dataDir, { targetUid: 'B', sourceUid: 'B', sourceSids: ['b1'] }); return false; } catch (_) { return true; } })());
  check('拒绝无效 SID 与超期授权', (() => {
    let bad = false;
    try { inh.grant(dataDir, { targetUid: 'B', sourceUid: 'A', sourceSids: ['../etc'] }); } catch (_) { bad = true; }
    try { inh.grant(dataDir, { targetUid: 'B', sourceUid: 'A', sourceSids: ['a1'], ttlMs: 999 * 86400000 }); return false; } catch (_) {}
    return bad;
  })());
  check('过期授权自动失效', inh.list(dataDir, 'B', now + 7200000).length === 0 && inh.inheritedSids(dataDir, 'B', now + 7200000).size === 0);
  // 恢复有效授权，继续测 API 创建与撤销
  inh.grant(dataDir, { targetUid: 'B', sourceUid: 'A', sourceSids: ['a1', 'a2'] });
  const created = await call('POST', { sourceUid: 'A', sourceSids: ['a1'] });
  check('API 创建授权覆盖旧授权且只保留源账号名下 SID', created.ok && inh.inheritedSids(dataDir, 'B').size === 1 && inh.inheritedSids(dataDir, 'B').has('a1'));
  const rejected = await call('POST', { sourceUid: 'A', sourceSids: ['b1', 'a1'] });
  check('API 丢弃不属于源账号的 SID', rejected.ok && [...inh.inheritedSids(dataDir, 'B')].join(',') === 'a1');
  const badSource = await call('POST', { sourceUid: 'Z' });
  check('API 拒绝不存在的源账号', badSource.code === 400);
  const otherRevoke = inh.revoke(dataDir, rejected.grant.id, 'C');
  check('其他账号不能撤销本账号授权', !otherRevoke.ok && inh.list(dataDir, 'B').length === 1);
  const revoked = await call('POST', { action: 'revoke', id: rejected.grant.id });
  check('API 撤销授权后立刻恢复隔离', revoked.ok && inh.list(dataDir, 'B').length === 0 &&
    !ck.searchForPrompt('ABC-991122 尾款', { sid: 'b1', max: 10, chars: 4000, gap: true, crossOnly: false }).items.some(x => /账号 A/.test(x.text)));
  check('坏授权文件安全降级为空', (() => {
    fs.writeFileSync(inh.file(dataDir), '{broken');
    return inh.list(dataDir, 'B').length === 0;
  })());
  // 全局互通 + 长期有效（懒人模式）
  const g1 = await call('POST', { action: 'global', enabled: true, ttlMs: 0 });
  check('全局互通支持长期有效且默认对所有账号生效', g1.ok && g1.global.expiresAt === 0 &&
    inh.inheritedSids(dataDir, 'B', undefined, ['a1','a2','b1','b2']).size === 4 &&
    inh.inheritedSids(dataDir, 'A', undefined, ['a1','a2','b1','b2']).size === 4);
  check('全局互通让账号 A 也能召回账号 B 的记忆',
    ck.searchForPrompt('ABC-991122 尾款', { sid: 'a1', max: 10, chars: 4000, gap: true, crossOnly: false })
      .items.some(x => /账号 B/.test(x.text)));
  const g2 = await call('POST', { action: 'global', enabled: true, ttlMs: 3600000 });
  check('全局互通支持有期限', g2.ok && g2.global.expiresAt > now && inh.globalInfo(dataDir, now + 7200000) === null);
  const g3 = await call('POST', { action: 'global', enabled: false });
  check('关闭全局互通立即恢复 1v1 隔离', g3.ok && inh.globalInfo(dataDir) === null &&
    inh.load(dataDir).globalOff === true &&
    !ck.searchForPrompt('ABC-991122 尾款', { sid: 'a1', max: 10, chars: 4000, gap: true, crossOnly: false })
      .items.some(x => /账号 B/.test(x.text)));
  const perm = inh.grant(dataDir, { targetUid: 'B', sourceUid: 'A', sourceSids: ['a1'], ttlMs: 0 });
  check('1v1 授权也支持长期有效', perm.grant.expiresAt === 0 && inh.list(dataDir, 'B').length === 1);
  inh.revoke(dataDir, perm.grant.id, 'B');
  await panel();
}

async function panel() {
  const src = fs.readFileSync(path.join(__dirname, '../scripts/inject.js'), 'utf8');
  const i = src.indexOf('async function openInheritance() {');
  const j = src.indexOf('\n', src.indexOf('try { window.__wbsOpenMemoryInheritance = openInheritance; }', i)) + 1;
  assert(i > 0 && j > i);
  const code = src.slice(i, j);
  function node() { return { isConnected:true, style:{}, children:[], textContent:'', value:'', hidden:false, disabled:false,
    appendChild(n){this.children.push(n);}, addEventListener(k,fn){this[k]=fn;}, remove(){this.isConnected=false;},
    focus(){this.focused=true;}, elements:new Map(), querySelector(k){ if(!this.elements.has(k)) this.elements.set(k,node()); return this.elements.get(k); } }; }
  let mask, cancel, calls = [];
  const caCard = node(), panel = node(), entry = node();
  const win = {};
  panel.querySelector = () => mask && mask.isConnected ? mask : null;
  panel.appendChild = e => mask = e;
  function makeApi(state) {
    return async (route, opts) => {
      calls.push({ route, opts: opts || {} });
      if (route === '/api/memory-inheritance' && !(opts && opts.method)) return state;
      if (route === '/api/accounts') return { accounts:[{ uid:'A', nickname:'账号 A' }, { uid:'B', nickname:'账号 B' }] };
      if (route === '/api/memory-inheritance' && opts && opts.method === 'POST') {
        const body = JSON.parse(opts.body);
        if (body.action === 'global') return { ok:true, global: body.enabled ? { enabled:true, expiresAt: body.ttlMs ? Date.now() + body.ttlMs : 0 } : null };
        return { ok:true };
      }
      return { ok:true };
    };
  }
  function boot(state) {
    const api = makeApi(state);
    vm.runInNewContext(code, { panel, caCard, api, window:win,
      document:{ createElement:node, querySelector(){ return entry; } }, applyI18n(){},
      bindPanelLayer(m,f,fn){ cancel=fn; return ()=>{}; } });
  }

  // 场景 1：全局互通关闭（按源账号授权模式）
  boot({ ok:true, currentUid:'B', global:null,
    grants:[{ id:'11111111-2222-3333-4444-555555555555', sourceUid:'A', sourceSids:['a1'], expiresAt:0 }] });
  check('授权入口注册在记忆面板而非上下文体检', typeof win.__wbsOpenMemoryInheritance === 'function' &&
    !caCard.elements.has('#wbs-ca-inherit') && !src.includes('wbs-ca-inherit'));
  await win.__wbsOpenMemoryInheritance();
  const q = sel => mask.querySelector(sel);
  q('#wbs-inherit-source').value = 'A'; q('#wbs-inherit-source').change();
  q('#wbs-inherit-ttl').value = '0';
  q('#wbs-inherit-global-ttl').value = '0';
  check('弹窗分区展示全局互通与按源账号授权', mask.id === 'wbs-inherit-modal' &&
    q('[data-global]').textContent === '已关闭 · 当前按账号隔离' &&
    q('[data-global-toggle]').textContent === '开启全局互通' &&
    q('[data-grants]').children.length === 1 && q('[data-add]').disabled === false);
  check('按源账号授权列表用账号昵称展示', q('[data-grants]').children[0].children[0].textContent === '账号 A · 1 个会话 · 长期有效');
  await q('[data-global-toggle]').click();
  const globalCall = calls.find(c => c.route === '/api/memory-inheritance' && c.opts.method === 'POST' &&
    JSON.parse(c.opts.body).action === 'global');
  check('全局互通按钮提交开启与长期有效参数', !!globalCall && JSON.parse(globalCall.opts.body).enabled === true &&
    JSON.parse(globalCall.opts.body).ttlMs === 0);
  await q('[data-add]').click();
  const added = calls.find(c => c.route === '/api/memory-inheritance' && c.opts.method === 'POST' &&
    JSON.parse(c.opts.body).sourceUid === 'A');
  check('1v1 授权支持长期有效', !!added && JSON.parse(added.opts.body).ttlMs === 0);
  q('[data-grants]').children[0].children[1].click();
  await new Promise(r => setImmediate(r));
  const revoked = calls.find(c => c.route === '/api/memory-inheritance' && c.opts.method === 'POST' && JSON.parse(c.opts.body).action === 'revoke');
  check('撤销按钮提交授权编号', !!revoked && JSON.parse(revoked.opts.body).id === '11111111-2222-3333-4444-555555555555');
  cancel();
  check('关闭弹窗恢复记忆页入口焦点', !mask.isConnected && entry.focused === true);

  // 场景 2：全局互通开启（默认状态，长期有效）
  calls = [];
  boot({ ok:true, currentUid:'B', global:{ enabled:true, expiresAt:0 }, grants:[] });
  await win.__wbsOpenMemoryInheritance();
  const q2 = sel => mask.querySelector(sel);
  check('全局开启时显示状态并禁用有效期选择', q2('[data-global]').textContent === '已开启 · 长期有效' &&
    q2('[data-global-toggle]').textContent === '关闭全局互通' &&
    q2('#wbs-inherit-global-ttl').disabled === true);
  await q2('[data-global-toggle]').click();
  const offCall = calls.find(c => c.route === '/api/memory-inheritance' && c.opts.method === 'POST' &&
    JSON.parse(c.opts.body).action === 'global');
  check('全局开启时可一键关闭并恢复隔离', !!offCall && JSON.parse(offCall.opts.body).enabled === false);
  cancel();
}

main().then(() => console.log(`==== test-memory-inheritance: ${passed} passed, 0 failed ====`))
  .catch(e => { console.error(e); process.exitCode = 1; })
  .finally(() => {
    // Windows 上 SQLite 句柄释放有延迟，删临时目录可能 EBUSY/EPERM；
    // 清理失败不能掩盖真实测试结论，重试一次后静默放弃残留目录。
    for (let i = 0; i < 2; i++) {
      try { fs.rmSync(tmp, { recursive: true, force: true }); break; }
      catch (_) {}
    }
  });
