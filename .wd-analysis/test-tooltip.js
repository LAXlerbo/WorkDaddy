'use strict';
// 原生 title 悬浮提示守卫（2026-12-29）：停用全局自定义 title 劫持浮层后，纯文本提示只走系统原生 title。
// jsdom 是可选测试依赖：缺失时整体跳过（与 test-gateway-health.js 同口径），不算发版失败。
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require('jsdom')); }
catch (e) {
  console.log('⊘ 未安装 jsdom，本套件整体跳过（可选依赖，不算失败）。');
  console.log('\n结果：0 通过 / 0 失败（已跳过）');
  process.exit(0);
}
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
let pass = 0, fail = 0;
function ok(cond, msg, extra) { if (cond) { pass++; } else { fail++; console.log('  FAIL', msg, extra === undefined ? '' : extra); } }

const read = name => fs.readFileSync(path.join(__dirname, '../scripts', name), 'utf8');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push(e.message.slice(0, 200)));
const dom = new JSDOM('<html><head></head><body></body></html>', { url: 'https://panel.invalid/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
const w = dom.window;
const $ = s => w.document.querySelector(s);
const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
const accounts = [{ uid: 'alpha', nickname: 'Work', credits: 850, checkin: { ok: true } }];
w.fetch = async (url, opts = {}) => {
  const route = new URL(url, w.location.href).pathname;
  let data = { ok: true };
  if (route === '/api/accounts') data = { ok: true, current: accounts[0], accounts };
  if (route === '/api/credits') data = { ok: true, credits: 850, segments: [{ remaining: 850, expiresAt: Date.now() + 3600000 }] };
  if (route === '/api/growth/today-active') data = { ok: true, date: today, is_active: true };
  if (route === '/api/growth/streak') data.activityStreak = { days: 3, status: 'ready' };
  if (route === '/api/automations') data = { ok: true, tasks: [], runs: [] };
  return { ok: true, json: async () => data, text: async () => JSON.stringify(data) };
};
w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
w.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
w.__wbsPanelOpen = true;
w.localStorage.setItem('workdaddy.ui.language', 'zh');
w.localStorage.setItem('workdaddy.ui.panelSize', '630x510');
const caps = require('../scripts/profiles').getProfile('workbuddy-cn').capabilities;
const code = read('inject.js').replaceAll('__WBS_API__', 'https://panel.invalid').replaceAll('__WBS_CAPS__', JSON.stringify(caps)).replaceAll('__WBS_DIAGNOSTICS_ENABLED__', 'false').replaceAll('__WBS_PLATFORM__', '"darwin"').replaceAll('__WBS_PROFILE__', 'workbuddy-cn');
const tick = () => new Promise(r => setImmediate(r));
async function waitFor(check, timeout = 4000) {
  const end = Date.now() + timeout;
  while (!check() && Date.now() < end) await tick();
  assert.ok(check(), String(check) + ' ' + errors.join('; '));
}
function pointer(el, type) {
  const ev = new w.MouseEvent(type, { bubbles: true, cancelable: true });
  Object.defineProperty(ev, 'pointerType', { value: 'mouse' });
  el.dispatchEvent(ev);
  return ev;
}

(async () => {
  w.eval(read('toast-runtime.js'));
  w.eval(read('workbuddy-compat.js'));
  w.eval(code);
  await waitFor(() => $('.wbs-card.cur') && $('.wbs-btn-close'));

  ok(code.indexOf('wbs-title-tip') < 0 && code.indexOf('initTitleTips') < 0, 'inject.js 已不含全局 title 劫持模块');
  ok(code.indexOf('data-wbs-tip-hold') < 0, 'inject.js 不含旧悬停占位标记逻辑');
  ok($('.wbs-title-tip') === null, '面板挂载后不创建 .wbs-title-tip 自定义浮层节点');

  const btn = $('.wbs-btn-close');
  const original = btn.getAttribute('title');
  ok(!!original, '关闭按钮具有原生 title');

  let titleMutations = 0;
  const mo = new w.MutationObserver((records) => { titleMutations += records.length; });
  mo.observe(btn, { attributes: true, attributeFilter: ['title'] });

  pointer(btn, 'pointerover');
  await tick();
  ok(btn.getAttribute('title') === original, '悬停时原生 title 不被移除或改写（杜绝原生双浮层）');
  ok(!btn.hasAttribute('data-wbs-tip-hold'), '悬停时不再写 data-wbs-tip-hold');
  ok(!btn.hasAttribute('aria-describedby'), '悬停时不再写入 aria-describedby 关联自定义浮层');
  ok($('.wbs-title-tip') === null, '悬停时不生成自定义浮层 DOM');

  pointer(btn, 'pointerout');
  await tick();
  await new Promise(r => setTimeout(r, 10));
  mo.disconnect();
  ok(btn.getAttribute('title') === original, '移开后 title 保持原样');
  ok(titleMutations === 0, '整个悬停/移开周期 title 属性变更次数为 0（不触发 MutationObserver/i18n 重扫）');

  const seg = $('.wbs-credit-segment[data-tip]');
  ok(seg && seg.getAttribute('title') === seg.getAttribute('data-tip') && seg.getAttribute('title').length > 0, '积分分段同时具备原生 title 且与说明内容一致');
  if (seg) {
    pointer(seg, 'pointerover');
    await tick();
    ok(seg.getAttribute('aria-describedby') !== 'wbs-status-popover' && !$('.wbs-status-popover.is-credit:not([hidden])'), '悬停积分分段不再弹自定义 status popover，由原生 title 展示');
  }

  w.__wbsWidget.setLanguage('en');
  await waitFor(() => $('.wbs-btn-close').getAttribute('title') === 'Close panel');
  const enBtn = $('.wbs-btn-close');
  pointer(enBtn, 'pointerover');
  await tick();
  ok(enBtn.getAttribute('title') === 'Close panel' && $('.wbs-title-tip') === null, '英文切换后原生 title 正常显示译文且无自定义浮层');
  pointer(enBtn, 'pointerout');
  await tick();
  ok(errors.length === 0, '无 DOM 运行时错误', errors.join(';'));
  console.log(`test-tooltip: ${pass} passed, ${fail} failed`);
  w.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('FAIL:', e && e.stack || e); process.exit(1); });
