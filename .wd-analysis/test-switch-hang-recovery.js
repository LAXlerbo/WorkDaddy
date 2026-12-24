/**
 * test-switch-hang-recovery.js —— 2026-12-15 「切号卡死 → 闸门永久占用」回归套件
 *
 * 真实现象（daemon.log 07:54–08:30）：
 *   1. 预同步 2.4 秒成功，闸门移交给 /api/switch；
 *   2. 之后 26 分钟没有任何日志 ⇒ 卡在一条永不回 ACK 的 Runtime.evaluate
 *      （preserveAccountSwitchTheme；params.timeout=1500 只管页面内 JS，不管 CDP 层）；
 *   3. 用户点「关闭并中止」⇒ 弹窗强制收尾，但闸门没人释放；
 *   4. 重启客户端（daemon 没重启）⇒ 之后每次切号都报
 *      「已有会话同步在进行，暂不能切号」，且失败分支还泄漏一个 runner。
 *
 * 覆盖：
 *   A  CDP 协议层超时 / 断连 reject / send 异常清理（切片真跑）
 *   B  切号闸门 token + 陈旧自愈（切片真跑）
 *   C  三处接线的静态守卫（泄漏的 leaveRunner / 取消检查 / 5 秒上限 / 自愈调用）
 *
 * 跑法：node .wd-analysis/test-switch-hang-recovery.js
 */
const fs = require('fs');
const path = require('path');

const repo = path.join(__dirname, '..');
// scripts/*.js 是纯 CRLF：先归一化再切片，否则锚点全部失配。
const normalize = (text) => String(text).replace(/\r\n/g, '\n');
const daemonSrc = normalize(fs.readFileSync(path.join(repo, 'scripts', 'daemon.js'), 'utf8'));

let pass = 0;
const failures = [];
function ok(cond, label, extra) {
  if (cond) { pass += 1; console.log('  ok   ' + label); }
  else {
    failures.push(label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
    console.log('  FAIL ' + label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
  }
}
function section(title) { console.log('\n--- ' + title + ' ---'); }
function sliceBetween(startAnchor, endAnchor, from, label) {
  const s = daemonSrc.indexOf(startAnchor, from || 0);
  if (s < 0) { failures.push('切片锚点缺失(起): ' + label); return ''; }
  const e = daemonSrc.indexOf(endAnchor, s);
  if (e < 0) { failures.push('切片锚点缺失(止): ' + label); return ''; }
  return daemonSrc.slice(s, e);
}

(async () => {
  // cdpSend 的超时定时器是 unref 的（生产 daemon 有 HTTP server 撑住事件循环）。
  // 测试进程里没有常驻句柄，不挂一个 ref'd timer 会在超时触发前直接退出。
  const keepAlive = setInterval(() => {}, 1000);
  /* ================================================================
   * A. cdpSend 必须在协议层有界（切片真跑，用 30ms 超时加速）
   * ================================================================ */
  section('A. CDP 协议层超时与断连收口');

  const cdpBlock = sliceBetween('const CDP_SEND_DEFAULT_TIMEOUT_MS =', '\n// 激活页面', 0, 'cdpSend');
  ok(cdpBlock.length > 400, 'A0 成功切出 cdpSend 代码块', cdpBlock.length);

  function makeCdp(ws, pending) {
    const cdp = { ws, id: 0, pending: pending || new Map() };
    const F = new Function('cdp', cdpBlock + '\nreturn { cdpSend, CDP_SEND_DEFAULT_TIMEOUT_MS };')(cdp);
    return { cdp, F };
  }
  const silentWs = { readyState: 1, send: () => {} }; // 模拟渲染器永远不回 ACK

  const a = makeCdp(silentWs);
  const t0 = Date.now();
  let timeoutErr = null;
  try { await a.F.cdpSend('Runtime.evaluate', {}, 0, 30); } catch (e) { timeoutErr = e; }
  ok(!!timeoutErr && /无响应/.test(timeoutErr.message),
    'A1 ⭐⭐ 渲染器不回 ACK 时 cdpSend 必须超时 reject（旧实现永久挂死）', timeoutErr && timeoutErr.message);
  ok(Date.now() - t0 >= 20, 'A2 超时真的等了指定时长（不是立刻抛）', Date.now() - t0);
  ok(a.cdp.pending.size === 0, 'A3 ⭐ 超时后 pending 条目被清掉（不泄漏）', a.cdp.pending.size);

  const pendingB = new Map();
  const b = makeCdp({
    readyState: 1,
    send(payload) {
      const msg = JSON.parse(payload);
      const p = pendingB.get(msg.id);
      pendingB.delete(msg.id);
      p.resolve({ result: { ok: 1 } });
    },
  }, pendingB);
  const reply = await b.F.cdpSend('Runtime.evaluate', {}, 0, 500);
  ok(reply && reply.result && reply.result.ok === 1, 'A4 正常回包仍按原样 resolve（零回归）', reply);
  ok(b.cdp.pending.size === 0, 'A5 正常回包后 pending 清空', b.cdp.pending.size);

  const c = makeCdp({ readyState: 1, send() { throw new Error('ws-send-boom'); } });
  let sendErr = null;
  try { await c.F.cdpSend('X', {}, 0, 500); } catch (e) { sendErr = e; }
  ok(!!sendErr && /ws-send-boom/.test(sendErr.message), 'A6 ws.send 抛错时立刻 reject', sendErr && sendErr.message);
  ok(c.cdp.pending.size === 0, 'A7 send 抛错后 pending 同样清空', c.cdp.pending.size);
  ok(a.F.CDP_SEND_DEFAULT_TIMEOUT_MS === 30000, 'A8 默认上限 30 秒（大于 Input.* 正常 ACK 的几秒）');
  ok(cdpBlock.indexOf('cdpSend(method, params, _retry + 1, timeoutMs)') > 0,
    'A9 inactive 重试仍透传 timeoutMs（重试不能把超时丢掉）');

  // onclose：把在途命令全部 reject —— 重启客户端后 daemon 不该还挂着旧 awaits
  const connectAt = daemonSrc.indexOf('async function connectCdp()');
  const closeStart = daemonSrc.indexOf('    ws.onclose = () => {', connectAt);
  const closeEnd = daemonSrc.indexOf('\n    };', closeStart);
  const closeBlock = daemonSrc.slice(closeStart, closeEnd + 6);
  ok(closeBlock.indexOf('cdp.pending.clear()') > 0, 'A10 成功切出 onclose 块', closeBlock.length);
  let rejectedMsg = '';
  let settledCount = 0;
  const cdp2 = {
    connected: true,
    ws: { readyState: 3 },
    pending: new Map([[7, { reject: (e) => { rejectedMsg = String(e && e.message); } }]]),
  };
  const runClose = new Function('cdp', 'log', 'pendingReloadInjection', 'settlePendingReloadInjection',
    'const ws = {};\n' + closeBlock + '\nreturn () => ws.onclose();');
  runClose(cdp2, () => {}, null, () => { settledCount += 1; })();
  ok(rejectedMsg === 'CDP 连接已断开', 'A11 ⭐⭐ 断连会 reject 在途 cdpSend（旧实现永不结算）', rejectedMsg);
  ok(cdp2.pending.size === 0 && cdp2.connected === false && cdp2.ws === null,
    'A12 断连同时清空 pending / 断连标记 / ws 引用', { size: cdp2.pending.size, connected: cdp2.connected });
  ok(settledCount === 0, 'A13 没有待注入的 reload 时兜底回调不会被误触发', settledCount);

  /* ================================================================
   * B. 闸门 token + 陈旧自愈（切片真跑）
   * ================================================================ */
  section('B. 切号闸门自愈');

  const gateBlock = sliceBetween('let accountSwitchInProgress = false;', '\nfunction automationSwitchProgress', 0, 'gate');
  ok(gateBlock.length > 800, 'B0 成功切出闸门代码块', gateBlock.length);
  function makeGate(queue) {
    return new Function('log', 'autoCopyWorkerRunning', 'autoCopyQueue', 'sessionCopyLocks',
      gateBlock + '\nreturn { assertAccountSwitchIdle, forceReleaseAccountSwitchGate, clearStaleAccountSwitchGate,'
      + ' ACCOUNT_SWITCH_GATE_MAX_MS, isInProgress: () => accountSwitchInProgress,'
      + ' setAt: (v) => { accountSwitchGateAt = v; } };'
    )(() => {}, false, queue || [], new Map());
  }

  const G = makeGate();
  const rel1 = G.assertAccountSwitchIdle();
  ok(G.isInProgress() === true, 'B1 占用闸门成功');
  rel1();
  ok(G.isInProgress() === false, 'B2 正常 release 归零（零回归）');

  const staleOld = G.assertAccountSwitchIdle();
  G.forceReleaseAccountSwitchGate('test');
  const fresh = G.assertAccountSwitchIdle();
  staleOld(); // 卡死的旧流程 26 分钟后才迟到地释放
  ok(G.isInProgress() === true, 'B3 ⭐ token 守卫：迟到的 release 不能清掉新一轮闸门');
  fresh();
  ok(G.isInProgress() === false, 'B4 新一轮自己的 release 仍能正常释放');

  const r2 = G.assertAccountSwitchIdle();
  G.setAt(Date.now() - (G.ACCOUNT_SWITCH_GATE_MAX_MS + 1000));
  let staleThrew = false;
  try { G.assertAccountSwitchIdle(); } catch (_) { staleThrew = true; }
  ok(!staleThrew, 'B5 ⭐⭐ 超过硬上限的陈旧闸门被新调用者自愈接管（不再永久拒绝切号）');
  ok(G.isInProgress() === true, 'B6 自愈的同时已经占上新闸门（互斥语义不变）');
  G.forceReleaseAccountSwitchGate('cleanup');

  const r3 = G.assertAccountSwitchIdle();
  G.setAt(Date.now() - 60000);
  let freshThrew = false;
  try { G.assertAccountSwitchIdle(); } catch (_) { freshThrew = true; }
  ok(freshThrew, 'B7 未超硬上限时仍拒绝（不会误放行正在进行的切号）');
  r3();

  const Gbusy = makeGate([{ id: 'job-1' }]);
  let busyMsg = '';
  try { Gbusy.assertAccountSwitchIdle(); } catch (e) { busyMsg = String(e && e.message); }
  ok(/会话同步尚未完成/.test(busyMsg), 'B8 队列忙时的原语义逐字保留', busyMsg);
  ok(G.ACCOUNT_SWITCH_GATE_MAX_MS === 15 * 60 * 1000, 'B9 硬上限 15 分钟 > 预同步 10 分钟上限（正常流程不误伤）');

  /* ================================================================
   * C. 接线静态守卫
   * ================================================================ */
  section('C. 接线守卫');

  const preSyncBlock = sliceBetween('async function preSyncBeforeSwitch(', '\n/**\n * 「立即同步」的源账号解析', 0, 'preSync');
  const busyReturn = preSyncBlock.indexOf("return { ok: false, error: reason };");
  const leaveBefore = preSyncBlock.lastIndexOf('leaveRunner();', busyReturn);
  ok(busyReturn > 0 && leaveBefore > 0 && leaveBefore < busyReturn && busyReturn - leaveBefore < 250,
    'C1 ⭐ 闸门忙的早退分支显式 leaveRunner（旧实现每次失败泄漏一个 runner）');

  const switchAt = daemonSrc.indexOf("if (req.method === 'POST' && p === '/api/switch')");
  const cancelCheck = daemonSrc.indexOf("const stopped = new Error('用户已取消切号');", switchAt);
  const phaseSwitching = daemonSrc.indexOf("setSwitchFlowPhase('switching', { jobId:", switchAt);
  ok(cancelCheck > 0 && phaseSwitching > cancelCheck && phaseSwitching - cancelCheck < 2000,
    'C2 ⭐ 迟到的 CDP 回填在真正 switchTo 之前检查取消标记', { cancelCheck, phaseSwitching });

  ok(daemonSrc.includes("await cdpSend('Runtime.evaluate', { expression: titleExpr, returnByValue: true }, 0, 5000);"),
    'C3 标题读取明确设置 5 秒协议超时');
  ok(!/(?:preserveAccountSwitchTheme|accountSwitchThemeExpression)\s*\(/.test(daemonSrc),
    'C3b 切号不再等待外观迁移，不得复制其他账号的原生外观');

  const forceOnCancel = (daemonSrc.match(/forceReleaseAccountSwitchGate\('用户关闭弹窗/g) || []).length;
  ok(forceOnCancel >= 2, 'C4 ⭐ 取消弹窗的两条收尾路径都会释放陈旧闸门（用户可立刻重试）', forceOnCancel);

  ok(daemonSrc.indexOf('clearStaleAccountSwitchGate(); // 与手动切号同一套自愈口径') > 0,
    'C5 自动切号等待闸门时也用同一套自愈口径（不再干等 5 分钟）');
  ok(daemonSrc.indexOf("function cdpSend(method, params = {}, _retry = 0, timeoutMs = CDP_SEND_DEFAULT_TIMEOUT_MS)") > 0,
    'C6 cdpSend 默认超时参数已接线');

  /* ================================================================
   * D. 切号真生效：重启客户端 + 清除旧账号快照
   * ================================================================ */
  section('D. 切号真生效守卫');

  const restartBlock = sliceBetween('async function restartWorkBuddyForAccountSwitch(', '\nasync function reloadWorkBuddyPage()', 0, 'restartWorkBuddyForAccountSwitch');
  ok(restartBlock.includes("path.join(userDataDir, 'storage', 'skeleton', 'account-snapshot.json')"),
    'D1 ⭐ 切号重启前清除 WorkBuddy 旧账号快照缓存');
  ok(restartBlock.includes("JSON.stringify({ primary: snapshot })"), 'D2 ⭐ 首屏快照改写为目标账号，不只是删除旧缓存');
  ok(restartBlock.includes('await relaunchWorkBuddy()'), 'D3 ⭐ 切号调用 launcher 重启客户端，而非仅 Page.reload');
  ok(restartBlock.includes('await quitWorkBuddy()'), 'D4 ⭐ 重启前显式退出客户端（launcher 在 CDP 在线时只会幂等注入）');
  ok(restartBlock.includes('safeClientRunning()'), 'D5 重启前等待旧进程退出，避免双实例');
  ok(restartBlock.includes("/json/list"), 'D6 重启后等待 CDP 恢复，切号状态不会先于客户端就绪结束');

  const switchBlock = daemonSrc.slice(switchAt);
  const restartCall = switchBlock.indexOf('await restartWorkBuddyForAccountSwitch(uid)');
  const reloadCall = switchBlock.indexOf('await reloadWorkBuddyPage()');
  ok(restartCall > 0, 'D7 ⭐ 手动切号路径已接入重启函数');
  ok(reloadCall === -1,
    'D8 旧的 reloadWorkBuddyPage 不再用于切号生效路径', { restartCall, reloadCall });
  ok(daemonSrc.includes('async function currentAccountWithPageCheck()')
    && (daemonSrc.match(/current: currentAccount\(\)/g) || []).length === 0,
    'D9 账号接口对账官方页面账号，不再无条件信任登录文件');
  ok(restartBlock.includes('JSON.stringify({ primary: snapshot })')
    && restartBlock.includes('String(acct.uid || \'\') === String(targetUid || \'\')'),
    'D9b 首屏快照只在与登录文件一致时写目标账号，且不含凭据');
  ok(normalize(fs.readFileSync(path.join(repo, 'scripts', 'inject.js'), 'utf8'))
    .includes('data.current.pendingSwitch'),
    'D10 面板对账号未真正生效显示明确提示');

  const verify = new Function('currentAccount', 'cdp', 'cdpSend',
    daemonSrc.slice(daemonSrc.indexOf('async function currentAccountWithPageCheck()'), daemonSrc.indexOf('function currentAccount() {')) + '\nreturn currentAccountWithPageCheck;');
  const fileAccount = {uid:'a'};
  const readPage = (uid, connected = true) => verify(() => fileAccount, {connected, ws:{readyState:1}}, async () => {
    if (uid === null) throw new Error('unavailable');
    return {result:{value:uid}};
  })();
  ok((await readPage('a')).pageVerified === true, 'D11 页面身份匹配才能标为当前使用中');
  const mismatch = await readPage('b');
  ok(mismatch.pendingSwitch && mismatch.pageUid === 'b' && !mismatch.pageVerified, 'D12 身份不匹配不能标为已核实');
  for (const item of [['',true],[null,true],['a',false]]) {
    const local = await readPage(...item);
    ok(!local.pageVerified && !local.pendingSwitch && local.uid === 'a', 'D13 空身份、超时、断开时仅返回本地记录 '+JSON.stringify(item));
  }
  // Exercise the actual renderer projection, including promises, against synthetic values only.
  async function clientResult(service, options = {}) {
    const link = {connected:true,ws:{readyState:1}};
    let reads = 0;
    return verify(() => ++reads > 1 && options.moved ? {uid:'b'} : fileAccount, link, async (_, params) => {
      if (options.timeout) throw new Error('CDP 命令无响应');
      if (options.reconnect) link.ws = {readyState:1};
      const value = new Function('window','return ' + params.expression)({__genieAccountService:service});
      return {result:{value:params.awaitPromise ? await value : value}};
    })();
  }
  for (const [service, opts, reason] of [
    [{getAccount:()=>({uid:'a'})},{},'matched'],
    [{getAccount:async()=>({uid:'a'})},{},'matched'],
    [{getAccount:async()=>({uid:'b'})},{},'mismatch'],
    [undefined,{},'service_unavailable'], [{},{},'getter_unavailable'],
    [{getAccount:()=>null},{},'not_ready'], [{getAccount:()=>({uid:{}})},{},'invalid_identity'],
    [{getAccount:()=>({uid:' '})},{},'empty_identity'],
    [{getAccount:async()=>{throw new Error('private fixture');}},{},'client_error'],
    [null,{timeout:true},'timeout'], [{getAccount:()=>({uid:'a'})},{moved:true},'local_changed'],
    [{getAccount:()=>({uid:'a'})},{reconnect:true},'client_changed']
  ]) {
    const actual = await clientResult(service, opts);
    const source = reason === 'matched' ? 'page' : ['mismatch','client_changed','local_changed'].includes(reason) ? 'none' : 'local';
    ok(actual.identityReason === reason && actual.identitySource === source && actual.pageVerified === (reason === 'matched') &&
      actual.pendingSwitch === (reason === 'mismatch') && !JSON.stringify(actual).includes('private fixture'),
      'D14 客户端核实结果 ' + reason);
  }
  const localCheck = new Function('currentAccount','cdp','cdpSend','accountSwitchInProgress',
    daemonSrc.slice(daemonSrc.indexOf('async function currentAccountWithPageCheck()'), daemonSrc.indexOf('function currentAccount() {')) + '\nreturn currentAccountWithPageCheck;');
  const connected = {connected:true,ws:{readyState:1}};
  const emptyPage = async()=>({result:{value:{reason:'not_ready'}}});
  ok(await localCheck(()=>null,connected,emptyPage,false)() === null,'D15 无配置或配置不唯一时不推定当前账号');
  ok((await localCheck(()=>fileAccount,connected,emptyPage,true)()).identitySource === 'none','D16 切号进行中不提前显示当前');
  let localReads = 0;
  ok((await localCheck(()=>++localReads===1 ? fileAccount : {uid:'b'},connected,emptyPage,false)()).identitySource === 'none','D17 页面为空且前后配置变化时不采信旧值');
  ok((await readPage('a',false)).identitySource === 'none','D18 断线状态不能算本地确认');
  clearInterval(keepAlive);
  console.log('\n===== 结果：' + pass + ' 通过 / ' + failures.length + ' 失败 =====');
  if (failures.length) {
    for (const f of failures) console.log('  - ' + f);
    process.exitCode = 1;
  }
})();
