'use strict';
// 历史已复制会话产物的硬链接回填：只把「两边都冻结、同卷、内容逐字节一致」的
// workspace/sessions/<sid>/ 产物文件替换为硬链接，回收历史重复占用。
// 不修改数据库、不处理正文 jsonl、不删除目标独有文件、不动活目录与近期写入文件。
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DEFAULT_FREEZE_MS = 5 * 60 * 1000;
const DEFAULT_EXCLUDE = /(^|[\\/])(modify_backup|\.modify_backup_meta)([\\/]|$)/;

async function sha256File(fsMod, file) {
  const hash = crypto.createHash('sha256');
  const handle = await fsMod.promises.open(file, 'r');
  try {
    const buf = Buffer.allocUnsafe(65536);
    let offset = 0;
    while (true) {
      const { bytesRead } = await handle.read(buf, 0, buf.length, offset);
      if (!bytesRead) break;
      hash.update(buf.subarray(0, bytesRead));
      offset += bytesRead;
    }
    return hash.digest('hex');
  } finally {
    await handle.close();
  }
}

async function listFiles(fsMod, dir, exclude, prefix = '') {
  const out = [];
  let entries;
  try { entries = await fsMod.promises.readdir(dir, { withFileTypes: true }); }
  catch (_) { return out; }
  for (const entry of entries) {
    const rel = prefix ? prefix + path.sep + entry.name : entry.name;
    if (exclude && exclude.test(rel)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      out.push(...await listFiles(fsMod, full, exclude, rel));
    } else if (entry.isFile()) {
      out.push({ rel, full });
    }
  }
  return out;
}

async function safeReplaceWithLink(fsMod, src, dst) {
  const tmp = dst + '.wbs-link-tmp-' + process.pid + '-' + crypto.randomBytes(4).toString('hex');
  await fsMod.promises.link(src, tmp);
  try {
    await fsMod.promises.unlink(dst);
    await fsMod.promises.rename(tmp, dst);
    return true;
  } catch (e) {
    try { await fsMod.promises.unlink(tmp); } catch (_) {}
    try {
      await fsMod.promises.link(src, dst);
      return true;
    } catch (_) {
      try { await fsMod.promises.copyFile(src, dst); return true; } catch (_) { return false; }
    }
  }
}

/**
 * @param {object} options
 * @param {string} options.wbHome             会话数据根（PROFILE.dataRoot）
 * @param {string[][]} options.groups          同源会话 ID 分组（同一 lineage 的各账号副本）
 * @param {boolean} [options.dryRun=true]      仅预览不改写
 * @param {number} [options.freezeMs]          冻结阈值，默认 5 分钟
 * @param {RegExp} [options.exclude]           排除的相对路径
 * @param {number} [options.maxFiles]          单次最多检查的未链接候选数，防止长阻塞
 * @param {number} [options.maxEntries]        单次最多遍历的文件对数（含已硬链接）
 * @param {boolean} [options.includeList]      返回待处理文件明细（用于预览确认）
 * @param {number} [options.listLimit]         明细返回条数上限，默认 2000
 * @param {number} [options.now]               虚拟时钟（测试用）
 * @param {object} [options.fsMod]             文件系统注入（测试用）
 */
async function dedupeWorkspaceLinks(options = {}) {
  const fsMod = options.fsMod || fs;
  const wbHome = String(options.wbHome || '').trim();
  const groups = Array.isArray(options.groups) ? options.groups : [];
  const dryRun = options.dryRun !== false;
  const freezeMs = Number.isFinite(options.freezeMs) ? options.freezeMs : DEFAULT_FREEZE_MS;
  const exclude = options.exclude === undefined ? DEFAULT_EXCLUDE : options.exclude;
  const maxFiles = Number.isFinite(options.maxFiles) && options.maxFiles > 0 ? options.maxFiles : 2000;
  // 已硬链接的重复对不再消耗 maxFiles 额度，但要限制 lstat 遍历总量，避免长阻塞。
  const maxEntries = Number.isFinite(options.maxEntries) && options.maxEntries > 0 ? options.maxEntries : 50000;
  const now = Number.isFinite(options.now) ? options.now : Date.now();
  const includeList = options.includeList === true;
  const listLimit = Number.isFinite(options.listLimit) && options.listLimit > 0 ? options.listLimit : 2000;
  const stats = {
    groups: 0, scanned: 0, checked: 0, matched: 0, linked: 0, linkedBytes: 0,
    skipped: 0, failed: 0, alreadyLinked: 0, skipReasons: {}, truncated: false, dryRun
  };
  if (includeList) { stats.list = []; stats.listTruncated = false; }
  const skip = reason => {
    stats.skipped++;
    stats.skipReasons[reason] = (stats.skipReasons[reason] || 0) + 1;
  };

  if (!wbHome || !groups.length) return stats;
  for (const group of groups) {
    if (stats.scanned >= maxFiles || stats.checked >= maxEntries) break;
    const sids = Array.from(new Set((Array.isArray(group) ? group : []).map(s => String(s || '').trim())
      .filter(s => /^[A-Za-z0-9_-]{6,64}$/.test(s))));
    if (sids.length < 2) continue;
    stats.groups++;
    const dirs = sids.map(sid => ({ sid, dir: path.join(wbHome, 'workspace', 'sessions', sid) }));
    const indexed = [];
    for (const item of dirs) {
      const files = await listFiles(fsMod, item.dir, exclude);
      indexed.push({ ...item, byRel: new Map(files.map(f => [f.rel, f.full])) });
    }
    indexed.sort((a, b) => b.byRel.size - a.byRel.size);
    const source = indexed[0];
    for (const target of indexed.slice(1)) {
      for (const [rel, srcPath] of source.byRel) {
        if (stats.checked >= maxEntries) break;
        const dstPath = target.byRel.get(rel);
        if (!dstPath) continue;
        stats.checked++;
        let srcStat, dstStat;
        try {
          srcStat = await fsMod.promises.lstat(srcPath);
          dstStat = await fsMod.promises.lstat(dstPath);
        } catch (_) { stats.failed++; continue; }
        // 已归并到同一 inode 的文件属于「已回收」，快速跳过且不占本轮候选额度。
        if (Number(srcStat.dev) === Number(dstStat.dev) && Number(srcStat.ino) === Number(dstStat.ino)) {
          stats.alreadyLinked++;
          continue;
        }
        if (stats.scanned >= maxFiles) break;
        stats.scanned++;
        if (!srcStat.isFile() || !dstStat.isFile() || (exclude && exclude.test(rel))) {
          skip('excluded'); continue;
        }
        if (Number(srcStat.dev) !== Number(dstStat.dev)) { skip('cross-device'); continue; }
        if (dstStat.nlink > 1) { skip('target-linked'); continue; }
        if (Number(srcStat.size) !== Number(dstStat.size)) { skip('size-mismatch'); continue; }
        const frozen = freezeMs <= 0 || (
          (now - Number(srcStat.mtimeMs || 0)) >= freezeMs &&
          (now - Number(dstStat.mtimeMs || 0)) >= freezeMs
        );
        if (!frozen) { skip('not-frozen'); continue; }
        let same;
        try { same = await sha256File(fsMod, srcPath) === await sha256File(fsMod, dstPath); }
        catch (_) { stats.failed++; continue; }
        if (!same) { skip('content-diff'); continue; }
        stats.matched++;
        stats.linkedBytes += Number(srcStat.size || 0);
        if (includeList) {
          if (stats.list.length < listLimit) {
            stats.list.push({ rel, srcPath, dstPath, size: Number(srcStat.size || 0) });
          } else {
            stats.listTruncated = true;
          }
        }
        if (dryRun) continue;
        if (await safeReplaceWithLink(fsMod, srcPath, dstPath)) stats.linked++;
        else stats.failed++;
      }
    }
  }
  stats.truncated = stats.scanned >= maxFiles || stats.checked >= maxEntries;
  return stats;
}

module.exports = { dedupeWorkspaceLinks, DEFAULT_FREEZE_MS, DEFAULT_EXCLUDE, sha256File, listFiles };
