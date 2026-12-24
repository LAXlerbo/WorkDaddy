'use strict';

const fs = require('fs');
const path = require('path');

const RELAY_URL = 'https://api.subnest.top/v1';
const MODELS_URL = RELAY_URL + '/models';
const REQUEST_TIMEOUT_MS = 15000;
const MAX_MODELS = 500;
const MAX_ID_LENGTH = 128;

function validateApiKey(value) {
  const key = String(value || '').trim();
  if (key.length < 8 || key.length > 512 || /[\r\n\t\0\s]/.test(key)) return '';
  return key;
}

function safeModelId(value) {
  const id = String(value || '').trim();
  return /^[A-Za-z0-9._:-]{1,128}$/.test(id) ? id : '';
}

function asText(value) {
  return typeof value === 'string' ? value.trim().slice(0, 128) : '';
}

async function fetchRelayModels(apiKey, options = {}) {
  const key = validateApiKey(apiKey);
  if (!key) throw new Error('请填写有效的 API Key');
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== 'function') throw new Error('当前运行时不支持网络请求');

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : REQUEST_TIMEOUT_MS) : null;
  let response;
  try {
    response = await fetchImpl(MODELS_URL, {
      method: 'GET',
      headers: { accept: 'application/json', authorization: 'Bearer ' + key },
      ...(controller ? { signal: controller.signal } : {}),
    });
  } catch (e) {
    if (controller && controller.signal.aborted) throw new Error('拉取模型超时，请稍后重试');
    throw new Error('无法连接中转站，请检查网络后重试');
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (response.status === 401 || response.status === 403) throw new Error('API Key 无效或已过期');
  if (!response.ok) throw new Error('拉取模型失败（HTTP ' + response.status + '）');
  let payload;
  try { payload = await response.json(); } catch (_) { throw new Error('模型列表响应格式无效'); }
  const list = payload && Array.isArray(payload.data) ? payload.data : [];
  const models = [];
  const seen = new Set();
  for (const item of list) {
    const id = safeModelId(item && (item.id || item.name));
    if (!id || seen.has(id) || !isCommonChatModel(id)) continue;
    seen.add(id);
    models.push({ id, owned_by: asText(item && item.owned_by) });
    if (models.length >= MAX_MODELS) break;
  }
  if (!models.length) throw new Error('该 Key 下没有可用模型');
  return models;
}

function backupModelsFile(file, backupDir, stamp = Date.now()) {
  fs.mkdirSync(backupDir, { recursive: true, mode: 0o700 });
  const base = path.basename(file).replace(/[^A-Za-z0-9._-]/g, '_') || 'models.json';
  const backup = path.join(backupDir, `${base}.${stamp}.bak`);
  fs.copyFileSync(file, backup);
  try { fs.chmodSync(backup, 0o600); } catch (_) {}
  return backup;
}

const DEFAULT_EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'];
// 仅保留对话常用模型：生图、Codex 审查、嵌入/审核/语音等非对话模型不进入配置列表。
const EXCLUDED_MODEL_PATTERNS = [
  /(?:^|[-_])(?:image|images|embedding|embeddings|moderation|whisper|tts|realtime)(?:[-_]|\d|$)/i,
  /^codex-/i,
  /(?:^|[-_])review(?:[-_]|$)/i,
];

function isCommonChatModel(id) {
  return !EXCLUDED_MODEL_PATTERNS.some(pattern => pattern.test(id));
}

function buildModelRecord(model, apiKey, baseUrl) {
  return {
    id: model.id,
    name: model.id,
    vendor: 'Custom',
    url: baseUrl,
    apiKey,
    supportsToolCall: true,
    supportsImages: true,
    supportsReasoning: true,
    useCustomProtocol: false,
    reasoning: {
      supportedEfforts: DEFAULT_EFFORTS.slice(),
      defaultEffort: 'high',
      // 禁止关闭思考模式：允许关闭时客户端不会应用 defaultEffort，需手动重新开启思考。
      // 对齐官方判据 onlyReasoning!==true && reasoning.canDisableThinking!==false。
      canDisableThinking: false,
    },
  };
}

function modelKey(model) {
  return String(model && (model.id || model.name) || '').trim();
}

async function applyRelayModels(options = {}) {
  const key = validateApiKey(options.apiKey);
  if (!key) throw new Error('请填写有效的 API Key');
  const requested = Array.isArray(options.ids) ? Array.from(new Set(options.ids.map(safeModelId).filter(Boolean))) : [];
  if (!requested.length) throw new Error('请先选择要写入的模型');
  const readModelsFile = options.readModelsFile;
  const writeModelsFile = options.writeModelsFile;
  if (typeof readModelsFile !== 'function' || typeof writeModelsFile !== 'function') throw new Error('模型配置读写接口缺失');

  const available = await fetchRelayModels(key, options);
  const byId = new Map(available.map(item => [item.id, item]));
  const selected = requested.filter(id => byId.has(id));
  if (!selected.length) throw new Error('所选模型不在可用列表中，请重新拉取');

  const parsed = readModelsFile();
  const source = Array.isArray(parsed.models) ? parsed.models : [];
  const backup = options.backupDir ? backupModelsFile(parsed.file, options.backupDir) : '';

  const result = { added: 0, updated: 0, skipped: 0, file: parsed.file, backup };
  const selectedSet = new Set(selected);
  // 自定义模型不允许同名：同一 id 只保留一条，选中的条目整条覆盖为默认配置。
  const models = [];
  const seen = new Set();
  for (const item of source) {
    const id = modelKey(item);
    if (selectedSet.has(id) && !seen.has(id)) {
      models.push(buildModelRecord(byId.get(id), key, RELAY_URL));
      seen.add(id);
      result.updated++;
    } else if (seen.has(id)) {
      result.skipped++;
    } else {
      models.push(item);
      seen.add(id);
    }
  }
  for (const id of selected) {
    if (seen.has(id)) continue;
    models.push(buildModelRecord(byId.get(id), key, RELAY_URL));
    seen.add(id);
    result.added++;
  }
  writeModelsFile(parsed, models);
  return result;
}

module.exports = {
  RELAY_URL,
  MODELS_URL,
  validateApiKey,
  safeModelId,
  isCommonChatModel,
  fetchRelayModels,
  applyRelayModels,
  backupModelsFile,
};
