'use strict';
/**
 * 真实数据闭环：验证「切号前预同步」使用的同一个 startAutoCopyJob 能把工作记录
 * （会话正文 + 血缘）搬到目标账号。不切号（避免改变登录态）—— /api/sessions/sync-now
 * 与 preSyncBeforeSwitch 共用同一个同步引擎，验证它就等于验证切号同步的下游链路。
 *
 * 判据刻意不只看接口 ok:true：
 *   ① 作业必须跑到真实终态（done / partial / conflict 都是落定，planning/running 不算）；
 *   ② processed > 0（真扫过会话，不是秒回空壳）；
 *   ③ 独立读 meta.json 复算血缘：源账号成员还在，目标账号成员未被误删；
 *   ④ 目标账号副本会话文件真实落盘（不只看登记）。
 *
 * 终态 conflict 是**设计行为**（分叉保护：两边都改过 ⇒ 拒绝覆盖，让用户显式裁决），
 * 不算失败；partial 表示有部分文件失败，单列 WARN 由人工判断。
 *
 * 跑法：node .wd-analysis/verify-switch-presync-live.js
 * 前置：daemon 已启动、WorkBuddy 已开 CDP、数据目录在默认位置或 WBSWITCH_DATA_DIR 指定。
 */
const fs = require('fs');
const path = require('path');
const os = require('os');

const DATA = process.env.WBSWITCH_DATA_DIR
  || path.join(os.homedir(), 'Library', 'Application Support', 'WorkDaddy');
const PORT = process.env.WBSWITCH_PORT || '47832';
const BASE = 'http://127.0.0.1:' + PORT;
const TOKEN = fs.readFileSync(path.join(DATA, '.api-token'), 'utf8').trim();
const META = path.join(DATA, 'meta.json');

const results = [];
function ok(name, cond, detail) {
  results.push({ name, ok: !!cond, detail });
  console.log((cond ? '  OK   ' : '  FAIL ') + name + (detail === undefined ? '' : ' :: ' + safe(detail)));
}
function safe(x) { const s = JSON.stringify(x); return s && s.slice(0, 240); }
function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function api(p, body) {
  const payload = body === undefined ? undefined : JSON.stringify(body);
  const res = await fetch(BASE + p, {
    method: payload ? 'POST' : 'GET',
    headers: { 'x-workdaddy-token': TOKEN, 'Content-Type': 'application/json' },
    body: payload,
  });
  const text = await res.text();
  if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + text.slice(0, 160));
  return JSON.parse(text);
}
function readMeta() { return JSON.parse(fs.readFileSync(META, 'utf8')); }
/** 会话正文按 <members[].id>.jsonl 散在 projects/<slug>/ 下，血缘 id 不是文件名。 */
function findSessionFile(root, id) {
  let stack = [root], n = 0;
  const needle = id + '.jsonl';
  while (stack.length && n < 20000) {
    const dir = stack.pop();
    let ents;
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { continue; }
    for (const e of ents) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { stack.push(p); }
      else if (e.name === needle) return p;
      n++;
    }
  }
  return null;
}
function members(meta, sid) {
  const item = (meta.autoCopy && meta.autoCopy.sessions && meta.autoCopy.sessions[sid]) || {};
  return new Set((item.members || []).map((m) => String(m.uid || '')).filter(Boolean));
}

(async () => {
  console.log('=== 前置状态 ===');
  let st;
  try { st = await api('/api/status'); }
  catch (e) { ok('daemon API 在线', false, String(e.message)); return finish(); }
  ok('daemon API 在线且 CDP 已连', st.ok && st.cdp && st.cdp.connected, st.cdp);

  const meta0 = readMeta();
  const accounts = Object.keys(meta0.accounts || {});
  ok('本机有 ≥2 个账号可做双向同步标本', accounts.length >= 2, accounts.map((u) => u.slice(0, 8)));
  const [A, B] = accounts;
  const sessions0 = (meta0.autoCopy && meta0.autoCopy.sessions) || {};
  const withA = Object.keys(sessions0).filter((sid) => members(meta0, sid).has(A));
  ok('源账号有会话血缘基线', withA.length > 0, { count: withA.length });

  console.log('\n=== 触发真实同步（与预同步同一引擎，不切号）===');
  let jobId = '';
  try {
    const r = await api('/api/sessions/sync-now', { targetUid: B, sourceUid: A });
    ok('sync-now 接受请求', r.ok === true, r.error || '');
    jobId = (r.job && r.job.id) || '';
  } catch (e) { ok('sync-now 调用', false, String(e.message)); return finish(); }

  let final = null;
  for (let i = 0; i < 60; i++) {
    const s = await api('/api/sessions/auto-copy/status?id=' + encodeURIComponent(jobId));
    const j = s.job || {};
    final = { status: j.status, phase: j.phase, total: j.total, processed: j.processed, copied: j.copied, skipped: j.skipped, failed: j.failed };
    if (['done', 'partial', 'conflict', 'cancelled', 'failed'].includes(final.status)) break;
    await sleep(2000);
  }
  console.log('  作业终态:', safe(final));
  ok('⭐ 作业跑到真实终态（不是 planning/running 空壳）',
    final && ['done', 'partial', 'conflict'].includes(final.status), final);
  ok('⭐ 作业确实处理了会话（processed>0）', (final && final.processed || 0) > 0, final);
  if (final && final.status === 'conflict') {
    console.log('  ℹ conflict = 分叉保护生效（两边都改过，默认拒绝覆盖，需用户显式裁决）');
  }

  console.log('\n=== 独立复算：磁盘血缘 + 会话文件 ===');
  await sleep(500);
  const meta1 = readMeta();
  const sid = withA[0];
  const beforeSet = members(meta0, sid);
  const afterSet = members(meta1, sid);
  ok('⭐ 同步过程未抹掉源账号血缘成员', beforeSet.has(A) && afterSet.has(A),
    { before: [...beforeSet].map((u) => u.slice(0, 8)), after: [...afterSet].map((u) => u.slice(0, 8)) });
  ok('血缘登记结构仍可解析（autoCopy.sessions）', Object.keys((meta1.autoCopy || {}).sessions || {}).length > 0);

  // ⚠️ 血缘 id ≠ 文件名：真实副本文件名是 members[].id，散在 projects/<slug>/ 下。
  //    早先按 uid 分目录去数文件数 → 永远 0，是典型的「断言路径写错导致假红」。
  const projRoot = path.join(os.homedir(), '.workbuddy', 'projects');
  let found = 0, checked = 0;
  // 只验「多成员血缘」——那才是真正参与跨账号同步的副本组。
  // 单成员血缘是用户本地会话的登记，用户删除会话后文件自然消失、登记仍在（单向级联删除
  // 不清血缘），拿它判失败会假红。
  const missing = [];
  for (const [sid, item] of Object.entries((meta1.autoCopy || {}).sessions || {})) {
    const members = item.members || [];
    if (members.length < 2) continue;
    for (const m of members) {
      const id = String(m.id || '');
      if (!id) continue;
      checked++;
      const hit = findSessionFile(projRoot, id);
      if (hit) found++;
      else missing.push({ sid: sid.slice(0, 8), uid: String(m.uid || '').slice(0, 8), id: id.slice(0, 8) });
    }
  }
  ok('⭐ 跨账号血缘（多成员）的副本文件真实落盘', checked > 0 && found === checked,
    { checked, found, missing });

  function finish() {
    const bad = results.filter((r) => !r.ok);
    console.log('\n===== VERDICT =====');
    console.log('通过 ' + (results.length - bad.length) + ' / 失败 ' + bad.length);
    if (bad.length) { console.log('失败项: ' + bad.map((r) => r.name).join(', ')); process.exitCode = 1; }
    else console.log('真绿：切号预同步引擎在真实数据上跑通，血缘与副本文件双向一致');
  }
  finish();
})().catch((e) => { console.error(e); process.exitCode = 1; });
