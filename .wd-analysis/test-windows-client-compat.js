'use strict';
// WorkBuddy 5.12+ *-app.exe 与 WorkBuddy Code 5.1+ 更名兼容守卫（跨平台可跑）。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { filterVerifiedWindowsProcesses } = require('../scripts/windows-process-boundary.js');
const { PROFILES, resolveProfileAppPath } = require('../scripts/profiles.js');

const root = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const iss = read('scripts/win/workdaddy.iss');
const go = read('scripts/windows-native/main.go');
const launcher = read('scripts/win-launcher.js');
const daemon = read('scripts/daemon.js');
const nativeIdentity = read('scripts/codebuddy-native.js');

let passed = 0;
function ok(cond, label) {
  assert.ok(cond, label);
  passed += 1;
}

// 1) 真实行为：Windows 进程白名单允许新版主程序与版本化 app 主程序
const { windowsProcessNames, resolveVersionedOfficialMain } = require('../scripts/workbuddy-launch-env.js');
const realpath = (p) => p;
for (const [id, stem] of [['workbuddy-cn','WorkBuddy'], ['workbuddy-ai','WorkBuddyAI']]) {
  const base = `C:\\wd\\${stem}.exe`;
  const profile = { id };
  const main = resolveVersionedOfficialMain(profile, base, {
    readdirSync: () => ['5.9.1','5.13.4','6.0.0','backup','5.13.4.0'].map(name => ({ name, isDirectory: () => true })),
    statSync: file => ({ isFile: () => !file.includes('6.0.0') }),
  });
  ok(main === `C:\\wd\\versions\\5.13.4.0\\${stem}-app.exe`, `${id} 选择有效的最高版本`);
  const names = windowsProcessNames(profile, [stem.toLowerCase()+'.exe']);
  ok(names.includes(path.win32.basename(main).toLowerCase()), `${id} 识别实际进程`);
  const rows = [base,main,main.replace('C:', 'D:')].map((file,i) => ({ProcessId: 101+i, Name: path.win32.basename(file), ExecutablePath:file}));
  const matched = filterVerifiedWindowsProcesses(main, rows, realpath);
  ok(matched.length===1 && matched[0].ProcessId===102, `${id} 不混入其他安装目录或启动壳`);
  ok(windowsProcessNames({...profile,customTarget:true},['custom.exe']).length===1, `${id} 自定义目标不扩展`);
}
for (const name of ['WorkBuddy Code CN.exe','WorkBuddy Code.exe']) {
  assert.doesNotThrow(() => filterVerifiedWindowsProcesses('C:\\wd\\'+name, [], realpath));
  passed++;
}

// 2) profile 名称清单
ok(PROFILES['codebuddy-cn'].binaryNames.includes('WorkBuddy Code CN.exe'), 'codebuddy-cn 识别新版主程序');
ok(PROFILES['codebuddy-intl'].binaryNames.includes('WorkBuddy Code.exe'), 'codebuddy-intl 识别新版主程序');
ok(typeof resolveProfileAppPath === 'function', 'profiles 提供实际安装路径解析');

// 3) Inno Setup 安装器：双名称 + InstallLocation 目录枚举 + 新版目录
for (const name of ['WorkBuddy-app.exe', 'WorkBuddyAI-app.exe', 'WorkBuddy Code CN.exe', 'WorkBuddy Code.exe']) {
  ok(iss.includes("'" + name + "'"), `安装器候选名称包含 ${name}`);
}
for (const dir of ['WorkBuddy Code CN', 'WorkBuddy Code', 'WorkBuddyAI', 'WorkBuddy']) {
  ok(iss.includes(dir), `安装器候选目录包含 ${dir}`);
}
ok(iss.includes('procedure ConsiderClientDirectory(') && iss.includes('ConsiderClientDirectory(Value, BestCandidate)'),
  '安装器按 InstallLocation 目录枚举所有合法主程序');
ok(iss.includes('PreferredClientBinary('), '安装器同版本优先选择真正主程序');
ok(iss.includes('NameIdx: Integer;') && iss.includes('for NameIdx := 0 to ClientExecutableNameCount() - 1 do'), '安装器 App Paths 循环变量已声明');
ok(iss.includes("'请选择要连接的 WorkBuddy .exe 主程序。'"), '安装器提示文案与新名称一致');
ok(/if HasOfficialClient then\s*begin\s*DetectedPath := DetectedOfficialPath;/.test(iss) && iss.includes('5.12+ 客户端升级后版本化目录会变'),
  '安装器识别到官方客户端时默认使用自动识别路径');
ok(!iss.includes('PreferDetectedOfficialClient('), '安装器不再因“上次路径版本更高”回退到旧保存路径');
ok(iss.includes('已默认使用自动识别的官方客户端；上次为企业版/自定义路径，如需沿用请点击“浏览”。'),
  '企业版/自定义路径与自动识别结果不同时给出明确提示');
ok(!iss.includes('已保留上次安装选择，可直接继续或修改。'), '不再把“保留上次安装选择”作为常规默认文案');
ok(iss.includes('function ResolveDisplayClientVersion(const Binary: String): String;') &&
  iss.includes("ChangeFileExt(Expected, '-app.exe')") && iss.includes("+ 'versions'"),
  '安装器从 versions 目录解析真实主程序版本');
ok(iss.includes("FindFirst(AddBackslash(VersionsDir) + '*', FindRec)") && iss.includes('FILE_ATTRIBUTE_DIRECTORY') && !iss.includes('faDirectory'), '使用 Inno Pascal 两参数目录枚举');
ok(iss.includes('IsVersionDirectory(Ver)') && iss.includes('CompareVersionStrings(Ver, Best)'), '按有效版本目录排序');
ok(iss.includes('检测到安装版本：') && iss.includes('GetVersionNumbersString(MainExe, Result)'), '展示所选目标安装版本');
ok(iss.includes('CompareText(ExtractFileName(Binary), Expected) <> 0'), '自定义程序不借用官方目录');
ok(iss.includes('PreserveSavedClient := WizardSilent and HasSavedClient and UsableClientFile(SavedPath)') && iss.includes('if PreserveSavedClient then'), '静默升级不重写有效目标');
ok(go.includes('target := readConfiguredTarget(profile, false)'), '安装器读取原保存入口');

// 4) Go 原生助手：CodeBuddy 四 profile 与 5.12+ 版本化主程序
ok(go.includes('profileCodeCN   = "codebuddy-cn"') && go.includes('profileCodeIntl = "codebuddy-intl"'),
  'Go 助手识别 CodeBuddy 两个 profile');
ok(go.includes('func officialWorkBuddyAppName(') && go.includes('"WorkBuddy-app.exe"') && go.includes('"WorkBuddyAI-app.exe"'),
  'Go 助手识别 5.12+ 版本化 app 主程序');
ok(go.includes('func resolveOfficialWorkBuddyBinary(') && go.includes('"versions"'),
  'Go 助手从 versions 目录解析最新官方主程序');
ok(go.includes('func codeBuddyFileNameMatches(') && go.includes('"WorkBuddy Code CN.exe"') && go.includes('"WorkBuddy Code.exe"'),
  'Go 助手识别更名后的 CodeBuddy 主程序');
ok(go.includes('func workBuddyImageNames(') && go.includes('"sort"'),
  'Go 助手按 profile 枚举候选镜像并排序版本目录');

// 5) JS 启动器与守护进程：按 profile 动态枚举注册表与安装目录
for (const [label, src] of [['启动器', launcher], ['守护进程', daemon]]) {
  ok(src.includes('const binaryNames = PROFILE.binaryNames || [...PROFILE_BINARY_NAMES]'),
    `${label}按 profile 生成可执行名清单`);
  ok(src.includes('foreach($n in $names){ Join-Path $_.InstallLocation $n }'),
    `${label}卸载注册表按名称清单枚举候选`);
  ok(src.includes('WorkBuddy Code CN') && src.includes('WorkBuddy Code'),
    `${label}包含更名后的 CodeBuddy 安装目录`);
}
ok(nativeIdentity.includes('resolveProfileAppPath') && nativeIdentity.includes('legacyUserDataRoots'),
  'CodeBuddy 原生身份认证兼容新旧安装路径与用户数据目录');

// 6) #3: Windows 版本化入口不能把可执行文件的 -app 后缀当作数据目录名。
// 仅模拟文件元数据，配置读写使用独立临时目录，避免依赖宿主平台和真实用户文件。
const os = require('node:os');
const { buildTargetFromBinary, writeWorkBuddyTarget } = require('../scripts/workbuddy-target.js');
const { getProfile } = require('../scripts/profiles.js');
const win = path.win32;
const home = 'C:\\Users\\Fixture';
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-data-paths-'));
const binary = 'D:\\Apps\\WorkBuddy\\versions\\5.13.2\\WorkBuddy-app.exe';
const opts = { platform: 'win32', profileId: 'workbuddy-cn', binary, home, localAppData: dataDir };
const paths = dir => ({ dataRoot: dir, sessionDb: win.join(dir, 'workbuddy.db'), modelsFile: win.join(dir, 'models.json') });
const standard = paths(win.join(home, '.workbuddy'));
const previous = paths(win.join(home, '.workbuddy-app'));
const files = new Set();
const denied = new Set();
const stat = fs.statSync;
const homedir = os.homedir;
function checkPaths(target, expected, label) {
  ok(Object.entries(expected).every(([key, value]) => target[key] === value), label);
}
try {
  os.homedir = () => home;
  fs.statSync = (file, ...args) => {
    if (typeof file === 'string' && file.startsWith(home + '\\')) {
      if (denied.has(file)) throw Object.assign(new Error('denied'), { code: 'EACCES' });
      if (!files.has(file) && args[0]?.throwIfNoEntry === false) return undefined;
      if (!files.has(file)) throw Object.assign(new Error('missing'), { code: 'ENOENT' });
      return { isFile: () => true };
    }
    return stat(file, ...args);
  };
  const legacy = buildTargetFromBinary(opts);
  checkPaths(legacy, previous, '缺少标准数据库时沿用原目录');
  files.add(standard.sessionDb);
  checkPaths(buildTargetFromBinary(opts), standard, '5.13.2 按已有标准数据库推导模型与会话路径');
  checkPaths(buildTargetFromBinary({ ...opts, binary: binary.replace('5.13.2', '5.14.1.0') }), standard, '兼容四段版本号');
  checkPaths(buildTargetFromBinary({ ...opts, binary: binary.replace('Apps\\WorkBuddy', 'Apps\\Other') }), previous, '非官方目录不借用 CN 数据');
  checkPaths(buildTargetFromBinary({ ...opts, profileId: 'workbuddy-ai' }), previous, 'AI 不借用 CN 数据');
  const save = target => writeWorkBuddyTarget({ dataDir, platform: 'win32', profileId: opts.profileId, target });
  const load = () => getProfile(opts.profileId, { dataDir, platform: 'win32', env: {} });
  save(legacy);
  const config = path.join(dataDir, 'workbuddy-target.json');
  const before = fs.readFileSync(config, 'utf8');
  checkPaths(load(), standard, '读取已有安装器配置时修复旧路径');
  ok(fs.readFileSync(config, 'utf8') === before, '兼容处理不回写配置');
  files.add(previous.sessionDb);
  checkPaths(load(), previous, '旧路径已有数据库时不静默切换');
  files.delete(previous.sessionDb);
  denied.add(previous.sessionDb);
  checkPaths(load(), previous, '拒绝访问旧库时不当作文件缺失');
  denied.clear();
  denied.add(standard.sessionDb);
  checkPaths(load(), previous, '无法确认标准库时保留原路径');
  denied.clear();
  const pinned = { ...previous, sessionDb: 'D:\\Personal\\pinned.db' };
  save({ ...legacy, ...pinned });
  checkPaths(load(), pinned, '独立指定数据库时不切换目录');
  save({ ...legacy, modelsFile: 'D:\\Models\\custom.json' });
  checkPaths(load(), { ...standard, modelsFile: 'D:\\Models\\custom.json' }, '保留单独指定的模型路径');
  const custom = paths('D:\\Personal');
  save({ ...legacy, ...custom });
  checkPaths(load(), custom, '保留手动数据目录');
} finally {
  fs.statSync = stat;
  os.homedir = homedir;
  fs.rmSync(dataDir, { recursive: true, force: true });
}

console.log(`PASS windows-client-compat: ${passed} checks`);
