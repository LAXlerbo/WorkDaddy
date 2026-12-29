'use strict';
/**
 * 多端认证路径 + 5.14.1 登录模式隔离回归守卫（融合 Ghost 方案并按本分支取舍适配）：
 *   A workBuddyAuthMode 平台矩阵：仅 Windows 5.14.1+ 版本化官方主程序生效，macOS/Linux/customTarget/旧版均 null
 *   B getWorkBuddyLaunchEnv：dev 注入 NODE_ENV 与 CODEBUDDY_AUTH_FILE_PATH，非 dev 清理继承覆盖且保留本分支更新隔离
 *   C 三平台官方 <dataRoot>/auth 优先：全新安装切号不重建旧扩展目录
 *   D 5.14.1 普通与 dev 模式严格隔离：listAuthRecords / switchTo / isInactiveAuthAccount 互不串号
 *   E customTarget 与 CodeBuddy profile 边界：不启用官方模式切换
 *   F .logged-out 退出标记：resolveCurrentAuth 认标记，切号清理标记
 *
 * 安全纪律：所有 require lib.js 的子进程必须同时隔离 WORKBUDDY_CONFIG_DIR / CODEBUDDY_CONFIG_DIR /
 * HOME / USERPROFILE / APPDATA / LOCALAPPDATA / WBSWITCH_DATA_DIR，绝不触碰真机认证文件。
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const LIB = path.join(ROOT, 'scripts', 'lib.js');
const launchEnv = require(path.join(ROOT, 'scripts', 'workbuddy-launch-env.js'));

let pass = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failures.push(label); console.log('  FAIL ' + label); process.exitCode = 1; }
}

function authDoc(uid) {
  return JSON.stringify({
    account: { uid, nickname: '测试' + uid },
    auth: { domain: 'www.workbuddy.cn', accessToken: 'tok-' + uid, refreshToken: 'ref-' + uid, lastRefreshTime: 1000 },
  }, null, 2);
}
function writeAuth(file, uid) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, authDoc(uid), 'utf8');
  return file;
}

// platform.js 的扩展登录目录根按平台不同；测试夹具必须跟随宿主机平台。
function legacyAuthDir(tmp) {
  const support = process.platform === 'win32'
    ? path.join(tmp, 'localappdata')
    : process.platform === 'darwin'
      ? path.join(tmp, 'home', 'Library', 'Application Support')
      : path.join(tmp, 'xdg-data');
  return path.join(support, 'CodeBuddyExtension', 'Data', 'Public', 'auth');
}

function runLib(tmp, extraEnv, code, profileId = 'workbuddy-cn') {
  const env = Object.assign({}, process.env, {
    WBSWITCH_PROFILE: profileId,
    WBSWITCH_DATA_DIR: path.join(tmp, 'data'),
    APPDATA: path.join(tmp, 'appdata'),
    LOCALAPPDATA: path.join(tmp, 'localappdata'),
    WORKBUDDY_CONFIG_DIR: path.join(tmp, 'config'),
    CODEBUDDY_CONFIG_DIR: path.join(tmp, 'config'),
    HOME: path.join(tmp, 'home'),
    USERPROFILE: path.join(tmp, 'home'),
    XDG_DATA_HOME: path.join(tmp, 'xdg-data'),
    XDG_CONFIG_HOME: path.join(tmp, 'xdg-config'),
  }, extraEnv || {});
  if (!extraEnv || !Object.prototype.hasOwnProperty.call(extraEnv, 'CODEBUDDY_AUTH_FILE_PATH')) delete env.CODEBUDDY_AUTH_FILE_PATH;
  if (!extraEnv || !Object.prototype.hasOwnProperty.call(extraEnv, 'WBSWITCH_AUTH_FILE')) delete env.WBSWITCH_AUTH_FILE;
  const out = execFileSync(process.execPath, ['-e', code, LIB], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return JSON.parse(out.trim().split('\n').pop());
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-multi-auth-'));
try {
  console.log('[A] workBuddyAuthMode 平台矩阵');
  const cn = { id: 'workbuddy-cn', authFile: 'C:/x/workbuddy-desktop.info', dataRoot: 'C:/Users/u/.workbuddy' };
  const ai = { id: 'workbuddy-ai', authFile: 'C:/x/workbuddy-desktop-ai.info', dataRoot: 'C:/Users/u/.workbuddy-ai' };
  ok(launchEnv.workBuddyAuthMode(cn, 'D:/P/WorkBuddy/versions/5.14.1/WorkBuddy-app.exe', 9333, 'win32') === true, 'A1 Win 5.14.1 + CDP 端口 → true');
  ok(launchEnv.workBuddyAuthMode(cn, 'D:/P/WorkBuddy/versions/5.14.1.2/workbuddy-app.exe', null, 'win32') === false, 'A2 Win 5.14.1 无 CDP → false');
  ok(launchEnv.workBuddyAuthMode(cn, 'D:/P/WorkBuddy/versions/5.14.0/WorkBuddy-app.exe', 9333, 'win32') === null, 'A3 Win 5.14.0 → null（非 5.14.1）');
  ok(launchEnv.workBuddyAuthMode(cn, 'D:/P/WorkBuddy/WorkBuddy.exe', 9333, 'win32') === null, 'A4 非版本化启动器路径 → null');
  ok(launchEnv.workBuddyAuthMode({ ...cn, customTarget: true }, 'D:/P/WorkBuddy/versions/5.14.1/WorkBuddy-app.exe', 9333, 'win32') === null, 'A5 customTarget → null');
  ok(launchEnv.workBuddyAuthMode(cn, 'D:/P/WorkBuddy/versions/5.14.1/WorkBuddy-app.exe', 9333, 'darwin') === null, 'A6 macOS → null');
  ok(launchEnv.workBuddyAuthMode(cn, 'D:/P/WorkBuddy/versions/5.14.1/WorkBuddy-app.exe', 9333, 'linux') === null, 'A7 Linux → null');
  ok(launchEnv.workBuddyAuthMode(ai, 'D:/P/WB/versions/5.15.0/workbuddyai-app.exe', 9233, 'win32') === true &&
     launchEnv.workBuddyAuthMode(ai, 'D:/P/WB/versions/5.15.0/WorkBuddy-app.exe', 9233, 'win32') === null, 'A8 AI 版仅匹配 workbuddyai-app.exe');

  console.log('[B] getWorkBuddyLaunchEnv 环境变量');
  const dataDir = path.join(tmp, 'wd-data');
  // getWorkBuddyLaunchEnv 用宿主机 path.isAbsolute 校验 dataRoot，因此 Windows 平台用例的 dataRoot
  // 需使用宿主机绝对路径（保留 C:/ 字串仅供 A 组纯字符串平台矩阵使用）。
  const cnWin = { ...cn, dataRoot: path.join(tmp, 'client-root') };
  const e1 = launchEnv.getWorkBuddyLaunchEnv(cnWin, dataDir, 'win32', { PATH: 'x', CODEBUDDY_AUTH_FILE_PATH: 'C:/wrong.info' }, {
    binary: 'D:/P/WorkBuddy/versions/5.14.1/WorkBuddy-app.exe', cdpPort: 9333,
  });
  ok(e1.NODE_ENV === 'development' && e1.CODEBUDDY_AUTH_FILE_PATH === path.join(cnWin.dataRoot, 'auth', 'workbuddy-desktop-dev.info'), 'B1 dev 模式注入 NODE_ENV 与 dev 登录文件路径');
  const e2 = launchEnv.getWorkBuddyLaunchEnv(cnWin, dataDir, 'win32', { PATH: 'x', codebuddy_auth_file_path: 'C:/wrong.info' }, {
    binary: 'D:/P/WorkBuddy/versions/5.14.1/WorkBuddy-app.exe', cdpPort: null,
  });
  ok(!Object.keys(e2).some((k) => k.toUpperCase() === 'CODEBUDDY_AUTH_FILE_PATH'), 'B2 ⭐ 普通模式清除继承的 CODEBUDDY_AUTH_FILE_PATH（大小写不敏感）');
  ok(e2.WORKBUDDY_CONFIG_DIR === cnWin.dataRoot, 'B3 保留本分支 Windows 更新隔离（WORKBUDDY_CONFIG_DIR 固定为 profile.dataRoot）');

  console.log('[C] 官方 <dataRoot>/auth 优先 + 全新安装不重建旧扩展目录');
  const tmpC = path.join(tmp, 'caseC');
  const officialC = writeAuth(path.join(tmpC, 'home', '.workbuddy', 'auth', 'workbuddy-desktop.info'), 'u-official');
  writeAuth(path.join(tmpC, 'data', 'accounts', 'u-official.info'), 'u-official');
  const legacyDirC = legacyAuthDir(tmpC);
  const c = runLib(tmpC, {}, `
    const lib = require(process.argv[1]);
    const r = lib.switchTo(lib.defaultDataDir(), 'u-official');
    process.stdout.write(JSON.stringify({
      primary: lib.primaryAuthFile(),
      target: r.authFile,
      records: lib.listAuthRecords().map(x => x.uid),
      legacyExists: require('fs').existsSync(${JSON.stringify(legacyDirC)}),
    }));
  `);
  ok(c.primary === officialC, 'C1 primaryAuthFile 指向官方 <dataRoot>/auth 文件');
  ok(c.target === officialC && c.records.join(',') === 'u-official', 'C2 切号与扫描都以官方文件为准');
  ok(!c.legacyExists, 'C3 ⭐ 旧扩展目录不存在时切号后仍不存在');

  console.log('[D] 5.14.1 普通 / dev 模式严格隔离');
  const tmpD = path.join(tmp, 'caseD');
  writeAuth(path.join(tmpD, 'home', '.workbuddy', 'auth', 'workbuddy-desktop.info'), 'u-regular');
  const devFile = writeAuth(path.join(tmpD, 'home', '.workbuddy', 'auth', 'workbuddy-desktop-dev.info'), 'u-dev');
  writeAuth(path.join(tmpD, 'data', 'accounts', 'u-dev.info'), 'u-dev');
  writeAuth(path.join(tmpD, 'data', 'accounts', 'u-regular.info'), 'u-regular');
  const d = runLib(tmpD, {}, `
    const lib = require(process.argv[1]);
    lib.setWorkBuddyAuthMode(false);
    const regularList = lib.listAuthRecords().map(x => x.uid);
    const inactiveDevName = lib.isInactiveAuthName('workbuddy-desktop-dev.info');
    lib.setWorkBuddyAuthMode(true);
    const devList = lib.listAuthRecords().map(x => x.uid);
    const devPrimary = lib.primaryAuthFile();
    const inactiveRegular = lib.isInactiveAuthAccount('u-regular');
    const r = lib.switchTo(lib.defaultDataDir(), 'u-dev');
    const regularAfter = JSON.parse(require('fs').readFileSync(lib.clientAuthFiles(false)[0], 'utf8')).account.uid;
    lib.setWorkBuddyAuthMode(null);
    process.stdout.write(JSON.stringify({
      regularList, inactiveDevName, devList, devPrimary, inactiveRegular,
      switchTarget: r.authFile, regularAfter, modeAfterNull: lib.getWorkBuddyAuthMode(),
    }));
  `);
  ok(d.regularList.join(',') === 'u-regular' && d.inactiveDevName === true, 'D1 普通模式下 -dev.info 标记为另一模式文件且不读入');
  ok(d.devList.join(',') === 'u-dev' && d.devPrimary === devFile, 'D2 dev 模式下只扫描/读取官方 -dev.info 文件');
  ok(d.inactiveRegular === true, 'D3 dev 模式下 isInactiveAuthAccount 识别普通模式活跃账号');
  ok(d.switchTarget === devFile && d.regularAfter === 'u-regular', 'D4 ⭐ dev 模式切号只写 dev 文件，普通模式登录文件字节不变');
  ok(d.modeAfterNull === null, 'D5 setWorkBuddyAuthMode(null) 恢复动态发现');

  console.log('[E] customTarget 与 CodeBuddy profile 边界');
  const tmpE1 = path.join(tmp, 'caseE1');
  fs.mkdirSync(path.join(tmpE1, 'data'), { recursive: true });
  fs.writeFileSync(path.join(tmpE1, 'data', 'workbuddy-target.json'), JSON.stringify({
    schemaVersion: 1, clientType: 'enterprise', profileId: 'workbuddy-cn',
    binary: 'D:/Custom/WorkBuddy.exe', processNames: ['WorkBuddy.exe'],
    dataRoot: path.join(tmpE1, 'config'), authFile: writeAuth(path.join(tmpE1, 'custom-auth', 'workbuddy-desktop-custom.info'), 'u-ent'),
    targetHints: ['workbuddy'], cdp: { mode: 'argument', port: 9333 },
    capabilities: { accounts: true },
  }), 'utf8');
  const e1c = runLib(tmpE1, {}, `
    const lib = require(process.argv[1]);
    lib.setWorkBuddyAuthMode(true);
    process.stdout.write(JSON.stringify({ mode: lib.getWorkBuddyAuthMode(), authFile: lib.AUTH_FILE }));
  `);
  ok(e1c.mode === null, 'E1 customTarget 不进入官方 clientAuthMode（setWorkBuddyAuthMode 无效）');

  const t = path.join(tmp, 'caseE2');
  const f = path.join(t, 'native.info');
  writeAuth(f, 'u-cb');
  const out = execFileSync(process.execPath, ['-e', `
    const lib = require(process.argv[1]);
    lib.setWorkBuddyAuthMode(true);
    process.stdout.write(JSON.stringify({ mode: lib.getWorkBuddyAuthMode(), records: lib.listAuthRecords().map(r => r.uid) }));
  `, LIB], {
    env: Object.assign({}, process.env, {
      WBSWITCH_PROFILE: 'codebuddy-cn', WBSWITCH_AUTH_FILE: f,
      WBSWITCH_DATA_DIR: path.join(t, 'data'), APPDATA: path.join(t, 'appdata'), LOCALAPPDATA: path.join(t, 'localappdata'),
      WORKBUDDY_CONFIG_DIR: path.join(t, 'config'), CODEBUDDY_CONFIG_DIR: path.join(t, 'config'),
      HOME: path.join(t, 'home'), USERPROFILE: path.join(t, 'home'),
      XDG_DATA_HOME: path.join(t, 'xdg-data'), XDG_CONFIG_HOME: path.join(t, 'xdg-config'),
    }),
    encoding: 'utf8',
  });
  const e2b = JSON.parse(out.trim());
  ok(e2b.mode === null && e2b.records.join(',') === 'u-cb', 'E2 CodeBuddy profile 走固定文件而非官方 WorkBuddy 动态扫描');

  console.log('[F] .logged-out 退出标记与切号恢复');
  const fRes = runLib(tmpD, {}, `
    const lib = require(process.argv[1]);
    const file = lib.clientAuthFiles(false)[0];
    lib.setWorkBuddyAuthMode(false);
    lib.writeLogoutMarker(file);
    const loggedOut = lib.resolveCurrentAuth();
    const marked = lib.isPrimaryAuthLoggedOut();
    lib.switchTo(lib.defaultDataDir(), 'u-regular');
    const after = lib.resolveCurrentAuth();
    process.stdout.write(JSON.stringify({ marked, loggedOutFile: loggedOut.file, loggedOutFlag: loggedOut.loggedOut === true, recoveredUid: after.record && after.record.uid, stillMarked: lib.isPrimaryAuthLoggedOut() }));
  `);
  ok(fRes.marked && fRes.loggedOutFile === null && fRes.loggedOutFlag, 'F1 退出标记存在时即使文件未删也视为未登录');
  ok(fRes.recoveredUid === 'u-regular' && !f.stillMarked, 'F2 切号后自动清理退出标记并恢复正常读取');

  ok(path.resolve(c.target).startsWith(path.resolve(os.tmpdir())) && path.resolve(d.switchTarget).startsWith(path.resolve(os.tmpdir())) && path.resolve(c.target) !== path.resolve('C:/Users/p/.workbuddy/auth/workbuddy-desktop.info'), 'G1 测试产物全部落在临时目录，不触碰真机认证文件');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(`\nofficial-auth-migration: ${pass} passed, ${failures.length} failed`);
if (failures.length) process.exit(1);
