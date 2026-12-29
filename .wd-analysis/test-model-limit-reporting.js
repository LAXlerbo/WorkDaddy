'use strict';
/**
 * 模型限流徽标上报链路守卫（2026-12-29）：
 *  ① 码表单一真源：renderer AUTO_CONTINUE_QUOTA_CODES === daemon MODEL_LIMIT_CODES
 *  ② 6000/140xx 也作为「模型限制」上报，但不改 rateLimited 的自动续跑语义
 *  ③ 横幅复核通过时 daemon 兜底落记录（不依赖 React fiber），横幅未命中/无模型/未知账号不造记录
 */
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
let pass = 0;
function ok(name, cond, extra) { assert.ok(cond, name + (extra !== undefined ? ' → ' + JSON.stringify(extra) : '')); pass++; console.log('  ok  ' + name); }
const prelude = read('panel-src/js/00-prelude.js');
const theme = read('panel-src/js/08-theme-customization.js');
const inject = read('scripts/inject.js');
const daemon = read('scripts/daemon.js');
const store = read('scripts/credit-usage-store.js');
const storeCodes = (/const MODEL_LIMIT_CODES = \[([^\]]+)\]/.exec(store) || [, ''])[1].split(',').map((x) => Number(x.trim())).filter(Number.isFinite).sort((a, b) => a - b);
const rendererCodes = Object.keys((/var AUTO_CONTINUE_QUOTA_CODES = \{([^}]+)\}/.exec(prelude) || [, ''])[1]
  .split(',').reduce((o, kv) => { const [k, v] = kv.split(':').map((x) => x && x.trim()); if (k && v === 'true') o[k] = 1; return o; }, {}))
  .map(Number).sort((a, b) => a - b);
ok('renderer 与 daemon 的限流码表完全一致', JSON.stringify(storeCodes) === JSON.stringify(rendererCodes), { storeCodes, rendererCodes });
ok('码表覆盖 6000（用量限制）/6004（频率）与 140xx 额度码', [6000, 6004, 14012, 14014, 14018, 14019].every((c) => storeCodes.includes(c)));
ok('normalizeAutoContinueError 新增 modelLimit 且不动 rateLimited 判据', /modelLimit: AUTO_CONTINUE_QUOTA_CODES\[code\] === true/.test(prelude) && prelude.includes('var rateLimited = code === 6004 || statusCode === 429'));
ok('acControllerSnapshot 透出 modelLimit', /modelLimit: !!\(normalizedError && normalizedError\.modelLimit\)/.test(theme));
ok('acRecordModelRateLimit 按 modelLimit 或 rateLimited 上报', /if \(!snapshot \|\| !\(snapshot\.rateLimited \|\| snapshot\.modelLimit\)\) return;/.test(theme));
ok('reasonCode 不编造：白名单内用真实码，仅正则命中时回落 6004', /reasonCode: AUTO_CONTINUE_QUOTA_CODES\[code\] === true \? code : \(snapshot\.rateLimited \? 6004 : null\)/.test(theme));
ok('inject.js 已由 panel-src 重建并包含新逻辑', inject.includes('modelLimit: AUTO_CONTINUE_QUOTA_CODES[code] === true') && inject.includes('!(snapshot.rateLimited || snapshot.modelLimit)'));
ok('daemon 码表取单一真源 CREDIT_USAGE_STORE.MODEL_LIMIT_CODES', /const MODEL_LIMIT_REPORT_CODES = CREDIT_USAGE_STORE\.MODEL_LIMIT_CODES;/.test(daemon));
ok('/api/model-rate-limit 仍按同一码表校验', /const RATE_LIMIT_CODES = CREDIT_USAGE_STORE\.MODEL_LIMIT_CODES;/.test(daemon));
ok('横幅兜底函数存在且只在 hit=true 时落库', /async function recordModelRateLimitFromBanner\(/.test(daemon) && /if \(!banner \|\| banner\.hit !== true\) \{/.test(daemon));
ok('兜底走 structuredError.observationFrom（不重写文案/解封时间解析）', /const observation = structuredError\.observationFrom\(null, \{ hits \}\)/.test(daemon));
ok('读不到模型不造 unknown-model；解封时间只取解析结果', daemon.includes('读不到模型就不编造 unknown-model') && daemon.includes('if (!modelId ||') && daemon.includes('Number.isSafeInteger(observation.resetAt)'));
const tStart = daemon.indexOf("if (req.method === 'POST' && p === '/api/limit-failover/trigger')");
const tBlock = daemon.slice(tStart, daemon.indexOf('  // 面板手动入口', tStart));
const iHit = tBlock.indexOf('if (!banner || !banner.hit)');
const iFallback = tBlock.indexOf('recordModelRateLimitFromBanner(banner)');
const iRun = tBlock.indexOf('const run = startAutomationRun');
ok('trigger 顺序：横幅复核 → 兜底落记录 → 启动续跑任务', iHit > 0 && iFallback > iHit && iRun > iFallback, { iHit, iFallback, iRun });
ok('兜底是异步且失败不影响触发', /recordModelRateLimitFromBanner\(banner\)\.catch/.test(tBlock));
// 行为级：切片运行真实兜底函数
function sliceFn(src, sig) {
  const a = src.indexOf(sig);
  if (a < 0) throw new Error('missing ' + sig);
  let depth = 0, seen = false;
  for (let i = a; i < src.length; i++) {
    if (src[i] === '{') { depth++; seen = true; }
    else if (src[i] === '}') { depth--; if (seen && depth === 0) return src.slice(a, i + 1); }
  }
  throw new Error('unclosed ' + sig);
}
const fnSrc = sliceFn(daemon, 'async function recordModelRateLimitFromBanner(');
const future = Date.now() + 3600000;
const saved = [];
const makeCtx = (opts = {}) => ({
  CREDIT_USAGE_STORE: { MODEL_LIMIT_CODES: storeCodes, saveModelRateLimit: async (r) => { saved.push(r); } },
  MODEL_LIMIT_REPORT_CODES: storeCodes,
  structuredError: { observationFrom: () => ({ text: opts.text || 'bizCode=6000 已达今日上限', resetAt: opts.resetAt === undefined ? future : opts.resetAt, modelId: '' }) },
  currentAccount: () => opts.uid === false ? null : { uid: 'c8811f54' },
  listAccounts: () => [{ uid: 'c8811f54' }],
  DATA_DIR: '/tmp/wd',
  readLiveModel: async () => opts.noModel ? { ok: false } : { ok: true, model: 'hy4' },
  log: () => {}, Date, Number, String, RegExp, Array, Object, lastLimitBannerSig: '', runCdpExpression: async () => true,
});
async function run(opts) { const c = makeCtx(opts); const fn = new Function(...Object.keys(c), fnSrc + '\nreturn recordModelRateLimitFromBanner;')(...Object.values(c)); return fn(opts.banner === undefined ? { hit: true, hits: [{ text: '6000 已达今日上限' }] } : opts.banner); }
(async () => {
  await run({});
  ok('横幅命中 + 有模型：按真实业务码 6000 落记录并带解封时间', saved.length === 1 && saved[0].reasonCode === 6000 && saved[0].modelId === 'hy4' && saved[0].resetAt === future && saved[0].source === 'limit-banner', saved[0]);
  await run({ text: '请求过于频繁，暂无业务码', resetAt: null });
  ok('文案无白名单业务码时 reasonCode 保持 null、时间未知不编造', saved.length === 2 && saved[1].reasonCode === null && saved[1].resetAt === null);
  await run({ banner: { hit: false, hits: [] } });
  await run({ noModel: true });
  await run({ uid: false });
  ok('横幅未命中 / 读不到模型 / 未知账号：一律不落记录', saved.length === 2, saved.length);
  // ===== 消息流限流文本兜底（Windows 5.13.2+ assistant 消息） =====
  const lf = read('scripts/limit-failover.js');
  ok('消息流探针与选择器已导出且独立于横幅探针',
    lf.includes('const LIMIT_MESSAGE_SELECTORS') && lf.includes('function limitMessageProbeExpression()') &&
    lf.includes('LIMIT_MESSAGE_SELECTORS,') && lf.includes('limitMessageProbeExpression,') &&
    lf.includes("'[data-assistant-content] [data-markdown-content]'"),
  'LIMIT_MESSAGE_SELECTORS export');
  ok('消息流探针用锚定严格模板、横幅探针仍用泛化文案正则',
    lf.includes("var pat=' + String(LIMIT_MESSAGE_STRICT_PATTERN)") &&
    lf.includes('LIMIT_MESSAGE_STRICT_PATTERN = /') &&
    lf.includes("var pat=' + String(LIMIT_TEXT_PATTERN)") && lf.includes('function limitBannerProbeExpression()'));
  ok('消息流探针排除代码/引用块并限长 300', lf.includes('code,pre,.cr-inline-code') && lf.includes('txt.length>300'));
  ok('弹窗选择器覆盖官方限流浮层与积分不足浮层',
    lf.includes("'[data-testid=\"rate-limit-info-banner\"]'") && lf.includes("'.rate-limit-info-banner'") && lf.includes("'.credits-insufficient-bar'"));
  const strict = (new Function('return ' + (/const LIMIT_MESSAGE_STRICT_PATTERN = (\/[^\n]+\/);/.exec(lf) || [, ''])[1]))();
  ok('严格模板命中官方 displayMsg / i18n 限流文案',
    strict.test('当前使用量已超出频率限制，可在2026-12-29 22:46:44重置后使用。您可先切换至其他模型。') &&
    strict.test('您使用 hy4.1-flash-paid 模型的用量已超出频率限制，可在2026-12-29 22:46:44重置后继续使用。') &&
    strict.test('您的使用量将在 2026-12-29 22:46:44 重置。请稍后再试，或切换到其他模型继续使用') &&
    strict.test('使用量超过当前模型的频率限制'));
  ok('严格模板拒绝讨论限流的对话正文（防止自触发误报）',
    !strict.test('真实现场已定位并修复，徽标链路现在能自动捕获你刚才那种限流；抓到的页面原文是：<p>当前使用量已超出频率限制，可在2026-12-29 22:46:44重置后使用。</p>') &&
    !strict.test('为什么刚才出了限流却没徽标') &&
    !strict.test('检查模型限流相关内容，Windows版本没有获取到相关信息'));
  ok('daemon 接线：readLimitMessage + 模型兜底 + cdpLoop 调用',
    daemon.includes('function readLimitMessage()') && daemon.includes('function readRecentSessionModelId()') &&
    daemon.includes('async function recordModelRateLimitFromMessage(') &&
    daemon.includes('readLimitMessage().then((probe) => recordModelRateLimitFromMessage(probe))'));
  ok('daemon 接线：cdpLoop 周期轮询弹窗/横幅探针且同一弹窗去重',
    daemon.includes('readLimitBanner().then((banner) => recordModelRateLimitFromBanner(banner))') &&
    daemon.includes('let lastLimitBannerSig =') && daemon.includes('if (sig === lastLimitBannerSig) return null;'));
  ok('runtimeCompat 覆盖消息流与弹窗轮询能力',
    daemon.includes("limitMessage: self.includes('async function recordModelRateLimitFromMessage(')") &&
    daemon.includes('limitPopupPoll: self.includes('));
  const msgFn = sliceFn(daemon, "async function recordModelRateLimitFromMessage(");
  // 解封时间必须动态取未来：写死过去时刻会被「resetAt 已过期」过滤，导致时间敏感误报。
  const futureLocal = new Date(Date.now() + 3600000);
  const pad2 = (n) => String(n).padStart(2, '0');
  const futureWall = `${futureLocal.getFullYear()}-${pad2(futureLocal.getMonth() + 1)}-${pad2(futureLocal.getDate())} ${pad2(futureLocal.getHours())}:${pad2(futureLocal.getMinutes())}:${pad2(futureLocal.getSeconds())}`;
  const realText = `当前使用量已超出频率限制，可在${futureWall}重置后使用。您可先切换至其他模型。`;
  const expectedResetAt = Date.parse(futureWall.replace(' ', 'T'));
  const msgSaved = [];
  let lastLimitMessageSig = "";
  const c2 = {
    MODEL_LIMIT_REPORT_CODES: storeCodes,
    structuredError: { observationFrom: () => ({ text: realText, resetAt: expectedResetAt, modelId: '' }) },
    readLiveModel: async () => ({ ok: false }),
    readRecentSessionModelId: () => 'hy4.1-flash-paid',
    currentAccount: () => ({ uid: 'c8811f54' }),
    listAccounts: () => [{ uid: 'c8811f54' }], DATA_DIR: '/tmp/wd',
    CREDIT_USAGE_STORE: { saveModelRateLimit: async (r) => { msgSaved.push(r); } },
    log: () => {}, Date, Number, String, RegExp, Array, Object, lastLimitBannerSig: '', lastLimitMessageSig: '', runCdpExpression: async () => true,
  };
  const fnMsg = new Function(...Object.keys(c2), msgFn + "\nreturn recordModelRateLimitFromMessage;")(...Object.values(c2));
  const r1 = await fnMsg({ hit: true, hits: [{ sel: ".cr-agent__content", text: realText }] });
  ok('真实限流文案 + jsonl 模型兜底：落库带解封时间、source=limit-message、不编造 code',
    msgSaved.length === 1 && r1.modelId === 'hy4.1-flash-paid' && r1.resetAt === expectedResetAt &&
    r1.reasonCode === null && msgSaved[0].source === 'limit-message' && msgSaved[0].resetAt === expectedResetAt,
    r1);
  await fnMsg({ hit: true, hits: [{ sel: ".cr-agent__content", text: realText }] });
  await fnMsg({ hit: false, hits: [] });
  ok('同一条限流文案去重、无命中不重复落库', msgSaved.length === 1);
  // ===== 行为级：用官方 DOM 夹具验证弹窗探针与消息流探针 =====
  const lfMod = require(path.join(ROOT, 'scripts/limit-failover.js'));
  function el(tag, cls, text, attrs, parent) {
    const classes = new Set(String(cls || '').split(/\s+/).filter(Boolean));
    const ownText = text || '';
    const node = {
      tag: String(tag).toUpperCase(), attrs: attrs || {}, children: [], parent: parent || null,
      get innerText() { return ownText || node.children.map((c) => c.innerText).join(' '); },
      classList: { contains: (c) => classes.has(c) },
      getBoundingClientRect: () => ({ width: 320, height: 60 }),
      appendChild(child) { child.parent = node; node.children.push(child); return child; },
      closest(sel) {
        let cur = node;
        while (cur) { if (cur.matches(sel)) return cur; cur = cur.parent; }
        return null;
      },
      querySelector(sel) {
        const dfs = (n) => n.children.some((c) => c.matches(sel) || dfs(c));
        return dfs(node) ? true : null;
      },
      matches(sel) {
        const parts = String(sel).trim().split(/\s+/);
        const one = (n, p) => {
          const mClass = /^\.([A-Za-z0-9_-]+)$/.exec(p);
          const mAttr = /^\[([A-Za-z0-9_-]+)(?:="([^"]*)")?\]$/.exec(p);
          if (mClass) return n.classList.contains(mClass[1]);
          if (mAttr) return Object.prototype.hasOwnProperty.call(n.attrs, mAttr[1]) && (mAttr[2] === undefined || n.attrs[mAttr[1]] === mAttr[2]);
          return n.tag === p.toUpperCase();
        };
        if (!one(node, parts[parts.length - 1])) return false;
        let cur = node.parent, idx = parts.length - 2;
        while (idx >= 0) {
          while (cur && !one(cur, parts[idx])) cur = cur.parent;
          if (!cur) return false;
          cur = cur.parent; idx--;
        }
        return true;
      },
    };
    if (parent) parent.appendChild(node);
    return node;
  }
  const body = el('body', '', '', {}, null);
  const iframe = el('div', 'rate-limit-info-banner', '', { 'data-testid': 'rate-limit-info-banner', role: 'status' }, body);
  const bar = el('div', 'credits-insufficient-bar credits-insufficient-bar--stacked', '', {}, iframe);
  el('span', 'credits-insufficient-bar-text', realText, {}, bar);
  el('div', 'cb-input-banner cb-input-banner--error', '请求过于频繁', {}, body);
  const agent = el('div', 'cr-agent__content', '', { 'data-assistant-content': '' }, body);
  const md = el('div', 'cr-markdown', realText, { 'data-markdown-content': '' }, agent);
  const discussion = el('div', 'cr-agent__content', '', { 'data-assistant-content': '' }, body);
  const dmd = el('div', 'cr-markdown', '真实现场已定位并修复，原文是：<p>' + realText + '</p>', { 'data-markdown-content': '' }, discussion);
  el('code', 'cr-inline-code', '<p>' + realText + '</p>', {}, dmd);
  const document = { querySelectorAll: (sel) => { const out = []; const dfs = (n) => { if (n !== body && n.matches(sel)) out.push(n); n.children.forEach(dfs); }; dfs(body); return out; } };
  const evalProbe = (expr) => (new Function('document', 'return ' + expr))(document);
  const popupProbe = evalProbe(lfMod.limitBannerProbeExpression());
  ok('官方弹窗 DOM 夹具：rate-limit-info-banner + credits-insufficient-bar + cb-input-banner 均命中',
    popupProbe.ok && popupProbe.hit && popupProbe.hits.some((h) => h.sel === '[data-testid="rate-limit-info-banner"]') &&
    popupProbe.hits.some((h) => h.sel === '.credits-insufficient-bar') &&
    popupProbe.hits.some((h) => h.sel === '.cb-input-banner--error'), popupProbe);
  const msgProbe = evalProbe(lfMod.limitMessageProbeExpression());
  ok('消息流探针只命中官方限流 assistant 文本、不命中讨论正文与代码块',
    msgProbe.ok && msgProbe.hit && msgProbe.hits.length > 0 &&
    msgProbe.hits.every((h) => h.text === realText), msgProbe);
  console.log(`\nmodel-limit-reporting: ${pass} passed, 0 failed`);
})().catch((e) => { console.error(e); process.exit(1); });