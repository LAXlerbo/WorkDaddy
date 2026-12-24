'use strict';
// 只运行面板登录控制器；账号接口、客户端菜单和计时器均为本地模拟。
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../panel-src/js/07-models-theme.js'), 'utf8');
const from = source.indexOf('    // 无感添加：只添加账号，不切换、不重启。');
assert.ok(from > 0);
const mount = new Function('window', 'document', 'root', 'panel', 'logoutBtn', 'state', 'registerDisposer', 'api', 'refresh', 'setOpen', 'toast', 'Date', 'setTimeout', 'clearTimeout', 'var alive = true;\n' + source.slice(from));
const tick = () => new Promise(resolve => setImmediate(resolve));
const dom = new JSDOM('<div id="root"><div id="panel"><button id="add"></button></div></div>', { pretendToBeVisual: true });
const { window } = dom, { document } = window;
const $ = selector => document.querySelector(selector);
const requests = [], messages = [], timers = new Map(), state = { open: true };
let clock = 0, id = 0, dispose, polls = [], refreshed = 0, failedOpen = false, expiresIn = 60;
const api = async url => {
  requests.push(url);
  if (url === '/api/oauth/start') return { loginId: 'test id', verificationUri: 'https://example.invalid/', expiresIn };
  if (url === '/api/open-url' && !failedOpen) return { ok: true };
  if (url === '/api/oauth/poll?loginId=test%20id') return polls.shift()();
  throw Error('mock rejected');
};
mount(window, document, $('#root'), $('#panel'), $('#add'), state, cb => { dispose = cb; }, api, () => { refreshed++; }, open => { state.open = open; }, (msg, error) => messages.push({ msg, error }), { now: () => clock }, (cb, delay) => { timers.set(++id, { cb, delay }); return id; }, timer => timers.delete(timer));
async function next() {
  assert.equal(timers.size, 1);
  const [key, { cb, delay }] = timers.entries().next().value;
  timers.delete(key); clock += delay; cb(); await tick();
}
async function choose() {
  state.open = true;
  $('#add').click();
  assert.equal($('#wbs-login-modal-title').textContent, '登录新账号');
  assert.equal(document.querySelectorAll('#wbs-login-body .wbs-login-option').length, 1);
  assert.equal($('#wbs-login-body .wbs-login-option-title').textContent, '无感添加');
  assert.equal($('#wbs-login-body input[type="radio"]'), null);
  $('#wbs-login-confirm').click();
  await tick();
}
const extra = [];
function add(cls, parent = document.body, text = '') {
  const el = document.createElement('div'); el.className = cls; el.textContent = text;
  el.getBoundingClientRect = () => ({ width: 30, height: 30, left: 10, top: 10, right: 40, bottom: 40 });
  parent.appendChild(el); extra.push(el); return el;
}
function cleanup() {
  while (extra.length) extra.pop().remove();
  messages.length = 0;
}
const ok = () => ({ done: true, result: { uid: 'mock-user' } });
(async () => {
  polls = [() => ({ done: false }), () => Promise.reject(Error('offline')), ok];
  await choose(); await next(); await next();
  assert.match($('#wbs-login-status').textContent, /正在重试/);
  await next();
  assert.equal(refreshed, 1); assert.equal($('#wbs-login-modal'), null);
  assert.match(messages.pop().msg, /未切换当前账号/);
  assert.deepEqual(requests, ['/api/oauth/start','/api/open-url', ...Array(3).fill('/api/oauth/poll?loginId=test%20id')]);
  let finish;
  polls = [() => new Promise(resolve => { finish = resolve; })];
  await choose(); await next(); $('#wbs-login-cancel2').click(); finish(ok()); await tick();
  assert.equal(messages.length, 0); assert.equal(refreshed, 1); assert.equal(timers.size, 0);
  polls = [() => ({ done: true, result: { uid: '  ' } }), () => ({ done: true, error: 'declined' })];
  for (const expected of [/UID/, /declined/]) {
    await choose(); await next(); assert.match($('#wbs-login-status').textContent, expected); assert.equal(timers.size, 0);
  }
  failedOpen = true; await choose(); assert.match($('#wbs-login-status').textContent, /默认浏览器/); assert.equal(timers.size, 0);
  failedOpen = false; expiresIn = 1; await choose(); await next(); assert.match($('#wbs-login-status').textContent, /超时/);
  assert.equal(refreshed, 1); assert.equal(timers.size, 0);
  assert.ok(requests.every(url => ['/api/oauth/start', '/api/open-url', '/api/oauth/poll?loginId=test%20id'].includes(url)));
  requests.length = 0;
  console.log('PASS: add only, network retry, late reply, missing UID, denied, browser failure, timeout');

  // 即便客户端原生入口存在，面板也不得代点或触发其登录流程
  let nativeClicks = 0;
  const avatar = add('user-menu-trigger', document.body, '头像');
  avatar.onclick = () => nativeClicks++;
  const entry = add('account-switch-login-other', document.body, '切换账号');
  entry.onclick = () => nativeClicks++;
  add('login-view__main', $('#root'), '扫码登录');
  const hiddenLogin = add('login-view__main', document.body, '扫码登录'); hiddenLogin.hidden = true;
  state.open = true;
  $('#add').click();
  assert.equal($('#wbs-login-tip .wbs-login-tip-hint').textContent,
    '需要客户端原生登录时，请从客户端头像菜单进入账号切换；该方式会撤销当前会话，且不会自动同步会话');
  $('#wbs-login-cancel').click();
  assert.equal($('#wbs-login-modal'), null);
  assert.equal(nativeClicks, 0); assert.equal(timers.size, 0);
  dispose();
  assert.deepEqual(requests, []); assert.equal(refreshed, 1);
  console.log('PASS: single add-only modal, native entries untouched, no switch/logout requests');
})().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => window.close());
