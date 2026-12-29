// 切号配置同步（精简版，默认关闭）：只同步默认模型 defaultModelId 与按模型思考强度前缀。
// 红线：绝不同步 sandboxSafetyEnabled / localTaskPermissionMode 等安全权限键。
'use strict';

const path = require('path');
const { replaceFileWithRetry } = require('./atomic-file-write.js');

const CONFIG_FILENAME = 'account-pref-sync.json';
const PREF_KEYS = Object.freeze(['defaultModelId']);
const LOCAL_PREFIXES = Object.freeze(['cb-newtask:model:', 'cb-effort:by-model:', 'cb-thinking-pref:by-model:']);

function file(dataDir) {
  return path.join(String(dataDir || ''), CONFIG_FILENAME);
}

function readConfig(dataDir) {
  const fs = require('fs');
  try {
    const raw = JSON.parse(fs.readFileSync(file(dataDir), 'utf8'));
    return {
      enabled: !!(raw && raw.enabled === true),
      updatedAt: Number(raw && raw.updatedAt) || 0,
    };
  } catch (_) {
    return { enabled: false, updatedAt: 0 };
  }
}

function setEnabled(dataDir, enabled) {
  const next = { enabled: enabled === true, updatedAt: Date.now() };
  replaceFileWithRetry(file(dataDir), JSON.stringify(next) + '\n', 0o600);
  return next;
}

function cleanText(value, maxLen) {
  if (typeof value !== 'string') return '';
  const s = value.trim();
  if (!s || s.length > maxLen || /[\u0000-\u001f]/.test(s)) return '';
  return s;
}

function sanitizeSnapshot(raw, targetUid) {
  const target = String(targetUid || '').trim();
  if (!target || !/^[\w-]{1,128}$/.test(target)) throw new Error('缺少有效的目标账号 uid');
  const prefs = [];
  const localEntries = [];
  const seenPref = new Set();
  const seenLocal = new Set();
  const rawPrefs = raw && Array.isArray(raw.prefs) ? raw.prefs : [];
  for (const item of rawPrefs) {
    const key = item && item.key;
    const value = cleanText(item && item.value, 200);
    if (PREF_KEYS.includes(key) && value && !seenPref.has(key)) {
      seenPref.add(key);
      prefs.push({ key, value });
    }
  }
  // 页面侧已只抓 <prefix><sourceUid> 并以 { key: '<prefix>', value } 上报后缀前缀，
  // 这里统一改写成 <prefix><targetUid>，绝不把源账号后缀写进目标账号页面。
  const rawLocals = raw && Array.isArray(raw.localEntries) ? raw.localEntries : [];
  for (const item of rawLocals) {
    const prefix = item && item.key;
    const value = item && typeof item.value === 'string' ? item.value : '';
    const allowed = typeof prefix === 'string' && LOCAL_PREFIXES.includes(prefix);
    const targetKey = allowed ? prefix + target : '';
    if (allowed && value.length > 0 && value.length <= 2000 && !seenLocal.has(targetKey) && localEntries.length < 10) {
      seenLocal.add(targetKey);
      localEntries.push({ key: targetKey, value });
    }
  }
  return { prefs, localEntries };
}

// 以下表达式直接在 WorkBuddy renderer 中执行，必须是自包含函数体（不引用 Node 侧闭包变量）。
function buildSnapshotExpression(sourceUid) {
  const source = String(sourceUid || '').trim();
  return `(async function () {
    var SOURCE_UID = ${JSON.stringify(source)};
    var KEYS = ${JSON.stringify(PREF_KEYS)};
    var PREFIXES = ${JSON.stringify(LOCAL_PREFIXES)};
    var prefs = [], localEntries = [];
    if (!SOURCE_UID) return { ok: false, reason: 'missing-source-uid' };
    if (globalThis.wb && wb.config && typeof wb.config.inspect === 'function') {
      for (var i = 0; i < KEYS.length; i++) {
        try {
          var info = await wb.config.inspect(KEYS[i]);
          if (info && info.source === 'user' && typeof info.userValue === 'string') {
            prefs.push({ key: KEYS[i], value: info.userValue });
          }
        } catch (_) {}
      }
    }
    try {
      for (var p = 0; p < PREFIXES.length; p++) {
        var fullKey = PREFIXES[p] + SOURCE_UID;
        var v = localStorage.getItem(fullKey);
        if (typeof v === 'string' && v) localEntries.push({ key: PREFIXES[p], value: v });
      }
    } catch (_) {}
    return { ok: true, prefs: prefs, localEntries: localEntries };
  })()`;
}

function buildPreWriteLocalExpression(localEntries) {
  const embed = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
  return `(function () {
    var entries = ${embed(localEntries || [])};
    var written = 0;
    for (var i = 0; i < entries.length; i++) {
      try { localStorage.setItem(entries[i].key, entries[i].value); written++; } catch (_) {}
    }
    return { written: written };
  })()`;
}

function buildApplyExpression(snapshot, targetUid) {
  const clean = sanitizeSnapshot(snapshot, targetUid);
  const target = String(targetUid || '');
  const embed = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
  return `(async function () {
    var targetUid = ${embed(target)};
    var prefs = ${embed(clean.prefs)};
    var localEntries = ${embed(clean.localEntries)};
    function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    var deadline = Date.now() + 10000;
    var uid = '';
    for (;;) {
      try {
        if (globalThis.wb && wb.account && typeof wb.account.profile === 'function') {
          var profile = await wb.account.profile();
          uid = profile && String(profile.uid || '');
        }
      } catch (_) {}
      if (uid && uid === targetUid && globalThis.wb && wb.config && typeof wb.config.setPreference === 'function') break;
      if (Date.now() >= deadline) return { ok: false, reason: 'account-not-ready', uid: uid };
      await sleep(500);
    }
    await sleep(350);
    for (var l = 0; l < localEntries.length; l++) {
      try { localStorage.setItem(localEntries[l].key, localEntries[l].value); } catch (_) {}
    }
    var applied = [], failed = [], errors = {};
    for (var i = 0; i < prefs.length; i++) {
      var item = prefs[i], ok = false, message = '';
      for (var attempt = 0; attempt < 3 && !ok; attempt++) {
        try { await wb.config.setPreference(item.key, item.value); ok = true; }
        catch (e) { message = String(e && e.message || e); if (attempt < 2) await sleep(250); }
      }
      if (ok) applied.push(item.key); else { failed.push(item.key); errors[item.key] = message.slice(0, 160); }
    }
    return { ok: failed.length === 0, uid: uid, applied: applied, failed: failed, errors: errors, localApplied: localEntries.length };
  })()`;
}

module.exports = {
  PREF_KEYS,
  LOCAL_PREFIXES,
  readConfig,
  setEnabled,
  sanitizeSnapshot,
  buildSnapshotExpression,
  buildPreWriteLocalExpression,
  buildApplyExpression,
};
