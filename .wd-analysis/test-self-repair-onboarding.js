'use strict';
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const caps = require(path.join(ROOT, 'scripts', 'profiles')).getProfile('workbuddy-cn').capabilities;
const readScripts = (n) => fs.readFileSync(path.join(ROOT, 'scripts', n), 'utf8');

let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); process.exitCode = 1; }
}
const tick = () => new Promise((r) => setImmediate(r));
async function waitFor(fn, ms = 4000) {
  const end = Date.now() + ms;
  while (!fn() && Date.now() < end) await tick();
  return fn();
}

// 故意把 plugin-self-repair 放在服务端数组最后一位，验证前端确实默认置顶
const tasks = [
  { id: 'task-other-1', name: '其他自动化甲', description: '普通任务', schemaVersion: 3, enabled: true, compatible: true, manualRunnable: true, trigger: { type: 'manual', types: ['manual'] }, schedule: { type: 'manual' }, steps: [] },
  { id: 'daily-account-checkin', name: '循环账号静默签到', description: '签到', schemaVersion: 3, enabled: false, compatible: true, manualRunnable: false, builtinManaged: true, trigger: { type: 'clientLoaded', types: ['clientLoaded'] }, schedule: { type: 'interval', minutes: 60 }, steps: [] },
  { id: 'mu0mg334-rate-limit-auto-switch', name: '限流换号', description: '隐藏项', schemaVersion: 3, enabled: true, compatible: true, manualRunnable: false, trigger: { type: 'pageReady', types: ['pageReady'] }, schedule: { type: 'manual' }, steps: [] },
  { id: 'plugin-self-repair', name: '插件健康自检与 Agent 修复引导', description: '巡检与引导', schemaVersion: 3, enabled: true, compatible: true, manualRunnable: false, builtinManaged: true, trigger: { type: 'panelOpened', types: ['panelOpened'] }, schedule: { type: 'interval', minutes: 30 }, steps: [] },
];

async function mountEnv(opts = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => errors.push(e.message.slice(0, 160)));
  const dom = new JSDOM('<html><head></head><body></body></html>', {
    url: 'https://panel.invalid/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc,
  });
  const w = dom.window;
  w.fetch = async (url) => {
    const route = new URL(url, w.location.href).pathname;
    let data = { ok: true };
    if (route === '/api/automations') data = { ok: true, tasks: tasks.slice(), runs: [] };
    else if (route === '/api/automations/agent-info') data = { ok: true, examples: [] };
    else if (route === '/api/official-automations') data = { ok: true, official: { supported: false, items: [] }, conflicts: [] };
    return { ok: true, json: async () => data, text: async () => JSON.stringify(data) };
  };
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
  w.__wbsPanelOpen = true;
  w.localStorage.setItem('workdaddy.ui.language', 'zh');
  w.localStorage.setItem('workdaddy.ui.panelSize', '630x620');
  if (opts.preSeen) w.localStorage.setItem('wbs.selfRepairIntro.seen.v1', '1');
  if (opts.rememberAutomations) w.localStorage.setItem('wbs-panel-tab-workbuddy-cn', 'automations');

  w.eval(readScripts('toast-runtime.js'));
  w.eval(readScripts('workbuddy-compat.js'));
  const calls = { show: [], dismiss: [] };
  const tr = w.__wbsToastRuntime;
  const origShow = tr.show.bind(tr), origDismiss = tr.dismiss.bind(tr);
  tr.show = (o) => { calls.show.push(o); return origShow(o); };
  tr.dismiss = (id) => { calls.dismiss.push(id); return origDismiss(id); };

  const code = readScripts('inject.js')
    .replaceAll('__WBS_API__', 'https://panel.invalid')
    .replaceAll('__WBS_CAPS__', JSON.stringify(caps))
    .replaceAll('__WBS_DIAGNOSTICS_ENABLED__', 'false')
    .replaceAll('__WBS_PLATFORM__', '"darwin"')
    .replaceAll('__WBS_PROFILE__', 'workbuddy-cn');
  w.eval(code);
  await waitFor(() => w.document.querySelector('.wbs-tab[data-tab="automations"]') && w.document.querySelector('.wbs-card.cur, .wbs-pane.active'));
  return { dom, w, $: (s) => w.document.querySelector(s), $$: (s) => [...w.document.querySelectorAll(s)], calls, errors };
}

(async () => {
  // A. 首次流程：红点 + 脚本提醒 -> 首次点进自动化 tab -> 清红点、撤 toast、出横幅、排第一
  const env = await mountEnv();
  const autoTab = env.$('.wbs-tab[data-tab="automations"]');
  ok(autoTab.classList.contains('wbs-tab-dot'), '未进过自动化页：自动化 tab 默认带小提示点 wbs-tab-dot');
  ok(env.calls.show.some((c) => c && c.id === 'wbs-self-repair-guide-toast' && /Agent 插件自动修复/.test(c.message)), '未进过自动化页：脚本弹一次带固定 id 的新功能提醒 toast');

  autoTab.click();
  await waitFor(() => env.$('#wbs-auto-list .wbs-auto-row[data-task-id="plugin-self-repair"]'));
  ok(!autoTab.classList.contains('wbs-tab-dot'), '首次进入自动化页后：tab 小提示点立即取消');
  ok(env.calls.dismiss.includes('wbs-self-repair-guide-toast'), '首次进入自动化页后：调用 toastRuntime.dismiss 取消脚本提醒');
  ok(env.w.localStorage.getItem('wbs.selfRepairIntro.seen.v1') === '1', '首次进入后已持久化已读标记到 localStorage');

  const banner = env.$('#wbs-self-repair-intro');
  ok(!!banner && banner.textContent.includes('新功能：Agent 插件自动修复'), '首次进入时页面内出现醒目的新功能横幅');
  ok(banner && banner.nextElementSibling && banner.nextElementSibling.id === 'wbs-auto-list', '横幅位于任务列表上方且不依赖列表 innerHTML 渲染');
  const firstRow = env.$('#wbs-auto-list .wbs-auto-row');
  ok(firstRow && firstRow.getAttribute('data-task-id') === 'plugin-self-repair', '列表第一位默认就是 Agent 自动修复任务（覆盖后端原顺序）');

  // 等一轮列表重绘，横幅仍在
  await new Promise((r) => setTimeout(r, 150));
  ok(env.$('#wbs-self-repair-intro') === banner, '横幅不被任务列表刷新冲掉');

  // 立即体验按钮 -> 打开自查修复确认弹窗（不自动发消息）
  banner.querySelector('[data-sr-intro-run]').click();
  ok(!!env.$('#wbs-auto-self-repair-mask') && !env.$('#wbs-self-repair-intro'), '点横幅「立即体验」关闭横幅并打开自查修复确认弹窗');
  const modalCancel = env.$('#wbs-auto-self-repair-mask [data-auto-close]');
  if (modalCancel) modalCancel.click();
  await tick();
  ok(!env.$('#wbs-auto-self-repair-mask'), '确认弹窗可正常取消关闭');

  // 切走再切回：横幅不重复弹出
  env.$('.wbs-tab[data-tab="account"]').click();
  await tick();
  env.$('.wbs-tab[data-tab="automations"]').click();
  await tick();
  ok(!env.$('#wbs-self-repair-intro') && !autoTab.classList.contains('wbs-tab-dot'), '切走再切回自动化页：不重复弹首次横幅，红点仍关闭');

  // 关掉面板停在自动化页再重开（restorePanelTab 不重复走 switchTab 的分支）也不再提醒
  const closeBtn = env.$('.wbs-btn-close');
  if (closeBtn) closeBtn.click();
  await tick();
  const fab = env.$('.wbs-fab');
  if (fab) fab.click();
  await new Promise((r) => setTimeout(r, 200));
  ok(!autoTab.classList.contains('wbs-tab-dot') && !env.$('#wbs-self-repair-intro'), '关面板停在自动化页后重开面板：也不重复红点或横幅');

  // B. 记忆页直接落在自动化页（首次未读）：setOpen 钩子同样能触发首次引导并清理提醒
  const env2 = await mountEnv({ rememberAutomations: true });
  await waitFor(() => env2.$('#wbs-self-repair-intro'));
  ok(env2.w.localStorage.getItem('wbs.selfRepairIntro.seen.v1') === '1' && !!env2.$('#wbs-self-repair-intro') && !env2.$('.wbs-tab[data-tab="automations"]').classList.contains('wbs-tab-dot'), '重开面板直接恢复在自动化 tab（未读过）时同样触发首次横幅并清除红点');

  // C. 已读老用户/重启后：完全干净，只保留置首
  const env3 = await mountEnv({ preSeen: true, rememberAutomations: true });
  await waitFor(() => env3.$('#wbs-auto-list .wbs-auto-row'));
  ok(!env3.$('.wbs-tab[data-tab="automations"]').classList.contains('wbs-tab-dot') && !env3.calls.show.some((c) => c && c.id === 'wbs-self-repair-guide-toast'), '已读用户再次加载：不挂 tab 红点也不弹脚本提醒');
  ok(!env3.$('#wbs-self-repair-intro') && env3.$('#wbs-auto-list .wbs-auto-row').getAttribute('data-task-id') === 'plugin-self-repair', '已读用户进入自动化页：不再弹首次横幅，但 Agent 修复任务仍默认置首');

  // D. 静态构建与 CSS 纪律
  const built = fs.readFileSync(path.join(ROOT, 'scripts/inject.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'panel-src/ui/20-shell-automation.css'), 'utf8');
  const cssLines = css.split(/\r?\n/).filter((l) => l.includes('.wbs-self-repair-'));
  ok(built.includes('wbs.selfRepairIntro.seen.v1') && built.includes('wbs-self-repair-intro'), 'inject.js 已包含新引导代码与横幅');
  ok(cssLines.length > 5 && cssLines.every((l) => l.trimEnd().endsWith('}') && !l.includes("'") && !l.includes('\\')), '新增横幅 CSS 全部符合构建器单行无单引号/反斜杠约束');

  console.log('test-self-repair-onboarding: ' + pass + ' passed, ' + failed + ' failed');
  env.dom.window.close(); env2.dom.window.close(); env3.dom.window.close();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
