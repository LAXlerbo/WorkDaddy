'use strict';
/*
 * test-workbuddy-cdp-launch.js —— Windows 官方客户端 CDP 启动兼容回归。
 *
 * 覆盖：
 *   [A] 版本判据：按实际启动二进制的 versions\<ver>\<prod>-app.exe 判断是否注入 NODE_ENV
 *   [B] 子进程环境：大小写别名清理、父进程不被污染、非目标场景保持原样
 *   [C] 版本化主程序解析：按版本号倒序、缺省/异常回退、profile 边界
 *   [D] 启动器与守护进程接线及 CRLF
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const MOD = require('../scripts/workbuddy-launch-env.js');
const { getWorkBuddyLaunchEnv, needsWorkBuddyCdpEnv, resolveVersionedOfficialMain } = MOD;

const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const tmpDir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'wd-cdp-launch-'));
const CN = { id: 'workbuddy-cn', dataRoot: path.join(tmpDir(), '.workbuddy'), customTarget: false };
const AI = { id: 'workbuddy-ai', dataRoot: path.join(tmpDir(), '.workbuddy-ai'), customTarget: false };
const bin = (version, exe = 'WorkBuddy-app.exe') => path.win32.join('C:\\Apps\\WorkBuddy', 'versions', version, exe);

// ===== A. 版本判据 =====
test('A1 版本边界从 5.14.1 起生效', () => {
  for (const [version, enabled] of [
    ['5.13.99', false], ['5.14.0', false], ['unknown', false], ['5.14.1-beta', false],
    ['5.14.1', true], ['5.14.1.0', true], ['5.14.10', true], ['5.15.0', true], ['6.0.0', true],
  ]) {
    assert.equal(needsWorkBuddyCdpEnv('workbuddy-cn', bin(version), 9222), enabled, version);
  }
});

test('A2 AI 渠道按 WorkBuddyAI-app.exe 判定', () => {
  assert.equal(needsWorkBuddyCdpEnv('workbuddy-ai', bin('5.14.1', 'WorkBuddyAI-app.exe'), 9222), true);
  assert.equal(needsWorkBuddyCdpEnv('workbuddy-ai', bin('5.14.1', 'WorkBuddy-app.exe'), 9222), false);
  assert.equal(needsWorkBuddyCdpEnv('workbuddy-cn', bin('5.14.1', 'WorkBuddyAI-app.exe'), 9222), false);
});

test('A3 非法端口、非版本化路径与其它 profile 一律不启用', () => {
  for (const port of [undefined, 0, -1, 0.5, 65536, NaN, '9222']) {
    assert.equal(needsWorkBuddyCdpEnv('workbuddy-cn', bin('5.14.1'), port), false, String(port));
  }
  for (const other of ['C:\\Apps\\WorkBuddy\\WorkBuddy.exe', bin('5.14.1', 'Other-app.exe'), '']) {
    assert.equal(needsWorkBuddyCdpEnv('workbuddy-cn', other, 9222), false, other);
  }
  assert.equal(needsWorkBuddyCdpEnv('codebuddy-cn', bin('5.14.1'), 9222), false);
});

// ===== B. 子进程环境 =====
test('B1 命中版本 threshold 时仅子进程设 NODE_ENV 且清掉大小写别名', () => {
  const dataDir = tmpDir();
  const parent = Object.freeze({ Node_Env: 'production', PATH: 'C:\\bin' });
  const env = getWorkBuddyLaunchEnv(CN, dataDir, 'win32', parent, { binary: bin('5.14.1'), cdpPort: 9222 });
  assert.equal(env.NODE_ENV, 'development');
  assert.equal(Object.hasOwn(env, 'Node_Env'), false);
  assert.equal(env.PATH, 'C:\\bin');
  assert.equal(parent.Node_Env, 'production');
});

test('B2 未命中版本或缺少参数时保留原有 NODE_ENV', () => {
  const dataDir = tmpDir();
  const parent = { NODE_ENV: 'production' };
  for (const opts of [
    { binary: bin('5.14.0'), cdpPort: 9222 },
    { binary: bin('5.14.1'), cdpPort: undefined },
    undefined,
  ]) {
    assert.equal(getWorkBuddyLaunchEnv(CN, dataDir, 'win32', parent, opts).NODE_ENV, 'production');
  }
  assert.equal(getWorkBuddyLaunchEnv({ ...CN, customTarget: true }, dataDir, 'win32', parent, { binary: bin('5.14.1'), cdpPort: 9222 }).NODE_ENV, 'production');
  assert.equal(getWorkBuddyLaunchEnv(CN, tmpDir(), 'darwin', parent, { binary: bin('5.14.1'), cdpPort: 9222 }).NODE_ENV, 'production');
});

// ===== C. 版本化主程序解析 =====
function fakeIo(dirs) {
  return {
    readdirSync(dir) {
      assert.match(dir, /versions$/);
      return Object.keys(dirs).map((name) => ({ name, isDirectory: () => true }));
    },
    statSync(file) {
      const m = /[\\/]versions[\\/]([^\\/]+)[\\/]([^\\/]+)$/.exec(file);
      if (m && dirs[m[1]] && dirs[m[1]].includes(m[2])) return { isFile: () => true };
      throw new Error('ENOENT');
    },
  };
}

test('C1 按版本号倒序取最新版本目录中的官方主程序', () => {
  const rootExe = 'C:\\Apps\\WorkBuddy\\WorkBuddy.exe';
  const io = fakeIo({ '5.13.2': ['WorkBuddy-app.exe'], '5.14.10': ['WorkBuddy-app.exe'], '5.14.1': ['WorkBuddy-app.exe'], '5.9.3': ['WorkBuddy-app.exe'] });
  assert.equal(resolveVersionedOfficialMain(CN, rootExe, io), path.win32.join('C:\\Apps\\WorkBuddy', 'versions', '5.14.10', 'WorkBuddy-app.exe'));
});

test('C2 无 versions 目录、无合法版本目录或自定义目标时回退空串', () => {
  const rootExe = 'C:\\Apps\\WorkBuddy\\WorkBuddy.exe';
  assert.equal(resolveVersionedOfficialMain(CN, rootExe, fakeIo({})), '');
  assert.equal(resolveVersionedOfficialMain(CN, rootExe, fakeIo({ 'beta': ['WorkBuddy-app.exe'] })), '');
  assert.equal(resolveVersionedOfficialMain({ ...CN, customTarget: true }, rootExe, fakeIo({ '5.14.1': ['WorkBuddy-app.exe'] })), '');
  assert.equal(resolveVersionedOfficialMain({ id: 'codebuddy-cn', customTarget: false }, rootExe, fakeIo({ '5.14.1': ['WorkBuddy-app.exe'] })), '');
  assert.equal(resolveVersionedOfficialMain(CN, 'C:\\Apps\\Other\\Other.exe', fakeIo({ '5.14.1': ['WorkBuddy-app.exe'] })), '');
});

test('C3 已经是版本化主程序时原样返回（存在）或空串（不存在）', () => {
  const versioned = bin('5.13.2');
  assert.equal(resolveVersionedOfficialMain(CN, versioned, fakeIo({ '5.13.2': ['WorkBuddy-app.exe'] })), versioned);
  assert.equal(resolveVersionedOfficialMain(CN, versioned, fakeIo({})), '');
});

test('C4 AI 渠道解析 WorkBuddyAI-app.exe', () => {
  const rootExe = 'C:\\Apps\\WorkBuddyAI\\WorkBuddyAI.exe';
  const io = fakeIo({ '5.14.1': ['WorkBuddyAI-app.exe'] });
  assert.equal(resolveVersionedOfficialMain(AI, rootExe, io), path.win32.join('C:\\Apps\\WorkBuddyAI', 'versions', '5.14.1', 'WorkBuddyAI-app.exe'));
});

// ===== D. 接线与文件纪律 =====
test('D1 启动器按版本化主程序启动并传入实际二进制与端口', () => {
  const wl = read('scripts/win-launcher.js');
  assert.match(wl, /resolveVersionedOfficialMain\(PROFILE, rootBinary\) \|\| rootBinary/);
  assert.match(wl, /getWorkBuddyLaunchEnv\(PROFILE, DATA_DIR, process\.platform, process\.env, \{ binary: wb, cdpPort: CDP_PORT \}\)/);
});

test('D2 守护进程重启路径同样解析版本化主程序并传入实际二进制与端口', () => {
  const dm = read('scripts/daemon.js');
  assert.match(dm, /if \(IS_WIN\) command = resolveVersionedOfficialMain\(PROFILE, command\) \|\| command;/);
  assert.match(dm, /getWorkBuddyLaunchEnv\(PROFILE, DATA_DIR, process\.platform, process\.env, \{ binary: command, cdpPort: port \}\)/);
});

test('D3 workbuddy-launch-env.js 保持纯 CRLF', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'scripts', 'workbuddy-launch-env.js'), 'utf8');
  assert.ok(raw.includes('\r\n'));
  assert.equal((raw.match(/(^|[^\r])\n/g) || []).length, 0);
});
