# WorkDaddy

[简体中文](README.md)

A **multi-account · session sync · theme enhancement** toolkit for the WorkBuddy desktop app, based on Chrome DevTools Protocol (CDP) injection — **zero intrusion, no modification to the official installer**.

> **Origin**: This project is derived from [babygoton/WorkDaddy](https://github.com/babygoton/WorkDaddy) and is maintained and released by the community, continuing the feature evolution and compatibility fixes of the WorkDaddy community edition.
> Original authors: babygoton and WorkDaddy Contributors.

![version](https://img.shields.io/github/v/release/LAXlerbo/WorkDaddy?label=version)
![license](https://img.shields.io/badge/license-AGPL--3.0-9b59b6)
![platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-555555)
![node](https://img.shields.io/badge/node-%E2%89%A522-brightgreen)

## Contents

- [Overview](#overview)
- [Features](#features)
- [Installation](#installation)
- [Usage](#usage)
- [Configuration](#configuration)
- [Troubleshooting](#troubleshooting)
- [Build](#build)
- [Repository Layout](#repository-layout)
- [Community and Contributing](#community-and-contributing)
- [License and Credits](#license-and-credits)

---

## Overview

WorkBuddy stores login state locally and allows only one signed-in account per machine at a time. WorkDaddy connects to the running WorkBuddy (Electron) instance over CDP:

- Listens for login / auth network events and page-load events, and backs up login state per `account.uid` to a stable directory;
- Provides a local panel for one-click account switching;
- Syncs sessions and artifacts by workspace / session under the new account, and switches back on demand;
- Layers theme, usage statistics, automation, and other enhancements onto the same channel.

It never modifies WorkBuddy's installation files; uninstalling this tool does not affect the client itself.

### Panel Preview

Panel screenshots use real build output with sanitized sample data (not staged photos), covering the quick panel and full management modes, responsive sizing, and independent light / dark themes.

**Quick panel** (narrow sidebar icon navigation, compact account cards):

![Quick panel](docs/images/panel-quick.png)

**Full management** (left category navigation):

| Account page | Sessions page |
|---|---|
| ![Account page](docs/images/panel-accounts.png) | ![Sessions page](docs/images/panel-sessions.png) |

**Memory page** (light / dark side by side): facts, quotes, entities, and review organized by session scope.

![Memory page (light / dark)](docs/images/panel-memory.png)

**Prerequisites**: the **WorkBuddy** desktop client must be installed locally. This tool is an add-on for it and does **not** bundle WorkBuddy itself.

**Further reading**: [Changelog](CHANGELOG.md) (per-version changes and decisions; written in Chinese).

## Features

Built on top of [babygoton/WorkDaddy](https://github.com/babygoton/WorkDaddy), the community edition focuses on multi-account switching and session sync, usage and cost analysis, the session memory system, and distribution for three platforms and four profiles.

After installation, the panel organizes features into two forms — quick panel + full management — with left category navigation (Account / Usage / Sessions / Automation / Resources & Tools / Theme / PC / About), independent light / dark themes or following the client, and automatic reflow on narrow panels.

| Page | Capabilities |
|---|---|
| **Account** | Account list and one-click switching, current identity verification, credit overview, daily check-in and session activity stats, switching policy |
| **Usage** | Usage dashboard and cost attribution: account × model × date filters, per-session cost card, context usage and cache hit rate |
| **Sessions** | Workspace grouping, search and filters, single / bulk migration and deletion, auto-copy rules and progress, cloud residual cleanup |
| **Automation** | Task management, scheduled send, built-in "rate-limit auto account switch and resume" and "continuous login activity" |
| **Space** | Read-only usage scan: disk usage and file count by account / workspace, hard-link deduplication, interruptible, sortable |
| **Models** | Model list, backup and switching, third-party config import and connectivity test |
| **Enhance** | UI and interaction enhancements, quick phrases, do-not-disturb rules, update policy |
| **Memory** | Session-scoped facts / quotes / timeline / search, entity index, duplicate fact review and history rollback, index management; auto index, inject, extract, review, and temp cleanup are independent switches |
| **Theme** | Theme and wallpaper switching, panel light / dark modes and motion, UI copy and color enhancements |
| **PC** | Local runtime status, anti-sleep policy, log viewer and maintenance actions |
| **About** | Current version info and update check |

## Installation

Download the latest installer matching your client from [Releases](https://github.com/LAXlerbo/WorkDaddy/releases). The four profiles map to clients as follows:

- `workbuddy-cn` → **WorkBuddy**
- `workbuddy-ai` → **WorkBuddy AI**
- `codebuddy-cn` → **WorkBuddy Code CN** (legacy name: CodeBuddy CN)
- `codebuddy-intl` → **WorkBuddy Code** (legacy name: CodeBuddy)

### Windows

| Profile | Installer |
|---|---|
| `workbuddy-cn` | `WorkDaddy-Setup-<version>.exe` |
| `workbuddy-ai` | `WorkDaddy-AI-Setup-<version>.exe` |
| `codebuddy-cn` | `WorkDaddy-Code-CN-Setup-<version>.exe` |
| `codebuddy-intl` | `WorkDaddy-Code-Setup-<version>.exe` |

1. Download the matching `*-Setup-<version>.exe` (`Portable.zip` is the portable build).
2. Double-click to install (**no administrator rights required**; do **not** choose "Run as administrator").
3. Setup auto-detects the local WorkBuddy / WorkBuddy Code client; if not detected, select the matching `.exe` manually.
4. Launch from the desktop shortcut after installation.

The default install location is `%LOCALAPPDATA%\Programs\WorkBuddy 助手` (the folder name is the Chinese product display name).

### macOS

| Profile | Installer |
|---|---|
| `workbuddy-cn` | `WorkDaddy-<version>.dmg` |
| `workbuddy-ai` | `WorkDaddy-AI-<version>.dmg` |
| `codebuddy-cn` | `WorkDaddy-Code-CN-<version>.dmg` |
| `codebuddy-intl` | `WorkDaddy-Code-<version>.dmg` |

Download the matching DMG, mount it, and drag `WorkDaddy.app` into Applications. On first launch the launcher starts the daemon and restarts the client in debug mode to inject the panel; the floating ball in the bottom-right corner is the panel entry point. macOS uses a self-contained launcher + bundled scripts shell (see `scripts/assets/macos-shell/`) and needs no separate Node installation. For troubleshooting, see [Troubleshooting](#troubleshooting).

### Linux

| Profile | Installer |
|---|---|
| `workbuddy-cn` | `WorkDaddy_<version>_amd64.deb` |
| `workbuddy-ai` | `WorkDaddy-AI_<version>_amd64.deb` |
| `codebuddy-cn` | `WorkDaddy-Code-CN_<version>_amd64.deb` |
| `codebuddy-intl` | `WorkDaddy-Code_<version>_amd64.deb` |

```bash
sudo dpkg -i WorkDaddy_<version>_amd64.deb
```

The `.deb` bundles the Linux Node runtime and a desktop entry, so no separate Node installation is needed. After installation, run `scripts/install-linux.sh` (registers the daemon and desktop menu), `scripts/systemd-install-linux.sh` (optional systemd user service), or `scripts/uninstall-linux.sh` (uninstall; keeps backups by default) as needed.

### Updating

Open the panel → **About** → click "Update now"; the program downloads and installs the new version automatically.

> ⚠️ Updating **closes WorkBuddy first** (the installer requires the client to exit) and relaunches it afterwards. Save your work before updating.

## Usage

1. The tool runs as an **independent process** after installation and connects to the running WorkBuddy window over CDP; if the client was not started with a debugging port, the daemon falls back to file-watching mode, where basic backup / switch features still work.
2. Open the panel from the desktop shortcut (a persistent entry is also available in the bottom-right of the WorkBuddy window); manage accounts on the **Account** page: signed-in accounts are backed up automatically and can then be switched with one click.
3. Browse sessions by workspace on the **Sessions** page; configure "auto-copy per workspace" or "auto-copy on account switch" so switching moves sessions and artifacts automatically.
4. Manage scheduled tasks on the **Automation** page; rate-limit auto-switch resume ships as a built-in task with the package and can be viewed and toggled there.
5. Execution results and account-switch records are written to a **plain-language log on the desktop** so you can verify afterwards whether messages were actually sent.

For logs and the data directory, see [Configuration](#configuration); for troubleshooting, see [Troubleshooting](#troubleshooting).

## Configuration

### Data Directory

| Platform | Default path |
|---|---|
| Windows | `%APPDATA%\WorkDaddy` |
| macOS | `~/Library/Application Support/WorkDaddy` |
| Linux | `$XDG_CONFIG_HOME/WorkDaddy` (default `~/.config/WorkDaddy`) |

Stores account backups (`accounts/`), runtime logs (`daemon.log`), auto-copy rules, automation tasks, and scheduler ledgers. Data for non-default profiles lives under a `profiles/` subdirectory (e.g. `profiles/workbuddy-ai/`).

### Environment Variables

| Variable | Description |
|---|---|
| `WBSWITCH_AUTH_FILE` | Path to the login state file (defaults to the client's current auth location, e.g. `~/.workbuddy/auth`; the legacy `auth/workbuddy-desktop.info` is still recognized) |
| `WBSWITCH_DATA_DIR` | Backup data directory (defaults to the table above) |
| `WBSWITCH_PORT` | Local panel port (fixed when explicitly set; otherwise tries from 47832) |
| `WBSWITCH_CDP_PORT` | Debugging port between WorkDaddy and the local desktop client — not a Chrome browser port. New WorkBuddy CN configs default to `9333`; automatic candidates and legacy caches exclude `9222`; other versions keep their own defaults |
| `WBSWITCH_WORKBUDDY_BIN` | Target executable path for custom / portable setups |
| `WBSWITCH_UPDATE_REPO` | Repository used for auto-update (default `LAXlerbo/WorkDaddy`) |
| `WBSWITCH_UPSTREAM_REPO` | Upstream repository identifier (default `babygoton/WorkDaddy`) |

The local HTTP API requires the token of the current profile (stored in `<dataDir>/.api-token`); the health check `GET /api/status` returns version and CDP connection state.

## Troubleshooting

| Symptom | What to check |
|---|---|
| Floating ball does not appear (macOS) | Check the `manual inject result` line in `~/Library/Application Support/WorkDaddy/launcher.log` |
| "Memory" page unavailable or degraded (macOS) | The launcher probes PATH and common locations and **prefers a Node build with SQLite + FTS5**; confirm the daemon log contains `[ck-memory] mounted ... sqlite=true database=readable` |
| CDP connection fails or port conflict | Change an explicit `9222` in `WBSWITCH_CDP_PORT`, launch arguments, or `workbuddy-target.json` to `9333`, then restart the client and WorkDaddy; a `9222` value cached in `cdp-port.json` is ignored |
| Update interrupted or not applied | Save your work in the client and retry **About → Update now**; WorkBuddy is closed during the update and relaunched afterwards |

---

## Build

### GitHub Actions (Recommended)

Pushing a `v*` tag triggers the official release and uploads artifacts from all three platforms to the GitHub Release. Manually running the three workflows from the Actions page only builds and uploads artifacts for verification and does **not** publish a Release (leave the version empty to read `DAEMON_VERSION` from `scripts/daemon.js`):

| Workflow | Coverage |
|---|---|
| `Build & Verify Windows Setup` | Windows four-profile Setup.exe + Portable.zip + gateway zip |
| `Build macOS DMG` | macOS four-profile DMG |
| `Build Linux DEB` | Linux four-profile amd64 deb |

All three workflows cover the four profiles: `workbuddy-cn`, `workbuddy-ai`, `codebuddy-cn`, `codebuddy-intl`.

Windows build pipeline:

```text
Go 1.27 builds the Windows native launcher
   ↓
scripts/build-win-zip.sh        stage package (Node runtime, built-in wallpapers)
   ↓
Inno Setup 6.7.1                 produces 4 Setup.exe + 4 Portable.zip
   ↓
scripts/verify-win.cmd          self-check (key files / JS syntax / PS1 syntax)
   ↓
Publish to GitHub Release
```

Two checks are enforced before building: tracked `.cmd` files must be plain CRLF; built-in assets under `scripts/builtin/` (`nebula/theme.json` and `wallpapers/`) must exist. Release notes include the SHA-256 of each installer as a client-side verification fallback; artifacts are also kept as Actions artifacts for a short period.

On macOS, `Build macOS DMG` rebuilds `WorkDaddy.app` from the versioned shell skeleton via `scripts/prepare-mac-shell.sh` and then produces 4 DMGs; on Linux, `Build Linux DEB` uses `scripts/build-linux-deb.sh` to build 4 amd64 `.deb` files. Before packaging, the whitelist closure, updater config, and full regression suite are checked; DMGs are verified with `hdiutil verify`.

### Local Build

- **Windows**: requires Go 1.27, Inno Setup 6.7.1, and Node.js 22+; run `scripts/build-win-zip.sh` then `scripts/build-win-installer.ps1` (`-Profile` takes one of the four profile ids).
- **macOS**: requires Node.js 22+; run `bash scripts/build-mac-dmg.sh` (without `WORKDADDY_BUILD_PROFILE` it loops over all four profiles).
- **Linux**: `bash scripts/build-linux-deb.sh` (bundles Linux Node and the `ws` dependency; can also cross-build amd64 deb on macOS).

## Repository Layout

| Path | Description |
|---|---|
| `scripts/daemon.js` | Background daemon: local HTTP API, account switching, session copying, auto-update, scheduled task dispatch |
| `panel-src/js/`, `panel-src/ui/` | Panel frontend sources: concatenated in filename order; `tools/build-panel.js` generates `scripts/inject.js` |
| `panel-src/memory/` | Memory extension sources: state / actions / views / results / review / lifecycle modules + dedicated styles; generates `scripts/ck-memory-ui.js` |
| `scripts/inject.js`, `scripts/ck-memory-ui.js` | **Generated files** produced by `node tools/build-panel.js`; do not edit by hand |
| `tools/build-panel.js` | Unified builder for the panel and memory extension; `--check` verifies sources and outputs match |
| `scripts/lib.js` | Shared library: account metadata, auto-copy rules, session index |
| `scripts/win-launcher.js` | Windows launcher logic (process detection, privilege boundary, daemon lifecycle) |
| `scripts/watchdog.js` | Daemon watchdog: restarts the daemon from updated code on disk after it exits |
| `scripts/space-scan.js` | Disk usage scan (read-only, interruptible, hard-link dedup) |
| `scripts/session-transfer.js` / `scripts/sync.js` | Session migration and "sync now" implementation |
| `scripts/limit-failover.js` / `scripts/idle-switchback.js` | Rate-limit auto account switch and resume; idle auto switch-back to the primary account |
| `scripts/scheduled-send.js` / `scripts/schedule-ledger.js` | Scheduled send and execution verification ledger |
| `scripts/token-stats.js` / `scripts/credit-*.js` | Account usage attribution and credit statistics |
| `scripts/win/workdaddy.iss` | Inno Setup installer definition |
| `scripts/workbuddy-launch-env.js` | Client launch environment isolation: points `TEMP`/`TMP` at `<dataDir>/client-tmp/<profileId>` and pins the update URL — the root fix for "silent upgrade on restart" |
| `scripts/client-tmp-cleanup.js` | Companion cleanup: once at startup + every 24h, removes entries older than 7 days |
| `scripts/ck-memory.js` | Memory backend: full-text / fact FTS5 index, entities, review rollback, auto-inject and config API |
| `scripts/mac-node-runtime.sh` | macOS runtime selector: probes for a Node with SQLite/FTS5 support, shared by launcher / installer / packager |
| `scripts/windows-native/` | Windows native launcher (Go sources) |
| `tools/updater-guard.js` | Updater guard self-check (runs standalone) |
| `.github/workflows/` | GitHub Actions build and preflight pipelines |
| `vendor/wb2api-go/` | Reverse-proxy gateway (Go), self-maintained sources; `build.sh` produces the package, see its `README-WORKDADDY.md` |
| `CHANGELOG.md` | Per-version change log: new features / bug fixes / optimizations / engineering and docs / intentionally not done, each entry tagged with its landing commit |

Memory data lives separately under `ck-memory/` in the data directory (`config.json` and `ck.db`), isolated from account backups; each automatic processing stage can be turned off independently.

## Community and Contributing

[Issues](https://github.com/LAXlerbo/WorkDaddy/issues) for bug reports and suggestions and Pull Requests are welcome. Before submitting:

1. Search existing issues and documentation to avoid duplicating resolved topics.
2. Run the full regression `node .wd-analysis/run-regression-all.js`, and register new or modified suites in `SUITES` of `.wd-analysis/run-regression-all.js`.
3. For panel or memory UI changes, edit `panel-src/` and run `node tools/build-panel.js` to regenerate outputs; do not hand-edit `scripts/inject.js` or `scripts/ck-memory-ui.js`.
4. For Windows installer changes, keep `.cmd` files plain CRLF and keep the assets under `scripts/builtin/` intact; run `windows-preflight.yml` for a read-only compile preflight.
5. Preserve attribution to upstream [babygoton/WorkDaddy](https://github.com/babygoton/WorkDaddy) and comply with the AGPL-3.0-or-later license and copyright notices.

## License and Credits

This project is licensed under the **GNU Affero General Public License v3.0 or later**; see [`LICENSE`](LICENSE).

Derived from [babygoton/WorkDaddy](https://github.com/babygoton/WorkDaddy). Thanks to babygoton and WorkDaddy Contributors for their open-source work. If you distribute this software (including as a network service), you must provide the complete source code and retain the original copyright notices.
