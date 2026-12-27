# 代码索引（自动生成，勿手改）

> 由 `.wd-analysis/gen-code-index.js` 生成 · 2026-12-27 06:10:05
> 用途：定位大文件里的函数，**替代「grep 整个文件」**（索引按需读，不常驻上下文）。
> 查法：`node .wd-analysis/gen-code-index.js --grep <关键词>`

## scripts/daemon.js  （22140 行 / 734 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 67 | `resolveDaemonPrivilege` | fn |  |
| 308 | `readAutomationsTolerant` | fn |  |
| 382 | `dshOpsFindNodeExe` | fn | 探测 WorkBuddy 自带的 node（mcp.json 里 dsh-ops 条目需要绝对路径）。 |
| 395 | `dshOpsInspectDir` | fn | 读某目录下的部署状态（不抛异常）。 |
| 415 | `dshOpsReadMcp` | fn | 读 mcp.json（严格：存在但损坏时抛错，绝不覆盖用户配置）。 |
| 425 | `dshOpsStatus` | fn | 综合状态：安装 / 注册 / 启用。 |
| 454 | `dshOpsHttpGet` | fn | 下载（跟随重定向，120s 超时，200MB 上限）。 |
| 482 | `dshOpsUntar` | fn | 最小 tar 解析（npm tarball 为 ustar；只取普通文件，其余跳过）。 |
| 503 | `dshOpsVerifyIntegrity` | fn | sha512 完整性校验（integrity 形如 sha512-<base64>）。 |
| 511 | `dshOpsRegister` | fn | 把 dir 写成 mcp.json 的 dsh-ops 一条（幂等，保留既有 disabled 状态；顺手清 0.3.0 残留的 fastctx）。 |
| 525 | `dshOpsInstall` | fn | 安装：复用已有部署优先；否则从 npm 下载并校验后落盘。 |
| 582 | `dshOpsToggle` | fn | 启用 / 停用（只改 mcp.json 两条的 disabled）。 |
| 593 | `dshOpsUninstall` | fn | 从 mcp.json 注销；purge=true 时另删 WorkDaddy 自己装的目录（有 manifest 才删）。 |
| 1047 | `persistScheduleLedger` | fn |  |
| 1057 | `noteScheduleSlot` | fn | 槽位命中时登记「这一刻本该发生一次发送」（由 createScheduleTicker 的 onSlot 回调触发） |
| 1077 | `recordScheduleSlotOutcome` | fn | 运行结束后回填结果。只有登记过的槽位才回填（手动/事件/interval 运行不带 slot） |
| 1097 | `scheduleVerifyNotify` | fn |  |
| 1107 | `runScheduleVerify` | fn | 一拍：找出「该发而没发成」的槽位 → 写桌面人话报告 + 弹一次汇总提示 + 标记已上报 |
| 1114 | `nameOf` | const |  |
| 1164 | `waitForManualCdpReady` | fn |  |
| 1174 | `loadApiToken` | fn | 用 wx + 重读避免两个 watchdog 进程启动竞态时各自生成一枚 token。 |
| 1175 | `valid` | const |  |
| 1201 | `diagnosticsEnabled` | fn |  |
| 1209 | `redactDiagnosticText` | fn |  |
| 1222 | `shouldPersistBreadcrumb` | fn |  |
| 1228 | `validCdpPort` | fn |  |
| 1232 | `readCdpPortFile` | fn |  |
| 1242 | `writeCdpPortFile` | fn |  |
| 1257 | `readUiPortFile` | fn |  |
| 1261 | `writeUiPortFile` | fn |  |
| 1276 | `cdpPortCandidates` | fn |  |
| 1278 | `add` | const |  |
| 1286 | `isLocalPortAvailable` | fn |  |
| 1290 | `finish` | const |  |
| 1305 | `findAvailableCdpPort` | fn |  |
| 1312 | `selectCdpPort` | fn |  |
| 1386 | `updateBusy` | fn |  |
| 1390 | `updateSnapshot` | fn |  |
| 1398 | `sameUpdate` | fn |  |
| 1402 | `reportUpdateError` | fn |  |
| 1408 | `recoverUpdateAttempt` | fn |  |
| 1432 | `updateSourceOrder` | fn | 源尝试顺序：粘性源优先，其余按 UPDATE_SOURCES 定义顺序补齐 |
| 1437 | `updateDebug` | fn |  |
| 1438 | `scrub` | const |  |
| 1468 | `writeUpdateAttempt` | fn |  |
| 1479 | `macWorkDaddyAppPath` | fn |  |
| 1502 | `resolveApplyUpdateVbs` | fn |  |
| 1521 | `semverCompare` | fn | 简单 semver 比较：a > b → 1，a < b → -1，相等 → 0（忽略预发布后缀） |
| 1534 | `hardTimeout` | fn | 这里用独立定时器到点强制 destroy + reject，保证「检查更新」不会长时间挂着。返回取消函数。 |
| 1546 | `httpsGet` | fn | 带超时的 HTTPS GET（返回 statusCode + body + headers） |
| 1575 | `githubAuthHeaders` | fn |  |
| 1585 | `latestTagViaHtml` | fn | 这条路径不消耗 GitHub API 配额，是 API 被限流时的兜底检测手段（拿不到资产名与 SHA-256）。 |
| 1609 | `deterministicAssetURL` | fn | 用于 API 被限流、只剩「网页检测」时的下载兜底；URL 可用不代表有 SHA-256。 |
| 1616 | `selectUpdateAsset` | fn |  |
| 1624 | `validUpdateIdentity` | fn |  |
| 1632 | `updateTargetPath` | fn |  |
| 1638 | `shaFromReleasePage` | fn | 网页兜底专用：从 Release 页面正文取当前 profile 安装包的 SHA-256（不消耗 API 配额）。 |
| 1650 | `parseSha256` | fn | 多渠道发布只接受与安装包名称绑定的摘要，展示文案长度不影响校验。 |
| 1660 | `parseSha256Map` | fn | Gitee 镜像没有 asset.digest 字段，多资产发布必须在 notes 里逐文件给哈希。 |
| 1670 | `normalizeAssetSha256` | fn |  |
| 1675 | `expectedUpdateSha256` | fn |  |
| 1680 | `checkUpdate` | fn | 仅检查阶段允许刷新元数据，安装就绪状态只对原目标有效。 |
| 1693 | `checkUpdateOnce` | fn |  |
| 1771 | `applyCache` | const | 二次兜底：读上次成功缓存。只认同一仓库的缓存，避免换源后读到旧数据。 |
| 1840 | `checkUpstreamUpdate` | fn | 上游官方安装包不含本修改版补丁，装上去等于退回官方状态，因此这里只提示、不下载安装。 |
| 1876 | `readUpstreamCache` | const |  |
| 1924 | `checkUpdateBoth` | fn | 面板「检查更新」按钮与后台定时检查统一走这里，保证两个版本号一次刷新到位。 |
| 1932 | `versionCheckPayload` | fn | 「关于」页需要的版本汇总字段（两个版本号 + 任一有更新即 anyUpdate） |
| 1964 | `updateDownloadCandidates` | fn |  |
| 1970 | `updateDownloadChannel` | fn |  |
| 1982 | `invalidUpdateResponse` | fn |  |
| 1988 | `probeUpdateRoute` | fn | 每条线路共用一个截止时间，重定向不会延长测速。 |
| 1992 | `cancel` | const |  |
| 2005 | `visit` | fn |  |
| 2039 | `rankUpdateRoutes` | fn |  |
| 2060 | `preferFasterRoute` | fn |  |
| 2066 | `downloadUpdate` | fn |  |
| 2083 | `streamUpdateAsset` | fn | 单通道流式下载：跟随 302 但不覆写 updateState.dmgUrl（否则失败后无法回退其它候选） |
| 2089 | `fail` | const |  |
| 2100 | `armStall` | const |  |
| 2160 | `downloadUpdateInternal` | fn |  |
| 2216 | `tryCandidate` | const |  |
| 2287 | `sha256File` | fn | 计算文件 SHA-256 |
| 2291 | `inspectPackagedApp` | fn |  |
| 2308 | `packagedAppVersionError` | fn |  |
| 2322 | `validateUpdateArtifact` | fn | 和旧版残留文件都可能留下普通文件。hdiutil imageinfo 是 macOS UDIF 的确定性预检。 |
| 2374 | `apiHostForAccount` | fn |  |
| 2390 | `normTs` | fn | 时间戳归一化：秒/毫秒/字符串 → 毫秒；无效返回 null |
| 2398 | `httpJson` | fn | 带超时的 JSON 请求（返回解析后的 JSON；解析失败回退 {code,message}） |
| 2438 | `buildSeamlessAuthFile` | fn | （{account, auth, accounts, allAccounts}，与 lib.js switchTo 写回的格式一致） |
| 2505 | `scheduleOAuthStateCleanup` | fn |  |
| 2511 | `saveSeamlessAccount` | fn | 把无感登录采集到的账号写入 accounts/<uid>.info 备份（不触碰当前登录文件） |
| 2532 | `oauthPollOnce` | fn | 轮询一次授权结果：未完成返回 {done:false}；完成则入库并返回账号信息 |
| 2561 | `accData` | const |  |
| 2573 | `extractAppFromDmg` | fn | 从 dmg 中解出 WorkDaddy.app 到 UPDATE_DIR（挂载→拷贝→卸载），返回 app 目录 |
| 2622 | `applyUpdate` | fn | 由 Inno Setup 确认 WorkBuddy 已退出、替换文件并启动新版。 |
| 2633 | `applyUpdateOnce` | fn |  |
| 2659 | `markAttemptFailure` | const |  |
| 2668 | `markSpawnFailure` | const |  |
| 2782 | `rotateLogsIfNeeded` | fn | logWriteCount 声明在文件前部（模块初始化阶段也要能写日志，见那里的注释） |
| 2797 | `log` | fn |  |
| 2808 | `isLockPermissionError` | fn |  |
| 2812 | `reportDaemonLockFallback` | fn |  |
| 2822 | `isCurrentWindowsDaemonProcess` | fn |  |
| 2857 | `acquireDaemonLock` | fn | Windows 数据目录锁不可写时，使用同一台机器用户临时目录中的哈希锁继续保证单实例。 |
| 2914 | `releaseDaemonLock` | fn |  |
| 2933 | `alignOfficialAuthStore` | fn |  |
| 2968 | `scheduleBackup` | fn |  |
| 3076 | `settlePendingReloadInjection` | fn |  |
| 3088 | `armPendingReloadInjection` | fn |  |
| 3110 | `runPendingReloadInjection` | fn |  |
| 3137 | `findCdpEndpoint` | fn |  |
| 3146 | `ports` | const | 不会退化成「只看标题」的猜测，也就不会误连兄弟端。 |
| 3181 | `targetsBelongToProfile` | fn |  |
| 3201 | `isWorkBuddyCdpTarget` | fn |  |
| 3207 | `getPageTarget` | fn |  |
| 3213 | `cleanupForeignInjectedTargets` | fn |  |
| 3221 | `cleanupForeignInjectedTarget` | fn |  |
| 3230 | `finish` | const |  |
| 3275 | `cdpFocusDiagnostics` | fn |  |
| 3289 | `cdpMouseClick` | fn |  |
| 3313 | `cdpSend` | fn |  |
| 3327 | `settle` | const |  |
| 3354 | `cdpActivatePage` | fn | 激活页面（强制 lifecycle active + 置前），供 cdpSend 自动恢复与 devtools-proxy 保活复用 |
| 3355 | `raw` | const |  |
| 3367 | `connectCdp` | fn |  |
| 3454 | `waitForPageReadyThenDispatch` | fn |  |
| 3456 | `retry` | const |  |
| 3469 | `dispatchAutomationEvent` | fn |  |
| 3505 | `onCdpEvent` | fn |  |
| 3513 | `url` | const |  |
| 3603 | `resetClientDebugState` | fn |  |
| 3613 | `updateClientDebugState` | fn | clientRunning: true=进程在跑 / false=没跑 / null=未知（探测失败时不计数，避免误报） |
| 3635 | `safeClientRunning` | fn | __wbsClientDebugStateBlockEnd |
| 3664 | `lightClientRunning` | fn | 本函数只回答「在不在跑」。 |
| 3708 | `clientRunningRefreshDelay` | fn | 不提供 process，顶层读取会直接抛 ReferenceError。 |
| 3716 | `refreshClientRunning` | fn |  |
| 3738 | `startClientRunningMonitor` | fn | --probe-client-running 也会加载本文件，提前刷新会递归拉起探测子进程。 |
| 3749 | `clientRecoveryBlocked` | fn |  |
| 3757 | `quitForClientRecovery` | fn | 只用于 macOS 状态页恢复。取消退出、超时、进程状态未知均停止，不进入强杀路径。 |
| 3764 | `clientStandby` | fn |  |
| 3768 | `cdpLoop` | fn |  |
| 3806 | `ideSend` | fn |  |
| 3825 | `ideInjectPage` | fn |  |
| 3872 | `ideConnectPage` | fn |  |
| 3930 | `ideSyncScan` | fn |  |
| 3963 | `reloadIdeWorkbenchWindows` | fn | 会触发 clearHistoryIndexCache。reload 后 loadEventFired 处理器会自动补注入。 |
| 3981 | `restartWorkBuddyForAccountSwitch` | fn | 官方页面仍停留在旧账号。 |
| 4049 | `reloadWorkBuddyPage` | fn |  |
| 4051 | `withTimeout` | const |  |
| 4093 | `autoFocusSessionByTitle` | fn | 并自动展开折叠的分组；最长约 26s，找不到则静默放弃。 |
| 4216 | `queryWindowsWorkBuddyProcesses` | fn |  |
| 4230 | `resolveWorkBuddyBinary` | fn |  |
| 4233 | `tryFile` | const |  |
| 4245 | `psCmd` | const |  |
| 4274 | `addCandidate` | const |  |
| 4281 | `psQuote` | const |  |
| 4359 | `runCommand` | fn |  |
| 4366 | `finish` | const |  |
| 4390 | `restoreWorkBuddyWindow` | fn | Windows 的 WorkBuddy 可能记住“最小化到托盘”状态；重启后显式恢复主窗口，避免只看到托盘图标。 |
| 4445 | `restoreWorkBuddyWindowWhenReady` | fn |  |
| 4454 | `verifiedWindowsWorkBuddyProcesses` | fn |  |
| 4470 | `revalidateWindowsWorkBuddyProcess` | fn |  |
| 4487 | `linuxWorkBuddyPids` | fn |  |
| 4511 | `workBuddyRunning` | fn |  |
| 4528 | `waitForWorkBuddyExit` | fn |  |
| 4543 | `waitForWorkBuddyExitTolerant` | fn |  |
| 4556 | `gracefulWindowCandidates` | fn | 只排除由原生参数明确标识的无窗口辅助进程；识别不出主进程时维持原流程。 |
| 4568 | `quitWorkBuddy` | fn |  |
| 4614 | `detail` | const |  |
| 4646 | `findWorkDaddyApp` | fn | 探测 WorkDaddy.app 位置（macOS 专用：退出登录后打开它，由其 launcher 以 CDP 模式重启 WorkBuddy 并注入组件） |
| 4672 | `resolveLauncherHome` | fn |  |
| 4682 | `resolveLinuxLaunchTarget` | fn |  |
| 4697 | `relaunchWorkBuddy` | fn | 重新启动 WorkBuddy：macOS 优先走 WorkDaddy.app launcher；Windows 直接带 CDP 参数重启 exe |
| 4775 | `clickByText` | fn |  |
| 4821 | `findByText` | fn |  |
| 4850 | `CLAIM_TEXTS` | const | ================= 自动领取积分（轮询点击"立即领取"） ================= |
| 4856 | `claimDebugFile` | fn | 临时调试日志：把领取查找过程写到 /tmp，方便排查"明明有按钮却识别不到" |
| 4859 | `claimLog` | fn |  |
| 4867 | `sleep` | fn |  |
| 4872 | `waitPageLoaded` | fn | 等待页面加载完成（reload 后调用），超时返回 false |
| 4919 | `automationStateFile` | const |  |
| 4920 | `readAutomationState` | fn |  |
| 4923 | `writeAutomationState` | fn |  |
| 4929 | `automationAccountStatus` | fn |  |
| 4963 | `automationDeepLocatorExpression` | fn |  |
| 4978 | `first` | fn |  |
| 4983 | `choose` | fn |  |
| 4984 | `firstByAttribute` | fn |  |
| 4994 | `automationDomAction` | fn |  |
| 4995 | `assertActive` | const |  |
| 5008 | `read` | const |  |
| 5064 | `automationHttpRequest` | fn |  |
| 5087 | `automationPublicRun` | fn |  |
| 5095 | `automationPanelSetInputActive` | fn | 运行结束若运行前面板本是展开的，再走「点机器人按钮」同一条 setOpen(true) 恢复。全程可逆。 |
| 5110 | `automationPanelSetOpen` | fn |  |
| 5118 | `automationPanelIsOpen` | fn | 读当前面板是否展开（.wbs-panel 是否带 .show，且视觉可见） |
| 5127 | `automationClearStaleHideTag` | fn | daemon 重启/运行中断可能残留，页面会一直面板不可见）。无 tag 时是 no-op，不影响面板开合状态。 |
| 5140 | `automationMarkerProbeExpression` | fn | 返回值 { lastText, lastDone, rowCount } |
| 5155 | `automationNotifyToast` | fn |  |
| 5185 | `forceReleaseAccountSwitchGate` | fn | 强制释放陈旧闸门；返回是否真的释放了。 |
| 5193 | `clearStaleAccountSwitchGate` | fn | 占用超硬上限即视为上一轮异常退出（只在新调用者进来时惰性判定，不起定时器）。 |
| 5208 | `isAutoCopyJobSettled` | fn | 本地作业模型：status ∈ queued\|running\|done\|partial\|conflict\|error\|paused，没有完成 Promise。 |
| 5209 | `assertAutoCopySucceeded` | fn |  |
| 5215 | `recordAccountSyncResult` | fn |  |
| 5227 | `switchGateLog` | fn |  |
| 5234 | `assertAccountSwitchIdle` | fn |  |
| 5262 | `automationSwitchProgress` | fn |  |
| 5270 | `waitAutomationSyncBounded` | fn | 等入向同步「落定且成功」。被停止时立刻抛出（让上层走收尾），超时抛错而不是无限等。 |
| 5287 | `drainAutoCopyJobBounded` | fn | 停止后仍要等正在写盘的作业落定再释放账号锁 —— 提前释放会让「还原账号」与文件提交撞车。 |
| 5293 | `acquireAutomationAccountSwitch` | fn | 抢账号锁：忙碌时**有界等待**（上游是无限轮询），超时抛错。 |
| 5341 | `limitFailoverManualPublic` | fn |  |
| 5360 | `readLimitFailoverState` | fn |  |
| 5369 | `writeLimitFailoverState` | fn |  |
| 5380 | `limitFailoverAccounts` | fn | 全量账号（保证顺序）+ 已缓存的积分段（若该账号被查过积分）。 |
| 5394 | `orderCheckinAccounts` | fn | 未知到期时间排最后；到期时间相同保持原顺序（稳定排序，同上游 accountCreditCache.order 语义）。 |
| 5410 | `runCdpExpression` | fn |  |
| 5421 | `readLimitBanner` | fn |  |
| 5434 | `readStructuredError` | fn |  |
| 5438 | `readLiveModel` | fn |  |
| 5442 | `setLiveModel` | fn |  |
| 5446 | `readLastUserTaskText` | fn |  |
| 5454 | `readFailoverSnapshot` | fn |  |
| 5470 | `pickWorkbuddyDaemonClient` | fn |  |
| 5472 | `walk` | fn |  |
| 5509 | `cloudAgentCallExpression` | fn | 拼一次「渲染层调用 daemonClient[method](params)」的自包含表达式。 |
| 5524 | `cloudAgentCall` | fn | 调一次云侧能力，永不外抛 —— 失败以 `{ok:false,error}` 返回，便于上层分类。 |
| 5541 | `edgeSyncMappingDbPath` | fn |  |
| 5556 | `getEdgeSyncDb` | fn |  |
| 5569 | `readEdgeSyncRows` | fn |  |
| 5582 | `listLocalSessionIds` | fn | 本地仍存在的会话 id 集合（跨全部账号）——只有「本地已没了」的才算残留。 |
| 5608 | `probeCloudConversations` | fn |  |
| 5635 | `collectCloudGhosts` | fn |  |
| 5673 | `purgeCloudConversations` | fn |  |
| 5707 | `purgeCloudCopiesAfterLocalDelete` | fn |  |
| 5724 | `waitCloudClientReady` | fn | 切号会让页面整页 reload，React 树随之重建 —— 等 daemon 客户端重新挂上再动手。 |
| 5742 | `purgeCloudGhostsSwitching` | fn |  |
| 5751 | `switchBack` | const |  |
| 5792 | `limitReplyStartedExpression` | fn | 续跑是否已经"跑起来"：消息流里出现流式请求，或最后一条是 assistant。 |
| 5802 | `limitReplyStarted` | fn |  |
| 5807 | `taskHasFailoverStep` | fn | 找出启用中、且带 account.failoverContinue 步骤的任务（不写死 id，用户改名换 id 也能用）。 |
| 5814 | `findLimitFailoverTask` | fn |  |
| 5818 | `runningLimitFailoverRun` | fn |  |
| 5822 | `waitLimitVerdict` | fn |  |
| 5847 | `runLimitFailoverCore` | fn |  |
| 5878 | `hits` | const |  |
| 6167 | `buildLimitFailoverPorts` | fn |  |
| 6252 | `limitFailoverDesktopLogDir` | fn |  |
| 6261 | `writeAccountSwitchDesktopLog` | fn | 写桌面日志。**任何情况下都不抛**：日志写不出来不能影响切号本身。 |
| 6275 | `limitFailoverNotify` | fn |  |
| 6283 | `readLimitReplyIdle` | fn |  |
| 6287 | `limitFailoverAccountByUid` | fn |  |
| 6293 | `limitFailoverPrimaryUid` | fn |  |
| 6301 | `limitFailoverBlockedUntil` | fn | 两处一旦口径分叉，「选备选账号」与「等主账号窗口」就会各按各的时间走。 |
| 6307 | `limitFailoverLiveRole` | fn | 当前账号相对这次切号计划的状态：target(还在续跑账号) / primary(已经回到主账号) / other / unknown |
| 6316 | `cancelLimitFailoverSwitchBack` | fn |  |
| 6329 | `limitFailoverPlanCancelled` | fn |  |
| 6333 | `finishLimitFailoverSwitchBack` | fn |  |
| 6356 | `waitLimitFailoverChunks` | fn | 分片等待：期间随时可被「新一轮切号 / 手动切号 / 取消」打断 |
| 6371 | `runLimitFailoverSwitchBack` | fn |  |
| 6372 | `isCancelled` | const |  |
| 6373 | `elapsedMs` | const |  |
| 6374 | `stopIfUnsafe` | const |  |
| 6494 | `scheduleLimitFailoverSwitchBack` | fn |  |
| 6529 | `handleLimitFailoverOutcome` | fn | 注意 skip 不算「触发」，不写日志也不排切回。 |
| 6591 | `idleSwitchbackBusy` | fn | 此刻是否「不该抢账号」：任何任务在跑、切号在飞、切回计划待执行都算 |
| 6601 | `readSessionActivity` | fn |  |
| 6606 | `idleSwitchbackPublicState` | fn |  |
| 6639 | `runIdleSwitchBack` | fn | 真正执行一次「闲置切回」。切之前把所有前置条件再确认一遍（等待期间世界可能已经变了）。 |
| 6717 | `idleSwitchbackTick` | fn |  |
| 6776 | `startIdleSwitchbackTicker` | fn |  |
| 6788 | `automationSwitchAccount` | fn |  |
| 6847 | `readAutomationTurnState` | fn | ⚠️ hydration 不算「在飞」：历史还在加载时切号是安全的（v1.3.16 的教训）。 |
| 6854 | `waitForAutomationReplySettle` | fn | 等「当前会话没有在生成的回合」，最长 maxMs。ok:false 表示等满预算仍在生成。 |
| 6872 | `automationSwitchAccountWithSync` | fn | 行为与改动前完全一致 —— 闸门只加在「切完号要跑 steps」这一条路径上。 |
| 6885 | `runSwitch` | const | 会把其它运行的 DOM/发送步骤一起堵死（withInput 是模块级共享闸门）。 |
| 6908 | `automationRestoreAccountDeferring` | fn | 而硬切会掐死在跑的定时任务；代价不对等。 |
| 6920 | `automationAccountSwitchGuarded` | fn |  |
| 6942 | `automationNotificationNamespace` | fn |  |
| 6948 | `startAutomationRun` | fn |  |
| 6964 | `isCancelled` | const |  |
| 6967 | `appendRunLog` | const |  |
| 6982 | `panelPrepare` | const |  |
| 6994 | `withInput` | const |  |
| 7011 | `unconfirmedSendError` | const | ⚠️ 语义对齐 daemon.js 里那条既有政策：Do not retry an unconfirmed send. |
| 7021 | `readSession` | const | 必须保持原语义，否则会波及后面的「发送是否被受理」判定）。 |
| 7029 | `sessionAction` | const |  |
| 7037 | `openedUid` | const |  |
| 7068 | `accountUid` | const |  |
| 7164 | `completionReport` | const |  |
| 7191 | `publicAccounts` | const |  |
| 7192 | `publicCurrent` | const |  |
| 7195 | `sessionActionWithReceipt` | const | 定时任务核验台账把它当成 success 的凭据存起来（不改任何发送行为，只是旁路记录）。 |
| 7270 | `resumeAutomationAfterNavigation` | fn |  |
| 7281 | `todayStr` | fn |  |
| 7283 | `z` | const |  |
| 7287 | `loadCheckinCache` | fn |  |
| 7294 | `saveCheckinCache` | fn |  |
| 7319 | `accountBackupSignature` | fn | 备份文件的「指纹」（mtime+size）：文件换了，落盘的那份刷新时间就不再可信。 |
| 7328 | `loadTokenRefreshState` | fn |  |
| 7339 | `saveTokenRefreshState` | fn |  |
| 7353 | `persistedTokenRefreshState` | fn | 只有「备份文件未变」时，落盘的那份刷新时间才可信（否则宁可当没刷过）。 |
| 7359 | `rememberTokenRefreshSuccess` | fn |  |
| 7376 | `listAccountsWithRuntimeTokenCache` | fn |  |
| 7403 | `persistRefreshedAccount` | fn |  |
| 7425 | `refreshAccountBackupToken` | fn | 账号备份刷新：同 uid 复用在途任务，读 → 刷 → 按原信封加密写回。 |
| 7436 | `refreshAccountBackupTokenExecute` | fn |  |
| 7504 | `refreshAllAccountTokensOnPanelOpen` | fn |  |
| 7506 | `task` | const |  |
| 7512 | `worker` | const |  |
| 7545 | `isDefiniteAuthRefreshError` | fn | 刷新失败是否属于「服务端明确拒绝凭据」；网络/本地异常仅告警，不阻断切号。 |
| 7556 | `precheckTargetCredentialsBeforeSwitch` | fn |  |
| 7582 | `prepareLiveAuthBeforeSwitch` | fn | 切号前等在途刷新落盘，把当前实时登录态对齐备份，并预检目标账号凭据。 |
| 7601 | `dailyCheckin` | fn |  |
| 7650 | `claimDailyForUid` | fn |  |
| 7659 | `performAccountCheckin` | fn |  |
| 7707 | `injectWidget` | fn | 通过 CDP 把右下角组件注入到 WorkBuddy 渲染进程（幂等，可反复调用） |
| 7773 | `desc` | const |  |
| 7822 | `buildInjectScript` | fn |  |
| 7864 | `html` | fn |  |
| 7866 | `set` | method |  |
| 7869 | `set` | method |  |
| 7872 | `value` | method |  |
| 7923 | `waitForCdpReady` | fn | c. 都不成才把原始错误交出去，由 launcher 按自己的节奏继续重试。 |
| 7936 | `ideChannelMounted` | fn |  |
| 7943 | `injectWidgetManual` | fn |  |
| 7965 | `readCdpTargets` | fn |  |
| 7976 | `readLogTail` | fn |  |
| 7987 | `collectDiagnostics` | fn |  |
| 8012 | `writeDiagnosticsSnapshot` | fn |  |
| 8056 | `codeBuddyProfileOwnerIds` | fn | 认不出来的 owner 保留（可能是删掉的账号或旧安装留下的），宁可多算也不静默丢。 |
| 8066 | `codeBuddyForeignOwnerIds` | fn |  |
| 8077 | `assertCodeBuddySessionsIdle` | fn | 渲染层问不到。运行中的会话被改归属会丢正文，所以写入前必须先问一次。 |
| 8080 | `sessions` | const |  |
| 8086 | `sqliteRun` | fn |  |
| 8089 | `sqliteQuery` | fn |  |
| 8104 | `officialSlotOf` | fn | 本地时区槽位 `YYYY-MM-DDTHH:MM`（与 scheduled-send 的 localSlot 同格式）。 |
| 8105 | `pad` | const |  |
| 8122 | `readOfficialAutomations` | fn |  |
| 8133 | `items` | const |  |
| 8167 | `findOfficialSlotConflicts` | fn |  |
| 8196 | `sessionPayloadExists` | fn | 会话载荷确实存在，并逐级拒绝符号链接/普通文件后再创建缺失目录。 |
| 8215 | `createDirectoryNoFollow` | fn |  |
| 8238 | `repairMissingSessionWorkspaces` | fn |  |
| 8312 | `sessionRangeMs` | fn |  |
| 8329 | `copySessionFiles` | fn | workspace/sessions/<id>/ 产物目录留到第二阶段单独复制，避免单条会话堵死整条串行队列。 |
| 8333 | `copyOne` | const |  |
| 8359 | `onlyCopyable` | const | 要拦的只有 socket / FIFO / 字符设备 / 块设备这类**根本无法复制**的特殊文件。 |
| 8467 | `sessionBodyMtime` | fn |  |
| 8484 | `sessionContentMtime` | fn |  |
| 8488 | `visit` | const |  |
| 8522 | `directoryStats` | fn |  |
| 8551 | `measurePathBytes` | fn | 单条路径的体积：文件取 stat.size，目录递归求和。与 directoryStats 同口径（跳过符号链接）。 |
| 8562 | `sessionBucketPaths` | fn | 会话的全部本地路径，供体积统计与产物复制复用。 |
| 8588 | `sessionContentSize` | fn | 会话总体积 + 其中「产物目录」（workspace/sessions/<id>/）的体积。 |
| 8603 | `formatByteSize` | fn | 人类可读体积，用于日志与进度提示。 |
| 8614 | `autoCopySessionLabel` | fn | 会话展示名，用于进度条上「正在处理哪个会话」。 |
| 8634 | `sortAutoCopyPlanBySize` | fn |  |
| 8653 | `readCopyManifestCache` | fn |  |
| 8664 | `invalidateCopyManifestCache` | fn | 让缓存失效（写完清单后必须调，否则下一次排序还会拿到旧解析结果）。 |
| 8673 | `deriveCopyManifestFromCache` | fn |  |
| 8700 | `workspaceLinkMode` | fn | 读取 meta.autoCopy.workspaceLinkMode（'link' \| 'copy'），缺省为 link。 |
| 8711 | `detectWorkspaceLinkSupport` | fn | 一次性探测：当前卷是否支持硬链接。失败则本进程内永久回落复制。 |
| 8733 | `emptyWorkspaceCounters` | fn |  |
| 8741 | `transferWorkspaceTree` | fn |  |
| 8749 | `copyFileAt` | const |  |
| 8842 | `copySessionWorkspacePayload` | fn |  |
| 8864 | `outcome` | const |  |
| 8876 | `yieldAutoCopyToRenderer` | fn | reliable source of truth; choose the freshest on-disk snapshot first. |
| 8897 | `syncAutoCopyLineage` | fn | 不变量 I-1：全表 status='archived' 的行只允许属于主账号。 |
| 9031 | `changedSinceBaseline` | const | 若还让它拦在前面 return，内容判据永远走不到 —— 两条判据同时存在只会互相打架。 |
| 9055 | `forcedSource` | const | content 模式那两道闸门用的是另一个独立布尔 forcePinnedSource（见上）。 |
| 9067 | `trackPayload` | const |  |
| 9125 | `sleepMs` | const |  |
| 9236 | `autoCopyConflictSnapshot` | fn | 硬合会产出重复/错序的 tool_call 配对 —— 宁可让用户选一份，也不自动产出坏会话。 |
| 9282 | `listAutoCopyConflicts` | fn |  |
| 9295 | `dismissAutoCopyConflict` | fn | 只推进标尺、不碰会话内容 —— 这是「默认安全」的那一半：解掉自锁，数据一个字节都不动。 |
| 9309 | `preferAutoCopyConflict` | fn | 「以某个账号为准覆盖其余」——会丢数据，只在用户显式选择时调用。 |
| 9335 | `deleteSessionsCore` | fn | 删主账号的会话 → 向下级联，其他账号的同源副本一起删；删非主账号 → 只删本账号那一份。 |
| 9435 | `readNativeDeleteSweep` | fn |  |
| 9442 | `saveNativeDeleteSweep` | fn |  |
| 9455 | `pendingNativeDeletes` | fn | 水位线之后的待处理软删（只读，供进度展示与 sweep 使用） |
| 9462 | `sweepNativeSessionDeletes` | fn |  |
| 9534 | `readArchiveIsolation` | fn |  |
| 9541 | `saveArchiveIsolation` | fn |  |
| 9555 | `archiveIsolationEnabled` | fn |  |
| 9560 | `collectArchivedCopyState` | fn | 只读：全表 archived 活行 + 血缘登记索引（判定「这份副本在主账号那边还在不在」用） |
| 9576 | `members` | const |  |
| 9644 | `listArchivedCrossAccountCopies` | fn | 只读报告：主账号该留的 / 其他账号该清的 / 归类不明只上报的 |
| 9693 | `purgeLocalSessionCopyCore` | fn |  |
| 9725 | `purgeArchivedCrossAccountCopies` | fn |  |
| 9776 | `sweepArchivedCopies` | fn | 常驻拍子：只在「当前登录账号 ≠ 主账号」时删该账号名下的归档行（判定链见段首注释） |
| 9853 | `summarizeSessionImportErrors` | fn |  |
| 9863 | `archiveRelativePath` | fn |  |
| 9867 | `collectSessionArchiveFiles` | fn |  |
| 9870 | `collect` | const |  |
| 9910 | `ensureArchiveParentNoFollow` | fn |  |
| 9929 | `restoreSessionArchiveFiles` | fn |  |
| 9952 | `restoreStagedSessionArchiveFiles` | fn | from a JSON API payload or an unverified archive entry. |
| 9983 | `getSessionSyncCache` | fn |  |
| 10006 | `scheduleSessionSyncCacheSave` | fn | timer.unref() —— 缓存是尽力而为的，绝不允许它拖住 daemon 退出。 |
| 10022 | `isTaskSessionRecord` | fn |  |
| 10027 | `sqlPlaceholders` | fn |  |
| 10031 | `insertCopiedSession` | fn |  |
| 10061 | `createForkSession` | fn |  |
| 10101 | `prepareSessionExport` | fn |  |
| 10118 | `exportSessions` | fn |  |
| 10132 | `validImportedSessionUid` | fn |  |
| 10138 | `importSessions` | fn |  |
| 10142 | `importSessionArchives` | fn |  |
| 10190 | `adoptExistingCopyTarget` | fn |  |
| 10234 | `copySessionRecord` | fn |  |
| 10251 | `perform` | const |  |
| 10262 | `finishAutoDirty` | const |  |
| 10266 | `retain` | const |  |
| 10405 | `getSessionDirtyIndex` | fn |  |
| 10413 | `scheduleSessionDirtySave` | fn |  |
| 10430 | `markSessionDirty` | fn | 记一条脏标记；**只有真变化才置脏**（同一时刻的重复通知不写盘）。 |
| 10443 | `markSessionDirtyBaseline` | fn | renderer 建立基线（`body.ready`）。未建基线的账号一律 fail-open = 全当脏。 |
| 10448 | `clearSessionDirty` | fn | 清一条脏标记；`expectedAt` 不匹配就不清（**并发到来的新事件不许被旧的在飞清理抹掉**）。 |
| 10457 | `autoCopyDirtyFastpathEnabled` | fn | 批次 3 的开关：**默认关**（文件缺失 / 内容不是 {enabled:true} 都算关）。每次规划读一次。 |
| 10473 | `isAutoCopyRowCleanByDirty` | fn |  |
| 10478 | `lineageId` | const |  |
| 10487 | `buildAutoCopyPlan` | fn |  |
| 10570 | `isAutoCopyPausedError` | fn |  |
| 10577 | `beginRendererReloadPriority` | fn |  |
| 10592 | `hasPendingAutoCopyTo` | fn |  |
| 10601 | `pruneAutoCopyJobs` | fn |  |
| 10611 | `runAutoCopyQueue` | fn |  |
| 10644 | `autoCopyAfterAccountSwitch` | fn | 三个调用点统一走这里，别再各写一份（写散了必然漏）。 |
| 10711 | `enterSwitchFlowRunner` | fn | 进入一个切号流程；返回**幂等**的退出函数（重复调用不会把计数减成负）。 |
| 10740 | `setSwitchFlowPhase` | fn |  |
| 10746 | `terminal` | const |  |
| 10781 | `readSwitchFlowState` | fn | 读状态（惰性过期：终态留 TTL 供渲染层读到，过期即清）。 |
| 10793 | `requestSwitchFlowCancel` | fn | 「关闭弹窗」：置取消位 + 立刻请求中止复制（worker 在下个检查点收尾，不是硬停）。 |
| 10851 | `waitPreSyncSettled` | fn |  |
| 10905 | `preSyncBeforeSwitch` | fn |  |
| 11010 | `resolveSyncNowSources` | fn |  |
| 11011 | `all` | const |  |
| 11047 | `limitFailoverSyncWaitMs` | fn |  |
| 11082 | `openConversationById` | fn |  |
| 11106 | `fastExpr` | const |  |
| 11191 | `sidebarProbe` | const |  |
| 11361 | `prepareFailoverContinuation` | fn |  |
| 11367 | `degrade` | const |  |
| 11469 | `startAutoCopyJob` | fn |  |
| 11542 | `run` | const |  |
| 11550 | `finishPaused` | const | 任务（复制本身幂等：已完成的行按 mapping 判 skipped），重跑等于只搬剩下的。 |
| 11834 | `activeAutoCopyJob` | fn |  |
| 11847 | `publicAutoCopyJob` | fn |  |
| 11932 | `publicSpaceScanJob` | fn |  |
| 11956 | `buildSpaceScanResolvers` | fn |  |
| 12002 | `readSpaceScanCache` | fn | 读缓存：面板打开时先用旧结果秒出，再决定要不要重扫。 |
| 12014 | `startSpaceScanJob` | fn |  |
| 12104 | `isValidSessionId` | fn |  |
| 12113 | `matchedSessionIds` | fn |  |
| 12118 | `resolveManagedSessionTarget` | fn |  |
| 12131 | `isManagedDirectoryNoFollow` | fn |  |
| 12155 | `removeSessionAppCache` | fn | app/sessions.json 是共享窗口缓存，只移除所选会话的条目，不删除整个文件或 app 目录。 |
| 12189 | `deleteSessionFiles` | fn | tasks/<id>/、file-history/<id>/、artifact-index/<id>.json（全部按会话 id 精确删除，不可恢复） |
| 12195 | `delOne` | const |  |
| 12239 | `json` | fn |  |
| 12270 | `isAllowedApiOrigin` | fn |  |
| 12290 | `hasApiToken` | fn |  |
| 12297 | `isApiRequestAuthorized` | fn |  |
| 12306 | `isAllowedDevtoolsOrigin` | fn |  |
| 12346 | `readBody` | fn |  |
| 12351 | `ignoreLateError` | const |  |
| 12352 | `cleanup` | const |  |
| 12362 | `finish` | const |  |
| 12368 | `fail` | fn |  |
| 12374 | `onData` | fn |  |
| 12387 | `onEnd` | fn |  |
| 12398 | `onError` | fn |  |
| 12401 | `onIncomplete` | fn |  |
| 12433 | `workbuddySettingsPath` | fn |  |
| 12437 | `readWorkbuddySettings` | fn |  |
| 12445 | `writeWorkbuddySettings` | fn |  |
| 12451 | `buildAskRuleBlock` | fn |  |
| 12456 | `stripAskRule` | fn | 从 customPrompt 中移除 wbs 规则段（保留用户其它内容） |
| 12466 | `getAskModeState` | fn |  |
| 12468 | `customPrompt` | const |  |
| 12481 | `setAskMode` | fn |  |
| 12496 | `refreshAskModeIfEnabled` | fn | 启动时调用：如已启用决策弹窗，把旧的 ASK_MODE_RULE 替换为最新版本（用 ASK_MODE_TAG_START/END 精确识别） |
| 12538 | `buildZhReasoningBlock` | fn |  |
| 12543 | `stripZhReasoning` | fn | 从 customPrompt 中移除中文思考段（保留用户其它内容与决策弹窗段） |
| 12553 | `getZhReasoningState` | fn |  |
| 12555 | `customPrompt` | const |  |
| 12571 | `setZhReasoning` | fn |  |
| 12591 | `refreshZhReasoningIfEnabled` | fn | 启动时调用：如已启用中文思考，把旧的规则段替换为最新版本（用标记精确识别） |
| 12616 | `readNoDisturbState` | fn |  |
| 12619 | `state` | const |  |
| 12641 | `readNoDisturbApplied` | fn |  |
| 12645 | `hasAll` | const |  |
| 12660 | `removeListItems` | fn |  |
| 12666 | `ensureSandboxObj` | fn |  |
| 12675 | `applyNoDisturbSwitch` | fn |  |
| 12679 | `recordAndMerge` | const | 关闭：仅回滚「本次新增」，绝不删除用户原有项。 |
| 12685 | `rollback` | const |  |
| 12733 | `setNoDisturbSwitch` | fn | 读-改-写（整文件原子替换），并维护 wbs.noDisturb.state |
| 12748 | `noDisturbAudit` | fn |  |
| 12783 | `acAppConfigPath` | fn |  |
| 12786 | `readAppConfig` | fn |  |
| 12794 | `writeAppConfig` | fn | 原子写 app-config.json：目录自动创建、0644、临时文件 + rename，写后由调用方读回校验 |
| 12799 | `acBlock` | fn |  |
| 12806 | `stripACBlocks` | fn |  |
| 12812 | `applyACBlock` | fn | 开启=追加（幂等：先剥离再追加，最终只保留一个最新 v1 块）；关闭=剥离 |
| 12818 | `acCustomPromptPresent` | fn |  |
| 12823 | `readAutoContinueState` | fn |  |
| 12838 | `setAutoContinue` | fn | 开启：先写 app-config（指令块），再持久化开关状态；关闭：先删除指令块，再持久化关闭状态 |
| 12855 | `refreshAutoContinueIfEnabled` | fn | 启动时调用：开关开启但指令块缺失/被外部改写 → 补写最新 v1 块；失败仅记录脱敏错误 |
| 12869 | `acDispatchEnter` | fn | 且内容非空时 Slate 自动隐藏占位符（解决 execCommand 模拟输入导致的占位符重叠/事件不生效）。 |
| 12886 | `acSendCurrentInput` | fn | 通过 CDP 直接发送「当前输入框已有内容」：仅聚焦 + 真实 Enter（不写入任何文字） |
| 12906 | `sessBuild` | fn |  |
| 12914 | `readSessionState` | fn |  |
| 12916 | `ns` | const |  |
| 12917 | `st` | const |  |
| 12949 | `writeSessionState` | fn |  |
| 12951 | `prior` | const |  |
| 12960 | `setSessionSwitch` | fn |  |
| 12968 | `addQuickPhrase` | fn |  |
| 12980 | `updateQuickPhrase` | fn |  |
| 12990 | `deleteQuickPhrases` | fn |  |
| 12999 | `reorderQuickPhrases` | fn | 任一不满足直接抛错 ⇒ 面板刷新后重试，避免「顺序被半截写入」把短语弄丢。 |
| 13017 | `insertQuickPhraseIntoComposer` | fn | 「替换并发送」语义 —— 用户可以先插入再自己改，不会误发。 |
| 13025 | `normalizeQuickPhraseIds` | fn |  |
| 13037 | `exportQuickPhrases` | fn |  |
| 13053 | `importQuickPhrases` | fn |  |
| 13078 | `acSendPhrase` | fn | 通过 CDP 发送指定短语：聚焦 composer → 全选 → 真实输入短语 → 真实 Enter（replace 式发送，多行短语按段落插入） |
| 13087 | `selectAutomationModelById` | fn |  |
| 13100 | `confirmAutomationModel` | fn |  |
| 13108 | `restoreAutomationNewTaskPreference` | fn |  |
| 13116 | `automationAgentSurfaceExpression` | fn |  |
| 13118 | `visible` | fn |  |
| 13119 | `isNewTask` | fn |  |
| 13120 | `composerText` | fn |  |
| 13147 | `readAutomationAgentSurface` | fn |  |
| 13155 | `ensureAutomationNewTask` | fn |  |
| 13215 | `openNewAutomationAgentTask` | fn |  |
| 13234 | `checkIdentityOnConnect` | fn |  |
| 13248 | `currentAccountWithPageCheck` | fn | 本地唯一配置决定面板当前项。页面只做交叉检查，不能把本地结果算作页面核实成功。 |
| 13250 | `switching` | const |  |
| 13254 | `finish` | fn |  |
| 13312 | `currentAccount` | fn |  |
| 13318 | `a` | const |  |
| 13347 | `readAccountHealth` | fn |  |
| 13355 | `writeAccountHealth` | fn |  |
| 13371 | `recordAccountHealth` | fn |  |
| 13397 | `clearFailedCheckinCache` | fn |  |
| 13418 | `recoverAccountHealthAfterReauth` | fn |  |
| 13446 | `healthCheckinRecord` | fn |  |
| 13455 | `healthCheckinCache` | fn | 同上，但一次性过滤整张签到缓存（供 /api/accounts 复用同一份口径）。 |
| 13471 | `mergeLiveHealth` | fn |  |
| 13491 | `accountHealthRecords` | fn | 它只保留「今天签到成功」的记录，签到失败的 401 会被投影成 null，健康判据就断了。 |
| 13500 | `accountHealthBadges` | fn | 返回 `{ uid: 健康视图 }`。statusOnly=true 时去掉 uid 明细，只给状态接口用。 |
| 13517 | `groupAccountHealth` | fn | 按 state 分组 + 计数（`/api/account-health` 与面板概览用）。 |
| 13536 | `accountHealthSummary` | fn | 把健康视图投影成 /api/status 要的紧凑形状（**不带 uid 明细**）。 |
| 13552 | `sweepAccountHealth` | fn |  |
| 13571 | `buildFailoverHealthFilter` | fn |  |
| 13599 | `accountHealthUidOf` | fn | A8 端点的入参校验（与其他路由同一条 uid 口径）。 |
| 13609 | `accountHealthEcho` | fn |  |
| 13622 | `accountBackupFile` | fn |  |
| 13654 | `gatewayStatus` | fn |  |
| 13662 | `accountPool` | const | missing = 本仓有但池里没有（用户加的账号没进池）；stale = 池里有但本仓已删。 |
| 13708 | `gatewayCollectAccounts` | fn | 读本仓已登录的账号并解密（**复用 lib.js 的 [wd-compat] 解密器**，不另写一份帧格式）。 |
| 13717 | `auth` | const |  |
| 13718 | `account` | const |  |
| 13749 | `gatewaySyncAccounts` | fn |  |
| 13766 | `key` | const | 只在真的变了才写盘：本函数挂在每次账号备份之后，高频调用，无变化时不该碰磁盘。 |
| 13774 | `uidOf` | const |  |
| 13789 | `gatewaySyncAccountsQuiet` | fn | 同步后需要时给面板/日志一句话（安静版：只在真有变化时返回字符串）。 |
| 13804 | `gatewayProbeHealth` | fn | 探活（/healthz 免鉴权）。null = 不可达。 |
| 13823 | `gatewayFetchModels` | fn |  |
| 13855 | `sameGatewayOrigin` | fn |  |
| 13868 | `findGatewayModelEntry` | fn |  |
| 13880 | `readWorkbuddyModels` | fn |  |
| 13893 | `gatewayModelsOverview` | fn |  |
| 13931 | `by` | const |  |
| 13941 | `gatewayInstall` | fn | 下载 → SHA-256 校验 → 解压 → 凭证桥 → 生成 config。任一环节失败都不留半成品可用状态。 |
| 13943 | `task` | const |  |
| 14087 | `gatewayReadEnabled` | fn | 「用户是否启用」是 WorkDaddy 侧意图，与「装没装」分开记（沿用免打扰开关的记法）。 |
| 14094 | `gatewaySetEnabled` | fn |  |
| 14107 | `gatewayStart` | fn | 启动网关子进程（stdio 用 ['ignore','pipe','pipe']：本环境给子进程建 stdin 管道会 EBUSY）。 |
| 14141 | `gatewayStop` | fn |  |
| 14168 | `gatewayHealthSnapshot` | fn |  |
| 14179 | `normalizeGatewayHealth` | fn | 把 /healthz 原始结果规范成面板要用的形状。 |
| 14195 | `gatewayPoolSnapshot` | fn |  |
| 14197 | `accounts` | const |  |
| 14199 | `tu` | const |  |
| 14221 | `realmTotals` | const |  |
| 14235 | `gatewayFetchJson` | fn | 带鉴权地打网关自己的 HTTP 接口（本仓持有 api_key，前端不必知道它）。 |
| 14260 | `gatewayFindPidByPort` | fn |  |
| 14275 | `gatewayLogTail` | fn | 读网关日志尾部（面板排障用；只读最后 N 行，不整份加载）。 |
| 14297 | `refreshGatewayIfEnabled` | fn |  |
| 14336 | `tunnelPaths` | fn |  |
| 14346 | `tunnelReadEnabled` | fn |  |
| 14353 | `tunnelSetEnabled` | fn |  |
| 14363 | `tunnelConfigInfo` | fn | 从 frpc.toml 取 admin API 口子与远端映射（配置是用户可改的，所以每次都读盘，不缓存）。 |
| 14367 | `num` | const |  |
| 14368 | `str` | const |  |
| 14384 | `tunnelProbe` | fn |  |
| 14418 | `tunnelStatus` | fn |  |
| 14425 | `proxies` | const |  |
| 14449 | `tunnelStart` | fn | 启动隧道子进程（stdio 用 ['ignore','pipe','pipe']：本环境给子进程建 stdin 管道会 EBUSY）。 |
| 14491 | `tunnelScheduleRestart` | fn | 退避重拉：3s 起，每次 ×1.6，封顶 60s；连续 20 次仍失败就停手等人工。 |
| 14516 | `tunnelStop` | fn |  |
| 14546 | `tunnelLogTail` | fn | 读隧道日志尾部（面板排障用）。 |
| 14566 | `refreshTunnelIfEnabled` | fn | 启动时：用户启用过就自动拉起（与网关 autoStart 同模式；未安装则静默跳过）。 |
| 14603 | `stashDir` | fn | ================= 暂存提示词（stash）辅助 ================= |
| 14608 | `safeKey` | fn | 与 /api/stash 写入时相同的 key 生成规则：safe(uid) + '__' + safe(conversationId) |
| 14613 | `listStashRecords` | fn | 扫描 stash 目录，返回全部暂存记录（按 savedAt 倒序）及 uid -> nickname 映射 |
| 14640 | `stashFilePath` | fn | key 文件名校验：替换非法字符但不截断（key 本身由 safe() 逐段限制长度，可能超过 80 字符） |
| 14646 | `stashRecordByKey` | fn |  |
| 14653 | `fetchConvNames` | fn | 通过 CDP 抓取侧边栏会话列表，返回 conversationId -> 会话名 映射（用于筛选下拉展示会话名而非 id） |
| 14681 | `deleteStashRecord` | fn | 删除单条暂存记录（删文件 + 同步 stash-index.json） |
| 14704 | `buildBusyExpr` | fn |  |
| 14715 | `visibleIn` | fn | 误判空闲会在回复中输入，正文/图片回填容易失败，这是原设计刻意保守的原因。 |
| 14742 | `waitAiIdle` | fn | 等待 AI 空闲；超时返回 false |
| 14753 | `busy` | const |  |
| 14784 | `resolveUsageBoardPython` | fn | 解析可用的 python：环境变量 → 托管 venv → 托管 base（版本目录）→ PATH 兜底。 |
| 14806 | `latestUsageBoardHtml` | fn | usage-board 目录里最新一份看板 HTML 文件名；没有则返回 null。 |
| 14817 | `latestUsageUnifiedHtml` | fn | 统一用量看板的产物：unified-board-<stamp>.html。 |
| 14831 | `creditUsageQuery` | fn |  |
| 14839 | `readUsageStatusJson` | fn |  |
| 14844 | `runUsageStatusExtractor` | fn | 跑一次第三方抽取器（只为补充指标）。失败/超时都只返回 ok:false，绝不抛。 |
| 14850 | `done` | const |  |
| 14872 | `builtinAssetsDir` | fn |  |
| 14888 | `builtinWallpaperSource` | fn |  |
| 14897 | `initBuiltinAssets` | fn |  |
| 15132 | `listThemes` | fn | 主题列表（内置 + 用户自定义；自定义文件与内置同名时以文件为准，不重复列出） |
| 15159 | `getTheme` | fn | 取主题完整定义（含 colors）。优先读 themes/ 目录的自定义文件（可覆盖内置同名主题），否则回退内置 |
| 15192 | `releaseThemeByCdp` | fn | 原生外观归 WorkBuddy 管理。切号不迁移偏好；重连只恢复已开启的插件样式。 |
| 15198 | `restoreSavedTheme` | fn |  |
| 15234 | `loadThemePatches` | fn |  |
| 15250 | `themeExtrasCss` | fn | 主题附加样式：从 theme-patches.js 热加载，不硬编码在此 |
| 15262 | `loadThemeVars` | fn |  |
| 15278 | `themeVarsCss` | fn | 生成变量别名 CSS：isDark 时 darkOnly 条目加 html[data-theme="dark"] 前缀；浅色主题跳过 darkOnly 条目 |
| 15282 | `declOf` | const |  |
| 15293 | `lead` | const |  |
| 15301 | `readBackgroundBlur` | fn |  |
| 15313 | `themeMetaFile` | fn | 主题元数据文件位置：兼容 themes/<id>.json 与 themes/<id>/theme.json。 |
| 15322 | `streamVideoBodyToFile` | fn | 流式落盘视频上传，保留文件头用于格式嗅探。 |
| 15326 | `finish` | const |  |
| 15359 | `applyVideoWallpaperByCdp` | fn | 把视频层装入渲染进程；key 未变时复用已加载的 blob。 |
| 15383 | `disposeVideoWallpaperByCdp` | fn | 摘掉视频层（切回图片壁纸 / 移除视频 / 关闭接管）。 |
| 15395 | `writeThemeVideoMeta` | fn |  |
| 15404 | `handleThemeVideoUpload` | fn |  |
| 15442 | `handleThemeVideoDelete` | fn |  |
| 15461 | `applyThemeByCdp` | fn |  |
| 15470 | `colors` | const |  |
| 15587 | `captureView` | fn |  |
| 15589 | `field` | fn |  |
| 15592 | `attr` | fn |  |
| 15706 | `clearComposerByCdp` | fn |  |
| 15759 | `fnv1a32` | fn |  |
| 15776 | `composerDraftHash` | fn |  |
| 15793 | `composerDraftExpr` | fn |  |
| 15829 | `codeBuddySubmitExpr` | fn |  |
| 15858 | `composerDraftConsumed` | fn |  |
| 15889 | `composerSendExpr` | const |  |
| 15893 | `fiberOf` | fn |  |
| 15901 | `isStore` | fn |  |
| 15958 | `sendStashToComposer` | fn |  |
| 15964 | `guardedSend` | const |  |
| 15967 | `allItems` | const |  |
| 15976 | `s` | const |  |
| 16129 | `countBlocks` | const |  |
| 16139 | `pasteAndVerify` | const | 通用「合成 paste 后轮询验证 contentblock 增加」 |
| 16185 | `name` | const |  |
| 16201 | `disp` | const |  |
| 16233 | `visible` | fn |  |
| 16306 | `probeSendButton` | const | React may need more than one frame to enable the official send button. |
| 16320 | `readDraft` | const |  |
| 16328 | `draftConsumed` | const |  |
| 16331 | `awaitDraftConsumed` | const | 点击 / 接口调用之后统一的「草稿被吃掉了吗」等待（两条路径共用同一个判据）。 |
| 16442 | `fetchResource` | fn |  |
| 16476 | `data` | const |  |
| 16479 | `accounts` | const |  |
| 16511 | `fetchEnterpriseResource` | fn |  |
| 16557 | `robustFetchEnterpriseResource` | fn |  |
| 16580 | `resolveEnterpriseId` | fn |  |
| 16608 | `retryDelay` | const |  |
| 16612 | `robustFetchResource` | fn | 重试耗尽仍失败才抛出，由上层按现有错误路径处理。 |
| 16645 | `fetchCredits` | fn |  |
| 16704 | `refreshCreditRotationAccounts` | fn |  |
| 16731 | `rememberCreditRotation` | fn |  |
| 16743 | `cachedCreditRotationAccounts` | fn |  |
| 16755 | `listDailyUsage` | fn |  |
| 16761 | `syncCurrentCreditUsage` | fn |  |
| 16764 | `task` | const |  |
| 16810 | `exportSecretKey` | fn |  |
| 16814 | `decryptLegacyExport` | fn |  |
| 16832 | `activateAccountForGrowth` | fn |  |
| 16868 | `handleApiRoute` | fn |  |
| 17200 | `currentHealth` | const |  |
| 17963 | `buildContextTiers` | const | 面板自己的 6 档预设不受影响（那是我们自己的下拉，不读这个数组）。 |
| 18185 | `uid` | const |  |
| 18248 | `d` | const |  |
| 18322 | `html` | const |  |
| 18693 | `uid` | const |  |
| 18847 | `dayOf` | const | 积分窗口与 token 窗口取同一个区间：分子分母同区间，否则 credit/1k 会被拉偏。 |
| 18904 | `finish` | const |  |
| 18981 | `pad` | const |  |
| 18989 | `prune` | const |  |
| 19182 | `worker` | const |  |
| 19219 | `uid` | const |  |
| 19886 | `probeModelEndpoint` | fn | 2xx/3xx/401/403/400/405 视为端点真实命中并立即返回；404/5xx/网络错误则继续尝试下一个候选。 |
| 20250 | `run` | const |  |
| 20501 | `targetUid` | const |  |
| 20530 | `targetUid` | const |  |
| 20881 | `id` | const |  |
| 21172 | `uid` | const |  |
| 21173 | `conv` | const |  |
| 21174 | `safe` | const |  |
| 21180 | `items` | const |  |
| 21243 | `key` | const |  |
| 21256 | `key` | const |  |
| 21271 | `key` | const |  |
| 21328 | `uid` | const |  |
| 21557 | `handleApi` | fn |  |
| 21558 | `failure` | const |  |
| 21589 | `stopCaffeinate` | fn |  |
| 21609 | `stopUserActivity` | fn | 停止防锁屏：清除续期定时器并杀掉 -u 进程（UserIsActive 断言随之释放） |
| 21617 | `startUserActivityLoop` | fn | 无需辅助功能权限（-u 走系统 IOKit 用户活动断言）。 |
| 21620 | `tick` | const |  |
| 21632 | `startCaffeinate` | fn |  |
| 21663 | `applySleepMode` | fn |  |
| 21692 | `sleepNow` | fn |  |
| 21713 | `restoreSleepMode` | fn |  |
| 21724 | `startServer` | fn |  |
| 21909 | `cleanup` | const |  |
| 21926 | `tryListen` | const |  |
| 22026 | `cleanupClientTmpOnce` | fn | 上游没有回收机制 ⇒ 这里启动跑一次 + 每 24h 一次，只删超过 7 天的条目。 |
| 22078 | `runAutomationSchedules` | fn |  |

## scripts/inject.js  （26305 行 / 1111 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 18 | `createUsageActivity` | fn | Activity signals contain no key, text, target or pointer coordinates. |
| 21 | `notify` | fn |  |
| 37 | `destroy` | method |  |
| 47 | `createBuildLifecycle` | fn |  |
| 51 | `registerDisposer` | fn |  |
| 61 | `destroy` | fn |  |
| 74 | `alive` | method |  |
| 79 | `createBrandClickAction` | fn | 单击与五连击共享一个等待窗口，避免打开官网打断调试手势。 |
| 82 | `click` | method |  |
| 94 | `destroy` | method |  |
| 105 | `preserveNativePanelMount` | fn | 会话区的变更不应触发整篇文档扫描。 |
| 111 | `restore` | fn |  |
| 122 | `dispose` | fn |  |
| 137 | `createFabAppearance` | fn |  |
| 146 | `apply` | fn |  |
| 149 | `get` | method |  |
| 150 | `set` | method |  |
| 160 | `createFabQuietMode` | fn | 机器人闲置吸边：只监听指针位置，不拦截 WorkBuddy 事件；由 build lifecycle 清理。 |
| 172 | `geometry` | fn | 用未变换的尺寸计算，避免旋转/过渡中的包围盒让靠近区域来回跳动。 |
| 180 | `cancel` | fn |  |
| 184 | `wake` | fn |  |
| 221 | `isEnabled` | method |  |
| 222 | `setEnabled` | method |  |
| 227 | `destroy` | method |  |
| 234 | `classifySessionHealth` | fn | another prompt automatically when a provider stops without an explicit error. |
| 258 | `classifyAutoContinueReply` | fn | explicit error or visibly truncated reply should cause an automatic follow-up. |
| 285 | `normalizeAutoContinueError` | fn |  |
| 289 | `numberValue` | fn |  |
| 333 | `classifyAutoContinueError` | fn |  |
| 347 | `classifyAutoContinueControllerSnapshot` | fn | 空闲后仍未 complete 的助手消息才是结构化的“回复中断”证据。 |
| 368 | `autoContinueMessageText` | fn |  |
| 375 | `autoContinueControllerCompleted` | fn |  |
| 384 | `controllerAutoContinueDecision` | fn | 挡在门外，功能对这类会话彻底失效。判定与绑定必须共用同一份映射。 |
| 404 | `selectAutoContinueAssistant` | fn |  |
| 427 | `normalizeQueueText` | fn |  |
| 441 | `parseComposerContentBlock` | fn |  |
| 453 | `composerBlocksFromTree` | fn | separately from querySelectorAll loses that order when quotes are interleaved. |
| 456 | `appendText` | fn |  |
| 464 | `collect` | fn |  |
| 497 | `composerTextFromTree` | fn |  |
| 503 | `selectionQuoteMeta` | fn |  |
| 514 | `contentItemToBlock` | fn |  |
| 531 | `contentToBlocks` | fn | quotes keep their serializable metadata so the official editor can restore the tag. |
| 563 | `isStashQueueItem` | fn | forbidden because ordinary prompts commonly contain a stashed prompt. |
| 576 | `stashContentSignature` | fn |  |
| 584 | `stashContentMatches` | fn |  |
| 614 | `classifyNoDisturbApprovalCandidate` | fn | Keep this deliberately narrow: a generic "确认" button must never qualify. |
| 628 | `isSessionMonitorInProgress` | fn |  |
| 640 | `isSessionMonitorInterrupted` | fn | 同样不会绑定。 |
| 662 | `normalizeSessionMonitorStatus` | fn |  |
| 666 | `sessionMonitorLifecycleAction` | fn |  |
| 676 | `normalizeSessionMonitorResourceRecord` | fn | stale working field cannot mask a newer completed protocol status. |
| 720 | `subscribeSessionMonitorResource` | fn |  |
| 723 | `recordsFromPayload` | fn |  |
| 754 | `createSessionDirtyTracker` | fn | ids and event names, never message text or session contents. |
| 760 | `signature` | fn |  |
| 772 | `flush` | fn |  |
| 778 | `queue` | fn |  |
| 785 | `observe` | fn |  |
| 798 | `baseline` | fn |  |
| 806 | `destroy` | fn |  |
| 818 | `createSessionMonitorRegistry` | fn | surface and must not turn conversation activity into a local log file. |
| 824 | `ensure` | fn |  |
| 842 | `update` | fn |  |
| 853 | `append` | fn |  |
| 866 | `remove` | fn |  |
| 874 | `clear` | fn |  |
| 878 | `list` | fn |  |
| 888 | `conversationMessagesToMarkdown` | fn | 不搬上游那 30 个宿主函数（本地没有 wbs-session-usage-* 模块，见 reports/1.2.7 §3.2 R2/R4）。 |
| 890 | `roleOf` | fn |  |
| 896 | `blocksToMarkdown` | fn |  |
| 898 | `visit` | fn |  |
| 2046 | `wbsSystemLanguage` | fn |  |
| 2050 | `wbsNormalizeLanguage` | fn |  |
| 2055 | `escapeRegExp` | fn |  |
| 2056 | `wbsI18nBuildMatchers` | fn |  |
| 2093 | `wbsTranslateString` | fn |  |
| 2149 | `wbsAutoHiddenInList` | fn |  |
| 2153 | `wbsIsBuiltinAutomation` | fn |  |
| 2163 | `wbsBuiltinAutomationText` | fn |  |
| 2223 | `wbsAutomationText` | fn |  |
| 2228 | `wbsAutomationEditedText` | fn |  |
| 2250 | `wbsErrGate` | fn |  |
| 2269 | `wbsReportErr` | fn |  |
| 2313 | `wbsClientVersion` | fn |  |
| 2453 | `isIdentityExpired` | fn | 今日签到状态展示：账号卡片底部与积分余额并列显示 |
| 2470 | `accountHealthLocked` | fn | 那个看 tokenExpiresAt / 签到 401，这个看 daemon 下发的账号健康视图）。 |
| 2475 | `esc` | fn |  |
| 2476 | `escAttr` | fn |  |
| 2480 | `summarizeCreditDays` | fn | 同一天可能由多个账号的额度凑成 —— 分桶时保留逐账号明细，悬浮时才能看出归属。 |
| 2482 | `add` | fn |  |
| 2515 | `creditOpacity` | fn |  |
| 2524 | `createAvatarLibrary` | fn |  |
| 2526 | `validImage` | fn |  |
| 2542 | `snapshot` | fn |  |
| 2543 | `commit` | fn |  |
| 2550 | `select` | method |  |
| 2554 | `add` | method |  |
| 2561 | `remove` | method |  |
| 2570 | `resolveAvatarChoice` | fn |  |
| 2576 | `checkinHtml` | fn |  |
| 2597 | `isGrowthActiveToday` | fn |  |
| 2603 | `activityStreakHtml` | fn |  |
| 2614 | `isKnownActivityStreak` | fn |  |
| 2618 | `el` | fn |  |
| 2625 | `maskPhone` | fn |  |
| 2631 | `fmtTime` | fn |  |
| 2641 | `initial` | fn |  |
| 2647 | `api` | fn |  |
| 2676 | `collectAll` | fn | 调试：递归收集所有元素（含 shadowRoot 与同域 iframe），用于抓取输入框内容 |
| 2690 | `allElements` | fn |  |
| 2703 | `captureComposer` | fn | 调试：抓取 WorkBuddy 输入框当前内容（文字/图片/附件/连接器/skill） |
| 2762 | `findComposer` | fn |  |
| 2772 | `findComposerRaw` | fn |  |
| 2819 | `composerHasContent` | fn | composerTextFromTree 跳过这两类装饰子树。 |
| 2827 | `getComposerContent` | fn | 干净地抓取输入框内容：只取 Slate 节点（不受页面装饰干扰） |
| 2843 | `getConversationId` | fn | 尽量拿到当前会话 id（URL / 当前布局选中会话 / 标题兜底） |
| 2858 | `build` | fn |  |
| 2864 | `mountPersistentOverlay` | fn |  |
| 2872 | `send` | method |  |
| 2893 | `removeTimer` | fn |  |
| 2897 | `setBuildTimeout` | fn |  |
| 2905 | `setBuildInterval` | fn |  |
| 2912 | `requestBuildFrame` | fn |  |
| 2921 | `listen` | fn |  |
| 2928 | `toast` | fn |  |
| 2932 | `receiveToast` | fn |  |
| 2966 | `switchFlowAccountLabel` | fn |  |
| 2974 | `switchFlowMaskEl` | fn |  |
| 2976 | `buildSwitchFlowMask` | fn |  |
| 3009 | `copyProgressNote` | fn |  |
| 3021 | `renderSwitchFlow` | fn |  |
| 3103 | `cancelSwitchFlow` | fn |  |
| 3129 | `scheduleSwitchFlowPoll` | fn |  |
| 3134 | `pollSwitchFlow` | fn |  |
| 3174 | `isVisibleHealthNode` | fn |  |
| 3182 | `findBlockingPrompt` | fn |  |
| 3211 | `findSessionError` | fn |  |
| 3231 | `readAssistantHealth` | fn |  |
| 3262 | `setSessionHealthResult` | fn |  |
| 3285 | `scanSessionHealth` | fn |  |
| 3362 | `summary` | method |  |
| 3363 | `active` | method |  |
| 3364 | `generation` | method |  |
| 3365 | `root` | method |  |
| 3369 | `summary` | method |  |
| 3370 | `active` | method |  |
| 3371 | `generation` | method |  |
| 3372 | `root` | method |  |
| 3377 | `isUsableThemeAuditRoot` | fn |  |
| 3386 | `findThemeAuditRoot` | fn |  |
| 3397 | `syncThemeAuditRoot` | fn |  |
| 3419 | `applyI18n` | fn |  |
| 3464 | `setLanguage` | fn |  |
| 3493 | `applyInjectedI18n` | fn |  |
| 3754 | `qpDiag` | fn | 面板关闭/重开：点击选项（发送/编辑/任意项）后关闭面板；重新进入按钮区恢复 hover 可展示 |
| 3767 | `mountExplorePopover` | fn | keeps it above the usage summary even when the composer creates its own layer. |
| 3773 | `listen` | fn |  |
| 3777 | `cancelClose` | fn |  |
| 3778 | `close` | fn |  |
| 3779 | `open` | fn |  |
| 3789 | `delayedClose` | fn |  |
| 3812 | `acMenuClose` | fn |  |
| 3826 | `readMessageNavigationEnabled` | fn |  |
| 3829 | `writeMessageNavigationEnabled` | fn |  |
| 3832 | `readSelectionQuoteEnabled` | fn |  |
| 3835 | `writeSelectionQuoteEnabled` | fn |  |
| 3838 | `readForkEnabled` | fn |  |
| 3841 | `writeForkEnabled` | fn |  |
| 3860 | `sessionControlsState` | fn |  |
| 3870 | `applySessionModule` | fn |  |
| 3906 | `syncSessionModule` | fn |  |
| 3919 | `setSessionSwitchWire` | fn | 开关切换：写 daemon 并回应用户界（设置失败回滚 UI 状态） |
| 3952 | `selectionQuoteElement` | fn | WorkBuddy 的 selection-quote renderer 会通过 InputContextTag 自己渲染消息图标。 |
| 3967 | `selectionQuoteBlock` | fn |  |
| 3984 | `hideSelectionQuoteButton` | fn |  |
| 3989 | `updateSelectionQuoteButton` | fn |  |
| 4012 | `scheduleSelectionQuoteButton` | fn |  |
| 4018 | `insertSelectionQuote` | fn |  |
| 4038 | `setupSelectionQuote` | fn |  |
| 4079 | `createQuickPhraseSorter` | fn | 返回一个 cleanup 函数：重建列表前调用，摘掉 document/window 级监听，防止处理器堆积。 |
| 4082 | `listen` | fn |  |
| 4086 | `rows` | fn |  |
| 4087 | `cancelAnimations` | fn |  |
| 4088 | `move` | fn |  |
| 4107 | `preview` | fn |  |
| 4119 | `stopScroll` | fn |  |
| 4120 | `scrollStep` | fn |  |
| 4130 | `finish` | fn |  |
| 4135 | `restore` | fn |  |
| 4136 | `cancel` | fn |  |
| 4189 | `renderQpList` | fn | 增强页快捷短语列表渲染（含批量模式） |
| 4284 | `renderExploreOptions` | fn | 发送按钮面板选项 = 快捷短语列表；点击项经 CDP 发送该短语（替换式，发完默认关面板） |
| 4381 | `closePhraseDialogs` | fn |  |
| 4387 | `setupQpDialogFocus` | fn |  |
| 4394 | `close` | fn |  |
| 4417 | `openQpEdit` | fn | 新增/编辑快捷短语弹窗（参考账号导出弹窗；textarea 最多 5 行 / 500 字） |
| 4463 | `confirmQpDelete` | fn | 删除二次确认弹窗（支持单选/批量） |
| 4481 | `closeQpDel` | fn |  |
| 4509 | `findActionRow` | fn | 定位输入框操作栏（含 voice-mic-wrap 的父容器） |
| 4539 | `findSendButton` | fn | 操作栏最右侧的「圆形可点击」元素才是发送按钮（左侧还可能有增强提示词/停止等圆形按钮） |
| 4567 | `isSendDisabled` | fn | 发送按钮是否处于「禁用」态（输入框为空时官方会禁用它） |
| 4578 | `insertStash` | fn | 新版或旧版内联工具栏存在时放进工具栏；带 voice-mic-wrap 的旧布局保持固定定位。 |
| 4607 | `isComposerAnchorVisible` | fn |  |
| 4616 | `positionExplore` | fn | 探索菜单按钮：位于暂存提示词按钮右侧（与暂存同款圆钮、发送图标，hover 悬浮菜单弹窗） |
| 4624 | `syncNativeStashLabelWidth` | fn | CodeBuddy 原生按钮宽 24px、文字放大后会溢出：把量到的宽度写进自定义属性，CSS 用它做展开宽度。 |
| 4632 | `applyThemeButtonColors` | fn |  |
| 4639 | `positionStash` | fn |  |
| 4706 | `removeStash` | fn |  |
| 4711 | `isWelcomePage` | fn | 用户要求欢迎页不展示暂存提示词按钮（欢迎页输入框只是快速提问入口，不需要暂存）。 |
| 4720 | `shouldShowStash` | fn | 欢迎页一律不显示。 |
| 4726 | `syncStash` | fn |  |
| 4761 | `watchSend` | fn |  |
| 4775 | `watchRow` | fn |  |
| 4794 | `guardSessionChange` | fn | 标签同步只对当前会话生效（syncQueueTags 内按 sessionId 过滤），旧会话的标签由面板重渲染自然清除。 |
| 4803 | `createMessageNavigation` | fn | 会话消息导航：完整索引来自 controller.messageStore，DOM 仅用于判断当前可见位置。 |
| 4837 | `messageText` | fn | （换行、缩进、列表、代码块全靠空白表达），导致详情浮层里全挤成一坨。 |
| 4858 | `ensureRoot` | fn |  |
| 4902 | `position` | fn |  |
| 4923 | `setActive` | fn |  |
| 4934 | `hideTooltip` | fn |  |
| 4945 | `showTooltip` | fn |  |
| 4983 | `render` | fn |  |
| 5001 | `updateActive` | fn |  |
| 5036 | `scheduleActive` | fn |  |
| 5053 | `refreshFromStore` | fn |  |
| 5078 | `unbindStore` | fn |  |
| 5091 | `bindAdapter` | fn |  |
| 5108 | `sync` | fn |  |
| 5158 | `setEnabled` | fn |  |
| 5173 | `turnForButton` | fn |  |
| 5178 | `navigateToTurn` | fn |  |
| 5189 | `dragIndexAt` | fn |  |
| 5200 | `onNavPointerDown` | fn |  |
| 5212 | `onNavPointerMove` | fn |  |
| 5220 | `finishNavDrag` | fn |  |
| 5242 | `onNavPointerUp` | fn |  |
| 5243 | `onNavPointerCancel` | fn |  |
| 5244 | `onPointerOver` | fn |  |
| 5249 | `onPointerOut` | fn |  |
| 5255 | `onFocusIn` | fn |  |
| 5259 | `onFocusOut` | fn |  |
| 5263 | `onClick` | fn |  |
| 5275 | `onKeyDown` | fn |  |
| 5284 | `onWindowChange` | fn |  |
| 5318 | `hideForkTooltip` | fn |  |
| 5319 | `showForkTooltip` | fn |  |
| 5337 | `syncForkButtons` | fn |  |
| 5359 | `scheduleForkButtons` | fn |  |
| 5445 | `wbsPanelShown` | fn | 因此：① 只在可见时做面板内的工作；② 只对「与注入功能相关」的 mutation 反应。 |
| 5451 | `wbsTabActive` | fn |  |
| 5457 | `wbsMutationsRelevant` | fn |  |
| 5474 | `syncGlassComposerTriggerBackgrounds` | fn | 毛玻璃主题下按实际节点写入内联透明背景，并在节点重建时重新应用。 |
| 5495 | `onDomChange` | fn |  |
| 5511 | `onInputSync` | fn |  |
| 5542 | `scheduleDomChange` | fn |  |
| 5576 | `acLimitBannerPresent` | fn |  |
| 5588 | `acLimitWatchTick` | fn |  |
| 5625 | `readFabBottom` | fn |  |
| 5632 | `clampFabBottom` | fn |  |
| 5637 | `clampFabRight` | fn |  |
| 5642 | `applyFabPosition` | fn |  |
| 5655 | `scheduleFabPos` | fn |  |
| 5663 | `positionFab` | fn |  |
| 5681 | `fixWidgetIframeBg` | fn |  |
| 5714 | `syncModernQueueSnapshot` | fn |  |
| 5820 | `dropModernOptimisticItem` | fn |  |
| 5834 | `getModernQueueSnapshot` | fn |  |
| 5849 | `findWbsAdapter` | fn |  |
| 5892 | `get` | method |  |
| 5903 | `bootstrapModernQueueBridge` | fn |  |
| 5928 | `waitForModernQueueAdapter` | fn | 第二次点击会得到两条。这里异步等待官方 adapter + 当前会话，不阻塞渲染主线程。 |
| 5932 | `probe` | fn |  |
| 5955 | `warmModernQueueAdapter` | fn | 后台预热只做只读查找，不触碰用户操作；点击路径随后直接复用缓存。 |
| 5967 | `handleModernQueueActionClick` | fn |  |
| 5998 | `stashSigs` | fn |  |
| 6004 | `stashIds` | fn |  |
| 6010 | `recordStashQueueItem` | fn |  |
| 6039 | `isStashItem` | fn | 判断一个 queue item 是否为「暂存提示词」消息（按文本签名匹配，仅当前会话） |
| 6052 | `syncQueueDomIds` | fn |  |
| 6079 | `syncQueueTags` | fn | 同步标签（仅当前会话的暂存签名）。只做幂等 DOM 插入/移除，不改 React 属性。 |
| 6110 | `watchQueueOrder` | fn |  |
| 6126 | `stashOrderValid` | fn | 顺序合规判定：按 order 排序的 pending 项中，第一个不是暂存项（即普通项在最前） |
| 6137 | `guardStashedPause` | fn |  |
| 6286 | `enforceStashOrder` | fn |  |
| 6328 | `wrapQueueReorder` | fn | 兼容旧调用点（onDomChange/onInputSync/setTimeout 仍调用旧函数名，改为内部转发） |
| 6333 | `clearModernComposerDraft` | fn | 暂存会话完全一致的 store；持久化键删除是官方 store 更新未同步落盘时的窄兜底。 |
| 6372 | `clearComposerViaOnChange` | fn | 直接清 store/onChange 有渲染进程风险——一律跳过（输入框留着内容，用户可见可清）。 |
| 6459 | `saveAutomationDraft` | fn | rich blocks in the existing stash format; only status crosses CDP. |
| 6477 | `withQueueTimeout` | fn | 队列操作超时包装：WorkBuddy 内部 Promise 可能永不 settle，超时后走本地暂存兜底，避免"卡死" |
| 6492 | `enqueueToWorkBuddyQueue` | fn |  |
| 6563 | `crumb` | fn |  |
| 6650 | `robotDrawing` | fn |  |
| 6655 | `robotSamples` | fn |  |
| 6670 | `mountRobotFace` | fn | Only observe the visible composer control. A stop button disappearing is not a success sig |
| 6677 | `isReplying` | fn |  |
| 6680 | `paint` | fn |  |
| 6705 | `readControl` | fn |  |
| 6712 | `sync` | fn |  |
| 6731 | `schedule` | fn |  |
| 6782 | `maxW` | fn |  |
| 6783 | `maxH` | fn |  |
| 6784 | `apply` | fn |  |
| 6819 | `endDrag` | fn |  |
| 6857 | `preloadAutomationDiscovery` | fn |  |
| 6863 | `findCreditSegment` | fn |  |
| 6872 | `ensureStatusPopover` | fn |  |
| 6883 | `hideStatusPopover` | fn |  |
| 6891 | `positionStatusPopover` | fn |  |
| 6922 | `showStatusPopover` | fn |  |
| 6935 | `creditPopoverHtml` | fn |  |
| 6942 | `creditOwnersPopoverHtml` | fn |  |
| 6953 | `hideCreditTooltip` | fn |  |
| 6959 | `showCreditTooltip` | fn |  |
| 6986 | `rotationReminderEnabled` | fn |  |
| 7051 | `setupFoldCard` | fn | onChange(collapsed) 供调用方同步图标 / aria-label / 浮层；返回 setCollapsed 供程序化开合。 |
| 7062 | `apply` | fn |  |
| 7126 | `syncOpsDot` | fn |  |
| 7132 | `setOpsFlag` | fn | 供 renderFailoverCard / renderContextAuditCard 回填（函数声明会提升，可以先用后定义） |
| 7139 | `placeOpsPopover` | fn | 不用 fixed —— .wbs-panel 的 backdrop-filter 会把它降格成「相对面板」的绝对定位。 |
| 7153 | `setOpsPopover` | fn |  |
| 7199 | `idleMinutesText` | fn |  |
| 7210 | `fillIdleSummary` | fn | （命中词条后还会吞掉紧随的空格）。标签走整句词条，账号名/数字放 skip 子树。 |
| 7213 | `label` | fn |  |
| 7218 | `data` | fn |  |
| 7224 | `sep` | fn |  |
| 7225 | `gap` | fn |  |
| 7236 | `renderIdleCard` | fn |  |
| 7282 | `refreshIdleCard` | fn |  |
| 7290 | `saveIdleCard` | fn |  |
| 7350 | `failoverClock` | fn |  |
| 7355 | `failoverAccountLabel` | fn |  |
| 7364 | `failoverReasonText` | fn | 后端 reason（英文码）→ 一句整句中文词条。半句不命中词典，会被短词撕开。 |
| 7377 | `failoverDataRow` | fn | 拼在一起的账号名会被词典就地替换（「账号B」→「AccountB」，数据被当文案翻了）。 |
| 7391 | `failoverWindowRows` | fn | 前端不自己算窗口（两个时钟会对不上）—— 只挑出还没到期的那些。 |
| 7407 | `renderFailoverCard` | fn |  |
| 7455 | `refreshFailoverCard` | fn |  |
| 7517 | `caFindingRows` | fn | fix.kind 三态：auto=一键执行 / paste=复制指令粘给 AI / manual=只有建议文本。 |
| 7575 | `runContextFix` | fn | auto 类：直接调路由落地。前端**只传 fixId**，路径由后端算（避免面板成为任意路径移动的入口）。 |
| 7598 | `copyFixPrompt` | fn | paste 类：把 prompt 复制走 —— 老叶拿到直接粘给我就能执行，不用自己组织语言。 |
| 7601 | `done` | fn |  |
| 7606 | `fallback` | fn |  |
| 7629 | `renderContextAuditCard` | fn |  |
| 7675 | `loadContextAuditCard` | fn |  |
| 7739 | `openAccountOrderModal` | fn |  |
| 7766 | `close` | fn |  |
| 7771 | `drawRows` | fn |  |
| 7780 | `move` | fn |  |
| 7786 | `syncMode` | fn |  |
| 7865 | `setupCreditSummary` | fn |  |
| 7875 | `hide` | fn |  |
| 7880 | `deferHide` | fn |  |
| 7881 | `show` | fn |  |
| 7940 | `openOfficialGrowthCenter` | fn |  |
| 7946 | `confirmCurrentGrowthAccount` | fn |  |
| 7957 | `setupAccountNotePopover` | fn |  |
| 7974 | `trigger` | fn |  |
| 7975 | `dirty` | fn |  |
| 7976 | `update` | fn |  |
| 7983 | `hide` | fn |  |
| 7998 | `position` | fn |  |
| 8010 | `show` | fn |  |
| 8031 | `deferHide` | fn |  |
| 8039 | `submit` | fn |  |
| 8111 | `setupDailyProgressPopover` | fn |  |
| 8118 | `findRing` | fn |  |
| 8126 | `hide` | fn |  |
| 8136 | `deferHide` | fn |  |
| 8146 | `show` | fn |  |
| 8164 | `updateDailyTravelCountdowns` | fn |  |
| 8273 | `setupModelRateLimitPopover` | fn |  |
| 8280 | `findBadge` | fn |  |
| 8288 | `hide` | fn |  |
| 8301 | `deferHide` | fn |  |
| 8311 | `show` | fn |  |
| 8323 | `showSummary` | fn |  |
| 8406 | `closeSecureTransferModal` | fn |  |
| 8410 | `openSecureTransferModal` | fn |  |
| 8449 | `selectedIds` | fn |  |
| 8450 | `syncSelection` | fn |  |
| 8570 | `downloadTransfer` | fn |  |
| 8587 | `readTransferFile` | fn |  |
| 8596 | `copyPlainText` | fn |  |
| 8616 | `onExportAccounts` | fn | 导出账号：密码必填，daemon 使用随机 salt 加密后触发浏览器下载。 |
| 8632 | `onConfirm` | method |  |
| 8645 | `onImportFile` | fn | 导入账号：读文件后输入密码；空密码仅对历史 workdaddy 格式有效。 |
| 8669 | `openAccountImportChoice` | fn |  |
| 8689 | `sync` | fn |  |
| 8711 | `formatTokenCount` | fn |  |
| 8720 | `usageTrendChartHtml` | fn |  |
| 8728 | `usageTrendColors` | fn |  |
| 8735 | `resolveUsageColor` | fn |  |
| 8748 | `usagePieData` | fn |  |
| 8763 | `usagePieHtml` | fn |  |
| 8768 | `percent` | fn |  |
| 8769 | `description` | fn |  |
| 8770 | `legendRow` | fn |  |
| 8797 | `wireUsagePies` | fn |  |
| 8801 | `clear` | fn |  |
| 8806 | `preview` | fn |  |
| 8835 | `usageTrendGroups` | fn |  |
| 8857 | `renderUsageBreakdown` | fn |  |
| 8907 | `renderUsageTrendChart` | fn |  |
| 8979 | `hideTooltip` | fn |  |
| 8980 | `showTooltip` | fn |  |
| 9021 | `usageTimeSegmentHtml` | fn |  |
| 9029 | `onTokenStats` | fn |  |
| 9051 | `closeStats` | fn |  |
| 9080 | `usageDays` | fn |  |
| 9097 | `renderCredits` | fn |  |
| 9131 | `setCreditBusy` | fn |  |
| 9138 | `creditQueryFailed` | fn |  |
| 9145 | `showCreditJob` | fn |  |
| 9165 | `pollCreditJob` | fn |  |
| 9178 | `loadCredits` | fn |  |
| 9228 | `load` | fn | 就失去了入口 ⇒ 死代码里的副本永远看不到，只会与真实现漂移，故摘掉。 |
| 9285 | `shellIcon` | fn | including late-mounted extensions. No duplicate IDs or alternate routing. |
| 9289 | `mountPanelShell` | fn |  |
| 9310 | `label` | fn |  |
| 9314 | `caption` | fn |  |
| 9321 | `dismiss` | fn |  |
| 9326 | `sync` | fn |  |
| 9364 | `outside` | fn |  |
| 9374 | `closeTaskLayers` | fn |  |
| 9378 | `bindPanelLayer` | fn |  |
| 9390 | `onKey` | fn |  |
| 9404 | `release` | fn |  |
| 9417 | `setDecisionTone` | fn |  |
| 9430 | `decisionError` | fn |  |
| 9451 | `perfTableHtml` | fn |  |
| 9488 | `onThinkingPerf` | fn |  |
| 9510 | `closePerf` | fn |  |
| 9524 | `load` | fn | 首屏慢（要扫 traces，首次 3–8 秒）⇒ 先渲染骨架再异步填表，绝不阻塞面板。 |
| 9558 | `wbsIsDarkTheme` | fn | 三维筛选（日期 × 账号 × 模型）与全部图表都在 HTML 内完成（数据内嵌 ⇒ 切筛选零延迟、断网可用）。 |
| 9570 | `onUsageBoard` | fn |  |
| 9603 | `boardUrl` | fn |  |
| 9607 | `closeBoard` | fn |  |
| 9621 | `showOverlay` | fn |  |
| 9622 | `hideOverlay` | fn |  |
| 9623 | `syncSrcBtn` | fn |  |
| 9624 | `loadBoard` | fn |  |
| 9637 | `fmtBoardTime` | fn |  |
| 9640 | `p2` | fn |  |
| 9643 | `generateBoard` | fn |  |
| 9683 | `panelText` | fn |  |
| 9684 | `updatePanelLabels` | fn |  |
| 9689 | `setQuickView` | fn |  |
| 9736 | `rememberTab` | fn |  |
| 9739 | `readPanelTab` | fn |  |
| 9751 | `restorePanelTab` | fn |  |
| 9773 | `switchTab` | fn |  |
| 9838 | `buildAutomationPane` | fn |  |
| 9842 | `defaultTask` | fn |  |
| 9845 | `triggerBadgesHtml` | fn |  |
| 9865 | `autoSyncSuffix` | fn | 纯数字 + 斜杠语言无关、不需要入典；但必须**拼在整句 label 之后**，否则短词条会把句子撕开。 |
| 9874 | `autoProtocolLabel` | fn |  |
| 9878 | `taskStatusLabel` | fn |  |
| 9890 | `lastRunLabel` | fn |  |
| 9896 | `runFor` | fn |  |
| 9897 | `selectedIds` | fn |  |
| 9901 | `matchesTask` | fn |  |
| 9909 | `taskFlag` | fn |  |
| 9917 | `selectableTasks` | fn |  |
| 9920 | `allSelected` | fn |  |
| 9921 | `syncBatchControls` | fn |  |
| 9929 | `render` | fn |  |
| 10000 | `load` | fn |  |
| 10003 | `renderExamples` | fn |  |
| 10017 | `loadAgentInfo` | fn |  |
| 10023 | `fuzzyTaskName` | fn |  |
| 10034 | `discoverySourceLabel` | fn |  |
| 10037 | `renderAutomationDiscovery` | fn |  |
| 10082 | `showAutomationDiscoveryGuide` | fn |  |
| 10092 | `showAutomationDiscovery` | fn |  |
| 10130 | `loadAutomationDiscovery` | fn |  |
| 10144 | `exampleById` | fn |  |
| 10147 | `generateAgentTask` | fn |  |
| 10165 | `finishSafetyReview` | fn |  |
| 10174 | `pollSafetyReview` | fn |  |
| 10189 | `startSafetyReview` | fn |  |
| 10200 | `closePanelModal` | fn |  |
| 10206 | `mountTaskLayer` | fn |  |
| 10210 | `close` | fn |  |
| 10215 | `showAutomationConfirm` | fn |  |
| 10239 | `showAutomationLogs` | fn |  |
| 10277 | `showEditor` | fn |  |
| 10303 | `syncScheduleFields` | fn |  |
| 10319 | `hideEditor` | fn |  |
| 10320 | `saveEditor` | fn |  |
| 10364 | `isScheduledSendTaskUI` | fn |  |
| 10367 | `schedPad2` | fn |  |
| 10368 | `schedLocalSlot` | fn |  |
| 10371 | `schedDefaultOnceAt` | fn |  |
| 10377 | `schedWhenLabel` | fn |  |
| 10388 | `schedConversationLabel` | fn |  |
| 10399 | `schedRequestFromTask` | fn | 任务被复制或改名后，meta.request 里的旧值不能回写到原任务。 |
| 10409 | `hideScheduledSend` | fn |  |
| 10411 | `showScheduledSend` | fn |  |
| 10469 | `whenValue` | fn |  |
| 10477 | `currentRequest` | fn |  |
| 10492 | `syncSummary` | fn |  |
| 10498 | `syncWhen` | fn |  |
| 10505 | `setTarget` | fn |  |
| 10518 | `fitConversationList` | fn | 行数按选项数取 2~6，选项少时不留一堆空行。 |
| 10533 | `renderConversations` | fn |  |
| 10547 | `loadConversations` | fn |  |
| 10568 | `saveScheduledSend` | fn |  |
| 10644 | `mountAutomationModal` | fn |  |
| 10669 | `showCapabilities` | fn |  |
| 10679 | `showExamples` | fn |  |
| 10688 | `syncDraft` | fn |  |
| 10700 | `exportAutomationTasks` | fn |  |
| 10709 | `importIssueLabel` | fn |  |
| 10719 | `showTaskImport` | fn |  |
| 10735 | `selected` | fn |  |
| 10736 | `syncSelection` | fn |  |
| 10753 | `readAutomationImport` | fn |  |
| 10768 | `startPicker` | fn |  |
| 10787 | `filterTasks` | fn |  |
| 10831 | `wbsOfficialEsc` | fn |  |
| 10837 | `wbsOfficialCardHTML` | fn |  |
| 10861 | `wbsOfficialEmpty` | fn |  |
| 10865 | `wbsLoadOfficial` | fn |  |
| 10999 | `isTaskSessionRecordUI` | fn |  |
| 11004 | `canonicalWorkspaceUI` | fn |  |
| 11021 | `sessionCopyAccountLabel` | fn |  |
| 11027 | `renderSessionCopyProgress` | fn |  |
| 11058 | `scheduleSessionCopyProgressPoll` | fn |  |
| 11062 | `pollActiveSessionCopyJob` | fn |  |
| 11081 | `fmtCostInt` | fn |  |
| 11083 | `renderSessionCostCard` | fn |  |
| 11111 | `metric` | fn |  |
| 11130 | `copyCurrentConversation` | fn | 取会话控制器复用本地既有 acFindConversationController（与成本卡同一个「当前会话」口径）。 |
| 11156 | `refreshSessionCost` | fn |  |
| 11193 | `settleCostFetch` | fn |  |
| 11205 | `startSessionCostPolling` | fn |  |
| 11214 | `stopSessionCostPolling` | fn |  |
| 11221 | `buildSessionsPane` | fn |  |
| 11343 | `renderSessionExport` | fn |  |
| 11365 | `renderExportReadFailure` | fn | 有限重试后给出明确出口：重试（重新轮询）/ 放弃（清空进度卡，恢复导出按钮）。 |
| 11380 | `pollSessionExport` | fn |  |
| 11409 | `cloudEls` | fn |  |
| 11421 | `cloudAccountName` | fn |  |
| 11429 | `renderCloudCard` | fn |  |
| 11480 | `checkCloudGhosts` | fn |  |
| 11502 | `runCloudPurge` | fn |  |
| 11531 | `wireCloudCard` | fn |  |
| 11551 | `loadSessionAccounts` | fn | 加载账号下拉（当前账号 + 全部备份账号 + 全部账号） |
| 11584 | `sessSizeFiltered` | fn | 账号总量是**全量口径**，跟筛选无关，所以它只认 sessionsState.totalBytes。 |
| 11598 | `sessMetaText` | fn | A10：每行「时间 · 体积」。体积读不出来的行**不显示**（不写成 0 B 冒充）。 |
| 11606 | `canRefreshSessions` | fn | 有勾选、在批量模式、有弹窗打开、或页面不可见时，一律不做静默刷新。 |
| 11615 | `refreshSessionsSilently` | fn |  |
| 11620 | `clearSessionResults` | fn | 搜索和体积筛选只能从当前账号、当前时间范围派生。切换范围时立即撤下旧行。 |
| 11631 | `loadSessions` | fn |  |
| 11694 | `renderSessions` | fn | 按空间分组渲染：每个空间最多显示 INIT 条 + 展开按钮（每次 +STEP）。 |
| 11710 | `canEditAutoCopy` | fn |  |
| 11714 | `sessSyncButton` | fn | 闭包外的变量在切片里不可见，用外部常量会挂。 |
| 11718 | `autoCopyButton` | fn |  |
| 11800 | `activeAutoCopyCount` | fn |  |
| 11806 | `updateSessFilterSummary` | fn |  |
| 11834 | `updateSessionSummary` | fn |  |
| 11846 | `updateAutoCopyAllButton` | fn |  |
| 11854 | `toggleAutoCopyAll` | fn |  |
| 11877 | `shortWs` | fn |  |
| 11882 | `bindSessEvents` | fn | 会话列表内事件委托 |
| 11938 | `toggleAutoCopyRule` | fn |  |
| 11969 | `updateAutoCopyButtons` | fn |  |
| 11997 | `updateSessCount` | fn |  |
| 12016 | `syncCheckAllBtn` | fn | 全选按钮：根据当前是否全选切换图标（勾选框 空/勾选 两种状态）与文案 |
| 12025 | `fmtHumanTime` | fn | 人性化时间：刚刚 / x 分钟前 / x 小时前 / 昨天 / x 天前 / 日期 |
| 12045 | `setSessBatchBar` | fn | 关闭时恢复。批量按钮行与筛选行共用 toolbar，不再另起一行。 |
| 12064 | `wireSessionsPane` | fn |  |
| 12066 | `filterSessions` | fn |  |
| 12357 | `openCopyModal` | fn | 复制弹窗：选目标账号（复制，非迁移——原会话保留） |
| 12420 | `openAutoCopyConflictModal` | fn | 硬合会产出重复/错序的 tool_call 配对 —— 宁可让用户选一份，也不自动产出坏会话。 |
| 12534 | `openSyncNowModal` | fn | 不切号、不刷新页面；复用后端同一个任务队列，因此进度条 / 暂停 / 继续 三个能力天然连通。 |
| 12575 | `syncForceUi` | fn | 前端先拦一次，与服务端 resolveSyncNowSources 的拦截同源 —— 别等 400 回来才说。 |
| 12625 | `pauseAutoCopy` | fn | 所以这里先提示，下一轮轮询就会拿到 paused 状态。 |
| 12643 | `resumeAutoCopy` | fn | 复制本身幂等（已完成的行按 mapping 判 skipped），重跑等于只搬剩下的。 |
| 12667 | `openDeleteModal` | fn | 否则界面说的和后端删的可能不是一回事。 |
| 12755 | `selectedSessIds` | fn |  |
| 12758 | `showSessModal` | fn |  |
| 12782 | `sessionReadFailed` | fn |  |
| 12790 | `sessionAccountLabel` | fn |  |
| 12797 | `modelMatches` | fn |  |
| 12803 | `modelHost` | fn |  |
| 12806 | `modelVisibleIds` | fn |  |
| 12809 | `resetModelFilter` | fn |  |
| 12815 | `buildModelsPane` | fn |  |
| 12847 | `maskModelKey` | fn | 前端脱敏：与后端 maskApiKey 一致。cell 列表展示短脱敏串，title 同样脱敏；编辑弹窗用明文原值 |
| 12854 | `modelDetailsHtml` | fn |  |
| 12867 | `modelReplacesExisting` | fn |  |
| 12871 | `modelRowHtml` | fn |  |
| 12905 | `loadModels` | fn |  |
| 12929 | `updateModelCounts` | fn |  |
| 12944 | `renderModels` | fn |  |
| 13004 | `updateModelBatchState` | fn |  |
| 13019 | `closeModelOverlays` | fn |  |
| 13026 | `showModelDialog` | fn |  |
| 13056 | `showModelConfirm` | fn |  |
| 13085 | `closeThirdPartyMenu` | fn |  |
| 13091 | `openThirdPartyModels` | fn |  |
| 13216 | `wireModelsPane` | fn |  |
| 13220 | `filterModels` | fn |  |
| 13404 | `findModelBackup` | fn |  |
| 13411 | `openModelEdit` | fn |  |
| 13476 | `gwCtxLabel` | fn |  |
| 13487 | `gwSetModelContext` | fn | 写一个模型的 maxInputTokens；value=0 表示删掉该字段（回落到客户端默认）。 |
| 13509 | `gwCtxInlineEdit` | fn | 提交成功才调用 onCommit；取消 / 非法则原样复位下拉，不写盘。 |
| 13534 | `close` | fn |  |
| 13538 | `commit` | fn |  |
| 13566 | `gwSetAllContexts` | fn | 批量：把同一档位应用到全部已注册条目。 |
| 13590 | `gwCardEl` | fn |  |
| 13591 | `gwDockEl` | fn |  |
| 13592 | `gwEl` | fn |  |
| 13594 | `gwSetDock` | fn | 折叠行 ↔ 大浮层：开 = 每次回到干净初始态（日志与模型面板收起）后刷新；关 = 复位到折叠行。 |
| 13612 | `gwBindDockKey` | fn |  |
| 13626 | `gwBtnEl` | fn |  |
| 13634 | `gwFmtCredits` | fn |  |
| 13639 | `gwFmtRel` | fn |  |
| 13649 | `gwAction` | fn |  |
| 13666 | `gwArm` | fn | 破坏性操作二次确认（armed 双点，替代风格突兀的 window.confirm）。 |
| 13680 | `gwRenderPool` | fn |  |
| 13731 | `gwRender` | fn |  |
| 13840 | `gwFetchPool` | fn |  |
| 13860 | `gwRenderTunnel` | fn |  |
| 13899 | `gwRefresh` | fn |  |
| 13909 | `gwCopyUsage` | fn |  |
| 13921 | `gwToggleLog` | fn |  |
| 13944 | `gwCreditsNum` | fn | 倍率 "x0.05" → 0.05（取不到时给个大值，排序时沉底）。 |
| 13950 | `gwModelBadges` | fn | 一个模型的徽标（思考档位 / 只能思考 / 视觉 / 上下文 / 倍率）。 |
| 13961 | `gwOpenModels` | fn | 打开「注册模型」选择面板：拉可取清单 → 渲染（默认只勾本插件已注册的）。 |
| 13986 | `gwCloseModels` | fn |  |
| 13994 | `gwRenderModels` | fn |  |
| 14097 | `gwOnCtxChange` | fn | 上下文下拉的 change 委托：读值 → 自定义走行内输入 → 写盘。 |
| 14112 | `gwUpdateModelsDiff` | fn | 差异预览：应用后会发生什么。基准 = 面板打开时的勾选快照（所以「只是打开」不算改动）。 |
| 14139 | `gwSyncModelsChecks` | fn | 勾选状态回填到 DOM（工具按钮改完 sel 后调用）。 |
| 14147 | `gwModelsTool` | fn |  |
| 14165 | `gwApplyModels` | fn |  |
| 14184 | `buildGatewayCard` | fn |  |
| 14349 | `setOpen` | fn |  |
| 14446 | `setupFabDrag` | fn |  |
| 14481 | `finishFabDrag` | fn |  |
| 14513 | `isDragging` | method |  |
| 14549 | `closeLoginModal` | fn |  |
| 14558 | `openLoginChoice` | fn |  |
| 14587 | `startSeamlessLogin` | fn |  |
| 14660 | `showEnhanceGroup` | fn | Keep controls mounted: changing groups must not reset edits or repeat setup requests. |
| 14671 | `closeEnhanceDock` | fn |  |
| 14677 | `resetPhraseSelection` | fn |  |
| 14683 | `enhanceRead` | fn |  |
| 14705 | `buildEnhancePane` | fn |  |
| 14886 | `loadDshOps` | fn | dsh-ops 集成：状态 / 一键安装 / 启停 / 卸载（写 mcp.json 与磁盘，重启 WorkBuddy 生效）。 |
| 15021 | `wireUpdatePolicy` | fn | 弹原生确认会静默返回 false，等于按钮永远点不动）。 |
| 15029 | `paint` | fn |  |
| 15038 | `sync` | fn |  |
| 15100 | `wireModelSwitchGuard` | fn |  |
| 15105 | `paint` | fn |  |
| 15109 | `sync` | fn |  |
| 15136 | `wireEnhancePane` | fn |  |
| 15169 | `appearanceSwitch` | fn | Appearance: wallpaper controls depend on takeover; identity and motion do not. |
| 15174 | `readPanelMode` | fn |  |
| 15177 | `panelModeIsDark` | fn |  |
| 15178 | `applyPanelMode` | fn |  |
| 15188 | `wirePanelMode` | fn |  |
| 15195 | `appearanceRange` | fn |  |
| 15199 | `appearanceBackground` | fn |  |
| 15230 | `panelSample` | fn | independent of the active theme. No user data is used for the preview. |
| 15231 | `scene` | fn |  |
| 15246 | `appearanceModes` | fn |  |
| 15263 | `buildThemePane` | fn |  |
| 15304 | `wireThemePane` | fn |  |
| 15305 | `showView` | fn |  |
| 15407 | `resetAppearanceDelete` | fn |  |
| 15416 | `confirmAppearanceDelete` | fn |  |
| 15427 | `syncAppearanceRead` | fn |  |
| 15435 | `syncThemeTakeoverVisibility` | fn |  |
| 15440 | `syncWallpaperCardVisibility` | fn |  |
| 15445 | `loadWallpapers` | fn |  |
| 15448 | `wireWallpaperEditor` | fn |  |
| 15455 | `paint` | fn |  |
| 15470 | `report` | fn |  |
| 15479 | `flush` | fn | Serialize writes: each endpoint reapplies the same client theme. Coalesce drag events per  |
| 15494 | `control` | fn |  |
| 15524 | `readControls` | fn |  |
| 15535 | `wireWallpaperLibrary` | fn |  |
| 15542 | `release` | fn |  |
| 15546 | `title` | fn |  |
| 15560 | `display` | fn |  |
| 15571 | `fetchImage` | fn | Electron file pages need blob URLs. Share the selected thumbnail with the preview and revo |
| 15575 | `fail` | fn |  |
| 15592 | `chooseSource` | fn |  |
| 15601 | `select` | fn |  |
| 15607 | `render` | fn |  |
| 15640 | `run` | fn |  |
| 15651 | `apply` | fn |  |
| 15660 | `addImage` | fn |  |
| 15699 | `showingVideo` | fn |  |
| 15700 | `labelPlayback` | fn |  |
| 15705 | `clearClip` | fn |  |
| 15712 | `unavailable` | fn |  |
| 15720 | `previewVisible` | fn |  |
| 15724 | `previewClip` | fn |  |
| 15742 | `refreshPreview` | fn |  |
| 15770 | `syncPreviewVisibility` | fn |  |
| 15792 | `pickVideo` | fn |  |
| 15847 | `lockPanelHeight` | fn | 面板高度固定为主题页高度：防止切 tab 时高度忽高忽低（首次主题页壁纸渲染后锁定一次） |
| 15867 | `buildPcPane` | fn |  |
| 15900 | `sleepMismatch` | fn |  |
| 15903 | `renderSleepState` | fn |  |
| 15936 | `postSleepMode` | fn |  |
| 15964 | `syncSleepState` | fn |  |
| 15982 | `buildAboutPane` | fn |  |
| 16050 | `wireTelemetrySettings` | fn |  |
| 16054 | `feedback` | fn |  |
| 16060 | `request` | fn |  |
| 16089 | `checkForUpdate` | fn |  |
| 16094 | `current` | fn |  |
| 16095 | `finish` | fn |  |
| 16119 | `notice` | fn |  |
| 16160 | `updateLogTimestamp` | fn |  |
| 16165 | `appendUpdateLog` | fn |  |
| 16178 | `formatDownloadRate` | fn |  |
| 16184 | `formatDownloadEta` | fn |  |
| 16192 | `formatDownloadTransfer` | fn |  |
| 16205 | `formatUpdateFailure` | fn |  |
| 16218 | `startUpdate` | fn | Windows 打开可见安装向导；macOS 等待目标版本的服务就绪。 |
| 16260 | `pollUpdateProgress` | fn |  |
| 16264 | `finish` | fn |  |
| 16276 | `renderRebootUi` | fn |  |
| 16374 | `buildTokenPane` | fn |  |
| 16421 | `setStatus` | fn |  |
| 16425 | `loadConfigured` | fn |  |
| 16432 | `renderModels` | fn |  |
| 16442 | `postJson` | fn |  |
| 16501 | `loadThemes` | fn |  |
| 16508 | `applyTheme` | fn |  |
| 16516 | `themeSelectValue` | fn | 当前主题 id（壁纸切换目标）：segmented 激活项；无则 nebula |
| 16534 | `openWebsite` | method |  |
| 16539 | `unlockDebug` | method |  |
| 16562 | `getItem` | method |  |
| 16563 | `setItem` | method |  |
| 16564 | `removeItem` | method |  |
| 16568 | `nativeAvatarSource` | fn |  |
| 16577 | `updateAvatarPreview` | fn |  |
| 16590 | `restoreAvatarDom` | fn |  |
| 16597 | `syncSidebarAvatar` | fn |  |
| 16630 | `applyAvatar` | fn |  |
| 16663 | `hexOf` | fn | 上传按钮/文件输入位于主题 pane（构建后由 wireThemePane 事件委托处理） |
| 16666 | `mixArr` | fn |  |
| 16667 | `extractPalette` | fn |  |
| 16701 | `imageToTheme` | fn |  |
| 16790 | `syncAskSwitch` | fn |  |
| 16838 | `ndEl` | fn |  |
| 16841 | `ndRefreshCount` | fn |  |
| 16851 | `ndSwitchEl` | fn |  |
| 16856 | `wireNoDisturbPane` | fn | 免打扰开关绑定（wireEnhancePane 调用） |
| 16896 | `bulkNoDisturb` | fn | 批量开/关：串行逐个应用（开需要已弹过确认；关直接执行） |
| 16930 | `setNoDisturb` | fn | 统一开关设置入口：POST daemon → 回写 UI 状态 → 联动 autoApprove observer |
| 16946 | `ndTitle` | fn |  |
| 16953 | `showNoDisturbConfirm` | fn | 挂载到面板容器（.wbs-panel）内并 absolute 覆盖，弹窗居中于面板而不是整个 WorkBuddy 窗口 |
| 16972 | `cleanup` | fn |  |
| 16976 | `onClick` | fn |  |
| 16989 | `syncNoDisturb` | fn | 从 daemon 拉开关状态并同步 UI（含自动点允许 observer 启停） |
| 16996 | `applyNoDisturbState` | fn |  |
| 17088 | `acLogLine` | fn |  |
| 17093 | `acLog` | fn |  |
| 17103 | `acLogR` | fn | 限频日志：同一 key 在窗口内最多打一条（流式 mutation 每帧都打会刷屏） |
| 17112 | `acSessionTitle` | fn |  |
| 17120 | `acMonitorLog` | fn |  |
| 17127 | `acScheduleMonitorLogRender` | fn |  |
| 17137 | `acResetState` | fn |  |
| 17169 | `acShowStatus` | fn |  |
| 17175 | `acHideStatus` | fn |  |
| 17180 | `acStartStatusAnim` | fn |  |
| 17181 | `acStopStatusAnim` | fn |  |
| 17184 | `acWeak` | fn | 弱提示：复用卡片标题右侧的 wbs-ac-status 小字，4s 后自动清除；若状态常驻显示则暂停，提示结束恢复 |
| 17197 | `acNotifyLimit` | fn |  |
| 17218 | `acPickBodyBlock` | fn | 取正文块：内容容器直接子块中排除 widget/推理/元信息折叠，优先最后一段文本内容块（_assistantTextContent/markdown） |
| 17235 | `acHasMarker` | fn | 匹配消息末尾的 [wbs-reply-done]: … 行（渲染不可见）。 |
| 17245 | `acHasCompletionActions` | fn |  |
| 17264 | `acSwitchConversationId` | fn | 读不到就返回空串 —— 不能为了「带上一个 id」把切换本身拖挂。 |
| 17272 | `acHasErrorSignal` | fn |  |
| 17286 | `acLooksTruncated` | fn |  |
| 17294 | `acReplyDecision` | fn |  |
| 17306 | `acIsBusyEl` | fn | 只认「可见 + 未隐藏 + 未禁用」的元素，避免把隐藏残留的停止按钮误判为忙碌 |
| 17322 | `acIsBusy` | fn |  |
| 17327 | `acFindComposer` | fn | 定位输入框：优先 textarea，其次 contenteditable；必须可见 |
| 17335 | `acComposerText` | fn |  |
| 17348 | `acFindSendButton` | fn | 定位发送按钮：最后一个可见、带 send/发送 语义的按钮 |
| 17364 | `acSetValue` | fn | 写入输入框（React 合成事件需 native setter；contenteditable/Slate 用插入文本） |
| 17385 | `acPressEnter` | fn |  |
| 17394 | `acAssistantMsgId` | fn | 用于 baseline 解锁/切换识别——只认官方 ID，绝不回退文本签名（文本变化不得视为新回复） |
| 17404 | `acMsgSignature` | fn | 消息稳定签名：正文规范化文本截断——DOM 虚拟列表重建后签名不变，可稳定判重（judgedMessages 用签名而非节点引用） |
| 17421 | `acUserMsgSnapshot` | fn | 用户消息快照（发送前后对比，作为真实发送证据） |
| 17443 | `acControllerComposerEmpty` | fn |  |
| 17451 | `acSendViaController` | fn | 不依赖输入框 DOM 与 CDP。只有控制器缺失/调用失败时才回退旧发送链。 |
| 17498 | `acSendContinue` | fn | 发送主流程：检测到异常中断先 toast 预告，记录发送前用户消息快照，然后发送固定文案 |
| 17535 | `acDoSend` | fn | CDP 失败才兜底：按钮可用（存在且未禁用）则先写入固定文案再点按钮；最后手段为本地模拟填写+合成 Enter。 |
| 17573 | `acVerifySent` | fn | 仅凭「输入框清空」不算成功（空输入框点发送=没发也清空）；证据缺失则重试，超时按失败汇报。 |
| 17621 | `acUserCancelled` | fn | 该消息是否为「用户主动取消」：内容容器带 cb-user-cancelled-indicator → 不发送继续，仅记日志 |
| 17627 | `acFindConversationController` | fn | WorkBuddy 与 WorkBuddy AI 若采用同一 controller 均走此路径。 |
| 17676 | `acCaptureControllerError` | fn |  |
| 17690 | `acRecordModelRateLimit` | fn |  |
| 17717 | `acControllerSnapshot` | fn |  |
| 17775 | `acControllerCheck` | fn |  |
| 17849 | `acBindController` | fn |  |
| 17882 | `acSettleCheck` | fn | 兜底：feedback 一直未出现（选择器失效）时，消息静默超 AC_IDLE_FALLBACK_MS 也判定一次 |
| 17977 | `acScheduleSettle` | fn |  |
| 17990 | `acActiveConversationId` | fn | 全部取不到返回 ''；绝不回退到任意会话、标题或文本（共享的 getConversationId 有任意会话兜底，本模块不用） |
| 18024 | `acSessionSig` | fn | 取不到返回 '' → 调用方保守跳过判定（绝不回退任意会话/标题/文本） |
| 18032 | `acSnapshot` | fn | 观察快照：最后一条助手消息「行」与内容容器 + 消息总数 |
| 18045 | `acOnMutation` | fn | 计数增加或消息 key 变化 → 解除等待进入新回复流；feedback/文本变化仅在非等待期判定 |
| 18144 | `acStartLegacyMonitor` | fn | 启动监控：优先绑定 ConversationController stores；旧客户端找不到 controller 时才挂 DOM observer。 |
| 18200 | `acStopLegacyMonitor` | fn |  |
| 18221 | `acMultiUpdateStatus` | fn |  |
| 18235 | `acMultiCreateSession` | fn |  |
| 18267 | `acMultiStatusFromResource` | fn |  |
| 18272 | `acMultiHandleSessionResourceUpdate` | fn |  |
| 18300 | `acMultiReconcileSidebar` | fn |  |
| 18310 | `panelScenery` | fn |  |
| 18317 | `mountSwitchPreferences` | fn | The footer stays put. Move the original controls once, retaining their handlers and fold p |
| 18340 | `close` | fn |  |
| 18348 | `lock` | fn |  |
| 18382 | `mountAccountDashboard` | fn | account button: no alternate API path, confirmation timer or health policy. |
| 18386 | `block` | fn |  |
| 18393 | `button` | fn |  |
| 18396 | `text` | fn |  |
| 18397 | `html` | fn |  |
| 18432 | `name` | fn |  |
| 18433 | `amount` | fn |  |
| 18434 | `label` | fn |  |
| 18439 | `value` | fn |  |
| 18440 | `balance` | fn |  |
| 18441 | `usage` | fn |  |
| 18445 | `activity` | fn |  |
| 18458 | `analyze` | fn | Unknown dates and expired segments never count as future allocations. |
| 18487 | `due` | fn |  |
| 18497 | `monogram` | fn |  |
| 18502 | `avatar` | fn |  |
| 18508 | `paintQuick` | fn |  |
| 18530 | `paintLedger` | fn |  |
| 18559 | `visibleCards` | fn |  |
| 18564 | `paint` | fn |  |
| 18624 | `reset` | fn |  |
| 18625 | `schedule` | fn |  |
| 18682 | `spaceText` | fn |  |
| 18683 | `localizeStorage` | fn |  |
| 18687 | `spaceMatches` | fn |  |
| 18694 | `spaceFocus` | fn |  |
| 18699 | `spaceNum` | fn |  |
| 18704 | `spaceShare` | fn |  |
| 18712 | `spaceTimeText` | fn |  |
| 18716 | `pad` | fn |  |
| 18720 | `spaceBaseName` | fn |  |
| 18725 | `spaceScanEls` | fn |  |
| 18742 | `setSpaceScanBox` | fn | state: '' 跑动中 / 'ok' / 'err' / 'paused'，与 .wbs-sess-progress 的修饰类一致。 |
| 18777 | `hideSpaceScanBox` | fn |  |
| 18790 | `stopSpacePolling` | fn |  |
| 18794 | `spaceJobSub` | fn |  |
| 18802 | `renderSpaceJob` | fn |  |
| 18822 | `spaceRowHtml` | fn |  |
| 18833 | `spaceRestRow` | fn |  |
| 18841 | `renderSpaceEmpty` | fn |  |
| 18860 | `spaceConvLabel` | fn | 标题只在会话库里，扫描器已透传到 space.conversations，这里把它提为主标签、路径降为副标签。 |
| 18868 | `spaceSubText` | fn |  |
| 18887 | `spaceSortOf` | fn |  |
| 18895 | `spaceSortClick` | fn | 第一下 = 从大到小 / 从多到少（用户要的默认），再点同一列才反过来；换一列 = 新列重新从大到小。 |
| 18903 | `spaceSortName` | fn |  |
| 18910 | `spaceSortList` | fn | 原地排序会让「默认顺序」在第二次渲染时已经无从恢复。 |
| 18931 | `spaceSortHeadHtml` | fn | 文案保持中文原文，交给 i18n 扫描器整句替换（两条 tooltip 必须整句入词典，否则会被撕成中英混合）。 |
| 18949 | `spaceSortRender` | fn | 用最近一次结果重渲染。数据没变、只是顺序变了 —— 不打 daemon、也不重新扫描。 |
| 18956 | `onSpaceSortClick` | fn | 所以每次重渲染都不需要重新绑事件。 |
| 18990 | `renderSpaceResult` | fn |  |
| 19141 | `sharedHint` | fn | 共享项是 dataRoot 的直接子项，给几个高频的补一句人话解释，其余留空。 |
| 19159 | `scheduleSpacePoll` | fn |  |
| 19167 | `spaceReadError` | fn |  |
| 19176 | `pollSpaceScan` | fn |  |
| 19209 | `startSpaceScan` | fn |  |
| 19232 | `cancelSpaceScan` | fn |  |
| 19251 | `refreshSpaceScan` | fn | 进入空间页：正在跑就接管进度，否则用缓存结果秒出；没有缓存才提示扫描。 |
| 19283 | `buildSpacesPane` | fn |  |
| 19341 | `sessionDirtyResourceRecords` | fn |  |
| 19352 | `bindSessionDirtyMonitor` | fn |  |
| 19384 | `acMultiBindSessionResource` | fn |  |
| 19397 | `acMultiUnbindSessionResource` | fn |  |
| 19406 | `acMultiSchedule` | fn |  |
| 19415 | `acMultiSend` | fn |  |
| 19458 | `acMultiCheckSession` | fn |  |
| 19557 | `acMultiBindController` | fn |  |
| 19608 | `acMultiFinishSession` | fn |  |
| 19617 | `acMultiDetachController` | fn |  |
| 19626 | `acMultiProbeSidebarApproval` | fn |  |
| 19683 | `acPendingItemSessionId` | fn | 解析侧栏待确认 .conversation-item → 官方会话 id（title 匹配 acMulti.sessions，key 需稳定 id） |
| 19706 | `acCdpClick` | fn |  |
| 19714 | `acAutoApproveClickItem` | fn |  |
| 19733 | `acAutoApproveItemByTitle` | fn |  |
| 19745 | `acAutoApprovePendingOnce` | fn |  |
| 19883 | `acAutoApproveReleaseStale` | fn | 不依赖易滞留的 session.status（sidebar 途径可能残留 awaiting-approval）。只有仍待确认的会话才保留 episodes。 |
| 19928 | `acAutoApproveFastStart` | fn |  |
| 19938 | `acAutoApproveFastStop` | fn |  |
| 19942 | `acMultiDiscover` | fn |  |
| 19978 | `acStartMultiMonitor` | fn |  |
| 19997 | `acStopMultiMonitor` | fn |  |
| 20015 | `acStartMonitor` | fn |  |
| 20020 | `acStopMonitor` | fn |  |
| 20026 | `acRenderLog` | fn | 把已累积日志渲染进开发者工具卡片（buildEnhancePane 重建后恢复显示） |
| 20037 | `acMonitorStatusLabel` | fn |  |
| 20046 | `acMonitorSafeDetail` | fn |  |
| 20058 | `acRenderMonitorLogModal` | fn |  |
| 20110 | `wireAutoContinuePane` | fn |  |
| 20143 | `wireSessionControls` | fn | 会话模块控件绑定：暂存提示词/消息索引/快捷短语开关 + 快捷短语列表。面板每次打开重建时重绑。 |
| 20157 | `paintMdOptions` | fn |  |
| 20291 | `syncAutoContinue` | fn |  |
| 20295 | `applyAutoContinueState` | fn |  |
| 20308 | `syncAutoContinueMonitor` | fn | 按 daemon 状态启动/停止监控（注入后、增强页构建时、开关切换时都会调用） |
| 20318 | `ensureAutoContinueMonitor` | fn | 注入后无条件检查一次开关状态（不依赖打开增强页），根除"开关开着但监控没跑" |
| 20324 | `acCheckPromptOnOpen` | fn | 每次打开面板时校验：开关开着但本地自定义指令块已丢失（外部重写/误删）→ 请求 daemon 补写（不弹 toast） |
| 20358 | `startNoDisturbAutoApprove` | fn | —— 弹窗自动点允许（兜底，默认关）—— |
| 20376 | `stopNoDisturbAutoApprove` | fn |  |
| 20381 | `scheduleNdScan` | fn |  |
| 20385 | `ndQueueScanRoot` | fn |  |
| 20405 | `ndVisible` | fn | background cards are intentionally allowed through the structured gate. |
| 20427 | `ndNormalizeLabel` | fn |  |
| 20431 | `ndIsDecisionGroup` | fn | 容器是否构成「允许+拒绝」决策组：含 ≥2 个按钮，且其中一个是精确 once 允许选项 |
| 20439 | `ndClassifyApprovalCandidate` | fn |  |
| 20450 | `ndSessionIdForNode` | fn |  |
| 20456 | `ndApprovalContext` | fn |  |
| 20492 | `scanNoDisturbApproval` | fn |  |
| 20522 | `toNdAudit` | fn |  |
| 20533 | `isSessionBusy` | fn | 因此这里只保留兼容旧版 DOM 的最后降级分支。 |
| 20565 | `discoverSleepSessionBusy` | fn |  |
| 20596 | `isAnySessionBusy` | fn |  |
| 20610 | `startUntilDoneCheck` | fn |  |
| 20623 | `stopUntilDoneCheck` | fn |  |
| 20631 | `fmtDateTime` | fn | 渲染账号列表 |
| 20638 | `fmtDateTimeSeconds` | fn |  |
| 20645 | `fmtCredits` | fn |  |
| 20652 | `fmtCreditExpiry` | fn |  |
| 20665 | `creditTip` | fn |  |
| 20677 | `creditBarHtml` | fn |  |
| 20694 | `todayUsageHtml` | fn |  |
| 20702 | `accountStatusTagsHtml` | fn |  |
| 20707 | `checkinBadgeHtml` | fn |  |
| 20716 | `healthBadgeHtml` | fn | 而 title 不参与 i18n 文本节点走查，不用为它造一个带占位符的词条。 |
| 20732 | `modelRateLimitTip` | fn |  |
| 20741 | `modelRateLimitBadgeHtml` | fn |  |
| 20753 | `modelRateLimitPopoverHtml` | fn |  |
| 20770 | `modelRateLimitSummaryPopoverHtml` | fn |  |
| 20792 | `accountActivityDetailHtml` | fn |  |
| 20809 | `paintAccountDetailActivity` | fn |  |
| 20814 | `creditDetailHtml` | fn |  |
| 20818 | `creditBlockHtml` | fn |  |
| 20839 | `creditExpiryHint` | fn |  |
| 20852 | `nearestCreditExpiry` | fn |  |
| 20864 | `sortAccountsByCreditExpiry` | fn |  |
| 20884 | `reorderAccountCards` | fn |  |
| 20897 | `mergeAccountSnapshot` | fn |  |
| 20923 | `dailyProgressLabel` | fn |  |
| 20949 | `dailyRingsSvg` | fn |  |
| 20956 | `dailyRingsHtml` | fn |  |
| 20965 | `formatDailyTravelCountdown` | fn |  |
| 20976 | `dailyTravelCountdownText` | fn |  |
| 20982 | `dailyCatDetail` | fn |  |
| 21001 | `formatGrowthTaskDeadline` | fn |  |
| 21009 | `sortGrowthTasks` | fn |  |
| 21027 | `growthTaskActions` | fn |  |
| 21032 | `ensureGrowthTaskActions` | fn | 动作表只取一次（静态、零网络代价；失败时静默降级为「全部走官网」而不是报错打断面板）。 |
| 21044 | `growthAutoOf` | fn |  |
| 21048 | `growthAutoActionFor` | fn |  |
| 21057 | `startGrowthAuto` | fn |  |
| 21085 | `pollGrowthAuto` | fn |  |
| 21125 | `stopGrowthAutoPoll` | fn |  |
| 21133 | `ensureGrowthAutoStatus` | fn | daemon 侧保留作业态，所以问一次就能接上）。 |
| 21147 | `growthTaskRewardHtml` | fn |  |
| 21159 | `dailyProgressPopoverHtml` | fn |  |
| 21303 | `updateDailyProgressCells` | fn |  |
| 21327 | `refreshDailyProgressAccount` | fn |  |
| 21355 | `fetchDailyProgressForAccounts` | fn |  |
| 21382 | `accountCardLayoutKey` | fn |  |
| 21402 | `fmtBytes` | fn |  |
| 21412 | `fmtDuration` | fn |  |
| 21421 | `autoCopyTotalFailed` | fn |  |
| 21432 | `autoCopyConflictCounts` | fn | 是两回事，标题必须分开，否则用户看不出「要不要自己动手」这个关键差别。 |
| 21438 | `autoCopyConflictTitle` | fn |  |
| 21444 | `autoCopyConflictDetail` | fn |  |
| 21454 | `autoCopyMetricText` | fn | 片段各自是独立词条（值带尾随空格），拼进整句时不会被短词条撕成中英混合。 |
| 21476 | `shouldShowAutoCopy` | fn | 30 分钟后回收），面板就应当显示它并提供「继续同步」。 |
| 21482 | `autoCopyProgressEls` | fn |  |
| 21495 | `hideAutoCopyProgress` | fn |  |
| 21502 | `renderAutoCopyProgress` | fn | 保证 15/22 这样的比例在任何时刻含义都一致。 |
| 21607 | `scheduleAutoCopyHide` | fn |  |
| 21620 | `watchAutoCopyProgress` | fn | 观察当前活跃的复制任务。可在任何时刻重复调用（切号、打开面板、注入完成）。 |
| 21687 | `pollAutoCopyJob` | fn |  |
| 21694 | `tokenState` | fn | token 过期状态：< 7 天 / 已过期 -> 红字高亮 |
| 21706 | `cancelAccountAction` | fn |  |
| 21720 | `confirmAccountAction` | fn |  |
| 21731 | `render` | fn |  |
| 21877 | `maskAccountName` | fn |  |
| 21885 | `maskAccountId` | fn |  |
| 21896 | `applyAccountMask` | fn | 眼睛按钮 + 卡片文本联动：恢复上次选择，点击切换脱敏/明文 |
| 21923 | `toggleAccountMask` | fn |  |
| 21932 | `dailyOverview` | fn | 汇总只读已加载的账号状态；缺失/跨日的热力图不能计作已完成或未完成。 |
| 21942 | `paintDailyOverview` | fn |  |
| 21964 | `mountDailyOverview` | fn |  |
| 21977 | `stopIdentityCheck` | fn |  |
| 21986 | `identityView` | fn |  |
| 22011 | `identityMarkup` | fn |  |
| 22018 | `paintAccountIdentity` | fn |  |
| 22036 | `applyIdentity` | fn |  |
| 22065 | `checkIdentity` | fn |  |
| 22089 | `showAccountStatus` | fn |  |
| 22117 | `resumeIdentityCheck` | fn |  |
| 22129 | `refresh` | fn |  |
| 22170 | `updateAccountSummary` | fn |  |
| 22195 | `rotationToday` | fn |  |
| 22200 | `closeRotationNotice` | fn |  |
| 22211 | `showRotationNotice` | fn |  |
| 22237 | `place` | fn |  |
| 22293 | `formatRotationEta` | fn |  |
| 22302 | `formatRotationDuration` | fn |  |
| 22313 | `checkCreditRotationAfterSession` | fn |  |
| 22315 | `run` | fn |  |
| 22337 | `updateCheckinCells` | fn |  |
| 22427 | `fetchActivityForAccounts` | fn |  |
| 22436 | `worker` | fn |  |
| 22489 | `requestCredit` | fn |  |
| 22515 | `updateCreditSummaryFromAccounts` | fn |  |
| 22524 | `refreshCreditForAccount` | fn |  |
| 22556 | `fetchCreditsForAccounts` | fn | 积分查询按 200ms 节奏发起，允许请求重叠，避免前一个账号的慢接口阻塞后续账号。 |
| 22561 | `settleBatch` | fn |  |
| 22571 | `queryAccount` | fn |  |
| 22625 | `updateCreditCell` | fn |  |
| 22671 | `updateDebugPanel` | fn |  |
| 22691 | `onDebugKey` | fn |  |
| 22700 | `markHealthGeneration` | fn |  |
| 22709 | `isHealthStopControl` | fn |  |
| 22714 | `isHealthSendControl` | fn |  |
| 22891 | `mdqvT` | fn | 去重不用数组：直接在 tab 元素上打 __wbsAdoptSkip（随元素移除自动回收） |
| 22893 | `mdqvReadEnabled` | fn |  |
| 22896 | `mdqvWriteEnabled` | fn |  |
| 22899 | `mdqvReadAdopt` | fn |  |
| 22902 | `mdqvWriteAdopt` | fn |  |
| 22907 | `mdqvFindPathByName` | fn | 用产物文件名在页面里反查绝对路径（正文产物卡 / 产物面板条目都带 data-dir）。 |
| 22928 | `mdqvAdoptTick` | fn | 成本：一次 querySelector 实测 0.02 ms 级，600 ms 一次 ⇒ 可忽略。 |
| 22948 | `mdqvAdoptStart` | fn |  |
| 22962 | `mdqvFileUrl` | fn | 不编码会因空格/中文导致 fetch 失败；整体 encodeURI 又会把已有的 % 二次编码。 |
| 22974 | `mdqvNormPath` | fn | 「未编码绝对路径」，否则会拼出 file:///file:///… 或中文二次编码。 |
| 22986 | `mdqvShortPath` | fn | 完整路径仍放在 title 里可悬停查看。 |
| 22997 | `mdqvRootRect` | fn | 面板要贴住的区域：整个应用的可见区（#root），拿不到就退回 window。 |
| 23005 | `mdqvDefaultWidth` | fn | 默认宽度：对齐官方文档视图的观感（约内容区 1/3），并夹到可用范围。 |
| 23013 | `mdqvReadWidth` | fn |  |
| 23020 | `mdqvWriteWidth` | fn |  |
| 23033 | `mdqvPlace` | fn |  |
| 23044 | `mdqvDetachShellGuard` | fn |  |
| 23050 | `mdqvReapply` | fn | 重算并写回让位量。观察者与窗口 resize 都走这里。 |
| 23073 | `mdqvAttachShellGuard` | fn | 1936 ⇄ 2296 之间跳（连带把对话区右边缘推过我的面板左边缘）。两个节点都守。 |
| 23089 | `mdqvApplyShift` | fn | 对话区会滑到面板底下。用父容器当前宽度反推，两种状态都自洽。 |
| 23118 | `mdqvRestoreShift` | fn |  |
| 23150 | `wbsHlClass` | fn |  |
| 23159 | `wbsHighlight` | fn | 高亮入口：返回**已转义**的 HTML 片段。 |
| 23192 | `wbsSafeImg` | fn | 其余属性一律丢弃 —— 防止 md 里塞 onerror 之类的注入面。 |
| 23203 | `mdqvInline` | fn | &amp; 当 URL 二次转义」这类双重转义（URL 进属性位一律走 escAttr）。 |
| 23244 | `mdqvRender` | fn | 分隔线 / 行内语法。**刻意不做**数学与 mermaid —— 遇到就给一行提示，不静默丢内容。 |
| 23248 | `flushPara` | fn |  |
| 23253 | `flushQuote` | fn |  |
| 23258 | `flushList` | fn |  |
| 23263 | `flushAll` | fn |  |
| 23264 | `warn` | fn |  |
| 23265 | `closeFence` | fn |  |
| 23279 | `cellsOf` | fn |  |
| 23285 | `alignsOf` | fn |  |
| 23383 | `mdqvCopyText` | fn | 复制文本（面板内代码块的「复制」用；不依赖 mdqvOpen 内的 flash）。 |
| 23411 | `mdqvBindCodeCopy` | fn | 给代码块顶栏的「复制」按钮接线（面板内走真实监听器；导出的离线页走内联脚本）。 |
| 23426 | `mdqvClose` | fn |  |
| 23441 | `mdqvOpen` | fn |  |
| 23649 | `mdqvStandalone` | fn | 跟随系统深色偏好。样式刻意不复用注入页那份（那份依赖 --wb-* 变量，外部没有）。 |
| 23708 | `mdqvInstall` | fn |  |
| 23743 | `registerBuild` | fn |  |
| 23767 | `wbsTapAdClose` | fn |  |
| 23785 | `startSidebarAdGuard` | fn |  |
| 23795 | `hideHost` | fn |  |
| 23802 | `releaseHost` | fn |  |
| 23810 | `scan` | fn |  |
| 23839 | `onAdGuardVisible` | fn | 窗口重新可见时立刻扫一次：后台被节流期间冒出来的广告不该再等 1.5 秒。 |
| 23852 | `stop` | method |  |
| 23881 | `modelSwitchGuardHost` | fn |  |
| 23886 | `modelSwitchGuardMessage` | fn |  |
| 23898 | `modelSwitchGuardNotify` | fn |  |
| 23913 | `pollModelSwitchGuard` | fn |  |
| 23928 | `startModelSwitchGuard` | fn |  |
| 23940 | `stop` | method |  |
| 23956 | `start` | fn |  |
| 23969 | `destroyWidget` | fn |  |
| 23995 | `readPerfMode` | fn |  |
| 23998 | `applyPerfMode` | fn |  |
| 24023 | `initTitleTips` | fn | 滚动/切页/关面板立即收起。 |
| 24037 | `label` | fn |  |
| 24040 | `skip` | fn |  |
| 24048 | `textOf` | fn |  |
| 24052 | `place` | fn |  |
| 24066 | `show` | fn |  |
| 24085 | `hide` | fn |  |
| 24098 | `target` | fn |  |
| 24104 | `onOver` | fn |  |
| 24111 | `onOut` | fn |  |
| 24118 | `onKey` | fn |  |
| 24119 | `onScroll` | fn |  |
| 26298 | `refresh` | method |  |
| 26300 | `getLanguage` | method |  |
| 26301 | `setLanguage` | method |  |

## scripts/context-audit.js  （444 行 / 16 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 51 | `levelOf` | fn |  |
| 59 | `numberField` | fn |  |
| 67 | `safeStat` | fn |  |
| 76 | `countLines` | fn |  |
| 89 | `readFrontmatter` | fn | 解析 YAML frontmatter 里的 name / description（支持 `>`、`\|` 块标量）。 |
| 118 | `listSkills` | fn | 遍历若干根目录，收集全部 SKILL.md 的体积信息。 |
| 121 | `walk` | const |  |
| 150 | `auditMemory` | fn | 记忆/身份文件体积（这些是**每个会话都常驻**的）。 |
| 183 | `scanSessions` | fn |  |
| 211 | `occurrence` | const |  |
| 240 | `auditContext` | fn |  |
| 297 | `sessionScan` | const |  |
| 307 | `push` | const |  |
| 322 | `severity` | const |  |
| 351 | `severity` | const |  |
| 404 | `buildHandoff` | fn |  |

## scripts/context-fix.js  （194 行 / 8 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 28 | `dateStamp` | fn |  |
| 30 | `p` | const |  |
| 34 | `dirSize` | fn |  |
| 50 | `readActiveVersions` | fn |  |
| 57 | `plugins` | const |  |
| 75 | `listPruneTargets` | fn |  |
| 134 | `pruneSkillDupes` | fn |  |
| 178 | `applyContextFix` | fn |  |

## scripts/lib.js  （2643 行 / 136 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 63 | `isWbEncryptedEnvelope` | fn |  |
| 67 | `wdCompatContainsEncryptedFields` | fn |  |
| 75 | `wdCompatText` | fn | 信封字段的展示兜底：取钥不可用时显示占位而非整段密文/[object Object]。 |
| 81 | `wdCompatAuthToken` | fn | 只返回可直接用于 HTTP 的明文 token；信封不可用时返回空字符串。 |
| 87 | `wdCompatHasAuthCredential` | fn |  |
| 93 | `wdCompatLog` | fn |  |
| 100 | `wdCompatConfiguredExe` | fn | 校验的主程序路径；只在 Node/daemon 侧读取，注入到 renderer 的 compat 脚本不会触发。 |
| 122 | `wdCompatVersionedExeCandidates` | fn |  |
| 142 | `wdCompatWindowsExeCandidates` | fn |  |
| 167 | `wdCompatExeCandidates` | fn |  |
| 190 | `wdCompatStaticKey` | fn |  |
| 218 | `wdCompatEnvelopeAAD` | fn | AAD 构造抽出来供加密复用：写入时必须与打开时的 AAD 完全一致，否则客户端解不开。 |
| 220 | `lp` | const |  |
| 221 | `u32` | const |  |
| 228 | `wdCompatOpenEnvelope` | fn |  |
| 236 | `wdCompatDecryptAuthJson` | fn | 原地解密 JSON 中的全部 $wbEncrypted 信封字段；失败字段保留原值，不抛错。 |
| 238 | `walk` | const |  |
| 260 | `wdCompatEncryptAuthJson` | fn | 按原备份的字段信封加密刷新结果；密钥或模板不可用时拒绝写入，绝不降级明文。 |
| 265 | `inspect` | const |  |
| 275 | `seal` | const |  |
| 286 | `walk` | const |  |
| 305 | `samePath` | fn | ===================== [wd-compat] 适配层结束 ===================== |
| 309 | `isLegacyDataDir` | fn |  |
| 328 | `authDir` | fn |  |
| 332 | `safeAuthFileName` | fn |  |
| 338 | `normalizeAuthDomain` | fn |  |
| 349 | `tokenIssuerOrigin` | fn |  |
| 361 | `allowedAuthOrigins` | fn |  |
| 377 | `authRecordFromJson` | fn |  |
| 411 | `parseAuthFile` | fn |  |
| 422 | `parseAuthJson` | fn |  |
| 431 | `normalizeAccountImportJson` | fn |  |
| 454 | `listAuthRecords` | fn |  |
| 469 | `resolveCurrentAuth` | fn |  |
| 483 | `currentAuthFile` | fn |  |
| 487 | `resolveLogoutAuth` | fn |  |
| 500 | `defaultDataDir` | fn |  |
| 507 | `accountsDir` | fn |  |
| 510 | `metaFile` | fn |  |
| 514 | `workbuddyModelsFile` | fn |  |
| 518 | `isManagedProfileDataDir` | fn |  |
| 524 | `migrateLegacyModelBackups` | fn |  |
| 551 | `modelBackupsDir` | fn |  |
| 559 | `maskApiKey` | fn |  |
| 570 | `sanitizeModel` | fn | 模型列表摘要。默认脱敏 apiKey；UI 需要明文展示（模型页 cell / 编辑弹窗）时传 { revealKey: true }。 |
| 585 | `checkinDisplayValue` | fn |  |
| 596 | `modelsFilePrefersObject` | fn | 按「这个文件属于哪个 profile」决定形态，读和写共用同一判据。 |
| 606 | `buildModelsFileDoc` | fn | CodeBuddy 侧即使原文件是裸数组，也要输出成对象形态 —— 否则客户端的迁移永远不生效。 |
| 632 | `normalizeModelsFileFormat` | fn |  |
| 646 | `readModelsFile` | fn |  |
| 676 | `writeModelsFile` | fn |  |
| 689 | `modelBackupPath` | fn |  |
| 695 | `readModelBackup` | fn |  |
| 706 | `listModelBackups` | fn |  |
| 734 | `listOfficialModels` | fn |  |
| 739 | `readOfficialModel` | fn |  |
| 748 | `deleteOfficialModels` | fn |  |
| 760 | `backupOfficialModel` | fn |  |
| 774 | `writeModelBackup` | fn |  |
| 783 | `copyModelBackup` | fn |  |
| 794 | `editModelBackup` | fn |  |
| 813 | `deleteModelBackups` | fn |  |
| 836 | `enableModelBackup` | fn |  |
| 856 | `modelImportName` | fn |  |
| 860 | `importModels` | fn |  |
| 879 | `readMeta` | fn |  |
| 891 | `writeMeta` | fn |  |
| 901 | `canonicalWorkspace` | fn | 使用稳定路径键，不要求路径当前存在（空间可能已被移动或卸载）。 |
| 913 | `ensureAutoCopyMeta` | fn |  |
| 980 | `readAutoCopyConfig` | fn |  |
| 1002 | `autoCopyRuleKey` | fn |  |
| 1006 | `getAutoCopyRules` | fn |  |
| 1034 | `dedupeAutoCopySessionRows` | fn | row (the SQL callers order newest activity first) for plans and UI counts. |
| 1049 | `setAutoCopyAllSessions` | fn |  |
| 1057 | `isAutoCopySessionSelected` | fn |  |
| 1067 | `setAutoCopyRule` | fn |  |
| 1110 | `addLineageMember` | fn |  |
| 1117 | `getAutoCopySession` | fn |  |
| 1127 | `getAutoCopySessionMembers` | fn | the copier repair stale mappings without creating another row. |
| 1148 | `getAutoCopySessionMemberRecords` | fn | not only the account that happened to be active during the switch. |
| 1169 | `selectLatestAutoCopyMember` | fn | files.  Ties are resolved by member order so repeated switches stay stable. |
| 1184 | `ensureAutoCopySessions` | fn |  |
| 1208 | `ensureAutoCopySession` | fn |  |
| 1231 | `collectAutoCopyDuplicates` | fn |  |
| 1248 | `normalizeAutoCopyLineages` | fn |  |
| 1277 | `mergeAutoCopyLineages` | fn |  |
| 1332 | `addAutoCopySessionMember` | fn |  |
| 1354 | `removeAutoCopySessionMember` | fn | intentionally leaves the lineage and other account members intact. |
| 1389 | `pickArchivedCrossAccountTargets` | fn | 「同 lineage 且主账号那份确为 archived」的前置筛选在 daemon 侧 collectArchivedCopyState 完成。 |
| 1460 | `moveAutoCopySession` | fn |  |
| 1479 | `removeAutoCopySession` | fn |  |
| 1520 | `collectLineageMembersForDelete` | fn | 返回 [{ uid, id, lineageId }]；uid 可能为空（脏索引），id 必有值。 |
| 1535 | `addLink` | const |  |
| 1606 | `isAutoCopySuppressed` | fn |  |
| 1617 | `getSuppressedLineagesForTarget` | fn | 避免逐行读 meta。 |
| 1632 | `isAutoCopySuppressedForTarget` | fn | 便捷写法：自己读一次 meta。调用方已经有 config 时用 isAutoCopySuppressed(config, ...) 更省。 |
| 1639 | `setAutoCopySuppression` | fn |  |
| 1656 | `clearAutoCopySuppression` | fn |  |
| 1669 | `clearLineageSuppressions` | fn |  |
| 1705 | `resolveSessionDeletePlan` | fn |  |
| 1718 | `buildLocal` | const |  |
| 1734 | `buildCascade` | const |  |
| 1762 | `removeAutoCopyAccount` | fn |  |
| 1786 | `resolveMappingLineage` | fn |  |
| 1797 | `getAutoCopyMapping` | fn | while all persisted keys use lineageId + targetUid. |
| 1803 | `setAutoCopyMapping` | fn |  |
| 1815 | `deleteAutoCopyMapping` | fn |  |
| 1833 | `getAutoCopyLineageSyncedAt` | fn |  |
| 1852 | `setAutoCopyLineageSyncedAt` | fn |  |
| 1869 | `getAutoCopyJudge` | fn |  |
| 1873 | `setAutoCopyJudge` | fn |  |
| 1884 | `logFile` | fn |  |
| 1887 | `backupPath` | fn |  |
| 1892 | `retireLogoutMarker` | fn | WorkBuddy ignores auth files while this marker exists; retire it after a switch. |
| 1933 | `migrateLegacyDataDir` | fn |  |
| 1978 | `ensureDirs` | fn |  |
| 1989 | `readAuthFile` | fn | 读取登录信息文件并抽取账号关键字段（不返回令牌内容） |
| 2002 | `updateMeta` | fn | 残留 lastLogin 标记，也不得覆盖切换路径建立的绑定关系。 |
| 2027 | `backupAuthFile` | fn |  |
| 2047 | `backupCurrent` | fn | （真实事故：s 账号备份曾被 2026-08-21 存档覆盖成 8-19 的 token）。 |
| 2066 | `resolveAuthTarget` | fn |  |
| 2072 | `sameChannel` | const |  |
| 2107 | `getAccountOrder` | fn | 账号展示顺序保存在 profile 元数据中，不改写登录备份格式。0 表示未排序，排在末尾。 |
| 2111 | `setAccountOrder` | fn |  |
| 2131 | `setAccountNote` | fn | 备注仅写入当前 profile 的元数据，保留认证备份和其他账号设置。 |
| 2143 | `listAccounts` | fn | 列出所有已备份账号（直接读备份文件提取展示字段，按最近刷新时间倒序） |
| 2202 | `deleteAuthFilesForUid` | fn | 的根因：删除只清了 backups 目录，auth 目录里残留的存档会在下一次扫描时复活账号。 |
| 2234 | `deleteAccount` | fn | 永久删除某个账号的备份文件（不影响当前登录） |
| 2283 | `mirrorOfficialAuthStore` | fn |  |
| 2315 | `tmpQ` | const |  |
| 2351 | `syncOfficialAuthFromSource` | fn |  |
| 2408 | `tmpQ` | const |  |
| 2431 | `authCredentialFacts` | fn | 解析 auth 原始字节的凭证时效（只读，不修改入参的磁盘内容）。 |
| 2449 | `authCredentialNewer` | fn | a 是否严格比 b 新（任一时效字段更大即视为更新）。 |
| 2458 | `officialAuthStorePath` | fn | 计算官方认证存储路径：<WORKBUDDY_CONFIG_DIR 或 dataRoot>/auth/<basename>。 |
| 2470 | `switchTo` | fn |  |

## scripts/win-launcher.js  （2031 行 / 105 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 114 | `injectRetryDelay` | fn | 24 次合计覆盖约 60 秒。WorkBuddy 维持原样。 |
| 124 | `log` | fn |  |
| 131 | `sleep` | fn | ---------- 小工具 ---------- |
| 133 | `readApiToken` | fn |  |
| 140 | `localApiHeaders` | fn |  |
| 145 | `readUiPortFile` | fn |  |
| 149 | `writeUiPortFile` | fn |  |
| 158 | `useUiPort` | fn |  |
| 165 | `configureUiPort` | fn |  |
| 190 | `relaunchWithDesktopShell` | fn |  |
| 207 | `runHiddenPowerShell` | fn |  |
| 236 | `showWindowsMessageBox` | fn |  |
| 242 | `showWindowsNotification` | fn |  |
| 253 | `powershellQuote` | fn |  |
| 257 | `reportAndExit` | fn |  |
| 262 | `validCdpPort` | fn |  |
| 266 | `readCdpPortFile` | fn |  |
| 273 | `writeCdpPortFile` | fn |  |
| 282 | `cdpPortCandidates` | fn |  |
| 285 | `add` | const |  |
| 293 | `portOpen` | fn |  |
| 302 | `isLocalPortAvailable` | fn |  |
| 306 | `finish` | const |  |
| 321 | `reserveEphemeralCdpPort` | fn |  |
| 325 | `finish` | const |  |
| 338 | `httpGet` | fn |  |
| 350 | `httpPost` | fn |  |
| 364 | `isWorkBuddyCdp` | fn |  |
| 368 | `isWorkBuddyCdpAt` | fn |  |
| 387 | `configureCdpPort` | fn |  |
| 419 | `strictPowerShellLines` | fn |  |
| 429 | `bestEffortPowerShellLines` | fn |  |
| 438 | `powershellLiteral` | fn |  |
| 443 | `getWorkBuddyProcesses` | fn | 通过 CIM 查询当前 profile 主程序的路径、父 PID 和命令行；命令行正文绝不写入日志/Sentry。 |
| 462 | `daemonRunning` | fn | 仅保留为本地端口诊断；daemon 启动成功必须走 exactDaemonStatus 完整身份校验。 |
| 466 | `isPrewarmProcess` | fn |  |
| 470 | `workBuddyProcesses` | fn |  |
| 485 | `tasklistProcessIds` | fn | 只读诊断：tasklist 结果仅写入失败快照，绝不进入任何 taskkill 参数或退出判定。 |
| 501 | `processCdpPort` | fn |  |
| 507 | `processHasCdpArg` | fn |  |
| 511 | `processDiagnostics` | fn |  |
| 532 | `logProcessDiagnostics` | fn |  |
| 540 | `requireWorkBuddyClosedBeforeLaunch` | fn | 通过 quitWorkBuddy() 对当前 profile 的已验证进程做精确重启。 |
| 556 | `readDaemonVersion` | fn |  |
| 564 | `readDaemonIdentity` | fn |  |
| 577 | `findNode` | fn | ---------- 定位 node（安装包内置优先，WorkBuddy 托管运行时次之，最后 PATH） ---------- |
| 617 | `findWorkBuddy` | fn |  |
| 619 | `tryFile` | const |  |
| 644 | `addCandidate` | const |  |
| 651 | `psQuote` | const |  |
| 737 | `psLiteral` | const |  |
| 763 | `listenerPids` | fn |  |
| 779 | `queryNodeProcesses` | fn |  |
| 806 | `uniqueNodeProcess` | fn |  |
| 818 | `hasAnyNodeProcess` | fn | 多个 daemon，所以这里只要**存在任一**即可，不能用 uniqueNodeProcess（它要求唯一）。 |
| 826 | `readWatchdogPid` | fn |  |
| 838 | `watchdogState` | fn |  |
| 896 | `validateDaemonProcess` | fn |  |
| 908 | `exactDaemonStatus` | fn |  |
| 925 | `readStatus` | fn |  |
| 932 | `authenticatedElevatedDaemonStatus` | fn |  |
| 944 | `waitForExactDaemon` | fn |  |
| 958 | `killVerifiedNodeProcess` | fn |  |
| 978 | `authorizeDaemonTermination` | fn |  |
| 991 | `removeWatchdogPidIf` | fn |  |
| 998 | `stopDaemonByPort` | fn |  |
| 1042 | `ensureDaemon` | fn |  |
| 1111 | `workBuddyRunning` | fn | ---------- 2/3. WorkBuddy CDP 处理 ---------- |
| 1115 | `runTaskkill` | fn |  |
| 1119 | `finish` | const |  |
| 1132 | `waitForWorkBuddyExit` | fn |  |
| 1141 | `exitSnapshot` | fn |  |
| 1149 | `killForExit` | fn |  |
| 1166 | `killVerifiedWorkBuddyProcess` | fn |  |
| 1184 | `quitWorkBuddy` | fn |  |
| 1223 | `launchWorkBuddy` | fn |  |
| 1250 | `waitForWorkBuddyCdp` | fn |  |
| 1257 | `start` | const |  |
| 1318 | `findNextAvailableCdpPort` | fn |  |
| 1327 | `injectNow` | fn |  |
| 1363 | `injectNowOrPending` | fn |  |
| 1374 | `hasElevatedSessionConsent` | fn |  |
| 1382 | `nativeHelperPath` | fn |  |
| 1386 | `runNativeHelper` | fn |  |
| 1402 | `nativeWorkBuddyProcessSummary` | fn |  |
| 1425 | `nativeWorkBuddyDiscoverySummary` | fn |  |
| 1429 | `nativeWorkBuddyRunning` | fn |  |
| 1436 | `stopNativeWorkBuddy` | fn |  |
| 1467 | `isAccessDeniedStopError` | fn |  |
| 1484 | `tryStopNativeWorkBuddy` | fn |  |
| 1499 | `findWorkBuddyNative` | fn |  |
| 1511 | `add` | const |  |
| 1610 | `stopVerifiedLegacyManagedLifecycle` | fn |  |
| 1618 | `nativeDaemonDiagnostics` | fn |  |
| 1657 | `nativeCdpDiagnostics` | fn |  |
| 1682 | `nativeDaemonStatusMatches` | fn |  |
| 1699 | `waitForNativeDaemon` | fn |  |
| 1718 | `stopNativeLifecycle` | fn |  |
| 1728 | `ensureDaemonNative` | fn |  |
| 1745 | `startWatchdog` | const |  |
| 1758 | `waitWithProgress` | const |  |
| 1783 | `waitForWorkBuddyCdpNative` | fn |  |
| 1786 | `start` | const |  |
| 1839 | `nativeLaunchFailed` | fn |  |
| 1846 | `nativeStartupMain` | fn |  |

## scripts/growth-tasks.js  （1770 行 / 65 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 105 | `isMpTaskCode` | fn |  |
| 113 | `boundedText` | fn | --------------------------------------------------------------------------- |
| 117 | `nonNegativeInt` | fn |  |
| 123 | `randomHex32` | fn | 32 位 hex 随机串（替代上游 crypto/rand 的 NewMessageID 形态）。 |
| 143 | `deriveId` | fn |  |
| 161 | `desktopFingerprint` | fn |  |
| 192 | `webFingerprint` | fn | Web 端指纹（浏览器形状，仅 web 域页面行为类任务用）。 |
| 209 | `mpFingerprint` | fn | 小程序端指纹（appservice 形状）。 |
| 234 | `assertFingerprintComplete` | fn |  |
| 244 | `desktopEvent` | fn | --------------------------------------------------------------------------- |
| 257 | `desktopChatSequence` | fn |  |
| 321 | `desktopBuddyAppSequence` | fn |  |
| 324 | `mk` | const |  |
| 337 | `automationCreateEvent` | fn | 「定时任务创建成功」单事件。 |
| 347 | `desktopTemplateUseSequence` | fn | 「使用模板创建任务」事件组（template_5 计数）。 |
| 360 | `desktopPlaybookPromptSequence` | fn | 「灵感案例做同款」事件组（playbook_prompt 计数）。 |
| 380 | `desktopDesignCanvasSequence` | fn | 「设计创意画布」事件组（create_canvas 计数，+300 分）。 |
| 398 | `normalizeExpert` | fn | 专家市场条目的最小形状。 |
| 415 | `desktopExpertSummonSequence` | fn | 「召唤平台专家」三连事件。 |
| 439 | `desktopExpertActualUseEvent` | fn |  |
| 453 | `desktopSkillInfoEvent` | fn | skill_1 判据事件（skill_info，需 JOIN 真实会话的服务端 requestId）。 |
| 472 | `chatRequestSendEvent` | fn |  |
| 516 | `mpChatRequestSendEvent` | fn | 小程序口径 chat_request_send（school 域 chat_3_times / Sequential_Tasks_1 判据）。 |
| 539 | `mpSchoolSeasonChatEvent` | fn | school_season 判据事件：mp chat_request_send + activityId。 |
| 560 | `buildTaskActions` | fn |  |
| 775 | `inNightWindow` | fn | 夜猫子计数窗口判定（本地时区 23:00–08:00）。 |
| 786 | `taskActionIndex` | fn | 任务在动作表中的下标（依赖序；未知返回大值）。 |
| 801 | `planAutoRun` | fn |  |
| 869 | `resolveFetch` | fn | --------------------------------------------------------------------------- |
| 880 | `resolveApiHost` | fn |  |
| 889 | `unwrapEnvelope` | fn | 归一化上游信封：{code,msg,data} ⇒ data；非 0 code 抛错。 |
| 898 | `postJson` | fn |  |
| 931 | `getJson` | fn |  |
| 958 | `bearerHeaders` | fn |  |
| 970 | `reportDesktopEvent` | fn |  |
| 990 | `reportWebEvent` | fn | Web 指纹事件上报 → {webBase}/v2/report（页面行为类任务，如 Library_read）。 |
| 1014 | `reportMpEvent` | fn | 小程序指纹事件上报 → {codebuddyBase}/v2/report。 |
| 1036 | `reportChatActivity` | fn | 成长域活跃上报（chat_request_send）→ {billingBase}/v2/report。 |
| 1063 | `realChat` | fn |  |
| 1140 | `extractRealRequestId` | fn | 从 SSE 文本里抽第一个服务端 requestId（纯函数，便于回归）。 |
| 1157 | `fetchMarketExperts` | fn | 拉取专家市场真实列表（expert_actual_use 的 id 必须真实存在，编造不计数）。 |
| 1171 | `setAppearanceTheme` | fn | 设置官方外观主题（Hp_Appearance 前半段）。 |
| 1192 | `readTaskState` | fn |  |
| 1195 | `pick` | const |  |
| 1211 | `normalizeTaskRow` | fn |  |
| 1225 | `listTasks` | fn | 拉取任务列表（默认口径；mp 口径请用 listTasksMp）。 |
| 1233 | `listTasksMp` | fn | 拉取小程序口径任务列表（默认列表不含 mp 专属码）。 |
| 1246 | `acceptTasks` | fn | 批量接受任务（accept 是「报名」，不产生进度，可幂等重放）。 |
| 1247 | `list` | const |  |
| 1257 | `acceptTasksMp` | fn | mp 口径批量接受。 |
| 1258 | `list` | const |  |
| 1280 | `claimReward` | fn |  |
| 1289 | `parse` | const |  |
| 1322 | `claimRewardMp` | fn | 领奖（mp 口径）。 |
| 1342 | `buddyAgreement` | fn | Buddy 协议同意 / 领养（first_buddy 链路）。 |
| 1347 | `buddyFirst` | fn |  |
| 1363 | `acceptWithVerify` | fn |  |
| 1386 | `findTaskWaiting` | fn |  |
| 1402 | `createRunner` | fn |  |
| 1419 | `mkConvId` | const |  |
| 1425 | `findTask` | const |  |
| 1549 | `runTaskAction` | fn |  |
| 1609 | `progressText` | fn |  |
| 1622 | `runAutoRun` | fn |  |
| 1629 | `emit` | const | 刻意吞掉回调自身的异常 —— 进度汇报失败不该把整轮任务带崩。 |

## scripts/automation.js  （1251 行 / 48 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 100 | `storePath` | fn |  |
| 102 | `clone` | fn |  |
| 104 | `safeId` | fn |  |
| 123 | `readAutomations` | fn |  |
| 145 | `countAutomationsOnDisk` | fn | 只读探测磁盘上的条目数；读不到时返回 `null`（表示「未知」，**不是** 0）。 |
| 149 | `writeAutomations` | fn |  |
| 169 | `configureAutomationRuntime` | fn |  |
| 170 | `isTaskCompatible` | fn |  |
| 174 | `isSupportedTaskSchema` | fn |  |
| 176 | `normalizeTask` | fn |  |
| 199 | `normalizeTrigger` | fn |  |
| 214 | `canManuallyRunTask` | fn | Legacy single triggers remain valid; a types array explicitly selects multiple events. |
| 221 | `taskMatchesEvent` | fn |  |
| 228 | `validateSchedule` | fn |  |
| 242 | `localScheduleSlot` | fn |  |
| 255 | `createScheduleTicker` | fn |  |
| 313 | `taskIsPassiveCleanup` | fn | monopolizing the renderer for their entire observation window. |
| 335 | `stepsContainCheckin` | fn |  |
| 341 | `taskNeedsPanelClosed` | fn |  |
| 342 | `walk` | const |  |
| 351 | `builtinContentHash` | fn |  |
| 366 | `installBuiltinTask` | fn |  |
| 385 | `writeMarker` | const |  |
| 386 | `managedMarker` | const |  |
| 440 | `adoptBuiltinTask` | fn |  |
| 468 | `validateLocator` | fn |  |
| 479 | `validateSteps` | fn |  |
| 539 | `validateTask` | fn |  |
| 564 | `createSafetyReviewTask` | fn |  |
| 599 | `interpolate` | fn |  |
| 609 | `resolveValue` | fn |  |
| 621 | `getPath` | fn |  |
| 623 | `compare` | fn |  |
| 637 | `safeLogParam` | fn |  |
| 648 | `capabilityText` | fn |  |
| 729 | `agentBridgePaths` | fn |  |
| 741 | `atomicWriteText` | fn |  |
| 756 | `agentGuideText` | fn |  |
| 775 | `ensureAgentBridge` | fn |  |
| 785 | `safeRequestId` | fn |  |
| 790 | `createAgentRequest` | fn |  |
| 831 | `importAgentInbox` | fn |  |
| 876 | `locatorExpression` | fn |  |
| 890 | `executeTask` | fn |  |
| 896 | `pad` | const |  |
| 911 | `assertActive` | const |  |
| 917 | `runSteps` | const |  |
| 936 | `runStep` | const |  |

## scripts/session-sync.js  （1116 行 / 51 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 34 | `canonicalTranscriptRecord` | fn | fields so an account round-trip does not become a false content conflict. |
| 46 | `canonical` | fn |  |
| 56 | `safePath` | fn |  |
| 68 | `safePathAsync` | fn |  |
| 84 | `readSessionSizes` | fn | concurrent scans, never the size/file count of a session itself. |
| 92 | `stat` | fn |  |
| 99 | `base` | fn |  |
| 108 | `visit` | fn |  |
| 147 | `aliasesEqual` | fn |  |
| 159 | `readSnapshot` | fn | only when computed for the same aliases. |
| 174 | `safePathFast` | fn |  |
| 186 | `attachBytes` | fn |  |
| 202 | `cached` | fn |  |
| 210 | `visit` | fn |  |
| 315 | `validSessionId` | fn |  |
| 319 | `sameFileStat` | fn |  |
| 324 | `hashFileAsync` | fn |  |
| 336 | `readStableBytesAsync` | fn |  |
| 343 | `readTranscriptAsync` | fn |  |
| 390 | `readSnapshotAsync` | fn |  |
| 401 | `safePathFastAsync` | fn |  |
| 417 | `cached` | fn |  |
| 426 | `visit` | fn |  |
| 527 | `readSessionFingerprintAsync` | fn | workspace backup directories are excluded because they are local-only data. |
| 533 | `addStat` | const |  |
| 544 | `addDirectoryChildren` | const |  |
| 578 | `readSessionQuickFingerprintAsync` | fn | catches file creation/removal without enumerating every project/session file. |
| 582 | `add` | const |  |
| 616 | `compareSnapshots` | fn |  |
| 642 | `selectTargetSnapshot` | fn | only hashes while scanning, so duplicate workspaces do not accumulate in RAM. |
| 684 | `longestFirst` | const |  |
| 701 | `unchanged` | fn |  |
| 706 | `removeSyncBackup` | fn |  |
| 710 | `removeSyncBackupAsync` | fn |  |
| 717 | `pruneSyncBackups` | fn | when the daemon starts so old versions cannot grow the data directory forever. |
| 747 | `inspectSyncBackups` | fn | contents never leave the machine and are never included in the response. |
| 752 | `sizeOf` | const |  |
| 785 | `targetRelative` | fn |  |
| 789 | `changedTargetFiles` | fn |  |
| 807 | `rebindTranscriptLine` | fn | message IDs and user text can legitimately contain the same string. |
| 838 | `reboundTranscriptInfo` | fn |  |
| 848 | `targetBytes` | fn |  |
| 864 | `applySnapshot` | fn |  |
| 893 | `save` | const |  |
| 901 | `verifyPublished` | const |  |
| 966 | `unchangedAsync` | fn |  |
| 972 | `targetBytesAsync` | fn |  |
| 985 | `existingHashAsync` | fn |  |
| 990 | `applySnapshotAsync` | fn |  |
| 1032 | `save` | const |  |
| 1040 | `verifyPublished` | const |  |

## scripts/api-gateway.js  （756 行 / 30 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 78 | `gatewayDownloadCandidates` | fn |  |
| 100 | `isForkedGateway` | fn | 当前是否为本仓 fork 版（版本号形如 1.13.1-panel-wd9）。fork 版绝不允许退回上游原版。 |
| 105 | `gatewayDownloadBase` | fn | 把候选源拼成 `gh-proxy` 前置的真实下载前缀（镜像只改传输不改字节，靠 SHA-256 兜底）。 |
| 110 | `gatewayPaths` | fn |  |
| 126 | `assertSafeRelativePath` | fn |  |
| 137 | `parseChecksums` | fn | 从 checksums.txt（`<sha256>  <文件名>` 每行一条）里取指定资产的期望摘要（小写；取不到返回 ''）。 |
| 150 | `sha256` | fn | 文件/缓冲区的 sha256（十六进制小写）。 |
| 162 | `listZipEntries` | fn |  |
| 203 | `readZipEntry` | fn | 解压单个条目为 Buffer（数据偏移以**本地头**为准：本地头的 extra 长度可能与中央目录不同）。 |
| 225 | `extractZipToDir` | fn |  |
| 259 | `buildAuthDocument` | fn |  |
| 286 | `writeAuthDocuments` | fn | 写出 auths/<prefix>-<uid>.json（文件名必须匹配官方 `workbuddy*.json` 的扫描规则）。 |
| 321 | `syncAuthDocuments` | fn |  |
| 384 | `buildGatewayConfig` | fn |  |
| 392 | `isObj` | const |  |
| 393 | `merge` | const |  |
| 441 | `readGatewayState` | fn | 读 WorkDaddy 侧状态（缺失/损坏一律给出「未安装」的默认值，不抛错）。 |
| 451 | `writeGatewayState` | fn | 原子写状态（tmp + rename）。**不写 api_key 明文**，只写指纹与长度。 |
| 471 | `normalizeThinkingLevel` | fn | 归一化一个思考档位；非法值返回 ''（**不猜、不编造**）。 |
| 488 | `unwrapProxyUrl` | fn |  |
| 503 | `gatewaySameOrigin` | fn |  |
| 529 | `toWorkbuddyModelEntry` | fn |  |
| 578 | `gatewayModelState` | fn |  |
| 631 | `mergeGatewayModels` | fn |  |
| 636 | `incoming` | const |  |
| 637 | `stripPrefix` | const |  |
| 638 | `same` | const |  |
| 702 | `unmergeGatewayModels` | fn | 撤销：按名单把本插件写入的条目摘掉（**纯函数**；名单来自 gateway 状态文件）。 |
| 710 | `apiKeyHint` | fn | api_key 的展示用指纹（只回前 6 位 + 长度，够确认是不是同一把，又不泄漏）。 |
| 717 | `generateApiKey` | fn | 生成本地 api_key（32 字节 base64url，约 43 字符）。 |

合计 **2304** 个函数。
