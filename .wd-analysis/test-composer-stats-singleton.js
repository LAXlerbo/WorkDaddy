'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const src = fs.readFileSync(path.join(ROOT, 'panel-src/js/03-fab-stash-queue.js'), 'utf8');
const startMark = '    var composerStats = (function () {';
const endMark = '    try { window.__wbsComposerStats = composerStats; }';
const start = src.indexOf(startMark);
const end = src.indexOf(endMark, start);
if (start < 0 || end < 0) { console.error('cannot slice composerStats IIFE'); process.exit(1); }
const iifeCode = src.slice(start, end).trim();

let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); process.exitCode = 1; }
}

class FakeEl {
  constructor(tag) {
    this.tagName = (tag || 'div').toUpperCase();
    this.children = []; this.parentNode = null; this.id = ''; this._className = '';
    this.style = {}; this.dataset = {}; this._attrs = {}; this.textContent = ''; this.innerHTML = '';
    this._classes = new Set();
    const self = this;
    this.classList = {
      add(...cs) { cs.forEach((c) => self._classes.add(c)); self.className = [...self._classes].join(' '); },
      remove(...cs) { cs.forEach((c) => self._classes.delete(c)); self.className = [...self._classes].join(' '); },
      toggle(c, on) { if (on === undefined) on = !self._classes.has(c); if (on) self._classes.add(c); else self._classes.delete(c); self.className = [...self._classes].join(' '); },
      contains(c) { return self._classes.has(c); },
    };
  }
  get className() { return this._className; }
  set className(v) { this._className = String(v); this._classes = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get isConnected() { let p = this; while (p) { if (p._root) return true; p = p.parentNode; } return false; }
  appendChild(n) { if (n.parentNode) n.parentNode.removeChild(n); n.parentNode = this; this.children.push(n); return n; }
  removeChild(n) { const i = this.children.indexOf(n); if (i >= 0) this.children.splice(i, 1); n.parentNode = null; return n; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  setAttribute(k, v) { this._attrs[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return this._attrs[k] != null ? this._attrs[k] : null; }
  addEventListener() {}
  closest(sel) { const cls = sel.replace(/^\./, ''); let p = this; while (p) { if (p._classes && p._classes.has(cls)) return p; p = p.parentNode; } return null; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  querySelectorAll(sel) {
    const out = [];
    const match = (e) => {
      if (sel === '#wbs-composer-stats') return e.id === 'wbs-composer-stats';
      if (sel.includes('wb-homepage-disclaimer')) return e._classes.has('wb-homepage-disclaimer');
      if (sel.includes('conversation-input-area__disclaimer')) return e._classes.has('conversation-input-area__disclaimer');
      return false;
    };
    const walk = (e) => { e.children.forEach((c) => { if (match(c)) out.push(c); walk(c); }); };
    walk(this);
    return out;
  }
}

function makeWorld() {
  const root = new FakeEl('body'); root._root = true;
  const area = new FakeEl('div'); area.className = 'conversation-input-area'; root.appendChild(area);
  const footer = new FakeEl('div'); footer.className = 'conversation-input-area__disclaimer'; area.appendChild(footer);
  const disc = new FakeEl('div'); disc.classList.add('wb-homepage-disclaimer'); footer.appendChild(disc);
  const anchor = new FakeEl('button'); area.appendChild(anchor);

  const timers = [];
  const sandbox = {
    document: {
      hidden: false,
      documentElement: { lang: 'zh-CN' },
      createElement: (t) => new FakeEl(t),
      querySelectorAll: (sel) => root.querySelectorAll(sel),
      querySelector: (sel) => root.querySelector(sel),
    },
    setInterval: (fn, ms) => { const t = { fn, ms, cleared: false }; timers.push(t); return t; },
    clearInterval: (t) => { if (t) t.cleared = true; },
    clearTimeout: () => {}, setTimeout: () => ({}),
    localStorage: { getItem: () => null, setItem: () => {} },
    api: () => Promise.resolve({ ok: false }),
    getConversationId: () => 'conv-1',
    isComposerAnchorVisible: () => true,
    WBS_COMPAT: { findComposerToolbar: () => ({ element: anchor }) },
    streamRate: { status: () => ({ available: false, streaming: false }) },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  const loadInstance = () => {
    vm.runInContext(iifeCode + '\nwindow.__wbsComposerStats = composerStats;', sandbox);
    return sandbox.__wbsComposerStats;
  };
  return { root, footer, timers, sandbox, loadInstance };
}

(async () => {
  // A. 正常热重注入：新实例启动通过注册表停掉上一代，DOM 只剩 1 个
  const w1 = makeWorld();
  const api1 = w1.loadInstance();
  api1.setEnabled(true);
  await new Promise((r) => setTimeout(r, 5));
  ok(w1.footer.querySelectorAll('#wbs-composer-stats').length === 1, '第 1 代启用后挂载 1 个状态条');
  const btn1 = w1.footer.querySelector('#wbs-composer-stats');

  const api2 = w1.loadInstance();
  api2.setEnabled(true);
  await new Promise((r) => setTimeout(r, 5));
  ok(w1.footer.querySelectorAll('#wbs-composer-stats').length === 1 && w1.footer.querySelector('#wbs-composer-stats') !== btn1, '第 2 代启动经注册表停掉第 1 代，DOM 仍只有 1 个且是新一代节点');

  // B. 手动触发旧代定时器（模拟节流延迟回调晚到）-> 不会重插旧节点
  w1.timers[0].fn(); // api1 的 tick（其 timer 已被 clearInterval 标记，手动触发模拟边界竞态）
  ok(w1.footer.querySelectorAll('#wbs-composer-stats').length === 1, '手动触发第 1 代残留 tick：不会把旧按钮重新插回 DOM');
  // 旧代直接调 sync()（place）也拒绝执行
  api1.sync();
  ok(w1.footer.querySelectorAll('#wbs-composer-stats').length === 1, '旧代直接调用 sync/place：因非最新代被拒绝');

  // C. 核心回归：当前代已有 el 时，外部塞进一个同 id 孤儿节点 -> 下一次 place 必须清扫掉
  const orphan = w1.footer.querySelector('div'); // dummy
  const foreign = new FakeEl('button');
  foreign.id = 'wbs-composer-stats';
  foreign.className = 'wbs-composer-stats';
  foreign.textContent = '孤儿旧读数';
  w1.footer.appendChild(foreign);
  ok(w1.footer.querySelectorAll('#wbs-composer-stats').length === 2, '人工制造孤儿同 id 节点（模拟历史遗留化石节点）：DOM 暂时出现 2 个');
  api2.sync();
  ok(w1.footer.querySelectorAll('#wbs-composer-stats').length === 1 && w1.footer.querySelectorAll('#wbs-composer-stats')[0] !== foreign, '现役实例 place/sync 清扫非自身同 id 节点（不只在 !el 新建时清扫）');
  // 再手动触发一个模拟古代定时器塞孤儿
  w1.footer.appendChild(foreign);
  const activeTimer = w1.timers.filter((t) => !t.cleared).pop();
  activeTimer.fn();
  ok(w1.footer.querySelectorAll('#wbs-composer-stats').length === 1, '现役实例 tick 每秒执行时同样清除意外出现的孤儿节点');

  // D. 禁用幂等：已关闭状态下重复 setEnabled(false) 也强制清 timer 与节点
  api2.setEnabled(false);
  api2.setEnabled(false);
  ok(w1.footer.querySelectorAll('#wbs-composer-stats').length === 0 && w1.timers.filter((t) => !t.cleared).length === 0, '重复禁用后状态条移除且所有定时器均已清除');

  // E. 静态纪律：syncStash 节流回调复查 alive；构建产物含新注册表逻辑
  ok(/setBuildTimeout\(function \(\) \{\s*if \(!alive\) return;\s*composerStats\.sync\(\);/.test(src), 'syncStash 的 30ms 节流回调内部复查 alive，销毁后不再触发旧 sync');
  const built = fs.readFileSync(path.join(ROOT, 'scripts/inject.js'), 'utf8');
  ok(built.includes('__wbsComposerStatsRegistry') && built.includes('if (stale[i] !== el) stale[i].remove()'), 'inject.js 构建产物已包含注册表与每次清扫逻辑');

  console.log('test-composer-stats-singleton: ' + pass + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
