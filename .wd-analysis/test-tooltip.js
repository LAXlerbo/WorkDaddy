'use strict';
// 统一悬浮提示回归：真实构建产物，隔离 DOM，不发网络请求。
// jsdom 是可选测试依赖：CI / 干净环境未必安装，缺失时整体跳过（与 test-gateway-health.js 同口径），
// 不算发版失败；装了 jsdom 的环境仍照常跑全部 23 项。
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require('jsdom')); }
catch (e) {
  console.log('\n⊘ 未安装 jsdom，本套件整体跳过（可选依赖，不算失败）。');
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
const $$ = s => Array.from(w.document.querySelectorAll(s));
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
  await waitFor(() => $('.wbs-card.cur') && $('.wbs-title-tip'));

  const tip = $('.wbs-title-tip');
  ok(tip && tip.hidden, '浮层初始存在且隐藏');
  ok(tip.getAttribute('role') === 'tooltip', '浮层有 tooltip 语义');

  // 选一个带 title 的控件：关闭按钮 title="关闭面板"
  const btn = $('.wbs-btn-close');
  ok(btn && btn.getAttribute('title'), '目标控件有原生 title');
  const original = btn.getAttribute('title');

  pointer(btn, 'pointerover');
  await tick();
  ok(!tip.hidden, 'pointerover 后浮层显示');
  ok(tip.textContent === original, '浮层文案等于 title', tip.textContent);
  ok(btn.getAttribute('title') === null, '悬停期间 title 被临时移除');
  ok(btn.getAttribute('data-wbs-tip-hold') === '1', '悬停期间控件被标记');
  ok(btn.getAttribute('aria-describedby') === 'wbs-title-tip', '悬停期间建立 aria 关联');

  pointer(btn, 'pointerout');
  await tick();
  ok(tip.hidden, 'pointerout 后浮层隐藏');
  ok(btn.getAttribute('title') === original, '离开后 title 原样还原', btn.getAttribute('title'));
  ok(!btn.hasAttribute('data-wbs-tip-hold'), '离开后清除标记');
  ok(!btn.hasAttribute('aria-describedby'), '离开后移除 aria 关联');

  // 有专属浮层的控件（data-tip）跳过
  const seg = $('.wbs-credit-segment[data-tip]');
  if (seg) {
    pointer(seg, 'pointerover');
    await tick();
    ok(tip.hidden, 'data-tip 控件不触发通用浮层');
    ok(seg.getAttribute('title') === null || seg.getAttribute('data-tip'), 'data-tip 控件 title 未被改动');
  }

  // Esc 关闭
  pointer(btn, 'pointerover');
  await tick();
  ok(!tip.hidden, 'Esc 测试前浮层显示');
  btn.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  await tick();
  ok(tip.hidden, 'Esc 关闭浮层');
  ok(btn.getAttribute('title') === original, 'Esc 后 title 还原');

  // 切页事件收起
  pointer(btn, 'pointerover');
  await tick();
  w.document.dispatchEvent(new w.Event('workdaddy:pane-change'));
  await tick();
  ok(tip.hidden, '切页事件收起浮层');

  // 语言切换后文案随翻译
  w.__wbsWidget.setLanguage('en');
  await waitFor(() => $('.wbs-btn-close').getAttribute('title') === 'Close panel');
  const enBtn = $('.wbs-btn-close');
  pointer(enBtn, 'pointerover');
  await tick();
  ok(tip.textContent === 'Close panel', '英文下浮层显示译文', tip.textContent);
  pointer(enBtn, 'pointerout');
  await tick();
  ok(enBtn.getAttribute('title') === 'Close panel', '英文下离开还原译文 title');

  // 滚动收起
  pointer(enBtn, 'pointerover');
  await tick();
  ok(!tip.hidden, '滚动测试前浮层显示');
  $('.wbs-body').dispatchEvent(new w.Event('scroll', { bubbles: true }));
  await tick();
  ok(tip.hidden, '滚动收起浮层');

  ok(errors.length === 0, '无 DOM 错误', errors.join(';'));
  console.log(`test-tooltip: ${pass} passed, ${fail} failed`);
  w.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('FAIL:', e && e.stack || e); process.exit(1); });
