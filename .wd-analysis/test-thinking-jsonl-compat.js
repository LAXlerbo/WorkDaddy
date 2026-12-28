'use strict';
/*
 * test-thinking-jsonl-compat.js —— 模型效率（T20）新版 .jsonl trace 兼容与口径守卫。
 *
 * 2026-12-25 实测发现：WorkBuddy 把 traces 从单文件 trace_*.json 换成逐行事件流
 * trace_*.jsonl（trace_start / span_start / span_end / trace_update / trace_end），
 * 旧实现只认 .json 且整文件 JSON.parse，导致本机 114 个 trace 全部被忽略，
 * 「模型效率」退化成只剩输出列的表。本套件用沙箱 fixture 守住修复后的行为。
 *
 * 跑法：node .wd-analysis/test-thinking-jsonl-compat.js
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '..');
const thinking = require(path.join(ROOT, 'scripts', 'thinking-stats.js'));

const SANDBOX = fs.mkdtempSync(path.join(os.tmpdir(), 'wbs-t20-jsonl-'));
process.on('exit', () => { try { fs.rmSync(SANDBOX, { recursive: true, force: true }); } catch (_) {} });

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();
const tAgo = (days) => NOW - days * DAY;
const iso = (ms) => new Date(ms).toISOString();
let pass = 0;
function ok(cond, label, extra) {
  if (cond) { pass += 1; console.log('  ok   ' + label); }
  else {
    console.log('  FAIL ' + label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
    process.exitCode = 1;
  }
}
function eq(actual, expected, label) { ok(actual === expected, label, { actual, expected }); }
function near(actual, expected, label) {
  ok(typeof actual === 'number' && Math.abs(actual - expected) < 1e-6, label, { actual, expected });
}

let seq = 0;
function mkRoot() {
  const dir = path.join(SANDBOX, 'root-' + (++seq));
  fs.mkdirSync(path.join(dir, 'traces', 'p1'), { recursive: true });
  return dir;
}
function writeJsonl(root, name, events) {
  const file = path.join(root, 'traces', 'p1', name);
  fs.writeFileSync(file, events.map((e) => JSON.stringify(e)).join('\n') + '\n');
  return file;
}
function buildEvents(opts) {
  const base = tAgo(opts.daysAgo === undefined ? 2 : opts.daysAgo);
  const events = [{
    type: 'trace_start',
    trace: {
      traceId: opts.traceId || 'trace_x',
      agent: { kind: 'main', name: 'cli', sessionId: opts.sessionId || 'sess_1' },
      startedAt: iso(base),
      status: 'running',
      spanCount: 0,
      totalTokens: 0,
      metadata: {},
      // 故意放一个很大的尾字段，验证只读 64 KB 头也能判定窗口
      padding: 'x'.repeat(opts.padding || 0),
    },
  }];
  (opts.spans || []).forEach((span, index) => {
    const s = base + (span.at || 0);
    const e = s + span.duration;
    const spanObj = {
      traceId: opts.traceId || 'trace_x',
      spanId: 'span_' + index,
      type: 'generation',
      startedAt: iso(s),
      endedAt: iso(e),
      duration: span.duration,
      status: 'ok',
      model: span.model || '',
    };
    events.push({ type: 'span_start', span: { spanId: 'span_' + index, type: 'generation', startedAt: iso(s) } });
    events.push({ type: 'span_end', span: spanObj });
  });
  const endTrace = {
    traceId: opts.traceId || 'trace_x',
    sessionId: opts.sessionId || 'sess_1',
    endedAt: iso(base + (opts.runMs || 1000)),
    duration: opts.runMs || 1000,
    status: 'ok',
    spanCount: (opts.spans || []).length,
    totalTokens: 1000,
  };
  if (opts.models) {
    endTrace.modelInfo = { models: opts.models, totalInputTokens: 500, totalOutputTokens: 500, callCount: 1 };
  }
  events.push({ type: 'trace_end', trace: endTrace });
  return events;
}

console.log('==== [1] .jsonl 发现与流式解析 ====');
{
  const root = mkRoot();
  const file = writeJsonl(root, 'trace_j1.jsonl', buildEvents({
    traceId: 'trace_j1', sessionId: 'sess_j1', runMs: 5000,
    spans: [{ at: 100, duration: 3000, model: 'hy4flash-free' }, { at: 3200, duration: 1500, model: '' }],
  }));
  const mixed = path.join(SANDBOX, 'mixed');
  const traceDir = path.join(mixed,'traces','123');
  fs.mkdirSync(traceDir,{recursive:true});
  const fixtures = ['trace_1.json','trace_2.json','trace_3.json','trace_4.jsonl','trace_5.json','other.json'];
  fixtures.forEach((name,index)=>{
    const file = path.join(traceDir,name);
    fs.writeFileSync(file,'{}');
    const time = new Date(Date.now() - (fixtures.length-index)*60000);
    fs.utimesSync(file,time,time);
  });
  const limited = thinking.listTraceFiles(mixed,{maxFiles:2}).map(file=>path.basename(file));
  ok(limited.join(',')==='trace_5.json,trace_4.jsonl','混合格式按时间统一截断，不受旧记录或无关文件占位');
  ok(thinking.listTraceFiles(mixed,{maxFiles:1})[0].endsWith('trace_5.json'),'同一格式超过上限仍保留最新记录');
  const files = thinking.listTraceFiles(root);
  eq(files.length, 1, 'J1 listTraceFiles 同时发现 .jsonl');
  eq(files[0], file, 'J2 返回正确路径');
  const parsed = thinking.readTraceJsonl(file, fs.statSync(file).size);
  eq(parsed.agg.genSpans, 2, 'J3 解析出全部 generation span');
  eq(parsed.agg.genMs, 4500, 'J4 时长求和正确');
  eq(parsed.meta.sessionId, 'sess_j1', 'J5 从 trace_end 取到 sessionId');
  eq(parsed.meta.runMs, 5000, 'J6 整轮耗时取 trace.duration');
  eq(parsed.agg.spanModels.length, 2, 'J7 保留逐 span 的模型与时间信息');
  eq(parsed.agg.spanModels[0].model, 'hy4flash-free', 'J8 span 自带 model 被保留');
}

console.log('==== [2] 归属、窗口与缓存 ====');
{
  const root = mkRoot();
  // span 自带 model，trace_end.modelInfo 列了多个模型 ⇒ 逐 span 精确归属，不整条判歧义
  writeJsonl(root, 'trace_j2.jsonl', buildEvents({
    traceId: 'trace_j2', models: ['alpha', 'beta'], runMs: 5000,
    spans: [{ at: 0, duration: 2000, model: 'alpha' }, { at: 2100, duration: 3000, model: 'beta' }],
  }));
  // 窗口外的大文件：只读 64 KB 头即可跳过
  writeJsonl(root, 'trace_old.jsonl', buildEvents({
    traceId: 'trace_old', daysAgo: 40, padding: 200000,
    spans: [{ at: 0, duration: 9999, model: 'alpha' }],
  }));
  const stats = thinking.buildThinkingStats({
    root, days: 7, now: NOW, callPoints: [],
    models: [{ model: 'alpha', output: 2000, calls: 2 }, { model: 'beta', output: 3000, calls: 3 }],
    creditByModel: { alpha: { credit: 2, count: 2 }, beta: { credit: 3, count: 3 } },
  });
  eq(stats.files.headOnly, 1, 'J9 窗口外 .jsonl 只读 64 KB 头');
  eq(stats.files.full, 1, 'J10 窗口内 .jsonl 读全文');
  eq(stats.attribution.bySpanModel.spans, 2, 'J11 span 自带 model 走精确归属');
  eq(stats.attribution.bySpanModel.ms, 5000, 'J12 精确归属时长 = 两条 span 之和');
  eq(stats.attribution.ambiguous.ms, 0, 'J13 逐 span 有 model 时不误判歧义');
  const alpha = stats.models.find((r) => r.model === 'alpha');
  const beta = stats.models.find((r) => r.model === 'beta');
  eq(alpha.thinkingSec, 2, 'J14 alpha 思考秒数精确');
  eq(beta.thinkingSec, 3, 'J15 beta 思考秒数精确');
  eq(alpha.tokPerSec, null, 'J16 无同源逐调用耗时时 tok/s 留空，不再用 traces 秒数除全量输出');
  const timed = thinking.buildThinkingStats({
    root, days: 7, now: NOW, callPoints: [],
    models: [{ model: 'alpha', output: 2000, calls: 2 }, { model: 'beta', output: 3000, calls: 3 }],
    creditByModel: { alpha: { credit: 2, count: 2 }, beta: { credit: 3, count: 3 } },
    callTiming: {
      alpha: { key: 'alpha', output: 2000, durationMs: 4000, ttftMs: 1000, calls: 2, replyCached: 0, replyInput: 0, allCached: 0, allInput: 0, replyCalls: 0 },
      beta: { key: 'beta', output: 3000, durationMs: 6000, ttftMs: 1500, calls: 3, replyCached: 0, replyInput: 0, allCached: 0, allInput: 0, replyCalls: 0 },
    },
  });
  near(timed.models.find((r) => r.model === 'alpha').tokPerSec, 500, 'J17 alpha 同源 tok/s = 输出 ÷ 调用总耗时');
  near(timed.models.find((r) => r.model === 'beta').tokPerSec, 500, 'J17b beta 同源 tok/s');
  near(timed.totals.tokPerSec, 500, 'J17c 总量同源 tok/s');
  eq(stats.coverage.attributedRatio, 1, 'J18 归属率 100%');
  const second = thinking.buildThinkingStats({ root, days: 7, now: NOW, callPoints: [] });
  eq(second.files.reused, 2, 'J19 第二次按 (mtime,size) 命中缓存');
  eq(second.files.full, 0, 'J20 命中缓存不再读全文');
}

console.log('==== [3] 别名归一、无 credit 总量与结果缓存 ====');
{
  const root = mkRoot();
  writeJsonl(root, 'trace_j3.jsonl', buildEvents({
    traceId: 'trace_j3', runMs: 4000,
    spans: [{ at: 0, duration: 4000, model: 'hy4flash-free' }],
  }));
  const models = [{ model: 'hy4-flash-free', output: 4000, calls: 4 }];
  const base = { root, days: 7, now: NOW, callPoints: [], models };
  const noCredit = thinking.buildThinkingStats({ ...base, creditByModel: {} });
  eq(noCredit.models.length, 1, 'J21 trace 侧 hy4flash-free 与权威源 hy4-flash-free 归一为一行');
  eq(noCredit.models[0].model, 'hy4-flash-free', 'J22 行名采用权威源规范名');
  eq(noCredit.models[0].thinkingSec, 4, 'J23 归一后思考秒数不丢');
  eq(noCredit.totals.creditPer1kTokens, null, 'J24 全无 credit 源时总量 credit/1k 为 null（不是 0）');
  ok(noCredit.warnings.some((w) => w.includes('没有 traces') === false), 'J25 有 traces 时不误报窗口无 traces');

  const withCredit = thinking.buildThinkingStats({ ...base, creditByModel: { 'hy4-flash-free': { credit: 2, count: 4 } } });
  near(withCredit.totals.creditPer1kTokens, 0.5, 'J26 权威源有 credit 时总量 credit/1k 精确');
  near(withCredit.models[0].creditPerTrace, 2, 'J27 每次积分精确');

  const keyA = thinking.buildThinkingStatsCached({ ...base, now: NOW, creditByModel: {} });
  const keyB = thinking.buildThinkingStatsCached({ ...base, now: NOW + 1000, creditByModel: { 'hy4-flash-free': { credit: 2, count: 4 } } });
  ok(keyB.totals.credit === 2 && keyB.cached !== true, 'J28 creditByModel 变化使结果缓存立即失效', { credit: keyB.totals.credit, cached: keyB.cached });
  const fresh = thinking.buildThinkingStatsCached({ ...base, now: NOW + 2000, ignoreCache: true, creditByModel: {} });
  ok(fresh.cached !== true, 'J29 ignoreCache 不复用结果缓存');
}
{
  const root = mkRoot();
  const empty = thinking.buildThinkingStats({ root, days: 7, now: NOW, callPoints: [], models: [{ model: 'x', output: 100, calls: 1 }] });
  ok(empty.warnings[0] && empty.warnings[0].includes('没有 traces 记录'), 'J30 窗口内没有 traces 时显式告警，不静默留空');
}

console.log('');
console.log('==== test-thinking-jsonl-compat: ' + pass + ' passed, ' + (process.exitCode ? 'failed' : '0 failed') + ' ====');
