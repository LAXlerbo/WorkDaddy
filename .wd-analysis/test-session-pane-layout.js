'use strict';
/*
 * test-session-pane-layout.js —— 会话页信息量过大时的滚动 / 折叠适配。
 *
 * 病灶：面板固定 650px 高，成本卡 + 筛选 + 工具栏 + 云端残留 + 列表全挤在一起，
 * 筛选行不换行导致「≥1 GB」被截断，列表被压到只剩一点点。
 * 修法：筛选行 wrap、主卡整体滚动、成本卡可折叠（默认展开，不丢信息）。
 */

const fs = require('fs');
const path = require('path');
const SRC = fs.readFileSync(path.resolve(__dirname, '..', 'scripts', 'inject.js'), 'utf8').replace(/\r\n/g, '\n');

let pass = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { pass += 1; console.log('  ok   ' + label); }
  else { failures.push(label); console.log('  FAIL ' + label); }
}

console.log('[A] 结构：成本卡折叠按钮 + 主卡可滚动容器');
{
  ok(SRC.includes('id="wbs-cost-toggle"'), 'A1 成本卡标题栏有折叠按钮');
  ok(SRC.includes("aria-expanded=\"true\" aria-label=\"折叠成本详情\""), 'A2 默认展开且有无障碍标签');
  ok(SRC.includes('id="wbs-sess-main-card"'), 'A3 主卡有稳定 id 作为滚动容器');
  ok(SRC.includes("card.classList.toggle('collapsed', collapsed)"), 'A4 点击切换折叠态（复用 setupFoldCard）');
  ok(SRC.includes("head.setAttribute('aria-expanded', collapsed ? 'false' : 'true')"), 'A5 aria-expanded 由 setupFoldCard 随折叠态同步');
}

console.log('[B] 布局：筛选换行 + 整体滚动 + 折叠样式');
{
  ok(/\.wbs-sess-filters\{[^}]*flex-wrap:wrap/.test(SRC), 'B1 筛选行允许换行（末段不再被挤出）');
  ok(/\.wbs-sess-filter-row\{[^}]*flex:1 1 200px/.test(SRC), 'B2 每个筛选组可独立成行且不被压扁');
  ok(/#wbs-sess-main-card\{overflow-y:auto/.test(SRC), 'B3 主卡整体可滚动');
  ok(/\.wbs-pane\[data-pane="sessions"\] #wbs-sess-list\{flex:0 0 auto;overflow-y:visible\}/.test(SRC),
    'B4 列表不再单独滚动（避免双重滚动条）');
  ok(/#wbs-cost-card\.collapsed \.wbs-cost-body\{display:none\}/.test(SRC), 'B5 折叠时隐藏成本明细');
  ok(/\.wbs-cost-head-actions\{[^}]*margin-left:auto[^}]*\}/.test(SRC)
    && SRC.includes('<div class="wbs-cost-head-actions">')
    && !/\.wbs-cost-(toggle|copy|refresh)\{margin-left:auto/.test(SRC)
    && !SRC.includes('.wbs-cost-head .wbs-cost-copy{margin-left:8px}'),
    'B6 头部三按钮包进单一 actions 容器靠右，去掉多点 auto 与覆盖补丁');
}

console.log('\n==== 结果：' + pass + ' 通过 / ' + failures.length + ' 失败 ====');
if (failures.length) process.exitCode = 1;
