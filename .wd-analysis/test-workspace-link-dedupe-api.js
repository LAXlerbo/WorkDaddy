'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('node:assert/strict');
let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); process.exitCode = 1; }
}
const root = path.join(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const daemon = read('scripts/daemon.js').replace(/\r\n/g, '\n');
const panel = read('panel-src/js/06-sessions-cloud.js');
const built = read('scripts/inject.js');
const macSh = read('scripts/build-mac-dmg.sh');

const marker = "  if (req.method === 'POST' && p === '/api/sessions/dedupe-workspace-links') {";
const s = daemon.indexOf(marker);
assert.ok(s > 0, 'route exists');
const e = daemon.indexOf("\n  if (req.method === ", s + 10);
const routeSrc = daemon.slice(s, e);
function makeCtx(overrides = {}) {
  const calls = [];
  const ctx = Object.assign({
    req: { method: 'POST' }, p: '/api/sessions/dedupe-workspace-links', res: {},
    readBody: () => Promise.resolve({}),
    json: (res, status, data) => { calls.push({ status, data }); return data; },
    workspaceLinkMode: () => 'link',
    detectWorkspaceLinkSupport: () => true,
    readAutoCopyConfig: () => ({ sessions: { L1: { members: [{ uid: 'u1', id: 'aaaaaa0000000001' }, { uid: 'u2', id: 'bbbbbb0000000002' }, { uid: 'u2', id: 'bbbbbb0000000002' }] } } }),
    dedupeWorkspaceLinks: (opts) => { calls.push({ dedupeOpts: opts }); return Promise.resolve({ ok: true, dryRun: opts.dryRun, matched: 3, linked: opts.dryRun ? 0 : 3, linkedBytes: 300, groups: opts.groups.length }); },
    PROFILE: { dataRoot: '/data' }, DATA_DIR: '/data',
    WORKSPACE_LINK_EXCLUDE: /modify_backup/, WORKSPACE_LINK_FREEZE_MS: 300000,
    log: () => {},
  }, overrides);
  const body = routeSrc.slice(routeSrc.indexOf('{') + 1, routeSrc.lastIndexOf('}'));
  vm.runInNewContext('this.handle = function() {' + body + '};', ctx);
  return { ctx, calls };
}

(async () => {
  ok(daemon.includes("require('./workspace-link-dedupe.js')") && macSh.includes('workspace-link-dedupe.js'),
    'daemon 与 macOS 打包白名单均登记新模块');
  let h = makeCtx({ workspaceLinkMode: () => 'copy' });
  let r = await h.ctx.handle();
  ok(r.ok === false && h.calls[0].status === 409 && /workspaceLinkMode=copy/.test(r.error),
    'workspaceLinkMode=copy 时拒绝回填并说明原因');
  h = makeCtx({ detectWorkspaceLinkSupport: () => false });
  r = await h.ctx.handle();
  ok(r.ok === false && h.calls[0].status === 409 && r.linkSupport === false,
    '当前卷不支持硬链接时拒绝回填');
  h = makeCtx();
  r = await h.ctx.handle();
  const dry = h.calls.find(c => c.dedupeOpts);
  ok(r.ok === true && dry.dedupeOpts.dryRun === true && dry.dedupeOpts.groups.length === 1 &&
    dry.dedupeOpts.groups[0].length === 2,
    '默认 dryRun 预览，按 lineage 去重配对同源副本');
  h = makeCtx({ readBody: () => Promise.resolve({ dryRun: false, maxFiles: 99999 }) });
  r = await h.ctx.handle();
  const apply = h.calls.find(c => c.dedupeOpts);
  ok(r.linked === 3 && apply.dedupeOpts.dryRun === false && apply.dedupeOpts.maxFiles === 5000,
    '确认执行回填并限制单次 maxFiles 上限');
  h = makeCtx({ readBody: () => Promise.resolve({ dryRun: true, includeList: true, listLimit: 99999 }) });
  r = await h.ctx.handle();
  const listOpts = h.calls.find(c => c.dedupeOpts);
  ok(listOpts.dedupeOpts.includeList === true && listOpts.dedupeOpts.listLimit === 5000,
    'API 透传 includeList 并限制明细条数上限');
  ok(panel.includes('includeList: true') && panel.includes('allRows.slice(0, 120)') &&
    panel.includes('data-wd-dedupe-export') && panel.includes('仅展示前'),
    '弹窗仅渲染前 120 条并支持导出完整 CSV，避免清单过大');

  ok(panel.includes('data-guide-act="dedupe-links"') && panel.includes('/api/sessions/dedupe-workspace-links') &&
    panel.includes('dryRun: true') && panel.includes('dryRun: false') && built.includes('data-guide-act="dedupe-links"'),
    '会话页提供预览 + 确认两阶段入口，且构建产物一致');

  console.log('test-workspace-link-dedupe-api: ' + pass + ' passed, ' + failed + ' failed');
  if (failed) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
