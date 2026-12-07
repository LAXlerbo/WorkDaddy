'use strict';

/*
 * CI 用：把 CHANGELOG 当前版本节 + SHA-256 行合成 Release 正文。
 * 判据在 release-notes.js（纯模块），本脚本只负责读写文件。
 * 用法：node scripts/build-release-notes.js <version>
 */
const fs = require('fs');
const path = require('path');
const notes = require('./release-notes.js');

const version = String(process.argv[2] || '').trim();
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  process.stderr.write('release notes: version must be x.y.z, got ' + version + '\n');
  process.exit(2);
}

const root = path.resolve(__dirname, '..');
const changelog = fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8');
const shaPath = path.join(root, 'release', 'notes-sha.txt');
const sha = fs.existsSync(shaPath) ? fs.readFileSync(shaPath, 'utf8') : '';
const body = notes.buildReleaseNotes(changelog, version, sha);
if (!body.trim()) {
  process.stderr.write('release notes: empty body (CHANGELOG 没找到版本 ' + version + ' 且无 SHA 行)\n');
  process.exit(3);
}
fs.writeFileSync(path.join(root, 'release', 'notes.txt'), body, 'utf8');
process.stdout.write(body);
