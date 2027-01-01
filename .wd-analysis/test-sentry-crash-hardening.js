'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const assert = require('node:assert/strict');
const { redactText } = require('../scripts/sentry-report.js');

let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); process.exitCode = 1; }
}
const daemonSrc = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'daemon.js'), 'utf8').replace(/\r\n/g, '\n');
const launcherSrc = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'win-launcher.js'), 'utf8').replace(/\r\n/g, '\n');
function sliceFn(src, signature, nextMarker) {
  const s = src.indexOf(signature);
  const e = src.indexOf(nextMarker, s);
  assert.ok(s >= 0 && e > s, 'slice not found: ' + signature);
  return src.slice(s, e);
}

(async () => {
  // [A] 脱敏：用户目录、Home 与凭据不得进入上报
  const sample = 'C:\\Users\\Alice\\.workbuddy\\settings.json EPERM token=abc123 ' + os.homedir();
  const safe = redactText(sample);
  ok(!safe.includes('Alice') && !safe.includes(os.homedir()) && !safe.includes('abc123') && safe.includes('<USER>') && safe.includes('<redacted>'),
    'redactText 同时脱敏 Windows/macOS 用户主目录与凭据');

  // [B] ensureSettingsDirectory / settingsDirState 真实执行
  const helpersSrc = sliceFn(daemonSrc, 'function ensureSettingsDirectory(', 'function writeWorkbuddySettings(');
  const helpers = vm.runInNewContext(helpersSrc + '\nthis.ensureSettingsDirectory = ensureSettingsDirectory; this.settingsDirState = settingsDirState; this;',
    { fs, path, redactText });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-settings-dir-'));
  try {
    const nested = path.join(tmp, 'a', 'b');
    helpers.ensureSettingsDirectory(nested);
    ok(fs.statSync(nested).isDirectory(), 'ensureSettingsDirectory 正常创建嵌套目录');

    let mkdirCalls = 0;
    const eexistFs = {
      ...fs,
      mkdirSync() { mkdirCalls++; const e = new Error('EEXIST'); e.code = 'EEXIST'; throw e; },
      statSync: () => ({ isDirectory: () => true }),
    };
    const eexistHelpers = vm.runInNewContext(helpersSrc + '\nthis.ensureSettingsDirectory = ensureSettingsDirectory; this;', { fs: eexistFs, path, redactText });
    eexistHelpers.ensureSettingsDirectory(nested);
    ok(mkdirCalls === 1, 'EEXIST 且目标确为目录时直接视为成功，不误报崩溃');

    let failCalls = 0;
    const brokenFs = { ...fs, mkdirSync() { failCalls++; throw new Error('EPERM: mkdir ' + path.join(os.homedir(), '.workbuddy')); } };
    const brokenHelpers = vm.runInNewContext(helpersSrc + '\nthis.ensureSettingsDirectory = ensureSettingsDirectory; this.settingsDirState = settingsDirState; this;', { fs: brokenFs, path, redactText });
    let caught = null;
    try { brokenHelpers.ensureSettingsDirectory(nested); } catch (e) { caught = e; }
    ok(!!caught && failCalls === 4, '持续失败时有限重试 4 次后抛出原始错误');

    const state = brokenHelpers.settingsDirState(nested, caught);
    ok(!JSON.stringify(state).includes(os.homedir()) && !JSON.stringify(state).includes('Alice') &&
      state.errorMessage.includes('<HOME>') && state.errorCode === 'unknown' && state.syscall === 'unknown' &&
      typeof state.exists === 'boolean' && typeof state.isDir === 'boolean' &&
      typeof state.parentExists === 'boolean' && typeof state.parentIsDir === 'boolean' && typeof state.writable === 'boolean',
      'settingsDirState 上报脱敏后的 errorMessage 与目录存在/可写状态，不泄露主目录');
  } finally {
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  }

  // [C] readSessionState 播种失败上报扩展字段与防重复
  const seedSrc = sliceFn(daemonSrc, 'function readSessionState()', 'function writeSessionState(');
  const reported = [];
  let seedWrites = 0;
  const seedCtx = {
    SESS_NS: 'session', SESS_DEFAULT_PHRASES: ['继续执行'], sessionSeedPersistReported: false,
    Date, JSON, String, Array, Object, Error, process, path,
    readWorkbuddySettings: () => ({}),
    writeWorkbuddySettings: () => { seedWrites++; throw new Error('EPERM: mkdir ' + path.join(os.homedir(), '.workbuddy')); },
    workbuddySettingsPath: () => path.join(os.homedir(), '.workbuddy', 'settings.json'),
    sessBuild: (st, phrases) => ({ st, phrases }),
    captureException: (err, opts) => { reported.push({ err, opts }); return Promise.resolve(); },
    redactText,
  };
  const seedHelpersSrc = sliceFn(daemonSrc, 'function settingsDirState(', 'function writeWorkbuddySettings(');
  vm.runInNewContext(seedHelpersSrc + '\n' + seedSrc + '\nthis.readSessionState = readSessionState;', seedCtx);
  const r1 = seedCtx.readSessionState();
  const r2 = seedCtx.readSessionState();
  ok(r1.phrases.length === 1 && r1.phrases[0].text === '继续执行' && seedWrites === 2,
    '播种持久化失败时仍返回内存态默认短语，不阻断会话设置读取');
  ok(reported.length === 1 && reported[0].opts.stage === 'session-seed-persist' &&
    reported[0].opts.extra.errorMessage.includes('<HOME>') &&
    typeof reported[0].opts.extra.writable === 'boolean' && Object.hasOwn(reported[0].opts.extra, 'exists'),
    '仅上报一次，且附带脱敏 errorMessage 与目录状态');
  ok(!JSON.stringify(reported).includes(os.homedir()), '播种上报内容不含真实用户目录');

  // [D] win-launcher 归因辅助函数
  const logDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-launcher-log-'));
  let tail = '';
  const auxSrc = sliceFn(launcherSrc, 'function clientBinaryVersion(', 'function readApiToken(');
  const aux = vm.runInNewContext(auxSrc + '\nthis.clientBinaryVersion = clientBinaryVersion; this.startupLogTail = startupLogTail; this;',
    { fs, path, DATA_DIR: logDir, redactText });
  ok(aux.clientBinaryVersion('C:\\Program Files\\WorkBuddy\\app-1.2.17\\WorkBuddy.exe') === '1.2.17' &&
    aux.clientBinaryVersion('WorkBuddy.exe') === '', 'clientBinaryVersion 仅解析版本号，不泄露路径');
  try {
  fs.writeFileSync(path.join(logDir, 'launcher.log'),
    Array.from({ length: 40 }, (_, i) => '[launcher] line ' + i + ' ' + path.join(os.homedir(), '.workbuddy') + ' token=xyz').join('\n'));
  tail = aux.startupLogTail();
  } finally { try { fs.rmSync(logDir, { recursive: true, force: true }); } catch (_) {} }
  ok(tail.includes('line 39') && !tail.includes('line 1 ') && !tail.includes(os.homedir()) && !tail.includes('xyz') && tail.length <= 2000,
    'startupLogTail 采集尾部、截断限长并脱敏用户目录与凭据');

  // [E] waitForWorkBuddyCdpNative：进程已退出时直接重启一次，再失败才上报
  const waitSrc = sliceFn(launcherSrc, 'async function waitForWorkBuddyCdpNative(', 'function nativeLaunchFailed(');
  const failedFnSrc = sliceFn(launcherSrc, 'function nativeLaunchFailed(', 'async function nativeStartupMain(');
  function makeHarness({ launches, cdpReady = () => false, running = () => false, timeoutMs = 10000 }) {
    let now = 1000000;
    const launchesCopy = launches.slice();
    const logs = [];
    let launchIndex = 0;
    let nativeLaunchState = null;
    const ctx = {
      Date: { now: () => now },
      console, JSON, String, Number, Boolean,
      process: { env: {} },
      CDP_PORT: 9233,
      CDP_STARTUP_TIMEOUT_MS: timeoutMs,
      get nativeLaunchState() { return nativeLaunchState; },
      set nativeLaunchState(v) { nativeLaunchState = v; },
      launchWorkBuddy: () => launchesCopy[Math.min(launchIndex++, launchesCopy.length - 1)],
      log: (m) => logs.push(m),
      sleep: async (ms) => { now += ms; },
      cdpPortCandidates: () => [9233],
      isWorkBuddyCdpAt: async () => cdpReady(launchIndex, now),
      nativeWorkBuddyRunning: () => running(),
      requireNativeClient: binary => binary,
      tryStopNativeWorkBuddy: () => true,
      nativeWorkBuddyProcessSummary: () => ({ count: 0 }),
      nativeWorkBuddyDiscoverySummary: () => ({ completed: true }),
      clientBinaryVersion: aux.clientBinaryVersion,
      startupLogTail: aux.startupLogTail,
      writeCdpPortFile: () => {},
      path,
    };
    vm.runInNewContext(failedFnSrc + '\n' + waitSrc + '\nthis.waitForWorkBuddyCdpNative = waitForWorkBuddyCdpNative;', ctx);
    return { run: (binary) => ctx.waitForWorkBuddyCdpNative(binary), logs, get launches() { return launchIndex; } };
  }
  const crash = { method: 'node-spawn', pid: 37268, errorCode: null, exitCode: 3221226505, signal: null };
  const healthy = { method: 'node-spawn', pid: 37269, errorCode: null, exitCode: null, signal: null };
  const hA = makeHarness({ launches: [crash, healthy], cdpReady: (idx) => idx >= 2 });
  ok(await hA.run('C:\\Program Files\\WorkBuddy\\app-2.0.6\\WorkBuddy.exe') === true && hA.launches === 2 &&
    hA.logs.some((l) => l.includes('直接重启一次')), '客户端 0xC0000409 崩溃且无残留进程时直接重启一次并恢复');

  const hB = makeHarness({ launches: [crash, crash], timeoutMs: 4000 });
  let thrown = null;
  try { await hB.run('C:\\Program Files\\WorkBuddy\\app-2.0.6\\WorkBuddy.exe'); } catch (e) { thrown = e; }
  ok(!!thrown && hB.launches === 2 && thrown.sentryStage === 'windows-native-launcher-workbuddy-exit' &&
    thrown.sentryExtra.exitCodeHex === '0xC0000409' && thrown.sentryExtra.relaunchAttempted === true &&
    thrown.sentryExtra.initialLaunch.exitCode === 3221226505 && thrown.sentryExtra.clientVersion === '2.0.6' &&
    thrown.sentryExtra.clientBinary === 'WorkBuddy.exe' && typeof thrown.sentryExtra.startupLogTail === 'string',
    '重启后仍失败才上报，且携带十六进制退出码、首次失败状态、客户端版本与启动日志尾部');

  const spawnErr = { method: 'node-spawn', pid: null, errorCode: 'ENOENT', exitCode: null, signal: null };
  const hC = makeHarness({ launches: [spawnErr], timeoutMs: 3000 });
  let spawnThrown = null;
  try { await hC.run('WorkBuddy.exe'); } catch (e) { spawnThrown = e; }
  ok(!!spawnThrown && hC.launches === 1, 'spawn 错误（路径/权限问题）不触发无意义重启');

  const hD = makeHarness({ launches: [crash, healthy], running: () => true, cdpReady: (idx) => idx >= 2 });
  ok(await hD.run('WorkBuddy.exe') === true && hD.logs.some((l) => l.includes('精确停止后重试')),
    '同 profile 残留进程仍走原有精确停止重试路径');

  console.log('test-sentry-crash-hardening: ' + pass + ' passed, ' + failed + ' failed');
  if (failed) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
