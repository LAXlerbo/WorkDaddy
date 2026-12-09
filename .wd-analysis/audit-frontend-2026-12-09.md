# 前端实现审计（frontend-engineer）— 2026-12-09

范围：`scripts/inject.js` CSS 字符串数组（21981–23589 行）+ 相关 DOM/令牌/测试。只读审计，HEAD `cbbf53c`：未修改任何源码。

## P1 — 需修复

### P1-1 状态徽章配色被后写高特异性规则整体吞掉
- **位置**：`scripts/inject.js:23550`（`.wbs-panel :is(.wbs-badge,.wbs-sess-done,.wbs-checkin-tag.ok)`）覆盖 `scripts/inject.js:22268`（`.wbs-cur-badge`）、`scripts/inject.js:22274-22279`（`.wbs-health-rate-limited/.needs-reauth/.disabled`）
- **问题**：`:is()` 取参数中最高特异性（`.wbs-checkin-tag.ok` = 0,2,0），整条规则为 (0,3,0)，高于被覆盖规则的 (0,1,0) 且位置更靠后；面板内「当前使用中」实心态与三态健康徽标全部变成 `background:var(--wbx-surface-sunken);color:var(--wbx-text-muted)`，F2 健康三态配色在面板内完全失效，也违背 22265 行「10px 小字必须实心深底+白字」的对比度设计。
- **修复**：在 23550 后补面板内显式例外，例如 `.wbs-panel .wbs-cur-badge{background:var(--wbx-accent-strong);color:var(--wbx-on-accent);border-color:transparent}` 并对三个 `.wbs-health-*` 各补一条 `.wbs-panel .wbs-health-needs-reauth{background:#fde7e7;color:#a81b1b;border-color:#f2c2c2}`（深色模式同理，或把 `:is()` 参数改为 `:not(.wbs-cur-badge):not([class*="wbs-health-"])`）。
- **触发/证据**：任意账号卡片（`19959` currentBadge、`18470` healthBadge）在面板内渲染；`test-account-health.js:489-495` 只查 CSS 类与深色覆盖是否存在，未查层叠结果，属假绿。

### P1-2 主按钮 hover 失去强调色（伪类只挂到选择器列表最后一项）
- **位置**：`scripts/inject.js:23544`
- **问题**：`:hover:not(:disabled)` 只作用于最后一段 `.wbs-panel .wbs-model-action.primary`；前三段（`.wbs-modal-btn.primary`、`.wbs-modal-ok`、`.wbs-sess-bbtn.primary`）是无伪类的 (0,3,0) 规则，hover 时被 23537 的 `.wbs-panel :is(...):hover:not(:disabled)` (0,4,0) 压过 → `background:var(--wbx-surface-sunken);color:var(--wbx-text)`，主要 CTA 在悬停时变灰像禁用态。
- **修复**：把伪类复制到列表每一项，或独立写一条 `.wbs-panel :is(.wbs-modal-btn.primary,.wbs-modal-ok,.wbs-sess-bbtn.primary,.wbs-model-action.primary):hover:not(:disabled){background:var(--wbx-accent-strong);color:var(--wbx-on-accent)}` 并删除 23544。
- **触发/证据**：确认弹窗「确定」、会话批量主按钮 hover；`test-panel-visual-refactor.js` 仅断言 23543 的静态背景，未断言 hover。

### P1-3 面板内残留蓝色焦点边框，`--wb-accent` 全局无定义
- **位置**：`scripts/inject.js:22407`（`.wbs-qp-textarea:focus{border-color:var(--wb-accent,#185fa5)}`）；同类 `scripts/inject.js:23069`（`.wbs-acct-eye:focus-visible{outline:2px solid var(--wb-accent,#4c8dff)}`）
- **问题**：`--wb-accent` 在本仓及宿主脚本中均无定义（grep 0 处），回退值 `#185fa5`/`#4c8dff` 为蓝色；快捷短语编辑弹窗挂在 `.wbs-panel`（`4169` 行），绿色主题下出现蓝色聚焦边框。令牌测试只统计 `--wb-accent-blue`（`test-panel-visual-refactor.js:461`），漏掉 `--wb-accent`。
- **修复**：改为 `var(--wbx-accent-strong)`，并把测试断言扩展到 `--wb-accent`：`ok(count(css,/--wb-accent[,)]/g)===0)`。
- **触发/证据**：主题页 → 快捷短语 → 新增/编辑，聚焦 textarea，边框为 `#185fa5`。

### P1-4 响应式断点按视口宽度判定，但面板可拖窄到 380px
- **位置**：`scripts/inject.js:22437`（tabs `@media(max-width:520px)`）、`23064`、`23566-23567`、`23571`（`@media(max-width:340px)`）与 `scripts/inject.js:6372`（`MIN_W=380`）、`6379`（内联 width）
- **问题**：拖拽写内联宽度后，宽视口（如 1440px）下面板可窄至 380px，但所有 `@media(max-width:520px)` 不触发；`.wbs-tabs` 仍是 `repeat(5,1fr)` → 每格约 68px，英文 `Automations` 被 ellipsis，与 22433 行注释「340–720px 全量实测无截断」矛盾；语言分段/账号工具条同样不换行。
- **修复**：给 `.wbs-panel` 加 `container-type:inline-size`，把上述断点改为 `@container (max-width:520px)`；或在 `apply()`（6376 行）按 `w` 写 `panel.dataset.wbsWidth = w<520?'narrow':'wide'` 并增加 `.wbs-panel[data-wbs-width="narrow"] ...` 规则。
- **触发/证据**：英文语言 + 1440px 视口 + 拖面板左边缘到最小宽，`Automations`/`Memory` 标签显示省略号。

## P2 — 建议修复

### P2-5 同一规则内 `--wbs-primary-rgb` 重复声明，前值是蓝色死代码
- **位置**：`scripts/inject.js:23525`
- **问题**：同一 `{...}` 中先 `--wbs-primary-rgb:46,98,230`（蓝）后 `--wbs-primary-rgb:22,101,52`（绿），前者无效但一旦后者被删/调序，阴影会回退成蓝色。
- **修复**：删除 `46,98,230` 那一段，仅保留 `--wbs-primary-rgb:22,101,52`（深色 23526 已是 `74,222,128`）。
- **触发/证据**：静态源码重复声明；可用 `css-tree` 类 lint 检测。

### P2-6 `.wbs-body` padding 被末行规则二次覆盖，测试断言与计算值不符
- **位置**：`scripts/inject.js:22152`（`padding:10px 10px 6px`）与 `scripts/inject.js:23574`（`.wbs-body{padding:var(--wbx-s3)}`）
- **问题**：同为 (0,1,0)、后者更靠后 → 实际四边 12px，`test-panel-ux-phase2.js:226` 断言前者字符串存在即通过，属假绿；也造成面板底部间距与设计稿不一致。
- **修复**：删除 23574 或显式写 `.wbs-body{padding:var(--wbx-s3) var(--wbx-s3) var(--wbx-s2)}`，并让测试断言最终规则。
- **触发/证据**：任意面板打开，计算样式 `padding-bottom` 为 12px 而非 6px。

### P2-7 重复定义 `.wbs-daily-detail i/.wbs-credit-tip-value i` 并带 `!important`
- **位置**：`scripts/inject.js:22183` 与 `scripts/inject.js:22184`
- **问题**：两条规则主体几乎逐字相同，22183 被 22184 整体覆盖；22184 还用 `.wbs-daily-cat-value>b{white-space:normal!important}`，后续维护难以判断哪条生效。
- **修复**：删除 22183，把 `flex-wrap:wrap` 合入唯一规则，并去掉 `!important`（用 `.wbs-daily-cat-value>b` 的更高特异性替代）。
- **触发/证据**：静态源码逐行 diff。

### P2-8 `.wbs-usage-tag` nowrap 但无截断，长数字会撑破积分行
- **位置**：`scripts/inject.js:22232`（`.wbs-usage-tag{...white-space:nowrap;min-width:0}`）
- **问题**：`min-width:0` 允许压缩但 `overflow:visible` 使文本溢出；位于 `.wbs-credit-line`（`22215`，flex + space-between + gap:12）右侧，英文 `Used today` + 7 位积分时溢出卡片边界。
- **修复**：`overflow:hidden` 加在直接文本外的 span 上：`.wbs-usage-tag>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`，或给 `.wbs-usage-tag{max-width:100%}` 且内层 `<b>` 设 `flex:0 0 auto`。
- **触发/证据**：`18440` 模板 + EN 文案 `Used today`（`1744` 行）+ 高积分账号。

### P2-9 `.wbs-badge` 的 `text-overflow:ellipsis` 对 inline-flex 容器无效
- **位置**：`scripts/inject.js:22263`
- **问题**：`display:inline-flex` 容器的直接文本是匿名 flex item，`text-overflow:ellipsis` 不适用；超长 `enterpriseName`（`19956` 行）只会硬裁切，无省略号。
- **修复**：把文本包一层 span 并 `.wbs-badge>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`，或改用 `display:inline-block`（需重新对齐图标）。
- **触发/证据**：企业名称超过 112px 时（`max-width:112px`）。

### P2-10 限流详情浮层仍固定 500px + `overflow-x:auto`
- **位置**：`scripts/inject.js:22246`（`.wbs-status-popover.is-rate-limit{width:500px;...overflow-x:auto}`）
- **问题**：本次修复只把 summary 收窄到 420px 并 `overflow-x:hidden`，详情浮层仍可能横向滚动；`grid-template-columns:8px auto minmax(0,1fr) auto minmax(0,auto)` 中两个 `auto` 列（`<span>` 标签 + `<b>` 数值）不可压缩，EN 长文本下出现横向滚动条。
- **修复**：改为 `width:min(500px,calc(100vw - 16px));overflow-x:hidden`，并把两个 `auto` 列改为 `minmax(0,auto)`，`b{white-space:normal;overflow-wrap:anywhere}`。
- **触发/证据**：限流徽标 → 详情浮层，英文 `Expected unlock` + 长模型名。

### P2-11 模态标题未做溢出处理
- **位置**：`scripts/inject.js:22892`（`.wbs-modal-title{font-size:13px;...}`）
- **问题**：仅在 `22485` 给 `.wbs-auto-modal-subtitle` 加了 ellipsis，通用标题无 `overflow-wrap`；360px 模态（`22872`）中拼接型标题（如「删除 N 个账号」+ 长名称）会溢出或挤压右上关闭按钮。
- **修复**：`.wbs-modal-title{overflow-wrap:anywhere;min-width:0}` 并在含关闭按钮的 flex 头里给标题 `flex:1`。
- **触发/证据**：账号/会话确认弹窗标题含长名称时。

### P2-12 测试假绿：只查 CSS 字符串存在，不查层叠与计算值
- **位置**：`scripts/inject.js:23550` vs `test-panel-visual-refactor.js:292-293`、`test-panel-ux-phase2.js:226`
- **问题**：P1-1/P2-6 均通过现有断言，说明「规则存在」≠「规则生效」。
- **修复**：在测试里加一层轻量层叠断言：提取 `.wbs-panel :is(.wbs-badge...)` 规则后断言其 `:is()` 参数不含 `.wbs-badge`（或断言 P1-1 的例外规则出现在 23550 之后），并把 `.wbs-body` 断言改为匹配最后一个规则。
- **触发/证据**：`npm test`/`run-regression-all.js` 全绿但视觉回归。

## 未发现问题的项

- **令牌作用域**：`--wbx-*` 的 5 处定义（23524–23528）全部落在 `.wbs-panel`/`[data-wbs-panel-overlay]`，未发现越界；`--wb-accent-blue` 仅 7 处（5 外部 + 2 白名单），与 `test-panel-visual-refactor.js:461` 一致；唯一含蓝回退的是 P1-3 的 `--wb-accent`。
- **Grid 固定列溢出**：除 P2-10 外，`.wbs-token-stats-table`（23291）、`.wbs-perf-row`（23293）、`.wbs-credit-summary-row`（23062）、`.wbs-session-copy-detail-row`（23243）均使用 `minmax(0,1fr)` 或已配 `overflow-wrap:anywhere`+ellipsis；未发现新的长文本重叠/裁字。
- **间距贴合**：`margin-bottom:0`/`margin:... 0 0` 逐条核对（22457、22462、22463、22639/22642、23093/23094、23300 等）均配有 offset 规则或属预期贴底；`.wbs-failover-card{margin:8px 0 var(--wbx-s2)}`（23166）未被后续 `.wbs-pcard` 规则覆盖（23166 更靠后）。未发现零间距回归。
- **动态注入 DOM / aria**：`wbs-name-group`、`wbs-model-rate-limit-summary-row`（18525，3 列与 CSS 的 3 列对齐）、`wbs-status-popover`（18491/18663 `aria-controls`）与对应选择器一致；`innerHTML` 中用户可控文本均经 `esc()`/`escAttr()`；i18n `{n}` 占位符有 `.replace()`。未发现选择器/DOM 不匹配。
- **负 margin**：`23065`（`margin-left:-7px`）用于抵销 `.wbs-acct-summary` 的 12px gap，`1311` 的 `margin-top:-28px` 是 sticky 渐隐遮罩，`1463` 是列表缩进修正，均为设计意图，未发现重叠。
