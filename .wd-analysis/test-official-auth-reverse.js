'use strict';
/**
 * test-official-auth-reverse.js —— 2026-12-20
 * 根治「面板提示登录身份过期、官方客户端却正常」：官方 5.13.1+ 把认证真相源迁到
 * ~/.workbuddy/auth/，官方 daemon 持续刷新该文件 token；插件旧路径与 accounts/*.info
 * 备份从不更新 ⇒ 查积分 401 ⇒ 面板误报 needs_reauth。
 * 本套件切片 syncOfficialAuthFromSource 等函数真跑（临时目录，不碰真机凭据）：
 *   A 已迁移且官方更新 → 回写 target，字节一致、0600、清 logged-out
 *   B 未迁移 → 跳过
 *   C expectedUid 不匹配 → 跳过（切号中间态）
 *   D 目标 uid 冲突 → 跳过
 *   E 字节相同 → 幂等跳过
 *   F 官方不比本地新 → 跳过（历史存档不覆盖新鲜凭证）
 *   G force → 强制覆盖
 *   H authCredentialNewer 判定
 *   I officialAuthStorePath 计算 + daemon 接线 + CRLF 守卫
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const assert = require('node:assert/strict');

const ROOT = path.join(__dirname, '..');
const LIB_SRC = fs.readFileSync(path.join(ROOT, 'scripts', 'lib.js'), 'utf8').replace(/\r\n/g, '\n');
const DAEMON_SRC = fs.readFileSync(path.join(ROOT, 'scripts', 'daemon.js'), 'utf8').replace(/\r\n/g, '\n');
const a = LIB_SRC.indexOf('function syncOfficialAuthFromSource(');
const b = LIB_SRC.indexOf('function switchTo(', a);
assert(a >= 0 && b > a, '反向对齐函数切片锚点缺失');
const FN = LIB_SRC.slice(a, b);
const hs = LIB_SRC.indexOf('function officialAuthDir(');
const he = LIB_SRC.indexOf('function setWorkBuddyAuthMode(');
assert(hs >= 0 && he > hs, 'officialAuthDir / authMirrorPath 系列切片锚点缺失');
const HELPERS = LIB_SRC.slice(hs, he);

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

// 明文 token 夹具：这里测的是对齐/守卫逻辑，解密由 test-wb-encrypted-compat 单独覆盖。
function authJson(uid, lastRefreshTime, expiresAt) {
  return JSON.stringify({
    account: { uid, nickname: 'tester' },
    auth: { accessToken: 'tok-' + uid, lastRefreshTime, expiresAt, refreshExpiresAt: expiresAt + 86400000 },
  }, null, 2);
}

function makeLib(opts) {
  const fakeProcess = { env: opts.env || {} };
  const retired = [];
  const logs = [];
  const identityDecrypt = (j) => j; // 明文夹具：无信封需要解
  const tokenOf = (auth) => (auth && typeof auth.accessToken === 'string' ? auth.accessToken : '');
  const api = new Function(
    'fs', 'path', 'process', 'AUTH_FILE', 'ACTIVE_PROFILE', 'safeAuthFileName', 'IS_MAC',
    'retireLogoutMarker', 'wdCompatDecryptAuthJson', 'wdCompatAuthToken', 'plat', 'EXPLICIT_AUTH_FILE',
    HELPERS + '\n' + FN + '\nreturn { syncOfficialAuthFromSource, authCredentialFacts, authCredentialNewer, officialAuthStorePath };'
  )(
    fs, path, fakeProcess, opts.authFile || null, opts.profile || { capabilities: { accounts: true }, kind: 'workbuddy', dataRoot: opts.dataRoot },
    (name) => !!name && name.length <= 255 && path.basename(name) === name && /\.info$/i.test(name),
    false, // 非 mac：失败即抛错分支，避免 osascript 依赖
    (log, file) => { retired.push(file); log('retire ' + file); return true; },
    identityDecrypt, tokenOf,
    { extensionAuth: path.join(os.tmpdir(), '__unused-extension-auth__') }, false
  );
  return Object.assign(api, { retired, logList: logs, logs: (m) => logs.push(String(m)) });
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-auth-reverse-'));
const OLDER = 1700000000000;
const NEWER = 1800000000000;
try {
  const dataRoot = path.join(tmp, 'root');
  const oldFile = path.join(tmp, 'old', 'workbuddy-desktop.info');
  fs.mkdirSync(path.dirname(oldFile), { recursive: true });

  // A 已迁移 + 官方更新 → 回写（字节一致、0600、清 logged-out）
  const dirA = path.join(tmp, 'a');
  fs.mkdirSync(path.join(dirA, 'auth'), { recursive: true });
  const officialA = path.join(dirA, 'auth', 'workbuddy-desktop.info');
  const officialRawA = authJson('u-A', NEWER, NEWER + 1000);
  fs.writeFileSync(officialA, officialRawA, { mode: 0o600 });
  fs.writeFileSync(officialA + '.migrated', '{"result":"copied"}');
  const targetA = path.join(dirA, 'target', 'workbuddy-desktop.info');
  fs.mkdirSync(path.dirname(targetA), { recursive: true });
  fs.writeFileSync(targetA, authJson('u-A', OLDER, OLDER + 1000), { mode: 0o600 });
  fs.writeFileSync(targetA + '.logged-out', 'x');
  const libA = makeLib({ env: { WORKBUDDY_CONFIG_DIR: dirA }, authFile: oldFile, dataRoot });
  const rA = libA.syncOfficialAuthFromSource(targetA, officialA, { expectedUid: 'u-A' }, libA.logs);
  ok(rA.synced && rA.reason === 'aligned', 'A1 已迁移且官方更新时回写');
  ok(fs.readFileSync(targetA, 'utf8') === officialRawA, 'A2 ⭐ 目标字节与官方原始字节完全一致（不解密落盘）');
  // Windows 的 stat.mode 不反映 NTFS ACL（与 test-official-auth-mirror.js A3 同口径）：
  // POSIX 严查 0600，Windows 只查读写位存在，避免 CI 上假失败。
  const actualModeA = fs.statSync(targetA).mode & 0o777;
  const winA = process.platform === 'win32';
  const modeOkA = winA ? (actualModeA & 0o600) === 0o600 : actualModeA === 0o600;
  ok(modeOkA, winA ? 'A3 Windows 下文件可读写（stat.mode 不反映 NTFS ACL）' : 'A3 落盘权限 0600',
    { platform: process.platform, actualMode: actualModeA.toString(8) });
  ok(libA.retired.includes(targetA), 'A4 回写时清理 logged-out 标记');
  ok(!fs.existsSync(officialA + '.wdalign.tmp'), 'A5 临时文件已 rename 清理');

  // B 未迁移（无新文件、无标记）→ 跳过
  const dirB = path.join(tmp, 'b');
  fs.mkdirSync(path.join(dirB, 'auth'), { recursive: true });
  const officialB = path.join(dirB, 'auth', 'workbuddy-desktop.info'); // 不创建：无文件、无 .migrated 标记
  const targetB = path.join(dirB, 't', 'workbuddy-desktop.info');
  fs.mkdirSync(path.dirname(targetB), { recursive: true });
  fs.writeFileSync(targetB, authJson('u-B', OLDER, OLDER), { mode: 0o600 });
  const libB = makeLib({ env: { WORKBUDDY_CONFIG_DIR: dirB }, authFile: oldFile, dataRoot });
  const rB = libB.syncOfficialAuthFromSource(targetB, officialB, { expectedUid: 'u-B' }, libB.logs);
  ok(!rB.synced && rB.reason === 'not-migrated', 'B1 未迁移时跳过');
  ok(fs.readFileSync(targetB, 'utf8') === authJson('u-B', OLDER, OLDER), 'B2 ⭐ 未迁移不改动目标');

  // C expectedUid 不匹配 → 跳过（切号中间态）
  const rC = libA.syncOfficialAuthFromSource(path.join(dirA, 'target', 'other.info'), officialA, { expectedUid: 'u-Z' }, libA.logs);
  ok(!rC.synced && rC.reason === 'uid-mismatch', 'C1 expectedUid 不匹配时跳过');

  // D 目标 uid 冲突 → 跳过
  const targetD = path.join(dirA, 'target', 'conflict.info');
  fs.writeFileSync(targetD, authJson('u-D', OLDER, OLDER), { mode: 0o600 });
  const rD = libA.syncOfficialAuthFromSource(targetD, officialA, { expectedUid: 'u-A' }, libA.logs);
  ok(!rD.synced && rD.reason === 'target-uid-conflict', 'D1 目标 uid 冲突时跳过');
  ok(fs.readFileSync(targetD, 'utf8') === authJson('u-D', OLDER, OLDER), 'D2 冲突目标未被覆盖');

  // E 字节相同 → 幂等
  const rE = libA.syncOfficialAuthFromSource(targetA, officialA, { expectedUid: 'u-A' }, libA.logs);
  ok(!rE.synced && rE.reason === 'identical', 'E1 字节相同时幂等跳过');

  // F 官方不比本地新 → 跳过（历史存档不覆盖新鲜凭证）
  const dirF = path.join(tmp, 'f');
  fs.mkdirSync(path.join(dirF, 'auth'), { recursive: true });
  const officialF = path.join(dirF, 'auth', 'workbuddy-desktop.info');
  fs.writeFileSync(officialF, authJson('u-F', OLDER, OLDER + 1000), { mode: 0o600 });
  fs.writeFileSync(officialF + '.migrated', 'x');
  const targetF = path.join(dirF, 't', 'workbuddy-desktop.info');
  fs.mkdirSync(path.dirname(targetF), { recursive: true });
  const targetFresh = authJson('u-F', NEWER, NEWER + 1000);
  fs.writeFileSync(targetF, targetFresh, { mode: 0o600 });
  const libF = makeLib({ env: { WORKBUDDY_CONFIG_DIR: dirF }, authFile: oldFile, dataRoot });
  const rF = libF.syncOfficialAuthFromSource(targetF, officialF, { expectedUid: 'u-F' }, libF.logs);
  ok(!rF.synced && rF.reason === 'not-newer', 'F1 官方凭证不更新时跳过');
  ok(fs.readFileSync(targetF, 'utf8') === targetFresh, 'F2 ⭐ 新鲜凭证未被历史存档覆盖');

  // G force → 强制覆盖
  const rG = libF.syncOfficialAuthFromSource(targetF, officialF, { expectedUid: 'u-F', force: true }, libF.logs);
  ok(rG.synced && rG.reason === 'aligned', 'G1 force 强制覆盖');
  ok(fs.readFileSync(targetF, 'utf8') === fs.readFileSync(officialF, 'utf8'), 'G2 force 后字节一致');

  // H authCredentialNewer
  const libH = makeLib({ env: {}, authFile: oldFile, dataRoot });
  ok(libH.authCredentialNewer({ lastRefreshTime: NEWER }, { lastRefreshTime: OLDER }), 'H1 更新时间更大 → true');
  ok(!libH.authCredentialNewer({ lastRefreshTime: OLDER }, { lastRefreshTime: NEWER }), 'H2 更新时间更小 → false');
  ok(libH.authCredentialNewer({ lastRefreshTime: NEWER, expiresAt: OLDER }, { lastRefreshTime: OLDER, expiresAt: NEWER }), 'H3 任一时效字段更大即 true');

  // I officialAuthStorePath + 静态接线 + CRLF
  const dirI = path.join(tmp, 'i');
  const libI = makeLib({
    env: { WORKBUDDY_CONFIG_DIR: dirI }, authFile: oldFile, dataRoot,
    profile: { capabilities: { accounts: true }, kind: 'workbuddy', dataRoot: path.join(tmp, 'fallback-root') },
  });
  ok(libI.officialAuthStorePath() === path.join(tmp, 'fallback-root', 'auth', 'workbuddy-desktop.info'), 'I1 固定用 profile.dataRoot 官方镜像目录（不受外部环境变量串端干扰）');
  const libI2 = makeLib({ env: {}, authFile: oldFile, dataRoot: path.join(tmp, 'fallback-root') });
  ok(libI2.officialAuthStorePath() === path.join(tmp, 'fallback-root', 'auth', 'workbuddy-desktop.info'), 'I2 无环境变量时用 dataRoot');
  ok(DAEMON_SRC.includes('function alignOfficialAuthStore('), 'I3 daemon 定义了对齐包装函数');
  ok(DAEMON_SRC.includes("alignOfficialAuthStore('面板打开')"), 'I4 面板打开时对齐');
  ok(DAEMON_SRC.includes("alignOfficialAuthStore('积分查询前对齐')"), 'I5 积分查询前对齐');
  ok(DAEMON_SRC.includes("alignOfficialAuthStore('daemon 启动')"), 'I6 启动对齐');
  ok(DAEMON_SRC.includes('function refreshOfficialAuthWatch(') && DAEMON_SRC.includes('fs.watchFile(next, { interval: WATCH_INTERVAL }'), 'I7 监听官方路径变化（支持模式切换重设）');
  ok(DAEMON_SRC.includes("try { alignOfficialAuthStore('备份前对齐'); }"), 'I8 备份前对齐');
  for (const f of ['lib.js', 'daemon.js']) {
    const raw = fs.readFileSync(path.join(ROOT, 'scripts', f));
    const bareLf = raw.toString('binary').replace(/\r\n/g, '').split('\n').length - 1;
    ok(bareLf === 0, 'I9 ' + f + ' 仍为 CRLF 行尾（裸 LF = 0）', bareLf);
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log('\nofficial-auth-reverse: ' + pass + ' passed, ' + failures.length + ' failed'
  + (failures.length ? ' [' + failures.join(', ') + ']' : ''));
