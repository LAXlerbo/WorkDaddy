'use strict';
/*
 * test-memory-extract-fallback.js —— 记忆「提炼」端点回退与 fetch failed 诊断守卫。
 *
 * 2026-12-25 实测：本机 models.json 首条 agnes-2.0-flash（apihub.agnes-ai.com）连接超时，
 * 旧实现只取第一条且 catch 只保留 e.message='fetch failed'，导致 14 次调用全失败、
 * 0 条事实、面板只见「全库最近提炼错误：fetch failed」。本套件用沙箱 fixture 守回退与归因。
 *
 * 跑法：node .wd-analysis/test-memory-extract-fallback.js
 */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const ck = require('../scripts/ck-memory');
const { fixture } = require('./test-memory-workflows');

let pass = 0;
function ok(cond, label, extra) {
  if (cond) { pass += 1; console.log('  ok   ' + label); }
  else {
    console.log('  FAIL ' + label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
    process.exitCode = 1;
  }
}
function eq(actual, expected, label) { ok(actual === expected, label, { actual, expected }); }

const fetchFail = (code) => Object.assign(new Error('fetch failed'), {
  name: 'TypeError',
  cause: Object.assign(new Error(code), { code }),
});
const okResponse = (content) => ({ ok: true, text: async () => JSON.stringify({ choices: [{ message: { content } }] }) });

async function main() {
  const f = fixture();
  const dataRoot = path.join(path.dirname(path.dirname(path.dirname(ck._internal.dbFile()))), 'host');
  const origFetch = global.fetch;
  try {
    // 1) 显式配置保持单候选，不擅自回退（用户明确指定端点）
    ck._internal.saveConf({ factBaseUrl: 'https://pinned.example/v1', factApiKey: 'k' }, true);
    const pinned = ck.resolveFactEndpoints();
    eq(pinned.length, 1, 'M1 显式配置只给一个候选');
    eq(pinned[0].base, 'https://pinned.example/v1', 'M2 显式配置地址不变');

    // 2) 无显式配置时，按 models.json 顺序给出全部可用候选
    const modelsPath = path.join(dataRoot, 'models.json');
    fs.writeFileSync(modelsPath, JSON.stringify([
      { id: 'bad-flash', url: 'https://bad.example/v1/chat/completions', apiKey: 'k1' },
      { id: 'good-flash', url: 'https://good.example/v1/chat/completions', apiKey: 'k2' },
      { id: 'dup-flash', url: 'https://bad.example/v1/chat/completions', apiKey: 'k1' },
      { id: 'no-key', url: 'https://nokey.example/v1/chat/completions' },
    ]));
    ck._internal.saveConf({ factBaseUrl: '', factApiKey: '' }, true);
    const eps = ck.resolveFactEndpoints();
    eq(eps.length, 2, 'M3 models.json 的全部有效端点都进入候选列表（去重、跳过无 key）');
    eq(eps[0].base, 'https://bad.example/v1', 'M4 候选顺序与配置一致');
    eq(eps[1].model, 'good-flash', 'M5 第二个候选保留自己的模型名');

    // 3) callFactModel 暴露底层 cause，不再只是一句 fetch failed
    global.fetch = async () => { throw fetchFail('UND_ERR_CONNECT_TIMEOUT'); };
    const single = await ck.callFactModel(eps[0], 'probe', { timeoutMs: 1000 });
    eq(single.ok, false, 'M6 网络失败如实返回失败');
    ok(String(single.why).includes('UND_ERR_CONNECT_TIMEOUT'), 'M7 fetch failed 带出底层错误码', single.why);

    // 4) 提炼：首端点超时 → 自动回退到第二个端点并成功
    const hosts = [];
    global.fetch = async (url) => {
      hosts.push(url);
      if (url.startsWith('https://bad.example/')) throw fetchFail('UND_ERR_CONNECT_TIMEOUT');
      return okResponse('[]');
    };
    const rec = await ck.extractFacts('design-session-A', { force: true, cap: 300 });
    eq(rec.ok, true, 'M8 第一端点超时后回退成功');
    eq(hosts.length, 2, 'M9 实际请求了两个端点');
    ok(hosts[0].startsWith('https://bad.example/') && hosts[1].startsWith('https://good.example/'), 'M10 请求顺序正确');
    eq(rec.attempts.length, 2, 'M11 返回每次尝试的明细');
    eq(rec.attempts[0].ok, false, 'M12 首端点标记为失败');
    eq(rec.attempts[1].ok, true, 'M13 次端点标记为成功');
    eq(ck.orderedFactEndpoints()[0].base, 'https://good.example/v1', 'M13a 失败端点短时降权，下一轮优先用可用端点');

    // 5) 全部失败时汇总原因与主机名，不静默
    f.db.prepare('DELETE FROM factq WHERE sid=?').run('design-session-A');
    global.fetch = async () => { throw fetchFail('UND_ERR_CONNECT_TIMEOUT'); };
    const allFail = await ck.extractFacts('design-session-A', { force: true, cap: 300 });
    eq(allFail.ok, false, 'M14 全端点失败时如实失败');
    ok(String(allFail.why).includes('全部端点失败'), 'M15 错误文案说明已尝试全部端点', allFail.why);
    ok(String(allFail.why).includes('bad.example') && String(allFail.why).includes('good.example'), 'M16 汇总包含各端点主机', allFail.why);
    ok(String(allFail.why).includes('UND_ERR_CONNECT_TIMEOUT'), 'M17 汇总保留底层原因', allFail.why);
    ok(!String(allFail.why).includes('k1') && !String(allFail.why).includes('k2'), 'M18 错误文案不泄露 apiKey');

    // 6) reasoning-ate-all 属于预算/提示词问题，不换端点白试
    f.db.prepare('DELETE FROM factq WHERE sid=?').run('design-session-A');
    global.fetch = async () => okResponse('[]');
    const hard = ck.callFactModel(eps[0], 'probe', { timeoutMs: 1000 });
    assert.ok(hard instanceof Promise);
    global.fetch = async () => ({
      ok: true,
      text: async () => JSON.stringify({ choices: [{ finish_reason: 'length', message: { content: '' } }], usage: { completion_tokens_details: { reasoning_tokens: 4096 } } }),
    });
    const ate = await ck.extractFacts('design-session-A', { force: true, cap: 300 });
    eq(ate.ok, false, 'M19 思考吃光预算如实失败');
    eq(ate.attempts.length, 1, 'M20 reasoning-ate-all 不盲目换端点重试');
  } finally {
    global.fetch = origFetch;
  }
  console.log('');
  console.log('==== test-memory-extract-fallback: ' + pass + ' passed, ' + (process.exitCode ? 'failed' : '0 failed') + ' ====');
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
