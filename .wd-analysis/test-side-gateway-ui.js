/**
 * 侧车网关 · 面板插件的真实 DOM 测试（需要无头 Edge，跑约 20s）。
 *
 * ⚠️ 不进 run-regression-all 默认列表（依赖浏览器、慢）。改 side-gateway-ui.js 后手动跑：
 *     node .wd-analysis/test-side-gateway-ui.js
 *
 * 对齐 2026-11-03 轻量版契约：不再自建「网关」一级标签，状态条嵌在
 * `.wbs-pane[data-pane="models"] > .wbs-model-card` 最前面（data-wsg-slot，rev=5）。
 * mock 数据是内置 fixture，不依赖网关进程是否在跑。
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const UI_PATH = path.join(ROOT, 'scripts', 'side-gateway-ui.js');
const LAB = path.join(ROOT, '.wd-tmp', 'wsg-lab-run');
const PORT = 7911;
const CDP = 9333;

const FIXTURE = {
  status: {
    ok: true,
    gateways: [{ id: 'unified', installed: true, running: true, ownsProcess: true, pid: 4242, port: 7866, autostart: true, root: 'C://lab//unified', startedAt: Date.now() - 60000 }],
    health: {
      status: 'ok',
      providers: {
        raccoon: { pool: 50, alive: 41, cooling: 9, dead: 9 },
        loomy: { pool: 100, alive: 55, cooling: 0, dead: 0, funded: 55, points_total: 797239 },
      },
      total: 150, alive: 96, models: 15, index_age_s: 42,
    },
    healthError: null,
  },
  action: { ok: true, result: {} },
  'open-url': { ok: true, result: {} },
};

const SKELETON = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>panel lab</title>
<style>
body{margin:0;font-family:system-ui;background:#fff}
.wbs-panel{width:560px;height:640px;display:flex;flex-direction:column;border:1px solid #ddd}
.wbs-tabs{display:flex;gap:6px;padding:10px 14px 0;overflow-x:auto}
.wbs-tab{border:0;background:transparent;padding:6px 10px;font-size:12px;cursor:pointer;opacity:.6;display:inline-flex;align-items:center;gap:4px}
.wbs-tab.active{opacity:1;font-weight:700;border-bottom:2px solid #3b82f6}
.wbs-body{flex:1;overflow:auto;padding:8px 12px}
.wbs-pane{display:none}
.wbs-pane.active{display:block}
.wbs-model-card{display:flex;flex-direction:column;gap:8px}
</style></head><body>
<div class="wbs-panel">
  <div class="wbs-tabs">
    <button class="wbs-tab active" type="button" data-tab="account"><span>账号</span></button>
    <button class="wbs-tab" type="button" data-tab="theme"><span>主题</span></button>
    <button class="wbs-tab" type="button" data-tab="sessions"><span>会话</span></button>
    <button class="wbs-tab" type="button" data-tab="spaces"><span>空间</span></button>
    <button class="wbs-tab" type="button" data-tab="models"><span>模型</span></button>
    <button class="wbs-tab" type="button" data-tab="enhance"><span>增强</span></button>
    <button class="wbs-tab" type="button" data-tab="automations"><span>自动化</span></button>
    <button class="wbs-tab" type="button" data-tab="pc"><span>电脑</span></button>
    <button class="wbs-tab" type="button" data-tab="about"><span>关于</span></button>
  </div>
  <div class="wbs-body">
    <div class="wbs-pane active" data-pane="account"></div>
    <div class="wbs-pane" data-pane="theme"></div>
    <div class="wbs-pane" data-pane="sessions"></div>
    <div class="wbs-pane" data-pane="spaces"></div>
    <div class="wbs-pane" data-pane="models"><div class="wbs-model-card"></div></div>
    <div class="wbs-pane" data-pane="enhance"></div>
    <div class="wbs-pane" data-pane="automations"></div>
    <div class="wbs-pane" data-pane="pc"></div>
    <div class="wbs-pane" data-pane="about"></div>
  </div>
</div>
<script>window.__LAB_ERRORS__=[];window.addEventListener('error',function(e){window.__LAB_ERRORS__.push(String(e.message||e))});
window.addEventListener('unhandledrejection',function(e){window.__LAB_ERRORS__.push('rejection: '+String(e.reason))});</script>
<script>
function switchTab(name){
  var tabs=document.querySelectorAll('.wbs-tab');
  for(var i=0;i<tabs.length;i++) tabs[i].classList.toggle('active', tabs[i].getAttribute('data-tab')===name);
  var panes=document.querySelectorAll('.wbs-pane');
  for(var j=0;j<panes.length;j++) panes[j].classList.toggle('active', panes[j].getAttribute('data-pane')===name);
}
Array.prototype.forEach.call(document.querySelectorAll('.wbs-tab'), function(b){
  b.addEventListener('click', function(){ switchTab(b.getAttribute('data-tab')); });
});
window.__LAB_switchTab = switchTab;
</script>
<script>__UI__</script>
</body></html>`;

const CALLS = { status: 0, action: [], openUrl: [] };

function buildHtml() {
  let ui = fs.readFileSync(UI_PATH, 'utf8');
  ui = ui.replace(/__WBS_API__/g, 'http://127.0.0.1:' + PORT).replace(/__WBS_API_TOKEN__/g, 'lab-token');
  return SKELETON.replace('__UI__', () => ui);
}

const server = http.createServer((req, res) => {
  const u = (req.url || '/').split('?')[0];
  if (u === '/' || u === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(buildHtml());
  }
  if (u === '/api/side-gateway/status') {
    CALLS.status++;
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    return res.end(JSON.stringify(FIXTURE.status));
  }
  if (u === '/api/side-gateway/action') {
    let body = '';
    req.on('data', (d) => (body += d));
    return req.on('end', () => {
      let action = '';
      try { action = JSON.parse(body).action || ''; } catch (_) {}
      CALLS.action.push(action);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify(FIXTURE.action));
    });
  }
  if (u === '/api/open-url') {
    let body = '';
    req.on('data', (d) => (body += d));
    return req.on('end', () => {
      let url = '';
      try { url = JSON.parse(body).url || ''; } catch (_) {}
      CALLS.openUrl.push(url);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify(FIXTURE['open-url']));
    });
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end('{"ok":false,"error":"404"}');
});

const EDGE_CANDIDATES = [
  'C://Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C://Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];
const PROFILE = path.join(LAB, 'edge-profile');

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function cdpSend(ws, method, params) {
  return new Promise((resolve, reject) => {
    const id = ++cdpSend.seq;
    const onMsg = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch (_) { return; }
      if (m.id === id) { ws.removeEventListener('message', onMsg); resolve(m); }
    };
    ws.addEventListener('message', onMsg);
    ws.send(JSON.stringify({ id, method, params: params || {} }));
    setTimeout(() => reject(new Error('cdp timeout ' + method)), 25000);
  });
}
cdpSend.seq = 0;

async function evalJs(ws, expr) {
  const r = await cdpSend(ws, 'Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true, timeout: 25000 });
  if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300));
  return r.result && r.result.result ? r.result.result.value : undefined;
}

let pass = 0, fail = 0;
function ok(cond, name, extra) {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : '  → ' + JSON.stringify(extra).slice(0, 260))); }
}

(async () => {
  const edgePath = EDGE_CANDIDATES.find((p) => fs.existsSync(p));
  if (!edgePath) { console.log('跳过：没找到 msedge.exe'); process.exit(0); }
  try { fs.mkdirSync(LAB, { recursive: true }); } catch (_) {}

  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  console.log('mock 服务 :' + PORT);

  async function probeCdp() {
    try { return await (await fetch('http://[::1]:' + CDP + '/json')).json(); } catch (_) { return null; }
  }
  let list = await probeCdp();
  if (!list) {
    console.log('启动无头 Edge…');
    spawn(edgePath, [
      '--headless', '--no-sandbox', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
      '--disable-extensions', '--remote-allow-origins=*',
      '--user-data-dir=' + PROFILE, '--remote-debugging-port=' + CDP, 'about:blank',
    ], { stdio: 'ignore', windowsHide: true });
    for (let i = 0; i < 30; i++) { await sleep(500); list = await probeCdp(); if (list) break; }
  }
  if (!list) throw new Error('连不上无头 Edge 的 CDP（' + CDP + '）');

  let target = list.find((t) => t.type === 'page');
  if (!target) target = await (await fetch('http://[::1]:' + CDP + '/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
  await cdpSend(ws, 'Runtime.enable');
  await cdpSend(ws, 'Page.enable');
  await cdpSend(ws, 'Page.navigate', { url: 'http://127.0.0.1:' + PORT + '/' });
  await sleep(2600);

  console.log('\n== 注入（轻量版：嵌入模型页，不建新标签） ==');
  const SLOT = '[data-wsg-slot][data-wsg-rev="5"]';
  ok(await evalJs(ws, '!!window.__wsgUi'), '插件执行（window.__wsgUi）');
  ok(await evalJs(ws, '!document.querySelector(\'.wbs-tab[data-tab="sideapi"]\')'), '不新建「网关」一级标签');
  const tabs = await evalJs(ws, 'JSON.stringify(Array.from(document.querySelectorAll(".wbs-tab")).map(b=>b.getAttribute("data-tab")))');
  ok(JSON.parse(tabs).length === 9, '仍为 9 个官方一级标签', tabs);
  ok(await evalJs(ws, `!!document.querySelector('.wbs-pane[data-pane="models"] .wbs-model-card > ${SLOT}')`), '状态条插入模型卡内');
  ok(await evalJs(ws, `document.querySelector('.wbs-pane[data-pane="models"] .wbs-model-card').firstChild === document.querySelector('${SLOT}')`), '状态条排在模型卡最前面');
  ok(await evalJs(ws, '!!document.getElementById("wsg-style")') === true, '样式已注入');

  console.log('\n== 状态与数据 ==');
  const strip = await evalJs(ws, `(document.querySelector('${SLOT} .wsg-strip')||{}).textContent || ""`);
  ok(/统一网关/.test(strip), '标题「统一网关」', strip);
  ok(/150/.test(strip) && /96/.test(strip) && /15/.test(strip), '池 150 / 可用 96 / 模型 15', strip);
  ok(/运行中/.test(strip), '状态「运行中」', strip);
  ok(await evalJs(ws, `!!document.querySelector('${SLOT} .wsg-dot.on')`), '绿灯亮起');
  ok(/控制台/.test(strip) && /刷新/.test(strip) && /重启/.test(strip) && /停止/.test(strip), '按钮齐全（控制台/刷新/重启/停止）', strip);
  ok(CALLS.status >= 1, '启动时拉取了 /api/side-gateway/status', CALLS.status);

  console.log('\n== 交互 ==');
  const statusBefore = CALLS.status;
  await evalJs(ws, `document.querySelector('${SLOT} [data-wsg="refresh"]').click()`);
  await sleep(400);
  ok(CALLS.status > statusBefore, '点「刷新」触发状态重拉', { before: statusBefore, after: CALLS.status });
  await evalJs(ws, `document.querySelector('${SLOT} [data-wsg="console"]').click()`);
  await sleep(400);
  ok(CALLS.openUrl.some((u) => u === 'http://127.0.0.1:7866/panel/'), '点「控制台」经 /api/open-url 打开网关页面', CALLS.openUrl);
  await evalJs(ws, `document.querySelector('${SLOT} [data-wsg="stop"]').click()`);
  await sleep(400);
  ok(CALLS.action.indexOf('stop') >= 0, '点「停止」提交 action=stop', CALLS.action);

  console.log('\n== 生命周期 ==');
  await evalJs(ws, 'for(var i=0;i<3;i++){try{window.__wsg.mount()}catch(e){}}');
  ok(await evalJs(ws, `document.querySelectorAll('${SLOT}').length`) === 1, '重复 mount 不重复插');
  const td = JSON.parse(await evalJs(ws, `(function(){
    try { window.__wsg.teardown(); } catch(e) { return JSON.stringify({threw: String(e && e.message || e)}); }
    return JSON.stringify({
      slots: document.querySelectorAll('${SLOT}').length,
      style: !!document.getElementById('wsg-style'),
      flag: !!window.__wsgUi,
      attrs: Array.from(document.querySelectorAll('[data-wsg-slot]')).map(x => x.getAttribute('data-wsg-slot') + ':' + x.getAttribute('data-wsg-rev')),
    });
  })()`));
  ok(td.slots === 0 && td.style === false && td.flag === false, 'teardown 清干净', td);
  await evalJs(ws, 'window.__wsg.mount()');
  ok(await evalJs(ws, `document.querySelectorAll('${SLOT}').length`) === 1, 'teardown 后可重新挂载');

  const errs = await evalJs(ws, 'JSON.stringify(window.__LAB_ERRORS__)');
  ok(errs === '[]', '无 JS 异常', errs);

  console.log(`\nside-gateway-ui: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
