'use strict';

const fs = require('fs');
const path = require('path');

const FILES = ['MEMORY.md', 'SOUL.md', 'IDENTITY.md', 'USER.md'];

function kind(file) {
  try {
    const stat = fs.lstatSync(file);
    if (stat.isDirectory()) return 'directory';
    if (stat.isFile() && stat.nlink === 1) return 'file';
  } catch (error) {
    if (error.code === 'ENOENT') return 'missing';
  }
  return 'blocked';
}

// 只使用后端已经确认的身份，不根据目录数量、时间或 storage 偏好猜测账号。
function resolveMemoryPaths(root, account) {
  const skip = (note) => ({ scope: { layout: 'skipped', source: 'none', partial: true, note }, files: [] });
  const source = account?.identitySource || 'none';
  const uid = String(account?.uid ?? '');
  if (account !== undefined && (!['local', 'page'].includes(source) || account?.pendingSwitch ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(uid))) {
    return skip('当前账号未确认，已跳过账号记忆。');
  }
  if (kind(root) !== 'directory') return skip('记忆数据目录不可用，已跳过账号记忆。');
  let names;
  try { names = fs.readdirSync(root); } catch (_) { return skip('无法检查账号目录，已跳过账号记忆。'); }
  const personal = `user-${uid}-personal`;
  const hasPersonal = names.some(name => /^user-.+-personal$/i.test(name));
  let dir = root;
  if (hasPersonal) {
    if (!uid) return skip('当前账号未确认，已跳过账号记忆。');
    dir = path.join(root, personal);
    if (!names.includes(personal) || kind(dir) !== 'directory') {
      return skip('当前账号个人目录不可用，未使用旧版或其他账号的文件。');
    }
  } else if (!FILES.some(name => names.includes(name))) {
    dir = null;
  } else {
    // 过渡布局可能仍保留平铺文件，但不能将它们认作当前账号的身份。
    const storage = path.join(root, 'storage');
    const type = kind(storage);
    if (type !== 'missing') {
      if (type !== 'directory') return skip('无法确认旧版目录，已跳过账号记忆。');
      try {
        if (fs.readdirSync(storage).some(name => /^user-.+-personal$/i.test(name))) {
          return skip('仅发现账号偏好目录，未使用旧版身份文件。');
        }
      } catch (_) { return skip('无法确认旧版目录，已跳过账号记忆。'); }
    }
  }

  const files = [];
  let blocked = false;
  if (dir) {
    for (const name of FILES) {
      const file = path.join(dir, name);
      const type = kind(file);
      if (!['file', 'missing'].includes(type)) { blocked = true; continue; }
      files.push({ name, path: file, label: name === 'MEMORY.md' ? '用户级长期记忆' : '身份 ' + name.slice(0, -3) });
    }
  }
  const cloudDir = path.join(root, 'memory');
  const cloudName = uid ? `${uid}_memory.md` : null;
  let cloud = null;
  if (cloudName) {
    const folder = kind(cloudDir);
    if (folder === 'directory') {
      const type = kind(path.join(cloudDir, cloudName));
      if (type === 'file' || type === 'missing') cloud = { dir: cloudDir, name: cloudName };
      else blocked = true;
    } else if (folder !== 'missing') blocked = true;
  }
  const layout = hasPersonal ? 'personal' : dir ? 'legacy' : 'missing';
  let note = hasPersonal ? '使用当前账号个人目录。' : dir ? '使用旧版平铺记忆目录。' : '未发现本地账号记忆文件。';
  const empty = !!dir && !files.some(item => kind(item.path) === 'file');
  if (empty) note += '未发现可检查的个人记忆文件。';
  if (!uid) note += '未确认账号，已跳过云端档案。';
  if (blocked) note += '已跳过链接、异常或不可访问的路径。';
  return { dir, files, cloud, scope: { layout, source, partial: blocked || !uid || !dir || empty, note } };
}

module.exports = { resolveMemoryPaths };
