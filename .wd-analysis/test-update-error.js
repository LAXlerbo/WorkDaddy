'use strict';
/*
 * test-update-error.js —— 更新检查失败文案的分类与根因优先级。
 *
 * 病灶（2026-12-07 真机复现）：daemon.log 里写的是 `Releases API 403`（匿名限流），
 * 面板却显示「连接 GitHub 超时（网络或代理不稳定）」。因为 API 403 先走网页兜底，
 * 网页兜底再超时后用**后一个**错误生成文案，把根因盖掉了。
 *
 * 本套件锁三件事：
 *   [A] 403 的文本/状态两种入口都能识别（现有调用点大多只传 e.message）；
 *   [B] 超时、404、未知错误各归其位；
 *   [C] daemon 接线：网页兜底失败时 API 根因优先，且打包白名单含新模块。
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const UE = require(path.join(ROOT, 'scripts', 'update-error.js'));

let pass = 0;
const failures = [];
function ok(cond, label, extra) {
  if (cond) { pass += 1; console.log('  ok   ' + label); }
  else {
    failures.push(label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
    console.log('  FAIL ' + label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
  }
}

const RATE = 'GitHub API 被限流';
const TIMEOUT = '连接 GitHub 超时';
const NOT_FOUND = '仓库不可见或暂无 Release（404）';

console.log('[A] 403 限流识别（文本 + status 两种入口）');
{
  ok(UE.isRateLimitError('Releases API 403'), 'A1 文本 Releases API 403 → 限流');
  ok(UE.isRateLimitError('anything', 403), 'A2 status=403 → 限流（即使文本没有数字）');
  ok(UE.isRateLimitError('GitHub rate limit exceeded'), 'A3 rate limit 英文 → 限流');
  ok(UE.updateApiErrorText('Releases API 403').includes(RATE), 'A4 403 文案是限流，不再误报超时');
  ok(UE.updateApiErrorText('Releases API 403') !== UE.updateApiErrorText('request timeout'),
    'A5 403 与 timeout 的文案必须不同（否则用户无法判断该换网络还是等配额）');
}

console.log('[B] 其它错误各归其位');
{
  ok(UE.updateApiErrorText('request timeout').includes(TIMEOUT), 'B1 真超时 → 超时文案');
  ok(UE.updateApiErrorText('connect ETIMEDOUT').includes(TIMEOUT), 'B2 ETIMEDOUT → 超时文案');
  ok(UE.updateApiErrorText('Releases API 404') === NOT_FOUND, 'B3 404 → 仓库/Release 不可见');
  ok(UE.updateApiErrorText('Releases API 500') === '检查失败：Releases API 500', 'B4 未知状态码原样透出');
  ok(UE.updateApiErrorText('') === '检查失败', 'B5 空错误不编造文案');
  ok(UE.isNetworkFailure(new Error('socket hang up')) && !UE.isNetworkFailure(new Error('Releases API 403')),
    'B6 网络判定不含限流（限流时网页兜底仍可能成功，不该跳过）');
}

console.log('[C] daemon 接线与打包');
{
  const daemon = fs.readFileSync(path.join(ROOT, 'scripts', 'daemon.js'), 'utf8').replace(/\r\n/g, '\n');
  ok(daemon.includes("const updateError = require('./update-error.js');"), 'C1 daemon 引用纯模块（判据只有一份）');
  ok(!/^function updateApiErrorText\(/m.test(daemon) && !/^function isNetworkFailure\(/m.test(daemon),
    'C2 daemon 内不再保留第二套错误分类实现');
  ok(daemon.includes('apiRateLimited ? apiErrText : updateError.updateApiErrorText(htmlMsg)'),
    'C3 自更新：网页兜底失败时 API 403 根因优先');
  ok((daemon.split('apiRateLimited ? apiErrText : updateError.updateApiErrorText(htmlMsg)').length - 1) === 1 &&
    !daemon.includes('checkUpstreamUpdate'),
    'C4 仅自更新路径保留 API 根因（上游版本参照已移除）');

  // 网页兜底补 SHA：Release 正文的 `SHA256 (文件名): <hex>` 走 github.com，不消耗 API 配额。
  ok(/function shaFromReleasePage\(version, assetName\) \{/.test(daemon)
    && /releases\/tag\/v\$\{version\}/.test(daemon), 'C5a daemon 有从 Release 网页取 SHA 的函数');
  ok(daemon.includes('await shaFromReleasePage(latest, asset && asset.name)')
    && /updateState\.dmgSha256 = pageSha;/.test(daemon), 'C5b 网页兜底把网页 SHA 落到 dmgSha256（installable 才能成立）');
  const names = { 'workbuddy-cn': 'WorkDaddy', 'workbuddy-ai': 'WorkDaddy-AI',
    'codebuddy-cn': 'WorkDaddy-Code-CN', 'codebuddy-intl': 'WorkDaddy-Code' };
  const source = daemon.slice(daemon.indexOf('const UPDATE_BRANDS ='), daemon.indexOf('// 仅用于界面展示的品牌名')) +
    daemon.slice(daemon.indexOf('function deterministicAssetURL('), daemon.indexOf('function selectUpdateAsset('));
  const repo = 'fixture/WorkDaddy';
  ok(Object.entries(names).every(([id, brand]) => [true, false].every(win => {
    const ctx = { PROFILE: { id }, IS_WIN: win, IS_MAC: !win, UPDATE_REPO: repo };
    const asset = require('vm').runInNewContext(source + "\ndeterministicAssetURL('2.3.4')", ctx);
    const name = brand + (win ? '-Setup-2.3.4.exe' : '-2.3.4.dmg');
    return asset?.name === name && asset.url === `https://github.com/${repo}/releases/download/v2.3.4/${name}`;
  })), 'C5c 网页兜底生成四渠道 Windows 和 macOS 的准确安装包地址');

  const mac = fs.readFileSync(path.join(ROOT, 'scripts', 'build-mac-dmg.sh'), 'utf8');
  ok(/\bupdate-error\.js\b/.test(mac), 'C5d update-error.js 已进 mac DMG 打包清单');
  const closure = require(path.join(__dirname, 'packaging-whitelist.js'));
  ok(closure.macWhitelistMissing(ROOT).length === 0, 'C6 传递闭包仍无缺失');
}

console.log('\n==== 结果：' + pass + ' 通过 / ' + failures.length + ' 失败 ====');
if (failures.length) process.exitCode = 1;
