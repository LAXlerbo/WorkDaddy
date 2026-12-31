'use strict';
// 跨账号记忆继承：默认开启「全局互通」（所有账号共享同一记忆范围，长期有效）；
// 用户可关闭全局互通恢复按账号隔离，也可按源账号限时授权。
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const UID = /^[A-Za-z0-9_-]{1,128}$/;
const SID = /^[A-Za-z0-9_-]{1,128}$/;
const MAX_GRANTS = 50;
const MAX_SIDS = 2000;
const DEFAULT_TTL = 7 * 24 * 3600 * 1000;
const MAX_TTL = 30 * 24 * 3600 * 1000;
const DEFAULT_GLOBAL = Object.freeze({ enabled: true, createdAt: 0, expiresAt: 0, note: '默认全局互通' });

function file(dataDir) {
  return path.join(String(dataDir || ''), 'memory-inheritance.json');
}
function empty() {
  return { version: 3, global: null, globalOff: false, grants: [] };
}
function cleanGlobal(g) {
  if (!g || typeof g !== 'object' || !g.enabled) return null;
  return { enabled: true, createdAt: Number(g.createdAt) || 0,
    expiresAt: Number(g.expiresAt) || 0, note: String(g.note || '').slice(0, 120) };
}
function load(dataDir) {
  try {
    const raw = fs.readFileSync(file(dataDir), 'utf8');
    const j = JSON.parse(raw);
    if (!j || (j.version !== 1 && j.version !== 2 && j.version !== 3) || !Array.isArray(j.grants)) return empty();
    return { version: 3, global: cleanGlobal(j.global), globalOff: j.globalOff === true, grants: j.grants.slice(0, MAX_GRANTS).filter(g =>
      g && typeof g === 'object' && UID.test(String(g.targetUid || '')) &&
      UID.test(String(g.sourceUid || '')) && Array.isArray(g.sourceSids) &&
      g.sourceSids.every(s => SID.test(String(s)))) };
  } catch (_) { return empty(); }
}
function save(dataDir, state) {
  const target = file(dataDir);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const tmp = target + '.tmp-' + process.pid + '-' + crypto.randomBytes(4).toString('hex');
  const fd = fs.openSync(tmp, 'w', 0o600);
  try {
    fs.writeFileSync(fd, JSON.stringify({ version: 3, global: cleanGlobal(state.global),
      globalOff: state.globalOff === true, grants: state.grants.slice(0, MAX_GRANTS) }, null, 2));
    fs.fsyncSync(fd);
  } finally { fs.closeSync(fd); }
  fs.renameSync(tmp, target);
  return { ok: true, count: state.grants.length };
}
function active(grant, now) {
  return !!grant && (!grant.expiresAt || Number(grant.expiresAt) > now);
}
function list(dataDir, targetUid, now) {
  const t = now || Date.now();
  return load(dataDir).grants.filter(g => (!targetUid || g.targetUid === targetUid) && active(g, t))
    .map(g => ({ id: g.id, targetUid: g.targetUid, sourceUid: g.sourceUid,
      lineageId: g.lineageId || '', sourceSids: g.sourceSids.slice(),
      createdAt: Number(g.createdAt) || 0, expiresAt: Number(g.expiresAt) || 0, note: g.note || '' }));
}
function grant(dataDir, opts) {
  const o = opts || {};
  const targetUid = String(o.targetUid || '').trim();
  const sourceUid = String(o.sourceUid || '').trim();
  if (!UID.test(targetUid) || !UID.test(sourceUid) || targetUid === sourceUid) {
    throw new Error('授权账号无效，不能继承自己的记忆。');
  }
  const sids = [...new Set((Array.isArray(o.sourceSids) ? o.sourceSids : []).map(s => String(s || '').trim()).filter(s => SID.test(s)))];
  if (!sids.length || sids.length > MAX_SIDS) throw new Error('请选择要继承的源会话。');
  const now = Date.now();
  const ttl = o.ttlMs === undefined ? DEFAULT_TTL : Number(o.ttlMs);
  // ttlMs = 0 表示长期有效（懒人模式），否则必须在 (0, MAX_TTL] 内。
  if (!Number.isFinite(ttl) || ttl < 0 || ttl > MAX_TTL) throw new Error('授权期限无效。');
  const state = load(dataDir);
  state.grants = state.grants.filter(g => active(g, now) &&
    !(g.targetUid === targetUid && g.sourceUid === sourceUid &&
      (o.lineageId ? g.lineageId === String(o.lineageId) : true)));
  if (state.grants.length >= MAX_GRANTS) state.grants.shift();
  const rec = {
    id: crypto.randomUUID(), targetUid, sourceUid,
    lineageId: String(o.lineageId || '').slice(0, 128),
    sourceSids: sids, createdAt: now, expiresAt: ttl === 0 ? 0 : now + Math.floor(ttl),
    note: String(o.note || '').slice(0, 120),
  };
  state.grants.push(rec);
  save(dataDir, state);
  return { ok: true, grant: rec };
}
function revoke(dataDir, id, targetUid) {
  const key = String(id || '').trim();
  if (!/^[A-Za-z0-9-]{8,64}$/.test(key)) return { ok: false, error: '授权编号无效。' };
  const state = load(dataDir);
  const before = state.grants.length;
  state.grants = state.grants.filter(g => !(g.id === key && (!targetUid || g.targetUid === targetUid)));
  if (state.grants.length === before) return { ok: false, error: '未找到该授权。' };
  save(dataDir, state);
  return { ok: true };
}
function globalInfo(dataDir, now) {
  const state = load(dataDir);
  // 显式关闭全局互通后保持关闭，直到用户重新开启。
  if (state.globalOff) return null;
  const g = cleanGlobal(state.global);
  // 未显式关闭且从未配置过期限：默认开启长期有效的全局互通（懒人模式）。
  if (!g) return { ...DEFAULT_GLOBAL };
  if (g.expiresAt && g.expiresAt <= (now || Date.now())) return null;
  return g;
}
function setGlobal(dataDir, opts) {
  const o = opts || {};
  const now = Date.now();
  const state = load(dataDir);
  if (!o.enabled) {
    state.global = null;
    state.globalOff = true;
    save(dataDir, state);
    return { ok: true, global: null };
  }
  const ttl = o.ttlMs === undefined ? DEFAULT_TTL : Number(o.ttlMs);
  if (!Number.isFinite(ttl) || ttl < 0 || ttl > MAX_TTL) throw new Error('授权期限无效。');
  state.globalOff = false;
  state.global = {
    enabled: true, createdAt: now,
    expiresAt: ttl === 0 ? 0 : now + Math.floor(ttl),
    note: String(o.note || '').slice(0, 120),
  };
  save(dataDir, state);
  return { ok: true, global: state.global };
}
function inheritedSids(dataDir, targetUid, now, allSids) {
  const t = now || Date.now();
  const state = load(dataDir);
  // 全局互通：本 profile 所有账号的记忆范围等同单个账号；默认开启，可随时关闭。
  if (globalInfo(dataDir, t)) {
    if (Array.isArray(allSids) && allSids.length) return new Set(allSids.map(s => String(s)));
    const out = new Set();
    for (const list of state.grants) for (const s of list.sourceSids) out.add(s);
    return out;
  }
  const out = new Set();
  if (!UID.test(String(targetUid || ''))) return out;
  for (const g of state.grants) {
    if (g.targetUid === targetUid && active(g, t)) for (const s of g.sourceSids) out.add(s);
  }
  return out;
}
module.exports = { grant, revoke, list, inheritedSids, load, save, file, globalInfo, setGlobal, DEFAULT_TTL, MAX_TTL, DEFAULT_GLOBAL };
