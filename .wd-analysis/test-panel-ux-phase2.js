'use strict';
/*
 * test-panel-ux-phase2.js —— 面板布局/交互优化第二阶段（A1–A15）回归守卫。
 *
 * 病灶与修法见 deliverables/software-company/panel-ux-audit-2026-12-08.md：
 *   P1  A1 成本卡头部多点 margin-left:auto + 覆盖补丁 → 单一 .wbs-cost-head-actions
 *       A2 筛选行同选择器两条规则互相覆盖 → 只留一条
 *       A3 四类折叠卡状态记忆不一致 → 统一 rememberFold/readFold（profile 隔离）
 *       A4 到期条 alpha 与紧急度倒挂 → 反转映射
 *       A5 积分归属靠原生 title → 复用 showStatusPopover 富悬浮
 *   P2  A6–A15 滚动上限 / 徽标摘要 / 窄屏 Hero / 批量条换行 / tab 自适应 /
 *       body 高度 / 刷新 loading / 卸载倒计时 / 导出有限重试 / 折叠语义。
 *
 * 手法：静态源码守卫 + 从 inject.js 切出纯函数真跑（alpha 映射、fold 记忆）。
 */

const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'scripts', 'inject.js'), 'utf8').replace(/\r\n/g, '\n');

let pass = 0;
const failures = [];
function ok(cond, label, extra) {
  if (cond) { pass += 1; console.log('  ok   ' + label); }
  else {
    failures.push(label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
    console.log('  FAIL ' + label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
  }
}
const count = (re) => (SRC.match(re) || []).length;

// ───────────────────────── A1 / A2 ─────────────────────────
console.log('[A] A1 成本卡头部收口 / A2 筛选行去重');
{
  ok(/\.wbs-cost-head-actions\{[^}]*display:flex[^}]*align-items:center[^}]*gap:6px[^}]*margin-left:auto[^}]*flex:0 0 auto[^}]*\}/.test(SRC),
    'A1-1 新增单一 actions 容器承担唯一右推锚点');
  ok(SRC.includes('<div class="wbs-cost-head-actions">') &&
    count(/id="wbs-cost-(toggle|copy|refresh)"/g) === 3,
    'A1-2 三按钮都包进容器且各只出现一次');
  ok(count(/\.wbs-cost-(toggle|copy|refresh)\{margin-left:auto/g) === 0,
    'A1-3 三个按钮各自的 margin-left:auto 已删除');
  ok(!SRC.includes('.wbs-cost-head .wbs-cost-copy{margin-left:8px}') &&
    !SRC.includes('.wbs-cost-head .wbs-cost-refresh{margin-left:0}'),
    'A1-4 两条高优先级覆盖补丁已删除');
  ok(/\.wbs-cost-title\{[^}]*min-width:0/.test(SRC) && /\.wbs-cost-badge\{[^}]*min-width:0/.test(SRC),
    'A1-5 标题与 badge 允许收缩');
  ok(SRC.includes('#wbs-cost-card.is-collapsed .wbs-cost-head{margin-bottom:0}'),
    'A1-6 折叠后头部无多余留白的行为保留');
  ok(count(/\.wbs-sess-filter-row\{/g) === 1,
    'A2-1 .wbs-sess-filter-row 只剩一条 CSS 规则', count(/\.wbs-sess-filter-row\{/g));
  ok(!/\.wbs-sess-filter-row:last-child\{/.test(SRC),
    'A2-2 无意图的 :last-child 覆盖已删除');
  ok(/\.wbs-sess-filter-row\{[^}]*flex:1 1 200px;min-width:0/.test(SRC),
    'A2-3 保留可收缩的筛选组规则');
  ok(/\.wbs-sess-filters\{[^}]*flex-wrap:wrap/.test(SRC),
    'A2-4 筛选行仍允许换行（窄屏不挤掉「≥1 GB」）');
}

// ───────────────────────── A3 ─────────────────────────
console.log('[B] A3 统一折叠状态记忆');
{
  ok(SRC.includes("function foldKey(cardId) { return 'wbs-fold-' + cardId + '-' + PROFILE_ID; }"),
    'A3-1 键名 wbs-fold-<cardId>-<PROFILE_ID> 与 PANEL_TAB_KEY 同样按 profile 隔离');
  ok(SRC.includes("function rememberFold(cardId, collapsed)") && SRC.includes("function readFold(cardId, def)"),
    'A3-2 极小封装 rememberFold / readFold 存在');
  ok(SRC.includes("localStorage.setItem(foldKey(cardId), collapsed ? '1' : '0')"),
    'A3-3 写入只落 1/0，不存 JSON');
  ok(SRC.includes("'workdaddy.ui.fold.' + PROFILE_ID + '.' + cardId"),
    'A3-4 兼容账号页旧键，升级不丢用户选择');

  // 真跑封装：确认默认值、往返、旧键迁移、profile 隔离键名。
  const start = SRC.indexOf('    function foldKey(cardId)');
  const end = SRC.indexOf('\n    /**', start);
  if (start < 0 || end < 0) throw new Error('找不到 foldKey/readFold 源码边界');
  const store = new Map();
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };
  const fold = new Function('PROFILE_ID', 'localStorage',
    SRC.slice(start, end) + '\nreturn { foldKey: foldKey, rememberFold: rememberFold, readFold: readFold };'
  )('profile-A', localStorage);
  ok(fold.foldKey('wbs-cost-card') === 'wbs-fold-wbs-cost-card-profile-A',
    'A3-5 键名真跑结果符合约定');
  ok(fold.readFold('wbs-cost-card', false) === false && fold.readFold('wbs-official-card', true) === true,
    'A3-6 无记录时返回调用方默认值（默认展开的卡不被凭空收起）');
  fold.rememberFold('wbs-cost-card', true);
  ok(fold.readFold('wbs-cost-card', false) === true && store.get('wbs-fold-wbs-cost-card-profile-A') === '1',
    'A3-7 折叠状态往返一致');
  fold.rememberFold('wbs-cost-card', false);
  ok(fold.readFold('wbs-cost-card', true) === false,
    'A3-8 展开状态可覆盖旧值');
  store.set('workdaddy.ui.fold.profile-A.wbs-official-card', '1');
  ok(fold.readFold('wbs-official-card', false) === true,
    'A3-9 旧键的已折叠状态可迁移');

  ok(SRC.includes("if (!readFold(card.id, card.classList.contains('collapsed'))) card.classList.remove('collapsed')") &&
    SRC.includes('rememberFold(card.id, card.classList.contains(\'collapsed\'));'),
    'A3-10 账号页/官方任务卡的 setupFoldCard 已接入统一封装');
  ok(SRC.includes("readFold('wbs-cost-card', false)") && SRC.includes("rememberFold('wbs-cost-card', collapsed)"),
    'A3-11 成本卡默认展开，仅记住用户手动操作');
  ok(SRC.includes("rememberFold('wbs-gw-card', !open)") && SRC.includes("!readFold('wbs-gw-card', true)"),
    'A3-12 网关卡折叠行与浮层状态一并记忆');
  ok(/class="wbs-cloud-card collapsed" id="wbs-cloud-card"/.test(SRC) &&
    /class="wbs-cloud-body wbs-fold-body" id="wbs-cloud-body"/.test(SRC) &&
    /\.wbs-cloud-card\.collapsed > \.wbs-fold-body\{display:none\}/.test(SRC),
    'A3-13 云卡片从 hidden 收敛到 .collapsed + .wbs-fold-body');
  ok(SRC.includes('role="button" tabindex="0" aria-expanded="false"'),
    'A3-14 云卡片头保留键盘/读屏语义');
  ok(SRC.includes("setOpen(!readFold('wbs-cloud-card', true), false)") &&
    !SRC.includes('body.hidden = !open'),
    'A3-15 云卡片恢复记忆时不写盘，显隐全交给 CSS');
}

// ───────────────────────── A4 ─────────────────────────
console.log('[C] A4 到期透明度反转（真跑纯函数）');
{
  const start = SRC.indexOf('  function creditOpacity(days)');
  const end = SRC.indexOf('\n  function createAvatarLibrary', start);
  if (start < 0 || end < 0) throw new Error('找不到 creditOpacity 源码边界');
  const creditOpacity = new Function(SRC.slice(start, end) + '\nreturn creditOpacity;')();
  ok(creditOpacity(null) === 1 && creditOpacity(undefined) === 1 && creditOpacity(NaN) === 1,
    'A4-1 无有效期保持满不透明');
  ok(creditOpacity(0) === 1 && creditOpacity(7) === 1,
    'A4-2 已到期与 ≤7 天为最高视觉权重');
  ok(creditOpacity(8) < creditOpacity(7) && creditOpacity(30) < creditOpacity(8),
    'A4-3 越远越低，不再倒挂');
  ok(creditOpacity(60) === creditOpacity(30) && creditOpacity(30) >= 0.35,
    'A4-4 远期有下限，不会淡到读不出');
  let monotonic = true;
  for (let d = 8; d <= 30; d += 1) if (creditOpacity(d) > creditOpacity(d - 1)) monotonic = false;
  ok(monotonic, 'A4-5 8..30 天单调递减');
  ok(!SRC.includes('0.05 + 0.95 * Math.max(0, Math.min(29, Number(days) - 1)) / 29'),
    'A4-6 旧的倒挂公式已清除');
}

// ───────────────────────── A5 ─────────────────────────
console.log('[D] A5 积分归属富悬浮（含脱敏保留）');
{
  ok(SRC.includes('function creditOwnersPopoverHtml(label, sources)') &&
    SRC.includes('wbs-daily-popover-head') && SRC.includes('wbs-credit-owner-detail'),
    'A5-1 仿限流汇总弹层的分组结构已落地');
  ok(SRC.includes("showStatusPopover(row, creditOwnersPopoverHtml("),
    'A5-2 主通道走面板已有的 showStatusPopover');
  ok(SRC.includes("event.target.closest('.wbs-credit-summary-row')"),
    'A5-3 事件委托挂到归属行，动态渲染后仍生效');
  ok(SRC.includes('data-credit-owners=') &&
    SRC.includes('escAttr(JSON.stringify(owners))') &&
    SRC.includes("JSON.parse(row.getAttribute('data-credit-owners')"),
    'A5-4 归属数据随行传递，不靠闭包索引');
  ok(SRC.includes("state.mask ? maskAccountName(source.name) : source.name"),
    'A5-5 昵称继续走面板脱敏开关');
  ok(SRC.includes("var tip = escAttr(") && SRC.includes(".replace(/\\n/g, '&#10;')") &&
    SRC.includes('class="wbs-credit-summary-row" title="'),
    'A5-6 每行 title 保留作无 JS 兜底（既有回归不回退）');
  ok(SRC.includes("hideStatusPopover(creditOwnerAnchor)"),
    'A5-7 汇总弹层关闭时同步收起归属浮层');
  ok(SRC.includes("'积分归属': 'Credit ownership'") && SRC.includes("'暂无归属明细': 'No ownership details'"),
    'A5-8 新文案已入 i18n 词典');
}

// ───────────────────────── A6–A15 ─────────────────────────
console.log('[E] A6–A15 P2 改动');
{
  ok(/\.wbs-update-notes\{[^}]*max-height:180px[^}]*overflow-y:auto/.test(SRC) &&
    !/\.wbs-update-notes\{[^}]*overflow:visible/.test(SRC),
    'A6 长 CHANGELOG 在卡内滚动，复用 .wbs-conflict-list 上限');
  ok(SRC.includes("panelWidth < tipRect.width + rect.width + gap * 2) placement = 'below'"),
    'A7-1 窄面板 side 弹层优先 below');
  ok(SRC.includes("esc(label + ' · ' + wbsTranslateString('查看详情', WBS_LANGUAGE))") &&
    !SRC.includes('var details = records.map(modelRateLimitTip)'),
    'A7-2 徽标 title/aria-label 只留一句摘要');
  ok(/\.wbs-space-hero\{[^}]*repeat\(4,minmax\(0,1fr\)\)/.test(SRC) &&
    SRC.includes('@media(max-width:520px){.wbs-space-hero{grid-template-columns:repeat(2,minmax(0,1fr))}}'),
    'A8 空间 Hero 窄屏两列');
  ok(/\.wbs-model-batchbar\{[^}]*flex-wrap:wrap/.test(SRC) &&
    !/\.wbs-model-batchbar\{[^}]*flex-wrap:nowrap/.test(SRC),
    'A9 模型批量条与会话页同为 wrap');
  ok(/\.wbs-tabs\{[^}]*repeat\(5,1fr\)/.test(SRC) &&
    SRC.includes('@media(max-width:520px){.wbs-tabs,html[data-wbs-language="en"] .wbs-tabs{grid-template-columns:repeat(auto-fit,minmax(84px,1fr))}}'),
    'A10 宽屏仍固定 5 列，窄屏/英文自适应避免 ellipsis');
  ok(!/\.wbs-body\{[^}]*max-height:calc\(min\(78vh/.test(SRC) &&
    /\.wbs-body\{overflow-y:auto;padding:10px 10px 6px;flex:1;min-height:0\}/.test(SRC),
    'A11 body 去掉 118px 魔法数，交给 flex 计算');
  ok(SRC.includes("btn.disabled = true; btn.classList.add('is-loading')") &&
    SRC.includes("btn.disabled = false; btn.classList.remove('is-loading')") &&
    /\.wbs-cost-copy\.is-loading,\.wbs-cost-refresh\.is-loading\{/.test(SRC),
    'A12 刷新期间按钮 loading + disabled，结束恢复');
  ok(SRC.includes("unBtn.textContent = '确认卸载 (' + left + ')'") && SRC.includes('}, 1000);'),
    'A13 卸载 armed 期间每秒递减倒计时');
  ok(SRC.includes('if (tries < 2) return pollSessionExport(undefined, tries + 1)') &&
    SRC.includes('if (next >= 3) return renderExportReadFailure(id)'),
    'A14-1 进度读取失败有重试上限');
  ok(SRC.includes('data-export-retry hidden') && SRC.includes('data-export-abandon hidden') &&
    SRC.includes("exportCard.querySelector('[data-export-retry]').addEventListener") &&
    SRC.includes("exportCard.querySelector('[data-export-abandon]').addEventListener"),
    'A14-2 有限重试后给出「重试 / 放弃」出口');
  ok(SRC.includes('aria-label="折叠成本详情"') &&
    SRC.includes("'折叠成本详情': 'Collapse cost details'") &&
    SRC.includes("'展开成本详情': 'Expand cost details'"),
    'A15 折叠按钮语义走 i18n 词条表');
  ok(SRC.includes('function creditOwnersPopoverHtml') && SRC.includes('function showStatusPopover') &&
    SRC.indexOf('function showStatusPopover') < SRC.indexOf('function setupCreditSummary'),
    '作用域：showStatusPopover 与 setupCreditSummary 同在 build() 内且先声明');
}

console.log('\n==== 结果：' + pass + ' 通过 / ' + failures.length + ' 失败 ====');
if (failures.length) process.exitCode = 1;
