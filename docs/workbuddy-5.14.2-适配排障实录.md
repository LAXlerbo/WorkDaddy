# WorkBuddy 5.14.2 客户端适配排障实录

> 日期：2026-12-30　客户端：WorkBuddy CN `5.14.2`（2026-12-28 自动升级）　插件：WorkDaddy `2.0.6`  
> 环境：macOS（Apple Silicon 宿主 / x86_64 Node 22.23.4-6）+ Windows 分支同源适配  
> 方法：**先解析本机实际环境与官方主程序，再做最小侵入改动与实机验证**；不修改官方安装包与签名。  
> 用途：沉淀 5.14.x 系列适配的一手证据、取舍理由与可复用 SOP，供后续客户端升级直接照做。

---

## 零、结论先行

1. **CDP 注入失效的根因不在 WorkDaddy**：5.14.1+ 主程序启动早期剥离 `--remote-debugging-port` 等 11 个调试开关；唯一官方放行口是 `NODE_ENV=development` + 环境变量 `WORKBUDDY_REMOTE_DEBUGGING_PORT=<port>`，主程序随后自动补 `remote-allow-origins`。
2. **放行 CDP 必须连带处理登录位**：`NODE_ENV=development` 让客户端按 `-dev.info` 变体读登录文件，而 daemon 此前仅 Windows 走 dev 认证模式；macOS 必须做普通登录位 → `-dev.info` 的镜像同步，否则「面板有登录态、客户端未登录、切号重启后身份不变」。
3. **「先同步登录态，再启动客户端」是升级兼容的硬约束**：旧用户从 5.13/旧版升级时 `-dev.info` 往往不存在，来源需覆盖官方新路径、旧扩展目录、账号池备份，macOS/Windows 统一由 daemon 主导。
4. **客户端事件协议同步变了**：5.14.2 把 ACP 帧打包进 `wb:internal:stream-frame` 的 `payload.updates[]`，导致实时 tok/s 失效；限流/额度时间也从 `YYYY-MM-DD HH:mm:ss` 改为「19小时57分后」这类相对时长。
5. **本机取证顺序决定修复效率**：asar 无损解析 → 混淆符号逐层追定义 → 本机日志/端口/数据库核验 → CDP 实时事件探针 → 临时 HOME / 平台注入的隔离模拟。每一步都拿到确定证据后才改代码，全程没有盲试。
6. **统计面不受影响**：用量看板与模型效率读本地 JSONL + traces + 积分台账，与 CDP 事件桥、dev 登录位、限流展示层无交集，实测 147 文件 / 142777 行 / 0 解析错误。

---

## 一、现场与时间线

| 时间（北京时间）    | 现象 / 动作                       | 关键证据                                                                       |
| ----------- | ----------------------------- | -------------------------------------------------------------------------- |
| 12-28 18:38 | WorkBuddy 自动升级到 5.14.2        | `/Applications/WorkBuddy.app` mtime，`Info.plist` = `5.14.2`                |
| 12-30 13:16 | 面板机器人消失，CDP 断连                | `daemon.log`：`检测到 WorkBuddy 正在运行但调试端口不可达`；`launcher.log`：`等待 60 秒未检测到调试端口` |
| 13:25–13:34 | 反编译 asar，找到调试开关剥离与放行条件；落地首轮修复 | `/main/index.js` 的 `applyCliCommandLineSwitches`                           |
| 13:38       | 用户双击后 WorkBuddy 退出却未拉起        | `launcher.log:381: EXTRA_ARGS[@]: unbound variable`                        |
| 13:43       | 修复 bash 3.2 空数组后注入成功          | `manual inject result: {"ok":true,"mounted":true}`                         |
| 13:50       | 用户反馈 Dock 图标/名字变成 WorkDaddy   | 图标 PNG 像素比对 + `lsappinfo`                                                  |
| 13:58       | 用户反馈首次启动未登录、切号重启后身份不变         | `~/.workbuddy/auth/workbuddy-desktop-dev.info` 与普通 `.info` 哈希/令牌不同         |
| 14:12       | 要求兼容旧用户升级与 Windows            | 旧用户可能只有 `CodeBuddyExtension` 目录或账号池备份                                      |
| 14:20       | 用户截图反馈限流「预计解封 时间未知」           | `model_rate_limit_records` 两条 `reset_at=NULL` 的陈旧行                         |
| 14:23       | 用户反馈实时 token 速度失效             | `streamRate.status().diag.acpFrames = 0`                                   |
| 14:24       | 用户补充截图：「19小时57分后重置」           | 5.14.2 给相对时长，非绝对时刻                                                         |
| 14:30       | 核验用量看板与模型效率                   | 两个 API 均 `ok=true`，统计不受影响                                                  |

---

## 二、方法论：如何解析本机实际环境（可复用核心）

### 2.1 asar 无损解包——不改官方安装包也能读到权威逻辑

Electron 的 `app.asar` 是「16 字节头 + JSON 目录 + 明文拼接内容」，不需要 `asar` 工具、不需要解包落盘、不触碰签名。用 Python 直接按 header 偏移读取即可：

```python
import json, struct
p = '/Applications/WorkBuddy.app/Contents/Resources/app.asar'
f = open(p, 'rb')
hdr_size = struct.unpack('<I', f.read(16)[12:16])[0]
f.seek(16)
hdr = json.loads(f.read(hdr_size).decode('utf-8'))
base = 16 + hdr_size            # 文件内容区起点
# 递归 hdr['files']，每个文件节点含 offset / size；f.seek(base+offset) 读 size 字节
```

**两步定位法**（避免在大文件里盲搜）：

1. 先遍历目录，对所有文件做关键字命中扫描（如 `remote-debugging-port`、`__wbEventBridge`、`wb:conversation:`），输出「文件名 + 命中次数」；
2. 缩小到具体 `/main/*.js` 或 `/renderer/assets/*.js` 后，按命中偏移前后各取 200–400 字符读上下文。

本次首轮扫描 `remote-debugging-port` 在 194 MB 的 asar 中仅 5 处命中，其中一处直接指向 `/main/index.js` 的 `applyCliCommandLineSwitches`，把问题从「猜 WorkDaddy 哪里坏了」一步收敛到「官方主程序主动剥离」。

### 2.2 追混淆符号的定义链，不凭变量名猜行为

混淆代码把模块名压成单字母，必须沿 `require` 逐层展开：

```
/main/index.js
  re = require("./office-devtools-enabled.js")
  l  = require("./workbuddy-product-config.js")
  applyCliCommandLineSwitches():
    !re.t() && !l.Q() ? stripBlockedDebugLaunchArgs(...) : []
    if (re.t() && WORKBUDDY_REMOTE_DEBUGGING_PORT && /^\d+$/) appendSwitch(...)
→ /main/office-devtools-enabled.js
  isOfficeDevToolsEnabled() = e.$() ? true : !isPackagedRuntime() && perf.i()
→ /main/workbuddy-product-config.js
  exports["$"] = isDevToolsEnabled = NODE_ENV === 'development' || (isDevEnvSwitchBuildEnabled() && ...)
  exports["Q"] = isDevEnvSwitchBuildEnabled = () => false   // 编译期常量
→ /main/perf-enable-check2.js
  isPackagedRuntime() 恒 true（/main/main-cold-boot.js 冷启动同步 WORKBUDDY_IS_PACKAGED=1）
```

结论因此是**唯一且确定**的：运行时只能通过 `NODE_ENV=development` 打开 `re.t()`。

### 2.3 本机状态三件套

| 类别     | 命令 / 路径                                                                                                          | 用途                                                                     |
| ------ | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| 客户端版本  | `/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' /Applications/WorkBuddy.app/Contents/Info.plist` | 版本判定分支的唯一真相源                                                           |
| 调试端口   | `curl -s http://127.0.0.1:9333/json/version`                                                                     | `User-Agent` 确认客户端版本与 CDP 是否放行                                         |
| 启动器日志  | `~/Library/Application Support/WorkDaddy/launcher.log`                                                           | 精确报出 `line 381` 的 bash 错误与注入结果                                         |
| 守护日志   | `~/Library/Application Support/WorkDaddy/daemon.log`                                                             | CDP 连接、切号、认证写入、渲染层事件                                                   |
| 本机 API | `x-workdaddy-token: $(cat ~/Library/Application Support/WorkDaddy/.api-token)`                                   | 查询 `/api/token-stats`、`/api/thinking-stats`、`/api/auth/prepare-launch` |
| 应用身份   | `lsappinfo list \| grep -B1 -A3 'bundleID="com.tencent.workbuddy.mac"'`                                          | 区分「官方客户端身份」与「启动器 Dock 图标」                                              |
| 登录位    | `ls -la ~/.workbuddy/auth/`、`shasum -a 256` 对比普通/`-dev` 文件                                                       | 判断令牌是否漂移、镜像是否同步                                                        |

### 2.4 CDP 实时事件探针——不猜协议，抓真实帧

5.14.2 实时 tok/s 失效时，`window.__wbsStreamRate.status()` 给出 `bridge=true, bridgeEvents=24, acpFrames=0`。为确认新事件格式，用 `Runtime.evaluate` 临时包装官方桥接（包装后转发给原函数，不影响现有订阅，10 秒后自退订）：

```js
window.__wbFrameShape = [];
var unsub = window.__wbEventBridge(function (ch, p) {
  if (ch !== 'wb:internal:stream-frame' || !p || !Array.isArray(p.updates)) return;
  p.updates.forEach(function (u) {
    var pl = u.payload || {};
    var s = JSON.stringify(pl);
    window.__wbFrameShape.push({
      ev: u.event, conv: pl.conversationId || '',
      hasSU: s.indexOf('sessionUpdate') >= 0,
      hasUsage: s.indexOf('usage') >= 0,
      su: (s.match(/"sessionUpdate":"([^"]+)"/) || [])[1] || ''
    });
  });
});
setTimeout(function () { try { unsub(); } catch (_) {} }, 10000);
```

抓到 29 条帧：`wb:conversation:requestUpdate` / `requestUpdateBatch` / `contextUsageChanged`，均含 `sessionUpdate`（`agent_thought_chunk`、`usage_update`、`tool_call_update`），外层 channel 是 `wb:internal:stream-frame`。再与 asar 中 `/renderer/assets/wb-AfkNvCJF.js` 的 `isFrameUpdate` 逻辑交叉印证，解包方案由此确定。

### 2.5 无副作用否定性探针

面对「`open --env` 能否给 `.app` 传环境变量」这种不确定点，用启动器自身做最小探针：临时在 launcher 加一行 `echo "[probe] WD_ENV_PROBE=${WD_ENV_PROBE:-<unset>}"`，执行 `open -a /Applications/WorkDaddy.app --env WD_ENV_PROBE=probe123`，输出 `<unset>` → 明确否定，随即撤销。避免把未经证实的机制写进启动链路。

### 2.6 隔离模拟：旧用户升级与 Windows 分支

真实环境只有一个账号且已登录，直接删登录文件风险太高。改用临时 HOME + 临时数据目录：

- **仅旧扩展目录有登录态**：`HOME=/tmp/...` 下只放 `Library/Application Support/CodeBuddyExtension/Data/Public/auth/workbuddy-desktop.info` → `prepareAuthBeforeClientLaunch()` 成功生成 `-dev.info`，字节一致。
- **仅账号池备份有登录态**：只放 `data/accounts/<uid>.info` → 同样成功。
- **Windows 5.14.2 模拟**：通过 `--require inject.js` 在模块加载前 `Object.defineProperty(process,'platform',{value:'win32'})`，配合 `APPDATA` / `LOCALAPPDATA` 临时目录 → `needsWorkBuddyCdpEnv=true`、`workBuddyAuthMode=true`、dev 登录位成功生成。

三种场景零污染，覆盖了无法在 macOS 实机复现的 Windows 路径。

---

## 三、逐项根因与落地修复

### 3.1 CDP 注入失效

**证据**：`/main/index.js` 的 `stripDebugLaunchArgs` 剥离 `remote-debugging-port` / `remote-debugging-pipe` / `inspect` 等 11 个开关；`isOfficeDevToolsEnabled()` 在打包运行时仅认 `NODE_ENV=development`。`launcher.log` 报两次「等待 60 秒未检测到调试端口」。

**上游参照**：

- `Ghost64847/WorkDaddy` 提交 `37ddac625`（1.14.1）在 Windows 5.14.1+ 版本化主程序带 CDP 启动时设 `NODE_ENV=development`；`3643d0b58`（1.15.1）补 `-dev.info` 登录位隔离。
- `HanoCode/workbuddy-tools` README 实测记录「5.14.1 剥离调试参数，CDP 面板无法注入，daemon 数据面不受影响」。

**修复**：按 `Info.plist` 版本 ≥ 5.14.1，以 `env NODE_ENV=development WORKBUDDY_REMOTE_DEBUGGING_PORT=$PORT CODEBUDDY_AUTH_FILE_PATH=<dev.info>` 直接启动 `$APP_BIN` 并保留 `--remote-debugging-port=$PORT`；旧版继续 `open -a`。同步落在四份 launcher、`relaunch-with-cdp.sh`、`build-mac-dmg.sh` 与 `daemon.js` 的 `macWorkBuddyCdpLaunchEnv`。

### 3.2 `set -u` 与 bash 3.2 空数组

**证据**：`launcher.log:381: EXTRA_ARGS[@]: unbound variable`，顶部为 `set -uo pipefail`，macOS 自带 bash 3.2.57。

**修复**：改为 bash 3.2 兼容的 `"${EXTRA_ARGS[@]+"${EXTRA_ARGS[@]}"}"`（已实测空数组 / 非空数组在 `nounset` 下均正确），同步所有 shell 脚本。

### 3.3 Dock 图标与名称疑问

**证据**：把 `/Applications/WorkDaddy.app/Contents/Resources/AppIcon.icns` 与 `/Applications/WorkBuddy.app/Contents/Resources/icon.icns` 转成 PNG 比对，截图中的黑底白机器人与前者完全一致；`lsappinfo` 显示 WorkBuddy 主进程始终是 `com.tencent.workbuddy.mac` / 名称 "WorkBuddy" / 官方 bundle 路径，Dock 固定项中也无 WorkDaddy。

**结论与处理**：不是 WorkBuddy 被改名，而是启动器运行时短暂出现在 Dock。给已安装与模板 `Info.plist` 加 `LSUIElement=true`，启动器不再占 Dock 图标，只保留官方 WorkBuddy。

### 3.4 登录位错配、首次未登录与切号失效

**证据**：官方 `auth-storage-location.js` 的 `resolveWorkbuddyAuthenticationId()` 在 `NODE_ENV=development` 时把认证 id 加 `-dev` 后缀，客户端读 `~/.workbuddy/auth/workbuddy-desktop-dev.info`；而本仓库 `workBuddyAuthMode` / `selectWorkBuddyAuthMode` / `plannedRelaunchDevMode` 全部限 `win32`/`IS_WIN`，macOS 切号只写普通 `workbuddy-desktop.info` 与扩展目录副本，从不碰 `-dev.info`。实测 `-dev.info` 与普通 `.info` uid 相同但令牌/哈希不同。

**修复（镜像同步，不切换 daemon 认证模式）**：

- `scripts/lib.js` 导出 `prepareAuthBeforeClientLaunch(dataDir, log)`：按「当前认证 → 官方普通登录位 → 旧扩展目录 → 账号池当前账号备份及最近 3 份」取首个含有效 `account.uid` 的来源，原子 0600 写 `<profile.dataRoot>/auth/workbuddy-desktop-dev.info` 及已存在的扩展目录 dev 副本，清 `.logged-out`；来源即目标则短路。
- `syncMacDevAuthMirror` 挂到 `syncAuthMirrorCopies`（覆盖 `switchTo`）与 `writeRelaunchAuthFromBackup`（覆盖切号重启前重放）。
- `daemon.js` 启动与 `relaunchWorkBuddy()` 开头统一预同步，并新增本机回环免 token 的 `POST /api/auth/prepare-launch`（与 `/api/inject` 同级放行）。
- macOS launcher 启动前先调该 API，失败则按候选路径本地兜底；Windows `win-launcher.js` 在 `launchWorkBuddy()` spawn 前调用同一函数，与 `getWorkBuddyLaunchEnv` 的 `CODEBUDDY_AUTH_FILE_PATH`、`selectWorkBuddyAuthMode` 的 `-dev.info` 完全同源。

**验证**：`/api/auth/prepare-launch` 返回 `ok:true, uid=aa20d4f1…`，普通与 `-dev.info` 哈希一致；CDP 读客户端 profile = `aa20d4f1（🌸）` 与面板一致；三种隔离模拟通过。

### 3.5 限流「时间未知」与相对时长

**证据**：`model_rate_limit_records` 两条 `hy4.1-flash*` 记录 `reset_at=NULL`（12:02/12:03 采集）。上游 1.2.8 设计要求「时间未知 ⇒ 只记不删」（`.wd-analysis/test-upstream-128.js` C6 断言锁），故旧记录永久残留、弹窗永远「时间未知」。用户后续截图证实 5.14.2 改给相对时长「将在 19小时57分后自动切回免费」「19小时57分后重置」，而 `parseResetAt` 原只认 `YYYY-MM-DD HH:mm:ss`。

**修复（两层互补）**：

- 采集层：`structured-error.js` 的 `parseResetAt()` 扩展锚定相对时长解析（`后重置/恢复/解封/自动切回免费/可使用` 或 `将在/预计…后`，支持「时/分」简称，上限 30 天），避免误判「10 分钟内不要重试」。`.wd-analysis/test-structured-error.js` **102/0** 通过。
- 展示层：`inject.js` 新增 `activeModelRateLimits()`（有 `resetAt` 按到点过滤；无 `resetAt` 按与 `account-health` 相同的 10 分钟窗口过滤）与 `modelRateLimitResetInfo()`（窗口内按 `observedAt + 10min` 推算并显示「（推算）」），统一用于徽标、单账号弹窗、汇总弹窗与 tooltip。不动 DB/API 语义与 C6。

**验证**：CDP 查面板 `.wbs-model-rate-limit` 徽标由 1 归 0；相对时长样例全部解析准确。


### 3.6 实时 token 速度失效

**证据**：`streamRate.status().diag` 为 `bridge=true, bridgeEvents=24, acpFrames=0`；CDP 探针与 asar `/renderer/assets/wb-AfkNvCJF.js` 证实 5.14.2 把 ACP 帧打包进 `wb:internal:stream-frame.updates[]`，而 `subscribe()` 只接收 `wb:conversation:*`。

**修复**：抽出 `handleConversation(channel, payload)`，`subscribe()` 对 `wb:internal:stream-frame` 逐条解包（从 `payload.stream` 补 `conversationId`）后走原判据，保留旧版直通。

**验证**：同步重注入后 `acpFrames 0 → 125`、`textFrames 0 → 36`、`usageFrames 1`、`toolFrames 80`、`turns 1`、`hitRate 99.8%`。

---

## 四、方向选择与取舍（决策记录）

| 决策点                   | 选择                                                         | 理由                                                                                     |
| --------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 放行 CDP 的路径            | `NODE_ENV=development` + `WORKBUDDY_REMOTE_DEBUGGING_PORT` | 5.14.2 主程序唯一运行时可开的官方口子；不改 asar、不破坏签名、官方升级后可复现                                          |
| 不用 `launchctl setenv` | 放弃                                                         | 沙箱实测 `Not privileged to set domain environment`，且属全局会话污染                               |
| 不用 `open --env`       | 放弃                                                         | 探针实测 `WD_ENV_PROBE=<unset>`，不向 `.app` 传递                                               |
| macOS 登录位方案           | 镜像同步 `-dev.info`                                           | 比把 macOS 全量接入 daemon 的 `clientAuthMode` 改动面小、不触碰已验证的切号/备份/面板真相源；与 Windows dev 登录位语义对齐  |
| 限流过期策略                | 展示层 10 分钟窗口 + 推算                                           | 保留上游「时间未知只记不删」与 C6 断言，不编造 `reset_at` 落库；口径与 `account-health.DEFAULT_RATE_WINDOW_MS` 一致 |
| 版本号                   | 维持 `2.0.6`                                                 | 项目约定：无明确发版指令不连续自增；源码与 app bundle 的 `DAEMON_BUILD_ID` 保持一致，D0 隔离测试不误报                   |

---

## 五、后续版本适配 SOP

### 5.1 升级后 15 分钟速查清单

1. **确认版本与现场**：`Info.plist`、`launcher.log` 末尾、`daemon.log` 的 `[cdp]` / `[auth]` / `[switch]`、`curl 127.0.0.1:<CDP_PORT>/json/version`。
2. **asar 关键字扫描**：`remote-debugging-port`、`NODE_ENV`、`isPackaged`、`__wbEventBridge`、`wb:internal:stream-frame`、`sessionUpdate`、限流文案关键词。
3. **核对放行条件链**：若剥离逻辑/开关名变化，追到对应模块导出，确认是否仍有运行时可开的官方口子。
4. **核对认证文件名变体**：查 `resolveWorkbuddyAuthenticationId` / `auth-storage-location.js` 是否引入新的 `-dev` 或其他后缀，确认 daemon 写入目标与客户端读取目标一致。
5. **抓真实事件帧**：用 2.4 的 CDP 探针确认 channel 与 payload 结构，再决定 `streamRate` / `limit-failover` 是否需要解包适配。
6. **核对时间文案格式**：绝对时刻 vs 相对时长（含「时/分」简称），回归 `parseResetAt` 与展示层窗口。
7. **回归统计面**：`/api/token-stats?days=7` 与 `/api/thinking-stats?days=7`，确认 `parseErrors=0`、模型 tok/s 非空。
8. **同步生效路径**：源码 → `/Applications/WorkDaddy.app/Contents/Resources/scripts` + `Contents/MacOS/launcher` + `Info.plist` → `launchctl kickstart -k gui/$(id -u)/com.workbuddy.workdaddy.workbuddy-cn` → 点一次面板切号做最终实机验证。

### 5.2 本机生效路径与源码映射

| 本机实际生效                                                        | 仓库真相源                                                                                               |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `/Applications/WorkDaddy.app/Contents/MacOS/launcher`         | `scripts/assets/macos-shell/Contents/MacOS/launcher`（打包时由 `scripts/build-mac-dmg.sh` 注入 profile 逻辑） |
| `/Applications/WorkDaddy.app/Contents/Info.plist`             | `scripts/assets/macos-shell/Contents/Info.plist`                                                    |
| `/Applications/WorkDaddy.app/Contents/Resources/scripts/*.js` | `scripts/*.js`                                                                                      |
| `~/Library/Application Support/WorkDaddy/`                    | daemon 数据、日志、账号池、统计库                                                                                |
| `~/.workbuddy/auth/workbuddy-desktop.info` 与 `-dev.info`      | 客户端普通/dev 登录位                                                                                       |
| `~/.workbuddy/.workdaddy-token-stats-cache.json`              | 用量统计缓存（`CACHE_VERSION=12`）                                                                          |

### 5.3 回归边界与注意项

- **统计面隔离**：用量看板（`local-workbuddy-jsonl`，147 文件 / 142777 行 / 0 错误）与模型效率（`workbuddy-traces + credit_usage_records`，11 模型）均不受 CDP 事件桥、dev 登录位、限流展示层改动影响。5.14.2 JSONL 的 `providerData.rawUsage.model_calls` 字段完好。`/api/token-stats` 的 `callTiming: {}` 是 `withCallPoints` 按需构建设计，非故障。
- **开发模式副作用**：`NODE_ENV=development` 可能出现官方 CPU/Memory/FPS 性能浮层，与 CDP 放行共用同一开关；不影响账号与数据。
- **旧用户升级**：`-dev.info` 不存在时由 `prepareAuthBeforeClientLaunch()` 预同步；来源覆盖官方新路径、旧扩展目录、账号池备份。Windows 由 `win-launcher.js` 与 daemon relaunch 双路径保障。
- **Windows 分支**：本机仅做 `win32` 平台注入模拟，后续 Windows 实机升级需复测 `--remote-debugging-port` / `NODE_ENV=development` 与 `-dev.info` 写入。
- **build 脚本锚点**：`scripts/build-mac-dmg.sh` 中有多处对 launcher 的字符串/正则替换；改动启动段后需同步改 `new` 模板，并保留 `TARGET_APP_BUNDLE` / `open -a` 锚点以免打包自检失败。

---

## 六、本次改动清单（v2.0.6 内，未递增版本号）

| 文件                                                                                                                                                              | 变更                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `scripts/lib.js`                                                                                                                                                | 新增并导出 `prepareAuthBeforeClientLaunch`、`syncMacDevAuthMirror`；挂入 `syncAuthMirrorCopies` 与 `writeRelaunchAuthFromBackup`    |
| `scripts/daemon.js`                                                                                                                                             | `macWorkBuddyNeedsCdpDevEnv` / `macWorkBuddyCdpLaunchEnv`；启动与 relaunch 前预同步；`POST /api/auth/prepare-launch` 与无 origin 放行  |
| `scripts/structured-error.js`                                                                                                                                   | `parseResetAt` 支持相对时长（含「时/分」简称）                                                                                           |
| `scripts/inject.js`                                                                                                                                             | `streamRate.subscribe` 解包 `wb:internal:stream-frame`；`activeModelRateLimits` / `modelRateLimitResetInfo` 与四处限流展示；「（推算）」词条 |
| `scripts/win-launcher.js`                                                                                                                                       | `launchWorkBuddy()` spawn 前调用 `prepareAuthBeforeClientLaunch`                                                             |
| `scripts/relaunch-with-cdp.sh`、`scripts/build-mac-dmg.sh`、`scripts/assets/macos-shell/Contents/MacOS/launcher`、`scripts/assets/macos-shell/Contents/Info.plist` | 5.14.1+ 开发开关启动、bash 3.2 兼容、启动前登录态预同步与兜底、`LSUIElement=true`、打包模板同步                                                         |
| `/Applications/WorkDaddy.app`（本机）                                                                                                                               | launcher、Info.plist、`Contents/Resources/scripts` 下全部改动 JS 已同步，daemon 已重启加载                                                |
