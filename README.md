# WorkBuddy 助手

WorkBuddy 桌面端的**多账号 · 会话同步 · 主题增强**工具集。基于 Chrome DevTools Protocol (CDP) 注入，**零侵入、不修改官方安装包**。

> **本项目是 [babygoton/WorkDaddy](https://github.com/babygoton/WorkDaddy) 的个人维护分支。**
> 原项目作者：babygoton 与 WorkDaddy Contributors。原始代码以 **AGPL-3.0-or-later** 授权（见 [`LICENSE`](LICENSE)）。
> 本分支在原版基础上修复了若干缺陷并追加了部分功能，仅供维护者个人在自有设备上使用。

---

## 目录

- [项目简介](#项目简介)
- [功能特性](#功能特性)
- [与上游的差异](#与上游的差异)
- [安装](#安装)
- [使用方法](#使用方法)
- [配置说明](#配置说明)
- [构建](#构建)
- [目录说明](#目录说明)
- [贡献](#贡献)
- [许可](#许可)

---

## 项目简介

面板实拍（账号页，个人信息已脱敏）— 9 个标签分两行、宽高自适应、右下角锚定：

![面板截图](docs/images/panel-accounts.jpg)

WorkBuddy 桌面客户端在本地保存登录信息，同一台电脑同时只登录一个账号。本项目通过 CDP 连接正在运行的 WorkBuddy（Electron）实例：

- 监听登录/认证网络事件与页面加载事件，把登录信息按 `account.uid` 备份到稳定目录；
- 提供本地面板，一键切换登录账号；
- 在新账号下按空间/会话维度同步会话与产物，并按需回切；
- 在同一通道上叠加主题、用量统计、自动化等增强能力。

全程不改动 WorkBuddy 的安装文件，卸载本工具不影响客户端本身。

**运行环境**：Windows 10 及以上（x64）、macOS。

**前置条件**：本机需已安装 **WorkBuddy** 桌面客户端。本工具是它的增强插件，**不含 WorkBuddy 本体**。

**延伸阅读**：[更新日志](CHANGELOG.md)（逐版本改动）· [文档索引](docs/README.md)（跨版本长期文档）· [已办 / 待办总清单](docs/DONE-TODO.md)。

---

## 功能特性

安装后面板以多个标签页组织功能：

| 标签页 | 主要能力 |
|---|---|
| **账号** | 账号列表与一键切换、当前账号高亮、切换后自动同步会话、闲置超时自动切回主账号、登录方式说明与优缺点悬停提示 |
| **主题** | 主题与壁纸切换、登录/弹窗等界面文案与配色增强 |
| **会话** | 会话按空间分组浏览、搜索与筛选、单个/批量迁移与删除、会话自动复制规则、复制进度条、云端残留清理 |
| **空间** | 只读的空间占用扫描：按账号/按空间统计磁盘占用与文件数，硬链接去重、可中断、支持点列头排序 |
| **模型** | 模型列表、备份与切换 |
| **增强** | 附加的界面与交互增强项 |
| **自动化** | 自动化任务管理，含**定时发送**（到点自动向指定账号/对话发送预置命令）与内置的「限流自动切号续跑」 |
| **电脑** | 本机进程与运行状态、日志查看、重启等维护操作 |
| **关于** | 本工具与 WorkBuddy 的版本信息、检查更新 |

---

## 与上游的差异

本分支基于上游 **WorkDaddy 1.2.20** 持续维护，当前发布版本 **1.11.1**。在保留上游全部能力的基础上，主要做了四类工作：

- **账号与会话**：多账号一键切换、切号前自动同步会话与产物、限流自动切号续跑、闲置自动切回主账号、云端残留清理、单向级联删除。
- **用量与成本**：统一用量看板（账号 × 模型 × 日期三维筛选）、单会话成本卡、token 速度读数、模型效率面板，口径以官方账单为权威源。
- **界面与体验**：面板标签化、主题与壁纸接管、md 快速查看器、消息导航 Markdown 详情浮层、中文思考开关、面板响应式布局与按钮层级统一。
- **工程与发行**：反代网关（OpenAI 兼容 API）、Linux / macOS 支持、GitHub Actions 双平台构建、全量回归接入 CI、测试路径可移植化。

> ⚠️ 两处「基线」不是一回事，别混：
> - **面板显示的「上游基线」= 1.2.20**（`daemon.js` 的 `UPSTREAM_VERSION`）—— 指**已吸纳到的上游发布版本**。
> - **`scripts/session-sync.js` 的 fixture 基线仍标 1.2.8** —— 那是**产物溯源**用的真实原文（逐字节可与上游 diff），已通过 delta 表（`delta-5a..5l`）记录 1.2.9 / 1.2.10 / 1.2.11 的吸纳条目。
>
> ⚠️ **维护提醒**：每次吸纳上游新版，**必须同时更新 `daemon.js` 的 `UPSTREAM_VERSION`** —— 漏更会导致「检查更新」永远误报「上游有新版」。

逐版本的完整改动（含每条的落地提交）见 [`CHANGELOG.md`](CHANGELOG.md)；跨版本的已办 / 待办总清单见 [`docs/DONE-TODO.md`](docs/DONE-TODO.md)。

---

## 安装

### Windows

1. 打开本仓库的 [Releases](../../releases) 页面，下载与你的客户端匹配的最新安装包：
   - `WorkDaddy-Setup-<版本>.exe` —— 对应 **WorkBuddy**（`workbuddy-cn`）
   - `WorkDaddy-AI-Setup-<版本>.exe` —— 对应 **WorkBuddy AI**（`workbuddy-ai`）
2. 直接双击安装（**无需管理员权限**，也**不要**选「以管理员身份运行」）
3. 安装程序会自动识别本机的 WorkBuddy 客户端；如未识别到，手动选择 `WorkBuddy.exe`
4. 装完双击桌面快捷方式即可

安装位置默认为 `%LOCALAPPDATA%\Programs\WorkBuddy 助手`。

### macOS

从 [Releases](../../releases) 下载 `WorkDaddy-<版本>.dmg`（workbuddy-cn）或 `WorkDaddy-AI-<版本>.dmg`（workbuddy-ai），双击挂载后把 `WorkDaddy.app` 拖进「应用程序」。首次双击时启动器会拉起守护进程，并以调试模式重启 WorkBuddy 以注入面板；右下角的悬浮球即为面板入口。

> macOS 用的是「启动器 + 内置脚本」的自包含壳（见 `scripts/assets/macos-shell/`），无需另装 Node（会从 PATH 与常见位置探测）。如果悬浮球不出现，看 `~/Library/Application Support/WorkDaddy/launcher.log` 里 `manual inject result` 一行。

### 更新

打开面板 → **关于** → 点「立即更新」。程序会自动下载新版本并安装。

> ⚠️ 更新过程会**先关闭 WorkBuddy**（安装器要求客户端完全退出），装完后自动重新拉起。请先保存好正在进行的工作。

---

## 使用方法

1. 本工具安装后以**独立进程**运行，通过 CDP 连接已启动的 WorkBuddy 窗口；若客户端未以调试端口启动，守护进程会自动降级为文件监听模式，基础的备份 / 切换功能不受影响。
2. 点击桌面快捷方式打开面板（WorkBuddy 窗口右下角也有常驻入口），在「账号」页管理账号：登录过的账号会自动备份，此后可一键切换。
3. 在「会话」页按空间浏览会话，配置「随空间自动复制」或「切换账号时自动复制」，设好后切号即自动搬运会话与产物。
4. 在「自动化」页管理定时任务；限流自动切号续跑已作为内置任务随包分发，可在该页查看与启停。
5. 每次定时任务的执行结果、切号记录都会写进**桌面上的大白话日志**，便于事后核对到底发出去没有。

日志与数据目录见下一节。

---

## 配置说明

### 数据目录

- Windows：`%APPDATA%\WorkDaddy`
- macOS：`~/Library/Application Support/WorkDaddy`

存放账号备份（`accounts/`）、运行日志（`daemon.log`）、自动复制规则、自动化任务与调度台账等。

### 环境变量

| 变量 | 说明 |
|---|---|
| `WBSWITCH_AUTH_FILE` | 登录信息文件路径（默认 CodeBuddyExtension 下 `auth/workbuddy-desktop.info`） |
| `WBSWITCH_DATA_DIR` | 备份数据目录（默认 `%APPDATA%\WorkDaddy`） |
| `WBSWITCH_PORT` | 本地面板端口（显式指定时固定；未指定时从 47832 起尝试） |
| `WBSWITCH_CDP_PORT` | WorkBuddy CDP 首选端口（被占用时自动切换到 9222-9232 / 9333） |
| `WBSWITCH_WORKBUDDY_BIN` | VPC / 便携版目标程序路径 |
| `WBSWITCH_UPDATE_REPO` | 自动更新所指向的仓库（默认 `LAXlerbo/WorkDaddy`） |
| `WBSWITCH_UPSTREAM_REPO` | 上游仓库标识（默认 `babygoton/WorkDaddy`） |

本地 HTTP API 需要携带当前 profile 的令牌（落盘于数据目录的 `.api-token`），健康检查可用 `GET /api/status` 读取版本与 CDP 连接状态。

---

## 构建

### GitHub Actions（推荐）

推一个 `v*` 标签，或在 Actions 页面手动触发 `Build & Verify Windows Setup` / `Build macOS DMG`（可留空版本号，自动从 `scripts/daemon.js` 的 `DAEMON_VERSION` 读取）：

```
Go 1.27 编译 Windows 原生启动器
   ↓
scripts/build-win-zip.sh        打暂存包（含 Node 运行时、内置壁纸）
   ↓
Inno Setup 6.7.1                生成 WorkDaddy-Setup-<版本>.exe
                                与 WorkDaddy-AI-Setup-<版本>.exe
   ↓
scripts/verify-win.cmd          自检（关键文件 / JS 语法 / PS1 语法）
   ↓
发布到 GitHub Release
```

构建前会强制校验两件事：受跟踪的 `.cmd` 文件必须是纯 CRLF；`scripts/builtin/` 下的内置资产（`nebula/theme.json` 与 `wallpapers/`）必须存在。Release 正文会带上两个安装包的 SHA-256，作为客户端校验兜底。

产物同时作为 Actions artifact 保留。

macOS 侧 `Build macOS DMG` 会先用 `scripts/prepare-mac-shell.sh` 从版本化壳骨架重建 `WorkDaddy.app`，再打 CN / AI 两个 DMG；产物挂到 Release（仅 `v*` 标签）或保留为 artifact。打包前校验白名单闭包、更新器配置与全量回归，DMG 生成后用 `hdiutil verify` 验完整性。

### 本地构建

需要本机具备 **Go 1.27**、**Inno Setup 6.7.1** 与 Node.js 运行时，然后依次执行 `scripts/build-win-zip.sh` 与 `scripts/build-win-installer.ps1`（按 profile 传 `-Profile workbuddy-cn` / `workbuddy-ai`）。

---

## 目录说明

| 路径 | 说明 |
|---|---|
| `scripts/daemon.js` | 后台守护进程：本地 HTTP API、账号切换、会话复制、自动更新、定时任务调度 |
| `scripts/inject.js` | 注入 WorkBuddy 页面的前端组件（面板、进度条、主题） |
| `scripts/lib.js` | 共享库：账号元数据、自动复制规则、会话索引 |
| `scripts/win-launcher.js` | Windows 启动器逻辑（进程检测、权限边界、daemon 生命周期） |
| `scripts/watchdog.js` | 守护进程看门狗：daemon 退出后自动用磁盘上的新代码重启 |
| `scripts/space-scan.js` | 空间占用扫描（只读、可中断、硬链接去重） |
| `scripts/session-transfer.js` / `scripts/sync.js` | 会话迁移与「立即同步」实现 |
| `scripts/limit-failover.js` / `scripts/idle-switchback.js` | 限流自动切号续跑、闲置自动切回主账号 |
| `scripts/scheduled-send.js` / `scripts/schedule-ledger.js` | 定时发送与执行核验台账 |
| `scripts/token-stats.js` / `scripts/credit-*.js` | 账号用量归属与额度统计 |
| `scripts/win/workdaddy.iss` | Inno Setup 安装器定义 |
| `scripts/workbuddy-launch-env.js` | 客户端启动环境隔离：把 `TEMP`/`TMP` 指到 `<dataDir>/client-tmp/<profileId>` 并钉住更新地址 —— **这是「一重启就静默升级」的根治手段** |
| `scripts/client-tmp-cleanup.js` | 上者的配套回收：启动跑一次 + 每 24h 一次，只删超过 7 天的条目 |
| `scripts/windows-native/` | Windows 原生启动器（Go 源码） |
| `tools/updater-guard.js` | 更新器护栏自检（可独立运行） |
| `.github/workflows/` | GitHub Actions 构建流程 |
| `vendor/wb2api-go/` | 反代网关（Go）自维护源码；`build.sh` 一键出包，详见其 `README-WORKDADDY.md` |
| `docs/` | 跨版本长期文档：`DONE-TODO.md`（已办 / 待办总清单）、`gateway-audit-2026-10.md`（反代取证报告） |
| `CHANGELOG.md` | 逐版本改动记录：按新增功能 / 缺陷修复 / 优化调整 / 工程与文档 / 判定不做分类，每条标注落地提交，便于追溯 |

数据目录：`%APPDATA%\WorkDaddy`（账号备份、日志、自动复制规则、自动化任务）。

---

## 贡献

本仓库是**个人维护分支**，改动围绕维护者自己的使用场景展开，未承诺响应外部 Issue / Pull Request。若你想改进原项目，请前往上游仓库 [babygoton/WorkDaddy](https://github.com/babygoton/WorkDaddy)。

---

## 许可

**GNU Affero General Public License v3.0 or later** —— 见 [LICENSE](LICENSE)。

本分支的修改同样以 AGPL-3.0-or-later 授权。若你分发本软件（含通过网络提供服务），须一并提供完整源代码并保留原作者的版权声明。
