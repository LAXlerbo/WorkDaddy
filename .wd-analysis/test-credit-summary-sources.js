'use strict';
/*
 * test-credit-summary-sources.js —— 积分到期分布按天聚合时保留账号归属。
 *
 * 病灶：summarizeCreditDays 把多个账号的额度并进同一个剩余天数桶，只累加金额，
 * 弹层每行只剩「N 天 + 总积分」，看不出这些积分属于谁。现要求逐账号明细随桶一起返回，
 * 渲染时以 title 展示（昵称按面板脱敏开关处理）。
 */

const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'scripts', 'inject.js'), 'utf8').replace(/\r\n/g, '\n');

let pass = 0;
const failures = [];
function ok(cond, label, extra) {
  if (cond) { pass += 1; console.log('  ok   ' + label); }
  else {
    failures.push(label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
    console.log('  FAIL ' + label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
  }
}

// 真跑纯函数：从注入脚本里切出函数源码，注入唯一外部依赖 isIdentityExpired。
function loadSummarizer(isIdentityExpired) {
  const start = SRC.indexOf('  function summarizeCreditDays(accounts, now) {');
  const end = SRC.indexOf('\n  function creditOpacity(', start);
  if (start < 0 || end < 0) throw new Error('找不到 summarizeCreditDays 源码边界');
  const fnSrc = SRC.slice(start, end);
  return new Function('isIdentityExpired', fnSrc + '\nreturn summarizeCreditDays;')(isIdentityExpired);
}
const summarize = loadSummarizer(() => false);
const NOW = Date.UTC(2026, 11, 8, 4, 0, 0);
const inDays = (n) => NOW + n * 86400000 - 3600000; // 少一小时，ceil 后正好落在第 n 天桶

console.log('[A] 同日桶保留逐账号明细');
{
  const out = summarize([
    { uid: 'u1', nickname: '🌸', credits: 150, creditSegments: [{ remaining: 50, expiresAt: inDays(10) }, { remaining: 100, expiresAt: inDays(10) }] },
    { uid: 'u2', nickname: '阿哈', credits: 100.5, creditSegments: [{ remaining: 100.5, expiresAt: inDays(10) }] },
  ], NOW);
  const row = out.rows.find((r) => r.days === 10);
  ok(!!row, 'A1 10 天桶存在');
  ok(Math.abs(row.credits - 250.5) < 1e-9, 'A2 桶总额仍是两者之和', row.credits);
  ok(row.sources.length === 2, 'A3 两个账号各留一条明细', row.sources);
  ok(row.sources.some((s) => s.name === '🌸' && Math.abs(s.credits - 150) < 1e-9), 'A4 同账号两段合并为一条');
  ok(row.sources.some((s) => s.name === '阿哈' && Math.abs(s.credits - 100.5) < 1e-9), 'A5 另一账号金额独立');
  ok(Math.abs(row.sources.reduce((sum, s) => sum + s.credits, 0) - row.credits) < 1e-9,
    'A6 明细之和 == 桶总额（不能丢账）');
}

console.log('[B] 不同日期 / 缺字段 / 不可用账号');
{
  const out = summarize([
    { uid: 'u1', nickname: 'A', credits: 80, creditSegments: [{ remaining: 30, expiresAt: inDays(3) }, { remaining: 50, expiresAt: inDays(9) }] },
    { uid: 'u2', phone: '138****0000', credits: 20, creditSegments: [{ remaining: 20, expiresAt: inDays(3) }] },
    { uid: 'u3', credits: 999, creditExpired: true, creditSegments: [] },
    { uid: 'u4', nickname: 'B', credits: 200, creditUnlimited: true },
  ], NOW);
  const d3 = out.rows.find((r) => r.days === 3);
  const d9 = out.rows.find((r) => r.days === 9);
  ok(d3 && d3.sources.map((s) => s.name).sort().join(',') === '138****0000,A', 'B1 账号名回退顺序 nickname → phone 生效');
  ok(d9 && d9.sources.length === 1 && d9.sources[0].name === 'A', 'B2 不同日期各自独立明细');
  ok(out.unavailable === 1 && out.unlimited === 1, 'B3 不可用 / 不限量账号统计不变');
}

console.log('[C] 渲染与脱敏接线');
{
  ok(SRC.includes("bucket.sources.filter(function (item) { return item.name === rawName; })"),
    'C1 同名账号明细合并（避免同一天出现重复行）');
  ok(SRC.includes('var tip = escAttr(') && SRC.includes(".replace(/\\n/g, '&#10;')"),
    'C2 悬浮文案走 HTML 转义，换行用 &#10; 保证多行 tooltip');
  ok(SRC.includes("state.mask ? maskAccountName(source.name) : source.name"),
    'C3 账号昵称按面板脱敏开关处理（不绕过 mask）');
  ok(SRC.includes('class="wbs-credit-summary-row" title="'), 'C4 title 挂在每个天数条目上');
}

console.log('\n==== 结果：' + pass + ' 通过 / ' + failures.length + ' 失败 ====');
if (failures.length) process.exitCode = 1;
