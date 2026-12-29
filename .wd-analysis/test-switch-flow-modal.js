const fs = require('fs');
const path = require('path');
const vm = require('vm');

let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); process.exitCode = 1; }
}

const src = fs.readFileSync(path.join(__dirname, '..', 'panel-src', 'js', '02-switch-flow.js'), 'utf8');
function slice(s, e) {
  const i = src.indexOf(s), j = src.indexOf(e, i);
  if (i < 0 || j < i) throw new Error('slice fail ' + s);
  return src.slice(i, j);
}

function makeEl(id) {
  let txt = '';
  let writes = 0;
  const classes = new Set();
  const attrs = {};
  return {
    id, _writes: () => writes, _reset: () => { writes = 0; },
    style: {},
    disabled: false,
    classList: {
      contains: (c) => classes.has(c),
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      toggle: (c, force) => { const on = force === undefined ? !classes.has(c) : !!force; if (on) classes.add(c); else classes.delete(c); },
    },
    get className() { return Array.from(classes).join(' '); },
    set className(v) { classes.clear(); String(v).split(/\s+/).filter(Boolean).forEach((c) => classes.add(c)); },
    get textContent() { return txt; },
    set textContent(v) { writes++; txt = String(v); },
    hasAttribute: (k) => k in attrs,
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    setAttribute: (k, v) => { attrs[k] = String(v); },
    removeAttribute: (k) => { delete attrs[k]; },
    addEventListener: () => {},
    querySelector: () => null,
    querySelectorAll: () => [],
    parentNode: { removeChild: (node) => { node._removed = true; } },
  };
}

function makeMask() {
  const refs = {
    title: makeEl('t'), steps: [makeEl('s0'), makeEl('s1'), makeEl('s2')], route: makeEl('r'),
    track: makeEl('tr'), fill: makeEl('f'), count: makeEl('c'), pct: makeEl('p'),
    detail: makeEl('d'), close: makeEl('btn'),
  };
  return {
    refs,
    el: Object.assign(makeEl('wbs-switch-flow-mask'), { __flowRefs: refs, classList: makeEl('x').classList, parentNode: { removeChild(node) { node._removed = true; } } }),
  };
}

function buildHarness(maskObj) {
  let now = 1000000;
  let seq = 1;
  const timers = new Map();
  const document = {
    _mask: maskObj,
    getElementById: (id) => (id === 'wbs-switch-flow-mask' ? document._mask : null),
    querySelector: () => ({ appendChild: (m) => { document._mask = m; m.parentNode = { removeChild: (n) => { document._mask = null; n._removed = true; } }; } }),
    createElement: () => { throw new Error('test pre-seeds mask; buildSwitchFlowMask not called'); },
  };
  const ctx = {
    document, console, Date: { now: () => now },
    setTimeout: (fn, ms) => { const id = seq++; timers.set(id, { fn, at: now + ms }); return id; },
    clearTimeout: (id) => { timers.delete(id); },
    WBS_LANGUAGE: 'zh-CN', panelText: (zh, en) => (ctx.WBS_LANGUAGE === 'en' ? en : zh),
    wbsTranslateString: (s) => s, maskAccountName: (s) => s, state: { mask: false },
    escAttr: (s) => String(s), wbsModalTitle: '',
    advance: (ms) => { now += ms; for (const [id, t] of [...timers.entries()]) { if (t.at <= now) { timers.delete(id); t.fn(); } } },
  };
  const code = [
    slice('var switchFlowTimer = null;', 'function switchFlowAccountLabel('),
    slice('function switchFlowAccountLabel(', '// 仅在实际复制数量/字节变化时记进展'),
    slice('var observedCopy = null;', 'function renderSwitchFlow('),
    slice('function renderSwitchFlow(', 'function cancelSwitchFlow() {'),
  ].join('\n');
  vm.runInNewContext(code + '\nthis.render = renderSwitchFlow; this.build = buildSwitchFlowMask;', ctx);
  return { ctx, render: ctx.render, advance: ctx.advance };
}

// [A] 三阶段渲染、进度条 scaleX、按钮状态与零冗余 DOM 写入
const m1 = makeMask();
const h1 = buildHarness(m1.el);
h1.render({ active: true, phase: 'syncing', startedAt: Date.now() - 1000, sourceName: 'A', targetName: 'B', sourceUid: 'u1', targetUid: 'u2' }, { id: 'j1', phase: 'running', total: 20, processed: 5, currentLabel: '测试会话' });
ok(m1.refs.title.textContent === '正在同步会话' && m1.refs.count.textContent === '已同步 5 / 20 个会话' && m1.refs.pct.textContent === '25%', 'syncing 阶段标题、进度计数与百分比正确');
ok(m1.refs.fill.style.transform === 'scaleX(0.250)' && m1.refs.detail.textContent.includes('测试会话'), '进度条用 scaleX 合成器变换且明细显示当前会话名');
ok(m1.refs.close.disabled === false && m1.refs.close.textContent === '关闭并中止', 'syncing 可中止按钮可用且文案正确');

// 清零写入计数后重复渲染相同数据 → 只有时间相关的 note 可能变化；此 job observedCopy.changed=false → note 为空，应零 textContent 写入
Object.values(m1.refs).forEach((x) => { if (Array.isArray(x)) x.forEach((e) => e._reset()); else x._reset(); });
for (let i = 0; i < 5; i++) {
  h1.render({ active: true, phase: 'syncing', startedAt: 999000, sourceName: 'A', targetName: 'B' }, { id: 'j1', phase: 'running', total: 20, processed: 5, currentLabel: '测试会话' });
}
const totalWrites = [m1.refs.title, m1.refs.count, m1.refs.pct, m1.refs.detail, m1.refs.route, m1.refs.close].reduce((s, e) => s + e._writes(), 0);
ok(totalWrites === 0, '连续 5 次相同数据渲染 textContent 写入次数为 0（变更才写 DOM）');

h1.render({ active: true, phase: 'syncing', startedAt: 999000, sourceName: 'A', targetName: 'B' }, { id: 'j1', phase: 'planning', total: 0, processed: 0 });
ok(m1.refs.track.classList.contains('is-indeterminate') && m1.refs.pct.textContent === '', '计划阶段 total=0 时切到不定态动画且不隐藏轨道');

h1.render({ active: true, phase: 'switching', startedAt: 999000, sourceName: 'A', targetName: 'B' }, null);
ok(m1.refs.title.textContent === '正在切换账号' && m1.refs.fill.style.transform === 'scaleX(1.000)' && !m1.refs.track.classList.contains('is-indeterminate'), 'switching 阶段进度条平滑拉满且退出不定态');
ok(m1.refs.close.disabled === true && m1.refs.close.textContent === '切号已开始，无法中止', 'switching 阶段按守卫要求禁用关闭按钮并如实提示');
ok(m1.refs.steps[0].className.includes('is-done') && m1.refs.steps[1].className.includes('is-active'), '步骤胶囊正确标记「同步完成、切换中」');

h1.render({ active: true, phase: 'resuming', startedAt: 999000, sourceName: 'A', targetName: 'B' }, null);
ok(m1.refs.close.disabled === false && m1.refs.close.textContent === '不再等待响应', 'resuming 阶段保留「不再等待响应」原守卫文案且按钮可点');

// [B] 英文语言切换
h1.ctx.WBS_LANGUAGE = 'en';
h1.render({ active: true, phase: 'syncing', startedAt: 999000, sourceName: 'A', targetName: 'B' }, { id: 'j2', total: 10, processed: 2 });
ok(m1.refs.title.textContent === 'Syncing conversations' && m1.refs.count.textContent === 'Synced 2 of 10', '英文语言下标题与计数输出英文');

// [C] 淡出与快速连切竞态
const m2 = makeMask();
const h2 = buildHarness(m2.el);
const job = { id: 'j3', total: 10, processed: 1 };
h2.render({ active: true, phase: 'syncing', sourceName: 'A', targetName: 'B' }, job);
h2.render(null, null);
ok(m2.el.classList.contains('is-leaving') && !m2.el._removed, '非活跃时不立即 removeChild，而是先加 is-leaving 淡出');
h2.render({ active: true, phase: 'switching', sourceName: 'A', targetName: 'B' }, null);
h2.advance(300);
ok(!m2.el.classList.contains('is-leaving') && !m2.el._removed, '淡出 170ms 内新流程恢复 ⇒ 取消收窗、弹窗不闪断');
h2.render(null, null);
h2.advance(200);
ok(m2.el._removed === true, '淡出超时后节点正常移除（不留残留遮罩拦截操作）');

console.log('test-switch-flow-modal: ' + pass + ' passed, ' + failed + ' failed');
if (failed) process.exit(1);
