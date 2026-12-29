const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');

let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); process.exitCode = 1; }
}

const daemonSrc = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'daemon.js'), 'utf8').replace(/\r\n/g, '\n');
const start = daemonSrc.indexOf('// 「快照导航免重启」实验开关（默认关闭）');
const end = daemonSrc.indexOf('async function restartWorkBuddyForAccountSwitch(', start);
ok(start > 0 && end > start, '从 daemon.js 切出免重启导航实现切片');

function makeHarness({ pageUid = '', writeNavError = null, diskUid = 'u-target' } = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-fastswitch-'));
  let now = 1000000;
  const navUrls = [];
  const repairCalls = [];
  let evalCount = 0;
  const authFile = path.join(tmp, 'auth.info');
  fs.writeFileSync(authFile, JSON.stringify({ account: { uid: diskUid, nickname: '目标', type: 'personal', editionType: 'free' } }));
  let seq = 1;
  const timers = new Map();
  function flushDue() {
    for (const [id, item] of [...timers.entries()].sort((a, b) => a[1].at - b[1].at)) {
      if (item.at <= now) { timers.delete(id); item.fn(); }
    }
  }
  const sandbox = {
    log: () => {},
    crypto: require('crypto'),
    console, URL, JSON, Object, Array, String, Number, Math, RegExp, Date: { now: () => now },
    setTimeout: (fn, ms) => { const id = seq++; timers.set(id, { fn, at: now + (Number(ms) || 0) }); return id; },
    clearTimeout: (id) => { timers.delete(id); },
    process: { env: { HOME: tmp } },
    os: { homedir: () => tmp },
    path, fs,
    DATA_DIR: path.join(tmp, 'data'),
    replaceFileWithRetry: (file, content, mode) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content, { mode }); },
    currentAuthFile: () => authFile,
    wdCompatDecryptAuthJson: (x) => x,
    wdCompatText: (x) => x,
    cdp: { connected: true },
    pendingRelaunchAuth: { uid: 'stale' },
    sleep: async (ms) => { now += ms; flushDue(); },
    runCdpExpression: async () => 'file:///Applications/WorkBuddy.app/Contents/Resources/app.asar/renderer/index.html?locale=zh-CN&wbSeedToken=seed-keep',
    cdpSend: async (method, params) => {
      if (method === 'Page.navigate') {
        navUrls.push(params.url);
        if (writeNavError) throw new Error(writeNavError);
        return {};
      }
      if (method === 'Runtime.evaluate') {
        if (params && params.awaitPromise !== true) { repairCalls.push(params.expression); return { result: { value: { ok: true } } }; }
        evalCount++;
        const val = typeof pageUid === 'function' ? pageUid(evalCount) : pageUid;
        return { result: { value: val } };
      }
      return {};
    },
  };
  const ctx = { ...sandbox, pendingRelaunchAuth: sandbox.pendingRelaunchAuth };
  const tStart = daemonSrc.indexOf('function withAccountPrefTimeout(promise, ms, label) {');
  const tEnd = daemonSrc.indexOf('async function captureAccountPrefSyncSnapshot', tStart);
  const timerSrc = daemonSrc.slice(tStart, tEnd);
  const api = vm.runInNewContext(timerSrc + '\n' + daemonSrc.slice(start, end).replace('let pendingAccountPrefSync = null;', '') + '\n({ readFastSwitchConfig, writeFastSwitchConfig, navigateWorkBuddyForAccountSwitch, buildTargetAccountSnapshotFromDisk, buildRepairNavUrlExpression, getPending: () => pendingRelaunchAuth })', ctx);
  return { api, tmp, navUrls, repairCalls, getNow: () => now };
}

(async () => {
  const h0 = makeHarness();
  try {
    ok(h0.api.readFastSwitchConfig().enabled === false, '免重启实验开关默认关闭');
    fs.mkdirSync(path.join(h0.tmp, 'data'), { recursive: true });
    fs.writeFileSync(path.join(h0.tmp, 'data', 'fast-switch.json'), 'not-json');
    ok(h0.api.readFastSwitchConfig().enabled === false, '配置文件损坏时保持关闭');
    h0.api.writeFastSwitchConfig(true);
    ok(h0.api.readFastSwitchConfig().enabled === true, 'writeFastSwitchConfig(true) 生效');
  } finally { fs.rmSync(h0.tmp, { recursive: true, force: true }); }

  const h1 = makeHarness({ pageUid: (n) => (n >= 2 ? 'u-target' : 'u-old') });
  try {
    const r = await h1.api.navigateWorkBuddyForAccountSwitch('u-target');
    const u = new URL(h1.navUrls[0]);
    const snap = JSON.parse(decodeURIComponent(u.searchParams.get('accountSnapshot')));
    ok(r.ok === true && r.mode === 'navigate' && h1.navUrls.length === 1, '页面确认目标 uid 后导航一次成功返回');
    ok(snap.uid === 'u-target' && u.searchParams.get('wbSeedToken') !== 'seed-keep' && /^[0-9a-f]{32}$/.test(u.searchParams.get('wbSeedToken')) && u.searchParams.get('locale') === 'zh-CN', '新 URL 含目标 accountSnapshot、生成全新 wbSeedToken 并保留 locale');
    ok(h1.repairCalls.length === 1, '确认目标账号生效后调用了一次地址栏快照修正');
    ok(h1.api.getPending() === null, '导航生效后清理 pendingRelaunchAuth');
  } finally { fs.rmSync(h1.tmp, { recursive: true, force: true }); }

  const h2 = makeHarness({ pageUid: 'u-old' });
  try {
    let err = '';
    try { await h2.api.navigateWorkBuddyForAccountSwitch('u-target'); } catch (e) { err = e.message; }
    ok(/12 秒内未确认目标账号生效/.test(err), '页面始终停在旧账号时抛出明确错误（供上层回退）');
    ok(h1.navUrls.length > 0 && h2.getNow() - 1000000 >= 12000, '确认轮询有明确时间上限不会无限等待');
  } finally { fs.rmSync(h2.tmp, { recursive: true, force: true }); }

  const h3 = makeHarness({ diskUid: 'u-wrong-disk' });
  try {
    let err = '';
    try { await h3.api.navigateWorkBuddyForAccountSwitch('u-target'); } catch (e) { err = e.message; }
    ok(err.indexOf('不一致') > 0 && h3.navUrls.length === 0, '登录文件与目标 uid 不一致时拒绝发出 Page.navigate');
  } finally { fs.rmSync(h3.tmp, { recursive: true, force: true }); }

  // [B2] buildRepairNavUrlExpression 页面行为：修正旧快照、延迟防回写、不覆盖其它路由参数
  const repairHarness = makeHarness({ pageUid: 'u-target' });
  let repairExpr = '';
  try {
    repairExpr = repairHarness.api.buildRepairNavUrlExpression('u-target', { version: 1, uid: 'u-target', nickname: '目标' });
  } finally { fs.rmSync(repairHarness.tmp, { recursive: true, force: true }); }

  function runRepair(initialSearch, finalPath) {
    let pathname = '/Applications/WorkBuddy.app/Contents/Resources/app.asar/renderer/index.html';
    const scheduled = [];
    const replaceLog = [];
    const fakeLoc = { pathname, get href() { return 'file://' + this.pathname + fakeLoc.search; }, search: initialSearch };
    const ctx = {
      URL, JSON, Object, Array, decodeURIComponent, setTimeout: (fn, ms) => { scheduled.push({ fn, ms }); return scheduled.length; },
      location: { get pathname() { return fakeLoc.pathname; }, get href() { return fakeLoc.href; } },
      history: { state: { keep: 1 }, replaceState(st, title, nextUrl) { replaceLog.push(nextUrl); const u = new URL(nextUrl); fakeLoc.search = u.search; } },
      document: { title: 'WorkBuddy' },
    };
    ctx.location = {
      get pathname() { return fakeLoc.pathname; },
      get href() { return fakeLoc.href; },
    };
    const r1 = vm.runInNewContext(repairExpr, ctx);
    // 模拟 2s 内 SPA 路由把地址栏改回旧账号
    fakeLoc.search = initialSearch;
    scheduled.find((s) => s.ms === 2000).fn();
    if (finalPath) fakeLoc.pathname = '/other-page';
    scheduled.find((s) => s.ms === 6000).fn();
    return { r1, replaceLog, finalUrl: 'file://' + fakeLoc.pathname + fakeLoc.search };
  }

  const staleSearch = '?locale=zh-CN&wbSeedToken=abc123&accountSnapshot=' + encodeURIComponent(encodeURIComponent(JSON.stringify({ uid: 'u-old' }))) + '&conversationId=conv-1';
  const rr = runRepair(staleSearch, false);
  ok(rr.replaceLog.length === 2, '首次修正 + 路由回写后延迟兜底共修正两次（pathname 不变时第三次无需重写）');
  const finalU = new URL(rr.finalUrl);
  const decodedFinal = decodeURIComponent(finalU.searchParams.get('accountSnapshot'));
  ok(finalU.searchParams.get('conversationId') === 'conv-1' && finalU.searchParams.get('wbSeedToken') === 'abc123' && decodedFinal.includes('"uid":"u-target"'), '修正后地址栏快照指向目标 uid 且完整保留 conversationId 等其它参数');

  ok(rr.r1.ok === true, '首次执行修复表达式返回 ok=true');

  // pathname 改变时不改写用户新页面
  (function(){
    let calls = 0;
    const cur = { pathname: '/index.html' };
    const timers = [];
    const ctx = {
      URL, JSON, Object, Array, decodeURIComponent, setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
      location: { get pathname() { return cur.pathname; }, get href() { return 'file://' + cur.pathname + '?accountSnapshot=old'; } },
      history: { state: null, replaceState() { calls++; } },
      document: { title: 'x' },
    };
    const r = vm.runInNewContext(repairExpr, ctx);
    cur.pathname = '/other';
    timers.forEach((x) => x.fn());
    ok(r.ok === true && calls === 1 && timers.length === 3, '首次在原页正常修正，离开原 pathname 后延迟回调不再改写新页面');
  })();

  const apiRouteOk = daemonSrc.includes("p === '/api/fast-switch'") && daemonSrc.includes("p === '/api/fast-switch-set'");
  const swIdx = daemonSrc.indexOf("p === '/api/switch'");
  const swBlock = daemonSrc.slice(swIdx, swIdx + 16000);
  const fallbackOk = swBlock.includes('if (readFastSwitchConfig().enabled)') && swBlock.includes("if (switchMode !== 'navigate') {\n              await restartWorkBuddyForAccountSwitch(uid);") && swBlock.indexOf('await navigateWorkBuddyForAccountSwitch(uid)') < swBlock.lastIndexOf('await restartWorkBuddyForAccountSwitch(uid)');
  ok(apiRouteOk && fallbackOk, 'API 路由与 /api/switch 的「实验开关→失败回退重启」接线正确');
  const injectSrc = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'inject.js'), 'utf8');
  ok(injectSrc.includes('wbs-fast-switch') && injectSrc.includes('/api/fast-switch-set'), 'inject.js 包含实验开关 UI 与路由绑定');
  const daemonBin = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'daemon.js'));
  ok(daemonBin.toString('binary').replace(/\r\n/g, '').split('\n').length - 1 === 0, 'daemon.js 保持纯 CRLF 行尾');

  console.log('test-fast-switch-nav: ' + pass + ' passed, ' + failed + ' failed');
})().catch((e) => { console.error(e); process.exit(1); });
