'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('node:assert/strict');
const { dedupeWorkspaceLinks, DEFAULT_FREEZE_MS } = require('../scripts/workspace-link-dedupe.js');

let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); process.exitCode = 1; }
}
const SID_A = 'aaaaaa0000000001';
const SID_B = 'bbbbbb0000000002';
const SID_C = 'cccccc0000000003';
const OLD = Date.now() - 30 * 60 * 1000;

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-link-dedupe-'));
  try {
    const root = path.join(tmp, 'workspace', 'sessions');
    const dirA = path.join(root, SID_A), dirB = path.join(root, SID_B), dirC = path.join(root, SID_C);
    for (const d of [dirA, dirB, dirC]) fs.mkdirSync(path.join(d, 'nested'), { recursive: true });
    fs.mkdirSync(path.join(dirA, 'modify_backup'), { recursive: true });
    fs.mkdirSync(path.join(dirB, 'modify_backup'), { recursive: true });
    fs.writeFileSync(path.join(dirA, 'frozen.bin'), 'same-frozen-content');
    fs.writeFileSync(path.join(dirB, 'frozen.bin'), 'same-frozen-content');
    fs.writeFileSync(path.join(dirA, 'nested', 'same.bin'), 'nested-same');
    fs.writeFileSync(path.join(dirB, 'nested', 'same.bin'), 'nested-same');
    fs.writeFileSync(path.join(dirA, 'modify_backup', 'live.bin'), 'backup-same');
    fs.writeFileSync(path.join(dirB, 'modify_backup', 'live.bin'), 'backup-same');
    fs.writeFileSync(path.join(dirA, 'recent.bin'), 'recent-same');
    fs.writeFileSync(path.join(dirB, 'recent.bin'), 'recent-same');
    fs.writeFileSync(path.join(dirA, 'diff.bin'), 'AAAA-different');
    fs.writeFileSync(path.join(dirB, 'diff.bin'), 'BBBB-different');
    fs.writeFileSync(path.join(dirB, 'target-only.bin'), 'keep-me');
    fs.writeFileSync(path.join(dirC, 'frozen.bin'), 'same-frozen-content');
    for (const d of [dirA, dirB, dirC]) {
      for (const rel of ['frozen.bin', 'nested/same.bin', 'modify_backup/live.bin', 'diff.bin']) {
        const t = path.join(d, rel);
        if (fs.existsSync(t)) fs.utimesSync(t, new Date(OLD), new Date(OLD));
      }
    }

    const preview = await dedupeWorkspaceLinks({ wbHome: tmp, groups: [[SID_A, SID_B]], dryRun: true, now: Date.now() });
    ok(preview.matched === 2 && preview.linked === 0 && preview.linkedBytes === 'same-frozen-content'.length + 'nested-same'.length &&
      fs.lstatSync(path.join(dirB, 'frozen.bin')).nlink === 1,
      'dryRun 预览匹配数与可省字节，但不改写文件');

    const applied = await dedupeWorkspaceLinks({ wbHome: tmp, groups: [[SID_A, SID_B]], dryRun: false, now: Date.now() });
    ok(applied.linked === 2 && applied.failed === 0 &&
      fs.lstatSync(path.join(dirA, 'frozen.bin')).nlink === 2 &&
      fs.lstatSync(path.join(dirB, 'frozen.bin')).nlink === 2 &&
      fs.lstatSync(path.join(dirA, 'nested', 'same.bin')).ino === fs.lstatSync(path.join(dirB, 'nested', 'same.bin')).ino,
      '冻结且同内容文件回填为同 inode 硬链接，内容保持可读');

    ok(fs.readFileSync(path.join(dirB, 'frozen.bin'), 'utf8') === 'same-frozen-content' &&
      fs.readFileSync(path.join(dirB, 'target-only.bin'), 'utf8') === 'keep-me' &&
      fs.lstatSync(path.join(dirB, 'modify_backup', 'live.bin')).nlink === 1 &&
      fs.lstatSync(path.join(dirB, 'recent.bin')).nlink === 1 &&
      fs.lstatSync(path.join(dirB, 'diff.bin')).nlink === 1,
      '保留目标独有文件，跳过活目录、近期文件与内容不同文件');

    const again = await dedupeWorkspaceLinks({ wbHome: tmp, groups: [[SID_A, SID_B]], dryRun: false, now: Date.now() });
    ok(again.matched === 0 && again.linked === 0, '重复执行幂等，已硬链接文件不再重复处理');

    const three = await dedupeWorkspaceLinks({ wbHome: tmp, groups: [[SID_A, SID_B, SID_C]], dryRun: false, now: Date.now() });
    ok(three.linked === 1 && fs.lstatSync(path.join(dirC, 'frozen.bin')).nlink === 3,
      '三份同源副本全部归并到同一 inode');

    // 新增一组未链接重复：验证已硬链接对不消耗 maxFiles 额度，扫描能继续向后推进。
    fs.writeFileSync(path.join(dirA, 'tail.bin'), 'tail-same');
    fs.writeFileSync(path.join(dirC, 'tail.bin'), 'tail-same');
    fs.utimesSync(path.join(dirA, 'tail.bin'), new Date(OLD), new Date(OLD));
    fs.utimesSync(path.join(dirC, 'tail.bin'), new Date(OLD), new Date(OLD));
    const capped = await dedupeWorkspaceLinks({ wbHome: tmp, groups: [[SID_A, SID_C]], dryRun: true, maxFiles: 1, now: Date.now() });
    ok(capped.scanned === 1 && capped.matched === 1 && capped.alreadyLinked >= 1 && capped.truncated,
      '已硬链接对不消耗 maxFiles 额度，能继续扫到后续重复文件');

    const entryCapped = await dedupeWorkspaceLinks({ wbHome: tmp, groups: [[SID_A, SID_C]], dryRun: true, maxEntries: 1, now: Date.now() });
    ok(entryCapped.checked === 1 && entryCapped.scanned === 0 && entryCapped.truncated,
      'maxEntries 限制 lstat 遍历总量并标记 truncated');

    const mockStatFs = { promises: {
      ...fs.promises,
      lstat: async (p) => {
        const st = await fs.promises.lstat(p);
        return String(p).includes(SID_C) ? Object.assign(Object.create(Object.getPrototypeOf(st)), st, { dev: st.dev + 1 }) : st;
      },
    } };
    const crossDev = await dedupeWorkspaceLinks({ wbHome: tmp, groups: [[SID_A, SID_C]], dryRun: true, fsMod: mockStatFs, now: Date.now() });
    ok(crossDev.matched === 0 && crossDev.skipped > 0 &&
      (crossDev.skipReasons['cross-device'] || 0) > 0, '跨卷文件被严格跳过，不建立硬链接，并记录跳过原因');

    ok(DEFAULT_FREEZE_MS === 5 * 60 * 1000, '默认冻结冷却统一为 5 分钟');

    const sixMinAgo = Date.now() - 6 * 60 * 1000;
    fs.writeFileSync(path.join(dirA, 'sixmin.bin'), 'sixmin-same');
    fs.writeFileSync(path.join(dirC, 'sixmin.bin'), 'sixmin-same');
    fs.utimesSync(path.join(dirA, 'sixmin.bin'), new Date(sixMinAgo), new Date(sixMinAgo));
    fs.utimesSync(path.join(dirC, 'sixmin.bin'), new Date(sixMinAgo), new Date(sixMinAgo));
    const fiveMin = await dedupeWorkspaceLinks({ wbHome: tmp, groups: [[SID_A, SID_C]], dryRun: true, now: Date.now() });
    ok(fiveMin.matched >= 2 && !fiveMin.skipReasons['not-frozen'],
      '6 分钟前冻结的文件在 5 分钟阈值下进入硬链接候选');

    const plain = await dedupeWorkspaceLinks({ wbHome: tmp, groups: [[SID_A, SID_B]], dryRun: true, now: Date.now() });
    ok(!Object.hasOwn(plain, 'list'), '默认预览不返回明细，避免大响应');

    const withList = await dedupeWorkspaceLinks({ wbHome: tmp, groups: [[SID_A, SID_C]], dryRun: true, includeList: true, now: Date.now() });
    ok(Array.isArray(withList.list) && withList.list.length === withList.matched &&
      withList.list.every(r => r.rel && r.srcPath && r.dstPath && Number.isFinite(r.size)) &&
      withList.listTruncated === false,
      'includeList 返回与匹配数一致的待处理文件明细');

    const cappedList = await dedupeWorkspaceLinks({ wbHome: tmp, groups: [[SID_A, SID_C]], dryRun: true, includeList: true, listLimit: 1, now: Date.now() });
    ok(cappedList.list.length === 1 && cappedList.listTruncated === true,
      'listLimit 限制明细条数并标记 listTruncated');

    console.log('test-workspace-link-dedupe: ' + pass + ' passed, ' + failed + ' failed');
    if (failed) process.exit(1);
  } finally {
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  }
})().catch(e => { console.error(e); process.exit(1); });
