'use strict';
/*
 * test-panel-ux-phase2.js —— 面板布局/交互优化第二阶段（A1–A15）回归守卫。
 *
 * 病灶与修法见 deliverables/software-company/panel-ux-audit-2026-12-08.md：
 *   P1  A1 成本卡头部多点 margin-left:auto + 覆盖补丁 → 单一 .wbs-cost-head-actions
 *       A2 筛选行同选择器两条规则互相覆盖 → 只留一条
 *       A3 折叠状态记忆策略不一致 → 复用账号页既有 setupFoldCard（PROFILE_ID 隔离）
 *       A4 到期条 alpha 与紧急度倒挂 → 反转映射
 *       A5 积分归属靠原生 title → 复用 showStatusPopover 富悬浮
 *   P2  A6–A15 滚动上限 / 徽标摘要 / 窄屏 Hero / 批量条换行 / tab 自适应 /
 *       body 高度 / 刷新 loading / 卸载倒计时 / 导出有限重试 / 折叠语义。
 *
 * 手法：静态源码守卫 + 从 inject.js 切出纯函数真跑（creditOpacity / setupFoldCard）。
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
  ok(SRC.includes('#wbs-cost-card.collapsed .wbs-cost-head{margin-bottom:0}') &&
    SRC.includes('#wbs-cost-card.collapsed .wbs-cost-body{display:none}'),
    'A1-6 折叠后隐藏正文且头部无多余留白（与其他折叠卡同一 class）');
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
console.log('[B] A3 折叠记忆复用账号页 setupFoldCard');
{
  ok(SRC.includes("var key = 'workdaddy.ui.fold.' + PROFILE_ID + '.' + card.id;"),
    'A3-1 沿用原键 workdaddy.ui.fold.<PROFILE_ID>.<card.id>，不另造键');
  ok(SRC.includes("card.querySelector('.wbs-fold-head, .wbs-cost-toggle, .wbs-cloud-head')"),
    'A3-2 通用头选择器覆盖 fold-head / 成本卡 / 云卡片');
  ok(SRC.includes('function setupFoldCard(card, onChange)') &&
    SRC.includes('return { setCollapsed: function (next) { apply(next, true); } };'),
    'A3-3 setupFoldCard 支持 onChange 回调与程序化 setCollapsed');
  ok(!/function (foldKey|rememberFold|readFold)\(/.test(SRC) && !SRC.includes("'wbs-fold-'"),
    'A3-4 未新造独立持久化封装 / 键名');

  // 真跑 setupFoldCard：用假 card/head/localStorage 验证默认值、持久化、回调与 aria。
  const start = SRC.indexOf('    function setupFoldCard(card, onChange)');
  const end = SRC.indexOf('\n      setupFoldCard(root.querySelector', start);
  if (start < 0 || end < 0) throw new Error('找不到 setupFoldCard 源码边界');
  const store = new Map();
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };
  const buildFold = new Function('PROFILE_ID', 'localStorage',
    SRC.slice(start, end) + '\nreturn setupFoldCard;'
  )('profile-A', localStorage);
  function makeCard(id, initialCollapsed) {
    const classes = new Set(initialCollapsed ? ['collapsed'] : []);
    const attrs = {};
    let click = null;
    const head = {
      setAttribute: (k, v) => { attrs[k] = v; },
      addEventListener: (type, fn) => { if (type === 'click') click = fn; },
    };
    return {
      id: id, attrs: attrs, fireClick: () => click && click(),
      classList: {
        contains: (c) => classes.has(c),
        toggle: (c, force) => {
          const on = force === undefined ? !classes.has(c) : !!force;
          if (on) classes.add(c); else classes.delete(c);
          return on;
        },
      },
      querySelector: () => head,
    };
  }

  const changes = [];
  const cost = makeCard('wbs-cost-card', false);
  const costCtrl = buildFold(cost, (c) => changes.push(c));
  ok(changes.length === 1 && changes[0] === false &&
    cost.attrs['aria-expanded'] === 'true' && !cost.classList.contains('collapsed') &&
    store.size === 0,
    'A3-5 成本卡默认展开：初始化只同步一次且不写盘');
  cost.fireClick();
  ok(changes.join(',') === 'false,true' && cost.attrs['aria-expanded'] === 'false' &&
    store.get('workdaddy.ui.fold.profile-A.wbs-cost-card') === '1',
    'A3-6 点击折叠：aria 同步、按 profile 键落盘');
  costCtrl.setCollapsed(false);
  ok(cost.attrs['aria-expanded'] === 'true' && !cost.classList.contains('collapsed') &&
    store.get('workdaddy.ui.fold.profile-A.wbs-cost-card') === '0',
    'A3-7 程序化展开（网关 Esc/关闭）也写回同一份状态');
  cost.fireClick(); // 用户再次折叠，落盘 '1'
  const costReopen = makeCard('wbs-cost-card', false);
  buildFold(costReopen, () => {});
  ok(costReopen.classList.contains('collapsed') && costReopen.attrs['aria-expanded'] === 'false',
    'A3-8 重开面板恢复用户上次选择');
  const official = makeCard('wbs-official-card', true);
  buildFold(official, () => {});
  ok(official.classList.contains('collapsed') && store.size === 1,
    'A3-9 无记录的卡沿用自身初始 class（官方卡默认收起），不额外写盘');

  ok(SRC.includes("setupFoldCard(automationPane.querySelector('#wbs-official-card'))"),
    'A3-10 官方任务卡沿用原接线，未被改动');
  ok(SRC.includes('setupFoldCard(root.querySelector(\'#wbs-failover-card\'))') &&
    SRC.includes("setupFoldCard(root.querySelector('#wbs-ca-card'))"),
    'A3-11 账号页两张常驻卡接线保持不变');
  ok(SRC.includes('setupFoldCard(costCard, function (collapsed)') &&
    SRC.includes('costCard.__wbsFoldBound'),
    'A3-12 成本卡补接 setupFoldCard（只绑一次，避免轮询重复绑定）');
  ok(SRC.includes('gwFoldController = setupFoldCard(card)') &&
    SRC.includes('gwFoldController.setCollapsed(!open)'),
    'A3-13 网关卡折叠行与浮层共享同一份持久化状态');
  ok(SRC.includes('setupFoldCard(els.card, function (collapsed)') &&
    !SRC.includes('body.hidden = !open') && !SRC.includes('var setOpen = function (open, persist)'),
    'A3-14 云卡片折叠/持久化/aria 全交给 setupFoldCard');
  ok(/class="wbs-cloud-card collapsed" id="wbs-cloud-card"/.test(SRC) &&
    /class="wbs-cloud-body wbs-fold-body" id="wbs-cloud-body"/.test(SRC) &&
    /\.wbs-cloud-card\.collapsed > \.wbs-fold-body\{display:none\}/.test(SRC),
    'A3-15 云卡片从 hidden 收敛到 .collapsed + .wbs-fold-body');
  ok(SRC.includes('role="button" tabindex="0" aria-expanded="false"') &&
    SRC.includes('e.preventDefault(); head.click();'),
    'A3-16 云卡片保留键盘/读屏语义，Enter/Space 走同一点击链');
  ok(SRC.includes('/api/idle-switchback'),
    'A3-17 账号页 idleCard 的后端存储语义未动');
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
  ok(SRC.includes('showStatusPopover(row, creditOwnersPopoverHtml('),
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
    SRC.includes('@container storage (max-width:480px){.wbs-space-hero{grid-template-columns:repeat(2,minmax(0,1fr))'),
    'A8 空间 Hero 窄屏两列');
  ok(/\.wbs-model-batchbar\{[^}]*flex-wrap:wrap/.test(SRC) &&
    !/\.wbs-model-batchbar\{[^}]*flex-wrap:nowrap/.test(SRC),
    'A9 模型批量条与会话页同为 wrap');
  ok(/\.wbs-tabs\{[^}]*repeat\(5,1fr\)/.test(SRC) &&
    SRC.includes('@media(max-width:520px){.wbs-tabs,html[data-wbs-language="en"] .wbs-tabs{grid-template-columns:repeat(auto-fit,minmax(84px,1fr))}}'),
    'A10 宽屏仍固定 5 列，窄屏/英文自适应避免 ellipsis');
  ok(!/\.wbs-body\{[^}]*max-height:calc\(min\(78vh/.test(SRC) &&
    /\.wbs-body\{overflow-y:auto;padding:var\(--wbx-s3\) var\(--wbx-s3\) var\(--wbx-s2\);flex:1;min-height:0\}/.test(SRC),
    'A11 body 去掉 118px 魔法数，交给 flex 计算（token padding）');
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
  ok(SRC.includes("toggleBtn.setAttribute('aria-label', collapsed ? '展开成本详情' : '折叠成本详情')"),
    'A15-1 折叠后 aria-label 反转为「展开成本详情」，与 aria-expanded 一致');
  ok(SRC.includes('aria-label="折叠成本详情"') &&
    SRC.includes("'折叠成本详情': 'Collapse cost details'") &&
    SRC.includes("'展开成本详情': 'Expand cost details'"),
    'A15-2 aria-label 文案已入 i18n 词典，初始态为折叠动作');
  ok(SRC.includes('function creditOwnersPopoverHtml') && SRC.includes('function showStatusPopover') &&
    SRC.indexOf('function showStatusPopover') < SRC.indexOf('function setupCreditSummary'),
    '作用域：showStatusPopover 与 setupCreditSummary 同在 build() 内且先声明');
}

// ───────────────────────── Bug 1：自动切号后限流弹窗残留 ─────────────────────────
// 病灶：限流弹窗是全局常驻浮层（mountPersistentOverlay），不随 .wbs-acct-list 重绘消失；
//       hide(false) 在 pinned / popoverHovered 时直接 return，而原实现只有 resize/scroll/
//       Escape/disposer 四个关闭钩子，切号后没人 force close ⇒ 旧账号的限流状态被带到新账号。
// 另有串号隐患：acCurrentUidPromise 只取一次，切号后上报会落到旧 uid。
console.log('[F] Bug 1 切号强制关闭限流弹窗 + 限流记录按 uid 归属');
{
  const rateStart = SRC.indexOf('function setupModelRateLimitPopover()');
  ok(rateStart >= 0 && SRC.includes('var closeModelRateLimitPopover = null;') &&
    SRC.indexOf('closeModelRateLimitPopover = function () { hide(true); };', rateStart) > rateStart,
    'F-1 限流弹窗暴露 hide(true) 强制关闭句柄（可绕过 pinned/hover）');
  ok(SRC.indexOf('closeModelRateLimitPopover = null;', rateStart + 4000) > rateStart,
    'F-2 disposer 清空句柄，热更旧副本不残留关闭器');
  const renderStart = SRC.indexOf('    function render(data) {');
  const renderBlock = SRC.slice(renderStart, SRC.indexOf('      state.accounts = mergeAccountSnapshot', renderStart));
  ok(renderBlock.includes('if (currentChanged)') &&
    renderBlock.includes("if (typeof closeModelRateLimitPopover === 'function') closeModelRateLimitPopover();"),
    'F-3 账号切换（currentChanged）时强制关闭弹窗，且对未初始化安全');
  ok(renderBlock.includes('acCurrentUidPromise = null;'),
    'F-4 切号后清空缓存 uid，限流上报不再落到旧账号');
  ok(SRC.includes("'dailyProgress', 'modelRateLimits'].forEach(function (key) {") &&
    SRC.includes("uid: uid,\n            modelId: modelId,"),
    'F-5 限流记录按 uid 归属：合并快照保留同 uid 记录、上报带显式 uid');
  ok(SRC.includes("api('/api/model-rate-limit', {") && SRC.includes("body: JSON.stringify({\n            uid: uid,"),
    'F-6 /api/model-rate-limit 上报仍以 uid 为键（daemon 侧按 uid 落库）');

  // 真跑 hide()：证明 pinned/hover 只会挡住 hide(false)，force 分支确实能关闭并复位。
  const hideStart = SRC.indexOf('      function hide(force) {', rateStart);
  const hideEnd = SRC.indexOf('\n      // render() 在 currentChanged 时调用', hideStart);
  if (hideStart < 0 || hideEnd < 0) throw new Error('找不到限流弹窗 hide() 源码边界');
  const makeHide = new Function(
    'clearTimeout', 'hideStatusPopover',
    'var pinned = false, popoverHovered = false, activeBadge = null, hideTimer = 1;\n' +
    SRC.slice(hideStart, hideEnd) + '\n' +
    'return { hide: hide,' +
    ' setup: function (p, h, b) { pinned = p; popoverHovered = h; activeBadge = b; },' +
    ' state: function () { return { pinned: pinned, hovered: popoverHovered, badge: activeBadge }; } };'
  );
  const closed = [];
  const badge = { attrs: {}, setAttribute: function (k, v) { this.attrs[k] = v; } };
  const ctl = makeHide(function () {}, function (owner) { closed.push(owner); });
  ctl.setup(true, false, badge);
  ctl.hide(false);
  ok(ctl.state().badge === badge && badge.attrs['aria-expanded'] === undefined && closed.length === 0,
    'F-7 pinned 态 hide(false) 仍不关闭（原交互语义保留）');
  ctl.hide(true);
  ok(ctl.state().badge === null && !ctl.state().pinned &&
    badge.attrs['aria-expanded'] === 'false' && closed.length === 1 && closed[0] === badge,
    'F-8 pinned 态 hide(true) 真关闭：aria 复位 + 交回 owner');
  ctl.setup(false, true, badge);
  ctl.hide(false);
  ok(ctl.state().badge === badge && closed.length === 1,
    'F-9 popoverHovered 态 hide(false) 仍不关闭');
  ctl.hide(true);
  ok(ctl.state().badge === null && !ctl.state().hovered && closed.length === 2,
    'F-10 popoverHovered 态 hide(true) 真关闭');
}

// ───────────────────────── Bug 2：Phase2 新增文案 i18n ─────────────────────────
// 与 test-login-tip-i18n.js 同一手法：从源码原样抽出 WBS_I18N_EN + wbsTranslateString 真跑，
// 避免「词典 key 与源码字面量不一致」这种拿 key 当输入测不出来的漏译。
console.log('[G] Bug 2 Phase2 文案英文模式零 CJK 残留');
{
  const lines = SRC.split('\n');
  const idxLine = (re, from) => {
    for (let i = from || 0; i < lines.length; i++) if (re.test(lines[i])) return i;
    return -1;
  };
  const ds = idxLine(/var WBS_I18N_EN = \{/);
  const de = idxLine(/^\s*\};\s*$/, ds + 1);
  const ms = idxLine(/var wbsI18nMatchers = null;/);
  const me = idxLine(/function wbsIsBuiltinAutomation/, ms);
  if (ds < 0 || de < 0 || ms < 0 || me < 0) throw new Error('i18n 抽取失败');
  const translate = new Function(
    lines.slice(ds, de + 1).join('\n') + '\n' +
    lines.slice(ms, me).join('\n') + '\n' +
    'return wbsTranslateString;'
  )();
  const CJK = /[\u4e00-\u9fff]/;
  const t = (name, zh, expect) => {
    const got = translate(zh, 'en');
    ok(!CJK.test(got) && (expect === undefined || got === expect), name + ' :: ' + JSON.stringify(got));
  };
  t('G-1 导出进度读取失败', '导出进度读取失败', 'Export progress read failed');
  t('G-2 重试上限说明', '已重试 3 次仍无法读取（daemon 可能没在运行）',
    'Retried 3 times but still could not read (daemon may not be running)');
  t('G-3 重试中（占位符 1/3）', '导出进度暂时无法读取，正在重试（1/3）…',
    'Could not read export progress. Retrying (1/3)…');
  t('G-4 重试中（占位符 2/3）', '导出进度暂时无法读取，正在重试（2/3）…',
    'Could not read export progress. Retrying (2/3)…');
  t('G-5 卸载倒计时（占位符）', '确认卸载 (3)', 'Confirm uninstall (3)');
  t('G-6 按钮短词 重试/放弃', '重试', 'Retry');
  t('G-7 按钮短词 放弃', '放弃', 'Discard');
  ok(!SRC.includes("'导出进度暂时无法读取，正在重试…':"),
    'G-8 失效旧键已清理（避免与新模板重复匹配）');
  ok(SRC.includes("'导出进度暂时无法读取，正在重试（' + next + '/3）…'") &&
    SRC.includes("'确认卸载 (' + left + ')'"),
    'G-9 源码动态串仍为词典模板可命中的形态');
  ok(!CJK.test(translate('下载目录空间不足，请释放空间后重试', 'en')) &&
    !CJK.test(translate('保存失败，请重试', 'en')) &&
    !CJK.test(translate('输入框非空，已放弃自动发送，避免覆盖你的输入', 'en')),
    'G-10 新增短词未把原有长句撕成中英混杂');
}

console.log('\n==== 结果：' + pass + ' 通过 / ' + failures.length + ' 失败 ====');
if (failures.length) process.exitCode = 1;
