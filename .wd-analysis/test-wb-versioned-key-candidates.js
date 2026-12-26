'use strict';
/*
 * test-wb-versioned-key-candidates.js —— WorkBuddy 5.12+ 版本化安装目录取钥候选守卫。
 *
 * 参考 USCZJJ 公开版 1.0.12：5.12 起根目录 WorkBuddy.exe 只是启动壳，
 * 以 ELECTRON_RUN_AS_NODE 运行不暴露存储绑定，真正主程序在
 * versions/<版本>/WorkBuddy-app.exe。旧实现只给根候选 ⇒ 账号显示「(已加密)」。
 * 本套件用沙箱 + io 注入实测候选顺序、版本排序与旧布局兜底。
 *
 * 跑法：node .wd-analysis/test-wb-versioned-key-candidates.js
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
const lib = require('../scripts/lib.js');

const SANDBOX = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-versioned-key-'));
process.on('exit', () => { try { fs.rmSync(SANDBOX, { recursive: true, force: true }); } catch (_) {} });

let pass = 0;
function ok(cond, label, extra) {
  if (cond) { pass += 1; console.log('  ok   ' + label); }
  else {
    console.log('  FAIL ' + label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
    process.exitCode = 1;
  }
}
function eq(actual, expected, label) { ok(actual === expected, label, { actual, expected }); }

// 把 Windows 风格路径映射到沙箱真实路径，真实验证 fs 存在性与目录排序
const LOCAL_APPDATA = 'C:\\Users\\fixture\\AppData\\Local';
const PROGRAMS = path.win32.join(LOCAL_APPDATA, 'Programs');
function toLocal(winPath) {
  const rel = String(winPath).replace(LOCAL_APPDATA, '').replace(/\\/g, path.sep).replace(/^[/\\]+/, '');
  return path.join(SANDBOX, rel);
}
const io = {
  readdirSync: (winPath, opts) => fs.readdirSync(toLocal(winPath), opts),
  existsSync: (winPath) => fs.existsSync(toLocal(winPath)),
};
function touch(winPath) {
  const local = toLocal(winPath);
  fs.mkdirSync(path.dirname(local), { recursive: true });
  fs.writeFileSync(local, 'stub');
}

function main() {
  const pathApi = path.win32;
  const cnBase = pathApi.join(PROGRAMS, 'WorkBuddy', 'WorkBuddy.exe');
  const aiBase = pathApi.join(PROGRAMS, 'WorkBuddyAI', 'WorkBuddyAI.exe');
  const v512Work = pathApi.join(PROGRAMS, 'WorkBuddy', 'versions', '5.12.0', 'WorkBuddy-app.exe');
  const v513Work = pathApi.join(PROGRAMS, 'WorkBuddy', 'versions', '5.13.2', 'WorkBuddy-app.exe');
  const v513Ai = pathApi.join(PROGRAMS, 'WorkBuddy', 'versions', '5.13.2', 'WorkBuddyAI-app.exe');
  const v512Ai = pathApi.join(PROGRAMS, 'WorkBuddyAI', 'versions', '5.12.0', 'WorkBuddyAI-app.exe');

  // 1) 无 versions 目录 ⇒ 旧布局候选原样保留，零行为变化
  eq(JSON.stringify(lib.wdCompatWindowsExeCandidates({ localAppData: LOCAL_APPDATA, io, profileId: 'workbuddy-cn', configured: '' })),
    JSON.stringify([cnBase, aiBase]), 'K1 旧布局（无 versions）返回与原实现完全一致');

  // 2) 构造版本化主程序：版本号倒序、stem 优先、启动壳排后
  touch(v512Work); touch(v513Work); touch(v513Ai); touch(v512Ai);
  const ordered = lib.wdCompatWindowsExeCandidates({ localAppData: LOCAL_APPDATA, io, profileId: 'workbuddy-cn', configured: '' });
  ok(ordered.indexOf(v513Work) >= 0 && ordered.indexOf(v513Work) < ordered.indexOf(cnBase),
    'K2 5.13.2 真实主程序排在根目录启动壳之前', ordered);
  ok(ordered.indexOf(v513Work) < ordered.indexOf(v512Work),
    'K3 版本号倒序（5.13.2 先于 5.12.0）', ordered);
  ok(ordered.indexOf(v513Ai) < ordered.indexOf(v512Work),
    'K4 同版本内 ${stem}-app.exe 优先于通用候选', ordered);
  ok(ordered.indexOf(v512Ai) >= 0 && ordered.indexOf(v512Ai) < ordered.indexOf(aiBase),
    'K5 WorkBuddyAI 版本化主程序也优先于其根候选', ordered);
  eq(ordered[ordered.length - 1], aiBase, 'K6 最后一个仍是旧布局兜底候选');
  eq(new Set(ordered).size, ordered.length, 'K7 候选去重');

  // 3) 显式配置也在 bases 中，且版本化候选优先于配置指向的启动壳
  const customBase = pathApi.join(PROGRAMS, 'Custom', 'WorkBuddy.exe');
  const customApp = pathApi.join(PROGRAMS, 'Custom', 'versions', '5.13.2', 'WorkBuddy-app.exe');
  touch(customApp);
  const withConfigured = lib.wdCompatWindowsExeCandidates({ localAppData: LOCAL_APPDATA, io, profileId: 'workbuddy-cn', configured: customBase });
  ok(withConfigured.indexOf(customApp) >= 0 && withConfigured.indexOf(customApp) < withConfigured.indexOf(customBase),
    'K8 显式配置的版本化主程序优先于其根启动壳', withConfigured);
  eq(withConfigured[0], customApp, 'K9 显式配置的候选仍排最前');

  // 4) CodeBuddy profile 不把 configured 当取钥来源，但保留官方 WorkBuddy 候选
  const codebuddy = lib.wdCompatWindowsExeCandidates({ localAppData: LOCAL_APPDATA, io, profileId: 'codebuddy-cn', configured: customBase });
  ok(!codebuddy.includes(customBase) && !codebuddy.includes(customApp), 'K10 CodeBuddy 不采用自定义配置作为取钥来源');
  ok(codebuddy.includes(v513Work), 'K11 CodeBuddy 仍可用官方 WorkBuddy 版本化主程序取钥');

  // 5) 直接调用辅助函数：异常目录安全返回空，不抛错
  const versioned = lib.wdCompatVersionedExeCandidates(cnBase, pathApi, io);
  ok(versioned.length >= 3, 'K12 辅助函数已导出并返回已存在的版本化候选', versioned);
  eq(JSON.stringify(lib.wdCompatVersionedExeCandidates(pathApi.join(PROGRAMS, 'Missing', 'WorkBuddy.exe'), pathApi, io)), '[]',
    'K13 缺失目录安全返回空数组');

  console.log('');
  console.log('==== test-wb-versioned-key-candidates: ' + pass + ' passed, ' + (process.exitCode ? 'failed' : '0 failed') + ' ====');
}
main();
