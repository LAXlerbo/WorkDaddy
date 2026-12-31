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
    eq(eps.length, 3, 'M3 models.json 全部有效模型都进入候选（同一网关不同模型也不合并，跳过无 key）');
    eq(eps[0].base, 'https://bad.example/v1', 'M4 候选顺序与配置一致');
    eq(eps[1].model, 'good-flash', 'M5 第二个候选保留自己的模型名');
    eq(eps[2].model, 'dup-flash', 'M5a 同一网关下的第二个模型保留为独立回退候选');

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

    // 6b) 同一网关挂多个模型：前一个失败后回退到同网关的另一个模型
    fs.writeFileSync(modelsPath, JSON.stringify([
      { id: 'host-a', url: 'https://same.example/v1/chat/completions', apiKey: 'ka' },
      { id: 'host-b', url: 'https://same.example/v1/chat/completions', apiKey: 'kb' },
    ]));
    ck._internal.saveConf({ factBaseUrl: '', factApiKey: '' }, true);
    const sameEps = ck.resolveFactEndpoints();
    eq(sameEps.length, 2, 'M20a 同一网关的不同模型都保留为候选');
    const seenModels = [];
    global.fetch = async (url, init) => {
      let payload = {};
      try { payload = JSON.parse(init.body || '{}'); } catch (_) {}
      seenModels.push(payload.model);
      if (payload.model === 'host-a') return { ok: false, status: 401, text: async () => '{}' };
      return okResponse('[]');
    };
    f.db.prepare('DELETE FROM factq WHERE sid=?').run('design-session-A');
    const fb = await ck.extractFacts('design-session-A', { force: true, cap: 300 });
    eq(fb.ok, true, 'M20b 第一个模型失败后回退到同网关另一个模型');
    ok(seenModels.join(',') === 'host-a,host-b', 'M20c 回退请求按 models.json 顺序尝试不同模型', seenModels);

    // 7) 5.6+ models.json 的 apiKey 是 $wbEncrypted 信封：必须先解密再请求，不能带 "[object Object]"
    const lib = require('../scripts/lib.js');
    const origDecrypt = lib.wdCompatDecryptAuthJson;
    let decryptCalls = 0;
    lib.wdCompatDecryptAuthJson = (j) => {
      decryptCalls++;
      const arr = Array.isArray(j) ? j : (j && Array.isArray(j.models) ? j.models : []);
      for (const m of arr) if (m && m.apiKey && typeof m.apiKey === 'object') m.apiKey = 'enc-key-plain';
      return j;
    };
    try {
      fs.writeFileSync(modelsPath, JSON.stringify([{
        id: 'enc-model', url: 'https://enc.example/v1/chat/completions',
        apiKey: { $wbEncrypted: 1, envelope: 'stub' },
      }]));
      ck._internal.saveConf({ factBaseUrl: '', factApiKey: '' }, true);
      const encEps = ck.resolveFactEndpoints();
      eq(encEps.length, 1, 'M21 加密凭据模型仍被识别为候选');
      eq(encEps[0].key, 'enc-key-plain', 'M22 解析端点前先解密 $wbEncrypted 形式的 apiKey');
      ok(decryptCalls >= 1, 'M23 读取 models.json 后调用了信封解密');
      f.db.prepare('DELETE FROM factq WHERE sid=?').run('design-session-A');
      let seenAuth = '';
      global.fetch = async (url, init) => { seenAuth = (init && init.headers && init.headers.authorization) || ''; return okResponse('[]'); };
      await ck.extractFacts('design-session-A', { force: true, cap: 300 });
      eq(seenAuth, 'Bearer enc-key-plain', 'M24 请求头使用解密后的明文 apiKey');
    } finally { lib.wdCompatDecryptAuthJson = origDecrypt; }

    // 8) 网关兜底保留：有 gateway/.api_key（且未明确停用）时进入候选；未配置/明确停用且无自定义模型时给出词元配置提示
    const dataDir = path.join(path.dirname(dataRoot), 'plugin');
    const gwDir = path.join(dataDir, 'gateway');
    const gwKeyFile = path.join(gwDir, '.api_key');
    const gwStateFile = path.join(gwDir, 'gateway.json');
    fs.mkdirSync(gwDir, { recursive: true });
    fs.writeFileSync(gwKeyFile, 'gateway-key-fixture');
    fs.writeFileSync(modelsPath, '[]');
    ck._internal.saveConf({ factBaseUrl: '', factApiKey: '' }, true);
    const gwEps = ck.resolveFactEndpoints();
    ok(gwEps.length === 1 && gwEps[0].src === 'gateway' && gwEps[0].base === 'http://127.0.0.1:7863/v1' &&
      gwEps[0].model === 'cn:glm-5.3-flash',
      'M25 网关兜底保留：有 gateway/.api_key 时进入候选', gwEps);

    fs.writeFileSync(gwStateFile, JSON.stringify({ installed: true, enabled: false }));
    fs.writeFileSync(modelsPath, '[]');
    const offEps = ck.resolveFactEndpoints();
    ok(offEps.length === 0, 'M25a 网关明确停用且无自定义模型时不产生候选', offEps);

    fs.unlinkSync(gwKeyFile);
    f.db.prepare('DELETE FROM factq WHERE sid=?').run('design-session-A');
    let fetchCalled = false;
    global.fetch = async () => { fetchCalled = true; return okResponse('[]'); };
    const noEps = await ck.extractFacts('design-session-A', { force: true, cap: 300 });
    eq(noEps.ok, false, 'M26 网关未配置且无自定义模型时可提炼如实失败');
    eq(noEps.why, 'no-endpoint', 'M27 无候选原因标为 no-endpoint');
    ok(String(noEps.error || '').includes('词元') && String(noEps.error || '').includes('未配置'),
      'M28 无候选返回明确可操作文案（引导到词元页配置模型）', noEps.error);
    ok(!fetchCalled, 'M29 无候选时不发出任何模型请求');
    const errRow = f.db.prepare('SELECT err FROM factq WHERE sid=?').get('design-session-A');
    ok(!!errRow && String(errRow.err).includes('未配置'), 'M30 无候选错误写入 factq，详情可看到原因');
    const noStat = ck.factStats();
    eq(noStat.modelReady, false, 'M31 factStats 报告无可用的提炼模型');

    fs.writeFileSync(modelsPath, JSON.stringify([
      { id: 'host-a', url: 'https://same.example/v1/chat/completions', apiKey: 'ka' },
      { id: 'host-b', url: 'https://same.example/v1/chat/completions', apiKey: 'kb' },
    ]));
    const readyStat = ck.factStats();
    ok(readyStat.modelReady === true && readyStat.modelName === 'host-a' && readyStat.modelCount === 2,
      'M32 配置自定义模型后 factStats 报告模型就绪与候选数', readyStat);

    fs.writeFileSync(modelsPath, '[]');
    fs.writeFileSync(gwStateFile, JSON.stringify({ installed: true, enabled: true }));
    fs.writeFileSync(gwKeyFile, 'gateway-key-fixture');
    const gwBack = ck.resolveFactEndpoints();
    ok(gwBack.length === 1 && gwBack[0].src === 'gateway', 'M33 网关启用时恢复为兜底候选', gwBack);
  } finally {
    global.fetch = origFetch;
  }
  console.log('');
  console.log('==== test-memory-extract-fallback: ' + pass + ' passed, ' + (process.exitCode ? 'failed' : '0 failed') + ' ====');
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
