'use strict';

// 启动器与自动化故障行为回归。只使用虚拟进程、独立临时数据目录和内存事件接收器。
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Module = require('module');

const ROOT = path.resolve(__dirname, '..');
let pass = 0, failed = 0;
function ok(name, cond) {
  try {
    assert.ok(cond, name);
    pass++;
    console.log('  ok   ' + name);
  } catch (e) {
    failed++;
    console.error('  FAIL ' + name + ' -> ' + e.message);
  }
}
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const launcher = read('scripts/win-launcher.js');
const sentry = read('scripts/sentry-report.js');
const daemon = read('scripts/daemon.js');
const auto = require('../scripts/automation.js');
function section(source, from, to) {
  const start = source.indexOf(from), end = source.indexOf(to, start);
  assert.ok(start >= 0 && end > start, from);
  return source.slice(start, end);
}
const { execFileSync, spawnSync } = require('child_process');
execFileSync(process.execPath, ['--check', path.join(ROOT, 'scripts/win-launcher.js')]);
ok('启动脚本行尾纯一', !(launcher.includes('\r\n') && /(?<!\r)\n/.test(launcher)));

// [B] PowerShell UTF-8 输出编码覆盖所有含中文脚本
const psFiles = fs.readdirSync(path.join(ROOT, 'scripts')).filter((f) => f.endsWith('.ps1'));
const chinesePs = psFiles.filter((f) => /[^\x00-\x7F]/.test(read('scripts/' + f)));
ok('B1 含中文的 PowerShell 脚本全部设置 $OutputEncoding 与 Console::OutputEncoding',
  chinesePs.length >= 7 && chinesePs.every((f) => {
    const src = read('scripts/' + f);
    return /\$OutputEncoding\s*=/.test(src) && /\[Console\]::OutputEncoding\s*=\s*\[Text\.UTF8Encoding\]::new\(\$false\)/.test(src);
  }));
ok('B2 windows-process-boundary.ps1 编码设置位于首个中文 throw 之前',
  (() => {
    const src = read('scripts/windows-process-boundary.ps1');
    const enc = src.indexOf('[Console]::OutputEncoding');
    const firstThrow = src.indexOf("throw '进程命令行为空");
    return enc > 0 && firstThrow > 0 && enc < firstThrow;
  })());
ok('B3 PowerShell 脚本带 UTF-8 BOM 且行尾一致',
  chinesePs.every((f) => {
    const buf = fs.readFileSync(path.join(ROOT, 'scripts', f));
    const s = buf.toString('utf8');
    const crlf = (s.match(/\r\n/g) || []).length, lf = (s.match(/(?<!\r)\n/g) || []).length;
    return buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf && !(crlf > 0 && lf > 0);
  }));

if (process.platform === 'win32') {
  const script = `. .\\scripts\\windows-process-boundary.ps1; try { ConvertTo-WindowsCommandLineArgs ' ' } catch { [Console]::Error.WriteLine($_.Exception.Message); exit 7 }`;
  const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { cwd: ROOT, encoding: 'utf8', timeout: 15000 });
  assert.equal(result.status, 7, String(result.error || result.stderr));
  assert.match(result.stderr, /进程命令行为空或包含非法字符/);
  assert.ok(!result.stderr.includes('\uFFFD'));
}

const captured = [];
const sandbox = {
  module: { exports: {} }, exports: {}, __dirname: path.join(ROOT, 'scripts'), __filename: path.join(ROOT, 'scripts', 'sentry-report.js'),
  require: Module.createRequire(path.join(ROOT, 'scripts', 'sentry-report.js')), process: { env: {}, platform: 'win32', version: 'v22.23.1' }, console,
  Buffer, URL, Date, Math, JSON, Error, RegExp, String, Number, Object, Array, Promise,
};
vm.createContext(sandbox);
vm.runInContext(sentry + '\ninstallationId = () => "test-installation";\ncaptureEvent = (event) => { globalThis.__captured.push(event); return Promise.resolve(); };',
  sandbox, { filename: 'sentry-report.js' });
sandbox.__captured = captured;
const captureException = sandbox.module.exports.captureException;
const { captureMessage, startupFailureKind } = sandbox.module.exports;
const stage = 'windows-native-launcher-uncaught';
function classify(value, opts = {}) {
  const error = value instanceof Error ? value : new Error(value);
  captureException(error, { stage, extra: { parentExists: true }, ...opts });
  return captured.at(-1);
}
const idA = classify('Cannot verify node process identity for PID 19952');
const idB = classify('Cannot verify node process identity for PID 88888');
ok('进程身份安全中止带 warning 标签', idA.level === 'warning' && idA.tags.defensive === 'true');
ok('同一根因不同 PID 稳定聚合', idA.fingerprint[1] === 'process-identity' && String(idA.fingerprint) === String(idB.fingerprint));
ok('保留堆栈及上下文', idA.exception.values[0].stacktrace.frames.length && idA.extra.parentExists);
const pathMiss = classify('本地化文案', { stage: 'windows-native-launcher-workbuddy-path' });
captureMessage('未找到 WorkBuddy.exe', { stage: 'windows-launcher-workbuddy-path' });
ok('消息与异常入口共享路径分类', captured.at(-1).level === 'warning' && pathMiss.fingerprint[1] === 'client-path' && String(pathMiss.fingerprint) === String(captured.at(-1).fingerprint));
for (const value of ['spawnSync powershell ETIMEDOUT', 'CIM process query exited with status 1', '安装文件仍在变化或尚不完整', '等待 daemon 完整身份校验超时', new TypeError('未找到 WorkBuddy.exe')]) {
  const event = classify(value);
  ok('不误降级：' + value, event.level === 'error' && !event.tags.defensive && !event.fingerprint);
}
ok('非启动阶段不按文案降级', !classify('未找到 WorkBuddy.exe', { stage: 'daemon-api-route' }).fingerprint);
ok('显式级别和分组保留', classify('未找到 WorkBuddy.exe', {level:'fatal', fingerprint:['custom']}).level === 'fatal' && classify('ordinary', {fingerprint:['custom']}).fingerprint[0] === 'custom');

// 直接执行生产入口，替换外部依赖，验证停止顺序和退出协议而不是匹配实现文本。
const startup = section(launcher, 'function clientPathError()', 'function launchWorkBuddy(wb)') +
  section(launcher, 'const EXIT_CDP_TIMEOUT =', 'function isAccessDeniedStopError(') +
  section(launcher, 'async function nativeStartupMain()', '// ---------- legacy script entry');
function harness(cdp, options = {}) {
  const events = [];
  const context = {
    events, path, process: {pid: 1}, DATA_DIR: 'mock', SCRIPTS_DIR: 'mock',
    fs: {mkdirSync() {}, existsSync: () => true, statSync: file => ({ isFile: () => file !== 'missing' })},
    log() {}, console: {error() {}}, configureCdpPort() {}, configureUiPort() {},
    isWorkBuddyCdp: () => cdp.shift(), ensureDaemonNative() {}, injectNowOrPending() { events.push('ready'); },
    nativeWorkBuddyRunning: () => !events.includes('stop'),
    findWorkBuddyNative() { events.push('discover'); return events.includes('stop') ? null : 'portable.exe'; },
    nativeWorkBuddyDiscoverySummary: () => ({}), nativeWorkBuddyProcessSummary: () => ({}),
    tryStopNativeWorkBuddy() { events.push('stop'); return true; }, sleep() {},
    waitForWorkBuddyCdpNative(binary) { events.push(binary); return true; },
    startupFailureKind, captureException, ...options,
  };
  vm.runInNewContext(startup, context);
  return context;
}
async function main() {
  const live = harness([true,true]);
  ok('客户端正常时不重启、不扫描', await live.nativeStartupMain() === 0 && live.events.join() === 'ready');
  const lost = harness([true,false]);
  ok('原进程是唯一路径来源，先探测再关闭', await lost.nativeStartupMain() === 0 && lost.events.join() === 'discover,stop,portable.exe,ready');
  for (const binary of [null, 'missing']) {
    const unavailable = harness([true,false], {findWorkBuddyNative: () => binary});
    const exit = await unavailable.nativeStartupMain().catch(unavailable.reportNativeFailure);
    ok('无有效路径时保留原进程：' + binary, exit === 2 && !unavailable.events.includes('stop'));
  }
  const changed = harness([false,false], {ensureDaemonNative() { changed.fs.statSync = () => undefined; }});
  ok('初始化期间路径失效时不停止旧进程', await changed.nativeStartupMain().catch(changed.reportNativeFailure) === 2 && !changed.events.includes('stop'));
  const h = harness([], {captureException: async () => { throw new Error('offline'); }});
  for (const [kind, code] of [['client-path',2],['privilege-stop',11],['process-identity',12],['preserve-lifecycle',13],['install-conflict',21],['client-exit',22],['daemon-timeout',23],['install-files',24],['port-unavailable',25],['unknown',4]]) {
    ok('无 PowerShell 且上报失败仍返回原生原因码 ' + code, await h.reportNativeFailure(Object.assign(new Error('fixture'), {startupKind:kind})) === code);
  }
  ok('未知 helper 失败不当权限问题处理', await h.reportNativeFailure(h.nativeHelperFailure('无法停止旧版 WorkDaddy 后台进程', 4)) === 4);
  ok('原生身份不匹配与权限错误分别处理', await h.reportNativeFailure(h.nativeHelperFailure('fixture',12)) === 12 && await h.reportNativeFailure(h.nativeHelperFailure('fixture',11)) === 11);
  const entry = section(launcher, "if (require.main === module && process.env.WBSWITCH_NATIVE_LAUNCHER === '1')", '} else if (require.main === module)') + '}';
  const mod = {}; let attempts = 0;
  const result = await new Promise(resolve => vm.runInNewContext(entry, {
    module:mod, require:{main:mod}, process:{env:{WBSWITCH_NATIVE_LAUNCHER:'1'},exit:resolve},
    nativeStartupMain:async()=>{throw h.clientPathError();}, reportNativeFailure:h.reportNativeFailure,
    showWindowsMessageBox(){ attempts++; }, EXIT_UNCAUGHT:4,
  }));
  ok('原生错误只有 Go 负责弹窗', result === 2 && attempts === 0);

  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'wd-store-check-'));
  const file = auto.storePath(dir);
  const task = { id:'fixture', name:'fixture', schemaVersion:2, trigger:{type:'manual'}, steps:[{op:'logic.delay', ms:1}] };
  for (const text of ['{', '{}', '{"items":false}', '[null]', '[{"steps":{}}]', '[{"steps":[null]}]']) {
    fs.writeFileSync(file, text);
    for (const action of [() => auto.readAutomations(dir), () => auto.writeAutomations(dir,[task]), () => auto.writeAutomations(dir,[],{allowEmpty:true})]) {
      assert.throws(action, {code:'AUTOMATION_CONFIG_CORRUPT',statusCode:409});
    }
    ok('读写保护保留原始内容：' + text, fs.readFileSync(file,'utf8') === text);
  }
  const ctx = { handleApiRoute:()=>auto.readAutomations(dir), json:(_,status,data)=>({status,data}), captureException:()=>assert.fail('unexpected report'), log(){} };
  vm.runInNewContext(section(daemon, 'function automationFailure(', '// ===== 电脑休眠控制'), ctx);
  const reply = ctx.handleApi({},{});
  ok('列表读取返回可识别的 409', reply.status === 409 && reply.data.code === 'AUTOMATION_CONFIG_CORRUPT');
  const {inboxDir} = auto.agentBridgePaths(dir);
  fs.mkdirSync(inboxDir,{recursive:true});
  const pending = path.join(inboxDir,'pending.json');
  fs.writeFileSync(pending,JSON.stringify(task));
  const imports = () => auto.importAgentInbox(dir,{settleMs:0});
  ok('损坏期间不消耗待导入请求', imports().length === 0 && fs.existsSync(pending));
  fs.writeFileSync(file,'{"items":[]}');
  ok('恢复后导入一次且仅一次', imports()[0]?.ok && imports().length === 0 && auto.readAutomations(dir)[0].id === task.id);
  console.log('test-sentry-new-bug-fixes: ' + pass + ' passed, ' + failed + ' failed');
  if (failed) process.exitCode = 1;
}
main().catch(error => { console.error(error); process.exitCode = 1; });
