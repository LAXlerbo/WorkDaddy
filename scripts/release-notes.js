'use strict';

/*
 * Release 正文合成（纯模块：无 fs / 无网络 / 无副作用）。
 *
 * 病灶：发版说明原本只有两行 `SHA256 (文件名): <hex>`，面板「发现新版本」卡片把它
 * 原样显示出来，用户看不出这版到底改了什么。SHA256 行不能删 —— 更新器在 API 限流时
 * 靠它做兜底校验（parseSha256 按文件名匹配）；正确做法是把 CHANGELOG 的可读变更说明
 * 放在前面、SHA256 留在末尾，面板再过滤掉机器用的行。
 */

function escapeRegExp(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 取 `## v<version>` 这一节到下一个 `## ` 之间的正文（不含标题行）。 */
function extractVersionSection(markdown, version) {
  const text = String(markdown || '').replace(/\r\n/g, '\n');
  const v = String(version || '').trim().replace(/^v/, '');
  if (!v) return '';
  // 逐行切分而不是正则 lookahead：`m` 模式下 `$` 会在每个行尾命中，导致正文被截成空串。
  const lines = text.split('\n');
  const header = new RegExp('^##\\s+v?' + escapeRegExp(v) + '\\b');
  const start = lines.findIndex((line) => header.test(line));
  if (start < 0) return '';
  const end = lines.findIndex((line, i) => i > start && /^##\s/.test(line));
  return lines.slice(start + 1, end < 0 ? lines.length : end).join('\n').trim();
}

/** 合成 Release body：可读变更说明在前，SHA256 行在后（给更新器兜底用）。 */
function buildReleaseNotes(markdown, version, shaLines) {
  const section = extractVersionSection(markdown, version);
  const sha = String(shaLines || '').trim();
  const parts = [];
  if (section) parts.push(section);
  if (sha) parts.push(sha);
  return parts.length ? parts.join('\n\n') + '\n' : '';
}

/** 面板展示用的行过滤：把机器校验用的行去掉，只留人能读的变更说明。 */
function isHumanReadableNote(line) {
  const l = String(line || '').trim();
  if (!l) return false;
  if (/^SHA-?256\b/i.test(l)) return false;
  if (/^[a-f0-9]{64}\s/i.test(l)) return false;
  if (/^https?:\/\//i.test(l)) return false;
  if (/full changelog/i.test(l)) return false;
  return true;
}

module.exports = {
  escapeRegExp,
  extractVersionSection,
  buildReleaseNotes,
  isHumanReadableNote,
};
