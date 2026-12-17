'use strict';
/**
 * test-official-auth-mirror.js —— 2026-12-16
 * 真机根因：官方 WorkBuddy 5.13.1 把认证存储迁到 <WORKBUDDY_CONFIG_DIR>/auth/，
 * 插件切号只写 CodeBuddyExtension 旧路径 ⇒ 面板新账号、官方旧账号，重启无效。
 * 本套件切片 mirrorOfficialAuthStore 真跑（临时目录，不碰真机凭据）：
 *   A 已迁移 → 新路径同名文件与旧路径字节一致、0600、清 logged-out
 *   B 未迁移 → 不凭空创建文件
 *   C 已经是同一路径 → 跳过
 *   D 失败路径如实抛错（非 macOS）
 *   E 静态接线：switchTo 写旧路径后调用镜像、返回值带 officialAuthFile
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const assert = require('node:assert/strict');

const ROOT = path.join(__dirname, '..');
const LIB_SRC = fs.readFileSync(path.join(ROOT, 'scripts', 'lib.js'), 'utf8').replace(/\r\n/g, '\n');
const a = LIB_SRC.indexOf('function mirrorOfficialAuthStore(');
const b = LIB_SRC.indexOf('function switchTo(', a);
assert(a >= 0 && b > a, 'mirrorOfficialAuthStore 切片锚点缺失');
const FN = LIB_SRC.slice(a, b);

let pass = 0;
const failures = [];
function ok(cond, label, extra) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else {
    failures.push(label.split(' ')[0]);
    console.log('  FAIL ' + label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
    process.exitCode = 1;
  }
}

function makeMirror(opts) {
  const fakeProcess = { env: opts.env || {}, pid: process.pid };
  const retired = [];
  const logs = [];
  const fn = new Function(
    'fs', 'path', 'process', 'AUTH_FILE', 'ACTIVE_PROFILE', 'safeAuthFileName', 'IS_MAC', 'retireLogoutMarker',
    FN + '\nreturn mirrorOfficialAuthStore;'
  )(
    opts.fs || fs, path, fakeProcess, opts.authFile, opts.profile,
    (name) => !!name && name.length <= 255 && path.basename(name) === name && /\.info$/i.test(name),
    !!opts.isMac,
    (log, file) => { retired.push(file); log('retire ' + file); return true; }
  );
  return { fn, retired, logs: (m) => logs.push(m), logList: logs };
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-auth-mirror-'));
const ENCRYPTED = JSON.stringify({
  auth: { accessToken: '$wbEncrypted', refreshToken: '$wbEncrypted' },
  account: { uid: 'target-uid', nickname: { $wbEncrypted: 1, envelope: 'ciphertext' } },
});
try {
  const cnProfile = { capabilities: { accounts: true }, dataRoot: path.join(tmp, 'cn-root') };

  // A 已迁移：新文件存在 + .migrated 标记 → 镜像
  const dirA = path.join(tmp, 'a');
  const officialDirA = path.join(dirA, 'auth');
  fs.mkdirSync(officialDirA, { recursive: true });
  const oldFileA = path.join(dirA, 'old', 'workbuddy-desktop.info');
  fs.mkdirSync(path.dirname(oldFileA), { recursive: true });
  const officialA = path.join(officialDirA, 'workbuddy-desktop.info');
  fs.writeFileSync(officialA, 'OLD-ACCOUNT', { mode: 0o600 });
  fs.writeFileSync(officialA + '.migrated', '{"result":"copied"}');
  fs.writeFileSync(officialA + '.logged-out', 'x');
  // 透传真实文件操作，只记录权限请求；Windows 的 stat.mode 不能反映 NTFS ACL。
  let createMode, finalMode;
  const observedFs = Object.create(fs);
  observedFs.writeFileSync = (file, data, options) => {
    if (file === officialA + '.wbswitch.tmp') createMode = options?.mode;
    return fs.writeFileSync(file, data, options);
  };
  observedFs.chmodSync = (file, mode) => {
    if (file === officialA) finalMode = mode;
    return fs.chmodSync(file, mode);
  };
  const m = makeMirror({
    fs: observedFs,
    env: { WORKBUDDY_CONFIG_DIR: dirA },
    authFile: oldFileA, profile: cnProfile,
  });
  const resultA = m.fn(oldFileA, ENCRYPTED, m.logs);
  ok(resultA === officialA, 'A1 已迁移时返回官方路径');
  ok(fs.readFileSync(officialA, 'utf8') === ENCRYPTED, 'A2 ⭐ 新路径字节与旧路径原始字节完全一致（不解密落盘）');
  const actualMode = fs.statSync(officialA).mode & 0o777;
  const win = process.platform === 'win32';
  const modeOk = win ? (actualMode & 0o600) === 0o600 : actualMode === 0o600;
  ok(createMode === 0o600 && finalMode === 0o600 && modeOk,
    win ? 'A3 创建和 chmod 均请求 0600，Windows 文件可读写' : 'A3 创建、chmod 和落盘权限均为 0600',
    { platform: process.platform, createMode, finalMode, actualMode: actualMode.toString(8) });
  ok(m.retired.includes(officialA), 'A4 同步时清理官方路径的 logged-out 标记');
  ok(!fs.existsSync(officialA + '.wbswitch.tmp'), 'A5 临时文件已 rename 清理');

  // 原始字节里含 $wbEncrypted 字面量（不是明文 token）
  ok(fs.readFileSync(officialA, 'utf8').includes('$wbEncrypted')
    && !fs.readFileSync(officialA, 'utf8').includes('"accessToken":"plain"'),
    'A6 加密信封原样保留，未写入明文 token');

  // B 未迁移：没有新文件也没有 .migrated → 不创建
  const dirB = path.join(tmp, 'b');
  fs.mkdirSync(path.join(dirB, 'auth'), { recursive: true });
  const oldFileB = path.join(dirB, 'old', 'workbuddy-desktop.info');
  fs.mkdirSync(path.dirname(oldFileB), { recursive: true });
  const mb = makeMirror({ env: { WORKBUDDY_CONFIG_DIR: dirB }, authFile: oldFileB, profile: cnProfile });
  const resultB = mb.fn(oldFileB, ENCRYPTED, mb.logs);
  ok(resultB === null, 'B1 未迁移时返回 null（不镜像）');
  ok(!fs.existsSync(path.join(dirB, 'auth', 'workbuddy-desktop.info')), 'B2 ⭐ 未迁移客户端不会被凭空创建登录文件');

  // C 同路径：插件 authFile 已经指向官方新路径 → 跳过自写
  const dirC = path.join(tmp, 'c');
  const sameFile = path.join(dirC, 'auth', 'workbuddy-desktop.info');
  fs.mkdirSync(path.dirname(sameFile), { recursive: true });
  fs.writeFileSync(sameFile, 'ORIGINAL');
  const mc = makeMirror({ env: { WORKBUDDY_CONFIG_DIR: dirC }, authFile: sameFile, profile: cnProfile });
  ok(mc.fn(sameFile, ENCRYPTED, mc.logs) === null, 'C1 目标已是官方路径时跳过');
  ok(fs.readFileSync(sameFile, 'utf8') === 'ORIGINAL', 'C2 同路径跳过不覆写');

  // D 失败路径：官方路径是目录 → rename 必然失败；非 macOS 无 osascript 兜底 → 抛错
  const dirD = path.join(tmp, 'd');
  const officialD = path.join(dirD, 'auth', 'workbuddy-desktop.info');
  fs.mkdirSync(officialD, { recursive: true }); // 目录占位，writeFileSync(tmp) 之后 rename 会失败
  const md = makeMirror({
    env: { WORKBUDDY_CONFIG_DIR: dirD },
    authFile: path.join(dirD, 'old', 'workbuddy-desktop.info'),
    profile: cnProfile, isMac: false,
  });
  let threw = false;
  try { md.fn(path.join(dirD, 'old', 'workbuddy-desktop.info'), ENCRYPTED, md.logs); } catch (e) { threw = /同步官方认证文件失败/.test(e.message); }
  ok(threw, 'D1 ⭐ 同步失败时抛错（不产生"面板切换成功、官方仍旧账号"的假绿）');

  // E 静态接线
  const switchBody = LIB_SRC.slice(LIB_SRC.indexOf('function switchTo('), LIB_SRC.indexOf('function switchTo(') + 7000);
  ok(switchBody.includes('mirrorOfficialAuthStore(target, raw, log)'),
    'E1 ⭐ switchTo 在写旧路径后调用镜像');
  ok(switchBody.indexOf('retireLogoutMarker(log, target)') < switchBody.indexOf('mirrorOfficialAuthStore(target, raw, log)'),
    'E2 镜像发生在旧路径写入与登出标记清理之后');
  ok(switchBody.includes('officialAuthFile'), 'E3 返回值带 officialAuthFile 便于上游核查');
  const libBytes = fs.readFileSync(path.join(ROOT, 'scripts', 'lib.js'));
  const bareLf = libBytes.toString('binary').replace(/\r\n/g, '').split('\n').length - 1;
  ok(bareLf === 0, 'E4 lib.js 仍为 CRLF 行尾（裸 LF = 0）', bareLf);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log('\nofficial-auth-mirror: ' + pass + ' passed, ' + failures.length + ' failed'
  + (failures.length ? ' [' + failures.join(', ') + ']' : ''));
