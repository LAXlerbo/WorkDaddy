# WorkDaddy 星云主题组件样式走查

> 目的：为后续真正自制主题建立组件清单、样式参数和性能边界。
> 走查范围：本机 WorkBuddy 客户端 CSSOM（1524 条弹窗/浮层/菜单背景规则，227 个背景变量）与运行态 CDP 实测。
> 适用主题：`nebula`（星云），其他主题不受影响。

## 1. 统一玻璃参数

| 参数 | 值 | 用途 | 实时模糊 |
|---|---|---|---|
| `--wd-glass-surface` | `rgba(20,24,31,.86)` | 弹出菜单、浮层、小/中对话框、提示气泡 | `blur(14px) saturate(1.08)` |
| `--wd-glass-modal` | `rgba(20,24,31,.88)` | `.wb-modal`、确认/详情类模态框 | 同上 |
| `--wd-glass-panel` | `rgba(20,24,31,.82)` | 全屏/侧栏大面板（消息中心、抽屉） | 无（底层壁纸已预模糊） |
| `--wd-glass-card` | `rgba(24,29,37,.62)` | 主内容区卡片（表格、代码块、队列、输入框） | 无 |
| `--wd-glass-hover` | `rgba(34,40,50,.78)` | 卡片悬停态 | 无 |
| `--wd-glass-line` | `rgba(255,255,255,.16)` | 弹窗/卡片边框、分隔线 | — |

设计原则：

- **弹窗类优先降低透明度（提高 alpha）**，再叠加适度模糊，避免亮色壁纸上文字发灰。
- **全屏面板不加实时模糊**，只提高 alpha，避免滚动成本。
- **内容区卡片不加实时模糊**，复用静态壁纸预模糊缓存。
- 弹窗内部区块（如 `.user-menu-section`）不再叠第二层不透明底色，仅保留 `rgba(255,255,255,.035)` 的轻微明度区分。

## 2. 组件走查清单

### 2.1 全屏 / 大面板

| 组件 | 选择器 | 原变量 / 原值 | 现策略 |
|---|---|---|---|
| 消息中心全屏弹窗 | `.notifications-panel` | `--wb-bg-primary` = `#0a0a0a` | `rgba(20,24,31,.82)`，无模糊，保证长列表可读（patch-112） |
| 抽屉 | `.wb-drawer`, `.claw-sidebar-drawer` | `--wb-drawer-panel-bg` / `--wb-color-bg-secondary-hover-active` | `--wd-glass-panel` / `--wd-glass-surface` + 14px 模糊（patch-113） |

### 2.2 头像菜单与悬浮浮层

| 组件 | 选择器 | 原变量 / 原值 | 现策略 |
|---|---|---|---|
| 头像菜单外层 | `.user-menu-popover` | `--wb-bg-popover` → `--wb-bg-secondary` = `transparent` | `rgba(20,24,31,.86)` + 14px 模糊（patch-113） |
| 头像菜单分区 | `.user-menu-section` | `--wb-bg-card` = `#111113` | `rgba(255,255,255,.035)`，避免二次叠暗（patch-113） |
| 移动端连接弹层 | `.mobile-connect-popup-layer` | `--wb-bg-popover` = `#111113` | `rgba(20,24,31,.86)` + 14px 模糊（patch-111/113） |
| 通用弹层 | `.wb-popover`, `.cr-popover`, `.cr-menu`, `.wb-cascader-popover`, `.colleague-selector-popover`, `.task-list-popover` | `--wb-bg-popover`, `--cr-bg-popover`, `--wb-dropdown-bg-color` | 统一 `--wd-glass-surface` + 14px 模糊 |
| 组件哈希浮层 | `._popover_1a264_37`, `._popover_1ynl6_8`, `._popover_1jul8_12`, `._publishPopover_wn1dt_33`, `._wbMentionPanel_1ju0p_40` | `--cb-context-popover-bg`, `--cb-bg-primary`, `--wb-bg-content` | 统一 `--wd-glass-surface` + 14px 模糊 |
| 下拉菜单 | `._dropdown_1rimk_36`, `._dropdownMenu_1ujke_139`, `._mode-selector-dropdown_1ri6s_82`, `._nav-menu-dropdown_1ri6s_352`, `._color-picker-popup_1ri6s_673` | `--cb-dropdown-bg-color`, `--cb-panel-bg-primary` | 统一 `--wd-glass-surface` + 14px 模糊 |
| 提示气泡 | `.wb-tooltip`, `.cr-tooltip`, `.oneid-react-menu__popup` | `--wb-bg-tooltip`, `--cr-tooltip-bg`, `--td-bg-color-container` | `rgba(20,24,31,.90)` + 14px 模糊 |

### 2.3 模态对话框

| 组件 | 选择器 | 原变量 / 原值 | 现策略 |
|---|---|---|---|
| 通用模态框 | `.wb-modal` | `--wb-modal-panel-bg` / `--wb-bg-modal` = `#111113` | `rgba(20,24,31,.88)` + 14px 模糊 |
| 第三方/业务模态框 | `.oneid-react-dialog`, `.t-dialog`, `.org-picker-view-dialog.oneid-react-dialog`, `.custom-menu-dialog`, `.cfp-folder-modal` | `--cnf-bg`, `--td-bg-color-container`, `--org-picker-bg` | `rgba(20,24,31,.86)` + 14px 模糊 |
| 业务对话框 | `.connector-qr-modal`, `.network-check-modal`, `.self-check-modal`, `.keep-dialog-modal`, `.share-task-dialog-container`, `.cb-add-marketplace-modal`, `.connector-token-config-modal`, `.create-workspace-modal`, `.folder-picker-modal`, `.purchase-blocked-modal-card`, `.wb-schedule-reminder-popup`, `.virtualization-approval-popup`, `.atm-detail-modal`, `.ec-share-modal`, `.ec-detail-modal`, `.expert-import-dialog-prompt` | `--wb-bg-primary`, `--cb-vscode-editor-background`, `--vscode-dropdown-background`, `--vscode-editorWidget-background`, `--wb-bg-card` | `rgba(20,24,31,.86)` + 14px 模糊 |
| 遮罩层 | `.wb-modal__overlay`, `[class*="-modal-overlay"]`, `--wb-modal-overlay-mask-color` | 深色遮罩 | 保持原位，不透明化或模糊 |

### 2.4 主内容区卡片与输入区

| 组件 | 选择器 / 变量 | 现策略 |
|---|---|---|
| 表格滚动容器 | `.cr-table-block__scroller`（`--wd-table-glass`） | `rgba(24,29,37,.34)`，表头 `rgba(255,255,255,.08)`，无模糊（patch-109） |
| 追问 / 建议按钮 | `.openui-follow-up-item`, `.colleague-chat-suggestions__item` | `rgba(24,29,37,.36)`，悬停 `.50`，无模糊（patch-109） |
| 代码块 / 工具结果 | `.cr-code-like-box`, `.cr-tool-exp__content`, `.cb-markdown code block` | 跟随 `--wb-bg-card` = `rgba(24,29,37,.62)`，无模糊 |
| 发送等待队列 | `.cb-message-queue`（`--cb-bg-secondary`） | `rgba(24,29,37,.62)`，无模糊（theme-vars.js） |
| 输入框容器 | `.cr-input-container`（`--cr-bg-elevated`） | `rgba(24,29,37,.62)`，无模糊（theme-vars.js） |
| 骨架屏 / 回退 | `--wb-palette-gray-3` | `rgba(24,29,37,.45)` |
| 产物文件卡 | `.artifact-slot-panel__card`（`--wb-bg-hover-light`） | `rgba(24,29,37,.62)`，无模糊（patch-114） |
| 会话悬停卡 | `.task-hover-card` in `.wb-tooltip__content` | 外层 tooltip `rgba(20,24,31,.86)` + 14px 模糊，内层透明，避免叠暗（patch-114） |
| 语音提示卡 | `.mic-permission-hint`（`--wb-voice-input-card-bg`） | `rgba(20,24,31,.86)` + 14px 模糊（patch-114） |

### 2.5 面板自身

WorkDaddy 注入面板（`.wbs-panel`）使用独立设计令牌 `--wbx-surface` / `--wbx-text` / `--wd-line` 等，不参与客户端主题变量替换；面板预览区与背景滤镜由 `07c-appearance.js` 统一控制，映射为：

| 滑块 | 主蒙版 | 毛玻璃 |
|---|---:|---:|
| 0% | 0% | 0px |
| 25% | 15% | 3px |
| 50% | 30% | 6px |
| 100% | 60% | 12px |

## 3. 性能与动效模式

| 模式 | 弹窗模糊 | 内容卡片模糊 | 备注 |
|---|---|---|---|
| 默认（`off`） | `blur(14px)` | 无 | 静态壁纸预模糊并缓存，弹窗为短时浮层 |
| 流畅（`lite`） | 无 | 无 | patch-110 / patch-113 双重关闭 |
| 极速（`turbo`） | 无 | 无 | 同上 |

- 视频壁纸滚动时暂停、停滚 220ms 后按可见性恢复。
- 隐藏面板 / 切页 / 窗口隐藏时释放视频预览与 Blob URL。

## 4. 落地位置

| 文件 | 作用 |
|---|---|
| `scripts/builtin/nebula/theme.json` | 内置星云主题基础色板（弹窗、卡片、遮罩、工具提示等令牌） |
| `scripts/daemon.js` | `BUILTIN_THEMES.nebula` 与 `getTheme()` 动态覆盖（兼容旧安装主题文件） |
| `scripts/theme-vars.js` | 官方 `--cb-*` / `--cr-*` / `--wb-*` 变量别名层，统一 30+ 表面令牌 |
| `scripts/theme-patches.js` | `patch-109` 内容卡片、`patch-110` 动效模式、`patch-111` 移动端弹层、`patch-112` 消息中心、`patch-113` 弹窗统一玻璃参数、`patch-114` 悬停/产物/语音卡 |

## 5. 后续定制主题建议

1. **色板收口**：把 `--wd-glass-*` 提升为可配置的主题 JSON 字段（surface / panel / card / line / blur），而不是散落在补丁里。
2. **文字对比度校验**：以 `.82–.90` alpha 为基线，在亮色壁纸上逐项检查 `--wb-color-text-primary / secondary / tertiary` 的对比度。
3. **亮色主题对称设计**：当前仅星云深色完成走查；护眼绿等浅色主题需要独立一套玻璃参数。
4. **组件基线页**：为表格、追问、输入框、头像菜单、消息中心、模态框建立固定预览页，后续改主题时直接对照截图。
5. **模糊预算**：保留「静态缓存 + 弹窗短时模糊」策略，新增组件默认不启用实时模糊。
