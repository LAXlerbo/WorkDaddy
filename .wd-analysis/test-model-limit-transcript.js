'use strict';
/**
 * 原生会话转录限流回填守卫（结构化错误 + 六码表 + 「宁缺勿猜」）：
 *  ① 官方 providerData.error.code 6004/6000 + 本分支 140xx 均识别，非法码不入库
 *  ② requestModelId / conversationRequestId 绑定真实模型，读不到模型绝不编造
 *  ③ originSessionId 校验 + 非当前账号只认 verified 主转录，阻止同步副本跨账号泄漏
 *  ④ 文件 mtime/size 缓存 + 签名去重 + 有界尾部读取
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const mt = require('../scripts/model-limit-transcript.js');
const daemon = fs.readFileSync(path.join(__dirname, '../scripts/daemon.js'), 'utf8').replace(/\r\n/g, '\n');
let pass = 0;
function ok(name, cond, extra) { assert.ok(cond, name + (extra !== undefined ? ' → ' + JSON.stringify(extra) : '')); pass++; console.log('  ok  ' + name); }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-limit-transcript-'));
const sid = '11111111-2222-3333-4444-555555555555';
const origin = sid;
const file = path.join(tmp, sid + '.jsonl');
const now = Date.now();
const ts = (offset) => now - offset;
const line = (obj) => JSON.stringify(obj);
const rec = (type, provider, timestamp) => line({ type, timestamp, providerData: provider });
const modelLine = (rid, modelId) => rec('message', { conversationRequestId: rid, requestModelId: modelId, model: modelId.split('-paid')[0] }, ts(90000));
const errLine = (code, message, cid, rid, at) => rec('message', {
  conversationRequestId: cid,
  error: { code, message, requestID: rid, status: 429 },
}, at || ts(1000));
// 解封时间用动态未来时刻（UTC+8 墙钟）：写死时刻过期后会被「resetAt <= now」跳过。
const futureBj = new Date(Date.now() + 2 * 3600 * 1000 + 8 * 3600 * 1000);
const p2 = (n) => String(n).padStart(2, '0');
const bjWall = `${futureBj.getUTCFullYear()}-${p2(futureBj.getUTCMonth() + 1)}-${p2(futureBj.getUTCDate())} ${p2(futureBj.getUTCHours())}:${p2(futureBj.getUTCMinutes())}:${p2(futureBj.getUTCSeconds())}`;
const resetText = '429 您的使用量已超出频率限制，将在 ' + bjWall + ' UTC+8 重置，您也可以切换其他模型继续使用。 (' + ts(1000) + '/' + origin + ')';

ok('解析带 UTC+8 偏移的官方解封时刻', mt.parseTranscriptResetAt(resetText) === Date.parse(bjWall.replace(' ', 'T') + '+08:00'));
ok('解析负偏移与本地时区文案',
  mt.parseTranscriptResetAt('将在 2026-12-29 22:46:44 UTC-5:30 重置') === Date.parse('2026-12-29T22:46:44-05:30') &&
  mt.parseTranscriptResetAt('当前使用量已超出频率限制，可在2026-12-29 22:46:44重置后使用') === Date.parse('2026-12-29T22:46:44'));
ok('originSessionId 提取', mt.originSessionIdOf(resetText) === origin);
ok('有界尾部与会话上限常量存在（16MB 覆盖长会话）', mt.TRANSCRIPT_LIMIT_TAIL_BYTES === 16 * 1024 * 1024 && mt.TRANSCRIPT_LIMIT_MAX_SESSIONS === 12 && mt.TRANSCRIPT_LIMIT_RECENT_MS === 24 * 3600 * 1000);

const cid = 'deadbeef000000000000000000000001';
const rid = 'deadbeef000000000000000000000002';
fs.writeFileSync(file, [
  modelLine(cid, 'hy4.1-flash-paid'),
  errLine(6004, resetText, cid, rid, ts(1000)),
  errLine(6000, '429 用量已达上限 (' + rid + '/' + origin + ')', cid, rid, ts(2000)),
  errLine(14018, '额度不足 (' + rid + '/' + origin + ')', cid, rid, ts(3000)),
  errLine(6001, '非限流错误 (' + rid + '/' + origin + ')', cid, rid, ts(4000)),
  errLine(6004, '跨会话错误 (' + rid + '/99999999-9999-9999-9999-999999999999)', cid, rid, ts(5000)),
].join('\n') + '\n');

const scanner = mt.createTranscriptScanner({ allowedCodes: [14012, 14014, 14018, 14019, 6000, 6004] });
const errors = scanner.readTail(file, null, sid);
ok('只读权威结构化错误：6004/6000/14018 命中，非法码/错会话/无模型均跳过',
  errors.length === 3 && errors.map((e) => e.reasonCode).join(',') === '6004,6000,14018' &&
  errors.every((e) => e.modelId === 'hy4.1-flash-paid' && e.verified === true), errors);
  const noModelFile = path.join(tmp, 'nomodel.jsonl');
  fs.writeFileSync(noModelFile, errLine(6004, resetText, cid, rid, ts(1000)) + '\n');
  ok('无模型绑定一律跳过，绝不编造 unknown-model', scanner.readTail(noModelFile, null, sid).length === 0);
  try { fs.unlinkSync(noModelFile); } catch (_) {}
  // 复刻真实现场：6004 错误行带**新的** conversationRequestId，文件里另有上一轮成功链的模型
  // （hy4std/Hy4）。lastModel 兜底会误绑，必须跳过。
  const crossChainFile = path.join(tmp, 'crosschain.jsonl');
  const previousCid = 'cafebabe000000000000000000000001';
  const rejectedCid = 'cafebabe000000000000000000000002';
  fs.writeFileSync(crossChainFile, [
    modelLine(previousCid, 'hy4std'),
    rec('message', { conversationRequestId: previousCid, requestModelId: 'hy4std', model: 'hy4', requestModelName: 'Hy4' }, ts(90000)),
    errLine(6004, resetText.replace(origin, sid), rejectedCid, rid, ts(1000)),
  ].join('\n') + '\n');
  ok('错误行所属请求链没有模型字段时，绝不拿上一轮成功链 / sessions.model 冒充被限模型',
    scanner.readTail(crossChainFile, 'hy4std', sid).length === 0);
  try { fs.unlinkSync(crossChainFile); } catch (_) {}
ok('同文件同 size+mtime 缓存命中，不重复解析', scanner.readTail(file, null, sid).length === 0);
ok('文件追加后缓存失效并解析新增错误',
  (() => {
    fs.appendFileSync(file, errLine(6004, resetText, cid, rid, ts(500)) + '\n');
    const future = new Date(Date.now() + 2000);
    fs.utimesSync(file, future, future);
    return scanner.readTail(file, null, sid).length === 4;
  })());

(async () => {
  const saved = [];
  let findFilesImpl = () => [];
  const scanner2 = mt.createTranscriptScanner({
    allowedCodes: [14012, 14014, 14018, 14019, 6000, 6004],
    findTranscriptFiles: (dataRoot, id, includeSubagents) => findFilesImpl(dataRoot, id, includeSubagents),
  });
  const ctx = {
    dataRoot: tmp,
    sqliteQuery: async () => [{ id: sid, model: 'hy4.1-flash-paid' }],
    listAccounts: () => [{ uid: 'u-main' }, { uid: 'u-other' }],
    currentAccount: () => ({ uid: 'u-main' }),
    saveModelRateLimit: async (r) => saved.push(r),
    hasModelRateLimitElsewhere: async () => false,
    log: () => {},
    now,
  };
  findFilesImpl = () => [
    { file, main: true, size: fs.statSync(file).size, mtimeMs: fs.statSync(file).mtimeMs },
    { file, main: false, size: fs.statSync(file).size, mtimeMs: fs.statSync(file).mtimeMs },
  ];
  const r1 = await scanner2.scan(ctx);
  ok('scan 落库：source=workbuddy-transcript、真实模型、真实 code 与解封时间',
    r1.length === 3 && saved.length === 3 && saved.every((s) =>
      s.source === 'workbuddy-transcript' && s.modelId === 'hy4.1-flash-paid' &&
      [6004, 6000, 14018].includes(s.reasonCode) && s.uid === 'u-main'), saved.map((s) => [s.uid, s.reasonCode]));
  ok('同签名重复扫描不落库', (await scanner2.scan(ctx)).length === 0);
  // 非当前账号：仅 verified 主转录允许归属，子代理转录不允许
  const otherFile = path.join(tmp, 'other.jsonl');
  fs.writeFileSync(otherFile, [
    modelLine(cid, 'hy4.1-flash-paid'),
    errLine(6004, resetText, cid, rid, ts(1000)),
  ].join('\n') + '\n');
  const saved2 = [];
  // 当前账号不返回文件；非当前账号只返回带 originSessionId 的主转录（verified=true）⇒ 允许归属
  findFilesImpl = (dataRoot, id, includeSubagents) => includeSubagents ? [] : [{
    file: otherFile, main: true, size: fs.statSync(otherFile).size, mtimeMs: fs.statSync(otherFile).mtimeMs,
  }];
  const ctx2 = Object.assign({}, ctx, { saveModelRateLimit: async (r) => saved2.push(r) });
  await scanner2.scan(ctx2);
  ok('非当前账号只认 verified 主转录（originSessionId 匹配）',
    saved2.length === 1 && saved2[0].uid === 'u-other' && saved2[0].reasonCode === 6004, saved2);
  // 同一文件伪装成子代理转录（main=false，无会话归属校验）⇒ 非当前账号一律拒绝
  const saved3 = [];
  scanner2.savedSignatures.clear();
  findFilesImpl = (dataRoot, id, includeSubagents) => includeSubagents ? [] : [{
    file: otherFile, main: false, size: fs.statSync(otherFile).size, mtimeMs: fs.statSync(otherFile).mtimeMs,
  }];
  await scanner2.scan(Object.assign({}, ctx, { saveModelRateLimit: async (r) => saved3.push(r) }));
  ok('非当前账号的子代理转录不得归属（防同步副本跨账号泄漏）', saved3.length === 0, saved3);
  ok('daemon 接线：require + 顶层扫描函数 + 定时器 + runtimeCompat',
    daemon.includes("require('./model-limit-transcript.js')") &&
    daemon.includes('async function scanWorkBuddyTranscriptLimits(') &&
    daemon.includes('scanWorkBuddyTranscriptLimits({ force: true })') &&
    daemon.includes("transcriptLimit: self.includes('function scanWorkBuddyTranscriptLimits(')"));
  const project = path.join(tmp, 'projects', '工作区 A.1 (local)');
  fs.mkdirSync(project, { recursive: true });
  const transcript = path.join(project, sid + '.jsonl');
  fs.writeFileSync(transcript, [modelLine(cid, 'demo'), errLine(6004, resetText.split(' (')[0], cid, rid)].join('\n'));
  const real = mt.createTranscriptScanner();
  ok('真实目录允许中文、空格和点号，会话 ID 仍严格校验',
    real.findFiles(tmp, sid, true)[0]?.file === transcript && !real.findFiles(tmp, '../' + sid, true).length);
  let checks = 0, writes = 0;
  const retryCtx = { ...ctx, listAccounts: () => [],
    hasModelRateLimitElsewhere: async () => { if (!checks++) throw new Error('lookup unavailable'); return false; },
    saveModelRateLimit: async () => { if (!writes++) throw new Error('write unavailable'); } };
  ok('查重失败不消耗转录缓存', (await real.scan(retryCtx)).length === 0 && checks === 1);
  ok('写入失败后原文件可重试且成功后不重复写入', (await real.scan(retryCtx)).length === 0 &&
    (await real.scan(retryCtx)).length === 1 && (await real.scan(retryCtx)).length === 0 && writes === 2);
  fs.unlinkSync(transcript);
  fs.rmdirSync(project);
  fs.rmdirSync(path.dirname(project));
  try { fs.unlinkSync(file); } catch (_) {}
  try { fs.unlinkSync(otherFile); } catch (_) {}
  try { fs.rmdirSync(tmp); } catch (_) {}
  console.log(`\nmodel-limit-transcript: ${pass} passed, 0 failed`);
})().catch((e) => { console.error(e); process.exit(1); });
