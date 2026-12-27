# WorkDaddy

[English](README.en.md)

WorkBuddy 桌面端的**多账号 · 会话同步 · 主题增强**工具集，基于 Chrome DevTools Protocol (CDP) 注入，**零侵入、不修改官方安装包**。

> **项目来源**：本项目基于 [babygoton/WorkDaddy](https://github.com/babygoton/WorkDaddy) 发展而来，由社区持续维护与发布，承接后续 WorkDaddy 社区版的功能演进与兼容性修复。
> 原项目作者：babygoton 与 WorkDaddy Contributors。

![version](https://img.shields.io/github/v/release/LAXlerbo/WorkDaddy?label=version)
![license](https://img.shields.io/badge/license-AGPL--3.0-9b59b6)
![platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-555555)
![node](https://img.shields.io/badge/node-%E2%89%A522-brightgreen)

## 目录

- [项目简介](#项目简介)
- [功能特性](#功能特性)
- [安装](#安装)
- [使用方法](#使用方法)
- [配置说明](#配置说明)
- [故障排查](#故障排查)
- [构建](#构建)
- [目录说明](#目录说明)
- [社区与贡献](#社区与贡献)
- [许可与致谢](#许可与致谢)

---

## 项目简介

WorkBuddy 桌面客户端在本地保存登录信息，同一台电脑同时只登录一个账号。WorkDaddy 通过 CDP 连接正在运行的 WorkBuddy（Electron）实例：

- 监听登录 / 认证网络事件与页面加载事件，把登录信息按 `account.uid` 备份到稳定目录；
- 提供本地面板，一键切换登录账号；
- 在新账号下按空间 / 会话维度同步会话与产物，并按需回切；
- 在同一通道上叠加主题、用量统计、自动化等增强能力。

全程不改动 WorkBuddy 的安装文件，卸载本工具不影响客户端本身。

### 面板预览

面板效果为真实构建产物 + 脱敏示例数据（非实拍），支持快捷面板与完整管理两种形态，宽高自适应，独立明暗主题。

**快捷面板**（窄侧栏图标导航，紧凑账号卡片）：

![快捷面板](docs/images/panel-quick.png)

**完整管理**（左侧分类导航）：

| 账号页 | 会话页 |
|---|---|
| ![账号页](docs/images/panel-accounts.png) | ![会话页](docs/images/panel-sessions.png) |

**记忆页**（浅色 / 深色并排）：事实、原话、实体与整理按会话范围组织。

![记忆页（浅色 / 深色）](docs/images/panel-memory.png)

**前置条件**：本机需已安装 **WorkBuddy** 桌面客户端。本工具是它的增强插件，**不含 WorkBuddy 本体**。

**延伸阅读**：[更新日志](CHANGELOG.md)（逐版本改动与历史决策）。

## 功能特性

在 [babygoton/WorkDaddy](https://github.com/babygoton/WorkDaddy) 基础上，社区版重点扩展了多账号切换与会话同步、用量与成本分析、会话记忆系统，以及三平台四 profile 的发行支持。

安装后面板以「快捷面板 + 完整管理」两种形态组织功能，左侧为分类导航（账号 / 积分分析 / 会话 / 自动化 / 资源与工具 / 主题 / 电脑 / 关于），支持独立明暗主题与跟随客户端，窄面板下自动重排。

| 页面 | 主要能力 |
|---|---|
| **账号** | 账号列表与一键切换、当前身份核实、积分概览、今日签到与会话活跃统计、切换策略 |
| **积分分析** | 用量看板与成本归因：账号 × 模型 × 日期筛选、会话成本卡、上下文占用与缓存命中率 |
| **会话** | 按空间分组浏览、搜索筛选、单个 / 批量迁移与删除、自动复制规则与进度、云端残留清理 |
| **自动化** | 任务管理、定时发送、内置的「限流自动切号续跑」与「连续登录补活跃」 |
| **空间** | 只读占用扫描：按账号 / 空间统计磁盘占用与文件数，硬链接去重、可中断、可排序 |
| **模型** | 模型列表、备份与切换、第三方配置导入与连通测试 |
| **增强** | 界面与交互增强项、快捷短语、免打扰规则、更新策略 |
| **记忆** | 会话范围隔离的事实 / 原话 / 时间线 / 搜索、实体索引、重复事实整理与历史回滚、索引管理；自动索引、带入、提炼、整理、临时清理均为独立开关 |
| **主题** | 主题与壁纸切换、面板明暗与动效、界面文案与配色增强 |
| **电脑** | 本机运行状态、防休眠策略、日志查看与维护操作 |
| **关于** | 本工具当前版本信息、检查更新 |

## 安装

从 [Releases](https://github.com/LAXlerbo/WorkDaddy/releases) 下载与客户端匹配的最新安装包。四个 profile 分别对应：

- `workbuddy-cn` → **WorkBuddy**
- `workbuddy-ai` → **WorkBuddy AI**
- `codebuddy-cn` → **WorkBuddy Code CN**（兼容旧名 CodeBuddy CN）
- `codebuddy-intl` → **WorkBuddy Code**（兼容旧名 CodeBuddy）

### Windows

| Profile | 安装包 |
|---|---|
| `workbuddy-cn` | `WorkDaddy-Setup-<版本>.exe` |
| `workbuddy-ai` | `WorkDaddy-AI-Setup-<版本>.exe` |
| `codebuddy-cn` | `WorkDaddy-Code-CN-Setup-<版本>.exe` |
| `codebuddy-intl` | `WorkDaddy-Code-Setup-<版本>.exe` |

1. 下载对应的 `*-Setup-<版本>.exe`（同名 `Portable.zip` 为免安装便携版）。
2. 直接双击安装（**无需管理员权限**，也**不要**选择「以管理员身份运行」）。
3. 安装程序会自动识别本机的 WorkBuddy / WorkBuddy Code 客户端；如未识别到，手动选择对应的 `.exe`。
4. 安装完成后双击桌面快捷方式即可。

默认安装位置为 `%LOCALAPPDATA%\Programs\WorkBuddy 助手`。

### macOS

| Profile | 安装包 |
|---|---|
| `workbuddy-cn` | `WorkDaddy-<版本>.dmg` |
| `workbuddy-ai` | `WorkDaddy-AI-<版本>.dmg` |
| `codebuddy-cn` | `WorkDaddy-Code-CN-<版本>.dmg` |
| `codebuddy-intl` | `WorkDaddy-Code-<版本>.dmg` |

下载对应 DMG，双击挂载后把 `WorkDaddy.app` 拖进「应用程序」。首次双击时启动器会拉起守护进程，并以调试模式重启客户端以注入面板；右下角的悬浮球即为面板入口。macOS 使用「启动器 + 内置脚本」的自包含壳（见 `scripts/assets/macos-shell/`），无需另装 Node。异常排查见[故障排查](#故障排查)。

### Linux

| Profile | 安装包 |
|---|---|
| `workbuddy-cn` | `WorkDaddy_<版本>_amd64.deb` |
| `workbuddy-ai` | `WorkDaddy-AI_<版本>_amd64.deb` |
| `codebuddy-cn` | `WorkDaddy-Code-CN_<版本>_amd64.deb` |
| `codebuddy-intl` | `WorkDaddy-Code_<版本>_amd64.deb` |

```bash
sudo dpkg -i WorkDaddy_<版本>_amd64.deb
```

`.deb` 自带 Linux Node 运行时与桌面入口，无需另装 Node。安装后按需执行 `scripts/install-linux.sh`（注册守护进程与桌面菜单）、`scripts/systemd-install-linux.sh`（可选 systemd 用户服务）或 `scripts/uninstall-linux.sh`（卸载，默认保留备份）。

### 更新

打开面板 → **关于** → 点击「立即更新」，程序会自动下载新版本并安装。

> ⚠️ 更新过程会**先关闭 WorkBuddy**（安装器要求客户端完全退出），装完后自动重新拉起。请先保存正在进行的工作。

## 使用方法

1. 本工具安装后以**独立进程**运行，通过 CDP 连接已启动的 WorkBuddy 窗口；若客户端未以调试端口启动，守护进程会自动降级为文件监听模式，基础的备份 / 切换功能不受影响。
2. 点击桌面快捷方式打开面板（WorkBuddy 窗口右下角也有常驻入口），在「账号」页管理账号：登录过的账号会自动备份，此后可一键切换。
3. 在「会话」页按空间浏览会话，配置「随空间自动复制」或「切换账号时自动复制」，设好后切号即自动搬运会话与产物。
4. 在「自动化」页管理定时任务；限流自动切号续跑已作为内置任务随包分发，可在该页查看与启停。
5. 每次定时任务的执行结果、切号记录都会写进**桌面上的大白话日志**，便于事后核对到底发出去没有。

日志与数据目录见[配置说明](#配置说明)，异常排查见[故障排查](#故障排查)。

## 配置说明

### 数据目录

| 平台 | 默认路径 |
|---|---|
| Windows | `%APPDATA%\WorkDaddy` |
| macOS | `~/Library/Application Support/WorkDaddy` |
| Linux | `$XDG_CONFIG_HOME/WorkDaddy`（默认 `~/.config/WorkDaddy`） |

存放账号备份（`accounts/`）、运行日志（`daemon.log`）、自动复制规则、自动化任务与调度台账等。非主 profile 的数据位于 profiles 子目录下（如 `profiles/workbuddy-ai/`）。

### 环境变量

| 变量 | 说明 |
|---|---|
| `WBSWITCH_AUTH_FILE` | 登录信息文件路径（默认读取客户端当前认证位置，如 `~/.workbuddy/auth`；旧 `auth/workbuddy-desktop.info` 仍可识别） |
| `WBSWITCH_DATA_DIR` | 备份数据目录（默认见上表） |
| `WBSWITCH_PORT` | 本地面板端口（显式指定时固定；未指定时从 47832 起尝试） |
| `WBSWITCH_CDP_PORT` | WorkDaddy 与本机桌面客户端通信的调试端口，不是 Chrome 浏览器端口；WorkBuddy 国内版新配置首选 `9333`，自动候选与旧缓存均排除 `9222`，其余版本保留各自默认端口 |
| `WBSWITCH_WORKBUDDY_BIN` | 自定义 / 便携版目标程序路径 |
| `WBSWITCH_UPDATE_REPO` | 自动更新所指向的仓库（默认 `LAXlerbo/WorkDaddy`） |
| `WBSWITCH_UPSTREAM_REPO` | 上游仓库标识（默认 `babygoton/WorkDaddy`） |

本地 HTTP API 需要携带当前 profile 的令牌（落盘于数据目录的 `.api-token`），健康检查可用 `GET /api/status` 读取版本与 CDP 连接状态。

## 故障排查

| 现象 | 排查方向 |
|---|---|
| macOS 悬浮球未出现 | 查看 `~/Library/Application Support/WorkDaddy/launcher.log` 中 `manual inject result` 一行 |
| macOS「记忆」页不可用或降级 | 启动器会从 PATH 与常见位置探测并**优先选择内置 SQLite + FTS5 可用的 Node**；确认守护进程日志存在 `[ck-memory] mounted ... sqlite=true database=readable` |
| CDP 连接失败或端口冲突 | 将 `WBSWITCH_CDP_PORT`、启动参数或 `workbuddy-target.json` 中显式指定的 `9222` 改为 `9333` 并重启客户端与 WorkDaddy；旧 `cdp-port.json` 的 `9222` 缓存会被忽略 |
| 更新中断或未生效 | 保存好客户端中的工作后，重试「关于 → 立即更新」；更新前 WorkBuddy 会被关闭，完成后自动拉起 |

---

## 构建

### GitHub Actions（推荐）

推送 `v*` 标签即触发正式发版，三平台产物都挂到 GitHub Release；在 Actions 页面手动触发三条工作流仅做构建验证并上传 artifact，不发布 Release（版本号留空时自动从 `scripts/daemon.js` 的 `DAEMON_VERSION` 读取）：

| 工作流 | 覆盖 |
|---|---|
| `Build & Verify Windows Setup` | Windows 四 profile Setup.exe + Portable.zip + 网关 zip |
| `Build macOS DMG` | macOS 四 profile DMG |
| `Build Linux DEB` | Linux 四 profile amd64 deb |

三条流水线均覆盖四个 profile：`workbuddy-cn`、`workbuddy-ai`、`codebuddy-cn`、`codebuddy-intl`。

Windows 构建流程：

```text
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

构建前会强制校验两件事：受跟踪的 `.cmd` 文件必须是纯 CRLF；`scripts/builtin/` 下的内置资产（`nebula/theme.json` 与 `wallpapers/`）必须存在。Release 正文会带上安装包的 SHA-256，作为客户端校验兜底；产物同时作为 Actions artifact 保留短期备份。

macOS 侧 `Build macOS DMG` 会先用 `scripts/prepare-mac-shell.sh` 从版本化壳骨架重建 `WorkDaddy.app`，再打 4 个 DMG；Linux 侧 `Build Linux DEB` 由 `scripts/build-linux-deb.sh` 打 4 个 amd64 `.deb`。打包前校验白名单闭包、更新器配置与全量回归，DMG 生成后用 `hdiutil verify` 校验完整性。

### 本地构建

- **Windows**：需要 Go 1.27、Inno Setup 6.7.1 与 Node.js 22+ 运行时，依次执行 `scripts/build-win-zip.sh` 与 `scripts/build-win-installer.ps1`（`-Profile` 传四个 profile id 之一）。
- **macOS**：需要 Node.js 22+，执行 `bash scripts/build-mac-dmg.sh`（不带 `WORKDADDY_BUILD_PROFILE` 时循环打四个 profile）。
- **Linux**：`bash scripts/build-linux-deb.sh`（自带 Linux Node 与 `ws` 依赖，macOS 上也可交叉打包 amd64 deb）。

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
| `scripts/workbuddy-launch-env.js` | 客户端启动环境隔离：把 `TEMP`/`TMP` 指到 `<dataDir>/client-tmp/<profileId>` 并钉住更新地址 —— 这是「一重启就静默升级」的根治手段 |
| `scripts/client-tmp-cleanup.js` | 上者的配套回收：启动跑一次 + 每 24h 一次，只删超过 7 天的条目 |
| `scripts/ck-memory.js` | 记忆后台：原文 / 事实 FTS5 索引、实体、整理回滚、自动注入与配置 API |
| `scripts/mac-node-runtime.sh` | macOS 运行时选择器：探测支持 SQLite/FTS5 的 Node，供启动器 / 安装 / 打包共用 |
| `scripts/windows-native/` | Windows 原生启动器（Go 源码） |
| `tools/updater-guard.js` | 更新器护栏自检（可独立运行） |
| `.github/workflows/` | GitHub Actions 构建与预检流程 |
| `vendor/wb2api-go/` | 反代网关（Go）自维护源码；`build.sh` 一键出包，详见其 `README-WORKDADDY.md` |
| `CHANGELOG.md` | 逐版本改动记录：按新增功能 / 缺陷修复 / 优化调整 / 工程与文档 / 判定不做分类，每条标注落地提交，便于追溯 |

记忆数据独立存放于数据目录下的 `ck-memory/`（`config.json` 与 `ck.db`），与账号备份分离；可按开关逐项关闭自动处理。

## 社区与贡献

欢迎通过 [Issues](https://github.com/LAXlerbo/WorkDaddy/issues) 反馈缺陷、提出建议，也欢迎提交 Pull Request 参与改进。提交前建议：

1. 在已有 Issue 与文档中检索，避免重复讨论已有结论。
2. 运行全量回归 `node .wd-analysis/run-regression-all.js`，确保新增或修改的套件已登记到 `.wd-analysis/run-regression-all.js` 的 `SUITES` 中。
3. 涉及面板或记忆界面时，修改 `panel-src/` 源码并执行 `node tools/build-panel.js` 重新生成产物，不要直接手改 `scripts/inject.js` 与 `scripts/ck-memory-ui.js`。
4. 涉及 Windows 安装器时，保持 `.cmd` 文件为纯 CRLF，并确保 `scripts/builtin/` 内置资产完整；可使用 `windows-preflight.yml` 做只读编译预检。
5. 保持与上游 [babygoton/WorkDaddy](https://github.com/babygoton/WorkDaddy) 的来源关联，遵循 AGPL-3.0-or-later 授权与版权声明要求。

## 许可与致谢

本项目以 **GNU Affero General Public License v3.0 or later** 授权，详见 [`LICENSE`](LICENSE)。

本项目源自 [babygoton/WorkDaddy](https://github.com/babygoton/WorkDaddy)，感谢原作者 babygoton 与 WorkDaddy Contributors 的开源贡献。若你分发本软件（含通过网络提供服务），须一并提供完整源代码并保留原作者的版权声明。
