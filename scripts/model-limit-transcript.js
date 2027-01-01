'use strict';

/**
 * 从原生会话转录（jsonl）回填模型限流徽标。
 *
 * 为什么需要：DOM 弹窗/消息流只能看到「当前挂载的会话」；后台/子代理/已关闭会话
 * 或面板未打开时发生的限流，DOM 探针可能完全错过。官方在
 * `<dataRoot>/projects/<workspace>/<id>.jsonl` 里持久化了权威结构化错误：
 *   providerData.error.code = 6004 | 6000（本分支还接受 14012/14014/14018/14019）
 *   providerData.error.message = '429 您的使用量已超出频率限制，将在 2026-12-29 22:46:44 UTC+8 重置… (<requestId>/<originSessionId>)'
 *   providerData.conversationRequestId + providerData.requestModelId 绑定真实模型
 * 这是比文本/DOM 更可信的真相源，且天然不会被「讨论限流问题的对话正文」误触发。
 *
 * 实现取舍：
 *   · 保留六码并集（不收窄到 6000/6004）；
 *   · 读不到模型一律跳过，绝不编造 unknown-model；也**不采用 lastModel /
 *     sessions.model 兜底**：那是「上一个成功请求链」或「最后使用」的模型，实测会把
 *     没被限流的模型（hy4std / Hy4）冒充成被限模型（6004 错误行自身不带模型字段）；
 *   · 非当前账号只认带 originSessionId 且匹配会话 id 的主转录错误，防止同步副本跨账号泄漏；
 *   · 纯函数 + 注入依赖，便于回归直接跑行为级夹具。
 */
const fs = require('node:fs');
const path = require('node:path');

const TRANSCRIPT_LIMIT_RECENT_MS = 24 * 3600 * 1000;
// 1MB 尾部不够：本机长会话实测可到 13MB，会漏掉 20 分钟前的 6004 错误，
// 故放宽到 16MB（仍是有界尾部，且按 size+mtime 缓存，稳态扫描零重读）。
const TRANSCRIPT_LIMIT_TAIL_BYTES = 16 * 1024 * 1024;
const TRANSCRIPT_LIMIT_MAX_SESSIONS = 12;
const VALID_SESSION_ID = /^[A-Za-z0-9_-]{1,200}$/;
const ORIGIN_SESSION_RE = /\(([0-9a-z]+)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\)/i;

/** 解析官方解封时刻：既支持 `将在 YYYY-MM-DD HH:MM:SS UTC+8 重置`，也支持本地时区 `可在 YYYY-MM-DD HH:MM:SS 重置后使用`。 */
function parseTranscriptResetAt(message) {
  const raw = String(message || '');
  const withTz = /(?:将在|will reset at|resets at|reset at)\s*(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})\s*\(?UTC([+-])(\d{1,2})(?::?(\d{2}))?\)?/i.exec(raw);
  if (withTz) {
    const utc = Date.UTC(+withTz[1], +withTz[2] - 1, +withTz[3], +withTz[4], +withTz[5], +withTz[6]);
    const offsetMinutes = (withTz[7] === '-' ? -1 : 1) * ((+withTz[8]) * 60 + Number(withTz[9] || 0));
    const resetAt = utc - offsetMinutes * 60000;
    return Number.isFinite(resetAt) && resetAt > 0 ? resetAt : null;
  }
  const local = /(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2})/.exec(raw);
  if (!local) return null;
  const parsed = Date.parse(local[1].replace(' ', 'T'));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function originSessionIdOf(message) {
  const match = ORIGIN_SESSION_RE.exec(String(message || ''));
  return match ? match[2].toLowerCase() : '';
}

/** 定位某会话的原生转录：主转录 +（仅当前账号）子代理转录，拒绝符号链接。 */
function findTranscriptFiles(dataRoot, sessionId, includeSubagents) {
  if (!dataRoot || !VALID_SESSION_ID.test(String(sessionId || ''))) return [];
  let projects;
  try { projects = fs.readdirSync(path.join(dataRoot, 'projects'), { withFileTypes: true }); } catch (_) { return []; }
  const files = [];
  for (const entry of projects.sort((a, b) => a.name.localeCompare(b.name))) {
    if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
    const workspace = path.join(dataRoot, 'projects', entry.name);
    const jsonl = path.join(workspace, sessionId + '.jsonl');
    let stat;
    try { stat = fs.lstatSync(jsonl); } catch (_) { continue; }
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size <= 0) continue;
    files.push({ file: jsonl, main: true, size: stat.size, mtimeMs: stat.mtimeMs });
    if (includeSubagents) {
      const dir = path.join(workspace, sessionId, 'subagents');
      let names;
      try {
        if (!fs.lstatSync(path.dirname(dir)).isDirectory() || !fs.lstatSync(dir).isDirectory()) continue;
        names = fs.readdirSync(dir).sort();
      } catch (_) { names = []; }
      for (const name of names) {
        if (!name.endsWith('.jsonl') || name.startsWith('.')) continue;
        const child = path.join(dir, name);
        try {
          const cs = fs.lstatSync(child);
          if (cs.isFile() && !cs.isSymbolicLink()) files.push({ file: child, main: false, size: cs.size, mtimeMs: cs.mtimeMs });
        } catch (_) {}
      }
    }
  }
  return files;
}

function createTranscriptScanner(options = {}) {
  const fileCache = new Map();
  const savedSignatures = new Set();
  const tailBytes = Number(options.tailBytes) > 0 ? Number(options.tailBytes) : TRANSCRIPT_LIMIT_TAIL_BYTES;
  const recentMs = Number(options.recentMs) > 0 ? Number(options.recentMs) : TRANSCRIPT_LIMIT_RECENT_MS;
  const maxSessions = Number(options.maxSessions) > 0 ? Number(options.maxSessions) : TRANSCRIPT_LIMIT_MAX_SESSIONS;
  const allowedCodes = Array.isArray(options.allowedCodes) && options.allowedCodes.length
    ? options.allowedCodes.map(Number).filter(Number.isFinite)
    : [14012, 14014, 14018, 14019, 6000, 6004];
  const findFiles = typeof options.findTranscriptFiles === 'function' ? options.findTranscriptFiles : findTranscriptFiles;

  function readTail(file, _fallbackModel, sessionId) {
    let stat;
    try { stat = fs.statSync(file); } catch (_) { return []; }
    if (!stat.isFile() || stat.size <= 0) return [];
    const cached = fileCache.get(file);
    if (cached && cached.size === stat.size && cached.mtimeMs === stat.mtimeMs) return [];
    const start = Math.max(0, stat.size - tailBytes);
    let text;
    try {
      const fd = fs.openSync(file, 'r');
      try {
        const buffer = Buffer.alloc(stat.size - start);
        fs.readSync(fd, buffer, 0, buffer.length, start);
        text = buffer.toString('utf8');
      } finally { fs.closeSync(fd); }
    } catch (_) { return []; }
    const lines = text.split('\n');
    if (start > 0) lines.shift();
    // models 只按 conversationRequestId 归属：同一个请求轮里明确写出的模型才算数。
    const models = new Map();
    const errors = [];
    for (const line of lines) {
      if (!line.trim()) continue;
      let record;
      try { record = JSON.parse(line); } catch (_) { continue; }
      const provider = record && record.providerData;
      if (!provider || typeof provider !== 'object') continue;
      const requestId = String(provider.conversationRequestId || '');
      const modelId = String(provider.requestModelId || provider.model || '').trim().slice(0, 160);
      const modelName = String(provider.requestModelName || provider.model || modelId).trim().slice(0, 256);
      const model = modelId ? { id: modelId, name: modelName || modelId } : null;
      if (model && requestId) models.set(requestId, model);
      const error = provider.error;
      if (!error || typeof error !== 'object' || !allowedCodes.includes(Number(error.code))) continue;
      const observedAt = Number(record.timestamp) || 0;
      if (!observedAt) continue;
      // 只认同一请求链上明确写出的模型：错误行常带新的 conversationRequestId，
      // 拿上一轮成功链的模型（lastModel / sessions.model）兜底会把没被限的模型写进徽标。
      const selected = (requestId && models.get(requestId)) || models.get(String(error.requestID || ''));
      // 宁缺勿猜：本轮没有真实模型绑定就跳过，绝不拿相邻轮次的模型冒充。
      if (!selected || !selected.id) continue;
      const origin = originSessionIdOf(error.message);
      let verified = false;
      if (sessionId) {
        if (origin) {
          if (origin !== String(sessionId).toLowerCase()) continue;
          verified = true;
        }
      }
      errors.push({
        modelId: selected.id, modelName: selected.name || selected.id,
        resetAt: parseTranscriptResetAt(error.message), observedAt,
        reasonCode: Number(error.code), verified,
      });
    }
    fileCache.set(file, { size: stat.size, mtimeMs: stat.mtimeMs });
    if (fileCache.size > 200) {
      for (const key of fileCache.keys()) { fileCache.delete(key); if (fileCache.size <= 160) break; }
    }
    return errors;
  }

  async function scan({ dataRoot, sqliteQuery, listAccounts, currentAccount, saveModelRateLimit, hasModelRateLimitElsewhere, log, now = Date.now() }) {
    const currentUid = String((currentAccount() || {}).uid || '').trim();
    const uids = [];
    if (currentUid) uids.push(currentUid);
    for (const item of listAccounts()) {
      const uid = String(item && item.uid || '').trim();
      if (uid && !uids.includes(uid)) uids.push(uid);
    }
    if (!uids.length) return [];
    const saved = [];
    for (const uid of uids) {
      let rows = [];
      try {
        rows = await sqliteQuery(
          'SELECT id, model FROM sessions WHERE deleted_at IS NULL AND COALESCE(is_background_automation, 0) = 0 AND user_id = ? AND COALESCE(last_activity_at, updated_at, created_at, 0) >= ? ORDER BY COALESCE(last_activity_at, updated_at, created_at, 0) DESC LIMIT ' + maxSessions + ';',
          [uid, now - recentMs]
        );
      } catch (_) { rows = []; }
      for (const row of Array.isArray(rows) ? rows : []) {
        const id = String(row && row.id || '').trim();
        if (!id || !VALID_SESSION_ID.test(id) || id === '.' || id === '..') continue;
        const entries = findFiles(dataRoot, id, uid === currentUid);
        for (const entry of entries) {
          // 子代理转录不带父会话 id，无法跨账号归属校验 ⇒ 仅当前账号采信。
          if (!entry.main && uid !== currentUid) continue;
          for (const item of readTail(entry.file, null, entry.main ? id : '')) {
            if (item.observedAt < now - recentMs) continue;
            if (item.resetAt && item.resetAt <= now) continue;
            // 只有带 originSessionId 且匹配的主转录才能归属给非当前账号。
            if (uid !== currentUid && !item.verified) continue;
            const signature = [uid, item.modelId, item.resetAt || item.observedAt, item.reasonCode].join('|');
            if (savedSignatures.has(signature)) continue;
            try {
              if (item.resetAt && !item.verified && typeof hasModelRateLimitElsewhere === 'function' &&
                  await hasModelRateLimitElsewhere({ uid, modelId: item.modelId, resetAt: item.resetAt, reasonCode: item.reasonCode, now })) continue;
              await saveModelRateLimit({
                uid, modelId: item.modelId, modelName: item.modelName,
                resetAt: item.resetAt, observedAt: item.observedAt,
                source: 'workbuddy-transcript', reasonCode: item.reasonCode,
              });
              savedSignatures.add(signature);
              if (savedSignatures.size > 300) {
                for (const key of savedSignatures) { savedSignatures.delete(key); if (savedSignatures.size <= 200) break; }
              }
              saved.push(Object.assign({ uid }, item));
              if (typeof log === 'function') log('[model-rate-limit] 已从会话记录识别到模型限制: ' + item.modelId + ' code=' + item.reasonCode);
            } catch (_) {
              // Do not suppress a retry just because the transcript did not grow.
              fileCache.delete(entry.file);
            }
          }
        }
      }
    }
    return saved;
  }

  return { scan, readTail, parseResetAt: parseTranscriptResetAt, findFiles, fileCache, savedSignatures };
}

module.exports = {
  TRANSCRIPT_LIMIT_RECENT_MS,
  TRANSCRIPT_LIMIT_TAIL_BYTES,
  TRANSCRIPT_LIMIT_MAX_SESSIONS,
  parseTranscriptResetAt,
  originSessionIdOf,
  findTranscriptFiles,
  createTranscriptScanner,
};
