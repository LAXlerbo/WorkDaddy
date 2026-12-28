'use strict';

/**
 * 单会话成本卡（T21）—— 面板「会话」页顶部的实时成本读数。
 *
 * ⚠️ 口径是本节的核心，改代码前先读这段（2026-09-23 实测确定）：
 *
 * 1) **credit_json 的键 = `providerData.conversationRequestId`（= `traceId`）**，
 *    不是 jsonl 顶层 `record.id`。它出现在**同一次请求的每一条记录**上
 *    （reasoning / message / function_call / function_call_result 各一条），
 *    实测一个会话里同一个键出现 **204 次** —— 这正是历史上「按 record.id 累加」
 *    把积分算到 ≈50× 的根因（见 usage-unified.js 头部记录）。⇒ **必须按 requestId 去重**。
 *
 * 2) 一个 `conversationRequestId` = **一次用户轮次里的整段 agentic loop**（多次 LLM 往返），
 *    组内 input 从 45k 一路涨到 112k。⇒ 它天然就是「一轮」的口径：credit 按轮结算。
 *
 * 3) 组内每次往返各有一条 usage，**数值互不相同**（不是快照重复）：
 *    `input_tokens` 已含 `cache_read_input_tokens`（本仓 token 口径铁律，勿再相加）。
 *
 * 4) `session_usage.used / size` 是**官方给的上下文窗口占用**（如 223960 / 300000），
 *    比我们自己从 jsonl 推更准 ⇒ 上下文规模直接用它，不自己算。
 *
 * 性能：大会话 jsonl 可达 158 MB，**只读文件尾部**（默认 8 MB）足够覆盖最近 N 轮；
 *      累计积分 / 轮次 / 上下文规模都不需要 jsonl（分别来自 credit_json 与 session_usage）。
 */

const fs = require('fs');
const path = require('path');
const discipline = require('./stats-discipline.js');

// 自适应窗口：从 4 MB 起翻倍，直到窗口内**已结算轮次**够 N 轮，或触顶 64 MB。
// 为什么自适应：本机一个重轮次的 jsonl 段落可达 10+ MB（实测 24.9 MB 的会话里
// 8 MB 尾窗只覆盖 2 轮），固定窗口会让「边际成本」抖动到没有参考价值。
const TAIL_MIN_BYTES = 4 * 1024 * 1024;
const TAIL_MAX_BYTES = 64 * 1024 * 1024;
const DEFAULT_ROUNDS = 10;               // 「最近 N 轮」默认值
const MAX_ROUNDS = 50;

/** 会话 id 白名单：防目录穿越（会拼进文件路径）。 */
function safeSessionId(value) {
  const id = String(value || '').trim();
  if (!id || id.length > 128) return '';
  if (!/^[A-Za-z0-9._-]+$/.test(id)) return '';
  if (id === '.' || id === '..' || id.includes('..')) return '';
  return id;
}

/** 在 <root>/projects/<slug>/<sessionId>.jsonl 里定位会话文件（只扫一层目录）。 */
function locateSessionJsonl(root, sessionId) {
  if (!sessionId) return null;
  const projects = path.join(root, 'projects');
  let slugs;
  try { slugs = fs.readdirSync(projects, { withFileTypes: true }); } catch (_) { return null; }
  for (const entry of slugs) {
    if (!entry.isDirectory()) continue;
    const candidate = path.join(projects, entry.name, sessionId + '.jsonl');
    try { if (fs.statSync(candidate).isFile()) return candidate; } catch (_) { /* 继续找 */ }
  }
  return null;
}

/**
 * 读文件尾部（limit 字节）。
 * T23 起实现搬到 `stats-discipline.readTail`（纪律 3：只读头部/尾部一处定义），
 * 这里保留同名包装，`readTail(file, limit)` 的调用点与返回字段完全不变。
 */
const readTail = discipline.readTail;

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function round2(value) {
  return Math.round(num(value) * 100) / 100;
}

/** 取同一次成功调用的输出和耗时。主读数 = 输出 ÷ 首字后的生成耗时
 * （首字等待单独统计，不混进 token 生成速度）；无有效首字字段时回落到调用总耗时。
 * 输出含推理、工具参数，不含外部工具执行；模型切换前的样本不混用。 */
function speedFromCalls(calls, now = Date.now()) {
  const all = (Array.isArray(calls) ? calls : []).filter(c => c && c.ts > 0 && c.ts <= now &&
    Number.isFinite(c.output) && c.output > 0).sort((a, b) => a.ts - b.ts);
  const last = all[all.length - 1];
  let start = all.length;
  while (start && all[start - 1].model === last.model) start--;
  const same = all.slice(start);
  const timed = same.filter(c => Number.isFinite(c.durationMs) && c.durationMs > 0);
  function rate(list, wallMs) {
    const output = list.reduce((n, c) => n + c.output, 0);
    const genMs = wallMs || list.reduce((n, c) => n + c.durationMs, 0);
    const decodeMs = list.reduce((n, c) => n + (Number.isFinite(c.decodeMs) ? c.decodeMs : c.durationMs), 0);
    const ttftMs = list.reduce((n, c) => n + (Number.isFinite(c.ttftMs) ? c.ttftMs : 0), 0);
    let cached = 0, input = 0, decoded = 0, replyCached = 0, replyInput = 0;
    for (const c of list) {
      if (Number.isFinite(c.decodeMs)) decoded++;
      if (c.input > 0 && Number.isFinite(c.cached) && c.cached >= 0 && c.cached <= c.input) {
        cached += c.cached; input += c.input;
        if (c.kind === 'message') { replyCached += c.cached; replyInput += c.input; }
      }
    }
    const baseMs = decoded ? decodeMs : genMs;
    return { tokPerSec: list.length && baseMs > 0 ? round2(output * 1000 / baseMs) : null,
      overallTokPerSec: list.length && genMs > 0 ? round2(output * 1000 / genMs) : null,
      output, genMs, decodeMs, ttftMs, decodedCalls: decoded, calls: list.length,
      hitRate: input ? cached / input : null, replyHitRate: replyInput ? replyCached / replyInput : null,
      replyCalls: list.filter(c => c.kind === 'message').length };
  }
  const windowMs = 120000;
  const windowCalls = same.filter(c => c.ts > now - windowMs);
  return { ...rate(timed.slice(-30)), basis: timed.length ? 'model_calls' : 'insufficient',
    model: last?.model || '', lastTs: timed.at(-1)?.ts || 0, recent: rate(timed.slice(-5)),
    e2e: { ...rate(windowCalls, windowMs), basis: 'completed120s', windowMs, idle: !windowCalls.length } };
}

function collectCalls(sink, record, usage, rid, seen) {
  const pd = record.providerData || {}, raw = pd.rawUsage || {};
  const ts = discipline.firstTimestamp([record.timestamp, record.created_at, record.createdAt]);
  const id = pd.messageId || record.id;
  if (!ts || (id && seen.has(rid + ':' + id))) return;
  if (id) seen.add(rid + ':' + id);
  const attempts = Array.isArray(raw.model_calls) ? raw.model_calls : [];
  const successes = attempts.filter(c => c && c.result === 'success');
  const model = pd.model || pd.requestModelName || '';
  const input = num(usage.input_tokens ?? usage.input ?? raw.prompt_tokens);
  const cached = discipline.finiteNumber(usage.cache_read_input_tokens ?? usage.cache_read_tokens ??
    usage.cached_tokens ?? raw.prompt_cache_hit_tokens ?? raw.prompt_tokens_details?.cached_tokens);
  if (!attempts.length) {
    sink.push({ ts, model, kind: record.type, input, cached, output: num(usage.output_tokens ?? usage.output) });
    return;
  }
  for (const c of successes) {
    const durationMs = num(c.duration_ms);
    const ttft = num(c.time_to_first_token_ms);
    // 多个成功尝试共享的外层缓存不能重复分摊。
    const known = ttft >= 0 && ttft < durationMs;
    sink.push({ ts, model: c.model || model, output: num(c.output_tokens),
      durationMs: ttft >= 0 && ttft <= durationMs ? durationMs : 0,
      ttftMs: known ? ttft : 0,
      decodeMs: known ? durationMs - ttft : 0,
      kind: record.type,
      input, cached: successes.length === 1 ? cached : null });
  }
}

/**
 * 扫 jsonl 尾部，按 conversationRequestId 归拢出「轮」。
 * 返回 Map<requestId, { lastTs, firstTs, maxInput, sumInput, sumCache, sumOutput, thinking, model, calls, steps }>
 */
function groupRounds(text, callSink) {
  const groups = new Map();
  const seen = new Set();
  for (const line of String(text || '').split('\n')) {
    if (!line || line.charCodeAt(0) !== 123 /* '{' */) continue;
    let record;
    try { record = JSON.parse(line); } catch (_) { continue; }
    if (!record || typeof record !== 'object' || record.isSnapshotUpdate) continue;
    const pd = record.providerData || {};
    const rid = String(pd.conversationRequestId || pd.traceId || '').trim();
    if (!rid) continue;
    const usage = (record.message && record.message.usage) || pd.usage || record.usage;
    const ts = num(record.timestamp || record.created_at || record.createdAt);
    let g = groups.get(rid);
    if (!g) {
      g = { requestId: rid, firstTs: ts, lastTs: ts, maxInput: 0, sumInput: 0, sumCache: 0,
        sumOutput: 0, thinking: 0, model: '', calls: 0, steps: 0 };
      groups.set(rid, g);
    }
    if (ts) { if (!g.firstTs || ts < g.firstTs) g.firstTs = ts; if (ts > g.lastTs) g.lastTs = ts; }
    if (!g.model && (pd.model || pd.requestModelName)) g.model = String(pd.requestModelName || pd.model || '');
    g.steps++;
    if (callSink && (usage || pd.rawUsage?.model_calls)) collectCalls(callSink, record, usage || {}, rid, seen);
    if (!usage) continue;
    g.calls++;
    const input = num(usage.input_tokens != null ? usage.input_tokens : usage.input);
    const output = num(usage.output_tokens != null ? usage.output_tokens : usage.output);
    const cache = num(usage.cache_read_input_tokens != null ? usage.cache_read_input_tokens
      : (usage.cache_read_tokens != null ? usage.cache_read_tokens : usage.cached_tokens));
    const think = num(usage.completion_thinking_tokens) ||
      num(pd.rawUsage && pd.rawUsage.completion_thinking_tokens);
    if (input > g.maxInput) g.maxInput = input;
    g.sumInput += input;
    g.sumOutput += output;
    g.sumCache += cache;
    g.thinking += think;
  }
  return groups;
}

/**
 * 从窗口文本里挑出「官方已结算」的轮（即 credit_json 里有该 requestId 的），按时间升序。
 * @returns {{list: Array, rounds: number}} rounds = 窗口内识别到的全部轮数（含未结算）
 */
function settledFrom(text, creditMap, callSink) {
  const groups = groupRounds(text, callSink);
  const list = [];
  for (const g of groups.values()) {
    if (creditMap[g.requestId] == null) continue;
    list.push({ ...g, credit: round2(creditMap[g.requestId]) });
  }
  list.sort((a, b) => (a.lastTs || 0) - (b.lastTs || 0));
  return { list, rounds: groups.size };
}

/**
 * @param {object} options
 * @param {string} options.root         WorkBuddy 数据根（PROFILE.dataRoot）
 * @param {string} options.sessionId    会话 id
 * @param {Function} options.query      sqlite 查询函数（daemon 的 sqliteQuery）
 * @param {number} [options.rounds=10]  「最近 N 轮」
 */
async function buildSessionCost(options = {}) {
  const rounds = Math.max(1, Math.min(MAX_ROUNDS, Number(options.rounds) || DEFAULT_ROUNDS));
  const now = Number(options.now) || Date.now();
  const sessionId = safeSessionId(options.sessionId);
  const out = {
    ok: true, sessionId, rounds,
    state: 'ok',
    credit: { total: 0, settledRounds: 0, windowCount: 0, marginal: null, nextRoundsCost: null },
    context: null,
    cache: { hitRate: null, replyHitRate: null, replyCalls: 0, cacheSum: 0, inputSum: 0, basis: 'window', denominator: null, guarded: false },
    tokens: { input: 0, output: 0, thinking: 0, calls: 0 },
    speed: speedFromCalls([], now),
    model: '',
    window: { bytes: 0, truncated: false, rounds: 0 },
    notes: [], generatedAt: now,
  };
  if (!sessionId) { out.state = 'no-session'; out.notes.push('没有读到当前会话 id'); return out; }
  if (typeof options.query !== 'function') { out.state = 'error'; out.notes.push('缺少 sqlite 查询函数'); return out; }

  // ① 官方侧：累计积分（credit_json）+ 上下文窗口占用（used/size）
  let creditMap = {};
  try {
    const rows = await options.query('SELECT session_id, credit_json, used, size FROM session_usage WHERE session_id = ?;', [sessionId]);
    const row = (rows && rows[0]) || null;
    if (!row) {
      out.state = 'no-session';
      out.notes.push('官方 session_usage 里没有这个会话（可能是还没结算，或会话已不在本机）');
      return out;
    }
    try { creditMap = JSON.parse(row.credit_json || '{}') || {}; } catch (_) { creditMap = {}; }
    const total = Object.keys(creditMap).reduce((a, k) => a + num(creditMap[k]), 0);
    out.credit.total = round2(total);
    out.credit.settledRounds = Object.keys(creditMap).length;
    if (row.used != null || row.size != null) {
      const used = num(row.used), size = num(row.size);
      out.context = { used, size, ratio: size > 0 ? used / size : null };
    }
  } catch (e) {
    out.state = 'error';
    out.notes.push('读 workbuddy.db 失败：' + ((e && e.message) || e));
    return out;
  }

  // ② jsonl 尾部：把「轮」按时间排出来（credit_json 是无序 map，必须靠 jsonl 定序）
  const jsonl = locateSessionJsonl(options.root, sessionId);
  if (!jsonl) {
    out.notes.push('本机找不到该会话的 jsonl（会话可能被清理或在别的账号下）⇒ 只能显示累计积分与上下文占用，无法给边际成本');
    if (!out.credit.settledRounds) out.state = 'pending-first-settlement';
    return out;
  }
  // 自适应窗口：读尾部 → 归轮 → 数「已结算」轮，不够 N 轮就翻倍重读
  let windowBytes = TAIL_MIN_BYTES;
  let tail = readTail(jsonl, windowBytes);
  const callSink = [];
  let picked = settledFrom(tail.text, creditMap, callSink);
  while (picked.list.length < rounds && tail.truncated && windowBytes < TAIL_MAX_BYTES) {
    windowBytes = Math.min(TAIL_MAX_BYTES, windowBytes * 2);
    tail = readTail(jsonl, windowBytes);
    callSink.length = 0; // 扩窗后重读的是整个尾窗，不是增量
    picked = settledFrom(tail.text, creditMap, callSink);
  }
  const settled = picked.list;
  out.window.bytes = tail.bytes;
  out.window.truncated = tail.truncated;
  out.window.windowBytes = tail.windowBytes;
  out.window.rounds = picked.rounds;
  out.credit.windowCount = settled.length;

  // ③ 口径：累计积分 / 轮次 / 上下文规模（前两步已给）
  if (!out.credit.settledRounds) {
    out.state = 'pending-first-settlement';
    out.notes.push('这个会话还没有已结算的轮次 ⇒ 边际成本不做估算（显示「待首轮结算」而不是 0）');
  } else if (!settled.length) {
    out.notes.push('已结算轮次都在 jsonl 尾部窗口之外（已读到 ' + Math.round((out.window.windowBytes || 0) / 1048576) + ' MB），边际成本暂缺');
  } else {
    // 边际成本 = 最近 N 轮**实际已结算**积分均值（不是全程均值 —— 全程均值会被早期冷缓存轮拉高）
    const tailN = settled.slice(-rounds);
    const sum = tailN.reduce((a, r) => a + r.credit, 0);
    out.credit.windowCount = tailN.length;
    out.credit.marginal = round2(sum / tailN.length);
    // 「再聊 N 轮约多少」：同样的 N 轮，乘 marginal
    out.credit.nextRoundsCost = round2(out.credit.marginal * rounds);
    out.credit.windowCredits = tailN.map((r) => r.credit);

    // 缓存命中率：口径 `cache ÷ input`（input 已含 cache）。
    // 防护（纪律 5，实现见 stats-discipline.cacheHitRateDetail）：实测 cache > input 时
    // 自动切 `cache/(input+cache)`，并把「换过分母」标出来，避免给出 >100% 的命中率。
    const inputSum = tailN.reduce((a, r) => a + r.sumInput, 0);
    const cacheSum = tailN.reduce((a, r) => a + r.sumCache, 0);
    const hit = discipline.cacheHitRateDetail(cacheSum, inputSum);
    out.cache.cacheSum = cacheSum;
    out.cache.inputSum = inputSum;
    // 缓存命中率按正文回复轮单独统计：工具调用轮天然高命中，混入会把回复缓存率拉高。
    // 含工具调用的全部调用命中率保留在 hitRate 供成本口径参考。
    const winFrom = tailN.length ? Math.min(...tailN.map(r => r.firstTs || 0)) : 0;
    const winTo = tailN.length ? Math.max(...tailN.map(r => r.lastTs || 0)) : 0;
    const replyCalls = callSink.filter(c => c.kind === 'message' && c.ts >= winFrom && c.ts <= winTo &&
      c.input > 0 && Number.isFinite(c.cached) && c.cached >= 0 && c.cached <= c.input);
    const replyCached = replyCalls.reduce((n, c) => n + c.cached, 0);
    const replyInput = replyCalls.reduce((n, c) => n + c.input, 0);
    out.cache.replyHitRate = replyInput > 0 ? replyCached / replyInput : null;
    out.cache.replyCalls = replyCalls.length;
    out.cache.hitRate = hit.rate;
    out.cache.denominator = hit.denominator;
    out.cache.guarded = hit.guarded;
    out.cache.basis = 'last' + tailN.length + 'rounds';
    out.tokens = {
      input: inputSum,
      output: tailN.reduce((a, r) => a + r.sumOutput, 0),
      thinking: tailN.reduce((a, r) => a + r.thinking, 0),
      calls: tailN.reduce((a, r) => a + r.calls, 0),
    };
    const models = tailN.map((r) => r.model).filter(Boolean);
    out.model = models.length ? models[models.length - 1] : '';
  }
  out.credit.totalCredits = settled.map((r) => r.credit);
  out.speed = speedFromCalls(callSink, now);
  return out;
}

// 结果缓存：一次完整扫描可能读 25 MB+（实测 395 ms），面板轮询时不能每次重算。
const RESULT_TTL_MS = 5000;
const RESULT_CACHE_MAX = 40;
const resultCache = new Map();

/**
 * 带 TTL 的包装。面板按会话轮询时用这个，避免重复扫大盘。
 * @param {object} options 同 buildSessionCost
 */
async function buildSessionCostCached(options = {}) {
  const rounds = Math.max(1, Math.min(MAX_ROUNDS, Number(options.rounds) || DEFAULT_ROUNDS));
  const key = String(safeSessionId(options.sessionId) || '') + '|' + rounds;
  const now = Number(options.now) || Date.now();
  const hit = resultCache.get(key);
  if (hit && now - hit.at < RESULT_TTL_MS) return { ...hit.data, cached: true };
  const data = await buildSessionCost({ ...options, rounds, now });
  resultCache.set(key, { at: now, data });
  if (resultCache.size > RESULT_CACHE_MAX) {
    const oldest = resultCache.keys().next().value;
    resultCache.delete(oldest);
  }
  return data;
}

module.exports = {
  buildSessionCost, buildSessionCostCached, speedFromCalls, safeSessionId,
  TAIL_MIN_BYTES, TAIL_MAX_BYTES, DEFAULT_ROUNDS, RESULT_TTL_MS,
};
