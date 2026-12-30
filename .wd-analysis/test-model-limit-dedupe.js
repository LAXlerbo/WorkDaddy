'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); process.exitCode = 1; }
}
const src = fs.readFileSync(path.join(__dirname, '..', 'panel-src', 'js', '09-runtime-lifecycle-growth.js'), 'utf8');
const built = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'inject.js'), 'utf8');
const s = src.indexOf('function dedupeModelRateLimits(');
const e = src.indexOf('function modelRateLimitBadgeHtml(', s);
ok(s > 0 && e > s, '限流展示层包含 dedupeModelRateLimits 归并与函数');
const fn = vm.runInNewContext(src.slice(s, e) + '\nthis.dedupeModelRateLimits = dedupeModelRateLimits; this;', { Array, String, Number });
const now = Date.parse('2026-12-30T10:15:44');
const a = { modelId: 'hy4.1-flash', modelName: 'hy4.1-flash', resetAt: now, observedAt: now - 1000, source: 'transcript' };
const b = { modelId: 'hy4.1-flash-paid', modelName: 'hy4.1-flash-paid', resetAt: now, observedAt: now, source: 'limit-message' };
const c = { modelId: 'other-model-paid', modelName: 'other', resetAt: now, observedAt: now, source: 'limit-message' };
const merged = fn.dedupeModelRateLimits([a, b, c]);
ok(merged.length === 2 && merged.some(r => r.modelId === 'hy4.1-flash-paid') && merged.some(r => r.modelId === 'other-model-paid'),
  'hy4.1-flash 与 hy4.1-flash-paid 同一次限流归并为一条，其他模型保留');
ok(fn.dedupeModelRateLimits([{ ...a, resetAt: null }, b]).length === 1 &&
  fn.dedupeModelRateLimits([{ ...a, resetAt: null }, b])[0].resetAt === now,
  '基础名相同但一条无解封时间时优先保留带解封时间的记录');
ok(fn.dedupeModelRateLimits([a, { ...b, resetAt: null }])[0].resetAt === now,
  '带 -paid 但无解封时间时仍能保留有解封时间的记录');
ok(fn.dedupeModelRateLimits([null, {}, a, a]).length === 1 && fn.dedupeModelRateLimits(null).length === 0,
  '空值与无效记录安全过滤');
// 三处展示统一走 activeModelRateLimits（内含 dedupeModelRateLimits + 10 分钟无解封时间窗口过滤）
const dedupeCalls = (src.match(/dedupeModelRateLimits\(/g) || []).length;
const activeCalls = (src.match(/activeModelRateLimits\(/g) || []).length;
ok(dedupeCalls === 2 && activeCalls === 4 &&
  built.includes('function dedupeModelRateLimits(') && built.includes('function activeModelRateLimits('),
  '徽标、单账号弹窗与汇总弹窗三处均走归并（含窗口过滤），且构建产物一致');
console.log('test-model-limit-dedupe: ' + pass + ' passed, ' + failed + ' failed');
if (failed) process.exit(1);
