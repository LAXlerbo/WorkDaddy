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
  const workflow = name => fs.readFileSync(path.join(ROOT, '.github', 'workflows', name + '.yml'), 'utf8');
  const builds = ['build-win', 'build-mac', 'build-linux'].map(workflow);
  const shared = workflow('publish-packages');
  ok(builds.every(b => b.includes('uses: ./.github/workflows/publish-packages.yml') && !/body_path:|action-gh-release|Invoke-RestMethod/.test(b)),
    'D1 三平台共用唯一发布入口');
  ok(shared.includes('group: workdaddy-release-v${{ inputs.version }}') && shared.includes('queue: max'),
    'D2 同版本排队且不替换待发布任务');
  const upload = shared.indexOf('softprops/action-gh-release');
  ok(shared.includes('--stage') && shared.indexOf('--stage') < upload && upload < shared.indexOf('--sync') && !shared.includes('body_path:'),
    'D3 先检查清单再上传，最后同步正文');

  const inject = fs.readFileSync(path.join(ROOT, 'scripts', 'inject.js'), 'utf8').replace(/\r\n/g, '\n');
  ok(inject.includes("!/^SHA-?256\\b/i.test(l)"), 'D4 前端过滤正则用 \\b，覆盖括号写法');
  ok(inject.includes(".replace(/\\*\\*/g, '').replace(/`/g, '')"), 'D5 展示时去掉 Markdown 粗体与反引号');

  const mac = fs.readFileSync(path.join(ROOT, 'scripts', 'build-mac-dmg.sh'), 'utf8');
  ok(/\brelease-notes\.js\b/.test(mac), 'D6 release-notes.js 已进 mac 打包清单');
}

async function verifyPublish() {
  const { stage, manifest, releaseBody, sync } = require('../scripts/build-release-notes.js');
  const assert = require('node:assert/strict');
  const version = '2.0.3';
  const brands = ['WorkDaddy', 'WorkDaddy-AI', 'WorkDaddy-Code-CN', 'WorkDaddy-Code'];
  const changelog = '## v2.0.3\r\n中文更新说明\r\n## v2.0.2\r\n旧版';
  const installers = {
    windows: brands.map(b => `${b}-Setup-2.0.3.exe`),
    macos: brands.map(b => `${b}-2.0.3.dmg`),
    linux: brands.map(b => `${b}_2.0.3_amd64.deb`),
  };
  const extra = [...brands.map(b => `${b}-Portable-2.0.3.zip`), 'wb2api-windows-amd64.zip', 'checksums.txt'];
  const tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'wd-release-'));
  const files = {};
  const src = fs.readFileSync(path.join(ROOT, 'scripts/daemon.js'), 'utf8');
  const parse = require('node:vm').runInNewContext(src.slice(src.indexOf('function parseSha256('), src.indexOf('function normalizeAssetSha256(')) + '\nparseSha256');
  try {
    for (const [platform, names] of Object.entries(installers)) {
      const input = path.join(tmp, platform), out = input + '-out';
      const nested = platform === 'windows' ? path.join(input, 'windows') : input;
      fs.mkdirSync(nested, { recursive: true });
      for (const name of names) fs.writeFileSync(path.join(nested, name), name);
      if (platform === 'windows') for (const name of extra) {
        fs.writeFileSync(path.join(name.startsWith('WorkDaddy') ? nested : input, name), name);
      }
      stage(input, out, version, platform);
      files[platform] = manifest(out, version, platform).map(file => ({ ...file, state: 'uploaded' }));
      ok(files[platform].length === (platform === 'windows' ? 10 : 4) && files[platform].every(f => f.digest ===
        'sha256:' + require('node:crypto').createHash('sha256').update(f.name).digest('hex')), `E1 ${platform} 产物整理及逐文件计算`);
    }
    const incomplete = path.join(tmp, 'incomplete');
    fs.mkdirSync(incomplete);
    assert.throws(() => stage(incomplete, incomplete + '-out', version, 'macos'), /缺少产物/);
    fs.writeFileSync(path.join(incomplete, 'WorkDaddy-2.0.2.dmg'), 'old');
    assert.throws(() => stage(incomplete, incomplete + '-out', version, 'macos'), /非预期/);
    ok(true, 'E2 缺包及错误版本均在上传前拒绝');
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }

  const platforms = Object.keys(files);
  const fresh = () => ({ id: 12, tag_name: 'v2.0.3', body: '', assets: [] });
  const orders = platforms.flatMap(a => platforms.filter(b => b !== a).map(b => [a, b, platforms.find(c => c !== a && c !== b)]));
  const merged = new Set();
  for (const order of orders) {
    const rel = fresh();
    for (const [i, platform] of order.entries()) {
      rel.assets.push(...files[platform]);
      rel.body = releaseBody(rel, version, files[platform], changelog);
      assert.equal(rel.body.match(/^SHA256 /gm).length, (i + 1) * 4);
      assert(rel.body.startsWith('中文更新说明\n\n'));
    }
    merged.add(rel.body);
  }
  ok(orders.length === 6 && merged.size === 1, 'E3 六种发布顺序均得到完全相同的 12 条摘要');
  const [body] = merged;
  ok(!extra.some(name => body.includes(name)), 'E4 网关及便携包不混入主程序摘要');
  const html = '<p>' + body.replace(/\n/g, '<br>\n') + '</p>';
  ok(Object.values(files).every(group => group.slice(0,4).every(f => parse(html, f.name) === f.digest.slice(7))),
    'E5 更新器可从带 HTML 标签的正文逐文件读取 12 条摘要');
  const mac = files.macos.map(f => ({ ...f }));
  mac[0].digest = 'sha256:' + 'f'.repeat(64);
  const rel = { ...fresh(), assets: [...files.linux, ...mac, ...files.windows], body: '手写说明\r\n' + body + body.split('\n')[2] + '\n' };
  let patches = 0;
  const request = async (method, endpoint, payload) => {
    if (method === 'GET') { assert.equal(endpoint, 'tags/v2.0.3'); return structuredClone(rel); }
    assert.equal(method, 'PATCH'); assert.equal(endpoint, '12'); assert.deepEqual(Object.keys(payload), ['body']);
    patches++; rel.body = payload.body.replace(/\n/g, '\r\n');
  };
  const changed = await sync(version, mac, changelog, request);
  ok(changed.startsWith('手写说明\n中文更新说明') && changed.match(/^SHA256 /gm).length === 12 &&
    parse(changed, mac[0].name) === 'f'.repeat(64) && !changed.includes(files.macos[0].digest.slice(7)) &&
    [...files.windows.slice(0,4), ...files.linux].every(f => parse(changed, f.name) === f.digest.slice(7)),
    'E6 单端重发替换旧值、去重，保留其他平台与手写说明');
  await sync(version, mac, changelog, request);
  ok(patches === 1, 'E7 内容不变不重复写入');
  for (const patch of [{digest:null},{digest:'sha256:123'}, {state:'starter'}, {size:0}]) {
    assert.throws(() => releaseBody({...rel, assets:[{...mac[0], ...patch}]}, version, mac, changelog), /未就绪/);
  }
  assert.throws(() => releaseBody({...rel, tag_name:'v2.0.2'}, version, mac, changelog), /标签/);
  assert.throws(() => releaseBody({...rel, assets:[...rel.assets, mac[0]]}, version, mac, changelog), /未就绪/);
  ok(true, 'E8 拒绝错误标签、重复资产、异常状态或无效摘要');
  await assert.rejects(sync(version, files.macos, changelog, request, async()=>{}), /远端与本次产物不一致/);
  ok(patches === 1, 'E9 远端与本地摘要冲突不写入');
  const stale = {...rel, body:'未更新'};
  await assert.rejects(sync(version, mac, changelog, async()=>stale), /回读不一致/);
  ok(true, 'E10 远端未保存正文时明确失败');
}

verifyPublish().then(() => {
  console.log('\n==== 结果：' + pass + ' 通过 / ' + failures.length + ' 失败 ====');
  if (failures.length) process.exitCode = 1;
}).catch(error => { console.error(error); process.exitCode = 1; });
