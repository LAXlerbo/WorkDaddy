# WorkDaddy 面板视觉语言与品牌一致性审计（2026-12-09）

- 审计对象：`scripts/inject.js`（只读），CSS 块 21981–23589，DOM 3300–21000；9 个 tab（account/theme/sessions/spaces/models/enhance/automations/pc/about）、通用弹窗/浮层、四主题。
- **Design read**：桌面端开发者效率工具的嵌入式设置面板（redesign），corporate-trust / Minimalism & Swiss Style；受众为重度桌面用户；既有品牌锚点是悬浮机器人图标 `#22C55E`。配色 1 中性 + 1 绿色强调，圆角分级 16/12/8，动效仅状态过渡，面板零渐变/零毛玻璃。
- **NEVER LIST 结论**：渐变 hero、三张等高卡、营销腔、6+ 层卡片嵌套、全站 `rounded-2xl` 均未发现；emoji 图标仅 2 处边缘功能（P2-4）；**毛玻璃未清除**（P1-1/2/3）为本轮主要反模式失败项。
- **参考护栏**：awesome-design-md 中**没有 WorkBuddy 精确匹配**，不编造。以 `references/mintlify.md`（绿色仅作强调、发丝线分隔、信息密度）与 `references/wise.md`（绿色成对前景色、克制阴影）作近似品牌护栏；最终以用户指定 `#22C55E` 绿色锚点与令牌作用域铁律为准。
- **对比度抽样计算**：`#9A9A9A/#FFF` = 2.81:1（失败）；`#5B6777/#F8FAFC` = 5.50:1；`#78869A/#FFF` = 3.70:1；`#4ADE80/#101828` = 10.18:1；`#166534/#FFF` = 7.13:1。

---

## P0 — 品牌身份漂移（必须修）

**P0-1｜21984（`.wbs-root,.wbs-status-popover,.wbs-credit-summary-popover,#wbs-token-stats-modal`，dark/cyber-purple/nebula）**
- 问题：三套深色主题把 `--wbs-primary/--wbs-primary-ink` 硬编码为遗留紫 `#7F77DD`，用户已否决的紫色语言仍驱动呼吸环、液柱、焦点与图表。
- 修复：三处统一改为 `#22C55E` / `#4ADE80`（`--wbs-primary-rgb:34,197,94` / `74,222,128`），删除紫色分支。
- 依据：用户指定绿色锚点；taste-craft corporate-trust「一视口一个强调色」；截图 2 的绿色账号卡应保持一致。

**P0-2｜8595 + 3409（`root.appendChild(mask)`；`document.body.appendChild(root)`，配合 21983/23524）**
- 问题：用量统计弹窗挂在 `.wbs-root` 下，而 root 没有 `[data-wbs-panel-overlay]`，`--wbx-*` 令牌不继承，弹窗只能吃宿主 `--wb-*` 与 root 紫色 `--wbs-primary`（23268/23295 焦点环、23278 图表色阶全部偏色）。
- 修复：挂载时走 `mountPersistentOverlay(mask)`（或给 mask 加 `data-wbs-panel-overlay`），使其在 23524 令牌作用域内。
- 依据：令牌作用域铁律；P0-1 的紫色由此泄漏到弹窗。

**P0-3｜22242–22243（`.wbs-daily-rings` 浅色/深色）**
- 问题：「连续登录 N 天」徽章浅色用近黑实心 `--wbs-badge-bg:#1f1f1f`、深色用薰衣草液柱 `rgba(170,160,235,.62)` 且带 `blur(12px)`，与面板其余中性/绿色浅底徽章（23550/23551）是两套语言。
- 修复：沿用 23550 的 `--wbx-surface-sunken` + `--wbx-success` 文字，液柱改 `var(--wbx-accent-strong)`，去掉 blur。
- 依据：用户截图 2 的深色徽章；corporate-trust「状态色只作状态、不装饰」。

---

## P1 — 反 AI 味与对比度（上线前修）

**P1-1｜22308、22354（`.wbs-switch-slider`、`.wbs-explore-card`）**
- 问题：面板内部仍有 `backdrop-filter:blur(8px)` 与 `blur(18px) saturate(1.3)`，违反「面板零毛玻璃」。
- 修复：改不透明 `--wbx-surface` / `--wbx-surface-subtle`，依赖 1px hairline 造层次。
- 依据：NEVER LIST #5；用户去 AI 化清单。

**P1-2｜22008、22046、22168、23259（消息导航 tooltip、引用按钮、账号备注弹窗、用量遮罩）**
- 问题：浮层普遍使用 `blur(5px–22px)`，其中 `.wbs-usage-modal-mask` 是全屏模糊遮罩，形成第二套「玻璃拟态」视觉语言。
- 修复：统一不透明表面 + `--wbx-shadow-popover`，遮罩改纯半透明深色、去掉 backdrop-filter。
- 依据：NEVER LIST #5；corporate-trust「阴影最多 `0 1px 2px`，靠边框不靠模糊」。

**P1-3｜23274（`.wbs-usage-header`）**
- 问题：用量统计弹窗的吸顶头用 `blur(14px)` 半透明背景，与同弹窗内其他不透明区域割裂。
- 修复：改 `var(--wbx-surface)` 实底 + 底部 1px hairline。
- 依据：P1-2 同族；taste-craft「深度来自结构，不靠模糊」。

**P1-4｜21993、22004、22035、22112、23295（`--wb-accent-blue,#4F86FF` 焦点/高亮）**
- 问题：焦点环与高亮仍用旧蓝，23295 的 `var(--wb-accent-blue)` 无 fallback，宿主未定义时焦点环直接消失。
- 修复：统一 `var(--wbx-accent-strong)`；root 层浮层用 `var(--wbs-primary,#22C55E)` 兜底。
- 依据：用户绿色锚点；UI 焦点 ≥3:1；P0-2 作用域。

**P1-5｜22303（`.wbs-ask-hint`，enhance tab 决策弹窗卡）**
- 问题：硬编码 `color:#9A9A9A` 在 `#FFF` 上仅 2.81:1，正文对比度不达标，且未被 panel 令牌覆盖。
- 修复：改 `color:var(--wbx-text-muted)`（对应 5.50:1）。
- 依据：WCAG AA 正文 ≥4.5:1；taste-craft 全库红线「禁低对比灰字」。

**P1-6｜23291（`.wbs-token-model-scroll:after`）**
- 问题：滚动底部遮罩用 `linear-gradient(to bottom,transparent,...)`，是全文件唯一渐变，违反零渐变。
- 修复：去掉伪元素，或改为 1px `--wbx-hairline` 分隔 + 实底底边。
- 依据：`/impeccable` 反模式 #1；用户「零渐变」。

**P1-7｜22083/22097/22098、22092/22093、22177（机器人眨眼、休眠呼吸灯、签到脉冲）**
- 问题：存在 7s/2.2s/1.2s 无限循环动画，用户要求「动效仅状态过渡」。
- 修复：删除装饰性无限循环；保留加载 spinner（有明确进行中语义），其余改 hover/状态一次性过渡。
- 依据：taste-craft NEVER LIST「无限循环」；impeccable「无弹性/无循环动效」。

---

## P2 — 收尾一致性

**P2-1｜23525（面板令牌映射）**
- 问题：`--wbs-primary-rgb:46,98,230` 是遗留蓝色死声明（同规则后被 `22,101,52` 覆盖），误导后续维护。
- 修复：删除该声明。
- 依据：硬编码颜色破坏令牌；品牌去蓝化。

**P2-2｜22263、22468、23294（`.wbs-badge` 10px、`.wbs-auto-trigger-chip` 10px、`.wbs-pie-name small` 10px）**
- 问题：面板内多处正文/标签低于 12px，corporate-trust 明确禁止 <12px 文字。
- 修复：统一提到 12px（`--wbx-fs-meta`），必要时用字重/间距而非缩字号塞信息。
- 依据：genre pack corporate-trust「文字 <12px 即失败」。

**P2-3｜23065（`.wbs-acct-summary>[data-act="model-rate-limit-summary"]`）**
- 问题：`margin-left:-7px` 让限流徽章压进相邻徽章，截图 2 的徽章串拥挤正由此而来。
- 修复：去掉负边距，改用 `gap:var(--wbx-s2)`。
- 依据：间距/徽章韵律；截图 2 账号汇总行。

**P2-4｜23544（`.wbs-panel .wbs-modal-btn.primary,...,.wbs-model-action.primary:hover:not(:disabled)`）**
- 问题：`:hover:not(:disabled)` 只作用于选择器列表最后一项，其余三个主按钮的 hover 覆盖失效。
- 修复：拆成独立规则或给四个选择器都写 `:hover:not(:disabled)`。
- 依据：CSS 选择器列表语义；状态过渡完整性。

**P2-5｜3353、19277（`#wbs-pick-btn` 的 🔍、自动化暂停态 `⏸`）**
- 问题：两处 emoji/符号当 UI 图标，违反 NEVER LIST #4。
- 修复：换 1.5px stroke SVG（与 tab 图标同一套）。
- 依据：NEVER LIST #4「emoji 绝不作为图标」。

---

## 明确未发现

- **流派身份**：无工业粗野/解密蓝图残留、无第二套蓝紫主 CTA（紫色只存在于上述遗留令牌，已列 P0）；面板主体确为 corporate-trust / Swiss 克制工具气质。
- **排版**：英文模式 `English` 裁字已在 23563–23567（`min-width:76px`、`white-space:nowrap`）修复；数字 `tabular-nums` 在 22209/22217/23530/23294 等覆盖到位；字号阶梯 16/14/13/12 有明确层级，未发现失控。
- **间距**：折叠卡与账号卡零间距已在 23166（`margin:8px 0 var(--wbx-s2)`）修复；限流汇总文字重叠已在 23246（`grid-template-columns:minmax(0,1fr) auto minmax(0,1.6fr)` + `overflow-wrap:anywhere`）修复；三张参考截图均为修复前状态。
- **深度**：面板圆角分级 16/12/8/999 到位，主阴影 blur 32–40px、低透明度，符合规范；未发现「卡片套卡片」超 2 层。
- **绿色用量**：面板内绿色仅用于选中态、状态与单一主按钮，未见大面积铺色（P0-3 的徽章是例外）。
