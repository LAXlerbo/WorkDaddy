'use strict';

// 回归：Windows 桌面 Shell 重启脚本的中文错误信息必须以 UTF-8 输出，
// 避免 Windows PowerShell 5.1 按系统 ANSI(CP936/GBK) 输出后被 Node 当 UTF-8 解码成乱码。
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const psPath = path.join(ROOT, 'scripts', 'windows-relaunch-standard.ps1');
const psRaw = fs.readFileSync(psPath);
const ps1 = psRaw.toString('utf8').replace(/^\uFEFF/, '');
const launcher = fs.readFileSync(path.join(ROOT, 'scripts', 'win-launcher.js'), 'utf8');

let passed = 0;
function ok(name, cond) {
  assert.ok(cond, name);
  passed++;
  console.log('  ✓ ' + name);
}

// [A] PowerShell 脚本编码设置
const paramEnd = ps1.indexOf('\r\n)');
const firstThrow = ps1.indexOf("throw '");
const encLine = ps1.split(/\r?\n/).find(l => l.includes('[Console]::OutputEncoding'));
const encPos = ps1.indexOf(encLine);
ok('PS 文件保留 UTF-8 BOM，保证中文字符串字面量按 UTF-8 解析',
  psRaw[0] === 0xef && psRaw[1] === 0xbb && psRaw[2] === 0xbf);
ok('编码设置位于 param(...) 之后、首个 throw 之前',
  !!encLine && paramEnd > 0 && encPos > paramEnd && firstThrow > 0 && encPos < firstThrow);
ok('重定向输出统一为无 BOM UTF-8', /\[Console\]::OutputEncoding\s*=\s*\[Text\.UTF8Encoding\]::new\(\$false\)/.test(encLine));
ok('同时设置管道输出编码 $OutputEncoding', /\$OutputEncoding\s*=/.test(encLine));

// [B] Node 侧调用契约
const start = launcher.indexOf('function relaunchWithDesktopShell(nodeBin) {');
assert.ok(start >= 0, 'relaunchWithDesktopShell 存在');
const relLen = launcher.slice(start).search(/\r?\nfunction /);
assert.ok(relLen > 0, 'relaunchWithDesktopShell 结束位置可定位');
const fnSrc = launcher.slice(start, start + relLen);
ok('Node 以 UTF-8 解码 -File 模式子进程输出',
  fnSrc.includes("encoding: 'utf8'") && fnSrc.includes("'-File', helper"));

function runRelaunch(stderrText, status = 1) {
  const calls = [];
  let caught = null;
  const ctx = {
    path,
    fs: { existsSync: () => true },
    SCRIPTS_DIR: path.join(ROOT, 'scripts'),
    __filename: path.join(ROOT, 'scripts', 'win-launcher.js'),
    process: { env: { SystemRoot: 'C:\\Windows' } },
    spawnSync: (exe, args, opts) => {
      calls.push({ exe, args, opts });
      return { status, error: null, stdout: '', stderr: stderrText };
    }
  };
  vm.createContext(ctx);
  vm.runInContext(fnSrc + '\r\nthis.run = relaunchWithDesktopShell;', ctx);
  try { ctx.run('C:\\node.exe'); } catch (e) { caught = e; }
  return { caught, calls };
}

const originalMessage = '无法取得 Explorer 桌面视图，拒绝以管理员权限继续启动。';
const utf8Result = runRelaunch('错误: ' + originalMessage);
ok('UTF-8 中文 stderr 完整保留，无 U+FFFD 替换符',
  !!utf8Result.caught && utf8Result.caught.message.includes(originalMessage) &&
  !utf8Result.caught.message.includes('\uFFFD'));

// [C] 历史乱码成因对照：GBK 原文被当 UTF-8 解码会产生 U+FFFD，且事后不可转码还原
const gbkBytes = Buffer.from(
  'cedeb7a8c8a1b5c3204578706c6f72657220d7c0c3e6cad3cdbc' +
  'a3acbedcbef8d2d4b9dcc0edd4b1c8a8cfdebcccd0f8c6f4b6afa1a3', 'hex'
);
const legacyGarbled = gbkBytes.toString('utf8');
const garbledResult = runRelaunch(legacyGarbled);
ok('旧 GBK 输出复现 Sentry 中的乱码，且含 28 处 U+FFFD（不可事后转码）',
  garbledResult.caught.message.includes('无法通过桌面 Shell 重新启动') &&
  (garbledResult.caught.message.match(/\uFFFD/g) || []).length === 28 &&
  !garbledResult.caught.message.includes(originalMessage));

const okResult = runRelaunch('', 0);
ok('成功路径不抛异常', okResult.caught === null && okResult.calls.length === 1);

const { redactText } = require(path.join(ROOT, 'scripts', 'sentry-report.js'));
ok('脱敏函数不破坏中文 UTF-8 文本', redactText(originalMessage) === originalMessage);

console.log('test-win-launcher-encoding: ' + passed + ' passed, 0 failed');
