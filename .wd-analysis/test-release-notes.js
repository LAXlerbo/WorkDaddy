'use strict';
/*
 * test-release-notes.js —— Release 正文的可读变更说明 + 机器校验行分离。
 *
 * 病灶：Release body 原本只有 `SHA256 (文件名): hex`，面板「发现新版本」卡片原样显示，
 * 用户看不出改了什么；前端虽然有过滤正则，但只认 `SHA256:`，括号写法漏网。
 */

const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const RN = require(path.join(ROOT, 'scripts', 'release-notes.js'));

let pass = 0;
const failures = [];
function ok(cond, label, extra) {
  if (cond) { pass += 1; console.log('  ok   ' + label); }
  else {
    failures.push(label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
    console.log('  FAIL ' + label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
  }
}

const CHANGELOG = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');

console.log('[A] CHANGELOG 版本节提取');
{
  const section = RN.extractVersionSection(CHANGELOG, '1.11.2');
  ok(section.length > 200, 'A1 v1.11.2 正文被完整提取（不是空串）', section.length);
  ok(section.includes('403 限流被误报'), 'A2 提取的是真正的变更说明');
  ok(!section.includes('## v1.11.1'), 'A3 不串到下一个版本节');
  ok(RN.extractVersionSection(CHANGELOG, '9.9.9') === '', 'A4 不存在的版本 → 空串（不编造）');
  ok(RN.extractVersionSection('# x\r\n## v1.2.3\r\n正文\r\n## v1.2.2\r\n', '1.2.3') === '正文', 'A5 CRLF 与相邻版本节都能处理');
}

console.log('[B] 正文合成：人读说明在前，SHA 兜底在后');
{
  const sha = 'SHA256 (WorkDaddy-Setup-1.11.2.exe): ' + 'b'.repeat(64) + '\n';
  const body = RN.buildReleaseNotes(CHANGELOG, '1.11.2', sha);
  ok(body.indexOf('403 限流被误报') < body.indexOf('SHA256 ('), 'B1 变更说明在 SHA256 之前');
  ok(body.includes(sha.trim()), 'B2 SHA256 行完整保留（update-check 兜底要靠它）');
  ok(RN.buildReleaseNotes(CHANGELOG, '9.9.9', sha) === sha.trim() + '\n', 'B3 没有变更说明时仍保留 SHA 行');
  ok(RN.buildReleaseNotes('', '1.11.2', '') === '', 'B4 两者都没有 → 空正文');
}

console.log('[C] 面板展示过滤');
{
  ok(!RN.isHumanReadableNote('SHA256 (WorkDaddy-Setup-1.11.2.exe): ' + 'a'.repeat(64)),
    'C1 括号写法的 SHA256 行被过滤（这是原来漏网的那种）');
  ok(!RN.isHumanReadableNote('SHA256: ' + 'a'.repeat(64)), 'C2 旧版冒号写法也被过滤');
  ok(!RN.isHumanReadableNote('a'.repeat(64) + '  WorkDaddy-1.11.2.dmg'), 'C3 sha256sum 格式行被过滤');
  ok(RN.isHumanReadableNote('- **403 限流被误报成网络超时**'), 'C4 真正的变更说明保留');
}

console.log('[D] CI 与前端接线');
{
  const win = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'build-win.yml'), 'utf8');
  ok(win.includes('node scripts/build-release-notes.js "${{ steps.ver.outputs.version }}"'),
    'D1 Windows CI 调用合成脚本');
  ok(win.includes('body_path: release/notes.txt') && !win.includes('body_path: release/notes-sha.txt'),
    'D2 Release body 改用合成后的 notes.txt');
  ok(win.includes('Get-Content -Raw -Encoding utf8 -LiteralPath release\\notes.txt'),
    'D3 校正正文步骤按 UTF-8 读中文说明（否则 PowerShell 默认 ANSI 乱码）');

  const inject = fs.readFileSync(path.join(ROOT, 'scripts', 'inject.js'), 'utf8').replace(/\r\n/g, '\n');
  ok(inject.includes("!/^SHA-?256\\b/i.test(l)"), 'D4 前端过滤正则用 \\b，覆盖括号写法');
  ok(inject.includes(".replace(/\\*\\*/g, '').replace(/`/g, '')"), 'D5 展示时去掉 Markdown 粗体与反引号');

  const mac = fs.readFileSync(path.join(ROOT, 'scripts', 'build-mac-dmg.sh'), 'utf8');
  ok(/\brelease-notes\.js\b/.test(mac), 'D6 release-notes.js 已进 mac 打包清单');
}

console.log('\n==== 结果：' + pass + ' 通过 / ' + failures.length + ' 失败 ====');
if (failures.length) process.exitCode = 1;
