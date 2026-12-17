# 面板各功能页面布局与交互审查 · 增量 PRD

> 日期：2026-12-08　|　审查对象：`scripts/inject.js`（只读，未修改任何文件）
> 阶段：第一阶段 审查 + 增量 PRD（不含实现）
> 视角：真实用户在默认窗口（`width:min(720px,94vw)` × `height:650px`，tab 固定 5 列 2 行）下的交互体验

---

## 一、审查范围与方法

### 审查方式
静态通读 `scripts/inject.js` 的 DOM 模板字符串、内联 CSS 数组（21803–23348 行）与事件绑定，按「默认窗口下的可见性 / 可达性 / 反馈完整性 / 跨页一致性」四条线索逐页核对，问题均给出文件行号或函数名作为证据。

### 关于「已修项」的审查立场（本次重点澄清）
v1.11.3–v1.11.5 修过的项目（更新卡 CHANGELOG、模型限流徽标弹层、会话筛选换行/主卡滚动/成本卡折叠、积分到期悬浮归属）**只说明这些功能「可用」，绝不代表其 UI 已达标准**。本次对它们与其它页面一视同仁，按同一套用户体验判据重新审，不豁免、不降权、也不把它们当样板要求其它页面照抄。详见第七节「已修项的 UI 复核」。

### 我采用的 UX 判据（来自用户视角 + 项目整体一致性归纳，非来自已修项）
1. **可见性**：默认窗口首屏内，关键信息与操作不被截断、不需猜测、不需反复滚动才能改设置。
2. **对齐与层级**：同组元素视觉层级清晰；一个 flex 行内只保留一个「推到右侧」的对齐锚点，避免多点 auto 互相争夺。
3. **反馈闭环**：加载 / 成功 / 失败 / 空态 / 二次确认均有明确、不误导的呈现。
4. **状态一致**：折叠、筛选、驻留等用户状态在同类组件间行为一致且可预期。
5. **窄屏与 i18n 健壮**：窗口缩至约 340px、中英文两档文案下不溢出、不截断、可操作。
6. **无障碍语义**：交互元素有正确的 `aria-*` / 可访问名称，键盘可达。

### 实际审查的 pane / 关键函数（9 个显式 tab + 1 个外挂）

| Tab | 构建函数 / 关键位置 |
| --- | --- |
| 账号 account | `accountsPane.innerHTML`（6539）、`renderIdleCard`/`refreshIdleCard`（6748/6794）、`setupModelRateLimitPopover`（7760）、`setupCreditSummary`/`creditOpacity`（7377/2360）、`opsPopover`（6638）、`.wbs-acct-list`（22906） |
| 主题 theme | `buildThemePane`（12213）、分段/头像选项绑定（13202–13262） |
| 会话 sessions | `buildSessionsPane`（10337）、`refreshSessionCost`（10279）、`wireSessionsPane`（~11070–11150）、云端残留卡（10412）、筛选行 DOM（10353–10360）、`renderSessionExport`/`pollSessionExport`（10449/10468） |
| 空间 spaces | `buildSpacesPane`（19620）、CSS 23196–23237 |
| 模型 models | `buildModelsPane`（11711）、限流徽标渲染（18319）、CSS 22560–22654 |
| 增强 enhance | `buildEnhancePane`（12300）、`loadDshOps`（12453）、快捷短语列表（22212） |
| 自动化 automations | `buildAutomationPane`（9069）、官方任务折叠卡（9967）、CSS 22279–22314 |
| 电脑 pc | `buildPcPane`（12565）、`wirePcPane`（12584） |
| 关于 about | `buildAboutPane`（12617）、更新卡 CHANGELOG 处理（12887–12893）、`.wbs-update-notes`（22819） |
| 外挂 settings（记忆页） | `switchTab` 引用（9060），由外挂注入，本次不深审 |

### 全局机制
面板容器 `.wbs-panel`（21945，英文加宽 21948）｜滚动体 `.wbs-body`（21974 / 23190–23195）｜Tab 栏 `.wbs-tabs`（22250–22267）｜Pane 显隐 `.wbs-pane`（22268–22269）｜Tab 切换与记忆 `switchTab`/`restorePanelTab`（9030/9013）

---

## 二、问题清单

> 本次**未发现 P0 阻断项**（面板可正常打开、切换、操作）。按影响程度分为 P1 / P2。
> 凡属于 v1.11.3–v1.11.5 已修区域的 UI 遗留，均在「来源」列标注，并在第七节逐条复核。

| 编号 | 页面 | 现象 | 用户影响 | 证据（行号 / 函数） | 优先级 | 来源 |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | 会话 | 成本卡头部三个按钮（折叠/复制/刷新）各自写 `margin-left:auto`，再用两条高优先级规则回补丁 | 默认窗口下对齐靠「覆盖链」维持，脆弱；窄窗口/英文下按钮易错位或把标题挤走 | `.wbs-cost-toggle{margin-left:auto}` 22476、`.wbs-cost-refresh{margin-left:auto}` 22442、`.wbs-cost-copy{margin-left:auto}` 22444，随后 22478/22479 覆盖为 `8px`/`0` | **P1** | v1.11.5 成本卡折叠 |
| A2 | 会话 | 筛选行 CSS 同选择器重复定义，两条规则互相覆盖 | v1.11.5 刚修区域残留冗余；后续改宽度/换行时易「改了不生效」，回归风险高 | `.wbs-sess-filter-row{flex:0 0 auto}` 22432 与 `{flex:1 1 200px}` 22471 重复；`:last-child` 22433；DOM 三条筛选行 10353/10354/10360 | **P1** | v1.11.5 筛选换行 |
| A3 | 跨页 | 折叠状态记忆策略不一致：账号页折叠存后端、刷新不丢；成本卡/官方任务卡/网关卡/云卡片折叠均不记忆 | 用户收起的卡片在关闭面板或刷新后「自己弹回来」，需反复操作；同类交互行为不统一 | 账号 idleCard 存后端 `/api/idle-switchback` 的 `info.collapsed`（6767、6823，不带 PROFILE_ID）；账号其它卡 `setupFoldCard` 用 `workdaddy.ui.fold.<PROFILE_ID>.<card.id>`（6596–6611）；成本卡 10295–10302（仅切 class/aria）；官方卡 9967；网关卡 14135；云卡片 10413（用 `hidden`） | **P1** | 含 v1.11.5 成本卡折叠 |
| A4 | 账号 | 积分到期分布条的透明度与紧急度倒挂：越临近到期 alpha 越低，已到期仅 0.05 几乎不可见 | 最需要被注意的「即将/已经到期」积分反而最淡，视觉层级与用户目标相悖，关键信息读不出 | `creditOpacity(days)` 2360–2363：`0.05 + 0.95*min(29,days-1)/29`；注入 7400；CSS `--wbs-credit-alpha` 22052 | **P1** | v1.11.5 积分到期悬浮 |
| A5 | 账号 | 积分到期分布的「账号归属」用原生 `title` 悬浮，而非面板已有的富悬浮组件 | 原生 title 样式不可控、延迟长、窄屏/触屏无法触发、多行靠 `&#10;` hack；用户难以读到归属，与限流徽标的富悬浮体验不一致 | `setupCreditSummary` 7399–7400（`title="' + tip + '"…replace(/\n/g,'&#10;')`）；对比 `showStatusPopover` 6483 | **P1** | v1.11.5 积分到期悬浮 |
| A6 | 关于 | 更新卡 CHANGELOG 区域无高度上限，`white-space:pre-wrap;overflow:visible` | 版本说明很长时把更新卡撑高，挤掉关于页其它信息，用户要滚动很久才看到按钮 | `.wbs-update-notes{…white-space:pre-wrap;overflow:visible…}` 22819；DOM 12626；清洗逻辑 12887–12893 | P2 | v1.11.3 更新卡 CHANGELOG |
| A7 | 模型/账号 | 限流徽标把完整详情塞进 `title`/`aria-label`（含多行），窄面板下 `side` 弹层翻到右侧易覆盖账号列表 | 悬浮文字过长且不可控；弹层定位与内容长度均未针对窄面板收敛 | `renderRateLimitBadge` 18317–18319；`positionStatusPopover` side 分支 6465–6468、clamp 6477–6478 | P2 | v1.11.4 限流徽标弹层 |
| A8 | 空间 | Hero 指标区固定 4 列且无窄屏降级 | 窄窗口（面板可缩至 340px）或英文下每格约 80px，数字与中文标签被 ellipsis 截断 | `.wbs-space-hero{grid-template-columns:repeat(4,minmax(0,1fr))}` 23200；对比其它页 `@media(max-width:700px)` 23122/23129 | P2 | — |
| A9 | 模型 | 批量操作条 `flex-wrap:nowrap`，而会话页同类条是 `wrap` | 模型批量按钮较多时窄窗口溢出面板，按钮被裁或顶破卡片 | `.wbs-model-batchbar{flex-wrap:nowrap}` 22593 vs `.wbs-sess-batchbar{flex-wrap:wrap}` 22548 | P2 | — |
| A10 | 全局 tab | Tab 栏固定 5 列，加宽验证仅覆盖中文 | 英文面板加宽到 880px 但列数不变；窄窗口（94vw）下英文标签如 Automations/Settings 被 ellipsis 成「Aut…」 | `.wbs-tabs{grid-template-columns:repeat(5,1fr)}` 22259、`.wbs-tab{white-space:nowrap;overflow:hidden}` 22262、子 span ellipsis 22263、英文宽度 21948；注释仅验证中文 22255–22258 | P2 | — |
| A11 | 全局 body | `max-height` 用硬编码 `118px` 抵扣 head+tabs，但 tab 已改为 2 行 | 矮窗口下 body 比可用区偏矮、底部留白；魔法数字与实际高度脱节，改 tab 行数会再次错位 | `.wbs-body{max-height:calc(min(78vh,660px) - 118px)}` 23190；tab 固定 2 行 22259；account/spaces 特例 23192/23195 | P2 | — |
| A12 | 会话 | 成本卡「刷新」点击无 loading 反馈 | 用户不确定请求是否发出，重复点击；项目已有 `is-loading` 样式却未用 | `.wbs-cost-copy.is-loading` 22446 存在；`refreshSessionCost` 10281–10303 仅用 `fetching` 标志 return，未给按钮加态 | P2 | v1.11.5 成本卡折叠 |
| A13 | 增强 | dsh-ops「确认卸载」3.2 秒后静默复位，无倒计时提示 | 用户以为按钮保持 armed，点下去才发现已失效，需重新点击 | `loadDshOps` 12539–12545 `setTimeout(...,3200)` 复位，无视觉进度 | P2 | — |
| A14 | 会话 | 导出进度读取失败时无限重试，文案固定「正在重试…」 | daemon 长期不可用时进度条永久卡住，无「放弃/重试次数」出口 | `pollSessionExport` 10476–10480 catch 分支持续 `setTimeout` 轮询 | P2 | — |
| A15 | 会话 | 成本卡折叠按钮仅用 Unicode 字符 ⌃/⌄；虽有 title/aria-label，但 aria-label 静态写死「折叠成本详情」不随折叠态切换 | 折叠后读屏仍播报「折叠成本详情」，语义与实际状态相反；Unicode 符号跨字体渲染不一致 | DOM 10345（`title="折叠/展开成本详情" aria-label="折叠成本详情"`）；toggle 逻辑 10292–10302 只改 `textContent` 与 `aria-expanded`，未同步 aria-label | P2 | v1.11.5 成本卡折叠 |

---

## 三、P1 建议方案

> 原则：**复用项目已有模式**，不引入新依赖、不改视觉风格、不新造组件。

### A1｜成本卡头部按钮对齐收口（v1.11.5 遗留）
- **DOM**（成本卡头部，约 10340 附近）：把折叠/复制/刷新三按钮包进 `.wbs-cost-head-actions`。
- **CSS**：新增 `.wbs-cost-head-actions{display:flex;align-items:center;gap:6px;margin-left:auto;flex:0 0 auto}`；删除 22442/22444/22476 三处 `margin-left:auto` 与覆盖补丁 22478/22479；标题/badge 加 `min-width:0`。
- **交互**：保留 22481 折叠后 `margin-bottom:0`。一个 auto 取代三个 + 两条覆盖，窄窗口下按钮组整体收缩。

### A2｜筛选行 CSS 去重（v1.11.5 遗留）
- 删除 22432 的 `{flex:0 0 auto}`，仅保留 22471 `{flex:1 1 200px;min-width:0}`；确认 `:last-child`（22433）是否仍有意图，无则一并删除。
- DOM 三条筛选行（10353/10354/10360）不变，保持 `.wbs-sess-filters{flex-wrap:wrap}`（22430）。
- 验收：720px 下尽量同排；缩到约 340px 时按 wrap 换行，时间/体积末段（「≥1 GB」）不被挤掉。

### A3｜统一折叠状态记忆（含 v1.11.5 成本卡）
- **先说清现状的三种存储**（务必区分，避免切号串状态）：
  1. `setupFoldCard`（6596–6611，账号页 failover/上下文体检卡在用）用 `workdaddy.ui.fold.<PROFILE_ID>.<card.id>` 存 localStorage，**带 PROFILE_ID 隔离**；
  2. `PANEL_TAB_KEY`（8997）同样带 PROFILE_ID；
  3. 账号页 idleCard 走后端 `GET|POST /api/idle-switchback` 的 `info.collapsed`（6767、6823），**不带 PROFILE_ID**——由后端按账号维度存储，故不串状态。
- **统一方案**：成本卡/官方任务卡/网关卡/云卡片统一复用 `setupFoldCard` 的键前缀 `workdaddy.ui.fold.<PROFILE_ID>.<card.id>`（6596–6611），确保与现有折叠卡、tab 记忆一致的 profile 隔离，切号不串状态。**不要**另造不带 PROFILE_ID 的键（会串号），也不要把 idleCard 的后端存储改成 localStorage（它是按账号后端存储，语义不同，保持不动）。
- 在成本卡（10295–10302）、官方任务卡（9967）、网关卡（14135）、云卡片（`wireCloudCard` ~10615）初始化与 toggle 处接入该通用机制。
- 云卡片收敛到 `.collapsed` + `.wbs-fold-body`（22957）显隐，保留其 `role="button" tabindex="0" aria-expanded`（10413）。
- 成本卡维持默认展开（10291 注释）；记忆仅覆盖用户手动操作过的卡。

### A4｜积分到期条透明度反直觉（v1.11.5 遗留）
- **问题本质**：`creditOpacity`（2360–2363）让 days 越小 alpha 越低，已到期仅 0.05，与「越临近到期越要提醒」相悖。
- **方案**：反转映射——临近/已到期用高对比（alpha→1 + 告警色），远期用低饱和；或保留色相、仅对「≤7 天」加醒目标记（红边/图标）。用 `--wbs-credit-alpha` 现有变量实现（22052），不改结构。
- 与账号列表「<7 天红字」的既有提醒语言保持一致。

### A5｜积分归属改用富悬浮（v1.11.5 遗留）
- **问题本质**：`setupCreditSummary`（7399–7400）用原生 `title` + `&#10;` 显示逐账号归属，样式/延迟/触屏/多行全不可控。
- **方案**：复用 `showStatusPopover`（6483）富悬浮，仿照限流徽标 `modelRateLimitSummaryPopoverHtml`（18355 附近）的分组结构渲染「账号 · 积分」多行列表；`wbs-credit-summary-row` 保留 `title` 作为无 JS 兜底，但主通道走富悬浮。
- 昵称继续走 `state.mask ? maskAccountName(...)` 脱敏（7397），不破坏脱敏策略。

---

## 四、P2 建议（简写）

- **A6 更新卡**：给 `.wbs-update-notes` 加 `max-height:180px;overflow-y:auto`（复用 `.wbs-conflict-list` 22516 写法），长 CHANGELOG 在卡内滚动而非撑开面板。
- **A7 限流徽标**：`title`/`aria-label` 只放一句摘要，详情留给富悬浮；`positionStatusPopover` 的 side 分支（6465–6468）在面板窄于弹层时优先用 `below`。
- **A8 空间 Hero**：加 `@media(max-width:520px){.wbs-space-hero{grid-template-columns:repeat(2,minmax(0,1fr))}}`，复用 23122 媒体查询。
- **A9 模型批量条**：`flex-wrap:nowrap` → `wrap`，与会话页对齐（22548）。
- **A10 英文 Tab**：窄屏/英文下把 `repeat(5,1fr)` 换成 `repeat(auto-fit,minmax(84px,1fr))` 或为英文配更短标签。
- **A11 body 高度**：去掉 23190 硬编码 `max-height`，统一靠 `.wbs-panel` flex column + `.wbs-body{flex:1;min-height:0}`（21974）；复核 account/spaces 特例（23192/23195）。
- **A12 刷新反馈**：`refreshSessionCost` 请求期间给 `#wbs-cost-refresh` 加 `.is-loading`（22446 已有）并 disabled，结束恢复。
- **A13 卸载倒计时**：armed 期间文案改「确认卸载 (3)」每秒递减，或复用 toast。
- **A14 导出重试**：给 `pollSessionExport` 增加重试上限与「重试/放弃」出口。
- **A15 折叠按钮语义**：10345 已有 `title`/`aria-label`，无需新增；只需让 `aria-label` 随折叠态更新（折叠后→「展开成本详情」，走 i18n，与 10299–10300 的 textContent/aria-expanded 同步），并把 Unicode ⌃/⌄ 换成现有 `.wbs-fold-chevron` SVG（22953）。

---

## 五、验收标准（Checklist）

**布局 / 溢出**
- [ ] 默认 720px 与缩至约 340px 两档下，会话页三条筛选行完整可见、末段不被截断（A2）
- [ ] 成本卡头部三按钮在两档宽度下对齐稳定，标题不被挤走（A1）
- [ ] 空间页 Hero 在窄窗口/英文下指标标签可读、无 ellipsis（A8）
- [ ] 模型页批量按钮窄窗口下不溢出面板（A9）
- [ ] 英文模式下 9 个 tab 在 94vw 窄窗口无省略号（A10）

**已修项的 UI 复核（功能可用之外）**
- [ ] 积分到期条：临近/已到期为最高视觉权重，远期递减，与「<7 天红字」语言一致（A4）
- [ ] 积分归属悬浮走富悬浮组件，多行账号清晰可读、窄屏/触屏可达、昵称脱敏仍在（A5）
- [ ] CHANGELOG 长文本在卡片内滚动，不再撑高关于页（A6）
- [ ] 限流徽标 `title` 为简短摘要、详情走弹层；窄面板弹层不覆盖账号列表（A7）
- [ ] 成本卡折叠后刷新/重开面板保持用户选择，且切号不串状态（A3）

**折叠 / 展开**
- [ ] 成本卡/官方任务卡/网关卡/云卡片折叠后，关闭面板再打开、刷新仍保持（A3）
- [ ] 所有折叠头具备正确 `aria-expanded`，成本卡 aria-label 随折叠态同步（A3/A15）
- [ ] 成本卡折叠后正文隐藏、头部无多余留白（回归 22480–22481）

**反馈闭环**
- [ ] 成本卡刷新期间按钮有 loading 态且不可重复点击（A12）
- [ ] 导出失败在有限重试后给出明确「重试/放弃」出口（A14）
- [ ] dsh-ops 卸载 armed 状态有可见倒计时或提示（A13）

**一致性 / 约束**
- [ ] 模型/会话批量条换行规则一致（A9）
- [ ] 全局 body 滚动不再依赖硬编码 118px 抵扣（A11）
- [ ] 未新增第三方依赖
- [ ] 未改动整体视觉风格，仅复用现有 fold / scroll / tooltip / segmented 模式
- [ ] 已修项按 UX 判据复核完毕，未当作样板豁免

---

## 六、「不做」清单（避免过度设计）

- 不重做面板视觉风格、配色、圆角、毛玻璃，也不调整整体尺寸体系。
- **不改动已修项的功能逻辑**（CHANGELOG 解析、限流弹层事件绑定、筛选换行规则、主卡滚动容器、成本卡折叠动作、积分归属计算）；**但其 UI 遗留照审照改**（见第七节，已并入问题清单 A1–A7、A12、A15）。
- 不把 v1.11.3–v1.11.5 的修复手法当「标准」强令其它页面照抄；标准是第一节归纳的 UX 判据。
- 不深审 / 不改动外挂注入的 settings（记忆）页，也不把外挂 tab 缺失声明当作 bug。
- 不为每个折叠卡单独造持久化组件——统一复用 `setupFoldCard` 的 profile 隔离键；idleCard 的后端存储保持不动。
- 不新增 toast/动画库、不引入 UI 框架；沿用现有 `toast()`、`.wbs-fold-*`、`.wbs-sess-seg`、`showStatusPopover` 等模式。
- 不扩大到面板外的浮层（消息导航、md 查看器、usage 弹窗等），本次只审面板内各功能页。

---

## 七、已修项的 UI 复核

> 立场：v1.11.3–v1.11.5 的修复只保障「功能可用」，其 UI 按第一节 UX 判据重新审，与未修项同等标准、不豁免。逐条给出**功能可用但 UI/交互仍不达标的具体遗留**（页面 + 现象 + 优先级），并已并入第二节问题清单。

### 7.1 v1.11.3 更新卡片显示 CHANGELOG
- 功能现状：版本说明能解析并展示（12887–12893 逐行清洗、过滤 SHA256/URL/full changelog）——**功能可用**。
- **UI 仍有问题的清单**：
  - 关于页 — CHANGELOG 区无高度上限、`overflow:visible`，长说明撑高卡片、挤掉其它信息（A6，P2）。

### 7.2 v1.11.4 模型限流徽标弹层
- 功能现状：hover/focus/click/pin/Escape/边界 clamp 齐全（7760–7876、6465–6481）——**功能可用**。
- **UI 仍有问题的清单**：
  - 账号页/模型页 — 徽标 `title`/`aria-label` 塞完整多行详情，悬浮文本过长不可控（A7，P2）；
  - 账号页 — 窄面板下 `side` 弹层翻到右侧可能覆盖账号列表（A7，P2）。

### 7.3 v1.11.5 会话页筛选换行
- 功能现状：三条筛选行可换行（22430 `flex-wrap:wrap`）、末段不被挤掉——**功能可用**。
- **UI 仍有问题的清单**：
  - 会话页 — 筛选行 CSS 同选择器重复定义、互相覆盖，维护中易「改了不生效」（A2，**P1**）。

### 7.4 v1.11.5 会话页主卡滚动
- 功能现状：`#wbs-sess-main-card{overflow-y:auto;min-height:0}`（22473）让长列表在主卡内滚动——**功能可用**。
- **UI 仍有问题的清单**：滚动容器本身按可见性/层级判据复核未见新阻断；但与 A2 修复联动，改 CSS 时需回归滚动高度，避免「改了筛选换行却回退主卡滚动」（关联 A2，**P1**）。

### 7.5 v1.11.5 成本卡折叠
- 功能现状：`.is-collapsed` 隐藏正文、头部 `margin-bottom:0`（22480–22481）——**功能可用**。
- **UI 仍有问题的清单**：
  - 会话页 — 头部三按钮多点 `margin-left:auto` + 覆盖补丁，对齐脆弱（A1，**P1**）；
  - 跨页 — 折叠状态不记忆，重开面板即复位，与账号页不一致（A3，**P1**）；
  - 会话页 — 刷新无 loading 反馈（A12，P2）；
  - 会话页 — 折叠按钮仅 Unicode 符号；已有 title/aria-label 但 aria-label 静态、不随折叠态切换，读屏语义相反（A15，P2）。

### 7.6 v1.11.5 积分到期分布悬浮显示账号归属
- 功能现状：同一天桶可逐账号列出归属并悬浮可见（7395–7400），脱敏也在位——**功能可用**。
- **UI 仍有问题的清单**：
  - 账号页 — 分布条透明度与紧急度倒挂，已到期近乎不可见（A4，**P1**）；
  - 账号页 — 归属用原生 `title`，样式/延迟/触屏/多行均不可控，与限流富悬浮不一致（A5，**P1**）。
