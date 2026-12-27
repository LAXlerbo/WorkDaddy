'use strict';
// #3 / #4 最小修复回归守卫：
//   Bug1 版本化 Windows 路径的 CDP target 归属判定
//   Bug2 5.13.2 版本化主程序的 authFile / apiHost 自动发现
//   Bug4 按账号 auth.domain 选 API host（白名单，回落 profile）
//   Bug5 切号前目标账号凭据预检（明确鉴权错误 409 中止，网络错误仅告警）
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const cdpTargets = require(path.join(ROOT, 'scripts', 'cdp-targets.js'));
const workbuddyTarget = require(path.join(ROOT, 'scripts', 'workbuddy-target.js'));
const daemonSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'daemon.js'), 'utf8');

let pass = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { pass += 1; console.log('  ok   ' + label); }
  else { failures.push(label); console.log('  FAIL ' + label); }
}

function evalHelper(name, deps = {}) {
  const start = daemonSrc.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`missing helper ${name}`);
  let depth = 0;
  let inBlock = false;
  let end = start;
  for (let i = start; i < daemonSrc.length; i++) {
    const ch = daemonSrc[i];
    if (ch === '{') { depth += 1; inBlock = true; }
    else if (ch === '}') { depth -= 1; if (inBlock && depth === 0) { end = i + 1; break; } }
  }
  const code = daemonSrc.slice(start, end);
  const sandbox = Object.assign({ ALLOWED_CN_API_HOSTS: new Set(['https://www.workbuddy.cn', 'https://www.codebuddy.cn']), WB_API_ENDPOINT: 'https://www.workbuddy.cn' }, deps);
  vm.createContext(sandbox);
  vm.runInContext(code + `\n;globalThis.__fn = ${name};`, sandbox);
  return sandbox.__fn;
}

console.log('[A] Bug1 版本化 Windows CDP target 归属');
const VERSIONED_CN = 'file:///D:/Program%20Files/WorkBuddy/versions/5.13.2/resources/app.asar/renderer/index.html?locale=zh-CN';
const LEGACY_CN = 'file:///D:/WorkBuddy/resources/app.asar/renderer/index.html';
const VERSIONED_AI = 'file:///D:/WorkBuddy%20AI/versions/5.13.2/resources/app.asar/renderer/index.html';
const LEGACY_AI = 'file:///D:/WorkBuddy%20AI/resources/app.asar/renderer/index.html';
const cnProfile = { id: 'workbuddy-cn', kind: 'workbuddy', customTarget: false };
const aiProfile = { id: 'workbuddy-ai', kind: 'workbuddy', customTarget: false };
ok(cdpTargets.classifyTarget(VERSIONED_CN, 'WorkBuddy', '') === 'workbuddy-cn', 'A1 版本化国内版路径识别为 workbuddy-cn');
ok(cdpTargets.classifyTarget(LEGACY_CN, 'WorkBuddy', '') === 'workbuddy-cn', 'A2 旧版国内版路径保持兼容');
ok(cdpTargets.classifyTarget(VERSIONED_AI, 'WorkBuddy AI', '') === 'workbuddy-ai', 'A3 版本化 AI 版路径识别为 workbuddy-ai');
ok(cdpTargets.classifyTarget(LEGACY_AI, 'WorkBuddy AI', '') === 'workbuddy-ai', 'A4 旧版 AI 版路径保持兼容');
ok(cdpTargets.isTargetForProfile({ type: 'page', url: VERSIONED_CN, title: 'WorkBuddy' }, cnProfile) === true, 'A5 官方 profile 接受版本化主页面');
ok(cdpTargets.isTargetForProfile({ type: 'page', url: VERSIONED_CN, title: 'WorkBuddy' }, aiProfile) === false, 'A6 不跨 profile 注入 AI 实例');
ok(cdpTargets.isTargetForProfile({ type: 'page', url: VERSIONED_CN, title: 'WorkBuddy' }, { id: 'workbuddy-cn', kind: 'workbuddy', customTarget: true, targetHints: ['workbuddy-cn'] }) === true, 'A7 企业/自定义目标接受版本化主页面');
ok(cdpTargets.looksLikeWbFamilyTarget({ url: VERSIONED_CN, title: 'WorkBuddy', description: '' }) === true, 'A8 版本化页面被识别为同族页面');

console.log('[B] Bug2 版本化主程序 authFile / apiHost 发现');
const tmpHome = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-target-'));
try {
  const authDir = path.join(tmpHome, '.workbuddy', 'auth');
  fs.mkdirSync(authDir, { recursive: true });
  fs.writeFileSync(path.join(authDir, 'workbuddy-desktop.info'), JSON.stringify({ auth: { domain: 'www.codebuddy.cn' } }), 'utf8');
  const target = workbuddyTarget.buildTargetFromBinary({
    binary: 'D:\\Program Files\\WorkBuddy\\versions\\5.13.2\\WorkBuddy-app.exe',
    platform: 'win32',
    profileId: 'workbuddy-cn',
    home: tmpHome,
    localAppData: path.join(tmpHome, 'AppData', 'Local'),
  });
  ok(target.authFile && target.authFile.toLowerCase().endsWith('workbuddy-desktop.info'), 'B1 发现 ~/.workbuddy/auth/workbuddy-desktop.info');
  ok(target.apiHost === 'https://www.codebuddy.cn', 'B2 从 auth.domain 推导 apiHost');
  ok(target.capabilities.accounts === true, 'B3 capabilities.accounts 为 true');
  // Windows 目标的目录分隔符语义：在 macOS 上宿主 path 是 posix，必须用 path.win32.dirname
  ok(target.dataRoot && path.win32.dirname(target.sessionDb).toLowerCase() === target.dataRoot.toLowerCase(), 'B4 dataRoot 与 sessionDb 同根');
  ok(target.sessionDb && target.sessionDb.toLowerCase().endsWith('workbuddy.db'), 'B5 sessionDb 指向 workbuddy.db');
  // 旧目录兜底：删除新位置，写入旧 CodeBuddyExtension 目录
  fs.unlinkSync(path.join(authDir, 'workbuddy-desktop.info'));
  const legacyAuth = path.join(tmpHome, 'AppData', 'Local', 'CodeBuddyExtension', 'Data', 'Public', 'auth');
  fs.mkdirSync(legacyAuth, { recursive: true });
  fs.writeFileSync(path.join(legacyAuth, 'workbuddy-desktop-workbuddy-app.info'), JSON.stringify({ auth: { domain: 'www.workbuddy.cn' } }), 'utf8');
  const legacy = workbuddyTarget.buildTargetFromBinary({
    binary: 'D:\\Program Files\\WorkBuddy\\versions\\5.13.2\\WorkBuddy-app.exe',
    platform: 'win32',
    profileId: 'workbuddy-cn',
    home: tmpHome,
    localAppData: path.join(tmpHome, 'AppData', 'Local'),
  });
  ok(!!legacy.authFile && legacy.authFile.includes('CodeBuddyExtension'), 'B6 旧 CodeBuddyExtension 目录仍可兜底');
  ok(legacy.apiHost === 'https://www.workbuddy.cn', 'B7 旧目录推导 apiHost 仍成立');
} finally {
  fs.rmSync(tmpHome, { recursive: true, force: true });
}

console.log('[C] Bug4 按域名选 API host');
const apiHostForAccount = evalHelper('apiHostForAccount');
ok(apiHostForAccount({ domain: 'www.workbuddy.cn' }) === 'https://www.workbuddy.cn', 'C1 国内主域白名单');
ok(apiHostForAccount({ domain: 'https://www.codebuddy.cn' }) === 'https://www.codebuddy.cn', 'C2 codebuddy.cn 白名单');
ok(apiHostForAccount({ domain: 'www.workbuddy.ai' }) === 'https://www.workbuddy.ai', 'C3 *.ai 白名单');
ok(apiHostForAccount({ domain: 'evil.example.com' }) === 'https://www.workbuddy.cn', 'C4 非白名单域名回落 profile');
ok(apiHostForAccount(null) === 'https://www.workbuddy.cn', 'C5 空域名回落 profile');
ok(!/refreshAuthToken\(auth,\s*\{\s*apiHost:\s*PROFILE\.apiHost/.test(daemonSrc), 'C6 token 刷新不再使用全局 PROFILE.apiHost');
ok(!/fetchGrowth(?:TodayActive|Streak)\([^)]*\{\s*apiHost:\s*PROFILE\.apiHost/.test(daemonSrc), 'C7 成长接口不再使用全局 PROFILE.apiHost');

console.log('[D] Bug5 切号目标凭据预检');
const isDefiniteAuthRefreshError = evalHelper('isDefiniteAuthRefreshError');
ok(isDefiniteAuthRefreshError('HTTP 401') === true, 'D1 401 判为明确鉴权错误');
ok(isDefiniteAuthRefreshError('HTTP 403') === true, 'D2 403 判为明确鉴权错误');
ok(isDefiniteAuthRefreshError('token expired') === true, 'D3 token 过期判为明确鉴权错误');
ok(isDefiniteAuthRefreshError('登录身份过期') === true, 'D4 中文过期文案判为明确鉴权错误');
ok(isDefiniteAuthRefreshError('刷新请求超时') === false, 'D5 网络超时不阻断切号');
ok(isDefiniteAuthRefreshError('fetch failed') === false, 'D6 fetch 失败不阻断切号');
ok(isDefiniteAuthRefreshError('read-account-failed') === false, 'D7 本地读失败不阻断切号');
ok(/async function prepareLiveAuthBeforeSwitch\(targetUid\)/.test(daemonSrc), 'D8 prepareLiveAuthBeforeSwitch 接收目标 uid');
ok(/await precheckTargetCredentialsBeforeSwitch\(targetUid\)/.test(daemonSrc), 'D9 切号前接线目标凭据预检');
ok((daemonSrc.match(/prepareLiveAuthBeforeSwitch\(uid\)/g) || []).length >= 2, 'D10 自动/手动切号两路都传入目标 uid');
ok(/async function precheckTargetCredentialsBeforeSwitch\(uid\)/.test(daemonSrc) && /refreshAccountBackupToken\(targetUid,\s*\{\s*force:\s*true\s*\}\)/.test(daemonSrc), 'D11 目标账号备份强制刷新');
ok(/err\.statusCode = 409/.test(daemonSrc.slice(daemonSrc.indexOf('async function precheckTargetCredentialsBeforeSwitch'))), 'D12 明确鉴权错误折成 409 中止切号');

console.log(`\n结果：${pass} 通过 / ${failures.length} 失败`);
if (failures.length) { failures.forEach((f) => console.log('  - ' + f)); process.exitCode = 1; }
