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
const realpath = (p) => 'C:\\wd\\' + path.win32.basename(p);
for (const name of ['WorkBuddy-app.exe', 'WorkBuddyAI-app.exe', 'WorkBuddy Code CN.exe', 'WorkBuddy Code.exe']) {
  assert.doesNotThrow(() => filterVerifiedWindowsProcesses('C:\\wd\\' + name, [], realpath), `进程白名单接受 ${name}`);
  passed += 1;
}
const processes = [
  { ProcessId: 101, Name: 'WorkBuddy.exe', ExecutablePath: 'C:\\wd\\WorkBuddy.exe' },
  { ProcessId: 102, Name: 'WorkBuddy-app.exe', ExecutablePath: 'C:\\wd\\versions\\5.13.4\\WorkBuddy-app.exe' },
  { ProcessId: 103, Name: 'Notepad.exe', ExecutablePath: 'C:\\Windows\\Notepad.exe' },
];
const matched = filterVerifiedWindowsProcesses('C:\\wd\\WorkBuddy.exe', processes, realpath,
  new Set(['workbuddy.exe', 'workbuddy-app.exe']));
ok(matched.length === 2 && matched.some((p) => p.Name === 'WorkBuddy-app.exe'),
  '同一安装目录的顶层启动器与版本化 app 进程都被识别');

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

console.log(`PASS windows-client-compat: ${passed} checks`);
