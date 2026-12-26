#!/usr/bin/env node
/**
 * 更新器护栏自检（纯只读，不碰任何数据，可随时跑）
 *
 *   node tools/updater-guard.js
 *
 * 背景：本仓库是 babygoton/WorkDaddy 的 fork，改名与自建发行都只做了「浅改」。
 * 一旦同步上游时把本地补丁覆盖掉，更新器会**静默失效**（不报错、永远显示「已是最新」），
 * 现场极难发现。这个脚本用源码级断言把这类回归卡在提交前。
 *
 * 注意：放在仓库根目录的 tools/ 下，**不要**挪进 scripts/ —— build-win-zip.sh 会整目录
 * 打包 scripts/，测试文件会被塞进用户的安装包。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const results = [];
function check(id, desc, fn) {
  try {
    const detail = fn();
    results.push({ id, desc, ok: true, detail: detail || '' });
  } catch (e) {
    results.push({ id, desc, ok: false, detail: e.message });
  }
}
function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}
function must(cond, msg) {
  if (!cond) throw new Error(msg);
}
function pick(source, re, label) {
  const m = source.match(re);
  must(m, `未匹配到 ${label}：${re}`);
  return m;
}
const is3Seg = (v) => /^\d+\.\d+\.\d+$/.test(v);
function cmp3(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0) ? 1 : -1;
  }
  return 0;
}

const daemon = read('scripts/daemon.js');
const inject = read('scripts/inject.js');
const profiles = read('scripts/profiles.js');
const installer = read('scripts/build-win-installer.ps1');
const workflow = read('.github/workflows/build-win.yml');

// 用实际选择器验证构建产物，而非匹配实现文本。
const selectSource = daemon.slice(daemon.indexOf('const UPDATE_BRANDS ='), daemon.indexOf('// 仅用于界面展示的品牌名')) +
  daemon.slice(daemon.indexOf('function deterministicAssetURL('), daemon.indexOf('function validUpdateIdentity('));
const ids = ['workbuddy-cn','workbuddy-ai','codebuddy-cn','codebuddy-intl'];
function selector(id, win) {
  return require('node:vm').runInNewContext(selectSource + ';({ selectUpdateAsset, WORKDADDY_INSTALL_NAME })', {
    PROFILE:{id}, IS_WIN:win, IS_MAC:!win, UPDATE_REPO:'fixture/WorkDaddy',
  });
}
for (const win of [true,false]) check(win ? 'A1':'A2', (win ? 'Windows':'macOS') + ' 四渠道安装包隔离', () => {
  const tag_name = 'v9.9.9';
  const assets = ids.map(id => {
    const name = psMapValue('packageName',id) + (win ? '-Setup-9.9.9.exe':'-9.9.9.dmg');
    return {name,browser_download_url:`https://github.com/fixture/WorkDaddy/releases/download/${tag_name}/${name}`};
  });
  ids.forEach((id,i) => {
    const select = selector(id,win).selectUpdateAsset;
    must(select({tag_name,assets:[...assets].reverse()}) === assets[i], id + ' 匹配失败');
    must(!select({tag_name,assets:assets.filter(a => a!==assets[i])}), id + ' 缺包时误选');
    must(!select({tag_name:'v9.9.8',assets}), id + ' 错版本');
  });
  return '四渠道乱序、缺包与版本检查通过';
});

function psMapValue(varName, key) {
  const block = installer.match(new RegExp('\\$' + varName + '\\s*=\\s*@\\{([\\s\\S]*?)\\}\\[\\$Profile\\]'));
  must(block, `未解析到 $${varName} 映射表（安装器脚本结构变了，本测试需同步）`);
  const hit = block[1].match(new RegExp("'" + key + "'\\s*=\\s*'([^']+)'"));
  must(hit, `$${varName} 缺少 '${key}' 映射`);
  return hit[1];
}
check('B1', 'build-win-installer.ps1 的 $packageName 仍为 WorkDaddy / WorkDaddy-AI（有意保留）', () => {
  const cn = psMapValue('packageName', 'workbuddy-cn');
  const ai = psMapValue('packageName', 'workbuddy-ai');
  must(cn === 'WorkDaddy' && ai === 'WorkDaddy-AI', `$packageName 变成 ${cn} / ${ai}，会让更新器正则匹配不到产物`);
  return `$packageName = ${cn} (CN) / ${ai} (AI)`;
});
check('B3', 'build-win-installer.ps1 的 $productName 仍是「WorkBuddy 助手」显示名', () => {
  const cn = psMapValue('productName', 'workbuddy-cn');
  const ai = psMapValue('productName', 'workbuddy-ai');
  must(/WorkBuddy 助手/.test(cn) && /WorkBuddy 助手 AI/.test(ai), `$productName 变回 ${cn} / ${ai}`);
  return `$productName = ${cn} / ${ai}`;
});
check('B2', '由 packageName + DAEMON_VERSION 推导出的产物名能被更新器正则匹配', () => {
  const ver = pick(daemon, /const DAEMON_VERSION = '([^']+)'/, 'DAEMON_VERSION')[1];
  must(is3Seg(ver), `DAEMON_VERSION=${ver} 不是 3 段版本号（更新器正则只认 x.y.z）`);
  const cases = [
    [`WorkDaddy-Setup-${ver}.exe`, /^WorkDaddy-Setup-\d+\.\d+\.\d+\.exe$/i],
    [`WorkDaddy-AI-Setup-${ver}.exe`, /^WorkDaddy-AI-Setup-\d+\.\d+\.\d+\.exe$/i],
    [`WorkDaddy-${ver}-win64.zip`, /^WorkDaddy-\d+\.\d+\.\d+-win64\.zip$/i],
    [`WorkDaddy-AI-${ver}-win64.zip`, /^WorkDaddy-AI-\d+\.\d+\.\d+-win64\.zip$/i],
  ];
  for (const [name, re] of cases) must(re.test(name), `${name} 无法被更新器正则识别`);
  return `4 条产物名（版本 ${ver}）全部匹配`;
});

// ---------- C. 更新源 / 上游源 ----------
check('C1', 'UPDATE_REPO 指向自己的仓库且形如 owner/repo', () => {
  const m = pick(daemon, /const UPDATE_REPO = process\.env\.WBSWITCH_UPDATE_REPO \|\| '([^']+)'/, 'UPDATE_REPO');
  must(/^[\w.-]+\/[\w.-]+$/.test(m[1]), `UPDATE_REPO=${m[1]} 不是 owner/repo`);
  must(m[1] !== 'babygoton/WorkDaddy', 'UPDATE_REPO 被改回上游，等于放弃自建发行');
  return m[1];
});
check('C2', 'UPSTREAM_REPO 指向原作者仓库', () => {
  const m = pick(daemon, /const UPSTREAM_REPO = process\.env\.WBSWITCH_UPSTREAM_REPO \|\| '([^']+)'/, 'UPSTREAM_REPO');
  must(/^[\w.-]+\/[\w.-]+$/.test(m[1]), `UPSTREAM_REPO=${m[1]} 不是 owner/repo`);
  return m[1];
});

// ---------- D. 双版本语义 ----------
check('D1', 'DAEMON_VERSION / UPSTREAM_VERSION 均为 3 段且 上游 <= 修改版', () => {
  const self = pick(daemon, /const DAEMON_VERSION = '([^']+)'/, 'DAEMON_VERSION')[1];
  const up = pick(daemon, /const UPSTREAM_VERSION = '([^']+)'/, 'UPSTREAM_VERSION')[1];
  must(is3Seg(self), `DAEMON_VERSION=${self} 不是 3 段`);
  must(is3Seg(up), `UPSTREAM_VERSION=${up} 不是 3 段`);
  must(cmp3(self, up) >= 0, `修改版 ${self} 低于上游基线 ${up}，更新比较会错乱`);
  return `修改版 ${self} / 上游基线 ${up}`;
});
check('D2', '/api/about 返回双版本字段', () => {
  for (const key of ['selfVersion', 'upstreamVersion', 'upstreamRepo']) {
    must(new RegExp(key + ':').test(daemon), `/api/about 缺少 ${key}`);
  }
  return 'selfVersion / upstreamVersion / upstreamRepo 齐全';
});
check('D3', '/api/update-check 返回双源结果与可安装判定', () => {
  for (const key of ['anyUpdate', 'checkedVia', 'installable', 'selfReleaseMissing']) {
    must(new RegExp(key + ':').test(daemon), `versionCheckPayload 缺少 ${key}`);
  }
  must(/checkUpdateBoth\(/.test(daemon), '缺少 checkUpdateBoth（双源检查入口）');
  return 'anyUpdate / checkedVia / installable / selfReleaseMissing 齐全';
});
check('D4', '「关于」页有检查更新按钮与当前版本元素，不再展示上游基线', () => {
  for (const id of ['wbs-check-update', 'wbs-self-ver', 'wbs-ver-status', 'wbs-upstream-tip']) {
    must(inject.includes(`id="${id}"`), `inject.js 缺少 #${id}`);
  }
  must(!inject.includes('id="wbs-upstream-ver"'), 'inject.js 仍包含上游基线版本元素');
  must(inject.includes('<span>当前版本</span>'), 'inject.js 版本标签未改为「当前版本」');
  must(!inject.includes('修改版版本') && !inject.includes('<span>上游基线</span>'), 'inject.js 仍显示旧版本标签');
  return '4 个 DOM 锚点齐全，当前版本标签就位，无上游基线展示';
});

// ---------- E. SHA-256 解析：多资产必须按文件名取 ----------
check('E1', 'parseSha256 支持 `SHA256 (文件名): <hex>` 多资产写法', () => {
  must(/function parseSha256\(body, assetName\)/.test(daemon), 'parseSha256 签名未带 assetName');
  const callers = daemon.match(/parseSha256\([^)]*\)/g) || [];
  const withoutName = callers.filter((c) => !/,/.test(c) && !/assetName/.test(c));
  must(withoutName.length === 0, `仍有未按文件名匹配的调用：${withoutName.join(' / ')}`);
  const { releaseBody } = require('../scripts/build-release-notes.js');
  const name = 'WorkDaddy-Code-CN-1.2.3.dmg';
  const hash = 'a'.repeat(64);
  const asset = { name, size: 1, state: 'uploaded', digest: 'sha256:' + hash };
  const body = releaseBody({ id: 1, tag_name: 'v1.2.3', assets: [asset] }, '1.2.3', [asset], '');
  must(body.trim() === `SHA256 (${name}): ${hash}`, '发布摘要与客户端格式不一致');
  return `${callers.length} 处调用全部按文件名匹配，CI 说明格式一致`;
});
check('E2', '下载前置校验不可豁免：拿不到 SHA-256 必须停在 preflight', () => {
  must(/if \(!expectSha\) \{[\s\S]{0,500}?return Promise\.reject\(error\);/.test(daemon),
    'downloadUpdate 缺少 `!expectSha` 的 preflight 拒绝（拿不到摘要还继续下载 = 装未校验的包）');
  must(!/expectSha[^\n]*!==\s*'gitee'/.test(daemon), '又出现「按更新源豁免完整性校验」的分支');
  must(!/download-skip-sha256/.test(daemon), '又出现「跳过完整性校验」的日志/分支');
  return 'preflight 拒绝在位，无按源豁免';
});
check('E3', 'UPDATE_SOURCES 只含 github（E2 豁免分支之所以不可达的前提）', () => {
  const m = pick(daemon, /const UPDATE_SOURCES = \[([\s\S]*?)\n\];/, 'UPDATE_SOURCES 定义');
  const ids = m[1].match(/id:\s*'([^']+)'/g) || [];
  must(ids.length === 1 && /'github'/.test(ids[0]),
    `UPDATE_SOURCES 有 ${ids.length} 个源（${ids.join(' / ') || '无'}）—— 每新增一个源都必须重新评估「拿不到 SHA-256 怎么办」`);
  return ids[0];
});

// ---------- F. CI 与自建发行 ----------
check('F1', 'CI 在打包前把 .cmd 规范化为 CRLF，并用字节校验（不依赖 grep）', () => {
  must(/换行规范化|纯 CRLF/.test(workflow), 'CI 缺少换行规范化/CRLF 步骤（曾导致构建在第 4 步失败）');
  must(/ls-files[^\n]*\*\.cmd/.test(workflow), "CI 未覆盖全部受跟踪 .cmd（只扫 scripts/*.cmd 会漏掉 scripts/win/probe/…）");
  must(/b'\\r\\n'/.test(workflow), '规范化步骤未按字节把换行重写为 CRLF');
  must(/shell:\s*python/.test(workflow), '换行步骤未用 python：Git Bash 的 grep 在 Windows 上可能把 CRLF 读成 LF，产生误报');
  must(!/grep -q/.test(workflow), '换行校验又用回了 grep（Windows 上不可靠，会把 CRLF 判成 LF）');
  return '规范化 + 逐文件字节校验到位，且不依赖 grep';
});
check('F2', 'CI 发布到 GitHub Release（更新器只认 Release）', () => {
  const shared = read('.github/workflows/publish-packages.yml');
  for (const platform of ['mac', 'linux', 'win']) {
    const build = read(`.github/workflows/build-${platform}.yml`);
    must(build.includes('uses: ./.github/workflows/publish-packages.yml'), `${platform} 未接入统一发布`);
  }
  must(shared.includes('softprops/action-gh-release@') && shared.includes('--sync') && shared.includes('queue: max'), '发布流程缺少上传、同步或队列');
  return '三平台共用发布队列和摘要写入';
});

// ---------- G. 显示名（浅改名只允许改这三处） ----------
check('G1', '三处显示名均未被改回 WorkDaddy', () => {
  const m = pick(profiles, /appName: '([^']+)'/, "profiles.js appName");
  must(/WorkBuddy 助手/.test(m[1]), `profiles.js appName 变回 ${m[1]}`);
  // ⚠️ 2026-10-19 阶段③-b：WBS_BRAND 外面多了一层 CodeBuddy 判断（cdp 传输下取 CAPS.appName），
  // 显示名本身没动。只锁那个三元表达式，不锁整行字面形式 —— 否则正确的改动会被判成回归。
  must(/var WBS_BRAND = .*WBS_PROFILE_IS_AI \? 'WorkBuddy 助手 AI' : 'WorkBuddy 助手'\)?;/.test(inject), 'inject.js WBS_BRAND 被改回');
  must(/WORKDADDY_DISPLAY_NAME = PROFILE\.id === 'workbuddy-ai' \? 'WorkBuddy 助手 AI' : 'WorkBuddy 助手'/.test(daemon), 'daemon.js WORKDADDY_DISPLAY_NAME 被改回');
  return `appName=${m[1]}，inject/daemon 显示名一致`;
});
check('G2', '安装路径与数据目录名仍为 WorkDaddy（不可改名）', () => {
  for (const id of ids) must(selector(id,false).WORKDADDY_INSTALL_NAME === psMapValue('packageName', id).replace(/-/g,' '), id + ' 安装名不一致');
  must(/DATA_DIR/.test(daemon) && !/DATA_DIR[^\n]*WorkBuddy 助手/.test(daemon), 'DATA_DIR 疑似被改名');
  return 'WORKDADDY_INSTALL_NAME / DATA_DIR 保持 WorkDaddy';
});

// ---------- 输出 ----------
let failed = 0;
console.log('WorkDaddy 更新器护栏自检  (' + new Date().toISOString().slice(0, 19) + ')');
console.log('仓库: ' + ROOT);
console.log('');
for (const r of results) {
  if (!r.ok) failed++;
  console.log(`${r.ok ? '  PASS' : '  FAIL'}  [${r.id}] ${r.desc}`);
  if (r.detail) console.log(`        ${r.detail}`);
}
console.log('');
console.log(`${results.length - failed}/${results.length} 通过` + (failed ? `，${failed} 项失败 —— 更新会静默失效，必须修` : ''));
process.exit(failed ? 1 : 0);
