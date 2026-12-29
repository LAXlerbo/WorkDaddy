'use strict';
/**
 * test-relaunch-auth-guard.js —— 重启前登录态保护（退出后重放凭据与首屏快照）回归守卫
 *
 * 覆盖：
 *  A lib.writeRelaunchAuthFromBackup：模式隔离（dev 只写 -dev.info，普通只写普通文件）、已存在目录才同步、标记清理、uid 校验
 *  B daemon.restartWorkBuddyForAccountSwitch：旧进程退出回写被重放纠正、快照在退出后写、5.14.1 普通→dev 模式对齐、重放异常仍拉起
 *  C /api/client/relaunch：仅在存在 pendingRelaunchAuth（含 reload=false）时重放、logout 清空、重放异常仍拉起
 * 安全纪律：所有子进程隔离 HOME/USERPROFILE/APPData/LOCALAPPDATA/WORKBUDDY_CONFIG_DIR/CODEBUDDY_CONFIG_DIR/WBSWITCH_DATA_DIR，绝不触碰真机。
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const LIB = path.join(ROOT, 'scripts', 'lib.js');
const daemonSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'daemon.js'), 'utf8');

let pass = 0;
const failures = [];
function ok(cond, label, extra) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failures.push(label); console.log('  FAIL ' + label + (extra !== undefined ? ' -> ' + JSON.stringify(extra).slice(0, 240) : '')); process.exitCode = 1; }
}

function authDoc(uid) {
  return JSON.stringify({
    account: { uid, nickname: '测试' + uid },
    auth: { domain: 'www.workbuddy.cn', accessToken: 'tok-' + uid, refreshToken: 'ref-' + uid, lastRefreshTime: 1000 },
  });
}
function writeJson(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, 'utf8');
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

function isolatedEnv(tmp, extra) {
  const env = Object.assign({}, process.env, {
    WBSWITCH_PROFILE: 'workbuddy-cn',
    WBSWITCH_DATA_DIR: path.join(tmp, 'data'),
    APPDATA: path.join(tmp, 'appdata'),
    LOCALAPPDATA: path.join(tmp, 'localappdata'),
    WORKBUDDY_CONFIG_DIR: path.join(tmp, 'home', '.workbuddy'),
    CODEBUDDY_CONFIG_DIR: path.join(tmp, 'home', '.workbuddy'),
    HOME: path.join(tmp, 'home'),
    USERPROFILE: path.join(tmp, 'home'),
    XDG_DATA_HOME: path.join(tmp, 'xdg-data'),
    XDG_CONFIG_HOME: path.join(tmp, 'xdg-config'),
  }, extra || {});
  if (!extra || !('CODEBUDDY_AUTH_FILE_PATH' in extra)) delete env.CODEBUDDY_AUTH_FILE_PATH;
  if (!extra || !('WBSWITCH_AUTH_FILE' in extra)) delete env.WBSWITCH_AUTH_FILE;
  return env;
}

function sliceFn(src, sig) {
  const a = src.indexOf(sig);
  if (a < 0) throw new Error('missing signature: ' + sig);
  let depth = 0, seen = false;
  for (let i = a; i < src.length; i++) {
    if (src[i] === '{') { depth++; seen = true; }
    else if (src[i] === '}') { depth--; if (seen && depth === 0) return src.slice(a, i + 1); }
  }
  throw new Error('unclosed function: ' + sig);
}

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-relaunch-guard-'));
(async () => {
  try {
    console.log('[A] writeRelaunchAuthFromBackup 行为级');
    const tmpA = path.join(tmp, 'A');
    const homeData = path.join(tmpA, 'home', '.workbuddy');
    const officialReg = path.join(homeData, 'auth', 'workbuddy-desktop.info');
    const officialDev = path.join(homeData, 'auth', 'workbuddy-desktop-dev.info');
    writeJson(officialReg, authDoc('u-reg-current'));
    writeJson(officialDev, authDoc('u-dev-current'));
    writeJson(officialDev + '.logged-out', 'marker');
    writeJson(officialReg + '.logged-out', 'marker-keep');
    // 备份目标账号（lib backupPath 期望 utf8 json）
    writeJson(path.join(tmpA, 'data', 'accounts', 'u-target.info'), authDoc('u-target'));
    const legacyDir = legacyAuthDir(tmpA);

    const out = execFileSync(process.execPath, ['-e', `
      const lib = require(process.argv[1]);
      const t1 = lib.writeRelaunchAuthFromBackup(process.env.WBSWITCH_DATA_DIR, 'u-target', true);
      process.stdout.write(JSON.stringify({ t1 }));
    `, LIB], { env: isolatedEnv(tmpA), encoding: 'utf8' });
    const rA = JSON.parse(out.trim().split('\n').pop());
    const regAfterDev = JSON.parse(fs.readFileSync(officialReg, 'utf8')).account.uid;
    const devAfterDev = JSON.parse(fs.readFileSync(officialDev, 'utf8')).account.uid;
    ok(devAfterDev === 'u-target' && regAfterDev === 'u-reg-current' && rA.t1[0] === officialDev,
      'A1 developmentMode=true 只写 -dev.info，普通 .info 不被污染');
    ok(!fs.existsSync(officialDev + '.logged-out') && fs.existsSync(officialReg + '.logged-out'),
      'A2 只清理目标模式文件的 .logged-out，普通文件标记不动');
    ok(!fs.existsSync(legacyDir), 'A3 扩展旧目录不存在时不被重放重建');

    // 普通模式 + 已存在旧目录 → 同步同模式副本
    writeJson(path.join(legacyDir, 'workbuddy-desktop.info'), authDoc('u-old-legacy'));
    execFileSync(process.execPath, ['-e', `
      const lib = require(process.argv[1]);
      lib.writeRelaunchAuthFromBackup(process.env.WBSWITCH_DATA_DIR, 'u-target', false);
    `, LIB], { env: isolatedEnv(tmpA), encoding: 'utf8' });
    const regAfter = JSON.parse(fs.readFileSync(officialReg, 'utf8')).account.uid;
    const legacyAfter = JSON.parse(fs.readFileSync(path.join(legacyDir, 'workbuddy-desktop.info'), 'utf8')).account.uid;
    const devKeep = JSON.parse(fs.readFileSync(officialDev, 'utf8')).account.uid;
    ok(regAfter === 'u-target' && legacyAfter === 'u-target' && devKeep === 'u-target',
      'A4 developmentMode=false 写普通文件并同步已存在扩展目录，不反向改 -dev.info');

    let uidErr = '';
    try {
      execFileSync(process.execPath, ['-e', `
        const lib = require(process.argv[1]);
        lib.writeRelaunchAuthFromBackup(process.env.WBSWITCH_DATA_DIR, 'u-other', false);
      `, LIB], { env: isolatedEnv(tmpA), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) { uidErr = String(e.stderr || e.message); }
    ok(/备份文件/.test(uidErr) && !fs.existsSync(path.join(tmpA, 'data', 'accounts', 'u-other.info')), 'A5 备份不存在时明确报错且不写文件');

    console.log('[B] restartWorkBuddyForAccountSwitch 退出回写与快照重放');
    const fnRestart = sliceFn(daemonSrc, 'async function restartWorkBuddyForAccountSwitch(');
    const fnPlan = sliceFn(daemonSrc, 'function plannedRelaunchDevMode(');
    function runRestartSim(opts) {
      const simDir = path.join(tmp, "sim-" + Math.random().toString(36).slice(2));
      fs.mkdirSync(simDir, { recursive: true });
      const authFile = path.join(simDir, "auth.info");
      fs.writeFileSync(authFile, JSON.stringify({ account: { uid: "u-old", nickname: "old" } }));
      const snapFile = path.join(simDir, ".workbuddy", "storage", "skeleton", "account-snapshot.json");
      writeJson(snapFile, JSON.stringify({ primary: { uid: "u-old" } }));
      const events = [];
      let running = true;
      const deps = {
        fs, path,
        os: { homedir: () => simDir },
        process: { env: { WORKBUDDY_CONFIG_DIR: path.join(simDir, ".workbuddy") } },
        DATA_DIR: simDir,
        IS_WIN: true,
        PROFILE: { id: "workbuddy-cn", kind: "workbuddy", dataRoot: path.join(simDir, ".workbuddy"), appPath: "D:/WB/WorkBuddy.exe" },
        cdp: { port: 9333 },
        CDP_PORT_HINT: 9333,
        readCdpPortFile: () => null,
        resolveWorkBuddyBinary: () => "D:/WB/versions/5.14.1/WorkBuddy-app.exe",
        resolveVersionedOfficialMain: () => null,
        workBuddyAuthMode: () => (opts.devMode === undefined ? null : opts.devMode),
        setWorkBuddyAuthMode: (m) => events.push("setMode:" + m),
        currentAuthFile: () => authFile,
        wdCompatText: (v) => String(v || ""),
        wdCompatDecryptAuthJson: (x) => x,
        log: (m) => events.push("log:" + m),
        sleep: async () => {},
        safeClientRunning: () => running,
        quitWorkBuddy: async () => {
          events.push("quit");
          running = false;
          fs.writeFileSync(authFile, JSON.stringify({ account: { uid: "u-old-quit-flush" } }));
          writeJson(snapFile, JSON.stringify({ primary: { uid: "u-old-quit-flush" } }));
        },
        writeRelaunchAuthFromBackup: opts.throwOnReplay
          ? () => { throw new Error("disk locked"); }
          : (dir, uid, devFlag) => { events.push("writeAuth:" + uid + ":" + devFlag); fs.writeFileSync(authFile, JSON.stringify({ account: { uid: uid } })); },
        relaunchWorkBuddy: async () => { events.push("relaunch"); },
        fetch: async () => ({ json: async () => [{ type: "page" }] }),
        AbortSignal,
      };
      const body = fnPlan + "\n" + fnRestart + "\nreturn restartWorkBuddyForAccountSwitch(" + JSON.stringify("u-target") + ");";
      return new Function(...Object.keys(deps), body)(...Object.values(deps)).then(() => ({
        events,
        liveUid: JSON.parse(fs.readFileSync(authFile, "utf8")).account.uid,
        snap: fs.existsSync(snapFile) ? JSON.parse(fs.readFileSync(snapFile, "utf8")).primary.uid : null,
      }));
    }
    const b1 = await runRestartSim({ devMode: false });
    ok(b1.events.indexOf('quit') < b1.events.findIndex(e => e.startsWith('writeAuth:')) && b1.events.findIndex(e => e.startsWith('writeAuth:')) < b1.events.indexOf('relaunch'),
      'B1 严格顺序：quit → 重放登录文件 → relaunch');
    ok(b1.liveUid === 'u-target' && b1.snap === 'u-target',
      'B2 即使 quit 时用旧身份覆盖磁盘，最终登录文件与首屏快照都是目标账号', b1);
    ok(!b1.events.some(e => /重写登录文件失败/.test(e)) && b1.events.includes('log:[switch] 已将 WorkBuddy 首屏账号快照指向目标账号'), 'B3 正常完成未走失败降级分支且快照写入成功');

    const b2 = await runRestartSim({ devMode: true });
    ok(b2.events.includes('writeAuth:u-target:true') && b2.events.includes('setMode:true'), 'B4 5.14.1 即将以调试模式拉起时重放 dev 登录位并切换内存模式');
    const b3 = await runRestartSim({ devMode: false, throwOnReplay: true });
    ok(b3.events.includes('relaunch') && b3.events.some(e => /重写登录文件失败/.test(e)) && b3.snap !== 'u-target', 'B5 重放登录文件抛异常时仍拉起客户端，且不写错误的首屏账号快照');

    console.log('[C] /api/client/relaunch 与 /api/logout 接线守卫');
    const rcStart = daemonSrc.indexOf("if (req.method === 'POST' && p === '/api/client/relaunch')");
    const rcEnd = daemonSrc.indexOf('// The existing local API authorization gate', rcStart);
    const rcBlock = daemonSrc.slice(rcStart, rcEnd);
    const iQuit = rcBlock.indexOf('await quitWorkBuddy();');
    const iReplay = rcBlock.indexOf('writeRelaunchAuthFromBackup(DATA_DIR, pendingRelaunch.uid');
    const iLaunch = rcBlock.indexOf('await relaunchWorkBuddy();');
    ok(rcStart > 0 && iQuit > 0 && iReplay > iQuit && iLaunch > iReplay, 'C1 一键恢复同样按 quit → 条件重放 → relaunch 顺序接线');
    ok(rcBlock.includes('if (pendingRelaunch && pendingRelaunch.uid)') && rcBlock.includes('继续拉起客户端'),
      'C2 无待生效切号时不重放（保留退出刷新 token），重放失败也继续拉起');
    const lStart = daemonSrc.indexOf("if (req.method === 'POST' && p === '/api/logout')");
    const lEnd = daemonSrc.indexOf('// /api/batch-claim', lStart);
    ok(daemonSrc.slice(lStart, lEnd).includes('pendingRelaunchAuth = null;'), 'C3 退出登录后清空 pendingRelaunchAuth，不会复活旧切号');
    const sStart = daemonSrc.indexOf("if (req.method === 'POST' && p === '/api/switch')");
    const swLine = daemonSrc.indexOf('const acct = switchTo(DATA_DIR, uid, log);', sStart);
    const swRel = daemonSrc.indexOf('if (body.reload) {', swLine);
    ok(daemonSrc.slice(swLine, swRel).includes('pendingRelaunchAuth = { uid: String(acct.uid)'), 'C4 pendingRelaunchAuth 在 if (body.reload) 之外记录（reload=false 同样受保护）');

    const bareLib = fs.readFileSync(LIB, 'utf8').replace(/\r\n/g, '').split('\n').length - 1;
    const bareD = daemonSrc.replace(/\r\n/g, '').split('\n').length - 1;
    ok(bareLib === 0 && bareD === 0, 'D1 lib.js 与 daemon.js 保持纯 CRLF 行尾');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  console.log(`\nrelaunch-auth-guard: ${pass} passed, ${failures.length} failed`);
  if (failures.length) process.exit(1);
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
