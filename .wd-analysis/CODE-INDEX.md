# 代码索引（自动生成，勿手改）

> 由 `.wd-analysis/gen-code-index.js` 生成 · 2026-12-28 14:52:56
> 用途：定位大文件里的函数，**替代「grep 整个文件」**（索引按需读，不常驻上下文）。
> 查法：`node .wd-analysis/gen-code-index.js --grep <关键词>`

## scripts/daemon.js  （22034 行 / 736 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 67 | `resolveDaemonPrivilege` | fn |  |
| 309 | `readAutomationsTolerant` | fn |  |
| 384 | `dshOpsFindNodeExe` | fn | 探测 WorkBuddy 自带的 node（mcp.json 里 dsh-ops 条目需要绝对路径）。 |
| 397 | `dshOpsInspectDir` | fn | 读某目录下的部署状态（不抛异常）。 |
| 417 | `dshOpsReadMcp` | fn | 读 mcp.json（严格：存在但损坏时抛错，绝不覆盖用户配置）。 |
| 427 | `dshOpsStatus` | fn | 综合状态：安装 / 注册 / 启用。 |
| 456 | `dshOpsHttpGet` | fn | 下载（跟随重定向，120s 超时，200MB 上限）。 |
| 484 | `dshOpsUntar` | fn | 最小 tar 解析（npm tarball 为 ustar；只取普通文件，其余跳过）。 |
| 505 | `dshOpsVerifyIntegrity` | fn | sha512 完整性校验（integrity 形如 sha512-<base64>）。 |
| 513 | `dshOpsRegister` | fn | 把 dir 写成 mcp.json 的 dsh-ops 一条（幂等，保留既有 disabled 状态；顺手清 0.3.0 残留的 fastctx）。 |
| 527 | `dshOpsInstall` | fn | 安装：复用已有部署优先；否则从 npm 下载并校验后落盘。 |
| 584 | `dshOpsToggle` | fn | 启用 / 停用（只改 mcp.json 两条的 disabled）。 |
| 595 | `dshOpsUninstall` | fn | 从 mcp.json 注销；purge=true 时另删 WorkDaddy 自己装的目录（有 manifest 才删）。 |
| 1003 | `persistScheduleLedger` | fn |  |
| 1013 | `noteScheduleSlot` | fn | 槽位命中时登记「这一刻本该发生一次发送」（由 createScheduleTicker 的 onSlot 回调触发） |
| 1033 | `recordScheduleSlotOutcome` | fn | 运行结束后回填结果。只有登记过的槽位才回填（手动/事件/interval 运行不带 slot） |
| 1053 | `scheduleVerifyNotify` | fn |  |
| 1063 | `runScheduleVerify` | fn | 一拍：找出「该发而没发成」的槽位 → 写桌面人话报告 + 弹一次汇总提示 + 标记已上报 |
| 1070 | `nameOf` | const |  |
| 1120 | `waitForManualCdpReady` | fn |  |
| 1130 | `loadApiToken` | fn | 用 wx + 重读避免两个 watchdog 进程启动竞态时各自生成一枚 token。 |
| 1131 | `valid` | const |  |
| 1157 | `diagnosticsEnabled` | fn |  |
| 1165 | `redactDiagnosticText` | fn |  |
| 1178 | `shouldPersistBreadcrumb` | fn |  |
| 1184 | `validCdpPort` | fn |  |
| 1188 | `readCdpPortFile` | fn |  |
| 1198 | `writeCdpPortFile` | fn |  |
| 1213 | `readUiPortFile` | fn |  |
| 1217 | `writeUiPortFile` | fn |  |
| 1232 | `cdpPortCandidates` | fn |  |
| 1234 | `add` | const |  |
| 1242 | `isLocalPortAvailable` | fn |  |
| 1246 | `finish` | const |  |
| 1261 | `findAvailableCdpPort` | fn |  |
| 1268 | `selectCdpPort` | fn |  |
| 1326 | `updateBusy` | fn |  |
| 1330 | `updateSnapshot` | fn |  |
| 1338 | `sameUpdate` | fn |  |
| 1342 | `reportUpdateError` | fn |  |
| 1348 | `recoverUpdateAttempt` | fn |  |
| 1372 | `updateSourceOrder` | fn | 源尝试顺序：粘性源优先，其余按 UPDATE_SOURCES 定义顺序补齐 |
| 1377 | `updateDebug` | fn |  |
| 1378 | `scrub` | const |  |
| 1408 | `writeUpdateAttempt` | fn |  |
| 1419 | `macWorkDaddyAppPath` | fn |  |
| 1442 | `resolveApplyUpdateVbs` | fn |  |
| 1461 | `semverCompare` | fn | 简单 semver 比较：a > b → 1，a < b → -1，相等 → 0（忽略预发布后缀） |
| 1474 | `hardTimeout` | fn | 这里用独立定时器到点强制 destroy + reject，保证「检查更新」不会长时间挂着。返回取消函数。 |
| 1486 | `httpsGet` | fn | 带超时的 HTTPS GET（返回 statusCode + body + headers） |
| 1515 | `githubAuthHeaders` | fn |  |
| 1525 | `latestTagViaHtml` | fn | 这条路径不消耗 GitHub API 配额，是 API 被限流时的兜底检测手段（拿不到资产名与 SHA-256）。 |
| 1549 | `deterministicAssetURL` | fn | 用于 API 被限流、只剩「网页检测」时的下载兜底；URL 可用不代表有 SHA-256。 |
| 1556 | `selectUpdateAsset` | fn |  |
| 1564 | `validUpdateIdentity` | fn |  |
| 1572 | `updateTargetPath` | fn |  |
| 1578 | `shaFromReleasePage` | fn | 网页兜底专用：从 Release 页面正文取当前 profile 安装包的 SHA-256（不消耗 API 配额）。 |
| 1590 | `parseSha256` | fn | 多渠道发布只接受与安装包名称绑定的摘要，展示文案长度不影响校验。 |
| 1600 | `parseSha256Map` | fn | Gitee 镜像没有 asset.digest 字段，多资产发布必须在 notes 里逐文件给哈希。 |
| 1610 | `normalizeAssetSha256` | fn |  |
| 1615 | `expectedUpdateSha256` | fn |  |
| 1620 | `checkUpdate` | fn | 仅检查阶段允许刷新元数据，安装就绪状态只对原目标有效。 |
| 1633 | `checkUpdateOnce` | fn |  |
| 1711 | `applyCache` | const | 二次兜底：读上次成功缓存。只认同一仓库的缓存，避免换源后读到旧数据。 |
| 1778 | `versionCheckPayload` | fn | 「关于」页需要的版本汇总字段 |
| 1801 | `updateDownloadCandidates` | fn |  |
| 1807 | `updateDownloadChannel` | fn |  |
| 1819 | `invalidUpdateResponse` | fn |  |
| 1825 | `probeUpdateRoute` | fn | 每条线路共用一个截止时间，重定向不会延长测速。 |
| 1829 | `cancel` | const |  |
| 1842 | `visit` | fn |  |
| 1876 | `rankUpdateRoutes` | fn |  |
| 1897 | `preferFasterRoute` | fn |  |
| 1903 | `downloadUpdate` | fn |  |
| 1920 | `streamUpdateAsset` | fn | 单通道流式下载：跟随 302 但不覆写 updateState.dmgUrl（否则失败后无法回退其它候选） |
| 1926 | `fail` | const |  |
| 1937 | `armStall` | const |  |
| 1997 | `downloadUpdateInternal` | fn |  |
| 2053 | `tryCandidate` | const |  |
| 2124 | `sha256File` | fn | 计算文件 SHA-256 |
| 2128 | `inspectPackagedApp` | fn |  |
| 2145 | `packagedAppVersionError` | fn |  |
| 2159 | `validateUpdateArtifact` | fn | 和旧版残留文件都可能留下普通文件。hdiutil imageinfo 是 macOS UDIF 的确定性预检。 |
| 2211 | `apiHostForAccount` | fn |  |
| 2227 | `normTs` | fn | 时间戳归一化：秒/毫秒/字符串 → 毫秒；无效返回 null |
| 2235 | `httpJson` | fn | 带超时的 JSON 请求（返回解析后的 JSON；解析失败回退 {code,message}） |
| 2275 | `buildSeamlessAuthFile` | fn | （{account, auth, accounts, allAccounts}，与 lib.js switchTo 写回的格式一致） |
| 2342 | `scheduleOAuthStateCleanup` | fn |  |
| 2348 | `saveSeamlessAccount` | fn | 把无感登录采集到的账号写入 accounts/<uid>.info 备份（不触碰当前登录文件） |
| 2369 | `oauthPollOnce` | fn | 轮询一次授权结果：未完成返回 {done:false}；完成则入库并返回账号信息 |
| 2398 | `accData` | const |  |
| 2410 | `extractAppFromDmg` | fn | 从 dmg 中解出 WorkDaddy.app 到 UPDATE_DIR（挂载→拷贝→卸载），返回 app 目录 |
| 2459 | `applyUpdate` | fn | 由 Inno Setup 确认 WorkBuddy 已退出、替换文件并启动新版。 |
| 2470 | `applyUpdateOnce` | fn |  |
| 2496 | `markAttemptFailure` | const |  |
| 2505 | `markSpawnFailure` | const |  |
| 2619 | `rotateLogsIfNeeded` | fn | logWriteCount 声明在文件前部（模块初始化阶段也要能写日志，见那里的注释） |
| 2634 | `log` | fn |  |
| 2645 | `isLockPermissionError` | fn |  |
| 2649 | `reportDaemonLockFallback` | fn |  |
| 2659 | `isCurrentWindowsDaemonProcess` | fn |  |
| 2694 | `acquireDaemonLock` | fn | Windows 数据目录锁不可写时，使用同一台机器用户临时目录中的哈希锁继续保证单实例。 |
| 2751 | `releaseDaemonLock` | fn |  |
| 2770 | `alignOfficialAuthStore` | fn |  |
| 2805 | `scheduleBackup` | fn |  |
| 2913 | `settlePendingReloadInjection` | fn |  |
| 2925 | `armPendingReloadInjection` | fn |  |
| 2947 | `runPendingReloadInjection` | fn |  |
| 2974 | `findCdpEndpoint` | fn |  |
| 2983 | `ports` | const | 不会退化成「只看标题」的猜测，也就不会误连兄弟端。 |
| 3018 | `targetsBelongToProfile` | fn |  |
| 3038 | `isWorkBuddyCdpTarget` | fn |  |
| 3044 | `getPageTarget` | fn |  |
| 3050 | `cleanupForeignInjectedTargets` | fn |  |
| 3058 | `cleanupForeignInjectedTarget` | fn |  |
| 3067 | `finish` | const |  |
| 3112 | `cdpFocusDiagnostics` | fn |  |
| 3126 | `cdpMouseClick` | fn |  |
| 3150 | `cdpSend` | fn |  |
| 3164 | `settle` | const |  |
| 3191 | `cdpActivatePage` | fn | 激活页面（强制 lifecycle active + 置前），供 cdpSend 自动恢复与 devtools-proxy 保活复用 |
| 3192 | `raw` | const |  |
| 3204 | `connectCdp` | fn |  |
| 3291 | `waitForPageReadyThenDispatch` | fn |  |
| 3293 | `retry` | const |  |
| 3306 | `dispatchAutomationEvent` | fn |  |
| 3342 | `onCdpEvent` | fn |  |
| 3350 | `url` | const |  |
| 3440 | `resetClientDebugState` | fn |  |
| 3450 | `updateClientDebugState` | fn | clientRunning: true=进程在跑 / false=没跑 / null=未知（探测失败时不计数，避免误报） |
| 3472 | `safeClientRunning` | fn | __wbsClientDebugStateBlockEnd |
| 3501 | `lightClientRunning` | fn | 本函数只回答「在不在跑」。 |
| 3545 | `clientRunningRefreshDelay` | fn | 不提供 process，顶层读取会直接抛 ReferenceError。 |
| 3553 | `refreshClientRunning` | fn |  |
| 3575 | `startClientRunningMonitor` | fn | --probe-client-running 也会加载本文件，提前刷新会递归拉起探测子进程。 |
| 3586 | `clientRecoveryBlocked` | fn |  |
| 3594 | `quitForClientRecovery` | fn | 只用于 macOS 状态页恢复。取消退出、超时、进程状态未知均停止，不进入强杀路径。 |
| 3601 | `clientStandby` | fn |  |
| 3605 | `cdpLoop` | fn |  |
| 3643 | `ideSend` | fn |  |
| 3662 | `ideInjectPage` | fn |  |
| 3709 | `ideConnectPage` | fn |  |
| 3767 | `ideSyncScan` | fn |  |
| 3800 | `reloadIdeWorkbenchWindows` | fn | 会触发 clearHistoryIndexCache。reload 后 loadEventFired 处理器会自动补注入。 |
| 3818 | `restartWorkBuddyForAccountSwitch` | fn | 官方页面仍停留在旧账号。 |
| 3886 | `reloadWorkBuddyPage` | fn |  |
| 3888 | `withTimeout` | const |  |
| 3930 | `autoFocusSessionByTitle` | fn | 并自动展开折叠的分组；最长约 26s，找不到则静默放弃。 |
| 4053 | `queryWindowsWorkBuddyProcesses` | fn |  |
| 4067 | `resolveWorkBuddyBinary` | fn |  |
| 4070 | `tryFile` | const |  |
| 4082 | `psCmd` | const |  |
| 4111 | `addCandidate` | const |  |
| 4118 | `psQuote` | const |  |
| 4196 | `runCommand` | fn |  |
| 4203 | `finish` | const |  |
| 4227 | `restoreWorkBuddyWindow` | fn | Windows 的 WorkBuddy 可能记住“最小化到托盘”状态；重启后显式恢复主窗口，避免只看到托盘图标。 |
| 4282 | `restoreWorkBuddyWindowWhenReady` | fn |  |
| 4291 | `verifiedWindowsWorkBuddyProcesses` | fn |  |
| 4307 | `revalidateWindowsWorkBuddyProcess` | fn |  |
| 4324 | `linuxWorkBuddyPids` | fn |  |
| 4348 | `workBuddyRunning` | fn |  |
| 4365 | `waitForWorkBuddyExit` | fn |  |
| 4380 | `waitForWorkBuddyExitTolerant` | fn |  |
| 4393 | `gracefulWindowCandidates` | fn | 只排除由原生参数明确标识的无窗口辅助进程；识别不出主进程时维持原流程。 |
| 4405 | `quitWorkBuddy` | fn |  |
| 4451 | `detail` | const |  |
| 4483 | `findWorkDaddyApp` | fn | 探测 WorkDaddy.app 位置（macOS 专用：退出登录后打开它，由其 launcher 以 CDP 模式重启 WorkBuddy 并注入组件） |
| 4509 | `resolveLauncherHome` | fn |  |
| 4519 | `resolveLinuxLaunchTarget` | fn |  |
| 4534 | `relaunchWorkBuddy` | fn | 重新启动 WorkBuddy：macOS 优先走 WorkDaddy.app launcher；Windows 直接带 CDP 参数重启 exe |
| 4612 | `clickByText` | fn |  |
| 4658 | `findByText` | fn |  |
| 4687 | `CLAIM_TEXTS` | const | ================= 自动领取积分（轮询点击"立即领取"） ================= |
| 4693 | `claimDebugFile` | fn | 临时调试日志：把领取查找过程写到 /tmp，方便排查"明明有按钮却识别不到" |
| 4696 | `claimLog` | fn |  |
| 4704 | `sleep` | fn |  |
| 4709 | `waitPageLoaded` | fn | 等待页面加载完成（reload 后调用），超时返回 false |
| 4756 | `automationStateFile` | const |  |
| 4757 | `readAutomationState` | fn |  |
| 4760 | `writeAutomationState` | fn |  |
| 4766 | `automationAccountStatus` | fn |  |
| 4800 | `automationDeepLocatorExpression` | fn |  |
| 4815 | `first` | fn |  |
| 4820 | `choose` | fn |  |
| 4821 | `firstByAttribute` | fn |  |
| 4831 | `automationDomAction` | fn |  |
| 4832 | `assertActive` | const |  |
| 4845 | `read` | const |  |
| 4901 | `automationHttpRequest` | fn |  |
| 4924 | `automationPublicRun` | fn |  |
| 4932 | `automationPanelSetInputActive` | fn | 运行结束若运行前面板本是展开的，再走「点机器人按钮」同一条 setOpen(true) 恢复。全程可逆。 |
| 4947 | `automationPanelSetOpen` | fn |  |
| 4955 | `automationPanelIsOpen` | fn | 读当前面板是否展开（.wbs-panel 是否带 .show，且视觉可见） |
| 4964 | `automationClearStaleHideTag` | fn | daemon 重启/运行中断可能残留，页面会一直面板不可见）。无 tag 时是 no-op，不影响面板开合状态。 |
| 4977 | `automationMarkerProbeExpression` | fn | 返回值 { lastText, lastDone, rowCount } |
| 4992 | `automationNotifyToast` | fn |  |
| 5022 | `forceReleaseAccountSwitchGate` | fn | 强制释放陈旧闸门；返回是否真的释放了。 |
| 5030 | `clearStaleAccountSwitchGate` | fn | 占用超硬上限即视为上一轮异常退出（只在新调用者进来时惰性判定，不起定时器）。 |
| 5045 | `isAutoCopyJobSettled` | fn | 本地作业模型：status ∈ queued\|running\|done\|partial\|conflict\|error\|paused，没有完成 Promise。 |
| 5046 | `assertAutoCopySucceeded` | fn |  |
| 5052 | `recordAccountSyncResult` | fn |  |
| 5064 | `switchGateLog` | fn |  |
| 5071 | `assertAccountSwitchIdle` | fn |  |
| 5099 | `automationSwitchProgress` | fn |  |
| 5107 | `waitAutomationSyncBounded` | fn | 等入向同步「落定且成功」。被停止时立刻抛出（让上层走收尾），超时抛错而不是无限等。 |
| 5124 | `drainAutoCopyJobBounded` | fn | 停止后仍要等正在写盘的作业落定再释放账号锁 —— 提前释放会让「还原账号」与文件提交撞车。 |
| 5130 | `acquireAutomationAccountSwitch` | fn | 抢账号锁：忙碌时**有界等待**（上游是无限轮询），超时抛错。 |
| 5178 | `limitFailoverManualPublic` | fn |  |
| 5197 | `readLimitFailoverState` | fn |  |
| 5206 | `writeLimitFailoverState` | fn |  |
| 5217 | `limitFailoverAccounts` | fn | 全量账号（保证顺序）+ 已缓存的积分段（若该账号被查过积分）。 |
| 5231 | `orderCheckinAccounts` | fn | 未知到期时间排最后；到期时间相同保持原顺序（稳定排序，同上游 accountCreditCache.order 语义）。 |
| 5247 | `runCdpExpression` | fn |  |
| 5258 | `readLimitBanner` | fn |  |
| 5271 | `readStructuredError` | fn |  |
| 5275 | `readLiveModel` | fn |  |
| 5279 | `setLiveModel` | fn |  |
| 5283 | `readLastUserTaskText` | fn |  |
| 5291 | `readFailoverSnapshot` | fn |  |
| 5307 | `pickWorkbuddyDaemonClient` | fn |  |
| 5309 | `walk` | fn |  |
| 5346 | `cloudAgentCallExpression` | fn | 拼一次「渲染层调用 daemonClient[method](params)」的自包含表达式。 |
| 5361 | `cloudAgentCall` | fn | 调一次云侧能力，永不外抛 —— 失败以 `{ok:false,error}` 返回，便于上层分类。 |
| 5378 | `edgeSyncMappingDbPath` | fn |  |
| 5393 | `getEdgeSyncDb` | fn |  |
| 5406 | `readEdgeSyncRows` | fn |  |
| 5419 | `listLocalSessionIds` | fn | 本地仍存在的会话 id 集合（跨全部账号）——只有「本地已没了」的才算残留。 |
| 5445 | `probeCloudConversations` | fn |  |
| 5472 | `collectCloudGhosts` | fn |  |
| 5510 | `purgeCloudConversations` | fn |  |
| 5544 | `purgeCloudCopiesAfterLocalDelete` | fn |  |
| 5561 | `waitCloudClientReady` | fn | 切号会让页面整页 reload，React 树随之重建 —— 等 daemon 客户端重新挂上再动手。 |
| 5579 | `purgeCloudGhostsSwitching` | fn |  |
| 5588 | `switchBack` | const |  |
| 5629 | `limitReplyStartedExpression` | fn | 续跑是否已经"跑起来"：消息流里出现流式请求，或最后一条是 assistant。 |
| 5639 | `limitReplyStarted` | fn |  |
| 5644 | `taskHasFailoverStep` | fn | 找出启用中、且带 account.failoverContinue 步骤的任务（不写死 id，用户改名换 id 也能用）。 |
| 5651 | `findLimitFailoverTask` | fn |  |
| 5655 | `runningLimitFailoverRun` | fn |  |
| 5659 | `waitLimitVerdict` | fn |  |
| 5684 | `runLimitFailoverCore` | fn |  |
| 5715 | `hits` | const |  |
| 6004 | `buildLimitFailoverPorts` | fn |  |
| 6089 | `limitFailoverDesktopLogDir` | fn |  |
| 6098 | `writeAccountSwitchDesktopLog` | fn | 写桌面日志。**任何情况下都不抛**：日志写不出来不能影响切号本身。 |
| 6112 | `limitFailoverNotify` | fn |  |
| 6120 | `readLimitReplyIdle` | fn |  |
| 6124 | `limitFailoverAccountByUid` | fn |  |
| 6130 | `limitFailoverPrimaryUid` | fn |  |
| 6138 | `limitFailoverBlockedUntil` | fn | 两处一旦口径分叉，「选备选账号」与「等主账号窗口」就会各按各的时间走。 |
| 6144 | `limitFailoverLiveRole` | fn | 当前账号相对这次切号计划的状态：target(还在续跑账号) / primary(已经回到主账号) / other / unknown |
| 6153 | `cancelLimitFailoverSwitchBack` | fn |  |
| 6166 | `limitFailoverPlanCancelled` | fn |  |
| 6170 | `finishLimitFailoverSwitchBack` | fn |  |
| 6193 | `waitLimitFailoverChunks` | fn | 分片等待：期间随时可被「新一轮切号 / 手动切号 / 取消」打断 |
| 6208 | `runLimitFailoverSwitchBack` | fn |  |
| 6209 | `isCancelled` | const |  |
| 6210 | `elapsedMs` | const |  |
| 6211 | `stopIfUnsafe` | const |  |
| 6331 | `scheduleLimitFailoverSwitchBack` | fn |  |
| 6366 | `handleLimitFailoverOutcome` | fn | 注意 skip 不算「触发」，不写日志也不排切回。 |
| 6428 | `idleSwitchbackBusy` | fn | 此刻是否「不该抢账号」：任何任务在跑、切号在飞、切回计划待执行都算 |
| 6438 | `readSessionActivity` | fn |  |
| 6443 | `idleSwitchbackPublicState` | fn |  |
| 6476 | `runIdleSwitchBack` | fn | 真正执行一次「闲置切回」。切之前把所有前置条件再确认一遍（等待期间世界可能已经变了）。 |
| 6554 | `idleSwitchbackTick` | fn |  |
| 6613 | `startIdleSwitchbackTicker` | fn |  |
| 6625 | `automationSwitchAccount` | fn |  |
| 6684 | `readAutomationTurnState` | fn | ⚠️ hydration 不算「在飞」：历史还在加载时切号是安全的（v1.3.16 的教训）。 |
| 6691 | `waitForAutomationReplySettle` | fn | 等「当前会话没有在生成的回合」，最长 maxMs。ok:false 表示等满预算仍在生成。 |
| 6709 | `automationSwitchAccountWithSync` | fn | 行为与改动前完全一致 —— 闸门只加在「切完号要跑 steps」这一条路径上。 |
| 6722 | `runSwitch` | const | 会把其它运行的 DOM/发送步骤一起堵死（withInput 是模块级共享闸门）。 |
| 6745 | `automationRestoreAccountDeferring` | fn | 而硬切会掐死在跑的定时任务；代价不对等。 |
| 6757 | `automationAccountSwitchGuarded` | fn |  |
| 6779 | `automationNotificationNamespace` | fn |  |
| 6785 | `startAutomationRun` | fn |  |
| 6801 | `isCancelled` | const |  |
| 6804 | `appendRunLog` | const |  |
| 6819 | `panelPrepare` | const |  |
| 6831 | `withInput` | const |  |
| 6848 | `unconfirmedSendError` | const | ⚠️ 语义对齐 daemon.js 里那条既有政策：Do not retry an unconfirmed send. |
| 6858 | `readSession` | const | 必须保持原语义，否则会波及后面的「发送是否被受理」判定）。 |
| 6866 | `sessionAction` | const |  |
| 6874 | `openedUid` | const |  |
| 6905 | `accountUid` | const |  |
| 7001 | `completionReport` | const |  |
| 7028 | `publicAccounts` | const |  |
| 7029 | `publicCurrent` | const |  |
| 7032 | `sessionActionWithReceipt` | const | 定时任务核验台账把它当成 success 的凭据存起来（不改任何发送行为，只是旁路记录）。 |
| 7107 | `resumeAutomationAfterNavigation` | fn |  |
| 7118 | `todayStr` | fn |  |
| 7120 | `z` | const |  |
| 7124 | `loadCheckinCache` | fn |  |
| 7131 | `saveCheckinCache` | fn |  |
| 7156 | `accountBackupSignature` | fn | 备份文件的「指纹」（mtime+size）：文件换了，落盘的那份刷新时间就不再可信。 |
| 7165 | `loadTokenRefreshState` | fn |  |
| 7176 | `saveTokenRefreshState` | fn |  |
| 7190 | `persistedTokenRefreshState` | fn | 只有「备份文件未变」时，落盘的那份刷新时间才可信（否则宁可当没刷过）。 |
| 7196 | `rememberTokenRefreshSuccess` | fn |  |
| 7213 | `listAccountsWithRuntimeTokenCache` | fn |  |
| 7240 | `persistRefreshedAccount` | fn |  |
| 7262 | `refreshAccountBackupToken` | fn | 账号备份刷新：同 uid 复用在途任务，读 → 刷 → 按原信封加密写回。 |
| 7273 | `refreshAccountBackupTokenExecute` | fn |  |
| 7341 | `refreshAllAccountTokensOnPanelOpen` | fn |  |
| 7343 | `task` | const |  |
| 7349 | `worker` | const |  |
| 7382 | `isDefiniteAuthRefreshError` | fn | 刷新失败是否属于「服务端明确拒绝凭据」；网络/本地异常仅告警，不阻断切号。 |
| 7393 | `precheckTargetCredentialsBeforeSwitch` | fn |  |
| 7419 | `prepareLiveAuthBeforeSwitch` | fn | 切号前等在途刷新落盘，把当前实时登录态对齐备份，并预检目标账号凭据。 |
| 7438 | `dailyCheckin` | fn |  |
| 7487 | `claimDailyForUid` | fn |  |
| 7496 | `performAccountCheckin` | fn |  |
| 7544 | `injectWidget` | fn | 通过 CDP 把右下角组件注入到 WorkBuddy 渲染进程（幂等，可反复调用） |
| 7610 | `desc` | const |  |
| 7659 | `buildInjectScript` | fn |  |
| 7701 | `html` | fn |  |
| 7703 | `set` | method |  |
| 7706 | `set` | method |  |
| 7709 | `value` | method |  |
| 7760 | `waitForCdpReady` | fn | c. 都不成才把原始错误交出去，由 launcher 按自己的节奏继续重试。 |
| 7773 | `ideChannelMounted` | fn |  |
| 7780 | `injectWidgetManual` | fn |  |
| 7802 | `readCdpTargets` | fn |  |
| 7813 | `readLogTail` | fn |  |
| 7824 | `collectDiagnostics` | fn |  |
| 7849 | `writeDiagnosticsSnapshot` | fn |  |
| 7893 | `codeBuddyProfileOwnerIds` | fn | 认不出来的 owner 保留（可能是删掉的账号或旧安装留下的），宁可多算也不静默丢。 |
| 7903 | `codeBuddyForeignOwnerIds` | fn |  |
| 7914 | `assertCodeBuddySessionsIdle` | fn | 渲染层问不到。运行中的会话被改归属会丢正文，所以写入前必须先问一次。 |
| 7917 | `sessions` | const |  |
| 7923 | `sqliteRun` | fn |  |
| 7926 | `sqliteQuery` | fn |  |
| 7941 | `officialSlotOf` | fn | 本地时区槽位 `YYYY-MM-DDTHH:MM`（与 scheduled-send 的 localSlot 同格式）。 |
| 7942 | `pad` | const |  |
| 7959 | `readOfficialAutomations` | fn |  |
| 7970 | `items` | const |  |
| 8004 | `findOfficialSlotConflicts` | fn |  |
| 8033 | `sessionPayloadExists` | fn | 会话载荷确实存在，并逐级拒绝符号链接/普通文件后再创建缺失目录。 |
| 8052 | `createDirectoryNoFollow` | fn |  |
| 8075 | `repairMissingSessionWorkspaces` | fn |  |
| 8149 | `sessionRangeMs` | fn |  |
| 8166 | `copySessionFiles` | fn | workspace/sessions/<id>/ 产物目录留到第二阶段单独复制，避免单条会话堵死整条串行队列。 |
| 8170 | `copyOne` | const |  |
| 8196 | `onlyCopyable` | const | 要拦的只有 socket / FIFO / 字符设备 / 块设备这类**根本无法复制**的特殊文件。 |
| 8304 | `sessionBodyMtime` | fn |  |
| 8321 | `sessionContentMtime` | fn |  |
| 8325 | `visit` | const |  |
| 8359 | `directoryStats` | fn |  |
| 8388 | `measurePathBytes` | fn | 单条路径的体积：文件取 stat.size，目录递归求和。与 directoryStats 同口径（跳过符号链接）。 |
| 8399 | `sessionBucketPaths` | fn | 会话的全部本地路径，供体积统计与产物复制复用。 |
| 8425 | `sessionContentSize` | fn | 会话总体积 + 其中「产物目录」（workspace/sessions/<id>/）的体积。 |
| 8440 | `formatByteSize` | fn | 人类可读体积，用于日志与进度提示。 |
| 8451 | `autoCopySessionLabel` | fn | 会话展示名，用于进度条上「正在处理哪个会话」。 |
| 8471 | `sortAutoCopyPlanBySize` | fn |  |
| 8490 | `readCopyManifestCache` | fn |  |
| 8501 | `invalidateCopyManifestCache` | fn | 让缓存失效（写完清单后必须调，否则下一次排序还会拿到旧解析结果）。 |
| 8510 | `deriveCopyManifestFromCache` | fn |  |
| 8537 | `workspaceLinkMode` | fn | 读取 meta.autoCopy.workspaceLinkMode（'link' \| 'copy'），缺省为 link。 |
| 8548 | `detectWorkspaceLinkSupport` | fn | 一次性探测：当前卷是否支持硬链接。失败则本进程内永久回落复制。 |
| 8570 | `emptyWorkspaceCounters` | fn |  |
| 8578 | `transferWorkspaceTree` | fn |  |
| 8586 | `copyFileAt` | const |  |
| 8679 | `copySessionWorkspacePayload` | fn |  |
| 8701 | `outcome` | const |  |
| 8713 | `yieldAutoCopyToRenderer` | fn | reliable source of truth; choose the freshest on-disk snapshot first. |
| 8734 | `syncAutoCopyLineage` | fn | 不变量 I-1：全表 status='archived' 的行只允许属于主账号。 |
| 8868 | `changedSinceBaseline` | const | 若还让它拦在前面 return，内容判据永远走不到 —— 两条判据同时存在只会互相打架。 |
| 8892 | `forcedSource` | const | content 模式那两道闸门用的是另一个独立布尔 forcePinnedSource（见上）。 |
| 8904 | `trackPayload` | const |  |
| 8962 | `sleepMs` | const |  |
| 9073 | `autoCopyConflictSnapshot` | fn | 硬合会产出重复/错序的 tool_call 配对 —— 宁可让用户选一份，也不自动产出坏会话。 |
| 9119 | `listAutoCopyConflicts` | fn |  |
| 9132 | `dismissAutoCopyConflict` | fn | 只推进标尺、不碰会话内容 —— 这是「默认安全」的那一半：解掉自锁，数据一个字节都不动。 |
| 9146 | `preferAutoCopyConflict` | fn | 「以某个账号为准覆盖其余」——会丢数据，只在用户显式选择时调用。 |
| 9172 | `deleteSessionsCore` | fn | 删主账号的会话 → 向下级联，其他账号的同源副本一起删；删非主账号 → 只删本账号那一份。 |
| 9272 | `readNativeDeleteSweep` | fn |  |
| 9279 | `saveNativeDeleteSweep` | fn |  |
| 9292 | `pendingNativeDeletes` | fn | 水位线之后的待处理软删（只读，供进度展示与 sweep 使用） |
| 9299 | `sweepNativeSessionDeletes` | fn |  |
| 9371 | `readArchiveIsolation` | fn |  |
| 9378 | `saveArchiveIsolation` | fn |  |
| 9392 | `archiveIsolationEnabled` | fn |  |
| 9397 | `collectArchivedCopyState` | fn | 只读：全表 archived 活行 + 血缘登记索引（判定「这份副本在主账号那边还在不在」用） |
| 9413 | `members` | const |  |
| 9481 | `listArchivedCrossAccountCopies` | fn | 只读报告：主账号该留的 / 其他账号该清的 / 归类不明只上报的 |
| 9530 | `purgeLocalSessionCopyCore` | fn |  |
| 9562 | `purgeArchivedCrossAccountCopies` | fn |  |
| 9613 | `sweepArchivedCopies` | fn | 常驻拍子：只在「当前登录账号 ≠ 主账号」时删该账号名下的归档行（判定链见段首注释） |
| 9690 | `summarizeSessionImportErrors` | fn |  |
| 9700 | `archiveRelativePath` | fn |  |
| 9704 | `collectSessionArchiveFiles` | fn |  |
| 9707 | `collect` | const |  |
| 9747 | `ensureArchiveParentNoFollow` | fn |  |
| 9766 | `restoreSessionArchiveFiles` | fn |  |
| 9789 | `restoreStagedSessionArchiveFiles` | fn | from a JSON API payload or an unverified archive entry. |
| 9820 | `getSessionSyncCache` | fn |  |
| 9843 | `scheduleSessionSyncCacheSave` | fn | timer.unref() —— 缓存是尽力而为的，绝不允许它拖住 daemon 退出。 |
| 9859 | `isTaskSessionRecord` | fn |  |
| 9864 | `sqlPlaceholders` | fn |  |
| 9868 | `insertCopiedSession` | fn |  |
| 9898 | `createForkSession` | fn |  |
| 9938 | `prepareSessionExport` | fn |  |
| 9955 | `exportSessions` | fn |  |
| 9969 | `validImportedSessionUid` | fn |  |
| 9975 | `importSessions` | fn |  |
| 9979 | `importSessionArchives` | fn |  |
| 10027 | `adoptExistingCopyTarget` | fn |  |
| 10071 | `copySessionRecord` | fn |  |
| 10088 | `perform` | const |  |
| 10099 | `finishAutoDirty` | const |  |
| 10103 | `retain` | const |  |
| 10242 | `getSessionDirtyIndex` | fn |  |
| 10250 | `scheduleSessionDirtySave` | fn |  |
| 10267 | `markSessionDirty` | fn | 记一条脏标记；**只有真变化才置脏**（同一时刻的重复通知不写盘）。 |
| 10280 | `markSessionDirtyBaseline` | fn | renderer 建立基线（`body.ready`）。未建基线的账号一律 fail-open = 全当脏。 |
| 10285 | `clearSessionDirty` | fn | 清一条脏标记；`expectedAt` 不匹配就不清（**并发到来的新事件不许被旧的在飞清理抹掉**）。 |
| 10294 | `autoCopyDirtyFastpathEnabled` | fn | 批次 3 的开关：**默认关**（文件缺失 / 内容不是 {enabled:true} 都算关）。每次规划读一次。 |
| 10310 | `isAutoCopyRowCleanByDirty` | fn |  |
| 10315 | `lineageId` | const |  |
| 10324 | `buildAutoCopyPlan` | fn |  |
| 10407 | `isAutoCopyPausedError` | fn |  |
| 10414 | `beginRendererReloadPriority` | fn |  |
| 10429 | `hasPendingAutoCopyTo` | fn |  |
| 10438 | `pruneAutoCopyJobs` | fn |  |
| 10448 | `runAutoCopyQueue` | fn |  |
| 10481 | `autoCopyAfterAccountSwitch` | fn | 三个调用点统一走这里，别再各写一份（写散了必然漏）。 |
| 10548 | `enterSwitchFlowRunner` | fn | 进入一个切号流程；返回**幂等**的退出函数（重复调用不会把计数减成负）。 |
| 10577 | `setSwitchFlowPhase` | fn |  |
| 10583 | `terminal` | const |  |
| 10618 | `readSwitchFlowState` | fn | 读状态（惰性过期：终态留 TTL 供渲染层读到，过期即清）。 |
| 10630 | `requestSwitchFlowCancel` | fn | 「关闭弹窗」：置取消位 + 立刻请求中止复制（worker 在下个检查点收尾，不是硬停）。 |
| 10688 | `waitPreSyncSettled` | fn |  |
| 10742 | `preSyncBeforeSwitch` | fn |  |
| 10818 | `sids` | const |  |
| 10860 | `resolveSyncNowSources` | fn |  |
| 10861 | `all` | const |  |
| 10897 | `limitFailoverSyncWaitMs` | fn |  |
| 10932 | `openConversationById` | fn |  |
| 10956 | `fastExpr` | const |  |
| 11041 | `sidebarProbe` | const |  |
| 11211 | `prepareFailoverContinuation` | fn |  |
| 11217 | `degrade` | const |  |
| 11319 | `startAutoCopyJob` | fn |  |
| 11392 | `run` | const |  |
| 11400 | `finishPaused` | const | 任务（复制本身幂等：已完成的行按 mapping 判 skipped），重跑等于只搬剩下的。 |
| 11684 | `activeAutoCopyJob` | fn |  |
| 11697 | `publicAutoCopyJob` | fn |  |
| 11782 | `publicSpaceScanJob` | fn |  |
| 11806 | `buildSpaceScanResolvers` | fn |  |
| 11852 | `readSpaceScanCache` | fn | 读缓存：面板打开时先用旧结果秒出，再决定要不要重扫。 |
| 11864 | `startSpaceScanJob` | fn |  |
| 11954 | `isValidSessionId` | fn |  |
| 11963 | `matchedSessionIds` | fn |  |
| 11968 | `resolveManagedSessionTarget` | fn |  |
| 11981 | `isManagedDirectoryNoFollow` | fn |  |
| 12005 | `removeSessionAppCache` | fn | app/sessions.json 是共享窗口缓存，只移除所选会话的条目，不删除整个文件或 app 目录。 |
| 12039 | `deleteSessionFiles` | fn | tasks/<id>/、file-history/<id>/、artifact-index/<id>.json（全部按会话 id 精确删除，不可恢复） |
| 12045 | `delOne` | const |  |
| 12089 | `json` | fn |  |
| 12120 | `isAllowedApiOrigin` | fn |  |
| 12140 | `hasApiToken` | fn |  |
| 12147 | `isApiRequestAuthorized` | fn |  |
| 12156 | `isAllowedDevtoolsOrigin` | fn |  |
| 12196 | `readBody` | fn |  |
| 12201 | `ignoreLateError` | const |  |
| 12202 | `cleanup` | const |  |
| 12212 | `finish` | const |  |
| 12218 | `fail` | fn |  |
| 12224 | `onData` | fn |  |
| 12237 | `onEnd` | fn |  |
| 12248 | `onError` | fn |  |
| 12251 | `onIncomplete` | fn |  |
| 12283 | `workbuddySettingsPath` | fn |  |
| 12287 | `readWorkbuddySettings` | fn |  |
| 12295 | `writeWorkbuddySettings` | fn |  |
| 12301 | `buildAskRuleBlock` | fn |  |
| 12306 | `stripAskRule` | fn | 从 customPrompt 中移除 wbs 规则段（保留用户其它内容） |
| 12316 | `getAskModeState` | fn |  |
| 12318 | `customPrompt` | const |  |
| 12331 | `setAskMode` | fn |  |
| 12346 | `refreshAskModeIfEnabled` | fn | 启动时调用：如已启用决策弹窗，把旧的 ASK_MODE_RULE 替换为最新版本（用 ASK_MODE_TAG_START/END 精确识别） |
| 12388 | `buildZhReasoningBlock` | fn |  |
| 12393 | `stripZhReasoning` | fn | 从 customPrompt 中移除中文思考段（保留用户其它内容与决策弹窗段） |
| 12403 | `getZhReasoningState` | fn |  |
| 12405 | `customPrompt` | const |  |
| 12421 | `setZhReasoning` | fn |  |
| 12441 | `refreshZhReasoningIfEnabled` | fn | 启动时调用：如已启用中文思考，把旧的规则段替换为最新版本（用标记精确识别） |
| 12466 | `readNoDisturbState` | fn |  |
| 12469 | `state` | const |  |
| 12491 | `readNoDisturbApplied` | fn |  |
| 12495 | `hasAll` | const |  |
| 12510 | `removeListItems` | fn |  |
| 12516 | `ensureSandboxObj` | fn |  |
| 12525 | `applyNoDisturbSwitch` | fn |  |
| 12529 | `recordAndMerge` | const | 关闭：仅回滚「本次新增」，绝不删除用户原有项。 |
| 12535 | `rollback` | const |  |
| 12583 | `setNoDisturbSwitch` | fn | 读-改-写（整文件原子替换），并维护 wbs.noDisturb.state |
| 12598 | `noDisturbAudit` | fn |  |
| 12633 | `acAppConfigPath` | fn |  |
| 12636 | `readAppConfig` | fn |  |
| 12644 | `writeAppConfig` | fn | 原子写 app-config.json：目录自动创建、0644、临时文件 + rename，写后由调用方读回校验 |
| 12649 | `acBlock` | fn |  |
| 12656 | `stripACBlocks` | fn |  |
| 12662 | `applyACBlock` | fn | 开启=追加（幂等：先剥离再追加，最终只保留一个最新 v1 块）；关闭=剥离 |
| 12668 | `acCustomPromptPresent` | fn |  |
| 12673 | `readAutoContinueState` | fn |  |
| 12688 | `setAutoContinue` | fn | 开启：先写 app-config（指令块），再持久化开关状态；关闭：先删除指令块，再持久化关闭状态 |
| 12705 | `refreshAutoContinueIfEnabled` | fn | 启动时调用：开关开启但指令块缺失/被外部改写 → 补写最新 v1 块；失败仅记录脱敏错误 |
| 12719 | `acDispatchEnter` | fn | 且内容非空时 Slate 自动隐藏占位符（解决 execCommand 模拟输入导致的占位符重叠/事件不生效）。 |
| 12736 | `acSendCurrentInput` | fn | 通过 CDP 直接发送「当前输入框已有内容」：仅聚焦 + 真实 Enter（不写入任何文字） |
| 12756 | `sessBuild` | fn |  |
| 12764 | `readSessionState` | fn |  |
| 12766 | `ns` | const |  |
| 12767 | `st` | const |  |
| 12799 | `writeSessionState` | fn |  |
| 12801 | `prior` | const |  |
| 12810 | `setSessionSwitch` | fn |  |
| 12818 | `addQuickPhrase` | fn |  |
| 12830 | `updateQuickPhrase` | fn |  |
| 12840 | `deleteQuickPhrases` | fn |  |
| 12849 | `reorderQuickPhrases` | fn | 任一不满足直接抛错 ⇒ 面板刷新后重试，避免「顺序被半截写入」把短语弄丢。 |
| 12867 | `insertQuickPhraseIntoComposer` | fn | 「替换并发送」语义 —— 用户可以先插入再自己改，不会误发。 |
| 12875 | `normalizeQuickPhraseIds` | fn |  |
| 12887 | `exportQuickPhrases` | fn |  |
| 12903 | `importQuickPhrases` | fn |  |
| 12928 | `acSendPhrase` | fn | 通过 CDP 发送指定短语：聚焦 composer → 全选 → 真实输入短语 → 真实 Enter（replace 式发送，多行短语按段落插入） |
| 12937 | `selectAutomationModelById` | fn |  |
| 12950 | `confirmAutomationModel` | fn |  |
| 12958 | `restoreAutomationNewTaskPreference` | fn |  |
| 12966 | `automationAgentSurfaceExpression` | fn |  |
| 12968 | `visible` | fn |  |
| 12969 | `isNewTask` | fn |  |
| 12970 | `composerText` | fn |  |
| 12997 | `readAutomationAgentSurface` | fn |  |
| 13005 | `ensureAutomationNewTask` | fn |  |
| 13065 | `openNewAutomationAgentTask` | fn |  |
| 13084 | `checkIdentityOnConnect` | fn |  |
| 13098 | `currentAccountWithPageCheck` | fn | 本地唯一配置决定面板当前项。页面只做交叉检查，不能把本地结果算作页面核实成功。 |
| 13100 | `switching` | const |  |
| 13104 | `finish` | fn |  |
| 13163 | `memoryAuditAccount` | fn | 体检只传递已确认的账号标识及来源，不向报告传递账号资料。 |
| 13171 | `currentAccount` | fn |  |
| 13177 | `a` | const |  |
| 13206 | `readAccountHealth` | fn |  |
| 13214 | `writeAccountHealth` | fn |  |
| 13230 | `recordAccountHealth` | fn |  |
| 13256 | `clearFailedCheckinCache` | fn |  |
| 13277 | `recoverAccountHealthAfterReauth` | fn |  |
| 13305 | `healthCheckinRecord` | fn |  |
| 13314 | `healthCheckinCache` | fn | 同上，但一次性过滤整张签到缓存（供 /api/accounts 复用同一份口径）。 |
| 13330 | `mergeLiveHealth` | fn |  |
| 13350 | `accountHealthRecords` | fn | 它只保留「今天签到成功」的记录，签到失败的 401 会被投影成 null，健康判据就断了。 |
| 13359 | `accountHealthBadges` | fn | 返回 `{ uid: 健康视图 }`。statusOnly=true 时去掉 uid 明细，只给状态接口用。 |
| 13376 | `groupAccountHealth` | fn | 按 state 分组 + 计数（`/api/account-health` 与面板概览用）。 |
| 13395 | `accountHealthSummary` | fn | 把健康视图投影成 /api/status 要的紧凑形状（**不带 uid 明细**）。 |
| 13411 | `sweepAccountHealth` | fn |  |
| 13430 | `buildFailoverHealthFilter` | fn |  |
| 13458 | `accountHealthUidOf` | fn | A8 端点的入参校验（与其他路由同一条 uid 口径）。 |
| 13468 | `accountHealthEcho` | fn |  |
| 13481 | `accountBackupFile` | fn |  |
| 13513 | `gatewayStatus` | fn |  |
| 13521 | `accountPool` | const | missing = 本仓有但池里没有（用户加的账号没进池）；stale = 池里有但本仓已删。 |
| 13567 | `gatewayCollectAccounts` | fn | 读本仓已登录的账号并解密（**复用 lib.js 的 [wd-compat] 解密器**，不另写一份帧格式）。 |
| 13576 | `auth` | const |  |
| 13577 | `account` | const |  |
| 13608 | `gatewaySyncAccounts` | fn |  |
| 13625 | `key` | const | 只在真的变了才写盘：本函数挂在每次账号备份之后，高频调用，无变化时不该碰磁盘。 |
| 13633 | `uidOf` | const |  |
| 13648 | `gatewaySyncAccountsQuiet` | fn | 同步后需要时给面板/日志一句话（安静版：只在真有变化时返回字符串）。 |
| 13663 | `gatewayProbeHealth` | fn | 探活（/healthz 免鉴权）。null = 不可达。 |
| 13682 | `gatewayFetchModels` | fn |  |
| 13714 | `sameGatewayOrigin` | fn |  |
| 13727 | `findGatewayModelEntry` | fn |  |
| 13739 | `readWorkbuddyModels` | fn |  |
| 13752 | `gatewayModelsOverview` | fn |  |
| 13790 | `by` | const |  |
| 13800 | `gatewayInstall` | fn | 下载 → SHA-256 校验 → 解压 → 凭证桥 → 生成 config。任一环节失败都不留半成品可用状态。 |
| 13802 | `task` | const |  |
| 13946 | `gatewayReadEnabled` | fn | 「用户是否启用」是 WorkDaddy 侧意图，与「装没装」分开记（沿用免打扰开关的记法）。 |
| 13953 | `gatewaySetEnabled` | fn |  |
| 13966 | `gatewayStart` | fn | 启动网关子进程（stdio 用 ['ignore','pipe','pipe']：本环境给子进程建 stdin 管道会 EBUSY）。 |
| 14000 | `gatewayStop` | fn |  |
| 14027 | `gatewayHealthSnapshot` | fn |  |
| 14038 | `normalizeGatewayHealth` | fn | 把 /healthz 原始结果规范成面板要用的形状。 |
| 14054 | `gatewayPoolSnapshot` | fn |  |
| 14056 | `accounts` | const |  |
| 14058 | `tu` | const |  |
| 14080 | `realmTotals` | const |  |
| 14094 | `gatewayFetchJson` | fn | 带鉴权地打网关自己的 HTTP 接口（本仓持有 api_key，前端不必知道它）。 |
| 14119 | `gatewayFindPidByPort` | fn |  |
| 14134 | `gatewayLogTail` | fn | 读网关日志尾部（面板排障用；只读最后 N 行，不整份加载）。 |
| 14156 | `refreshGatewayIfEnabled` | fn |  |
| 14195 | `tunnelPaths` | fn |  |
| 14205 | `tunnelReadEnabled` | fn |  |
| 14212 | `tunnelSetEnabled` | fn |  |
| 14222 | `tunnelConfigInfo` | fn | 从 frpc.toml 取 admin API 口子与远端映射（配置是用户可改的，所以每次都读盘，不缓存）。 |
| 14226 | `num` | const |  |
| 14227 | `str` | const |  |
| 14243 | `tunnelProbe` | fn |  |
| 14277 | `tunnelStatus` | fn |  |
| 14284 | `proxies` | const |  |
| 14308 | `tunnelStart` | fn | 启动隧道子进程（stdio 用 ['ignore','pipe','pipe']：本环境给子进程建 stdin 管道会 EBUSY）。 |
| 14350 | `tunnelScheduleRestart` | fn | 退避重拉：3s 起，每次 ×1.6，封顶 60s；连续 20 次仍失败就停手等人工。 |
| 14375 | `tunnelStop` | fn |  |
| 14405 | `tunnelLogTail` | fn | 读隧道日志尾部（面板排障用）。 |
| 14425 | `refreshTunnelIfEnabled` | fn | 启动时：用户启用过就自动拉起（与网关 autoStart 同模式；未安装则静默跳过）。 |
| 14462 | `stashDir` | fn | ================= 暂存提示词（stash）辅助 ================= |
| 14467 | `safeKey` | fn | 与 /api/stash 写入时相同的 key 生成规则：safe(uid) + '__' + safe(conversationId) |
| 14472 | `listStashRecords` | fn | 扫描 stash 目录，返回全部暂存记录（按 savedAt 倒序）及 uid -> nickname 映射 |
| 14499 | `stashFilePath` | fn | key 文件名校验：替换非法字符但不截断（key 本身由 safe() 逐段限制长度，可能超过 80 字符） |
| 14505 | `stashRecordByKey` | fn |  |
| 14512 | `fetchConvNames` | fn | 通过 CDP 抓取侧边栏会话列表，返回 conversationId -> 会话名 映射（用于筛选下拉展示会话名而非 id） |
| 14540 | `deleteStashRecord` | fn | 删除单条暂存记录（删文件 + 同步 stash-index.json） |
| 14563 | `buildBusyExpr` | fn |  |
| 14574 | `visibleIn` | fn | 误判空闲会在回复中输入，正文/图片回填容易失败，这是原设计刻意保守的原因。 |
| 14601 | `waitAiIdle` | fn | 等待 AI 空闲；超时返回 false |
| 14612 | `busy` | const |  |
| 14643 | `resolveUsageBoardPython` | fn | 解析可用的 python：环境变量 → 托管 venv → 托管 base（版本目录）→ PATH 兜底。 |
| 14665 | `latestUsageBoardHtml` | fn | usage-board 目录里最新一份看板 HTML 文件名；没有则返回 null。 |
| 14676 | `latestUsageUnifiedHtml` | fn | 统一用量看板的产物：unified-board-<stamp>.html。 |
| 14690 | `creditUsageQuery` | fn |  |
| 14698 | `readUsageStatusJson` | fn |  |
| 14703 | `runUsageStatusExtractor` | fn | 跑一次第三方抽取器（只为补充指标）。失败/超时都只返回 ok:false，绝不抛。 |
| 14709 | `done` | const |  |
| 14731 | `builtinAssetsDir` | fn |  |
| 14747 | `builtinWallpaperSource` | fn |  |
| 14756 | `initBuiltinAssets` | fn |  |
| 14991 | `listThemes` | fn | 主题列表（内置 + 用户自定义；自定义文件与内置同名时以文件为准，不重复列出） |
| 15018 | `getTheme` | fn | 取主题完整定义（含 colors）。优先读 themes/ 目录的自定义文件（可覆盖内置同名主题），否则回退内置 |
| 15051 | `releaseThemeByCdp` | fn | 原生外观归 WorkBuddy 管理。切号不迁移偏好；重连只恢复已开启的插件样式。 |
| 15057 | `restoreSavedTheme` | fn |  |
| 15093 | `loadThemePatches` | fn |  |
| 15109 | `themeExtrasCss` | fn | 主题附加样式：从 theme-patches.js 热加载，不硬编码在此 |
| 15121 | `loadThemeVars` | fn |  |
| 15137 | `themeVarsCss` | fn | 生成变量别名 CSS：isDark 时 darkOnly 条目加 html[data-theme="dark"] 前缀；浅色主题跳过 darkOnly 条目 |
| 15141 | `declOf` | const |  |
| 15152 | `lead` | const |  |
| 15160 | `readBackgroundBlur` | fn |  |
| 15172 | `themeMetaFile` | fn | 主题元数据文件位置：兼容 themes/<id>.json 与 themes/<id>/theme.json。 |
| 15181 | `streamVideoBodyToFile` | fn | 流式落盘视频上传，保留文件头用于格式嗅探。 |
| 15185 | `finish` | const |  |
| 15218 | `applyVideoWallpaperByCdp` | fn | 把视频层装入渲染进程；key 未变时复用已加载的 blob。 |
| 15242 | `disposeVideoWallpaperByCdp` | fn | 摘掉视频层（切回图片壁纸 / 移除视频 / 关闭接管）。 |
| 15254 | `writeThemeVideoMeta` | fn |  |
| 15263 | `handleThemeVideoUpload` | fn |  |
| 15301 | `handleThemeVideoDelete` | fn |  |
| 15320 | `applyThemeByCdp` | fn |  |
| 15329 | `colors` | const |  |
| 15446 | `captureView` | fn |  |
| 15448 | `field` | fn |  |
| 15451 | `attr` | fn |  |
| 15565 | `clearComposerByCdp` | fn |  |
| 15618 | `fnv1a32` | fn |  |
| 15635 | `composerDraftHash` | fn |  |
| 15652 | `composerDraftExpr` | fn |  |
| 15688 | `codeBuddySubmitExpr` | fn |  |
| 15717 | `composerDraftConsumed` | fn |  |
| 15748 | `composerSendExpr` | const |  |
| 15752 | `fiberOf` | fn |  |
| 15760 | `isStore` | fn |  |
| 15817 | `sendStashToComposer` | fn |  |
| 15823 | `guardedSend` | const |  |
| 15826 | `allItems` | const |  |
| 15835 | `s` | const |  |
| 15988 | `countBlocks` | const |  |
| 15998 | `pasteAndVerify` | const | 通用「合成 paste 后轮询验证 contentblock 增加」 |
| 16044 | `name` | const |  |
| 16060 | `disp` | const |  |
| 16092 | `visible` | fn |  |
| 16165 | `probeSendButton` | const | React may need more than one frame to enable the official send button. |
| 16179 | `readDraft` | const |  |
| 16187 | `draftConsumed` | const |  |
| 16190 | `awaitDraftConsumed` | const | 点击 / 接口调用之后统一的「草稿被吃掉了吗」等待（两条路径共用同一个判据）。 |
| 16301 | `fetchResource` | fn |  |
| 16335 | `data` | const |  |
| 16338 | `accounts` | const |  |
| 16370 | `fetchEnterpriseResource` | fn |  |
| 16416 | `robustFetchEnterpriseResource` | fn |  |
| 16439 | `resolveEnterpriseId` | fn |  |
| 16467 | `retryDelay` | const |  |
| 16471 | `robustFetchResource` | fn | 重试耗尽仍失败才抛出，由上层按现有错误路径处理。 |
| 16504 | `fetchCredits` | fn |  |
| 16563 | `refreshCreditRotationAccounts` | fn |  |
| 16590 | `rememberCreditRotation` | fn |  |
| 16602 | `cachedCreditRotationAccounts` | fn |  |
| 16614 | `listDailyUsage` | fn |  |
| 16620 | `syncCurrentCreditUsage` | fn |  |
| 16623 | `task` | const |  |
| 16669 | `exportSecretKey` | fn |  |
| 16673 | `decryptLegacyExport` | fn |  |
| 16691 | `activateAccountForGrowth` | fn |  |
| 16727 | `handleApiRoute` | fn |  |
| 17059 | `currentHealth` | const |  |
| 17164 | `owned` | const |  |
| 17860 | `buildContextTiers` | const | 面板自己的 6 档预设不受影响（那是我们自己的下拉，不读这个数组）。 |
| 18082 | `uid` | const |  |
| 18145 | `d` | const |  |
| 18219 | `html` | const |  |
| 18590 | `uid` | const |  |
| 18744 | `dayOf` | const | 积分窗口与 token 窗口取同一个区间：分子分母同区间，否则 credit/1k 会被拉偏。 |
| 18802 | `finish` | const |  |
| 18879 | `pad` | const |  |
| 18887 | `prune` | const |  |
| 18988 | `active` | const |  |
| 18989 | `changed` | const |  |
| 19077 | `worker` | const |  |
| 19114 | `uid` | const |  |
| 19781 | `probeModelEndpoint` | fn | 2xx/3xx/401/403/400/405 视为端点真实命中并立即返回；404/5xx/网络错误则继续尝试下一个候选。 |
| 20145 | `run` | const |  |
| 20396 | `targetUid` | const |  |
| 20425 | `targetUid` | const |  |
| 20776 | `id` | const |  |
| 21065 | `uid` | const |  |
| 21066 | `conv` | const |  |
| 21067 | `safe` | const |  |
| 21073 | `items` | const |  |
| 21136 | `key` | const |  |
| 21149 | `key` | const |  |
| 21164 | `key` | const |  |
| 21221 | `uid` | const |  |
| 21451 | `handleApi` | fn |  |
| 21452 | `failure` | const |  |
| 21483 | `stopCaffeinate` | fn |  |
| 21503 | `stopUserActivity` | fn | 停止防锁屏：清除续期定时器并杀掉 -u 进程（UserIsActive 断言随之释放） |
| 21511 | `startUserActivityLoop` | fn | 无需辅助功能权限（-u 走系统 IOKit 用户活动断言）。 |
| 21514 | `tick` | const |  |
| 21526 | `startCaffeinate` | fn |  |
| 21557 | `applySleepMode` | fn |  |
| 21586 | `sleepNow` | fn |  |
| 21607 | `restoreSleepMode` | fn |  |
| 21618 | `startServer` | fn |  |
| 21803 | `cleanup` | const |  |
| 21820 | `tryListen` | const |  |
| 21920 | `cleanupClientTmpOnce` | fn | 上游没有回收机制 ⇒ 这里启动跑一次 + 每 24h 一次，只删超过 7 天的条目。 |
| 21972 | `runAutomationSchedules` | fn |  |

## scripts/inject.js  （27028 行 / 1142 个函数）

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
| 2110 | `wbsSystemLanguage` | fn |  |
| 2114 | `wbsNormalizeLanguage` | fn |  |
| 2119 | `escapeRegExp` | fn |  |
| 2120 | `wbsI18nBuildMatchers` | fn |  |
| 2157 | `wbsTranslateString` | fn |  |
| 2213 | `wbsAutoHiddenInList` | fn |  |
| 2217 | `wbsIsBuiltinAutomation` | fn |  |
| 2227 | `wbsBuiltinAutomationText` | fn |  |
| 2287 | `wbsAutomationText` | fn |  |
| 2292 | `wbsAutomationEditedText` | fn |  |
| 2314 | `wbsErrGate` | fn |  |
| 2333 | `wbsReportErr` | fn |  |
| 2377 | `wbsClientVersion` | fn |  |
| 2517 | `isIdentityExpired` | fn | 今日签到状态展示：账号卡片底部与积分余额并列显示 |
| 2534 | `accountHealthLocked` | fn | 那个看 tokenExpiresAt / 签到 401，这个看 daemon 下发的账号健康视图）。 |
| 2539 | `esc` | fn |  |
| 2540 | `escAttr` | fn |  |
| 2544 | `summarizeCreditDays` | fn | 同一天可能由多个账号的额度凑成 —— 分桶时保留逐账号明细，悬浮时才能看出归属。 |
| 2546 | `add` | fn |  |
| 2579 | `creditOpacity` | fn |  |
| 2588 | `createAvatarLibrary` | fn |  |
| 2590 | `validImage` | fn |  |
| 2606 | `snapshot` | fn |  |
| 2607 | `commit` | fn |  |
| 2614 | `select` | method |  |
| 2618 | `add` | method |  |
| 2625 | `remove` | method |  |
| 2634 | `resolveAvatarChoice` | fn |  |
| 2640 | `checkinHtml` | fn |  |
| 2661 | `isGrowthActiveToday` | fn |  |
| 2667 | `activityStreakHtml` | fn |  |
| 2678 | `isKnownActivityStreak` | fn |  |
| 2682 | `el` | fn |  |
| 2689 | `maskPhone` | fn |  |
| 2695 | `fmtTime` | fn |  |
| 2705 | `initial` | fn |  |
| 2711 | `api` | fn |  |
| 2740 | `collectAll` | fn | 调试：递归收集所有元素（含 shadowRoot 与同域 iframe），用于抓取输入框内容 |
| 2754 | `allElements` | fn |  |
| 2767 | `captureComposer` | fn | 调试：抓取 WorkBuddy 输入框当前内容（文字/图片/附件/连接器/skill） |
| 2826 | `findComposer` | fn |  |
| 2836 | `findComposerRaw` | fn |  |
| 2883 | `composerHasContent` | fn | composerTextFromTree 跳过这两类装饰子树。 |
| 2891 | `getComposerContent` | fn | 干净地抓取输入框内容：只取 Slate 节点（不受页面装饰干扰） |
| 2907 | `getConversationId` | fn | 尽量拿到当前会话 id（URL / 当前布局选中会话 / 标题兜底） |
| 2922 | `build` | fn |  |
| 2928 | `mountPersistentOverlay` | fn |  |
| 2936 | `send` | method |  |
| 2957 | `removeTimer` | fn |  |
| 2961 | `setBuildTimeout` | fn |  |
| 2969 | `setBuildInterval` | fn |  |
| 2976 | `requestBuildFrame` | fn |  |
| 2985 | `listen` | fn |  |
| 2992 | `toast` | fn |  |
| 2996 | `receiveToast` | fn |  |
| 3030 | `switchFlowAccountLabel` | fn |  |
| 3038 | `switchFlowMaskEl` | fn |  |
| 3040 | `buildSwitchFlowMask` | fn |  |
| 3073 | `copyProgressNote` | fn |  |
| 3085 | `renderSwitchFlow` | fn |  |
| 3167 | `cancelSwitchFlow` | fn |  |
| 3193 | `scheduleSwitchFlowPoll` | fn |  |
| 3198 | `pollSwitchFlow` | fn |  |
| 3238 | `isVisibleHealthNode` | fn |  |
| 3246 | `findBlockingPrompt` | fn |  |
| 3275 | `findSessionError` | fn |  |
| 3295 | `readAssistantHealth` | fn |  |
| 3326 | `setSessionHealthResult` | fn |  |
| 3349 | `scanSessionHealth` | fn |  |
| 3426 | `summary` | method |  |
| 3427 | `active` | method |  |
| 3428 | `generation` | method |  |
| 3429 | `root` | method |  |
| 3433 | `summary` | method |  |
| 3434 | `active` | method |  |
| 3435 | `generation` | method |  |
| 3436 | `root` | method |  |
| 3441 | `isUsableThemeAuditRoot` | fn |  |
| 3450 | `findThemeAuditRoot` | fn |  |
| 3461 | `syncThemeAuditRoot` | fn |  |
| 3483 | `applyI18n` | fn |  |
| 3528 | `setLanguage` | fn |  |
| 3557 | `applyInjectedI18n` | fn |  |
| 3817 | `qpDiag` | fn | 面板关闭/重开：点击选项（发送/编辑/任意项）后关闭面板；重新进入按钮区恢复 hover 可展示 |
| 3830 | `mountExplorePopover` | fn | keeps it above the usage summary even when the composer creates its own layer. |
| 3836 | `listen` | fn |  |
| 3840 | `cancelClose` | fn |  |
| 3841 | `close` | fn |  |
| 3842 | `open` | fn |  |
| 3852 | `delayedClose` | fn |  |
| 3875 | `acMenuClose` | fn |  |
| 3890 | `readMessageNavigationEnabled` | fn |  |
| 3893 | `writeMessageNavigationEnabled` | fn |  |
| 3896 | `readSelectionQuoteEnabled` | fn |  |
| 3899 | `writeSelectionQuoteEnabled` | fn |  |
| 3902 | `readForkEnabled` | fn |  |
| 3905 | `writeForkEnabled` | fn |  |
| 3908 | `readComposerStatsEnabled` | fn |  |
| 3911 | `writeComposerStatsEnabled` | fn |  |
| 3931 | `sessionControlsState` | fn |  |
| 3941 | `applySessionModule` | fn |  |
| 3980 | `syncSessionModule` | fn |  |
| 3993 | `setSessionSwitchWire` | fn | 开关切换：写 daemon 并回应用户界（设置失败回滚 UI 状态） |
| 4026 | `selectionQuoteElement` | fn | WorkBuddy 的 selection-quote renderer 会通过 InputContextTag 自己渲染消息图标。 |
| 4041 | `selectionQuoteBlock` | fn |  |
| 4058 | `hideSelectionQuoteButton` | fn |  |
| 4063 | `updateSelectionQuoteButton` | fn |  |
| 4086 | `scheduleSelectionQuoteButton` | fn |  |
| 4092 | `insertSelectionQuote` | fn |  |
| 4112 | `setupSelectionQuote` | fn |  |
| 4153 | `createQuickPhraseSorter` | fn | 返回一个 cleanup 函数：重建列表前调用，摘掉 document/window 级监听，防止处理器堆积。 |
| 4156 | `listen` | fn |  |
| 4160 | `rows` | fn |  |
| 4161 | `cancelAnimations` | fn |  |
| 4162 | `move` | fn |  |
| 4181 | `preview` | fn |  |
| 4193 | `stopScroll` | fn |  |
| 4194 | `scrollStep` | fn |  |
| 4204 | `finish` | fn |  |
| 4209 | `restore` | fn |  |
| 4210 | `cancel` | fn |  |
| 4263 | `renderQpList` | fn | 增强页快捷短语列表渲染（含批量模式） |
| 4358 | `renderExploreOptions` | fn | 发送按钮面板选项 = 快捷短语列表；点击项经 CDP 发送该短语（替换式，发完默认关面板） |
| 4455 | `closePhraseDialogs` | fn |  |
| 4461 | `setupQpDialogFocus` | fn |  |
| 4468 | `close` | fn |  |
| 4491 | `openQpEdit` | fn | 新增/编辑快捷短语弹窗（参考账号导出弹窗；textarea 最多 5 行 / 500 字） |
| 4537 | `confirmQpDelete` | fn | 删除二次确认弹窗（支持单选/批量） |
| 4555 | `closeQpDel` | fn |  |
| 4583 | `findActionRow` | fn | 定位输入框操作栏（含 voice-mic-wrap 的父容器） |
| 4613 | `findSendButton` | fn | 操作栏最右侧的「圆形可点击」元素才是发送按钮（左侧还可能有增强提示词/停止等圆形按钮） |
| 4641 | `isSendDisabled` | fn | 发送按钮是否处于「禁用」态（输入框为空时官方会禁用它） |
| 4652 | `insertStash` | fn | 新版或旧版内联工具栏存在时放进工具栏；带 voice-mic-wrap 的旧布局保持固定定位。 |
| 4681 | `isComposerAnchorVisible` | fn |  |
| 4690 | `positionExplore` | fn | 探索菜单按钮：位于暂存提示词按钮右侧（与暂存同款圆钮、发送图标，hover 悬浮菜单弹窗） |
| 4698 | `syncNativeStashLabelWidth` | fn | CodeBuddy 原生按钮宽 24px、文字放大后会溢出：把量到的宽度写进自定义属性，CSS 用它做展开宽度。 |
| 4706 | `applyThemeButtonColors` | fn |  |
| 4713 | `positionStash` | fn |  |
| 4780 | `removeStash` | fn |  |
| 4785 | `isWelcomePage` | fn | 用户要求欢迎页不展示暂存提示词按钮（欢迎页输入框只是快速提问入口，不需要暂存）。 |
| 4794 | `shouldShowStash` | fn | 欢迎页一律不显示。 |
| 4807 | `sessionId` | fn |  |
| 4811 | `currentStream` | fn |  |
| 4816 | `draw` | fn |  |
| 4872 | `toggle` | fn |  |
| 4877 | `reset` | fn |  |
| 4880 | `place` | fn |  |
| 4905 | `readCost` | fn |  |
| 4918 | `refresh` | fn |  |
| 4919 | `tick` | fn |  |
| 4930 | `setEnabled` | fn |  |
| 4947 | `syncStash` | fn |  |
| 4983 | `watchSend` | fn |  |
| 4997 | `watchRow` | fn |  |
| 5016 | `guardSessionChange` | fn | 标签同步只对当前会话生效（syncQueueTags 内按 sessionId 过滤），旧会话的标签由面板重渲染自然清除。 |
| 5025 | `createMessageNavigation` | fn | 会话消息导航：完整索引来自 controller.messageStore，DOM 仅用于判断当前可见位置。 |
| 5059 | `messageText` | fn | （换行、缩进、列表、代码块全靠空白表达），导致详情浮层里全挤成一坨。 |
| 5080 | `ensureRoot` | fn |  |
| 5124 | `position` | fn |  |
| 5145 | `setActive` | fn |  |
| 5156 | `hideTooltip` | fn |  |
| 5167 | `showTooltip` | fn |  |
| 5205 | `render` | fn |  |
| 5223 | `updateActive` | fn |  |
| 5258 | `scheduleActive` | fn |  |
| 5275 | `refreshFromStore` | fn |  |
| 5300 | `unbindStore` | fn |  |
| 5313 | `bindAdapter` | fn |  |
| 5330 | `sync` | fn |  |
| 5380 | `setEnabled` | fn |  |
| 5395 | `turnForButton` | fn |  |
| 5400 | `navigateToTurn` | fn |  |
| 5411 | `dragIndexAt` | fn |  |
| 5422 | `onNavPointerDown` | fn |  |
| 5434 | `onNavPointerMove` | fn |  |
| 5442 | `finishNavDrag` | fn |  |
| 5464 | `onNavPointerUp` | fn |  |
| 5465 | `onNavPointerCancel` | fn |  |
| 5466 | `onPointerOver` | fn |  |
| 5471 | `onPointerOut` | fn |  |
| 5477 | `onFocusIn` | fn |  |
| 5481 | `onFocusOut` | fn |  |
| 5485 | `onClick` | fn |  |
| 5497 | `onKeyDown` | fn |  |
| 5506 | `onWindowChange` | fn |  |
| 5540 | `hideForkTooltip` | fn |  |
| 5541 | `showForkTooltip` | fn |  |
| 5559 | `syncForkButtons` | fn |  |
| 5581 | `scheduleForkButtons` | fn |  |
| 5667 | `wbsPanelShown` | fn | 因此：① 只在可见时做面板内的工作；② 只对「与注入功能相关」的 mutation 反应。 |
| 5673 | `wbsTabActive` | fn |  |
| 5679 | `wbsMutationsRelevant` | fn |  |
| 5696 | `syncGlassComposerTriggerBackgrounds` | fn | 毛玻璃主题下按实际节点写入内联透明背景，并在节点重建时重新应用。 |
| 5717 | `onDomChange` | fn |  |
| 5733 | `onInputSync` | fn |  |
| 5764 | `scheduleDomChange` | fn |  |
| 5798 | `acLimitBannerPresent` | fn |  |
| 5810 | `acLimitWatchTick` | fn |  |
| 5847 | `readFabBottom` | fn |  |
| 5854 | `clampFabBottom` | fn |  |
| 5859 | `clampFabRight` | fn |  |
| 5864 | `applyFabPosition` | fn |  |
| 5877 | `scheduleFabPos` | fn |  |
| 5885 | `positionFab` | fn |  |
| 5903 | `fixWidgetIframeBg` | fn |  |
| 5936 | `syncModernQueueSnapshot` | fn |  |
| 6042 | `dropModernOptimisticItem` | fn |  |
| 6056 | `getModernQueueSnapshot` | fn |  |
| 6071 | `findWbsAdapter` | fn |  |
| 6114 | `get` | method |  |
| 6125 | `bootstrapModernQueueBridge` | fn |  |
| 6150 | `waitForModernQueueAdapter` | fn | 第二次点击会得到两条。这里异步等待官方 adapter + 当前会话，不阻塞渲染主线程。 |
| 6154 | `probe` | fn |  |
| 6177 | `warmModernQueueAdapter` | fn | 后台预热只做只读查找，不触碰用户操作；点击路径随后直接复用缓存。 |
| 6189 | `handleModernQueueActionClick` | fn |  |
| 6220 | `stashSigs` | fn |  |
| 6226 | `stashIds` | fn |  |
| 6232 | `recordStashQueueItem` | fn |  |
| 6261 | `isStashItem` | fn | 判断一个 queue item 是否为「暂存提示词」消息（按文本签名匹配，仅当前会话） |
| 6274 | `syncQueueDomIds` | fn |  |
| 6301 | `syncQueueTags` | fn | 同步标签（仅当前会话的暂存签名）。只做幂等 DOM 插入/移除，不改 React 属性。 |
| 6332 | `watchQueueOrder` | fn |  |
| 6348 | `stashOrderValid` | fn | 顺序合规判定：按 order 排序的 pending 项中，第一个不是暂存项（即普通项在最前） |
| 6359 | `guardStashedPause` | fn |  |
| 6508 | `enforceStashOrder` | fn |  |
| 6550 | `wrapQueueReorder` | fn | 兼容旧调用点（onDomChange/onInputSync/setTimeout 仍调用旧函数名，改为内部转发） |
| 6555 | `clearModernComposerDraft` | fn | 暂存会话完全一致的 store；持久化键删除是官方 store 更新未同步落盘时的窄兜底。 |
| 6594 | `clearComposerViaOnChange` | fn | 直接清 store/onChange 有渲染进程风险——一律跳过（输入框留着内容，用户可见可清）。 |
| 6681 | `saveAutomationDraft` | fn | rich blocks in the existing stash format; only status crosses CDP. |
| 6699 | `withQueueTimeout` | fn | 队列操作超时包装：WorkBuddy 内部 Promise 可能永不 settle，超时后走本地暂存兜底，避免"卡死" |
| 6714 | `enqueueToWorkBuddyQueue` | fn |  |
| 6785 | `crumb` | fn |  |
| 6872 | `robotDrawing` | fn |  |
| 6877 | `robotSamples` | fn |  |
| 6892 | `mountRobotFace` | fn | Only observe the visible composer control. A stop button disappearing is not a success sig |
| 6899 | `isReplying` | fn |  |
| 6902 | `paint` | fn |  |
| 6927 | `readControl` | fn |  |
| 6934 | `sync` | fn |  |
| 6953 | `schedule` | fn |  |
| 7016 | `bind` | fn |  |
| 7023 | `visitUpdates` | fn |  |
| 7041 | `findUsage` | fn |  |
| 7059 | `blockText` | fn |  |
| 7069 | `maxOf` | fn |  |
| 7078 | `consume` | fn |  |
| 7113 | `subscribe` | fn |  |
| 7132 | `status` | fn |  |
| 7166 | `destroy` | fn |  |
| 7195 | `maxW` | fn |  |
| 7196 | `maxH` | fn |  |
| 7197 | `apply` | fn |  |
| 7232 | `endDrag` | fn |  |
| 7270 | `preloadAutomationDiscovery` | fn |  |
| 7276 | `findCreditSegment` | fn |  |
| 7285 | `ensureStatusPopover` | fn |  |
| 7296 | `hideStatusPopover` | fn |  |
| 7304 | `positionStatusPopover` | fn |  |
| 7335 | `showStatusPopover` | fn |  |
| 7348 | `creditPopoverHtml` | fn |  |
| 7355 | `creditOwnersPopoverHtml` | fn |  |
| 7366 | `hideCreditTooltip` | fn |  |
| 7372 | `showCreditTooltip` | fn |  |
| 7399 | `rotationReminderEnabled` | fn |  |
| 7464 | `setupFoldCard` | fn | onChange(collapsed) 供调用方同步图标 / aria-label / 浮层；返回 setCollapsed 供程序化开合。 |
| 7475 | `apply` | fn |  |
| 7539 | `syncOpsDot` | fn |  |
| 7545 | `setOpsFlag` | fn | 供 renderFailoverCard / renderContextAuditCard 回填（函数声明会提升，可以先用后定义） |
| 7552 | `placeOpsPopover` | fn | 不用 fixed —— .wbs-panel 的 backdrop-filter 会把它降格成「相对面板」的绝对定位。 |
| 7566 | `setOpsPopover` | fn |  |
| 7612 | `idleMinutesText` | fn |  |
| 7623 | `fillIdleSummary` | fn | （命中词条后还会吞掉紧随的空格）。标签走整句词条，账号名/数字放 skip 子树。 |
| 7626 | `label` | fn |  |
| 7631 | `data` | fn |  |
| 7637 | `sep` | fn |  |
| 7638 | `gap` | fn |  |
| 7649 | `renderIdleCard` | fn |  |
| 7695 | `refreshIdleCard` | fn |  |
| 7703 | `saveIdleCard` | fn |  |
| 7763 | `failoverClock` | fn |  |
| 7768 | `failoverAccountLabel` | fn |  |
| 7777 | `failoverReasonText` | fn | 后端 reason（英文码）→ 一句整句中文词条。半句不命中词典，会被短词撕开。 |
| 7790 | `failoverDataRow` | fn | 拼在一起的账号名会被词典就地替换（「账号B」→「AccountB」，数据被当文案翻了）。 |
| 7804 | `failoverWindowRows` | fn | 前端不自己算窗口（两个时钟会对不上）—— 只挑出还没到期的那些。 |
| 7820 | `renderFailoverCard` | fn |  |
| 7868 | `refreshFailoverCard` | fn |  |
| 7930 | `caFindingRows` | fn | fix.kind 三态：auto=一键执行 / paste=复制指令粘给 AI / manual=只有建议文本。 |
| 7988 | `runContextFix` | fn | auto 类：直接调路由落地。前端**只传 fixId**，路径由后端算（避免面板成为任意路径移动的入口）。 |
| 8011 | `copyFixPrompt` | fn | paste 类：把 prompt 复制走 —— 老叶拿到直接粘给我就能执行，不用自己组织语言。 |
| 8014 | `done` | fn |  |
| 8019 | `fallback` | fn |  |
| 8042 | `renderContextAuditCard` | fn |  |
| 8092 | `loadContextAuditCard` | fn |  |
| 8118 | `openHandoff` | fn | 先选择来源，确认草稿后才写剪贴板。切换来源需要重新打开，避免覆盖编辑中的草稿。 |
| 8151 | `note` | fn |  |
| 8152 | `selectAll` | fn |  |
| 8153 | `close` | fn |  |
| 8171 | `resetPreview` | fn |  |
| 8284 | `openInheritance` | fn |  |
| 8312 | `note` | fn |  |
| 8313 | `close` | fn |  |
| 8319 | `paintGlobal` | fn |  |
| 8349 | `refresh` | fn |  |
| 8415 | `openAccountOrderModal` | fn |  |
| 8442 | `close` | fn |  |
| 8447 | `drawRows` | fn |  |
| 8456 | `move` | fn |  |
| 8462 | `syncMode` | fn |  |
| 8541 | `setupCreditSummary` | fn |  |
| 8551 | `hide` | fn |  |
| 8556 | `deferHide` | fn |  |
| 8557 | `show` | fn |  |
| 8616 | `openOfficialGrowthCenter` | fn |  |
| 8622 | `confirmCurrentGrowthAccount` | fn |  |
| 8633 | `setupAccountNotePopover` | fn |  |
| 8650 | `trigger` | fn |  |
| 8651 | `dirty` | fn |  |
| 8652 | `update` | fn |  |
| 8659 | `hide` | fn |  |
| 8674 | `position` | fn |  |
| 8686 | `show` | fn |  |
| 8707 | `deferHide` | fn |  |
| 8715 | `submit` | fn |  |
| 8787 | `setupDailyProgressPopover` | fn |  |
| 8794 | `findRing` | fn |  |
| 8802 | `hide` | fn |  |
| 8812 | `deferHide` | fn |  |
| 8822 | `show` | fn |  |
| 8840 | `updateDailyTravelCountdowns` | fn |  |
| 8949 | `setupModelRateLimitPopover` | fn |  |
| 8956 | `findBadge` | fn |  |
| 8964 | `hide` | fn |  |
| 8977 | `deferHide` | fn |  |
| 8987 | `show` | fn |  |
| 8999 | `showSummary` | fn |  |
| 9082 | `closeSecureTransferModal` | fn |  |
| 9086 | `openSecureTransferModal` | fn |  |
| 9125 | `selectedIds` | fn |  |
| 9126 | `syncSelection` | fn |  |
| 9246 | `downloadTransfer` | fn |  |
| 9263 | `readTransferFile` | fn |  |
| 9272 | `copyPlainText` | fn |  |
| 9292 | `onExportAccounts` | fn | 导出账号：密码必填，daemon 使用随机 salt 加密后触发浏览器下载。 |
| 9308 | `onConfirm` | method |  |
| 9321 | `onImportFile` | fn | 导入账号：读文件后输入密码；空密码仅对历史 workdaddy 格式有效。 |
| 9345 | `openAccountImportChoice` | fn |  |
| 9365 | `sync` | fn |  |
| 9387 | `formatTokenCount` | fn |  |
| 9396 | `usageTrendChartHtml` | fn |  |
| 9404 | `usageTrendColors` | fn |  |
| 9411 | `resolveUsageColor` | fn |  |
| 9424 | `usagePieData` | fn |  |
| 9439 | `usagePieHtml` | fn |  |
| 9444 | `percent` | fn |  |
| 9445 | `description` | fn |  |
| 9446 | `legendRow` | fn |  |
| 9473 | `wireUsagePies` | fn |  |
| 9477 | `clear` | fn |  |
| 9482 | `preview` | fn |  |
| 9511 | `usageTrendGroups` | fn |  |
| 9533 | `renderUsageBreakdown` | fn |  |
| 9583 | `renderUsageTrendChart` | fn |  |
| 9655 | `hideTooltip` | fn |  |
| 9656 | `showTooltip` | fn |  |
| 9697 | `usageTimeSegmentHtml` | fn |  |
| 9705 | `onTokenStats` | fn |  |
| 9727 | `closeStats` | fn |  |
| 9756 | `usageDays` | fn |  |
| 9773 | `renderCredits` | fn |  |
| 9807 | `setCreditBusy` | fn |  |
| 9814 | `creditQueryFailed` | fn |  |
| 9821 | `showCreditJob` | fn |  |
| 9841 | `pollCreditJob` | fn |  |
| 9854 | `loadCredits` | fn |  |
| 9904 | `load` | fn | 就失去了入口 ⇒ 死代码里的副本永远看不到，只会与真实现漂移，故摘掉。 |
| 9961 | `shellIcon` | fn | including late-mounted extensions. No duplicate IDs or alternate routing. |
| 9965 | `mountPanelShell` | fn |  |
| 9986 | `label` | fn |  |
| 9990 | `caption` | fn |  |
| 9997 | `dismiss` | fn |  |
| 10002 | `sync` | fn |  |
| 10040 | `outside` | fn |  |
| 10050 | `closeTaskLayers` | fn |  |
| 10054 | `bindPanelLayer` | fn |  |
| 10066 | `onKey` | fn |  |
| 10080 | `release` | fn |  |
| 10093 | `setDecisionTone` | fn |  |
| 10106 | `decisionError` | fn |  |
| 10127 | `perfTableHtml` | fn |  |
| 10165 | `onThinkingPerf` | fn |  |
| 10187 | `closePerf` | fn |  |
| 10201 | `load` | fn | 首屏慢（要扫 traces，首次 3–8 秒）⇒ 先渲染骨架再异步填表，绝不阻塞面板。 |
| 10235 | `wbsIsDarkTheme` | fn | 三维筛选（日期 × 账号 × 模型）与全部图表都在 HTML 内完成（数据内嵌 ⇒ 切筛选零延迟、断网可用）。 |
| 10247 | `onUsageBoard` | fn |  |
| 10280 | `boardUrl` | fn |  |
| 10284 | `closeBoard` | fn |  |
| 10298 | `showOverlay` | fn |  |
| 10299 | `hideOverlay` | fn |  |
| 10300 | `syncSrcBtn` | fn |  |
| 10301 | `loadBoard` | fn |  |
| 10314 | `fmtBoardTime` | fn |  |
| 10317 | `p2` | fn |  |
| 10320 | `generateBoard` | fn |  |
| 10360 | `panelText` | fn |  |
| 10361 | `updatePanelLabels` | fn |  |
| 10366 | `setQuickView` | fn |  |
| 10413 | `rememberTab` | fn |  |
| 10416 | `readPanelTab` | fn |  |
| 10428 | `restorePanelTab` | fn |  |
| 10450 | `switchTab` | fn |  |
| 10515 | `buildAutomationPane` | fn |  |
| 10519 | `defaultTask` | fn |  |
| 10522 | `triggerBadgesHtml` | fn |  |
| 10542 | `autoSyncSuffix` | fn | 纯数字 + 斜杠语言无关、不需要入典；但必须**拼在整句 label 之后**，否则短词条会把句子撕开。 |
| 10551 | `autoProtocolLabel` | fn |  |
| 10555 | `taskStatusLabel` | fn |  |
| 10567 | `lastRunLabel` | fn |  |
| 10573 | `runFor` | fn |  |
| 10574 | `selectedIds` | fn |  |
| 10578 | `matchesTask` | fn |  |
| 10586 | `taskFlag` | fn |  |
| 10594 | `selectableTasks` | fn |  |
| 10597 | `allSelected` | fn |  |
| 10598 | `syncBatchControls` | fn |  |
| 10606 | `render` | fn |  |
| 10677 | `load` | fn |  |
| 10680 | `renderExamples` | fn |  |
| 10694 | `loadAgentInfo` | fn |  |
| 10700 | `fuzzyTaskName` | fn |  |
| 10711 | `discoverySourceLabel` | fn |  |
| 10714 | `renderAutomationDiscovery` | fn |  |
| 10759 | `showAutomationDiscoveryGuide` | fn |  |
| 10769 | `showAutomationDiscovery` | fn |  |
| 10807 | `loadAutomationDiscovery` | fn |  |
| 10821 | `exampleById` | fn |  |
| 10824 | `generateAgentTask` | fn |  |
| 10842 | `finishSafetyReview` | fn |  |
| 10851 | `pollSafetyReview` | fn |  |
| 10866 | `startSafetyReview` | fn |  |
| 10877 | `closePanelModal` | fn |  |
| 10883 | `mountTaskLayer` | fn |  |
| 10887 | `close` | fn |  |
| 10892 | `showAutomationConfirm` | fn |  |
| 10916 | `showAutomationLogs` | fn |  |
| 10954 | `showEditor` | fn |  |
| 10980 | `syncScheduleFields` | fn |  |
| 10996 | `hideEditor` | fn |  |
| 10997 | `saveEditor` | fn |  |
| 11041 | `isScheduledSendTaskUI` | fn |  |
| 11044 | `schedPad2` | fn |  |
| 11045 | `schedLocalSlot` | fn |  |
| 11048 | `schedDefaultOnceAt` | fn |  |
| 11054 | `schedWhenLabel` | fn |  |
| 11065 | `schedConversationLabel` | fn |  |
| 11076 | `schedRequestFromTask` | fn | 任务被复制或改名后，meta.request 里的旧值不能回写到原任务。 |
| 11086 | `hideScheduledSend` | fn |  |
| 11088 | `showScheduledSend` | fn |  |
| 11146 | `whenValue` | fn |  |
| 11154 | `currentRequest` | fn |  |
| 11169 | `syncSummary` | fn |  |
| 11175 | `syncWhen` | fn |  |
| 11182 | `setTarget` | fn |  |
| 11195 | `fitConversationList` | fn | 行数按选项数取 2~6，选项少时不留一堆空行。 |
| 11210 | `renderConversations` | fn |  |
| 11224 | `loadConversations` | fn |  |
| 11245 | `saveScheduledSend` | fn |  |
| 11321 | `mountAutomationModal` | fn |  |
| 11346 | `showCapabilities` | fn |  |
| 11356 | `showExamples` | fn |  |
| 11365 | `syncDraft` | fn |  |
| 11377 | `exportAutomationTasks` | fn |  |
| 11386 | `importIssueLabel` | fn |  |
| 11396 | `showTaskImport` | fn |  |
| 11412 | `selected` | fn |  |
| 11413 | `syncSelection` | fn |  |
| 11430 | `readAutomationImport` | fn |  |
| 11445 | `startPicker` | fn |  |
| 11464 | `filterTasks` | fn |  |
| 11508 | `wbsOfficialEsc` | fn |  |
| 11514 | `wbsOfficialCardHTML` | fn |  |
| 11538 | `wbsOfficialEmpty` | fn |  |
| 11542 | `wbsLoadOfficial` | fn |  |
| 11676 | `isTaskSessionRecordUI` | fn |  |
| 11681 | `canonicalWorkspaceUI` | fn |  |
| 11698 | `sessionCopyAccountLabel` | fn |  |
| 11704 | `renderSessionCopyProgress` | fn |  |
| 11735 | `scheduleSessionCopyProgressPoll` | fn |  |
| 11739 | `pollActiveSessionCopyJob` | fn |  |
| 11758 | `fmtCostInt` | fn |  |
| 11760 | `renderSessionCostCard` | fn |  |
| 11789 | `metric` | fn |  |
| 11810 | `copyCurrentConversation` | fn | 取会话控制器复用本地既有 acFindConversationController（与成本卡同一个「当前会话」口径）。 |
| 11836 | `refreshSessionCost` | fn |  |
| 11873 | `settleCostFetch` | fn |  |
| 11885 | `startSessionCostPolling` | fn |  |
| 11894 | `stopSessionCostPolling` | fn |  |
| 11901 | `buildSessionsPane` | fn |  |
| 12023 | `renderSessionExport` | fn |  |
| 12045 | `renderExportReadFailure` | fn | 有限重试后给出明确出口：重试（重新轮询）/ 放弃（清空进度卡，恢复导出按钮）。 |
| 12060 | `pollSessionExport` | fn |  |
| 12089 | `cloudEls` | fn |  |
| 12101 | `cloudAccountName` | fn |  |
| 12109 | `renderCloudCard` | fn |  |
| 12160 | `checkCloudGhosts` | fn |  |
| 12182 | `runCloudPurge` | fn |  |
| 12211 | `wireCloudCard` | fn |  |
| 12231 | `loadSessionAccounts` | fn | 加载账号下拉（当前账号 + 全部备份账号 + 全部账号） |
| 12264 | `sessSizeFiltered` | fn | 账号总量是**全量口径**，跟筛选无关，所以它只认 sessionsState.totalBytes。 |
| 12278 | `sessMetaText` | fn | A10：每行「时间 · 体积」。体积读不出来的行**不显示**（不写成 0 B 冒充）。 |
| 12286 | `canRefreshSessions` | fn | 有勾选、在批量模式、有弹窗打开、或页面不可见时，一律不做静默刷新。 |
| 12295 | `refreshSessionsSilently` | fn |  |
| 12300 | `clearSessionResults` | fn | 搜索和体积筛选只能从当前账号、当前时间范围派生。切换范围时立即撤下旧行。 |
| 12311 | `loadSessions` | fn |  |
| 12374 | `renderSessions` | fn | 按空间分组渲染：每个空间最多显示 INIT 条 + 展开按钮（每次 +STEP）。 |
| 12390 | `canEditAutoCopy` | fn |  |
| 12394 | `sessSyncButton` | fn | 闭包外的变量在切片里不可见，用外部常量会挂。 |
| 12398 | `autoCopyButton` | fn |  |
| 12480 | `activeAutoCopyCount` | fn |  |
| 12486 | `updateSessFilterSummary` | fn |  |
| 12514 | `updateSessionSummary` | fn |  |
| 12526 | `updateAutoCopyAllButton` | fn |  |
| 12534 | `toggleAutoCopyAll` | fn |  |
| 12557 | `shortWs` | fn |  |
| 12562 | `bindSessEvents` | fn | 会话列表内事件委托 |
| 12618 | `toggleAutoCopyRule` | fn |  |
| 12649 | `updateAutoCopyButtons` | fn |  |
| 12677 | `updateSessCount` | fn |  |
| 12696 | `syncCheckAllBtn` | fn | 全选按钮：根据当前是否全选切换图标（勾选框 空/勾选 两种状态）与文案 |
| 12705 | `fmtHumanTime` | fn | 人性化时间：刚刚 / x 分钟前 / x 小时前 / 昨天 / x 天前 / 日期 |
| 12725 | `setSessBatchBar` | fn | 关闭时恢复。批量按钮行与筛选行共用 toolbar，不再另起一行。 |
| 12744 | `wireSessionsPane` | fn |  |
| 12746 | `filterSessions` | fn |  |
| 13037 | `openCopyModal` | fn | 复制弹窗：选目标账号（复制，非迁移——原会话保留） |
| 13100 | `openAutoCopyConflictModal` | fn | 硬合会产出重复/错序的 tool_call 配对 —— 宁可让用户选一份，也不自动产出坏会话。 |
| 13214 | `openSyncNowModal` | fn | 不切号、不刷新页面；复用后端同一个任务队列，因此进度条 / 暂停 / 继续 三个能力天然连通。 |
| 13255 | `syncForceUi` | fn | 前端先拦一次，与服务端 resolveSyncNowSources 的拦截同源 —— 别等 400 回来才说。 |
| 13305 | `pauseAutoCopy` | fn | 所以这里先提示，下一轮轮询就会拿到 paused 状态。 |
| 13323 | `resumeAutoCopy` | fn | 复制本身幂等（已完成的行按 mapping 判 skipped），重跑等于只搬剩下的。 |
| 13347 | `openDeleteModal` | fn | 否则界面说的和后端删的可能不是一回事。 |
| 13435 | `selectedSessIds` | fn |  |
| 13438 | `showSessModal` | fn |  |
| 13462 | `sessionReadFailed` | fn |  |
| 13470 | `sessionAccountLabel` | fn |  |
| 13477 | `modelMatches` | fn |  |
| 13483 | `modelHost` | fn |  |
| 13486 | `modelVisibleIds` | fn |  |
| 13489 | `resetModelFilter` | fn |  |
| 13495 | `buildModelsPane` | fn |  |
| 13527 | `maskModelKey` | fn | 前端脱敏：与后端 maskApiKey 一致。cell 列表展示短脱敏串，title 同样脱敏；编辑弹窗用明文原值 |
| 13534 | `modelDetailsHtml` | fn |  |
| 13547 | `modelReplacesExisting` | fn |  |
| 13551 | `modelRowHtml` | fn |  |
| 13585 | `loadModels` | fn |  |
| 13609 | `updateModelCounts` | fn |  |
| 13624 | `renderModels` | fn |  |
| 13684 | `updateModelBatchState` | fn |  |
| 13699 | `closeModelOverlays` | fn |  |
| 13706 | `showModelDialog` | fn |  |
| 13736 | `showModelConfirm` | fn |  |
| 13765 | `closeThirdPartyMenu` | fn |  |
| 13771 | `openThirdPartyModels` | fn |  |
| 13896 | `wireModelsPane` | fn |  |
| 13900 | `filterModels` | fn |  |
| 14084 | `findModelBackup` | fn |  |
| 14091 | `openModelEdit` | fn |  |
| 14156 | `gwCtxLabel` | fn |  |
| 14167 | `gwSetModelContext` | fn | 写一个模型的 maxInputTokens；value=0 表示删掉该字段（回落到客户端默认）。 |
| 14189 | `gwCtxInlineEdit` | fn | 提交成功才调用 onCommit；取消 / 非法则原样复位下拉，不写盘。 |
| 14214 | `close` | fn |  |
| 14218 | `commit` | fn |  |
| 14246 | `gwSetAllContexts` | fn | 批量：把同一档位应用到全部已注册条目。 |
| 14270 | `gwCardEl` | fn |  |
| 14271 | `gwDockEl` | fn |  |
| 14272 | `gwEl` | fn |  |
| 14274 | `gwSetDock` | fn | 折叠行 ↔ 大浮层：开 = 每次回到干净初始态（日志与模型面板收起）后刷新；关 = 复位到折叠行。 |
| 14292 | `gwBindDockKey` | fn |  |
| 14306 | `gwBtnEl` | fn |  |
| 14314 | `gwFmtCredits` | fn |  |
| 14319 | `gwFmtRel` | fn |  |
| 14329 | `gwAction` | fn |  |
| 14346 | `gwArm` | fn | 破坏性操作二次确认（armed 双点，替代风格突兀的 window.confirm）。 |
| 14360 | `gwRenderPool` | fn |  |
| 14411 | `gwRender` | fn |  |
| 14520 | `gwFetchPool` | fn |  |
| 14540 | `gwRenderTunnel` | fn |  |
| 14579 | `gwRefresh` | fn |  |
| 14589 | `gwCopyUsage` | fn |  |
| 14601 | `gwToggleLog` | fn |  |
| 14624 | `gwCreditsNum` | fn | 倍率 "x0.05" → 0.05（取不到时给个大值，排序时沉底）。 |
| 14630 | `gwModelBadges` | fn | 一个模型的徽标（思考档位 / 只能思考 / 视觉 / 上下文 / 倍率）。 |
| 14641 | `gwOpenModels` | fn | 打开「注册模型」选择面板：拉可取清单 → 渲染（默认只勾本插件已注册的）。 |
| 14666 | `gwCloseModels` | fn |  |
| 14674 | `gwRenderModels` | fn |  |
| 14777 | `gwOnCtxChange` | fn | 上下文下拉的 change 委托：读值 → 自定义走行内输入 → 写盘。 |
| 14792 | `gwUpdateModelsDiff` | fn | 差异预览：应用后会发生什么。基准 = 面板打开时的勾选快照（所以「只是打开」不算改动）。 |
| 14819 | `gwSyncModelsChecks` | fn | 勾选状态回填到 DOM（工具按钮改完 sel 后调用）。 |
| 14827 | `gwModelsTool` | fn |  |
| 14845 | `gwApplyModels` | fn |  |
| 14864 | `buildGatewayCard` | fn |  |
| 15029 | `setOpen` | fn |  |
| 15126 | `setupFabDrag` | fn |  |
| 15161 | `finishFabDrag` | fn |  |
| 15193 | `isDragging` | method |  |
| 15229 | `closeLoginModal` | fn |  |
| 15238 | `openLoginChoice` | fn |  |
| 15267 | `startSeamlessLogin` | fn |  |
| 15340 | `showEnhanceGroup` | fn | Keep controls mounted: changing groups must not reset edits or repeat setup requests. |
| 15351 | `closeEnhanceDock` | fn |  |
| 15357 | `resetPhraseSelection` | fn |  |
| 15363 | `enhanceRead` | fn |  |
| 15385 | `buildEnhancePane` | fn |  |
| 15571 | `loadDshOps` | fn | dsh-ops 集成：状态 / 一键安装 / 启停 / 卸载（写 mcp.json 与磁盘，重启 WorkBuddy 生效）。 |
| 15706 | `wireUpdatePolicy` | fn | 弹原生确认会静默返回 false，等于按钮永远点不动）。 |
| 15714 | `paint` | fn |  |
| 15723 | `sync` | fn |  |
| 15785 | `wireModelSwitchGuard` | fn |  |
| 15790 | `paint` | fn |  |
| 15794 | `sync` | fn |  |
| 15821 | `wireEnhancePane` | fn |  |
| 15854 | `appearanceSwitch` | fn | Appearance: wallpaper controls depend on takeover; identity and motion do not. |
| 15859 | `readPanelMode` | fn |  |
| 15862 | `panelModeIsDark` | fn |  |
| 15863 | `applyPanelMode` | fn |  |
| 15873 | `wirePanelMode` | fn |  |
| 15880 | `appearanceRange` | fn |  |
| 15884 | `appearanceBackground` | fn |  |
| 15915 | `panelSample` | fn | independent of the active theme. No user data is used for the preview. |
| 15916 | `scene` | fn |  |
| 15931 | `appearanceModes` | fn |  |
| 15948 | `buildThemePane` | fn |  |
| 15989 | `wireThemePane` | fn |  |
| 15990 | `showView` | fn |  |
| 16092 | `resetAppearanceDelete` | fn |  |
| 16101 | `confirmAppearanceDelete` | fn |  |
| 16112 | `syncAppearanceRead` | fn |  |
| 16120 | `syncThemeTakeoverVisibility` | fn |  |
| 16125 | `syncWallpaperCardVisibility` | fn |  |
| 16130 | `loadWallpapers` | fn |  |
| 16133 | `wireWallpaperEditor` | fn |  |
| 16140 | `paint` | fn |  |
| 16155 | `report` | fn |  |
| 16164 | `flush` | fn | Serialize writes: each endpoint reapplies the same client theme. Coalesce drag events per  |
| 16179 | `control` | fn |  |
| 16209 | `readControls` | fn |  |
| 16220 | `wireWallpaperLibrary` | fn |  |
| 16227 | `release` | fn |  |
| 16231 | `title` | fn |  |
| 16245 | `display` | fn |  |
| 16256 | `fetchImage` | fn | Electron file pages need blob URLs. Share the selected thumbnail with the preview and revo |
| 16260 | `fail` | fn |  |
| 16277 | `chooseSource` | fn |  |
| 16286 | `select` | fn |  |
| 16292 | `render` | fn |  |
| 16325 | `run` | fn |  |
| 16336 | `apply` | fn |  |
| 16345 | `addImage` | fn |  |
| 16384 | `showingVideo` | fn |  |
| 16385 | `labelPlayback` | fn |  |
| 16390 | `clearClip` | fn |  |
| 16397 | `unavailable` | fn |  |
| 16405 | `previewVisible` | fn |  |
| 16409 | `previewClip` | fn |  |
| 16427 | `refreshPreview` | fn |  |
| 16455 | `syncPreviewVisibility` | fn |  |
| 16477 | `pickVideo` | fn |  |
| 16532 | `lockPanelHeight` | fn | 面板高度固定为主题页高度：防止切 tab 时高度忽高忽低（首次主题页壁纸渲染后锁定一次） |
| 16552 | `buildPcPane` | fn |  |
| 16585 | `sleepMismatch` | fn |  |
| 16588 | `renderSleepState` | fn |  |
| 16621 | `postSleepMode` | fn |  |
| 16649 | `syncSleepState` | fn |  |
| 16667 | `buildAboutPane` | fn |  |
| 16735 | `wireTelemetrySettings` | fn |  |
| 16739 | `feedback` | fn |  |
| 16745 | `request` | fn |  |
| 16774 | `checkForUpdate` | fn |  |
| 16779 | `current` | fn |  |
| 16780 | `finish` | fn |  |
| 16804 | `notice` | fn |  |
| 16845 | `updateLogTimestamp` | fn |  |
| 16850 | `appendUpdateLog` | fn |  |
| 16863 | `formatDownloadRate` | fn |  |
| 16869 | `formatDownloadEta` | fn |  |
| 16877 | `formatDownloadTransfer` | fn |  |
| 16890 | `formatUpdateFailure` | fn |  |
| 16903 | `startUpdate` | fn | Windows 打开可见安装向导；macOS 等待目标版本的服务就绪。 |
| 16945 | `pollUpdateProgress` | fn |  |
| 16949 | `finish` | fn |  |
| 16961 | `renderRebootUi` | fn |  |
| 17059 | `buildTokenPane` | fn |  |
| 17106 | `setStatus` | fn |  |
| 17110 | `loadConfigured` | fn |  |
| 17117 | `renderModels` | fn |  |
| 17127 | `postJson` | fn |  |
| 17186 | `loadThemes` | fn |  |
| 17193 | `applyTheme` | fn |  |
| 17201 | `themeSelectValue` | fn | 当前主题 id（壁纸切换目标）：segmented 激活项；无则 nebula |
| 17219 | `openWebsite` | method |  |
| 17224 | `unlockDebug` | method |  |
| 17247 | `getItem` | method |  |
| 17248 | `setItem` | method |  |
| 17249 | `removeItem` | method |  |
| 17253 | `nativeAvatarSource` | fn |  |
| 17262 | `updateAvatarPreview` | fn |  |
| 17275 | `restoreAvatarDom` | fn |  |
| 17282 | `syncSidebarAvatar` | fn |  |
| 17315 | `applyAvatar` | fn |  |
| 17348 | `hexOf` | fn | 上传按钮/文件输入位于主题 pane（构建后由 wireThemePane 事件委托处理） |
| 17351 | `mixArr` | fn |  |
| 17352 | `extractPalette` | fn |  |
| 17386 | `imageToTheme` | fn |  |
| 17475 | `syncAskSwitch` | fn |  |
| 17523 | `ndEl` | fn |  |
| 17526 | `ndRefreshCount` | fn |  |
| 17536 | `ndSwitchEl` | fn |  |
| 17541 | `wireNoDisturbPane` | fn | 免打扰开关绑定（wireEnhancePane 调用） |
| 17581 | `bulkNoDisturb` | fn | 批量开/关：串行逐个应用（开需要已弹过确认；关直接执行） |
| 17615 | `setNoDisturb` | fn | 统一开关设置入口：POST daemon → 回写 UI 状态 → 联动 autoApprove observer |
| 17631 | `ndTitle` | fn |  |
| 17638 | `showNoDisturbConfirm` | fn | 挂载到面板容器（.wbs-panel）内并 absolute 覆盖，弹窗居中于面板而不是整个 WorkBuddy 窗口 |
| 17657 | `cleanup` | fn |  |
| 17661 | `onClick` | fn |  |
| 17674 | `syncNoDisturb` | fn | 从 daemon 拉开关状态并同步 UI（含自动点允许 observer 启停） |
| 17681 | `applyNoDisturbState` | fn |  |
| 17773 | `acLogLine` | fn |  |
| 17778 | `acLog` | fn |  |
| 17788 | `acLogR` | fn | 限频日志：同一 key 在窗口内最多打一条（流式 mutation 每帧都打会刷屏） |
| 17797 | `acSessionTitle` | fn |  |
| 17805 | `acMonitorLog` | fn |  |
| 17812 | `acScheduleMonitorLogRender` | fn |  |
| 17822 | `acResetState` | fn |  |
| 17854 | `acShowStatus` | fn |  |
| 17860 | `acHideStatus` | fn |  |
| 17865 | `acStartStatusAnim` | fn |  |
| 17866 | `acStopStatusAnim` | fn |  |
| 17869 | `acWeak` | fn | 弱提示：复用卡片标题右侧的 wbs-ac-status 小字，4s 后自动清除；若状态常驻显示则暂停，提示结束恢复 |
| 17882 | `acNotifyLimit` | fn |  |
| 17903 | `acPickBodyBlock` | fn | 取正文块：内容容器直接子块中排除 widget/推理/元信息折叠，优先最后一段文本内容块（_assistantTextContent/markdown） |
| 17920 | `acHasMarker` | fn | 匹配消息末尾的 [wbs-reply-done]: … 行（渲染不可见）。 |
| 17930 | `acHasCompletionActions` | fn |  |
| 17949 | `acSwitchConversationId` | fn | 读不到就返回空串 —— 不能为了「带上一个 id」把切换本身拖挂。 |
| 17957 | `acHasErrorSignal` | fn |  |
| 17971 | `acLooksTruncated` | fn |  |
| 17979 | `acReplyDecision` | fn |  |
| 17991 | `acIsBusyEl` | fn | 只认「可见 + 未隐藏 + 未禁用」的元素，避免把隐藏残留的停止按钮误判为忙碌 |
| 18007 | `acIsBusy` | fn |  |
| 18012 | `acFindComposer` | fn | 定位输入框：优先 textarea，其次 contenteditable；必须可见 |
| 18020 | `acComposerText` | fn |  |
| 18033 | `acFindSendButton` | fn | 定位发送按钮：最后一个可见、带 send/发送 语义的按钮 |
| 18049 | `acSetValue` | fn | 写入输入框（React 合成事件需 native setter；contenteditable/Slate 用插入文本） |
| 18070 | `acPressEnter` | fn |  |
| 18079 | `acAssistantMsgId` | fn | 用于 baseline 解锁/切换识别——只认官方 ID，绝不回退文本签名（文本变化不得视为新回复） |
| 18089 | `acMsgSignature` | fn | 消息稳定签名：正文规范化文本截断——DOM 虚拟列表重建后签名不变，可稳定判重（judgedMessages 用签名而非节点引用） |
| 18106 | `acUserMsgSnapshot` | fn | 用户消息快照（发送前后对比，作为真实发送证据） |
| 18128 | `acControllerComposerEmpty` | fn |  |
| 18136 | `acSendViaController` | fn | 不依赖输入框 DOM 与 CDP。只有控制器缺失/调用失败时才回退旧发送链。 |
| 18183 | `acSendContinue` | fn | 发送主流程：检测到异常中断先 toast 预告，记录发送前用户消息快照，然后发送固定文案 |
| 18220 | `acDoSend` | fn | CDP 失败才兜底：按钮可用（存在且未禁用）则先写入固定文案再点按钮；最后手段为本地模拟填写+合成 Enter。 |
| 18258 | `acVerifySent` | fn | 仅凭「输入框清空」不算成功（空输入框点发送=没发也清空）；证据缺失则重试，超时按失败汇报。 |
| 18306 | `acUserCancelled` | fn | 该消息是否为「用户主动取消」：内容容器带 cb-user-cancelled-indicator → 不发送继续，仅记日志 |
| 18312 | `acFindConversationController` | fn | WorkBuddy 与 WorkBuddy AI 若采用同一 controller 均走此路径。 |
| 18361 | `acCaptureControllerError` | fn |  |
| 18375 | `acRecordModelRateLimit` | fn |  |
| 18402 | `acControllerSnapshot` | fn |  |
| 18460 | `acControllerCheck` | fn |  |
| 18534 | `acBindController` | fn |  |
| 18567 | `acSettleCheck` | fn | 兜底：feedback 一直未出现（选择器失效）时，消息静默超 AC_IDLE_FALLBACK_MS 也判定一次 |
| 18662 | `acScheduleSettle` | fn |  |
| 18675 | `acActiveConversationId` | fn | 全部取不到返回 ''；绝不回退到任意会话、标题或文本（共享的 getConversationId 有任意会话兜底，本模块不用） |
| 18709 | `acSessionSig` | fn | 取不到返回 '' → 调用方保守跳过判定（绝不回退任意会话/标题/文本） |
| 18717 | `acSnapshot` | fn | 观察快照：最后一条助手消息「行」与内容容器 + 消息总数 |
| 18730 | `acOnMutation` | fn | 计数增加或消息 key 变化 → 解除等待进入新回复流；feedback/文本变化仅在非等待期判定 |
| 18829 | `acStartLegacyMonitor` | fn | 启动监控：优先绑定 ConversationController stores；旧客户端找不到 controller 时才挂 DOM observer。 |
| 18885 | `acStopLegacyMonitor` | fn |  |
| 18906 | `acMultiUpdateStatus` | fn |  |
| 18920 | `acMultiCreateSession` | fn |  |
| 18952 | `acMultiStatusFromResource` | fn |  |
| 18957 | `acMultiHandleSessionResourceUpdate` | fn |  |
| 18985 | `acMultiReconcileSidebar` | fn |  |
| 18995 | `panelScenery` | fn |  |
| 19002 | `mountSwitchPreferences` | fn | The footer stays put. Move the original controls once, retaining their handlers and fold p |
| 19025 | `close` | fn |  |
| 19033 | `lock` | fn |  |
| 19067 | `mountAccountDashboard` | fn | account button: no alternate API path, confirmation timer or health policy. |
| 19071 | `block` | fn |  |
| 19078 | `button` | fn |  |
| 19081 | `text` | fn |  |
| 19082 | `html` | fn |  |
| 19117 | `name` | fn |  |
| 19118 | `amount` | fn |  |
| 19119 | `label` | fn |  |
| 19124 | `value` | fn |  |
| 19125 | `balance` | fn |  |
| 19126 | `usage` | fn |  |
| 19130 | `activity` | fn |  |
| 19143 | `analyze` | fn | Unknown dates and expired segments never count as future allocations. |
| 19172 | `due` | fn |  |
| 19182 | `monogram` | fn |  |
| 19187 | `avatar` | fn |  |
| 19193 | `paintQuick` | fn |  |
| 19215 | `paintLedger` | fn |  |
| 19244 | `visibleCards` | fn |  |
| 19249 | `paint` | fn |  |
| 19309 | `reset` | fn |  |
| 19310 | `schedule` | fn |  |
| 19367 | `spaceText` | fn |  |
| 19368 | `localizeStorage` | fn |  |
| 19372 | `spaceMatches` | fn |  |
| 19379 | `spaceFocus` | fn |  |
| 19384 | `spaceNum` | fn |  |
| 19389 | `spaceShare` | fn |  |
| 19397 | `spaceTimeText` | fn |  |
| 19401 | `pad` | fn |  |
| 19405 | `spaceBaseName` | fn |  |
| 19410 | `spaceScanEls` | fn |  |
| 19427 | `setSpaceScanBox` | fn | state: '' 跑动中 / 'ok' / 'err' / 'paused'，与 .wbs-sess-progress 的修饰类一致。 |
| 19462 | `hideSpaceScanBox` | fn |  |
| 19475 | `stopSpacePolling` | fn |  |
| 19479 | `spaceJobSub` | fn |  |
| 19487 | `renderSpaceJob` | fn |  |
| 19507 | `spaceRowHtml` | fn |  |
| 19518 | `spaceRestRow` | fn |  |
| 19526 | `renderSpaceEmpty` | fn |  |
| 19545 | `spaceConvLabel` | fn | 标题只在会话库里，扫描器已透传到 space.conversations，这里把它提为主标签、路径降为副标签。 |
| 19553 | `spaceSubText` | fn |  |
| 19572 | `spaceSortOf` | fn |  |
| 19580 | `spaceSortClick` | fn | 第一下 = 从大到小 / 从多到少（用户要的默认），再点同一列才反过来；换一列 = 新列重新从大到小。 |
| 19588 | `spaceSortName` | fn |  |
| 19595 | `spaceSortList` | fn | 原地排序会让「默认顺序」在第二次渲染时已经无从恢复。 |
| 19616 | `spaceSortHeadHtml` | fn | 文案保持中文原文，交给 i18n 扫描器整句替换（两条 tooltip 必须整句入词典，否则会被撕成中英混合）。 |
| 19634 | `spaceSortRender` | fn | 用最近一次结果重渲染。数据没变、只是顺序变了 —— 不打 daemon、也不重新扫描。 |
| 19641 | `onSpaceSortClick` | fn | 所以每次重渲染都不需要重新绑事件。 |
| 19675 | `renderSpaceResult` | fn |  |
| 19826 | `sharedHint` | fn | 共享项是 dataRoot 的直接子项，给几个高频的补一句人话解释，其余留空。 |
| 19844 | `scheduleSpacePoll` | fn |  |
| 19852 | `spaceReadError` | fn |  |
| 19861 | `pollSpaceScan` | fn |  |
| 19894 | `startSpaceScan` | fn |  |
| 19917 | `cancelSpaceScan` | fn |  |
| 19936 | `refreshSpaceScan` | fn | 进入空间页：正在跑就接管进度，否则用缓存结果秒出；没有缓存才提示扫描。 |
| 19968 | `buildSpacesPane` | fn |  |
| 20026 | `sessionDirtyResourceRecords` | fn |  |
| 20037 | `bindSessionDirtyMonitor` | fn |  |
| 20069 | `acMultiBindSessionResource` | fn |  |
| 20082 | `acMultiUnbindSessionResource` | fn |  |
| 20091 | `acMultiSchedule` | fn |  |
| 20100 | `acMultiSend` | fn |  |
| 20143 | `acMultiCheckSession` | fn |  |
| 20242 | `acMultiBindController` | fn |  |
| 20293 | `acMultiFinishSession` | fn |  |
| 20302 | `acMultiDetachController` | fn |  |
| 20311 | `acMultiProbeSidebarApproval` | fn |  |
| 20368 | `acPendingItemSessionId` | fn | 解析侧栏待确认 .conversation-item → 官方会话 id（title 匹配 acMulti.sessions，key 需稳定 id） |
| 20391 | `acCdpClick` | fn |  |
| 20399 | `acAutoApproveClickItem` | fn |  |
| 20418 | `acAutoApproveItemByTitle` | fn |  |
| 20430 | `acAutoApprovePendingOnce` | fn |  |
| 20568 | `acAutoApproveReleaseStale` | fn | 不依赖易滞留的 session.status（sidebar 途径可能残留 awaiting-approval）。只有仍待确认的会话才保留 episodes。 |
| 20613 | `acAutoApproveFastStart` | fn |  |
| 20623 | `acAutoApproveFastStop` | fn |  |
| 20627 | `acMultiDiscover` | fn |  |
| 20663 | `acStartMultiMonitor` | fn |  |
| 20682 | `acStopMultiMonitor` | fn |  |
| 20700 | `acStartMonitor` | fn |  |
| 20705 | `acStopMonitor` | fn |  |
| 20711 | `acRenderLog` | fn | 把已累积日志渲染进开发者工具卡片（buildEnhancePane 重建后恢复显示） |
| 20722 | `acMonitorStatusLabel` | fn |  |
| 20731 | `acMonitorSafeDetail` | fn |  |
| 20743 | `acRenderMonitorLogModal` | fn |  |
| 20795 | `wireAutoContinuePane` | fn |  |
| 20828 | `wireSessionControls` | fn | 会话模块控件绑定：暂存提示词/消息索引/快捷短语开关 + 快捷短语列表。面板每次打开重建时重绑。 |
| 20842 | `paintMdOptions` | fn |  |
| 20985 | `syncAutoContinue` | fn |  |
| 20989 | `applyAutoContinueState` | fn |  |
| 21002 | `syncAutoContinueMonitor` | fn | 按 daemon 状态启动/停止监控（注入后、增强页构建时、开关切换时都会调用） |
| 21012 | `ensureAutoContinueMonitor` | fn | 注入后无条件检查一次开关状态（不依赖打开增强页），根除"开关开着但监控没跑" |
| 21018 | `acCheckPromptOnOpen` | fn | 每次打开面板时校验：开关开着但本地自定义指令块已丢失（外部重写/误删）→ 请求 daemon 补写（不弹 toast） |
| 21052 | `startNoDisturbAutoApprove` | fn | —— 弹窗自动点允许（兜底，默认关）—— |
| 21070 | `stopNoDisturbAutoApprove` | fn |  |
| 21075 | `scheduleNdScan` | fn |  |
| 21079 | `ndQueueScanRoot` | fn |  |
| 21099 | `ndVisible` | fn | background cards are intentionally allowed through the structured gate. |
| 21121 | `ndNormalizeLabel` | fn |  |
| 21125 | `ndIsDecisionGroup` | fn | 容器是否构成「允许+拒绝」决策组：含 ≥2 个按钮，且其中一个是精确 once 允许选项 |
| 21133 | `ndClassifyApprovalCandidate` | fn |  |
| 21144 | `ndSessionIdForNode` | fn |  |
| 21150 | `ndApprovalContext` | fn |  |
| 21186 | `scanNoDisturbApproval` | fn |  |
| 21216 | `toNdAudit` | fn |  |
| 21227 | `isSessionBusy` | fn | 因此这里只保留兼容旧版 DOM 的最后降级分支。 |
| 21259 | `discoverSleepSessionBusy` | fn |  |
| 21290 | `isAnySessionBusy` | fn |  |
| 21304 | `startUntilDoneCheck` | fn |  |
| 21317 | `stopUntilDoneCheck` | fn |  |
| 21325 | `fmtDateTime` | fn | 渲染账号列表 |
| 21332 | `fmtDateTimeSeconds` | fn |  |
| 21339 | `fmtCredits` | fn |  |
| 21346 | `fmtCreditExpiry` | fn |  |
| 21359 | `creditTip` | fn |  |
| 21371 | `creditBarHtml` | fn |  |
| 21388 | `todayUsageHtml` | fn |  |
| 21396 | `accountStatusTagsHtml` | fn |  |
| 21401 | `checkinBadgeHtml` | fn |  |
| 21410 | `healthBadgeHtml` | fn | 而 title 不参与 i18n 文本节点走查，不用为它造一个带占位符的词条。 |
| 21426 | `modelRateLimitTip` | fn |  |
| 21435 | `modelRateLimitBadgeHtml` | fn |  |
| 21447 | `modelRateLimitPopoverHtml` | fn |  |
| 21464 | `modelRateLimitSummaryPopoverHtml` | fn |  |
| 21486 | `accountActivityDetailHtml` | fn |  |
| 21503 | `paintAccountDetailActivity` | fn |  |
| 21508 | `creditDetailHtml` | fn |  |
| 21512 | `creditBlockHtml` | fn |  |
| 21533 | `creditExpiryHint` | fn |  |
| 21546 | `nearestCreditExpiry` | fn |  |
| 21558 | `sortAccountsByCreditExpiry` | fn |  |
| 21578 | `reorderAccountCards` | fn |  |
| 21591 | `mergeAccountSnapshot` | fn |  |
| 21617 | `dailyProgressLabel` | fn |  |
| 21643 | `dailyRingsSvg` | fn |  |
| 21650 | `dailyRingsHtml` | fn |  |
| 21659 | `formatDailyTravelCountdown` | fn |  |
| 21670 | `dailyTravelCountdownText` | fn |  |
| 21676 | `dailyCatDetail` | fn |  |
| 21695 | `formatGrowthTaskDeadline` | fn |  |
| 21703 | `sortGrowthTasks` | fn |  |
| 21721 | `growthTaskActions` | fn |  |
| 21726 | `ensureGrowthTaskActions` | fn | 动作表只取一次（静态、零网络代价；失败时静默降级为「全部走官网」而不是报错打断面板）。 |
| 21738 | `growthAutoOf` | fn |  |
| 21742 | `growthAutoActionFor` | fn |  |
| 21751 | `startGrowthAuto` | fn |  |
| 21779 | `pollGrowthAuto` | fn |  |
| 21819 | `stopGrowthAutoPoll` | fn |  |
| 21827 | `ensureGrowthAutoStatus` | fn | daemon 侧保留作业态，所以问一次就能接上）。 |
| 21841 | `growthTaskRewardHtml` | fn |  |
| 21853 | `dailyProgressPopoverHtml` | fn |  |
| 21997 | `updateDailyProgressCells` | fn |  |
| 22021 | `refreshDailyProgressAccount` | fn |  |
| 22049 | `fetchDailyProgressForAccounts` | fn |  |
| 22076 | `accountCardLayoutKey` | fn |  |
| 22096 | `fmtBytes` | fn |  |
| 22106 | `fmtDuration` | fn |  |
| 22115 | `autoCopyTotalFailed` | fn |  |
| 22126 | `autoCopyConflictCounts` | fn | 是两回事，标题必须分开，否则用户看不出「要不要自己动手」这个关键差别。 |
| 22132 | `autoCopyConflictTitle` | fn |  |
| 22138 | `autoCopyConflictDetail` | fn |  |
| 22148 | `autoCopyMetricText` | fn | 片段各自是独立词条（值带尾随空格），拼进整句时不会被短词条撕成中英混合。 |
| 22170 | `shouldShowAutoCopy` | fn | 30 分钟后回收），面板就应当显示它并提供「继续同步」。 |
| 22176 | `autoCopyProgressEls` | fn |  |
| 22189 | `hideAutoCopyProgress` | fn |  |
| 22196 | `renderAutoCopyProgress` | fn | 保证 15/22 这样的比例在任何时刻含义都一致。 |
| 22301 | `scheduleAutoCopyHide` | fn |  |
| 22314 | `watchAutoCopyProgress` | fn | 观察当前活跃的复制任务。可在任何时刻重复调用（切号、打开面板、注入完成）。 |
| 22381 | `pollAutoCopyJob` | fn |  |
| 22388 | `tokenState` | fn | token 过期状态：< 7 天 / 已过期 -> 红字高亮 |
| 22400 | `cancelAccountAction` | fn |  |
| 22414 | `confirmAccountAction` | fn |  |
| 22425 | `render` | fn |  |
| 22571 | `maskAccountName` | fn |  |
| 22579 | `maskAccountId` | fn |  |
| 22590 | `applyAccountMask` | fn | 眼睛按钮 + 卡片文本联动：恢复上次选择，点击切换脱敏/明文 |
| 22617 | `toggleAccountMask` | fn |  |
| 22626 | `dailyOverview` | fn | 汇总只读已加载的账号状态；缺失/跨日的热力图不能计作已完成或未完成。 |
| 22636 | `paintDailyOverview` | fn |  |
| 22658 | `mountDailyOverview` | fn |  |
| 22671 | `stopIdentityCheck` | fn |  |
| 22680 | `identityView` | fn |  |
| 22705 | `identityMarkup` | fn |  |
| 22712 | `paintAccountIdentity` | fn |  |
| 22730 | `applyIdentity` | fn |  |
| 22759 | `checkIdentity` | fn |  |
| 22783 | `showAccountStatus` | fn |  |
| 22811 | `resumeIdentityCheck` | fn |  |
| 22823 | `refresh` | fn |  |
| 22864 | `updateAccountSummary` | fn |  |
| 22889 | `rotationToday` | fn |  |
| 22894 | `closeRotationNotice` | fn |  |
| 22905 | `showRotationNotice` | fn |  |
| 22931 | `place` | fn |  |
| 22987 | `formatRotationEta` | fn |  |
| 22996 | `formatRotationDuration` | fn |  |
| 23007 | `checkCreditRotationAfterSession` | fn |  |
| 23009 | `run` | fn |  |
| 23031 | `updateCheckinCells` | fn |  |
| 23121 | `fetchActivityForAccounts` | fn |  |
| 23130 | `worker` | fn |  |
| 23183 | `requestCredit` | fn |  |
| 23209 | `updateCreditSummaryFromAccounts` | fn |  |
| 23218 | `refreshCreditForAccount` | fn |  |
| 23250 | `fetchCreditsForAccounts` | fn | 积分查询按 200ms 节奏发起，允许请求重叠，避免前一个账号的慢接口阻塞后续账号。 |
| 23255 | `settleBatch` | fn |  |
| 23265 | `queryAccount` | fn |  |
| 23319 | `updateCreditCell` | fn |  |
| 23365 | `updateDebugPanel` | fn |  |
| 23385 | `onDebugKey` | fn |  |
| 23394 | `markHealthGeneration` | fn |  |
| 23403 | `isHealthStopControl` | fn |  |
| 23408 | `isHealthSendControl` | fn |  |
| 23585 | `mdqvT` | fn | 去重不用数组：直接在 tab 元素上打 __wbsAdoptSkip（随元素移除自动回收） |
| 23587 | `mdqvReadEnabled` | fn |  |
| 23590 | `mdqvWriteEnabled` | fn |  |
| 23593 | `mdqvReadAdopt` | fn |  |
| 23596 | `mdqvWriteAdopt` | fn |  |
| 23601 | `mdqvFindPathByName` | fn | 用产物文件名在页面里反查绝对路径（正文产物卡 / 产物面板条目都带 data-dir）。 |
| 23622 | `mdqvAdoptTick` | fn | 成本：一次 querySelector 实测 0.02 ms 级，600 ms 一次 ⇒ 可忽略。 |
| 23642 | `mdqvAdoptStart` | fn |  |
| 23656 | `mdqvFileUrl` | fn | 不编码会因空格/中文导致 fetch 失败；整体 encodeURI 又会把已有的 % 二次编码。 |
| 23668 | `mdqvNormPath` | fn | 「未编码绝对路径」，否则会拼出 file:///file:///… 或中文二次编码。 |
| 23680 | `mdqvShortPath` | fn | 完整路径仍放在 title 里可悬停查看。 |
| 23691 | `mdqvRootRect` | fn | 面板要贴住的区域：整个应用的可见区（#root），拿不到就退回 window。 |
| 23699 | `mdqvDefaultWidth` | fn | 默认宽度：对齐官方文档视图的观感（约内容区 1/3），并夹到可用范围。 |
| 23707 | `mdqvReadWidth` | fn |  |
| 23714 | `mdqvWriteWidth` | fn |  |
| 23727 | `mdqvPlace` | fn |  |
| 23738 | `mdqvDetachShellGuard` | fn |  |
| 23744 | `mdqvReapply` | fn | 重算并写回让位量。观察者与窗口 resize 都走这里。 |
| 23767 | `mdqvAttachShellGuard` | fn | 1936 ⇄ 2296 之间跳（连带把对话区右边缘推过我的面板左边缘）。两个节点都守。 |
| 23783 | `mdqvApplyShift` | fn | 对话区会滑到面板底下。用父容器当前宽度反推，两种状态都自洽。 |
| 23812 | `mdqvRestoreShift` | fn |  |
| 23844 | `wbsHlClass` | fn |  |
| 23853 | `wbsHighlight` | fn | 高亮入口：返回**已转义**的 HTML 片段。 |
| 23886 | `wbsSafeImg` | fn | 其余属性一律丢弃 —— 防止 md 里塞 onerror 之类的注入面。 |
| 23897 | `mdqvInline` | fn | &amp; 当 URL 二次转义」这类双重转义（URL 进属性位一律走 escAttr）。 |
| 23938 | `mdqvRender` | fn | 分隔线 / 行内语法。**刻意不做**数学与 mermaid —— 遇到就给一行提示，不静默丢内容。 |
| 23942 | `flushPara` | fn |  |
| 23947 | `flushQuote` | fn |  |
| 23952 | `flushList` | fn |  |
| 23957 | `flushAll` | fn |  |
| 23958 | `warn` | fn |  |
| 23959 | `closeFence` | fn |  |
| 23973 | `cellsOf` | fn |  |
| 23979 | `alignsOf` | fn |  |
| 24077 | `mdqvCopyText` | fn | 复制文本（面板内代码块的「复制」用；不依赖 mdqvOpen 内的 flash）。 |
| 24105 | `mdqvBindCodeCopy` | fn | 给代码块顶栏的「复制」按钮接线（面板内走真实监听器；导出的离线页走内联脚本）。 |
| 24120 | `mdqvClose` | fn |  |
| 24135 | `mdqvOpen` | fn |  |
| 24343 | `mdqvStandalone` | fn | 跟随系统深色偏好。样式刻意不复用注入页那份（那份依赖 --wb-* 变量，外部没有）。 |
| 24402 | `mdqvInstall` | fn |  |
| 24437 | `registerBuild` | fn |  |
| 24461 | `wbsTapAdClose` | fn |  |
| 24479 | `startSidebarAdGuard` | fn |  |
| 24489 | `hideHost` | fn |  |
| 24496 | `releaseHost` | fn |  |
| 24504 | `scan` | fn |  |
| 24533 | `onAdGuardVisible` | fn | 窗口重新可见时立刻扫一次：后台被节流期间冒出来的广告不该再等 1.5 秒。 |
| 24546 | `stop` | method |  |
| 24575 | `modelSwitchGuardHost` | fn |  |
| 24580 | `modelSwitchGuardMessage` | fn |  |
| 24592 | `modelSwitchGuardNotify` | fn |  |
| 24607 | `pollModelSwitchGuard` | fn |  |
| 24622 | `startModelSwitchGuard` | fn |  |
| 24634 | `stop` | method |  |
| 24650 | `start` | fn |  |
| 24663 | `destroyWidget` | fn |  |
| 24689 | `readPerfMode` | fn |  |
| 24692 | `applyPerfMode` | fn |  |
| 24717 | `initTitleTips` | fn | 滚动/切页/关面板立即收起。 |
| 24731 | `label` | fn |  |
| 24734 | `skip` | fn |  |
| 24742 | `textOf` | fn |  |
| 24746 | `place` | fn |  |
| 24760 | `show` | fn |  |
| 24779 | `hide` | fn |  |
| 24792 | `target` | fn |  |
| 24798 | `onOver` | fn |  |
| 24805 | `onOut` | fn |  |
| 24812 | `onKey` | fn |  |
| 24813 | `onScroll` | fn |  |
| 27021 | `refresh` | method |  |
| 27023 | `getLanguage` | method |  |
| 27024 | `setLanguage` | method |  |

## scripts/context-audit.js  （404 行 / 15 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 52 | `levelOf` | fn |  |
| 60 | `numberField` | fn |  |
| 68 | `safeStat` | fn |  |
| 77 | `countLines` | fn |  |
| 90 | `readFrontmatter` | fn | 解析 YAML frontmatter 里的 name / description（支持 `>`、`\|` 块标量）。 |
| 119 | `listSkills` | fn | 遍历若干根目录，收集全部 SKILL.md 的体积信息。 |
| 122 | `walk` | const |  |
| 151 | `auditMemory` | fn | 记忆/身份文件体积（这些是**每个会话都常驻**的）。 |
| 184 | `scanSessions` | fn |  |
| 212 | `occurrence` | const |  |
| 241 | `auditContext` | fn |  |
| 295 | `sessionScan` | const |  |
| 305 | `push` | const |  |
| 320 | `severity` | const |  |
| 349 | `severity` | const |  |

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

合计 **2336** 个函数。
