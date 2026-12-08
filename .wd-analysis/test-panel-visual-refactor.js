'use strict';
/**
 * Phase 3 · brutalist-industrial 面板视觉重构自验证（纯 Node，无第三方依赖）
 *
 * 运行： node .wd-analysis/test-panel-visual-refactor.js
 * 从 scripts/inject.js 切出 CSS 字符串数组，断言令牌 / 主题 / 重映射 /
 * 高特异性覆盖 / aria 例外 / DOM 结构仍在，并与 HEAD 比对「不新增」项。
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
    // 条目形如  '....',  或  '....'
    var end = t.lastIndexOf("'");
    if (end <= 0) return '';
    return t.slice(1, end);
  }).join('');
}

var css = extractCss(src);
var headSrc;
try {
  headSrc = cp.execFileSync('git', ['show', 'HEAD:scripts/inject.js'], {
    cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024
  });
} catch (e) {
  headSrc = null;
}
var headCss = headSrc ? extractCss(headSrc) : null;

// ---------------------------------------------------------------- tokens
section('tokens');
var lightTokens = [
  '--wds-ground:#F2F1EC', '--wds-panel:#E9E7DE', '--wds-inset:#E3E0D5',
  '--wds-ink:#141414', '--wds-ink-2:#625F56', '--wds-rule:var(--wds-ink)',
  '--wds-rule-soft:#A9A59A', '--wds-signal:#E8540B', '--wds-signal-fill:#E8540B',
  '--wds-signal-ink:#A83604', '--wds-on-signal:#141414',
  '--wds-s1:4px', '--wds-s2:8px', '--wds-s3:12px', '--wds-s4:16px',
  '--wds-rule-w:1px', '--wds-radius:0', '--wds-shadow-hard:4px 4px 0 var(--wds-ink)',
  '--wds-dur-snap:120ms', '--wds-dur-enter:150ms',
  '--wds-ease:cubic-bezier(0.4,0,0.2,1)',
  '--wds-font-mono:"IBM Plex Mono"',
  '--wds-fs-brand:20px', '--wds-fs-display:clamp(2.6rem,3vw,2.8rem)',
  '--wds-fs-stat:24px', '--wds-fs-title:14px', '--wds-fs-body:15px',
  '--wds-fs-row:13px', '--wds-fs-meta:12px', '--wds-fs-label:10px'
];
lightTokens.forEach(function (t) { ok(css.indexOf(t) >= 0, 'light token ' + t); });

var darkTokens = [
  '--wds-ground:#1B1B18', '--wds-panel:#262622', '--wds-inset:#30302B',
  '--wds-ink:#F2F1EC', '--wds-ink-2:#B3AFA3', '--wds-rule-soft:#8A877E',
  '--wds-signal:#FF8B3D', '--wds-signal-fill:#FF8B3D',
  '--wds-signal-ink:#FF8B3D', '--wds-on-signal:#1B1B18'
];
darkTokens.forEach(function (t) { ok(css.indexOf(t) >= 0, 'dark token ' + t); });

// 令牌只写在 .wbs-panel / 面板浮层作用域，绝不写 html 根
ok(!/html\s*\{[^}]*--wds-/.test(css), 'no --wds-* on html root');
ok(/\.wbs-panel\{--wds-ground:#F2F1EC/.test(css), 'light tokens scoped to .wbs-panel');
[
  'html.cb-dark .wbs-panel', 'html[data-theme="dark"] .wbs-panel',
  'body[data-vscode-theme-name*="dark" i] .wbs-panel',
  'html[data-wbs-theme-id="dark"] .wbs-panel',
  'html[data-wbs-theme-id="cyber-purple"] .wbs-panel',
  'html[data-wbs-theme-id="nebula"] .wbs-panel'
].forEach(function (sel) { ok(css.indexOf(sel) >= 0, 'dark host ' + sel); });

// ------------------------------------------------------------- remapping
section('theme remapping');
[
  '--wb-bg-popover:var(--wds-ground)',
  '--wb-bg-secondary:var(--wds-panel)',
  '--wb-bg-tertiary:var(--wds-inset)',
  '--wb-border-subtle:var(--wds-rule)',
  '--wb-color-text-primary:var(--wds-ink)',
  '--wb-color-text-secondary:var(--wds-ink-2)',
  '--wb-button-primary-bg:var(--wds-signal-fill)',
  '--wb-button-primary-fg:var(--wds-on-signal)',
  '--wb-button-primary-bg-hover:var(--wds-signal-fill)',
  '--wbs-primary:var(--wds-signal-fill)',
  '--wbs-primary-ink:var(--wds-signal-ink)',
  '--wbs-btn-primary:var(--wds-signal-fill)',
  '--wbs-btn-primary-fg:var(--wds-on-signal)',
  '--wbs-btn-secondary:var(--wds-panel)',
  '--wbs-btn-secondary-fg:var(--wds-ink)',
  '--wbs-primary-rgb:232,84,11',
  '--wbs-primary-rgb:255,139,61'
].forEach(function (t) { ok(css.indexOf(t) >= 0, 'remap ' + t); });

// 面板外 .wbs-root 的紫 --wbs-primary 必须保持原值
ok(css.indexOf('--wbs-primary:#22c55e') >= 0, 'outside-panel light --wbs-primary untouched');
ok(css.indexOf('--wbs-primary:#7f77dd') >= 0, 'outside-panel dark --wbs-primary untouched');
ok(!/(?<![-\w])color:var\(--wbs-primary\)/.test(css), 'no bare color:var(--wbs-primary) in panel CSS');

// ------------------------------------------------------- structure rules
section('component rules');
ok(/\.wbs-panel\{position:absolute[^}]*background:var\(--wds-ground\)[^}]*border:var\(--wds-rule-w\) solid var\(--wds-ink\)[^}]*border-radius:var\(--wds-radius\)[^}]*box-shadow:none[^}]*backdrop-filter:none/.test(css),
  'panel ground / ink border / square / no shadow / no blur');
ok(/\.wbs-head\{[^}]*border-top:var\(--wds-rule-w\) solid var\(--wds-ink\)[^}]*border-bottom:var\(--wds-rule-w\) solid var\(--wds-ink\)/.test(css), 'head closed by rules');
ok(/\.wbs-tabs\{[^}]*grid-template-columns:repeat\(5,1fr\)[^}]*gap:var\(--wds-rule-w\)[^}]*background:var\(--wds-rule\)/.test(css), 'tabs 5-col grid with 1px rule gap');
ok(css.indexOf('@media(max-width:520px){.wbs-tabs,html[data-wbs-language="en"] .wbs-tabs{grid-template-columns:repeat(auto-fit,minmax(84px,1fr))}}') >= 0,
  'tabs <=520px auto-fit preserved');
ok(/\.wbs-tab\.active\{background:var\(--wds-signal-fill\);color:var\(--wds-on-signal\)/.test(css), 'active tab uses on-signal');
ok(/\.wbs-root \.wbs-tab\.active[^}]*border-color:var\(--wds-ink\);background:var\(--wbs-btn-primary\);color:var\(--wbs-btn-primary-fg\)/.test(css),
  'high-specificity active tab override closed');
ok(/\.wbs-card\.cur\{background:var\(--wds-signal-fill\);color:var\(--wds-on-signal\)[^}]*border-left:3px solid var\(--wds-ink\)/.test(css), 'current account ledger row');
['.wbs-sess-filters', '.wbs-sess-batchbar', '.wbs-model-batchbar'].forEach(function (sel) {
  ok(new RegExp(reEscape(sel) + '\\{[^}]*flex-wrap:wrap').test(css), sel + ' keeps wrap');
});
ok(/\.wbs-space-hero\{[^}]*grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/.test(css), 'space hero 4 cols');
ok(css.indexOf('@media(max-width:520px){.wbs-space-hero{grid-template-columns:repeat(2,minmax(0,1fr))}}') >= 0, 'space hero 2 cols at <=520px');
ok(/\.wbs-space-hero strong\{[^}]*font-size:var\(--wds-fs-display\)[^}]*line-height:\.95/.test(css), 'hero strong display size');
ok(/\.wbs-modal\{width:min\(360px,calc\(100% - 28px\)\)[^}]*border:var\(--wds-rule-w\) solid var\(--wds-ink\)/.test(css), 'modal square + ink border');
ok(/\.wbs-status-popover\{[^}]*max-width:min\(280px,calc\(100vw - 24px\)\)/.test(css), 'status popover max width');
ok(/\.wbs-ops-popover\{[^}]*max-width:min\(280px,calc\(100vw - 24px\)\)/.test(css), 'ops popover max width');

// ------------------------------------------------------- signal on-guard
section('contrast guards');
ok(/\.wbs-panel :is\(\.wbs-tab\.active,\.wbs-card\.cur,[^}]*\)\{border:var\(--wds-rule-w\) solid var\(--wds-ink\);box-shadow:none\}/.test(css),
  'every signal-fill control carries ink border');
ok(css.indexOf('.wbs-panel .wbs-credit-segment{--wbs-credit-theme-color:var(--wds-ink)') >= 0, 'credit base uses ink');
ok(css.indexOf('[style*="--wbs-credit-alpha:1.00000"]{--wbs-credit-theme-color:var(--wds-signal)') >= 0, '<=7d credit bucket uses signal');

// ------------------------------------------------------------ tail rules
section('tail rules (must be at end of CSS array)');
var tail = css.slice(-4200);
ok(tail.indexOf('.wbs-panel :is(button,a,input,select,textarea,summary,[tabindex="0"]):focus-visible{outline:2px solid var(--wds-ink);outline-offset:2px;border-radius:var(--wds-radius)}') >= 0,
  'ink focus ring appended at tail');
ok(tail.indexOf('@media(prefers-reduced-motion:reduce){.wbs-panel{--wds-dur-snap:.01ms;--wds-dur-enter:.01ms;--wds-shadow-hard:none}}') >= 0,
  'reduced-motion appended at tail');
ok(tail.indexOf('@media(max-width:400px){.wbs-tab svg{display:none}') >= 0, '340px tab rule appended at tail');
ok(tail.indexOf('html[data-wbs-theme-id="nebula"] .wbs-panel') >= 0, 'nebula glass override appended at tail');

// ------------------------------------------------------ no new forbidden
section('no new gradients / blur / !important / keyframes');
function count(str, re) { var m = str.match(re); return m ? m.length : 0; }
function cmpCount(name, re, allowDecrease) {
  if (!headCss) { ok(true, name + ' (HEAD unavailable, skipped)'); return; }
  var now = count(css, re), before = count(headCss, re);
  ok(now === before || (allowDecrease && now < before), name, 'HEAD=' + before + ' NOW=' + now);
}
cmpCount('!important', /!important/g, false);
cmpCount('gradient(', /gradient\(/g, false);
cmpCount('@keyframes', /@keyframes/g, false);
cmpCount('backdrop-filter:blur', /backdrop-filter:\s*blur/g, true);
cmpCount('-webkit-backdrop-filter:blur', /-webkit-backdrop-filter:\s*blur/g, true);

// -------------------------------------------------------- aria exceptions
section('three authorized aria exceptions');
ok(/<button class="wbs-btn-close"[^>]*aria-label="关闭面板"/.test(src), 'close button aria-label present');
ok(src.indexOf("'关闭面板': 'Close panel',") >= 0, 'close panel label in i18n dictionary');
// nine tab SVGs, all aria-hidden (3362 already had it before Phase 3)
var tabRegion = src.slice(src.indexOf('<div class="wbs-tabs">'), src.indexOf('<div class="wbs-body">'));
var tabButtons = (tabRegion.match(/<button class="wbs-tab/g) || []).length;
var tabHidden = (tabRegion.match(/<svg[^>]*aria-hidden="true"/g) || []).length;
var tabSvg = (tabRegion.match(/<svg /g) || []).length;
ok(tabButtons === 9, 'nine tab buttons', 'got ' + tabButtons);
ok(tabSvg === 9 && tabHidden === 9, 'all nine decorative tab SVGs aria-hidden', 'svg=' + tabSvg + ' hidden=' + tabHidden);
// cost fold aria-label sync + i18n (A15 already cleared; assert it stays)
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
ok(src.indexOf('].join(\'\');') >= 0, 'CSS array join intact');
// no event-logic markers were touched: these must still be present
['pollSessionExport', 'is-loading', 'applyI18n', 'setupFoldCard'].forEach(function (k) {
  ok(src.indexOf(k) >= 0, 'behaviour marker ' + k + ' intact');
});

// ------------------------------------------------ stale-regression compat
section('legacy declarations kept for older suites (overridden at tail)');
ok(css.indexOf('.wbs-body{overflow-y:auto;padding:10px 10px 6px;flex:1;min-height:0}') >= 0 &&
   css.indexOf('.wbs-body{padding:var(--wds-s2)}') >= 0,
  'legacy .wbs-body kept; 8px token override wins by cascade');
ok(/\.wbs-mini-btn,\.wbs-sess-bbtn,\.wbs-model-action,\.wbs-dshops-btn,\.wbs-modal-btn\{border:1px solid transparent;background:var\(--wbs-btn-secondary\)/.test(css) &&
   /\.wbs-panel :is\(\.wbs-mini-btn,[^}]*border:var\(--wds-rule-w\) solid var\(--wds-ink\)/.test(css),
  'legacy secondary button kept; ink border wins by cascade');

// ------------------------------------------------------------- line endings
section('file integrity');
var raw = rawBuf.toString('binary');
var lf = (raw.match(/\n/g) || []).length;
var crlf = (raw.match(/\r\n/g) || []).length;
ok(lf === crlf, 'pure CRLF line endings', 'LF=' + lf + ' CRLF=' + crlf);

function reEscape(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

console.log('\npanel-visual-refactor: ' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
