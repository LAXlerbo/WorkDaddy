'use strict';

// CI：上传前整理本次构建产物，上传后按同一标签的实际资产统一写入校验行。
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const notes = require('./release-notes.js');
const root = path.resolve(__dirname, '..');
const brands = ['WorkDaddy', 'WorkDaddy-AI', 'WorkDaddy-Code-CN', 'WorkDaddy-Code'];

function packages(version) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('版本号必须为 x.y.z');
  return {
    windows: brands.map(b => `${b}-Setup-${version}.exe`),
    macos: brands.map(b => `${b}-${version}.dmg`),
    linux: brands.map(b => `${b}_${version}_amd64.deb`),
  };
}

function expectedFiles(version, platform) {
  const groups = packages(version);
  if (!Object.hasOwn(groups, platform)) throw Error('未知发布平台');
  if (platform !== 'windows') return groups[platform];
  return [...groups.windows, ...brands.map(b => `${b}-Portable-${version}.zip`),
    'wb2api-windows-amd64.zip', 'checksums.txt'];
}

// Windows 的多路径 artifact 含 windows/ 子目录，其他平台通常在根目录。
function stage(input, dest, version, platform) {
  const expected = expectedFiles(version, platform);
  const files = new Map();
  for (const entry of fs.readdirSync(input, { recursive: true })) {
    const file = path.join(input, entry);
    const stat = fs.lstatSync(file);
    if (stat.isDirectory()) continue;
    const name = path.basename(file);
    if (!stat.isFile() || !stat.size || !expected.includes(name) || files.has(name)) {
      throw Error(`非预期、重复或空产物: ${entry}`);
    }
    files.set(name, file);
  }
  for (const name of expected) if (!files.has(name)) throw Error(`缺少产物: ${name}`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.mkdirSync(dest);
  for (const [name, file] of files) fs.copyFileSync(file, path.join(dest, name));
}

function manifest(dir, version, platform) {
  return expectedFiles(version, platform).map(name => {
    const bytes = fs.readFileSync(path.join(dir, name));
    if (!bytes.length) throw Error(`空产物: ${name}`);
    return { name, size: bytes.length, digest: 'sha256:' + crypto.createHash('sha256').update(bytes).digest('hex') };
  });
}

function releaseBody(release, version, local, changelog) {
  const installers = Object.values(packages(version)).flat();
  if (release.tag_name !== `v${version}` || !Number.isSafeInteger(release.id) || !Array.isArray(release.assets)) {
    throw Error('Release 标签或资产列表异常');
  }
  const assets = new Map();
  for (const asset of release.assets) {
    if (!installers.includes(asset.name) && !local.some(f => f.name === asset.name)) continue;
    if (assets.has(asset.name) || asset.state !== 'uploaded' || !(asset.size > 0) ||
        !/^sha256:[a-f0-9]{64}$/i.test(asset.digest || '')) throw Error(`资产未就绪或摘要无效: ${asset.name}`);
    assets.set(asset.name, asset);
  }
  for (const file of local) {
    const asset = assets.get(file.name);
    if (!asset || asset.size !== file.size || asset.digest.toLowerCase() !== file.digest) {
      throw Error(`远端与本次产物不一致: ${file.name}`);
    }
  }
  const lines = installers.filter(name => assets.has(name)).map(name =>
    `SHA256 (${name}): ${assets.get(name).digest.slice(7).toLowerCase()}`);
  if (!lines.length) throw Error('没有可发布的安装包摘要');
  // 仅接管主程序安装包的校验行，保留人工说明及其他文件的校验信息。
  const managed = /^WorkDaddy(?:-AI|-Code(?:-CN)?)?(?:-Setup-\d+\.\d+\.\d+\.exe|-\d+\.\d+\.\d+\.dmg|_\d+\.\d+\.\d+_amd64\.deb)$/i;
  const human = String(release.body || '').split(/\r?\n/).filter(line => {
    const match = line.match(/^\s*SHA-?256\s*\(\s*([^()]+?)\s*\)\s*[:：]/i) ||
      line.match(/^\s*[0-9a-f]{64}\s+\*?(\S+)\s*$/i);
    return !match || !managed.test(match[1]);
  }).join('\n').trimEnd();
  const intro = human || notes.extractVersionSection(changelog, version);
  return [intro, lines.join('\n')].filter(Boolean).join('\n\n') + '\n';
}

async function sync(version, local, changelog, request, wait = delay) {
  const get = () => request('GET', `tags/v${version}`);
  let release, body;
  // 上传后资产元数据可能稍晚才可见，不使用旧摘要补缺。
  for (let i = 0; i < 4; i++) {
    release = await get();
    try { body = releaseBody(release, version, local, changelog); break; }
    catch (error) {
      if (i === 3) throw error;
      await wait(1000 * (i + 1));
    }
  }
  const normalize = text => String(text || '').replace(/\r\n/g, '\n').trimEnd();
  if (normalize(release.body) !== normalize(body)) await request('PATCH', String(release.id), { body });
  const saved = await get();
  if (saved.id !== release.id || normalize(saved.body) !== normalize(body) ||
      releaseBody(saved, version, local, changelog) !== body) throw Error('Release 正文或资产回读不一致');
  return body;
}

async function github(method, endpoint, payload) {
  const { GITHUB_REPOSITORY: repo, GH_TOKEN: token } = process.env;
  if (!token || !/^[\w.-]+\/[\w.-]+$/.test(repo || '')) throw Error('缺少发布环境');
  const response = await fetch(`https://api.github.com/repos/${repo}/releases/${endpoint}`, {
    method, redirect: 'error', signal: AbortSignal.timeout(30000),
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
    body: payload && JSON.stringify(payload),
  });
  if (!response.ok) throw Error(`Release ${method} HTTP ${response.status}`);
  return response.json();
}

async function main() {
  const [version, mode, platform] = process.argv.slice(2);
  packages(version);
  const dir = path.join(root, 'release', 'publish');
  if (mode && process.env.GITHUB_REF?.startsWith('refs/tags/') && process.env.GITHUB_REF !== `refs/tags/v${version}`) {
    throw Error('标签与构建版本不一致');
  }
  if (mode === '--stage') return stage(path.join(process.env.RUNNER_TEMP, 'release-input'), dir, version, platform);
  const changelog = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
  if (mode === '--sync') {
    const body = await sync(version, manifest(dir, version, platform), changelog, github);
    console.log(`已核验 v${version} 安装包摘要 ${(body.match(/^SHA256 \(/gm) || []).length} 条`);
    return;
  }
  if (mode) throw Error('未知发布参数');
  // 保留本地离线生成说明的调用方式。
  const shaPath = path.join(root, 'release', 'notes-sha.txt');
  const sha = fs.existsSync(shaPath) ? fs.readFileSync(shaPath, 'utf8') : '';
  const body = notes.buildReleaseNotes(changelog, version, sha);
  if (!body.trim()) throw Error('发布说明为空');
  fs.writeFileSync(path.join(root, 'release', 'notes.txt'), body, 'utf8');
  process.stdout.write(body);
}

module.exports = { packages, expectedFiles, stage, manifest, releaseBody, sync };
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
