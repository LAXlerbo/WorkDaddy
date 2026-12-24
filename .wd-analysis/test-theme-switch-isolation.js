'use strict';
// 主题开关隔离回归：关闭主题接管后，任何 WorkDaddy 主题样式都不得命中原生主题。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const daemon = read('scripts/daemon.js');
const patches = require(path.join(root, 'scripts/theme-patches.js'));
const vars = require(path.join(root, 'scripts/theme-vars.js'));
const css = read('panel-src/ui/00-foundation.css');

let pass = 0;
const ok = (name, cond) => { assert.ok(cond, name); pass++; console.log('  ✔ ' + name); };

console.log('== 主题补丁作用域 ==');
ok('补丁列表非空', Array.isArray(patches) && patches.length > 100);
for (const p of patches) {
  if (!p || !p.css) continue;
  if (/data-wbs-theme-id(?!="|=')/.test(p.css)) {
    ok('patch-' + p.id + ' 不依赖无值 data-wbs-theme-id', false);
  }
}
const p108 = patches.find(p => p && p.id === 'patch-108');
ok('patch-108 限定 data-wbs-theme="1"', /html\[data-wbs-theme="1"\]/.test(p108.css));
for (const p of patches) {
  if (!p || !p.css || !/html\[data-wbs-theme(?:\]="?[^"\]]*"?)?\]/.test(p.css)) continue;
  if (/html\[data-wbs-theme="(?:1|nebula)"\]/.test(p.css)) continue;
  ok('patch-' + p.id + ' 仅命中接管开启或星云主题', false);
}

console.log('== 变量别名层作用域 ==');
const decl = (vars) => Object.keys(vars || {}).map(k => k + ':' + vars[k] + ';').join('');
ok('nebula body 变量带 themeId 限定',
  vars.body.filter(b => b.themeId === 'nebula').length >= 2 &&
  vars.body.some(b => b.themeId === 'nebula' && decl(b.vars).includes('--wd-glass-surface')));
ok('nebula 作用域变量带 themeId 限定',
  vars.scoped.filter(s => s.themeId === 'nebula').length >= 2 &&
  decl(vars.scoped.find(s => s.themeId === 'nebula' && s.sel.includes('data-theme')).vars).includes('--wd-glass-surface'));
ok('default/dark 不注入玻璃变量', !daemon.includes("themeVarsCss(isDark, 'default')"));

console.log('== 关闭主题时的清理 ==');
const rel = daemon.slice(daemon.indexOf('async function applyThemeByCdp'), daemon.indexOf('async function applyThemeByCdp') + 45000);
ok('移除 #wbs-theme-style', /if \(s\) s\.remove\(\);/.test(rel));
ok('移除 data-wbs-theme 与 data-wbs-theme-id', /h\.removeAttribute\('data-wbs-theme'\); h\.removeAttribute\('data-wbs-theme-id'\)/.test(rel));
ok('释放静态壁纸缓存', /window\.__wbsStaticWallpaper[\s\S]{0,80}\.dispose\(\)/.test(rel));
ok('释放视频运行实例', /window\.__wbsVideoRuntime[\s\S]{0,60}\.dispose\(\)/.test(rel));
ok('清除主题守护', /__wbsThemeGuard/.test(rel));
const render = rel.slice(rel.indexOf('const expr ='),rel.indexOf('let lastError ='));
const release = render.indexOf('if (${options.release');
const exit = render.indexOf('return { applied: false };',release);
ok('释放路径不写原生偏好、不清空宿主皮肤', render.length > 0 &&
  !/setPreference|localStorage\.(setItem|removeItem)|replaceSync|removeAttribute\('data-skin'/.test(render));
ok('释放后立即返回，不再应用底色或安装守护', release >= 0 && exit > release &&
  exit < render.indexOf('view.apply(') && exit < render.indexOf('new MutationObserver('));

console.log('== 面板常驻样式不污染原生主题 ==');
ok('原生 .sq-tooltip-wrapper 背景规则限定 data-wbs-theme="1"',
  /html\[data-wbs-theme="1"\]\.cb-dark \.sq-tooltip-wrapper\{background:/.test(css));
ok('无常驻 .conversation-timeline / .cr-input-container 背景规则',
  !/\.conversation-timeline\{[^}]*background/.test(css) && !/\.cr-input-container\{[^}]*background/.test(css));

console.log('\n结果: ' + pass + ' pass / 0 fail');
