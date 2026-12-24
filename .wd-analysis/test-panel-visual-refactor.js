'use strict';
/**
 * Phase 3 · corporate-trust 面板视觉自验证（纯 Node，无第三方依赖）
 *
 * 运行： node .wd-analysis/test-panel-visual-refactor.js
 * 从 scripts/inject.js 切出 CSS 字符串数组，断言 --wbx-* 令牌 / 四主题重映射 /
 * 修正 A/B/E3 / 选中态四线索 / 工业粗野清零 / aria 例外 / DOM 不变量 / 纯 CRLF。
 */
var fs = require('fs');
var path = require('path');
var cp = require('child_process');

var ROOT = path.resolve(__dirname, '..');
var SRC = path.join(ROOT, 'scripts', 'inject.js');
var rawBuf = fs.readFileSync(SRC);
var src = rawBuf.toString('utf8');

var passed = 0;
var failed = 0;
function ok(cond, name, detail) {
  if (cond) { passed++; return; }
  failed++;
  console.error('  FAIL  ' + name + (detail ? ' — ' + detail : ''));
}
function section(name) { console.log('  [' + name + ']'); }

/** 切出 css.textContent = [ ... ].join(''); 中的字符串条目并拼成完整 CSS */
function extractCss(text) {
  var head = 'css.textContent = [';
  var a = text.indexOf(head);
  if (a < 0) throw new Error('CSS array start not found');
  a += head.length;
  var b = text.indexOf("].join('');", a);
  if (b < 0) throw new Error('CSS array end not found');
  var region = text.slice(a, b);
  return region.split('\n').map(function (line) {
    var t = line.trim();
    if (!t || t.charAt(0) !== "'") return '';
    var end = t.lastIndexOf("'");
    if (end <= 0) return '';
    return t.slice(1, end);
  }).join('');
}

var css = extractCss(src);
function fromGit(ref) {
  try {
    return cp.execFileSync('git', ['show', ref + ':scripts/inject.js'], {
      cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024
    });
  } catch (e) { return null; }
}
var baseSrc = fromGit('e8a8d7a');
var baseCss = baseSrc ? extractCss(baseSrc) : null;
function count(str, re) { var m = str.match(re); return m ? m.length : 0; }

// ---------------------------------------------------------------- tokens
section('corporate-trust tokens (light)');
var lightTokens = [
  '--wbx-surface:#FFFFFF', '--wbx-surface-subtle:#F8FAFC', '--wbx-surface-sunken:#F1F5F9',
  '--wbx-text:#0F1722', '--wbx-text-secondary:#3B4657', '--wbx-text-muted:#5B6777',
  '--wbx-hairline:#E1E7EF', '--wbx-border-control:#78869A',
  '--wbx-accent:#15803D', '--wbx-accent-strong:#166534',
  '--wbx-accent-soft:#ECFDF3', '--wbx-on-accent:#FFFFFF',
  '--wbx-success:#0E7F4B', '--wbx-danger:#C0362C',
  '--wbx-s1:4px', '--wbx-s2:8px', '--wbx-s3:12px', '--wbx-s4:16px',
  '--wbx-s5:20px', '--wbx-s6:24px',
  '--wbx-r-panel:16px', '--wbx-r-card:12px', '--wbx-r-control:8px', '--wbx-r-pill:999px',
  '--wbx-hairline-w:1px',
  '--wbx-shadow-panel:0 12px 40px rgba(15,23,34,0.10)',
  '--wbx-shadow-popover:0 12px 32px rgba(15,23,34,0.14)',
  '--wbx-dur-fast:120ms', '--wbx-dur-base:200ms', '--wbx-dur-pop:160ms',
  '--wbx-ease:cubic-bezier(0.4,0,0.2,1)',
  '--wbx-ease-enter:cubic-bezier(0.22,1,0.36,1)', '--wbx-shift:6px',
  '--wbx-fs-panel-title:16px', '--wbx-fs-card-title:14px', '--wbx-fs-body:14px',
  '--wbx-fs-row:14px', '--wbx-fs-meta:12px', '--wbx-fs-tab:13px',
  '--wbx-fs-btn:13px', '--wbx-fs-stat:20px', '--wbx-fs-version:12px',
  '--wbx-font-display:"Avenir Next",Avenir,"Segoe UI Variable Display","Segoe UI",sans-serif',
  '--wbx-font-body:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif',
  '--wbx-font-micro:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'
];
lightTokens.forEach(function (t) { ok(css.indexOf(t) >= 0, 'light token ' + t); });

section('four theme blocks');
var themes = [
  ['dark', '--wbx-surface:#161B22', '--wbx-surface-subtle:#1D2430', '--wbx-surface-sunken:#273140',
    '--wbx-text:#F2F5F9', '--wbx-text-secondary:#B9C4D4', '--wbx-text-muted:#93A1B5',
    '--wbx-hairline:#2C3644', '--wbx-border-control:#6E7E94', '--wbx-accent:#22C55E',
    '--wbx-accent-strong:#4ADE80', '--wbx-accent-soft:#123524', '--wbx-on-accent:#101828',
    '--wbx-success:#5ED7A0', '--wbx-danger:#FF8A80', '--wbs-primary-rgb:74,222,128'],
  ['cyber-purple', '--wbx-surface:#191628', '--wbx-surface-subtle:#221D33',
    '--wbx-surface-sunken:#2C2542', '--wbx-text:#F4F1FF', '--wbx-text-secondary:#C8BEE8',
    '--wbx-text-muted:#A89CCB', '--wbx-hairline:#332C4A', '--wbx-border-control:#8478B8',
    '--wbx-accent:#22C55E', '--wbx-accent-strong:#4ADE80', '--wbx-accent-soft:#1B3A2D',
    '--wbx-on-accent:#1A1430', '--wbx-success:#5ED7A0', '--wbx-danger:#FF8A80',
    '--wbs-primary-rgb:74,222,128'],
  ['nebula', '--wbx-surface:#121426', '--wbx-surface-subtle:#1B1E38',
    '--wbx-surface-sunken:#262A4A', '--wbx-text:#F2F4FF', '--wbx-text-secondary:#C4CCF0',
    '--wbx-text-muted:#9DA8D4', '--wbx-hairline:#262B4A', '--wbx-border-control:#7C8ABF',
    '--wbx-accent:#22C55E', '--wbx-accent-strong:#4ADE80', '--wbx-accent-soft:#17352A',
    '--wbx-on-accent:#0E1124', '--wbx-success:#5ED7A0', '--wbx-danger:#FF8A80',
    '--wbs-primary-rgb:74,222,128']
];
themes.forEach(function (entry) {
  var name = entry[0];
  entry.slice(1).forEach(function (t) { ok(css.indexOf(t) >= 0, name + ' token ' + t); });
});
ok(css.indexOf('--wbs-primary-rgb:22,101,52') >= 0, 'light --wbs-primary-rgb derived from #166534');

// 修正 B / E3 的精确值：控件边界不得回退成旧橙/旧工业灰
ok(css.indexOf('--wbx-border-control:#78869A') >= 0, 'correction B: light border-control #78869A');
ok(css.indexOf('--wbx-border-control:#6E7E94') >= 0, 'correction E3: dark border-control #6E7E94');
ok(css.indexOf('--wbx-border-control:#78869A') >= 0 && css.indexOf('--wbx-border-control:#8492A6') < 0,
  'no rejected #8492A6 border-control');
ok(css.indexOf('html[data-wbs-theme-id="cyber-purple"] [data-wbs-panel-overlay]') >= 0, 'cyber overlay scope');
ok(css.indexOf('html[data-wbs-theme-id="nebula"] .wbs-panel') >= 0, 'nebula panel scope');

// 令牌只写在面板与浮层作用域，绝不写 html 根
ok(!/html\s*\{[^}]*--wbx-/.test(css), 'no --wbx-* on html root');
ok(/\.wbs-panel,\[data-wbs-panel-overlay\]\{[^}]*--wbx-surface:#FFFFFF/.test(css), 'light tokens scoped to panel + overlay');

// ------------------------------------------------------------- remapping
section('legacy consumer remapping');
[
  '--wb-bg-popover:var(--wbx-surface)',
  '--wb-bg-secondary:var(--wbx-surface-subtle)',
  '--wb-bg-tertiary:var(--wbx-surface-sunken)',
  '--wb-border-subtle:var(--wbx-hairline)',
  '--wb-border-default:var(--wbx-hairline)',
  '--wb-color-text-primary:var(--wbx-text)',
  '--wb-color-text-secondary:var(--wbx-text-secondary)',
  '--wb-color-text-tertiary:var(--wbx-text-muted)',
  '--wb-button-primary-bg:var(--wbx-accent-strong)',
  '--wb-button-primary-fg:var(--wbx-on-accent)',
  '--wbs-primary:var(--wbx-accent-strong)',
  '--wbs-primary-ink:var(--wbx-accent-strong)',
  '--wbs-primary-soft:var(--wbx-accent-soft)',
  '--wbs-btn-primary:var(--wbx-accent-strong)',
  '--wbs-btn-primary-fg:var(--wbx-on-accent)',
  '--wbs-btn-secondary:var(--wbx-surface)',
  '--wbs-btn-secondary-fg:var(--wbx-text)',
  '--wbs-btn-quiet-fg:var(--wbx-text-muted)',
  '--wbs-btn-radius:var(--wbx-r-control)'
].forEach(function (t) { ok(css.indexOf(t) >= 0, 'remap ' + t); });

// 面板外 .wbs-root / 持久浮层主题色统一为品牌绿，紫色残留必须清零
ok(count(css, /--wbs-primary:#22c55e/g) === 2, 'light + dark --wbs-primary both brand green', 'hits=' + count(css, /--wbs-primary:#22c55e/g));
ok(css.indexOf('#7f77dd') < 0, 'no purple #7f77dd residue anywhere');

// ----------------------------------------------------- contrast matrix
section('contrast matrix: 16 border pairs + muted x4 per theme');
function blockFrom(marker) {
  var i = css.indexOf(marker);
  if (i < 0) return '';
  var open = css.indexOf('{', i), close = css.indexOf('}', open);
  return css.slice(open + 1, close);
}
function token(block, name) {
  var m = block.match(new RegExp(name + ':([^;}]+)'));
  return m ? m[1].trim() : null;
}
var THEME_BLOCKS = [
  ['light', blockFrom('.wbs-panel,[data-wbs-panel-overlay]{/* 令牌用途隔离')],
  ['dark', blockFrom('html.cb-dark .wbs-panel,html.cb-dark [data-wbs-panel-overlay],')],
  ['cyber', blockFrom('html[data-wbs-theme-id="cyber-purple"] .wbs-panel,html[data-wbs-theme-id="cyber-purple"] [data-wbs-panel-overlay]{')],
  ['nebula', blockFrom('html[data-wbs-theme-id="nebula"] .wbs-panel,html[data-wbs-theme-id="nebula"] [data-wbs-panel-overlay]{')]
];
function lum(hex) {
  var s = String(hex).replace('#', '');
  if (s.length === 3) s = s.split('').map(function (c) { return c + c; }).join('');
  var v = [0, 2, 4].map(function (i) { return parseInt(s.slice(i, i + 2), 16) / 255; })
    .map(function (c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
function contrast(a, b) {
  var x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
var BACKGROUNDS = [['surface', '--wbx-surface'], ['subtle', '--wbx-surface-subtle'],
  ['sunken', '--wbx-surface-sunken'], ['soft', '--wbx-accent-soft']];
var calculationRecord = [];
THEME_BLOCKS.forEach(function (pair) {
  var name = pair[0], block = pair[1];
  var border = token(block, '--wbx-border-control');
  var muted = token(block, '--wbx-text-muted');
  ok(!!border && !!muted, name + ' border/muted tokens extractable', 'block=' + block.slice(0, 60));
  BACKGROUNDS.forEach(function (pair) {
    var bg = pair[0], bgv = token(block, pair[1]);
    if (!border || !bgv) return;
    var r = contrast(border, bgv);
    calculationRecord.push(name + ' border ' + border + ' / ' + bg + ' ' + bgv + ' = ' + r.toFixed(2) + ':1');
    ok(r >= 3, name + ' border on ' + bg + ' >= 3:1', r.toFixed(2) + ':1');
  });
  BACKGROUNDS.forEach(function (pair) {
    var bg = pair[0], bgv = token(block, pair[1]);
    if (!muted || !bgv) return;
    var r = contrast(muted, bgv);
    calculationRecord.push(name + ' muted ' + muted + ' / ' + bg + ' ' + bgv + ' = ' + r.toFixed(2) + ':1');
    ok(r >= 4.5, name + ' muted on ' + bg + ' >= 4.5:1', r.toFixed(2) + ':1');
  });
});
console.log('  -- contrast calculation record --');
calculationRecord.forEach(function (line) { console.log('    ' + line); });
// 绿版 dark 正文：dark muted #93A1B5 on accent-soft #123524，单独断言并留档
var darkBlock = THEME_BLOCKS[1][1];
var thinnest = contrast(token(darkBlock, '--wbx-text-muted'), token(darkBlock, '--wbx-accent-soft'));
ok(Math.abs(thinnest - 5.13) < 0.02, 'dark muted on soft = 5.13:1 (headroom 0.63)', thinnest.toFixed(2) + ':1');
ok(thinnest >= 4.5, 'thinnest body copy >= 4.5:1', thinnest.toFixed(2) + ':1');
[['light', 5.45], ['dark', 5.13], ['cyber', 4.90], ['nebula', 5.69]].forEach(function (ref) {
  var b = THEME_BLOCKS.filter(function (p) { return p[0] === ref[0]; })[0][1];
  var r = contrast(token(b, '--wbx-text-muted'), token(b, '--wbx-accent-soft'));
  ok(Math.abs(r - ref[1]) < 0.02, ref[0] + ' muted/soft reference ' + ref[1].toFixed(2), r.toFixed(2) + ':1');
});
ok(css.indexOf('--wbx-border-control:#6E7E94') >= 0 && css.indexOf('--wbx-border-control:#64748B') < 0,
  'dark border-control is corrected #6E7E94, rejected #64748B absent');
section('token usage-isolation comments');
[
  '--wbx-hairline 仅装饰发丝线',
  '--wbx-border-control 仅 UI 组件边界',
  '--wbx-accent 原始品牌蓝永不承载文字',
  '--wbx-accent-strong 用于文字/实心按钮/焦点环'
].forEach(function (note) { ok(css.indexOf(note) >= 0, 'token comment: ' + note); });

// ------------------------------------------------------- structure rules
section('component rules');
ok(/\.wbs-panel\{position:absolute[^}]*background:var\(--wbx-surface\);border:var\(--wbx-hairline-w\) solid var\(--wbx-hairline\);border-radius:var\(--wbx-r-panel\);box-shadow:var\(--wbx-shadow-panel\)[^}]*backdrop-filter:none/.test(css),
  'panel: solid surface / hairline / r16 / soft shadow / no blur');
ok(/\.wbs-head\{[^}]*padding:var\(--wbx-s4\) calc\(var\(--wbx-s4\) \+ var\(--wbx-s1\)\/2\) var\(--wbx-s3\)[^}]*border-bottom:var\(--wbx-hairline-w\) solid var\(--wbx-hairline\)[^}]*background:var\(--wbx-surface\)/.test(css),
  'head: 16/18/12 padding + hairline + solid surface');
ok(/\.wbs-title\{font-family:var\(--wbx-font-display\);font-size:var\(--wbx-fs-panel-title\);line-height:1\.35;font-weight:600;letter-spacing:-\.01em;color:var\(--wbx-text\)/.test(css),
  'title: 16px/600/1.35 and token color');
ok(/\.wbs-version-line\{[^}]*font-size:var\(--wbx-fs-version\)[^}]*font-variant-numeric:tabular-nums;font-family:var\(--wbx-font-micro\)/.test(css) &&
  css.indexOf('.wbs-version-line{') >= 0 && !/\.wbs-version-line\{[^}]*text-transform:uppercase/.test(css),
  'version line: 12px mono tabular, no uppercase');
ok(/\.wbs-btn-close\{[^}]*min-width:24px;min-height:24px[^}]*border-radius:var\(--wbx-r-control\)/.test(css) &&
  /\.wbs-btn-close:hover\{color:var\(--wbx-text\);background:var\(--wbx-surface-sunken\)\}/.test(css),
  'close button: >=24x24 hot zone, r8, sunken hover');
ok(/\.wbs-tabs\{[^}]*grid-template-columns:repeat\(5,1fr\)[^}]*gap:var\(--wbx-s1\)[^}]*background:var\(--wbx-surface\)/.test(css),
  'tabs: 5-col grid, token gap, solid surface');
ok(css.indexOf('@media(max-width:520px){.wbs-tabs,html[data-wbs-language="en"] .wbs-tabs{grid-template-columns:repeat(auto-fit,minmax(84px,1fr))}}') >= 0,
  'tabs <=520px auto-fit preserved');
ok(/\.wbs-tab\{[^}]*border-radius:var\(--wbx-r-control\)[^}]*color:var\(--wbx-text-muted\)[^}]*font-size:var\(--wbx-fs-tab\);font-weight:500/.test(css),
  'inactive tab: r8 / muted / 13px-500');
ok(/\.wbs-body\{overflow-y:auto;padding:var\(--wbx-s3\) var\(--wbx-s3\) var\(--wbx-s2\);flex:1;min-height:0\}/.test(css) &&
  css.indexOf('padding:10px 10px 6px') < 0 && css.indexOf('118px') < 0,
  'body: single token padding, legacy declaration removed');
ok(css.indexOf('.wbs-body:has(>[data-pane="account"].active){max-height:none;overflow:hidden}') >= 0 &&
  css.indexOf('.wbs-body:has(>[data-pane="spaces"].active){max-height:none;overflow:hidden}') >= 0,
  'A11 :has() exceptions intact');
ok(/\.wbs-pcard\{background:var\(--wbx-surface-subtle\);border:var\(--wbx-hairline-w\) solid var\(--wbx-hairline\);border-radius:var\(--wbx-r-card\)[^}]*margin-bottom:var\(--wbx-s2\)\}/.test(css),
  'pcard: solid subtle + hairline + r12, no shadow/blur');
ok(/\.wbs-acct-list\{flex:1;min-height:0;overflow-y:auto;padding-right:var\(--wbx-s1\)\}/.test(css) &&
  css.indexOf('.wbs-acct-list .wbs-card{border-bottom:var(--wbx-hairline-w) solid var(--wbx-hairline)}') >= 0,
  'account list: flex scroll + inter-row hairline');
[['.wbs-sess-filters', 'flex-wrap:wrap'], ['.wbs-sess-batchbar', 'flex-wrap:wrap'], ['.wbs-model-batchbar', 'flex-wrap:wrap']].forEach(function (p) {
  ok(new RegExp(p[0] + '\\{[^}]*' + p[1]).test(css), p[0] + ' keeps wrap');
});
ok(/\.wbs-modal\{width:min\(360px,calc\(100% - 28px\)\)[^}]*max-height:calc\(100% - 76px\)[^}]*background:var\(--wbx-surface\);border:var\(--wbx-hairline-w\) solid var\(--wbx-hairline\);border-radius:var\(--wbx-r-modal\)[^}]*box-shadow:var\(--wbx-shadow-popover\)/.test(css),
  'modal: r14 / hairline / popover shadow / internal scroll');
ok(/\.wbs-status-popover\{[^}]*border:var\(--wbx-hairline-w\) solid var\(--wbx-hairline\);border-radius:var\(--wbx-r-card\);background:var\(--wbx-surface\)[^}]*box-shadow:var\(--wbx-shadow-popover\)/.test(css),
  'status popover: solid surface + hairline + r12');
ok(/\.wbs-ops-popover\{[^}]*background:var\(--wbx-surface\)[^}]*border:var\(--wbx-hairline-w\) solid var\(--wbx-hairline\);border-radius:var\(--wbx-r-card\);box-shadow:var\(--wbx-shadow-popover\)/.test(css),
  'ops popover: solid surface + hairline + r12');
ok(/\.wbs-empty\{[^}]*color:var\(--wbx-text-muted\);padding:28px 12px;font-size:var\(--wbx-fs-body\);line-height:1\.6;border:0;background:transparent\}/.test(css),
  'empty: centered muted / 28px 12px / no ink dashed frame');
ok(css.indexOf('.wbs-empty button,.wbs-auto-empty button,.wbs-space-empty button{min-height:var(--wbx-btn-h)}') >= 0 &&
  css.indexOf('.wbs-empty button,.wbs-auto-empty button,.wbs-space-empty button{min-height:var(--wbx-touch)}') >= 0,
  'empty next-action button >=28px, >=44px at 340px');

// ------------------------------------------------------- selected cues
section('selected-state four cues');
ok(/\.wbs-tab\.active\{border-color:var\(--wbx-accent-strong\);background:var\(--wbx-accent-soft\);box-shadow:inset 3px 0 0 var\(--wbx-accent-strong\);color:var\(--wbx-accent-strong\);font-weight:600\}/.test(css),
  'active tab: soft bg + strong border + inset bar + strong text + 600');
ok(/\.wbs-card\.cur\{background:var\(--wbx-accent-soft\);border-color:var\(--wbx-accent-strong\);box-shadow:inset 3px 0 0 var\(--wbx-accent-strong\);color:var\(--wbx-text\)\}/.test(css) &&
  /\.wbs-card\.cur \.wbs-name\{font-weight:600;color:var\(--wbx-accent-strong\)\}/.test(css),
  'current card: soft bg + strong border + inset bar + strong name');
ok(/\.wbs-panel \.wbs-tab\.active,\.wbs-panel \.wbs-sess-seg-btn\.active,\.wbs-panel \.wbs-model-tab\.active\{border-color:var\(--wbx-accent-strong\);background:var\(--wbx-accent-soft\)/.test(css),
  'deep active rule closed with four cues');
ok(css.indexOf('.wbs-root .wbs-tab.active,.wbs-root .wbs-sess-seg-btn.active,.wbs-root .wbs-model-tab.active{border-color:transparent') < 0,
  'old deep solid-blue active rule removed');

// ------------------------------------------------------- contrast guards
section('accent / hairline discipline');
ok(css.indexOf('color:var(--wbx-accent)') < 0, 'raw --wbx-accent never carries text');
ok(!/border:[^;]*var\(--wbx-hairline\)[^;]*(button|input|select)/i.test(css),
  'hairline is not a control border');
ok(css.indexOf('outline:2px solid var(--wbx-accent-strong);outline-offset:2px') >= 0,
  'focus ring uses accent-strong');
ok(css.indexOf('outline:2px solid var(--wbx-hairline)') < 0, 'hairline never used as focus ring');
ok(css.indexOf('border:var(--wbx-hairline-w) solid var(--wbx-border-control)') >= 0,
  'control border uses border-control token');
ok(/\.wbs-badge\.success,\.wbs-sess-done[^}]*color:var\(--wbx-success\)/.test(css) &&
  /\.wbs-badge\.danger[^}]*color:var\(--wbx-danger\)/.test(css),
  'status colors are text-only on neutral pill');
ok(!/background:var\(--wbx-danger\)/.test(css) && !/background:var\(--wbx-success\)/.test(css),
  'no solid red/green fills');

// ------------------------------------------------------------ tail rules
section('tail rules');
var tail = css.slice(-7000);
ok(tail.indexOf('.wbs-panel :is(button,a,input,select,textarea,summary,[tabindex="0"]):focus-visible{outline:2px solid var(--wbx-accent-strong);outline-offset:2px}') >= 0,
  'strong focus ring appended at tail');
ok(tail.indexOf('@media(prefers-reduced-motion:reduce){.wbs-panel{--wbx-dur-fast:.01ms;--wbx-dur-base:.01ms;--wbx-dur-pop:.01ms;--wbx-shift:0px}}') >= 0,
  'reduced-motion token block appended at tail');
ok(tail.indexOf('@media(max-width:340px){.wbs-tab span{white-space:normal;line-height:1.3}') >= 0,
  '340px tab rule appended at tail');
ok(tail.indexOf('min-height:var(--wbx-touch)') >= 0, '340px touch target >=44px');
ok(tail.indexOf('.wbs-panel :is(.wbs-ops-popover,.wbs-modal){animation:none;transform:translateY(0);transition:opacity var(--wbx-dur-pop) var(--wbx-ease-enter)') >= 0 &&
  tail.indexOf('@starting-style{.wbs-panel :is(.wbs-ops-popover,.wbs-modal){opacity:0;transform:translateY(var(--wbx-shift))}}') >= 0,
  'popover one-shot entrance via opacity + translateY(--wbx-shift)');

// ------------------------------------------------------ no new forbidden
section('industrial residue must be zero');
ok(css.indexOf('--wds-') < 0 && src.indexOf('wds-') < 0, '--wds- / wds- zero hits');
['#F2F1EC', '#E9E7DE', '#E3E0D5', '#1B1B18', '#262622', '#30302B', '#141414', '#625F56',
  '#A9A59A', '#E8540B', '#FF8B3D', '#A83604', 'Archivo', 'Arial Narrow', 'IBM Plex Mono',
  '--wds-font-ui', '4px 4px 0'].forEach(function (token) {
  ok(src.indexOf(token) < 0, 'industrial token removed: ' + token);
});
ok(css.indexOf('@media(max-width:400px){.wbs-tab') < 0, 'old industrial 400px tab patch removed');
ok(css.indexOf('.wbs-tab{white-space:normal;text-overflow:clip;min-height:40px}') >= 0, '340px tab wraps with 40px min-height');
ok(!/\.wbs-panel\{[^}]*border-radius:0/.test(css) && !/\.wbs-pcard\{[^}]*border-radius:0/.test(css),
  'no square panel / pcard');
ok(!/\.wbs-panel :is\([^}]*border:var\(--wds/.test(css), 'no industrial hard-border override');

section('no new gradients / blur / !important / keyframes');
if (!baseCss) { ok(true, 'baseline unavailable, comparison skipped'); }
else {
  ['!important', 'gradient\\(', '@keyframes', 'backdrop-filter:\\s*blur', '-webkit-backdrop-filter:\\s*blur'].forEach(function (re) {
    var now = count(css, new RegExp(re, 'g'));
    var before = count(baseCss, new RegExp(re, 'g'));
    ok(now <= before, 'no new ' + re, 'BASE=' + before + ' NOW=' + now);
  });
}
ok(!/!important/.test(css.slice(css.lastIndexOf('--wbx-surface:#FFFFFF'), css.lastIndexOf('--wbx-surface:#FFFFFF') + 3000)), 'no !important in corporate-trust block');

// -------------------------------------------------------- aria exceptions
section('three authorized aria exceptions + A15');
ok(/<button class="wbs-btn-close"[^>]*aria-label="关闭面板"/.test(src), 'close button aria-label present');
ok(src.indexOf("'关闭面板': 'Close panel',") >= 0, 'close panel label in i18n dictionary');
var tabRegion = src.slice(src.indexOf('<div class="wbs-tabs">'), src.indexOf('<div class="wbs-body">'));
var tabButtons = (tabRegion.match(/<button class="wbs-tab/g) || []).length;
var tabHidden = (tabRegion.match(/<svg[^>]*aria-hidden="true"/g) || []).length;
var tabSvg = (tabRegion.match(/<svg /g) || []).length;
var tabNames = (tabRegion.match(/data-tab="[^"]+"/g) || []).map(function (s) { return s.slice(10, -1); });
var paneNames = (src.match(/<div class="wbs-pane[^"]*" data-pane="[^"]+"/g) || []).map(function (s) { return s.match(/data-pane="([^"]+)"/)[1]; });
var coreTabNames = ['account','credits','theme','sessions','spaces','models','enhance','token','automations','pc','about'];
ok(tabButtons === tabNames.length && tabButtons > 0 && new Set(tabNames).size === tabNames.length && coreTabNames.every(function (name) { return tabNames.includes(name) && paneNames.includes(name); }) && tabNames.every(function (name) { return paneNames.includes(name); }), 'every tab has a unique matching pane', 'got ' + tabButtons + ' tabs=' + tabNames.join(',') + ' panes=' + paneNames.join(','));
ok(tabSvg === tabButtons && tabHidden === tabButtons, 'every decorative tab SVG aria-hidden', 'svg=' + tabSvg + ' hidden=' + tabHidden);
ok(src.indexOf("toggleBtn.setAttribute('aria-label', collapsed ? '展开成本详情' : '折叠成本详情');") >= 0,
  'cost toggle aria-label follows collapse state');
ok(src.indexOf('applyI18n(toggleBtn);') >= 0, 'cost toggle aria-label goes through i18n');
ok(src.indexOf("head.setAttribute('aria-expanded', collapsed ? 'false' : 'true');") >= 0,
  'setupFoldCard keeps aria-expanded in sync');
ok(src.indexOf("'折叠成本详情': 'Collapse cost details',") >= 0 &&
  src.indexOf("'展开成本详情': 'Expand cost details',") >= 0, 'cost labels in i18n dictionary');

// ------------------------------------------------------- DOM invariants
section('DOM invariants');
ok((src.match(/data-tab="/g) || []).length >= 9, 'data-tab attributes intact');
ok((src.match(/data-pane="/g) || []).length >= 9, 'data-pane attributes intact');
ok(src.indexOf('id="wbs-cost-toggle"') >= 0 && src.indexOf('id="wbs-cost-body"') >= 0, 'cost card DOM intact');
ok(src.indexOf('data-act="close"') >= 0, 'close action binding intact');
ok(src.indexOf('.wbs-panel.show{display:flex}') >= 0, 'panel show rule intact');
ok(src.indexOf("].join('');") >= 0, 'CSS array join intact');
['pollSessionExport', 'is-loading', 'applyI18n', 'setupFoldCard', 'creditOpacity', 'data-wbs-panel-overlay'].forEach(function (k) {
  ok(src.indexOf(k) >= 0, 'behaviour marker ' + k + ' intact');
});
ok(!/\stabindex="[1-9]"/.test(src), 'no positive tabindex introduced');

// -------------------------------------------------- green accent (Phase 2)
section('green accent + button/segment/empty-state fixes');
['--wbx-accent-strong-hover:#14532D', '--wbx-accent-strong-hover:#86EFAC'].forEach(function (t) {
  ok(css.indexOf(t) >= 0, 'green hover token ' + t);
});
[
  '--wb-button-primary-bg-disabled:var(--wbx-control-disabled-bg)',
  '--wb-button-primary-fg-disabled:var(--wbx-control-disabled-fg)',
  '--wbs-ring-growth:var(--wbx-accent-strong)',
  '--wbx-shadow-pill:0 1px 3px color-mix(in srgb,var(--wbx-text) 12%,transparent)',
  '--wbx-control-disabled-bg:var(--wbx-surface-sunken)',
  '--wbx-control-disabled-fg:var(--wbx-text-muted)'
].forEach(function (t) { ok(css.indexOf(t) >= 0, 'green remap ' + t); });
THEME_BLOCKS.forEach(function (pair) {
  var name = pair[0], block = pair[1];
  var strong = token(block, '--wbx-accent-strong');
  var on = token(block, '--wbx-on-accent');
  var accent = token(block, '--wbx-accent');
  ok(!!strong && !!on && !!accent, name + ' green tokens extractable');
  if (!strong || !on || !accent) return;
  BACKGROUNDS.forEach(function (bgPair) {
    var bgv = token(block, bgPair[1]);
    if (!bgv) return;
    ok(contrast(strong, bgv) >= 4.5, name + ' strong on ' + bgPair[0] + ' >= 4.5:1', contrast(strong, bgv).toFixed(2) + ':1');
    ok(contrast(accent, bgv) >= 3, name + ' accent non-text on ' + bgPair[0] + ' >= 3:1', contrast(accent, bgv).toFixed(2) + ':1');
  });
  ok(contrast(on, strong) >= 4.5, name + ' on-accent on strong >= 4.5:1', contrast(on, strong).toFixed(2) + ':1');
});
ok(Math.abs(contrast('#FFFFFF', '#166534') - 7.13) < 0.02, 'light strong/white 7.13');
ok(Math.abs(contrast('#FFFFFF', '#14532D') - 9.11) < 0.02, 'light on-accent/hover 9.11');
ok(Math.abs(contrast('#101828', '#4ADE80') - 10.18) < 0.02, 'dark on-accent/strong 10.18');
ok(Math.abs(contrast('#101828', '#86EFAC') - 12.64) < 0.02, 'dark on-accent/hover 12.64');
ok(css.indexOf('.wbs-panel .wbs-logout-btn.wbs-login-btn:hover,.wbs-panel .wbs-logout-btn.wbs-login-btn:focus-visible{border-color:var(--wbx-accent-strong-hover);background:var(--wbx-accent-strong-hover);color:var(--wbx-on-accent)}') >= 0,
  'login hover/focus uses strong-hover + on-accent');
ok(css.indexOf('.wbs-sess-delbtn:hover,.wbs-sess-delbtn.armed{border-color:var(--wbx-danger);background:var(--wbx-surface-sunken);color:var(--wbx-danger)}') >= 0,
  'danger button neutral fill, no solid danger');
ok(css.indexOf('.wbs-growth-task-action.is-auto{border-color:var(--wbx-accent-strong);background:var(--wbx-surface);color:var(--wbx-accent-strong)}') >= 0,
  'growth auto task override');
ok(css.indexOf('.wbs-sess-done{margin-left:auto;border-color:var(--wbx-accent-strong);background:var(--wbx-accent-strong);color:var(--wbx-on-accent)}') >= 0,
  'sess-done hardcoded ink removed');
ok(css.indexOf('.wbs-status-popover.is-rate-limit-summary{width:min(420px,calc(100vw - 16px));max-width:calc(100vw - 16px);overflow-x:hidden}') >= 0,
  'rate-limit summary popover uses readable width without horizontal scroll');
ok(css.indexOf('.wbs-model-rate-limit-summary-row{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1.6fr);align-items:start;gap:4px 8px') >= 0,
  'rate-limit summary row gives model/label/reset real columns');
ok(css.indexOf('.wbs-model-rate-limit-summary-row .wbs-model-rate-limit-model{text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}') >= 0,
  'rate-limit model name ellipsis instead of overlapping next column');
ok(css.indexOf('.wbs-model-rate-limit-summary-row .wbs-model-rate-limit-reset{text-align:right;white-space:normal}') >= 0,
  'rate-limit reset time wraps instead of overlapping label');
ok(css.indexOf('.wbs-model-rate-limit-detail{grid-template-columns:8px minmax(0,auto) minmax(0,1fr) minmax(0,auto) minmax(0,auto);gap:7px}') >= 0,
  'single-account rate-limit detail keeps every column shrinkable');
ok(css.indexOf('.wbs-model-rate-limit-detail .wbs-model-rate-limit-model{text-align:left;min-width:0;overflow:hidden;text-overflow:ellipsis}') >= 0,
  'single-account model name ellipsis');
ok(css.indexOf('.wbs-model-rate-limit-detail .wbs-model-rate-limit-reset{text-align:right;white-space:normal;overflow-wrap:anywhere}') >= 0,
  'single-account reset time wraps');
[
  ':is(#wbs-sess-range-seg,#wbs-sess-size-seg,.wbs-lang-seg){background:var(--wbx-surface-sunken)',
  ':is(#wbs-sess-range-seg,#wbs-sess-size-seg) .wbs-sess-seg-btn{flex:1;min-width:0',
  '.wbs-lang-seg .wbs-sess-seg-btn{flex:0 0 auto;min-width:76px;padding:var(--wbx-s2) var(--wbx-s3)',
  ':is(#wbs-sess-range-seg,#wbs-sess-size-seg,.wbs-lang-seg) .wbs-sess-seg-btn:not(.active):hover{background:var(--wbx-surface-subtle)',
  ':is(#wbs-sess-range-seg,#wbs-sess-size-seg,.wbs-lang-seg) .wbs-sess-seg-btn.active{border-color:transparent;background:var(--wbx-accent-strong);color:var(--wbx-on-accent);font-weight:600;box-shadow:var(--wbx-shadow-pill)}',
  '@media(max-width:520px){:is(#wbs-sess-range-seg,#wbs-sess-size-seg) .wbs-sess-seg-btn{padding:var(--wbx-s1) 0;white-space:normal;line-height:1.25}}',
  '@media(max-width:520px){.wbs-lang-seg .wbs-sess-seg-btn{min-width:72px;padding:var(--wbx-s1) var(--wbx-s2);white-space:nowrap}}'
].forEach(function (t) { ok(css.indexOf(t) >= 0, 'segment slider rule ' + t.slice(0, 58)); });
ok(css.indexOf('.wbs-lang-seg{flex:0 0 auto;width:max-content;max-width:100%;min-width:max-content;margin-bottom:0}') >= 0,
  'language segment sized to content, no equal 50/50 split');
ok(css.indexOf('.wbs-failover-card{margin:8px 0 var(--wbx-s2)}') >= 0,
  'failover card keeps bottom gap before account list');
var panelCssStart = css.indexOf('html[data-wbs-language="en"] .wbs-panel{width:min(880px,94vw)}');
ok(panelCssStart > 0, 'panel CSS start marker found');
var panelCss = panelCssStart > 0 ? css.slice(panelCssStart) : css;
// 作用域护栏：令牌 --wbx-* 只定义在 .wbs-panel / [data-wbs-panel-overlay]。
// 原 2 处无令牌作用域的蓝色字面已消除：
//  - 会话进度条改用 --wbs-primary（定义在 .wbs-root / 各持久浮层，均为品牌绿）
//  - 饼图焦点环改用 --wbx-accent-strong 并带 --wbs-primary 绿 fallback
// 用量/切号等浮层统一走 mountPersistentOverlay 挂 data-wbs-panel-overlay，令牌有效。
// 因此 --wb-accent-blue 全库零残留，无需白名单。
ok(panelCss.indexOf('--wb-accent-blue') < 0, 'no --wb-accent-blue in panel scope', 'hits=' + count(panelCss, /--wb-accent-blue/g));
ok(css.indexOf('background:var(--wbs-primary,var(--wb-button-primary-bg,#1f1f1f));transition:width .2s ease}') >= 0,
  'session copy progress uses brand-green --wbs-primary');
ok(css.indexOf('.wbs-pie-other>summary:focus-visible{outline:2px solid var(--wbx-accent-strong,var(--wbs-primary,#22c55e));outline-offset:-2px}') >= 0,
  'pie summary focus ring uses green token with green fallback');
// 仍在 .wbs-panel 作用域内的 6 处必须保持绿
[
  '.wbs-gw-mctx:focus-visible{outline:2px solid var(--wbx-accent-strong)',
  '.wbs-gw-ctx-input{width:54px;height:22px;',
  '.wbs-gw-ctx-ok{border-color:var(--wbx-accent-strong);color:var(--wbx-accent-strong)}',
  '.wbs-panel #wbs-bg-upload:is(:hover,.drag){background:var(--wd-wash);border-color:var(--wd-ink)}',
  '.wbs-avatar-option input:focus-visible+img{outline:2px solid var(--wbx-accent-strong)',
  '.wbs-account-order-row.drop-target{border-color:var(--wbx-accent-strong);background:var(--wb-bg-hover)}'
].forEach(function (s) { ok(panelCss.indexOf(s) >= 0, 'in-scope selector stays green: ' + s.slice(0, 44)); });
ok(count(css, /--wb-accent-blue/g) === 0, 'zero --wb-accent-blue remains (all surfaces brand green)', 'hits=' + count(css, /--wb-accent-blue/g));
ok(count(src, /data-sess-reset-filters/g) === 2, 'reset-filter attr only at render + handler', 'got ' + count(src, /data-sess-reset-filters/g));
ok(src.indexOf("if (sessionsState.uid !== undefined || sessionsState.range !== 'all' || sessionsState.minBytes > 0) {") >= 0,
  'empty-state filter branch');
ok(src.indexOf('当前筛选下没有会话<button class="wbs-sess-bbtn primary wbs-empty-action" type="button" data-sess-reset-filters>清除筛选</button>') >= 0,
  'filtered empty state has clear-filters action');
ok(src.indexOf('还没有会话<div>在 WorkBuddy 中开始对话后会出现在这里。</div>') >= 0,
  'unfiltered empty state has no action button');
ok(src.indexOf("'清除筛选': 'Clear filters',") >= 0 &&
   src.indexOf("'还没有会话': 'No sessions yet',") >= 0 &&
   src.indexOf("'在 WorkBuddy 中开始对话后会出现在这里。': 'Sessions appear here after you start a conversation in WorkBuddy.',") >= 0,
  'empty-state i18n dictionary entries');
ok(src.indexOf("sessListEl.addEventListener('click', function (e) {") >= 0 &&
   src.indexOf('          if (accountSel) accountSel.focus();\r\n          loadSessions();') >= 0,
  'clear-filters handler wired with focus before loadSessions');
ok(src.indexOf("'.wbs-empty-action{display:block;margin:var(--wbx-s2) auto 0}',") >= 0,
  'empty action button styling');

// ------------------------------------------------------------- line endings
section('file integrity');
var raw = rawBuf.toString('binary');
var lf = (raw.match(/\n/g) || []).length;
var crlf = (raw.match(/\r\n/g) || []).length;
ok(lf === crlf && lf > 0, 'pure CRLF line endings', 'LF=' + lf + ' CRLF=' + crlf);
ok(rawBuf.toString('utf8').indexOf('\r\r') < 0, 'no doubled CR');

console.log('\npanel-visual-refactor: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
