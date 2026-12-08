'use strict';
/*
 * test-failover-loop-guard.js —— 专项审查：所有账号都限流时，自动切号会不会无限循环？
 *
 * 背景（用户新提的检查点）：开启自动接管后，若每个账号都处于限流，
 * 会不会出现 A 切 B、B 限流又切 A …… 的无限循环。
 *
 * 本测试只做验证，不改源码。分三层证据：
 *   A 选号层：用真实 limit-failover.js 的 pickFailoverTarget 证明选不出账号时
 *     返回带 reason 的对象（account=null）而不是继续给候选；10 分钟窗口双向覆盖。
 *   B 触发层：daemon.js 的 runLimitFailoverCore 有 6 轮硬上限 + tried[] 去重 +
 *     null 账号 break；并模拟循环证明切换次数有界。
 *   C 重入层：renderer 的闩锁/冷却 + daemon 的 in-flight/在跑任务/横幅复核，
 *     防止一次限流被重复触发成多轮切号。
 *
 * 跑法：node .wd-analysis/test-failover-loop-guard.js
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const lf = require(path.join(ROOT, 'scripts', 'limit-failover.js'));
const daemonSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'daemon.js'), 'utf8').replace(/\r\n/g, '\n');
const injectSrc = fs.readFileSync(path.join(ROOT, 'scripts', 'inject.js'), 'utf8').replace(/\r\n/g, '\n');

let pass = 0;
const failures = [];
function ok(cond, label, extra) {
  if (cond) { pass += 1; console.log('  ok   ' + label); }
  else {
    failures.push(label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
    console.log('  FAIL ' + label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
  }
}
function section(title) { console.log(title); }

const T0 = 1700000000000;
const W = lf.LIMIT_FAILOVER_WINDOW_MS;
const accounts = [{ uid: 'A' }, { uid: 'B' }, { uid: 'C' }];

// ── A 选号层：全池限流必须停下来 ──────────────────────────────────────────
section('[A] 选号层：所有账号都限流 → 返回 null + reason，不再给候选');
let allBlocked = lf.markAccountBlocked({}, 'A', T0 - 1000, 'detected');
allBlocked = lf.markAccountBlocked(allBlocked, 'B', T0 - 2000, 'error');
allBlocked = lf.markAccountBlocked(allBlocked, 'C', T0 - 3000, 'still-limited');

const pickAll = lf.pickFailoverTarget(accounts, 'A', allBlocked, T0);
ok(pickAll && pickAll.account === null && pickAll.reason === 'all-blocked',
  'A1 全池限流 → account=null、reason=all-blocked（调用方据此 break，不会切号）', pickAll);
// 当前账号 A 不参与候选，故最早解除时刻取 B/C 中更早的那个（C = T0-3000+W）。
ok(pickAll.earliestRecovery === T0 - 3000 + W && pickAll.earliestRecovery > T0,
  'A2 earliestRecovery 取其他账号中最早解除时刻且在未来（提示「最早几点可重试」有依据）', pickAll);
ok(Array.isArray(pickAll.blocked) && pickAll.blocked.length === 2 &&
  pickAll.blocked.map((x) => x.uid).sort().join(',') === 'B,C',
  'A3 阻塞清单列出全部其他账号（当前账号 A 不重复计入）', pickAll.blocked);

// 双向：把 current 换成 B / C，仍应一个候选都没有 —— A→B→A 环在选号层就被掐断。
for (const cur of ['B', 'C']) {
  const p = lf.pickFailoverTarget(accounts, cur, allBlocked, T0);
  ok(p && p.account === null && p.reason === 'all-blocked',
    'A4 双向覆盖：current=' + cur + ' 时同样 all-blocked（不存在反向可切回的账号）', p);
}

// 窗口过期后应自然恢复 —— 说明是「有界等待」而非永久卡死或无限重试。
const afterWindow = lf.pickFailoverTarget(accounts, 'A', allBlocked, T0 + W + 1);
ok(afterWindow && afterWindow.account !== null && afterWindow.blocked.length === 0,
  'A5 窗口到期后候选恢复（10 分钟有界等待，不是无限循环也不是永久锁死）', afterWindow);

const unhealthy = lf.pickFailoverTarget(accounts, 'A', {}, T0, { health: () => false });
ok(unhealthy && unhealthy.account === null && unhealthy.reason === 'all-unhealthy',
  'A6 全池不健康 → all-unhealthy，与 all-blocked 分开（等是等不来的）', unhealthy);
const noOthers = lf.pickFailoverTarget([{ uid: 'A' }], 'A', allBlocked, T0);
ok(noOthers && noOthers.account === null && noOthers.reason === 'no-others',
  'A7 只有一个账号 → no-others（先于 all-blocked 判定）', noOthers);

// ── B 触发层：一次接入的循环有硬上限，且不会重复选同一个账号 ───────────────
section('[B] daemon 接入层：6 轮上限 + tried[] 去重 + 选不出即 break');
ok(daemonSrc.includes('for (let round = 0; round < 6; round++)'),
  'B1 runLimitFailoverCore 存在 6 轮硬上限（循环次数与账号数无关地有界）');
ok(daemonSrc.includes('if (!pick || !pick.account) { emptyPick = pick || null; break; }') &&
  daemonSrc.includes('if (tried.includes(pick.account.uid)) break;'),
  'B2 null 账号立即 break，且 tried[] 阻止同一账号被二次选中（A→B→A 环被掐断）');
ok(daemonSrc.indexOf('if (!pick || !pick.account)') <
  daemonSrc.indexOf('if (tried.includes(pick.account.uid)) break;'),
  'B3 判空在前、读 pick.account.uid 在后（避免空账号直接抛错绕过 break）');
ok(daemonSrc.includes("limitFailover.clearAccountBlocked(readLimitFailoverState(), target.uid)") &&
  daemonSrc.includes("limitFailover.markAccountBlocked(readLimitFailoverState(), target.uid, Date.now(), 'error')"),
  'B4 成功清限流标记、失败写 10 分钟窗口（状态机不会让失败账号立刻再被选中）');
ok(daemonSrc.includes("limitFailover.markAccountBlocked(state, current.uid, now, 'detected')"),
  'B5 源账号被判限时也写入窗口（切走后不会被反向切回）');
ok(daemonSrc.includes('，已停止自动切号') &&
  daemonSrc.includes('return { ok: false, reason: failReason, tried,'),
  'B6 穷尽后明确返回失败原因并停止自动切号（不是继续下一轮）');

// 行为模拟：用真实 pickFailoverTarget 跑一遍「全部限流」的接入循环。
function simulate(accountsIn, state, currentUid, at) {
  const tried = [];
  let switches = 0;
  let rounds = 0;
  let lastPick = null;
  for (let round = 0; round < 6; round++) {
    rounds += 1;
    const pick = lf.pickFailoverTarget(accountsIn, currentUid, state, at);
    lastPick = pick;
    if (!pick || !pick.account) break;
    if (tried.includes(pick.account.uid)) break;
    tried.push(pick.account.uid);
    switches += 1;
    currentUid = pick.account.uid;
    state = lf.markAccountBlocked(state, pick.account.uid, at, 'still-limited');
  }
  return { switches, rounds, tried, reason: lastPick && lastPick.reason };
}
const simAll = simulate(accounts, allBlocked, 'A', T0);
ok(simAll.switches === 0 && simAll.rounds === 1 && simAll.reason === 'all-blocked',
  'B7 真跑模拟：全池限流 → 第 1 轮就 break，切号次数 0', simAll);

// 再模拟一个最坏的「选号层被绕过、总在 A/B 间来回给候选」的场景，证明 tried[] 仍能收口。
const seq = ['B', 'A', 'C', 'B'];
let cursor = 0;
const tried = [];
let worstSwitches = 0;
for (let round = 0; round < 6; round++) {
  const uid = seq[cursor++ % seq.length];
  if (tried.includes(uid)) break;
  tried.push(uid);
  worstSwitches += 1;
}
ok(worstSwitches <= accounts.length && tried.length === new Set(tried).size,
  'B8 最坏往返候选下 tried[] 仍保证切换次数 ≤ 账号数、无重复账号', { worstSwitches, tried });

// ── C 重入层：同一次限流不会被反复触发成多轮切号 ──────────────────────────
section('[C] 重入防护：闩锁 / 冷却 / in-flight / 横幅复核');
ok(injectSrc.includes('if (acLimitWatchOn) return;') &&
  injectSrc.includes('AC_LIMIT_WATCH_COOLDOWN = 20000') &&
  injectSrc.includes('AC_LIMIT_WATCH_MIN_GAP = 1500'),
  'C1 renderer 侧「同一次限流只上报一次」闩锁 + 20s 冷却 + 1.5s 限频');
ok(injectSrc.includes("if (!acLimitBannerPresent()) { acLimitWatchOn = false; return; }"),
  'C2 横幅消失即解除闩锁（下一次限流仍能触发，不是永久屏蔽）');
ok(daemonSrc.includes('const running = runningLimitFailoverRun(task.id);') &&
  daemonSrc.includes("if (running) return json(res, 200, { ok: true, skipped: true, reason: '任务正在运行'") &&
  daemonSrc.includes("if (limitFailoverInFlight) return json(res, 200, { ok: true, skipped: true, reason: '已有一次切号续跑正在进行'"),
  'C3 daemon 触发入口双重 in-flight 守卫（同一次切号不会被并发触发两次）');
ok(daemonSrc.includes('if (!banner || !banner.hit)') &&
  daemonSrc.includes("reason: '当前页面没有限流横幅'"),
  'C4 daemon 复核横幅，renderer 粗匹配误报直接跳过（不会因为误报空转切号）');

console.log('\n==== 结果：' + pass + ' 通过 / ' + failures.length + ' 失败 ====');
if (failures.length) { failures.forEach((f) => console.log('  FAIL ' + f)); process.exit(1); }
process.exit(0);
