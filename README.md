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

面板效果（真实构建产物 + 脱敏示例数据，非实拍）：支持快捷面板与完整管理两种形态，宽高自适应，独立明暗主题。

**快捷面板**（窄侧栏图标导航，紧凑账号卡片）：

![快捷面板](docs/images/panel-quick.png)

**完整管理**（左侧分类导航）：

| 账号页 | 会话页 |
|---|---|
| ![账号页](docs/images/panel-accounts.png) | ![会话页](docs/images/panel-sessions.png) |

**记忆页**（浅色 / 深色并排）：事实、原话、实体与整理按会话范围组织。

![记忆页（浅色 / 深色）](docs/images/panel-memory.png)

WorkBuddy 桌面客户端在本地保存登录信息，同一台电脑同时只登录一个账号。本项目通过 CDP 连接正在运行的 WorkBuddy（Electron）实例：

- 监听登录/认证网络事件与页面加载事件，把登录信息按 `account.uid` 备份到稳定目录；
- 提供本地面板，一键切换登录账号；
- 在新账号下按空间/会话维度同步会话与产物，并按需回切；
- 在同一通道上叠加主题、用量统计、自动化等增强能力。

全程不改动 WorkBuddy 的安装文件，卸载本工具不影响客户端本身。

**运行环境**：Windows 10 及以上（x64）、macOS（Intel）、Linux（x64，Debian / Ubuntu）。

**前置条件**：本机需已安装 **WorkBuddy** 桌面客户端。本工具是它的增强插件，**不含 WorkBuddy 本体**。

**延伸阅读**：[更新日志](CHANGELOG.md)（逐版本改动）· [文档索引](docs/README.md)（跨版本长期文档）· [已办 / 待办总清单](docs/DONE-TODO.md)。

---

## 功能特性

安装后面板以「快捷面板 + 完整管理」两种形态组织功能，左侧为分类导航（账号 / 积分分析 / 会话 / 自动化 / 资源与工具 / 主题 / 电脑 / 关于），支持独立明暗主题与跟随客户端，窄面板下自动重排。

| 页面 | 主要能力 |
|---|---|
| **账号** | 账号列表与一键切换、当前身份核实、积分概览、今日签到与会话活跃统计、切换策略 |
| **积分分析** | 用量看板与成本归因：账号 × 模型 × 日期筛选、会话成本卡、上下文占用与缓存命中率 |
| **会话** | 按空间分组浏览、搜索筛选、单个/批量迁移与删除、自动复制规则与进度、云端残留清理 |
| **自动化** | 任务管理、定时发送、内置的「限流自动切号续跑」与「连续登录补活跃」 |
| **空间** | 只读占用扫描：按账号/空间统计磁盘占用与文件数，硬链接去重、可中断、可排序 |
| **模型** | 模型列表、备份与切换、第三方配置导入与连通测试 |
| **增强** | 界面与交互增强项、快捷短语、免打扰规则、更新策略 |
| **记忆** | 会话范围隔离的事实 / 原话 / 时间线 / 搜索、实体索引、重复事实整理与历史回滚、索引管理；自动索引、带入、提炼、整理、临时清理均为独立开关 |
| **主题** | 主题与壁纸切换、面板明暗与动效、界面文案与配色增强 |
| **电脑** | 本机运行状态、防休眠策略、日志查看与维护操作 |
| **关于** | 本工具当前版本信息、检查更新 |

---

## 与上游的差异

本分支独立维护，当前发布版本 **2.0.5**。主要做了五类工作：

- **账号与会话**：多账号一键切换、切号前自动同步会话与产物、限流自动切号续跑、闲置自动切回主账号、云端残留清理、单向级联删除。
- **用量与成本**：统一用量看板（账号 × 模型 × 日期三维筛选）、单会话成本卡、token 速度读数、模型效率面板，口径以官方账单为权威源。
- **界面与体验**：快捷面板 + 完整管理、十个主页面与记忆页统一设计系统、主题与壁纸接管、面板独立明暗主题、md 快速查看器、消息导航 Markdown 详情浮层、中文思考开关、窄面板响应式布局与语义化按钮层级。弹窗、提示、空状态与加载态共用统一规范。
- **记忆系统**：按会话隔离的原文与事实索引、真实原话溯源、实体索引、重复整理与回滚、临时文件清理。记忆为独立可剥离扩展，开关逐项独立，默认不自动处理真实对话。
- **工程与发行**：反代网关（OpenAI 兼容 API）、Linux / macOS / Windows 三平台支持、GitHub Actions 三平台四 profile 构建、全量回归接入 CI、测试路径可移植化。

逐版本的完整改动（含每条的落地提交）见 [`CHANGELOG.md`](CHANGELOG.md)；跨版本的已办 / 待办总清单见 [`docs/DONE-TODO.md`](docs/DONE-TODO.md)。

---

## 安装

### Windows

1. 打开本仓库的 [Releases](../../releases) 页面，下载与你的客户端匹配的最新安装包：
   - `WorkDaddy-Setup-<版本>.exe` —— 对应 **WorkBuddy**（`workbuddy-cn`）
   - `WorkDaddy-AI-Setup-<版本>.exe` —— 对应 **WorkBuddy AI**（`workbuddy-ai`）
   - `WorkDaddy-Code-CN-Setup-<版本>.exe` —— 对应 **WorkBuddy Code CN**（`codebuddy-cn`，兼容旧名 CodeBuddy CN）
   - `WorkDaddy-Code-Setup-<版本>.exe` —— 对应 **WorkBuddy Code**（`codebuddy-intl`，兼容旧名 CodeBuddy）
   - 同名 `Portable.zip` 为免安装便携版
2. 直接双击安装（**无需管理员权限**，也**不要**选「以管理员身份运行」）
3. 安装程序会自动识别本机的 WorkBuddy / WorkBuddy Code 客户端；如未识别到，手动选择对应 exe
4. 装完双击桌面快捷方式即可

安装位置默认为 `%LOCALAPPDATA%\Programs\WorkBuddy 助手`。

### macOS

从 [Releases](../../releases) 下载对应 DMG，双击挂载后把 `WorkDaddy.app` 拖进「应用程序」。首次双击时启动器会拉起守护进程，并以调试模式重启客户端以注入面板；右下角的悬浮球即为面板入口。

| DMG | 对应客户端 |
|---|---|
| `WorkDaddy-<版本>.dmg` | WorkBuddy（`workbuddy-cn`） |
| `WorkDaddy-AI-<版本>.dmg` | WorkBuddy AI（`workbuddy-ai`） |
| `WorkDaddy-Code-CN-<版本>.dmg` | WorkBuddy Code CN（`codebuddy-cn`） |
| `WorkDaddy-Code-<版本>.dmg` | WorkBuddy Code（`codebuddy-intl`） |

> macOS 用的是「启动器 + 内置脚本」的自包含壳（见 `scripts/assets/macos-shell/`），无需另装 Node。启动器会从 PATH 与常见位置探测，并**优先选择内置 SQLite + FTS5 可用的 Node 版本**——否则「记忆」页会因缺少 SQLite 而静默降级不可用。如果悬浮球不出现，看 `~/Library/Application Support/WorkDaddy/launcher.log` 里 `manual inject result` 一行；记忆库状态可在守护进程日志中查 `[ck-memory] mounted ... sqlite=true database=readable`。

### Linux

从 [Releases](../../releases) 下载 amd64 `.deb` 并安装：

| DEB | 对应客户端 |
|---|---|
| `WorkDaddy_<版本>_amd64.deb` | WorkBuddy（`workbuddy-cn`） |
| `WorkDaddy-AI_<版本>_amd64.deb` | WorkBuddy AI（`workbuddy-ai`） |
| `WorkDaddy-Code-CN_<版本>_amd64.deb` | WorkBuddy Code CN（`codebuddy-cn`） |
| `WorkDaddy-Code_<版本>_amd64.deb` | WorkBuddy Code（`codebuddy-intl`） |

```bash
sudo dpkg -i WorkDaddy_<版本>_amd64.deb
```

.deb 自带 Linux Node 运行时与桌面入口，无需另装 Node；安装后按需执行 `scripts/install-linux.sh`（注册守护进程与桌面菜单）、`scripts/systemd-install-linux.sh`（可选 systemd 用户服务）或 `scripts/uninstall-linux.sh`（卸载，默认保留备份）。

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
| `WBSWITCH_AUTH_FILE` | 登录信息文件路径（默认读取客户端当前认证位置，如 `~/.workbuddy/auth`；旧 `auth/workbuddy-desktop.info` 仍可识别） |
| `WBSWITCH_DATA_DIR` | 备份数据目录（默认 `%APPDATA%\WorkDaddy`） |
| `WBSWITCH_PORT` | 本地面板端口（显式指定时固定；未指定时从 47832 起尝试） |
| `WBSWITCH_CDP_PORT` | WorkDaddy 与本机桌面客户端通信的调试端口，不是 Chrome 浏览器端口。WorkBuddy 国内版新配置首选 `9333`，自动候选不含 `9222`，其他版本保留各自的默认端口。旧 `cdp-port.json` 中的 `9222` 缓存不再自动复用。如旧 `workbuddy-target.json`、启动参数或环境变量仍指定 `9222`，请将其改为 `9333` 并重新启动客户端与 WorkDaddy。 |
| `WBSWITCH_WORKBUDDY_BIN` | VPC / 便携版目标程序路径 |
| `WBSWITCH_UPDATE_REPO` | 自动更新所指向的仓库（默认 `LAXlerbo/WorkDaddy`） |
| `WBSWITCH_UPSTREAM_REPO` | 上游仓库标识（默认 `babygoton/WorkDaddy`） |

本地 HTTP API 需要携带当前 profile 的令牌（落盘于数据目录的 `.api-token`），健康检查可用 `GET /api/status` 读取版本与 CDP 连接状态。

---

## 构建

### GitHub Actions（推荐）

推一个 `v*` 标签，或在 Actions 页面手动触发 `Build & Verify Windows Setup` / `Build macOS DMG` / `Build Linux DEB`（可留空版本号，自动从 `scripts/daemon.js` 的 `DAEMON_VERSION` 读取）。三条流水线共用四 profile 矩阵：`workbuddy-cn`、`workbuddy-ai`、`codebuddy-cn`、`codebuddy-intl`。

```
Go 1.27 编译 Windows 原生启动器
   ↓
scripts/build-win-zip.sh        打暂存包（含 Node 运行时、内置壁纸）
   ↓
Inno Setup 6.7.1                生成 4 个 Setup.exe + 4 个 Portable.zip
   ↓
scripts/verify-win.cmd          自检（关键文件 / JS 语法 / PS1 语法）
   ↓
发布到 GitHub Release
```

构建前会强制校验两件事：受跟踪的 `.cmd` 文件必须是纯 CRLF；`scripts/builtin/` 下的内置资产（`nebula/theme.json` 与 `wallpapers/`）必须存在。Release 正文会带上安装包的 SHA-256，作为客户端校验兜底。

产物同时作为 Actions artifact 保留。

macOS 侧 `Build macOS DMG` 会先用 `scripts/prepare-mac-shell.sh` 从版本化壳骨架重建 `WorkDaddy.app`，再打 4 个 DMG；Linux 侧 `Build Linux DEB` 由 `scripts/build-linux-deb.sh` 打 4 个 amd64 `.deb`。产物挂到 Release（仅 `v*` 标签）或保留为 artifact。打包前校验白名单闭包、更新器配置与全量回归，DMG 生成后用 `hdiutil verify` 验完整性。

### 本地构建

- Windows：需要 **Go 1.27**、**Inno Setup 6.7.1** 与 Node.js 运行时，依次执行 `scripts/build-win-zip.sh` 与 `scripts/build-win-installer.ps1`（`-Profile` 传四个 profile id 之一）。
- macOS：`bash scripts/build-mac-dmg.sh`（不带 `WORKDADDY_BUILD_PROFILE` 时循环打四个 profile）。
- Linux：`bash scripts/build-linux-deb.sh`（自带 Linux Node 与 `ws` 依赖，macOS 上也可交叉打包 amd64 deb）。

---

## 目录说明

| 路径 | 说明 |
|---|---|
| `scripts/daemon.js` | 后台守护进程：本地 HTTP API、账号切换、会话复制、自动更新、定时任务调度 |
| `panel-src/js/`、`panel-src/ui/` | 面板前端源码：按文件名排序拼接，`tools/build-panel.js` 生成 `scripts/inject.js` |
| `panel-src/memory/` | 记忆扩展源码：状态 / 操作 / 视图 / 结果 / 整理 / 生命周期六模块 + 独立样式，生成 `scripts/ck-memory-ui.js` |
| `scripts/inject.js`、`scripts/ck-memory-ui.js` | **生成物**，由 `node tools/build-panel.js` 产出，请勿直接手改 |
| `tools/build-panel.js` | 面板与记忆扩展的统一构建器，`--check` 校验源码与产物一致 |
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
| `scripts/ck-memory.js` | 记忆后台：原文/事实 FTS5 索引、实体、整理回滚、自动注入与配置 API |
| `scripts/mac-node-runtime.sh` | macOS 运行时选择器：探测支持 SQLite/FTS5 的 Node，供启动器 / 安装 / 打包共用 |
| `scripts/windows-native/` | Windows 原生启动器（Go 源码） |
| `tools/updater-guard.js` | 更新器护栏自检（可独立运行） |
| `.github/workflows/` | GitHub Actions 构建流程 |
| `vendor/wb2api-go/` | 反代网关（Go）自维护源码；`build.sh` 一键出包，详见其 `README-WORKDADDY.md` |
| `docs/` | 跨版本长期文档：`DONE-TODO.md`（已办 / 待办总清单）、`gateway-audit-2026-10.md`（反代取证报告） |
| `CHANGELOG.md` | 逐版本改动记录：按新增功能 / 缺陷修复 / 优化调整 / 工程与文档 / 判定不做分类，每条标注落地提交，便于追溯 |

记忆数据独立存放于数据目录下的 `ck-memory/`（`config.json` 与 `ck.db`），与账号备份分离；可按开关逐项关闭自动处理。

---

## 贡献

本仓库是**个人维护分支**，改动围绕维护者自己的使用场景展开，未承诺响应外部 Issue / Pull Request。若你想改进原项目，请前往上游仓库 [babygoton/WorkDaddy](https://github.com/babygoton/WorkDaddy)。

---

## 许可

**GNU Affero General Public License v3.0 or later** —— 见 [LICENSE](LICENSE)。

本分支的修改同样以 AGPL-3.0-or-later 授权。若你分发本软件（含通过网络提供服务），须一并提供完整源代码并保留原作者的版权声明。
