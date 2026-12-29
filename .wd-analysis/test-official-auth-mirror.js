'use strict';
/**
 * test-official-auth-mirror.js —— 认证镜像副本同步回归（2026-12-29 适配 Ghost 模型）
 *
 * 原套件测试 mirrorOfficialAuthStore 单向镜像；根因修复后统一为 Ghost 的
 * authMirrorPath / authStoragePaths + switchTo/syncAuthMirrorCopies 多副本同步模型：
 *   A 官方 <dataRoot>/auth 目录存在时，切号主写官方文件并同步已存在的扩展副本
 *   B 旧扩展目录不存在时，切号只写官方文件，绝不重建扩展目录
 *   C 未迁移客户端（<dataRoot>/auth 目录不存在）只写扩展文件，不凭空造官方目录
 *   D 显式 WBSWITCH_AUTH_FILE 时不做镜像路径映射
 *   E CRLF 纪律
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const LIB = path.join(ROOT, 'scripts', 'lib.js');

let pass = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failures.push(label); console.log('  FAIL ' + label); process.exitCode = 1; }
}

function writeAuth(file, uid) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({
    account: { uid, nickname: '测试' + uid },
    auth: { domain: 'www.workbuddy.cn', accessToken: 'tok-' + uid, refreshToken: 'ref-' + uid, lastRefreshTime: 1000 },
  }), 'utf8');
}

// platform.js 的扩展登录目录根按平台不同：Windows %LOCALAPPDATA%、macOS ~/Library/Application Support、
// Linux $XDG_DATA_HOME。测试夹具必须跟随宿主机平台，否则 macOS/Linux 下写出的文件不在 lib.js 的扫描范围内。
function legacyAuthDir(tmp) {
  const support = process.platform === 'win32'
    ? path.join(tmp, 'localappdata')
    : process.platform === 'darwin'
      ? path.join(tmp, 'home', 'Library', 'Application Support')
      : path.join(tmp, 'xdg-data');
  return path.join(support, 'CodeBuddyExtension', 'Data', 'Public', 'auth');
}

function runIsolated(tmp, extraEnv, code) {
  const env = Object.assign({}, process.env, {
    WBSWITCH_PROFILE: 'workbuddy-cn',
    WBSWITCH_DATA_DIR: path.join(tmp, 'data'),
    APPDATA: path.join(tmp, 'appdata'),
    LOCALAPPDATA: path.join(tmp, 'localappdata'),
    WORKBUDDY_CONFIG_DIR: path.join(tmp, 'config'),
    CODEBUDDY_CONFIG_DIR: path.join(tmp, 'config'),
    HOME: path.join(tmp, 'home'),
    USERPROFILE: path.join(tmp, 'home'),
    XDG_DATA_HOME: path.join(tmp, 'xdg-data'),
    XDG_CONFIG_HOME: path.join(tmp, 'xdg-config'),
  }, extraEnv);
  if (!Object.prototype.hasOwnProperty.call(extraEnv || {}, 'CODEBUDDY_AUTH_FILE_PATH')) delete env.CODEBUDDY_AUTH_FILE_PATH;
  const out = execFileSync(process.execPath, ['-e', code, LIB], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return JSON.parse(out.trim().split('\n').pop());
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-auth-mirror-'));
try {
  // A
  const tmpA = path.join(tmp, 'caseA');
  const officialA = path.join(tmpA, 'home', '.workbuddy', 'auth', 'workbuddy-desktop.info');
  writeAuth(officialA, 'u-initial');
  const legacyA = path.join(legacyAuthDir(tmpA), 'workbuddy-desktop.info');
  writeAuth(legacyA, 'u-old');
  writeAuth(path.join(tmpA, 'data', 'accounts', 'u-target.info'), 'u-target');
  const a = runIsolated(tmpA, {}, `
    const lib = require(process.argv[1]);
    const r = lib.switchTo(lib.defaultDataDir(), 'u-target');
    const fs = require('fs');
    process.stdout.write(JSON.stringify({
      target: r.authFile,
      mirrors: r.authMirrors,
      officialUid: JSON.parse(fs.readFileSync(${JSON.stringify(officialA)}, 'utf8')).account.uid,
      legacyUid: JSON.parse(fs.readFileSync(${JSON.stringify(legacyA)}, 'utf8')).account.uid,
    }));
  `);
  ok(a.target === officialA, 'A1 主目标写入官方 <dataRoot>/auth 文件');
  ok(a.officialUid === 'u-target', 'A2 官方文件已是目标账号');
  ok(a.legacyUid === 'u-target', 'A3 已存在的扩展目录副本被同步为同一份内容');
  ok(a.mirrors.length === 1 && path.resolve(a.mirrors[0]) === path.resolve(legacyA), 'A4 authMirrors 返回已存在的扩展副本');

  // B
  const tmpB = path.join(tmp, 'caseB');
  const officialB = path.join(tmpB, 'home', '.workbuddy', 'auth', 'workbuddy-desktop.info');
  writeAuth(officialB, 'u-b');
  const legacyDirB = legacyAuthDir(tmpB);
  writeAuth(path.join(tmpB, 'data', 'accounts', 'u-b.info'), 'u-b');
  const b = runIsolated(tmpB, {}, `
    const lib = require(process.argv[1]);
    const fs = require('fs');
    const r = lib.switchTo(lib.defaultDataDir(), 'u-b');
    process.stdout.write(JSON.stringify({ target: r.authFile, legacyDirExists: fs.existsSync(${JSON.stringify(legacyDirB)}) }));
  `);
  ok(b.target === officialB, 'B1 官方目录存在时 target 落在官方路径');
  ok(!b.legacyDirExists, 'B2 ⭐ 切号后仍未创建扩展目录（不重建废弃目录）');

  // C
  const tmpC = path.join(tmp, 'caseC');
  const legacyC = path.join(legacyAuthDir(tmpC), 'workbuddy-desktop.info');
  writeAuth(legacyC, 'u-c');
  writeAuth(path.join(tmpC, 'data', 'accounts', 'u-c.info'), 'u-c');
  const c = runIsolated(tmpC, {}, `
    const lib = require(process.argv[1]);
    const fs = require('fs');
    const r = lib.switchTo(lib.defaultDataDir(), 'u-c');
    process.stdout.write(JSON.stringify({
      target: r.authFile,
      officialDirExists: fs.existsSync(${JSON.stringify(path.join(tmpC, 'home', '.workbuddy', 'auth'))}),
      mirrorPath: lib.authMirrorPath(),
      mirrorTargets: lib.authMirrorTargets(),
    }));
  `);
  ok(c.target === legacyC, 'C1 未迁移客户端写扩展目录文件');
  ok(!c.officialDirExists, 'C2 未迁移时不凭空创建官方 auth 目录');
  ok(!!c.mirrorPath && c.mirrorTargets.length === 0, 'C3 authMirrorTargets 只返回已存在目录');

  // D
  const tmpD = path.join(tmp, 'caseD');
  const explicitD = path.join(tmpD, 'custom', 'workbuddy-desktop.info');
  writeAuth(explicitD, 'u-d');
  const d = runIsolated(tmpD, { WBSWITCH_AUTH_FILE: explicitD }, `
    const lib = require(process.argv[1]);
    process.stdout.write(JSON.stringify({
      authFile: lib.AUTH_FILE,
      mirrorPath: lib.authMirrorPath(),
      target: lib.resolveAuthTarget(lib.defaultDataDir(), 'u-d', JSON.parse(require('fs').readFileSync(lib.AUTH_FILE, 'utf8'))),
    }));
  `);
  ok(d.authFile === explicitD && d.mirrorPath === null && d.target === explicitD, 'D1 显式覆盖路径不受镜像映射干扰');

  // E
  const libBytes = fs.readFileSync(path.join(ROOT, 'scripts', 'lib.js'));
  const bareLf = libBytes.toString('binary').replace(/\r\n/g, '').split('\n').length - 1;
  ok(bareLf === 0, 'E1 lib.js 仍为 CRLF 行尾（裸 LF = 0）');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log('\nofficial-auth-mirror: ' + pass + ' passed, ' + failures.length + ' failed'
  + (failures.length ? ' [' + failures.join(', ') + ']' : ''));
