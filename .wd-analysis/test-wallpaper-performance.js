'use strict';
// Run with jsdom in NODE_PATH. Exercise the serialized renderer functions without a live client.
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const wall = require('../scripts/wallpaper-video');
const patches = require('../scripts/theme-patches');
const dom = new JSDOM('<html data-wbs-theme-id="nebula"><body data-vscode-theme-name="IDE Night"><div id="root"><div class="teams-container"><div class="cr-input-container"></div></div></div></body></html>', { runScripts: 'outside-only', pretendToBeVisual: true });
const w = dom.window, doc = w.document;
const render = fn => w.eval('(' + fn.toString() + ')');
const sync = render(wall.syncStaticWallpaper), mount = render(wall.updateVideoInRenderer);
const tick = () => new Promise(resolve => setImmediate(resolve));
let clock = 0, seq = 0, draws = 0, plays = 0, pauses = 0, fetches = 0;
const timers = new Map(), live = new Set();
w.setTimeout = (f, ms) => { timers.set(++seq, { f, due: clock + ms }); return seq; };
w.clearTimeout = id => timers.delete(id);
function advance(ms) {
  clock += ms;
  for (const [id,t] of timers) if (t.due <= clock) { timers.delete(id); t.f(); }
}
w.URL.createObjectURL = () => { const u = 'blob:fixture-' + ++seq; live.add(u); return u; };
w.URL.revokeObjectURL = url => live.delete(url);
w.Image = class {
  naturalWidth = 1600; naturalHeight = 900;
  async decode() { if (this.src === 'bad') throw Error('unsupported'); }
};
w.HTMLCanvasElement.prototype.getContext = () => ({ filter: '', drawImage() { draws++; } });
w.HTMLCanvasElement.prototype.toBlob = cb => cb(new w.Blob(['image']));
w.fetch = async () => { fetches++; return { ok: true, blob: async () => new w.Blob(['video']) }; };
const media = w.HTMLMediaElement.prototype;
Object.defineProperty(media, 'paused', { get() { return !this.isPlaying; } });
media.play = async function () { plays++; this.isPlaying = true; };
media.pause = function () { pauses++; this.isPlaying = false; };
media.load = function () { if (this.hasAttribute('src')) this.dispatchEvent(new w.Event('loadeddata')); };
async function test() {
  sync('a', 6); await tick();
  const css = () => doc.querySelector('#wbs-static-wallpaper')?.textContent;
  assert.match(css(), /backdrop-filter:none/); assert.equal(live.size, 1);
  sync('a', 6); await tick(); assert.equal(draws, 1);
  w.innerWidth += 100; w.dispatchEvent(new w.Event('resize')); advance(120);
  w.dispatchEvent(new w.Event('resize')); advance(219); await tick(); assert.equal(draws, 1);
  advance(1); await tick(); assert.equal(draws, 2); assert.equal(live.size, 1);
  sync('b', 6); sync('c', 8); await tick(); assert.equal(draws, 3); assert.equal(live.size, 1);
  assert.equal(w.__wbsStaticWallpaper.src, 'c');
  sync('bad', 4); await tick(); assert.equal(css(), undefined); assert.equal(live.size, 0);
  sync('a', 6); await tick(); sync(null, 0); assert.equal(live.size, 0);
  assert.equal(w.__wbsStaticWallpaper, undefined);
  console.log('PASS static: reuse, resize debounce, latest wins, decode fallback, release');
  const options = { key: 'fixture', css: wall.VIDEO_LAYER_CSS };
  assert.equal(await mount(options), true); assert.equal(plays, 1);
  const scroll = () => doc.querySelector('.teams-container').dispatchEvent(new w.Event('scroll'));
  scroll(); advance(180); scroll(); advance(219);
  assert.equal(pauses, 1); assert.equal(plays, 1);
  await mount(options); assert.equal(fetches, 1); assert.equal(plays, 1);
  advance(1); assert.equal(plays, 2);
  scroll(); Object.defineProperty(doc, 'hidden', { configurable: true, value: true });
  doc.dispatchEvent(new w.Event('visibilitychange')); advance(500); assert.equal(plays, 2);
  delete doc.hidden; doc.dispatchEvent(new w.Event('visibilitychange')); assert.equal(plays, 3);
  scroll(); render(wall.disposeVideoInRenderer)(); scroll(); advance(500);
  assert.equal(plays, 3); assert.equal(live.size, 0); assert.equal(timers.size, 0);
  console.log('PASS video: nested scroll, 220ms quiet window, reapply, hidden, disposal');
  const style = doc.createElement('style'); style.textContent = patches.find(p => p.id === 'patch-110').css; doc.head.append(style);
  const target = doc.querySelector('.cr-input-container'), rule = style.sheet.cssRules[0];
  assert.equal(rule.style.getPropertyValue('backdrop-filter'), 'none');
  assert.ok(!target.matches(rule.selectorText));
  for (const mode of ['lite', 'turbo']) {
    doc.documentElement.dataset.wbsMotion = mode;
    assert.ok(target.matches(rule.selectorText)); assert.ok(!target.parentElement.matches(rule.selectorText));
  }
  doc.documentElement.removeAttribute('data-wbs-theme-id'); assert.ok(!target.matches(rule.selectorText));
  console.log('PASS motion: reduced component filters only in lite/turbo + nebula');
}
test().catch(e => { console.error(e); process.exitCode = 1; }).finally(() => w.close());
