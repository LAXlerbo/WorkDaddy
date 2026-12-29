const fs = require('fs');
const path = require('path');
const cm = require('../scripts/copy-manifest.js');

let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); }
}

const NOW = Date.now();
const wbHome = ''; // 空 wbHome 让 isEntryTrusted 只按 freshMs 判定，专门测试清单新旧与 skipMeasure 组合
const plan = [
  { id: 's-trusted', title: '可信缓存' },
  { id: 's-stale', title: '过期缓存' },
  { id: 's-miss', title: '清单未命中' },
];
const mkEntry = (id, ageMs, bytes) => ({
  id, uid: 'u-src', bytes, files: bytes, payloadBytes: bytes, payloadFiles: bytes,
  payloadSplit: true, measuredAt: NOW - ageMs, mtimeAt: 0,
});
const index = cm.indexManifest({
  version: 1,
  entries: [
    mkEntry('s-trusted', 1000, 2048),
    mkEntry('s-stale', 48 * 3600 * 1000, 4096), // 超过默认 24h freshMs
  ],
});

// [1] skipMeasure=true：measure 一次都不调用
let measureCalls = 0;
const measureSpy = () => { measureCalls++; return { bytes: 999999, files: 999, workspaceBytes: 888888, workspaceFiles: 88 }; };
const slim = cm.sortPlan(plan, { uid: 'u-src', index, wbHome, measure: measureSpy, skipMeasure: true, now: NOW });
ok(measureCalls === 0, 'skipMeasure=true 时现场 measure 回调调用次数为 0');
ok(slim.measured.length === 0, 'skipMeasure=true 时 measured 为空（上层不会触发 mergeMeasured 清单回写）');
ok(slim.plan.every((r) => ['sizeBytes', 'sizeFiles', 'workspaceBytes', 'workspaceFiles', 'sizeTier'].every((k) => Number.isFinite(Number(r[k])))), '所有返回体积/档位字段均为有限数值（比较器不会出现 NaN）');

const byId = Object.fromEntries(slim.plan.map((r) => [r.id, r]));
ok(byId['s-trusted'].sizeBytes === 2048 && byId['s-trusted'].sizeSource === 'manifest' && slim.stats.fromList === 1, '可信缓存条目仍正常采用清单体积并计入 fromList');
ok(byId['s-stale'].sizeBytes === 4096 && byId['s-stale'].sizeFiles === 4096 && byId['s-stale'].sizeSource === 'manifest-stale', '过期但存在的清单条目直接用缓存值标 manifest-stale，不现场重测');
ok(byId['s-miss'].sizeBytes === 0 && byId['s-miss'].workspaceBytes === 0 && byId['s-miss'].sizeSource === 'unmeasured', '未命中条目记 0 并标 unmeasured，不冒充实测值');
ok(slim.stats.fromMeasure === 0 && slim.stats.total === 3, 'fromMeasure 为 0，stats.total 保持正确');

// 顺序确定性：同等未测量值按原始 position 稳定排列（s-stale 4KB 排前，s-miss 0 与... tier 内稳定）
ok(new Set(slim.plan.map((r) => r.id)).size === 3, '排序输出不丢行、不重复');

// [2] 默认路径（手动立即同步，不传 skipMeasure）保持原有现场测量行为
let manualCalls = 0;
const manual = cm.sortPlan(plan, {
  uid: 'u-src', index, wbHome, now: NOW,
  measure: () => { manualCalls++; return { bytes: 500, files: 2, workspaceBytes: 300, workspaceFiles: 1 }; },
});
ok(manualCalls === 2 && manual.measured.length === 2 && manual.stats.fromMeasure === 2, '默认路径（手动立即同步）对过期与未命中条目照旧现场测量 2 次');

// [3] 无 measure 且无 skipMeasure 的旧兜底仍不炸
const noFn = cm.sortPlan(plan, { uid: 'u-src', index, wbHome, now: NOW });
ok(noFn.plan.length === 3 && noFn.plan.every((r) => Number.isFinite(Number(r.sizeTier))) && Number.isFinite(Number(noFn.plan.find((r) => r.id === 's-trusted').sizeBytes)), '不传 measure 时不抛错、档位数值有效且命中缓存条目有值');

// [4] 静态接线与行尾守卫
const daemonSrc = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'daemon.js'), 'utf8');
const daemonLf = daemonSrc.replace(/\r\n/g, '\n');
ok(/function sortAutoCopyPlanBySize[\s\S]{0,500}?skipMeasure: options\.skipMeasure === true/.test(daemonLf), 'sortAutoCopyPlanBySize 把 skipMeasure 透传给 sortPlan');
ok(daemonLf.includes('uid: sourceUid, skipMeasure: job.skipSizeMeasure === true })'), 'worker 调用排序传入 job.skipSizeMeasure（预同步 true、手动 false）');
const preSyncCall = daemonLf.includes('startAutoCopyJob(source, target, [], null, { skipSizeMeasure: true })');
ok(preSyncCall, '预同步入口仍保持 job.skipSizeMeasure=true，二者精确绑定');

const dBin = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'daemon.js'));
const cBin = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'copy-manifest.js'));
const uniformEol = (b) => { const s = b.toString('binary'); const crlf = (s.match(/\r\n/g) || []).length; const lf = (s.match(/(?<!\r)\n/g) || []).length; const cr = (s.match(/\r(?!\n)/g) || []).length; return cr === 0 && ((crlf > 0 && lf === 0) || (lf > 0 && crlf === 0)); };
ok(uniformEol(dBin), 'daemon.js 行尾纯一（跨平台 checkout 不混用 CRLF/LF）');
ok(uniformEol(cBin), 'copy-manifest.js 行尾纯一（跨平台 checkout 不混用 CRLF/LF）');

console.log('test-plan-sort-slim: ' + pass + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
