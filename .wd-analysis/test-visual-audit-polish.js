const fs = require('fs');
const path = require('path');

let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); process.exitCode = 1; }
}
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const sg = read('scripts/side-gateway-ui.js');
ok(!/\.wsg-btn\.pri\{[^}]*#3b82f6/.test(sg) && /\.wsg-btn\.pri\{[^}]*var\(--wbx-accent-strong/.test(sg), '网关 pri 按钮去掉硬编码蓝色改用主题 accent 变量');

const tok = read('panel-src/js/07g-token.js');
ok(tok.includes('wdt-flow') && tok.includes("'<ol class=\"wdt-steps\">'"), '词元页保留流程示意图 SVG 与 3 步卡片步骤');
ok(tok.includes('wdt-inline-link') && tok.includes('data-wdt-open-dash') && tok.includes("'#wdt-open-dash, [data-wdt-open-dash]'"), '词元页步骤正文里的「打开控制台」是超链接并复用系统打开逻辑');

const pc = read('panel-src/js/07d-computer.js');
ok(pc.includes("'<header class=\"wd-power\">' + panelScenery()"), '电脑页顶部横幅恢复风景插画 SVG');

const acc = read('panel-src/js/04-panel-account-core.js');
ok(acc.includes("'account-more': '账号设置'"), '账号工具菜单第 5 项名称与「账号设置」弹窗标题一致');

const guard = read('panel-src/js/10-guards-performance.js');
ok(/clearInterval\(mdqvAdoptTimer\)[\s\S]{0,40}mdqvAdoptTimer = null/.test(guard) && guard.includes('setInterval(mdqvAdoptTick, 1000)'), 'md 接管轮询间隔 1000ms 且旧代定时器自毁不空转');

const mrun = read('panel-src/memory/50-runtime.js');
ok(mrun.includes('setInterval(mount,4000)') && !mrun.includes('setInterval(mount,1200)'), '记忆面板挂载轮询由 1.2s 降为 4s');

const mview = read('panel-src/memory/20-view.js');
ok(mview.includes('if (ui.pick.title!==nextTitle) ui.pick.title=nextTitle') && !mview.includes('ui.pick.replaceChildren(main,'), '记忆面板标题子节点就地更新且 title 仅变更时写入');
ok((mview.match(/ckm-tool-btn/g) || []).length >= 4, '记忆面板顶部工具按钮已加统一胶囊类名');

const mcss = read('panel-src/memory/memory.css');
ok(mcss.includes('width:36px;height:20px') && mcss.includes('.ckm-btn.ckm-tool-btn{'), '记忆面板开关尺寸对齐 36x20 且含胶囊按钮 CSS');

let allCss = '';
for (const f of fs.readdirSync(path.join(root, 'panel-src/ui'))) {
  if (f.endsWith('.css')) allCss += read('panel-src/ui/' + f) + '\n';
}
ok(!/transition:\s*all\b/.test(allCss), '全部面板 CSS 不再含 transition:all 布局属性过渡');

const vcss = read('panel-src/ui/71-visual-consistency.css');
const lines = vcss.split(/\r?\n/).filter((l) => l.trim());
ok(lines.every((l) => l.indexOf("'") === -1 && l.indexOf('\\') === -1 && l.trimEnd().endsWith('}')), '71-visual-consistency.css 每行一条完整规则且符合构建器安全约束');
ok(vcss.includes('details.wbs-auto-tools:not([open]) > .wbs-auto-tools-panel{display:none}') && vcss.includes('.wbs-sess-summary-auto{gap:4px}'), '包含自动化工具收起隐藏规则与会话自动同步数字间距规则');
ok(!vcss.includes('.wd-token-guide{background:transparent') && !vcss.includes('.wdt-steps li{padding:7px 2px'), '不再削平词元页卡片背景与边框层次');

const ub = read('scripts/usage-board-html.js');
ok(ub.includes('--acc:#166534;') && ub.includes('--acc:#16a34a;') && !ub.includes('--acc:#2563eb'), '统一用量看板主色与输入色改为森林绿（明暗两套）');

const inject = read('scripts/inject.js');
ok(inject.includes('71-visual-consistency') || inject.includes('.wbs-sess-summary-auto{gap:4px}'), '构建产物 inject.js 已包含新的视觉统一规则');

console.log('test-visual-audit-polish: ' + pass + ' passed, ' + failed + ' failed');
if (failed) process.exit(1);
