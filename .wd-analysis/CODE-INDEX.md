# 代码索引（自动生成，勿手改）

> 由 `.wd-analysis/gen-code-index.js` 生成 · 2026-12-28 20:40:58
> 用途：定位大文件里的函数，**替代「grep 整个文件」**（索引按需读，不常驻上下文）。
> 查法：`node .wd-analysis/gen-code-index.js --grep <关键词>`

## scripts/daemon.js  （22330 行 / 752 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 67 | `resolveDaemonPrivilege` | fn |  |
| 321 | `readAutomationsTolerant` | fn |  |
| 396 | `dshOpsFindNodeExe` | fn | 探测 WorkBuddy 自带的 node（mcp.json 里 dsh-ops 条目需要绝对路径）。 |
| 409 | `dshOpsInspectDir` | fn | 读某目录下的部署状态（不抛异常）。 |
| 429 | `dshOpsReadMcp` | fn | 读 mcp.json（严格：存在但损坏时抛错，绝不覆盖用户配置）。 |
| 439 | `dshOpsStatus` | fn | 综合状态：安装 / 注册 / 启用。 |
| 468 | `dshOpsHttpGet` | fn | 下载（跟随重定向，120s 超时，200MB 上限）。 |
| 496 | `dshOpsUntar` | fn | 最小 tar 解析（npm tarball 为 ustar；只取普通文件，其余跳过）。 |
| 517 | `dshOpsVerifyIntegrity` | fn | sha512 完整性校验（integrity 形如 sha512-<base64>）。 |
| 525 | `dshOpsRegister` | fn | 把 dir 写成 mcp.json 的 dsh-ops 一条（幂等，保留既有 disabled 状态；顺手清 0.3.0 残留的 fastctx）。 |
| 539 | `dshOpsInstall` | fn | 安装：复用已有部署优先；否则从 npm 下载并校验后落盘。 |
| 596 | `dshOpsToggle` | fn | 启用 / 停用（只改 mcp.json 两条的 disabled）。 |
| 607 | `dshOpsUninstall` | fn | 从 mcp.json 注销；purge=true 时另删 WorkDaddy 自己装的目录（有 manifest 才删）。 |
| 1015 | `persistScheduleLedger` | fn |  |
| 1025 | `noteScheduleSlot` | fn | 槽位命中时登记「这一刻本该发生一次发送」（由 createScheduleTicker 的 onSlot 回调触发） |
| 1045 | `recordScheduleSlotOutcome` | fn | 运行结束后回填结果。只有登记过的槽位才回填（手动/事件/interval 运行不带 slot） |
| 1065 | `scheduleVerifyNotify` | fn |  |
| 1075 | `runScheduleVerify` | fn | 一拍：找出「该发而没发成」的槽位 → 写桌面人话报告 + 弹一次汇总提示 + 标记已上报 |
| 1082 | `nameOf` | const |  |
| 1132 | `waitForManualCdpReady` | fn |  |
| 1142 | `loadApiToken` | fn | 用 wx + 重读避免两个 watchdog 进程启动竞态时各自生成一枚 token。 |
| 1143 | `valid` | const |  |
| 1169 | `diagnosticsEnabled` | fn |  |
| 1177 | `redactDiagnosticText` | fn |  |
| 1190 | `shouldPersistBreadcrumb` | fn |  |
| 1196 | `validCdpPort` | fn |  |
| 1200 | `readCdpPortFile` | fn |  |
| 1210 | `writeCdpPortFile` | fn |  |
| 1225 | `readUiPortFile` | fn |  |
| 1229 | `writeUiPortFile` | fn |  |
| 1244 | `cdpPortCandidates` | fn |  |
| 1246 | `add` | const |  |
| 1254 | `isLocalPortAvailable` | fn |  |
| 1258 | `finish` | const |  |
| 1273 | `findAvailableCdpPort` | fn |  |
| 1280 | `selectCdpPort` | fn |  |
| 1338 | `updateBusy` | fn |  |
| 1342 | `updateSnapshot` | fn |  |
| 1350 | `sameUpdate` | fn |  |
| 1354 | `reportUpdateError` | fn |  |
| 1360 | `recoverUpdateAttempt` | fn |  |
| 1384 | `updateSourceOrder` | fn | 源尝试顺序：粘性源优先，其余按 UPDATE_SOURCES 定义顺序补齐 |
| 1389 | `updateDebug` | fn |  |
| 1390 | `scrub` | const |  |
| 1420 | `writeUpdateAttempt` | fn |  |
| 1431 | `macWorkDaddyAppPath` | fn |  |
| 1454 | `resolveApplyUpdateVbs` | fn |  |
| 1473 | `semverCompare` | fn | 简单 semver 比较：a > b → 1，a < b → -1，相等 → 0（忽略预发布后缀） |
| 1486 | `hardTimeout` | fn | 这里用独立定时器到点强制 destroy + reject，保证「检查更新」不会长时间挂着。返回取消函数。 |
| 1498 | `httpsGet` | fn | 带超时的 HTTPS GET（返回 statusCode + body + headers） |
| 1527 | `githubAuthHeaders` | fn |  |
| 1537 | `latestTagViaHtml` | fn | 这条路径不消耗 GitHub API 配额，是 API 被限流时的兜底检测手段（拿不到资产名与 SHA-256）。 |
| 1561 | `deterministicAssetURL` | fn | 用于 API 被限流、只剩「网页检测」时的下载兜底；URL 可用不代表有 SHA-256。 |
| 1568 | `selectUpdateAsset` | fn |  |
| 1576 | `validUpdateIdentity` | fn |  |
| 1584 | `updateTargetPath` | fn |  |
| 1590 | `shaFromReleasePage` | fn | 网页兜底专用：从 Release 页面正文取当前 profile 安装包的 SHA-256（不消耗 API 配额）。 |
| 1602 | `parseSha256` | fn | 多渠道发布只接受与安装包名称绑定的摘要，展示文案长度不影响校验。 |
| 1612 | `parseSha256Map` | fn | Gitee 镜像没有 asset.digest 字段，多资产发布必须在 notes 里逐文件给哈希。 |
| 1622 | `normalizeAssetSha256` | fn |  |
| 1627 | `expectedUpdateSha256` | fn |  |
| 1632 | `checkUpdate` | fn | 仅检查阶段允许刷新元数据，安装就绪状态只对原目标有效。 |
| 1645 | `checkUpdateOnce` | fn |  |
| 1723 | `applyCache` | const | 二次兜底：读上次成功缓存。只认同一仓库的缓存，避免换源后读到旧数据。 |
| 1790 | `versionCheckPayload` | fn | 「关于」页需要的版本汇总字段 |
| 1813 | `updateDownloadCandidates` | fn |  |
| 1819 | `updateDownloadChannel` | fn |  |
| 1831 | `invalidUpdateResponse` | fn |  |
| 1837 | `probeUpdateRoute` | fn | 每条线路共用一个截止时间，重定向不会延长测速。 |
| 1841 | `cancel` | const |  |
| 1854 | `visit` | fn |  |
| 1888 | `rankUpdateRoutes` | fn |  |
| 1909 | `preferFasterRoute` | fn |  |
| 1915 | `downloadUpdate` | fn |  |
| 1932 | `streamUpdateAsset` | fn | 单通道流式下载：跟随 302 但不覆写 updateState.dmgUrl（否则失败后无法回退其它候选） |
| 1938 | `fail` | const |  |
| 1949 | `armStall` | const |  |
| 2009 | `downloadUpdateInternal` | fn |  |
| 2065 | `tryCandidate` | const |  |
| 2136 | `sha256File` | fn | 计算文件 SHA-256 |
| 2140 | `inspectPackagedApp` | fn |  |
| 2157 | `packagedAppVersionError` | fn |  |
| 2171 | `validateUpdateArtifact` | fn | 和旧版残留文件都可能留下普通文件。hdiutil imageinfo 是 macOS UDIF 的确定性预检。 |
| 2223 | `apiHostForAccount` | fn |  |
| 2239 | `normTs` | fn | 时间戳归一化：秒/毫秒/字符串 → 毫秒；无效返回 null |
| 2247 | `httpJson` | fn | 带超时的 JSON 请求（返回解析后的 JSON；解析失败回退 {code,message}） |
| 2287 | `buildSeamlessAuthFile` | fn | （{account, auth, accounts, allAccounts}，与 lib.js switchTo 写回的格式一致） |
| 2354 | `scheduleOAuthStateCleanup` | fn |  |
| 2360 | `saveSeamlessAccount` | fn | 把无感登录采集到的账号写入 accounts/<uid>.info 备份（不触碰当前登录文件） |
| 2381 | `oauthPollOnce` | fn | 轮询一次授权结果：未完成返回 {done:false}；完成则入库并返回账号信息 |
| 2410 | `accData` | const |  |
| 2422 | `extractAppFromDmg` | fn | 从 dmg 中解出 WorkDaddy.app 到 UPDATE_DIR（挂载→拷贝→卸载），返回 app 目录 |
| 2471 | `applyUpdate` | fn | 由 Inno Setup 确认 WorkBuddy 已退出、替换文件并启动新版。 |
| 2482 | `applyUpdateOnce` | fn |  |
| 2508 | `markAttemptFailure` | const |  |
| 2517 | `markSpawnFailure` | const |  |
| 2631 | `rotateLogsIfNeeded` | fn | logWriteCount 声明在文件前部（模块初始化阶段也要能写日志，见那里的注释） |
| 2646 | `log` | fn |  |
| 2657 | `isLockPermissionError` | fn |  |
| 2661 | `reportDaemonLockFallback` | fn |  |
| 2671 | `isCurrentWindowsDaemonProcess` | fn |  |
| 2706 | `acquireDaemonLock` | fn | Windows 数据目录锁不可写时，使用同一台机器用户临时目录中的哈希锁继续保证单实例。 |
| 2763 | `releaseDaemonLock` | fn |  |
| 2782 | `selectWorkBuddyAuthMode` | fn |  |
| 2800 | `alignOfficialAuthStore` | fn |  |
| 2836 | `scheduleBackup` | fn |  |
| 2869 | `authWatchDirs` | fn | 兜底：登录文件本身变化（每次打开/刷新 WorkBuddy 都会重写该文件）。 |
| 2871 | `add` | const |  |
| 2881 | `handleAuthFsEvent` | fn |  |
| 2905 | `refreshOfficialAuthWatch` | fn |  |
| 2967 | `settlePendingReloadInjection` | fn |  |
| 2979 | `armPendingReloadInjection` | fn |  |
| 3001 | `runPendingReloadInjection` | fn |  |
| 3028 | `findCdpEndpoint` | fn |  |
| 3037 | `ports` | const | 不会退化成「只看标题」的猜测，也就不会误连兄弟端。 |
| 3072 | `targetsBelongToProfile` | fn |  |
| 3092 | `isWorkBuddyCdpTarget` | fn |  |
| 3098 | `getPageTarget` | fn |  |
| 3104 | `cleanupForeignInjectedTargets` | fn |  |
| 3112 | `cleanupForeignInjectedTarget` | fn |  |
| 3121 | `finish` | const |  |
| 3166 | `cdpFocusDiagnostics` | fn |  |
| 3180 | `cdpMouseClick` | fn |  |
| 3204 | `cdpSend` | fn |  |
| 3218 | `settle` | const |  |
| 3245 | `cdpActivatePage` | fn | 激活页面（强制 lifecycle active + 置前），供 cdpSend 自动恢复与 devtools-proxy 保活复用 |
| 3246 | `raw` | const |  |
| 3258 | `connectCdp` | fn |  |
| 3346 | `waitForPageReadyThenDispatch` | fn |  |
| 3348 | `retry` | const |  |
| 3361 | `dispatchAutomationEvent` | fn |  |
| 3397 | `onCdpEvent` | fn |  |
| 3405 | `url` | const |  |
| 3495 | `resetClientDebugState` | fn |  |
| 3505 | `updateClientDebugState` | fn | clientRunning: true=进程在跑 / false=没跑 / null=未知（探测失败时不计数，避免误报） |
| 3530 | `readRecentSessionModelId` | fn | 从当前会话最新 jsonl 尾部读最后一次成功调用的模型 id（用于消息流限流兜底，绝不编造 unknown-model）。 |
| 3569 | `readLimitMessage` | fn |  |
| 3574 | `recordModelRateLimitFromMessage` | fn |  |
| 3576 | `hits` | const |  |
| 3610 | `safeClientRunning` | fn |  |
| 3639 | `lightClientRunning` | fn | 本函数只回答「在不在跑」。 |
| 3683 | `clientRunningRefreshDelay` | fn | 不提供 process，顶层读取会直接抛 ReferenceError。 |
| 3691 | `refreshClientRunning` | fn |  |
| 3713 | `startClientRunningMonitor` | fn | --probe-client-running 也会加载本文件，提前刷新会递归拉起探测子进程。 |
| 3724 | `clientRecoveryBlocked` | fn |  |
| 3732 | `quitForClientRecovery` | fn | 只用于 macOS 状态页恢复。取消退出、超时、进程状态未知均停止，不进入强杀路径。 |
| 3739 | `clientStandby` | fn |  |
| 3743 | `cdpLoop` | fn |  |
| 3797 | `ideSend` | fn |  |
| 3816 | `ideInjectPage` | fn |  |
| 3863 | `ideConnectPage` | fn |  |
| 3921 | `ideSyncScan` | fn |  |
| 3954 | `reloadIdeWorkbenchWindows` | fn | 会触发 clearHistoryIndexCache。reload 后 loadEventFired 处理器会自动补注入。 |
| 3973 | `plannedRelaunchDevMode` | fn | 计算「即将以调试端口拉起」的客户端登录模式：5.14.1+ 版本化主程序必为 dev（true），其余为 false/null。 |
| 3987 | `restartWorkBuddyForAccountSwitch` | fn |  |
| 4061 | `reloadWorkBuddyPage` | fn |  |
| 4063 | `withTimeout` | const |  |
| 4105 | `autoFocusSessionByTitle` | fn | 并自动展开折叠的分组；最长约 26s，找不到则静默放弃。 |
| 4228 | `queryWindowsWorkBuddyProcesses` | fn |  |
| 4242 | `resolveWorkBuddyBinary` | fn |  |
| 4245 | `tryFile` | const |  |
| 4257 | `psCmd` | const |  |
| 4286 | `addCandidate` | const |  |
| 4293 | `psQuote` | const |  |
| 4371 | `runCommand` | fn |  |
| 4378 | `finish` | const |  |
| 4402 | `restoreWorkBuddyWindow` | fn | Windows 的 WorkBuddy 可能记住“最小化到托盘”状态；重启后显式恢复主窗口，避免只看到托盘图标。 |
| 4457 | `restoreWorkBuddyWindowWhenReady` | fn |  |
| 4466 | `verifiedWindowsWorkBuddyProcesses` | fn |  |
| 4482 | `revalidateWindowsWorkBuddyProcess` | fn |  |
| 4499 | `linuxWorkBuddyPids` | fn |  |
| 4523 | `workBuddyRunning` | fn |  |
| 4540 | `waitForWorkBuddyExit` | fn |  |
| 4555 | `waitForWorkBuddyExitTolerant` | fn |  |
| 4568 | `gracefulWindowCandidates` | fn | 只排除由原生参数明确标识的无窗口辅助进程；识别不出主进程时维持原流程。 |
| 4580 | `quitWorkBuddy` | fn |  |
| 4626 | `detail` | const |  |
| 4658 | `findWorkDaddyApp` | fn | 探测 WorkDaddy.app 位置（macOS 专用：退出登录后打开它，由其 launcher 以 CDP 模式重启 WorkBuddy 并注入组件） |
| 4684 | `resolveLauncherHome` | fn |  |
| 4694 | `resolveLinuxLaunchTarget` | fn |  |
| 4709 | `relaunchWorkBuddy` | fn | 重新启动 WorkBuddy：macOS 优先走 WorkDaddy.app launcher；Windows 直接带 CDP 参数重启 exe |
| 4787 | `clickByText` | fn |  |
| 4833 | `findByText` | fn |  |
| 4862 | `CLAIM_TEXTS` | const | ================= 自动领取积分（轮询点击"立即领取"） ================= |
| 4868 | `claimDebugFile` | fn | 临时调试日志：把领取查找过程写到 /tmp，方便排查"明明有按钮却识别不到" |
| 4871 | `claimLog` | fn |  |
| 4879 | `sleep` | fn |  |
| 4884 | `waitPageLoaded` | fn | 等待页面加载完成（reload 后调用），超时返回 false |
| 4931 | `automationStateFile` | const |  |
| 4932 | `readAutomationState` | fn |  |
| 4935 | `writeAutomationState` | fn |  |
| 4941 | `automationAccountStatus` | fn |  |
| 4975 | `automationDeepLocatorExpression` | fn |  |
| 4990 | `first` | fn |  |
| 4995 | `choose` | fn |  |
| 4996 | `firstByAttribute` | fn |  |
| 5006 | `automationDomAction` | fn |  |
| 5007 | `assertActive` | const |  |
| 5020 | `read` | const |  |
| 5076 | `automationHttpRequest` | fn |  |
| 5099 | `automationPublicRun` | fn |  |
| 5107 | `automationPanelSetInputActive` | fn | 运行结束若运行前面板本是展开的，再走「点机器人按钮」同一条 setOpen(true) 恢复。全程可逆。 |
| 5122 | `automationPanelSetOpen` | fn |  |
| 5130 | `automationPanelIsOpen` | fn | 读当前面板是否展开（.wbs-panel 是否带 .show，且视觉可见） |
| 5139 | `automationClearStaleHideTag` | fn | daemon 重启/运行中断可能残留，页面会一直面板不可见）。无 tag 时是 no-op，不影响面板开合状态。 |
| 5152 | `automationMarkerProbeExpression` | fn | 返回值 { lastText, lastDone, rowCount } |
| 5167 | `automationNotifyToast` | fn |  |
| 5197 | `forceReleaseAccountSwitchGate` | fn | 强制释放陈旧闸门；返回是否真的释放了。 |
| 5205 | `clearStaleAccountSwitchGate` | fn | 占用超硬上限即视为上一轮异常退出（只在新调用者进来时惰性判定，不起定时器）。 |
| 5220 | `isAutoCopyJobSettled` | fn | 本地作业模型：status ∈ queued\|running\|done\|partial\|conflict\|error\|paused，没有完成 Promise。 |
| 5221 | `assertAutoCopySucceeded` | fn |  |
| 5227 | `recordAccountSyncResult` | fn |  |
| 5239 | `switchGateLog` | fn |  |
| 5246 | `assertAccountSwitchIdle` | fn |  |
| 5274 | `automationSwitchProgress` | fn |  |
| 5282 | `waitAutomationSyncBounded` | fn | 等入向同步「落定且成功」。被停止时立刻抛出（让上层走收尾），超时抛错而不是无限等。 |
| 5299 | `drainAutoCopyJobBounded` | fn | 停止后仍要等正在写盘的作业落定再释放账号锁 —— 提前释放会让「还原账号」与文件提交撞车。 |
| 5305 | `acquireAutomationAccountSwitch` | fn | 抢账号锁：忙碌时**有界等待**（上游是无限轮询），超时抛错。 |
| 5353 | `limitFailoverManualPublic` | fn |  |
| 5372 | `readLimitFailoverState` | fn |  |
| 5381 | `writeLimitFailoverState` | fn |  |
| 5392 | `limitFailoverAccounts` | fn | 全量账号（保证顺序）+ 已缓存的积分段（若该账号被查过积分）。 |
| 5406 | `orderCheckinAccounts` | fn | 未知到期时间排最后；到期时间相同保持原顺序（稳定排序，同上游 accountCreditCache.order 语义）。 |
| 5422 | `runCdpExpression` | fn |  |
| 5434 | `readLimitBanner` | fn |  |
| 5449 | `readStructuredError` | fn |  |
| 5453 | `readLiveModel` | fn |  |
| 5457 | `setLiveModel` | fn |  |
| 5461 | `readLastUserTaskText` | fn |  |
| 5469 | `readFailoverSnapshot` | fn |  |
| 5485 | `pickWorkbuddyDaemonClient` | fn |  |
| 5487 | `walk` | fn |  |
| 5524 | `cloudAgentCallExpression` | fn | 拼一次「渲染层调用 daemonClient[method](params)」的自包含表达式。 |
| 5539 | `cloudAgentCall` | fn | 调一次云侧能力，永不外抛 —— 失败以 `{ok:false,error}` 返回，便于上层分类。 |
| 5556 | `edgeSyncMappingDbPath` | fn |  |
| 5571 | `getEdgeSyncDb` | fn |  |
| 5584 | `readEdgeSyncRows` | fn |  |
| 5597 | `listLocalSessionIds` | fn | 本地仍存在的会话 id 集合（跨全部账号）——只有「本地已没了」的才算残留。 |
| 5623 | `probeCloudConversations` | fn |  |
| 5650 | `collectCloudGhosts` | fn |  |
| 5688 | `purgeCloudConversations` | fn |  |
| 5722 | `purgeCloudCopiesAfterLocalDelete` | fn |  |
| 5739 | `waitCloudClientReady` | fn | 切号会让页面整页 reload，React 树随之重建 —— 等 daemon 客户端重新挂上再动手。 |
| 5757 | `purgeCloudGhostsSwitching` | fn |  |
| 5766 | `switchBack` | const |  |
| 5807 | `limitReplyStartedExpression` | fn | 续跑是否已经"跑起来"：消息流里出现流式请求，或最后一条是 assistant。 |
| 5817 | `limitReplyStarted` | fn |  |
| 5822 | `taskHasFailoverStep` | fn | 找出启用中、且带 account.failoverContinue 步骤的任务（不写死 id，用户改名换 id 也能用）。 |
| 5829 | `findLimitFailoverTask` | fn |  |
| 5833 | `runningLimitFailoverRun` | fn |  |
| 5837 | `waitLimitVerdict` | fn |  |
| 5862 | `runLimitFailoverCore` | fn |  |
| 5893 | `hits` | const |  |
| 6182 | `buildLimitFailoverPorts` | fn |  |
| 6267 | `limitFailoverDesktopLogDir` | fn |  |
| 6276 | `writeAccountSwitchDesktopLog` | fn | 写桌面日志。**任何情况下都不抛**：日志写不出来不能影响切号本身。 |
| 6290 | `limitFailoverNotify` | fn |  |
| 6298 | `readLimitReplyIdle` | fn |  |
| 6302 | `limitFailoverAccountByUid` | fn |  |
| 6308 | `limitFailoverPrimaryUid` | fn |  |
| 6316 | `limitFailoverBlockedUntil` | fn | 两处一旦口径分叉，「选备选账号」与「等主账号窗口」就会各按各的时间走。 |
| 6322 | `limitFailoverLiveRole` | fn | 当前账号相对这次切号计划的状态：target(还在续跑账号) / primary(已经回到主账号) / other / unknown |
| 6331 | `cancelLimitFailoverSwitchBack` | fn |  |
| 6344 | `limitFailoverPlanCancelled` | fn |  |
| 6348 | `finishLimitFailoverSwitchBack` | fn |  |
| 6371 | `waitLimitFailoverChunks` | fn | 分片等待：期间随时可被「新一轮切号 / 手动切号 / 取消」打断 |
| 6386 | `runLimitFailoverSwitchBack` | fn |  |
| 6387 | `isCancelled` | const |  |
| 6388 | `elapsedMs` | const |  |
| 6389 | `stopIfUnsafe` | const |  |
| 6509 | `scheduleLimitFailoverSwitchBack` | fn |  |
| 6544 | `handleLimitFailoverOutcome` | fn | 注意 skip 不算「触发」，不写日志也不排切回。 |
| 6606 | `idleSwitchbackBusy` | fn | 此刻是否「不该抢账号」：任何任务在跑、切号在飞、切回计划待执行都算 |
| 6616 | `readSessionActivity` | fn |  |
| 6621 | `idleSwitchbackPublicState` | fn |  |
| 6654 | `runIdleSwitchBack` | fn | 真正执行一次「闲置切回」。切之前把所有前置条件再确认一遍（等待期间世界可能已经变了）。 |
| 6732 | `idleSwitchbackTick` | fn |  |
| 6791 | `startIdleSwitchbackTicker` | fn |  |
| 6803 | `automationSwitchAccount` | fn |  |
| 6862 | `readAutomationTurnState` | fn | ⚠️ hydration 不算「在飞」：历史还在加载时切号是安全的（v1.3.16 的教训）。 |
| 6869 | `waitForAutomationReplySettle` | fn | 等「当前会话没有在生成的回合」，最长 maxMs。ok:false 表示等满预算仍在生成。 |
| 6887 | `automationSwitchAccountWithSync` | fn | 行为与改动前完全一致 —— 闸门只加在「切完号要跑 steps」这一条路径上。 |
| 6900 | `runSwitch` | const | 会把其它运行的 DOM/发送步骤一起堵死（withInput 是模块级共享闸门）。 |
| 6923 | `automationRestoreAccountDeferring` | fn | 而硬切会掐死在跑的定时任务；代价不对等。 |
| 6935 | `automationAccountSwitchGuarded` | fn |  |
| 6957 | `automationNotificationNamespace` | fn |  |
| 6963 | `startAutomationRun` | fn |  |
| 6979 | `isCancelled` | const |  |
| 6982 | `appendRunLog` | const |  |
| 6997 | `panelPrepare` | const |  |
| 7009 | `withInput` | const |  |
| 7026 | `unconfirmedSendError` | const | ⚠️ 语义对齐 daemon.js 里那条既有政策：Do not retry an unconfirmed send. |
| 7036 | `readSession` | const | 必须保持原语义，否则会波及后面的「发送是否被受理」判定）。 |
| 7044 | `sessionAction` | const |  |
| 7052 | `openedUid` | const |  |
| 7083 | `accountUid` | const |  |
| 7179 | `completionReport` | const |  |
| 7206 | `publicAccounts` | const |  |
| 7207 | `publicCurrent` | const |  |
| 7210 | `sessionActionWithReceipt` | const | 定时任务核验台账把它当成 success 的凭据存起来（不改任何发送行为，只是旁路记录）。 |
| 7285 | `resumeAutomationAfterNavigation` | fn |  |
| 7296 | `todayStr` | fn |  |
| 7298 | `z` | const |  |
| 7302 | `loadCheckinCache` | fn |  |
| 7309 | `saveCheckinCache` | fn |  |
| 7334 | `accountBackupSignature` | fn | 备份文件的「指纹」（mtime+size）：文件换了，落盘的那份刷新时间就不再可信。 |
| 7343 | `loadTokenRefreshState` | fn |  |
| 7354 | `saveTokenRefreshState` | fn |  |
| 7368 | `persistedTokenRefreshState` | fn | 只有「备份文件未变」时，落盘的那份刷新时间才可信（否则宁可当没刷过）。 |
| 7374 | `rememberTokenRefreshSuccess` | fn |  |
| 7391 | `listAccountsWithRuntimeTokenCache` | fn |  |
| 7418 | `persistRefreshedAccount` | fn |  |
| 7440 | `refreshAccountBackupToken` | fn | 账号备份刷新：同 uid 复用在途任务，读 → 刷 → 按原信封加密写回。 |
| 7451 | `refreshAccountBackupTokenExecute` | fn |  |
| 7522 | `refreshAllAccountTokensOnPanelOpen` | fn |  |
| 7524 | `task` | const |  |
| 7530 | `worker` | const |  |
| 7563 | `isDefiniteAuthRefreshError` | fn | 刷新失败是否属于「服务端明确拒绝凭据」；网络/本地异常仅告警，不阻断切号。 |
| 7574 | `precheckTargetCredentialsBeforeSwitch` | fn |  |
| 7600 | `prepareLiveAuthBeforeSwitch` | fn | 切号前等在途刷新落盘，把当前实时登录态对齐备份，并预检目标账号凭据。 |
| 7619 | `dailyCheckin` | fn |  |
| 7668 | `claimDailyForUid` | fn |  |
| 7677 | `performAccountCheckin` | fn |  |
| 7725 | `injectWidget` | fn | 通过 CDP 把右下角组件注入到 WorkBuddy 渲染进程（幂等，可反复调用） |
| 7791 | `desc` | const |  |
| 7840 | `buildInjectScript` | fn |  |
| 7882 | `html` | fn |  |
| 7884 | `set` | method |  |
| 7887 | `set` | method |  |
| 7890 | `value` | method |  |
| 7941 | `waitForCdpReady` | fn | c. 都不成才把原始错误交出去，由 launcher 按自己的节奏继续重试。 |
| 7954 | `ideChannelMounted` | fn |  |
| 7961 | `injectWidgetManual` | fn |  |
| 7983 | `readCdpTargets` | fn |  |
| 7994 | `readLogTail` | fn |  |
| 8005 | `collectDiagnostics` | fn |  |
| 8030 | `writeDiagnosticsSnapshot` | fn |  |
| 8074 | `codeBuddyProfileOwnerIds` | fn | 认不出来的 owner 保留（可能是删掉的账号或旧安装留下的），宁可多算也不静默丢。 |
| 8084 | `codeBuddyForeignOwnerIds` | fn |  |
| 8095 | `assertCodeBuddySessionsIdle` | fn | 渲染层问不到。运行中的会话被改归属会丢正文，所以写入前必须先问一次。 |
| 8098 | `sessions` | const |  |
| 8104 | `sqliteRun` | fn |  |
| 8107 | `sqliteQuery` | fn |  |
| 8122 | `officialSlotOf` | fn | 本地时区槽位 `YYYY-MM-DDTHH:MM`（与 scheduled-send 的 localSlot 同格式）。 |
| 8123 | `pad` | const |  |
| 8140 | `readOfficialAutomations` | fn |  |
| 8151 | `items` | const |  |
| 8185 | `findOfficialSlotConflicts` | fn |  |
| 8214 | `sessionPayloadExists` | fn | 会话载荷确实存在，并逐级拒绝符号链接/普通文件后再创建缺失目录。 |
| 8233 | `createDirectoryNoFollow` | fn |  |
| 8256 | `repairMissingSessionWorkspaces` | fn |  |
| 8330 | `sessionRangeMs` | fn |  |
| 8347 | `copySessionFiles` | fn | workspace/sessions/<id>/ 产物目录留到第二阶段单独复制，避免单条会话堵死整条串行队列。 |
| 8351 | `copyOne` | const |  |
| 8377 | `onlyCopyable` | const | 要拦的只有 socket / FIFO / 字符设备 / 块设备这类**根本无法复制**的特殊文件。 |
| 8485 | `sessionBodyMtime` | fn |  |
| 8502 | `sessionContentMtime` | fn |  |
| 8506 | `visit` | const |  |
| 8540 | `directoryStats` | fn |  |
| 8569 | `measurePathBytes` | fn | 单条路径的体积：文件取 stat.size，目录递归求和。与 directoryStats 同口径（跳过符号链接）。 |
| 8580 | `sessionBucketPaths` | fn | 会话的全部本地路径，供体积统计与产物复制复用。 |
| 8606 | `sessionContentSize` | fn | 会话总体积 + 其中「产物目录」（workspace/sessions/<id>/）的体积。 |
| 8621 | `formatByteSize` | fn | 人类可读体积，用于日志与进度提示。 |
| 8632 | `autoCopySessionLabel` | fn | 会话展示名，用于进度条上「正在处理哪个会话」。 |
| 8652 | `sortAutoCopyPlanBySize` | fn |  |
| 8671 | `readCopyManifestCache` | fn |  |
| 8682 | `invalidateCopyManifestCache` | fn | 让缓存失效（写完清单后必须调，否则下一次排序还会拿到旧解析结果）。 |
| 8691 | `deriveCopyManifestFromCache` | fn |  |
| 8718 | `workspaceLinkMode` | fn | 读取 meta.autoCopy.workspaceLinkMode（'link' \| 'copy'），缺省为 link。 |
| 8729 | `detectWorkspaceLinkSupport` | fn | 一次性探测：当前卷是否支持硬链接。失败则本进程内永久回落复制。 |
| 8751 | `emptyWorkspaceCounters` | fn |  |
| 8759 | `transferWorkspaceTree` | fn |  |
| 8767 | `copyFileAt` | const |  |
| 8860 | `copySessionWorkspacePayload` | fn |  |
| 8882 | `outcome` | const |  |
| 8894 | `yieldAutoCopyToRenderer` | fn | reliable source of truth; choose the freshest on-disk snapshot first. |
| 8915 | `syncAutoCopyLineage` | fn | 不变量 I-1：全表 status='archived' 的行只允许属于主账号。 |
| 9049 | `changedSinceBaseline` | const | 若还让它拦在前面 return，内容判据永远走不到 —— 两条判据同时存在只会互相打架。 |
| 9073 | `forcedSource` | const | content 模式那两道闸门用的是另一个独立布尔 forcePinnedSource（见上）。 |
| 9085 | `trackPayload` | const |  |
| 9143 | `sleepMs` | const |  |
| 9254 | `autoCopyConflictSnapshot` | fn | 硬合会产出重复/错序的 tool_call 配对 —— 宁可让用户选一份，也不自动产出坏会话。 |
| 9300 | `listAutoCopyConflicts` | fn |  |
| 9313 | `dismissAutoCopyConflict` | fn | 只推进标尺、不碰会话内容 —— 这是「默认安全」的那一半：解掉自锁，数据一个字节都不动。 |
| 9327 | `preferAutoCopyConflict` | fn | 「以某个账号为准覆盖其余」——会丢数据，只在用户显式选择时调用。 |
| 9353 | `deleteSessionsCore` | fn | 删主账号的会话 → 向下级联，其他账号的同源副本一起删；删非主账号 → 只删本账号那一份。 |
| 9453 | `readNativeDeleteSweep` | fn |  |
| 9460 | `saveNativeDeleteSweep` | fn |  |
| 9473 | `pendingNativeDeletes` | fn | 水位线之后的待处理软删（只读，供进度展示与 sweep 使用） |
| 9480 | `sweepNativeSessionDeletes` | fn |  |
| 9552 | `readArchiveIsolation` | fn |  |
| 9559 | `saveArchiveIsolation` | fn |  |
| 9573 | `archiveIsolationEnabled` | fn |  |
| 9578 | `collectArchivedCopyState` | fn | 只读：全表 archived 活行 + 血缘登记索引（判定「这份副本在主账号那边还在不在」用） |
| 9594 | `members` | const |  |
| 9662 | `listArchivedCrossAccountCopies` | fn | 只读报告：主账号该留的 / 其他账号该清的 / 归类不明只上报的 |
| 9711 | `purgeLocalSessionCopyCore` | fn |  |
| 9743 | `purgeArchivedCrossAccountCopies` | fn |  |
| 9794 | `sweepArchivedCopies` | fn | 常驻拍子：只在「当前登录账号 ≠ 主账号」时删该账号名下的归档行（判定链见段首注释） |
| 9871 | `summarizeSessionImportErrors` | fn |  |
| 9881 | `archiveRelativePath` | fn |  |
| 9885 | `collectSessionArchiveFiles` | fn |  |
| 9888 | `collect` | const |  |
| 9928 | `ensureArchiveParentNoFollow` | fn |  |
| 9947 | `restoreSessionArchiveFiles` | fn |  |
| 9970 | `restoreStagedSessionArchiveFiles` | fn | from a JSON API payload or an unverified archive entry. |
| 10001 | `getSessionSyncCache` | fn |  |
| 10024 | `scheduleSessionSyncCacheSave` | fn | timer.unref() —— 缓存是尽力而为的，绝不允许它拖住 daemon 退出。 |
| 10040 | `isTaskSessionRecord` | fn |  |
| 10045 | `sqlPlaceholders` | fn |  |
| 10049 | `insertCopiedSession` | fn |  |
| 10079 | `createForkSession` | fn |  |
| 10119 | `prepareSessionExport` | fn |  |
| 10136 | `exportSessions` | fn |  |
| 10150 | `validImportedSessionUid` | fn |  |
| 10156 | `importSessions` | fn |  |
| 10160 | `importSessionArchives` | fn |  |
| 10208 | `adoptExistingCopyTarget` | fn |  |
| 10252 | `copySessionRecord` | fn |  |
| 10269 | `perform` | const |  |
| 10280 | `finishAutoDirty` | const |  |
| 10284 | `retain` | const |  |
| 10423 | `getSessionDirtyIndex` | fn |  |
| 10431 | `scheduleSessionDirtySave` | fn |  |
| 10448 | `markSessionDirty` | fn | 记一条脏标记；**只有真变化才置脏**（同一时刻的重复通知不写盘）。 |
| 10461 | `markSessionDirtyBaseline` | fn | renderer 建立基线（`body.ready`）。未建基线的账号一律 fail-open = 全当脏。 |
| 10466 | `clearSessionDirty` | fn | 清一条脏标记；`expectedAt` 不匹配就不清（**并发到来的新事件不许被旧的在飞清理抹掉**）。 |
| 10475 | `autoCopyDirtyFastpathEnabled` | fn | 批次 3 的开关：**默认关**（文件缺失 / 内容不是 {enabled:true} 都算关）。每次规划读一次。 |
| 10491 | `isAutoCopyRowCleanByDirty` | fn |  |
| 10496 | `lineageId` | const |  |
| 10505 | `buildAutoCopyPlan` | fn |  |
| 10588 | `isAutoCopyPausedError` | fn |  |
| 10595 | `beginRendererReloadPriority` | fn |  |
| 10610 | `hasPendingAutoCopyTo` | fn |  |
| 10619 | `pruneAutoCopyJobs` | fn |  |
| 10629 | `runAutoCopyQueue` | fn |  |
| 10662 | `autoCopyAfterAccountSwitch` | fn | 三个调用点统一走这里，别再各写一份（写散了必然漏）。 |
| 10729 | `enterSwitchFlowRunner` | fn | 进入一个切号流程；返回**幂等**的退出函数（重复调用不会把计数减成负）。 |
| 10758 | `setSwitchFlowPhase` | fn |  |
| 10764 | `terminal` | const |  |
| 10799 | `readSwitchFlowState` | fn | 读状态（惰性过期：终态留 TTL 供渲染层读到，过期即清）。 |
| 10811 | `requestSwitchFlowCancel` | fn | 「关闭弹窗」：置取消位 + 立刻请求中止复制（worker 在下个检查点收尾，不是硬停）。 |
| 10869 | `waitPreSyncSettled` | fn |  |
| 10923 | `preSyncBeforeSwitch` | fn |  |
| 10999 | `sids` | const |  |
| 11041 | `resolveSyncNowSources` | fn |  |
| 11042 | `all` | const |  |
| 11078 | `limitFailoverSyncWaitMs` | fn |  |
| 11113 | `openConversationById` | fn |  |
| 11137 | `fastExpr` | const |  |
| 11222 | `sidebarProbe` | const |  |
| 11392 | `prepareFailoverContinuation` | fn |  |
| 11398 | `degrade` | const |  |
| 11500 | `startAutoCopyJob` | fn |  |
| 11573 | `run` | const |  |
| 11581 | `finishPaused` | const | 任务（复制本身幂等：已完成的行按 mapping 判 skipped），重跑等于只搬剩下的。 |
| 11865 | `activeAutoCopyJob` | fn |  |
| 11878 | `publicAutoCopyJob` | fn |  |
| 11963 | `publicSpaceScanJob` | fn |  |
| 11987 | `buildSpaceScanResolvers` | fn |  |
| 12033 | `readSpaceScanCache` | fn | 读缓存：面板打开时先用旧结果秒出，再决定要不要重扫。 |
| 12045 | `startSpaceScanJob` | fn |  |
| 12135 | `isValidSessionId` | fn |  |
| 12144 | `matchedSessionIds` | fn |  |
| 12149 | `resolveManagedSessionTarget` | fn |  |
| 12162 | `isManagedDirectoryNoFollow` | fn |  |
| 12186 | `removeSessionAppCache` | fn | app/sessions.json 是共享窗口缓存，只移除所选会话的条目，不删除整个文件或 app 目录。 |
| 12220 | `deleteSessionFiles` | fn | tasks/<id>/、file-history/<id>/、artifact-index/<id>.json（全部按会话 id 精确删除，不可恢复） |
| 12226 | `delOne` | const |  |
| 12270 | `json` | fn |  |
| 12301 | `isAllowedApiOrigin` | fn |  |
| 12321 | `hasApiToken` | fn |  |
| 12328 | `isApiRequestAuthorized` | fn |  |
| 12337 | `isAllowedDevtoolsOrigin` | fn |  |
| 12377 | `readBody` | fn |  |
| 12382 | `ignoreLateError` | const |  |
| 12383 | `cleanup` | const |  |
| 12393 | `finish` | const |  |
| 12399 | `fail` | fn |  |
| 12405 | `onData` | fn |  |
| 12418 | `onEnd` | fn |  |
| 12429 | `onError` | fn |  |
| 12432 | `onIncomplete` | fn |  |
| 12464 | `workbuddySettingsPath` | fn |  |
| 12468 | `readWorkbuddySettings` | fn |  |
| 12476 | `writeWorkbuddySettings` | fn |  |
| 12482 | `buildAskRuleBlock` | fn |  |
| 12487 | `stripAskRule` | fn | 从 customPrompt 中移除 wbs 规则段（保留用户其它内容） |
| 12497 | `getAskModeState` | fn |  |
| 12499 | `customPrompt` | const |  |
| 12512 | `setAskMode` | fn |  |
| 12527 | `refreshAskModeIfEnabled` | fn | 启动时调用：如已启用决策弹窗，把旧的 ASK_MODE_RULE 替换为最新版本（用 ASK_MODE_TAG_START/END 精确识别） |
| 12569 | `buildZhReasoningBlock` | fn |  |
| 12574 | `stripZhReasoning` | fn | 从 customPrompt 中移除中文思考段（保留用户其它内容与决策弹窗段） |
| 12584 | `getZhReasoningState` | fn |  |
| 12586 | `customPrompt` | const |  |
| 12602 | `setZhReasoning` | fn |  |
| 12622 | `refreshZhReasoningIfEnabled` | fn | 启动时调用：如已启用中文思考，把旧的规则段替换为最新版本（用标记精确识别） |
| 12647 | `readNoDisturbState` | fn |  |
| 12650 | `state` | const |  |
| 12672 | `readNoDisturbApplied` | fn |  |
| 12676 | `hasAll` | const |  |
| 12691 | `removeListItems` | fn |  |
| 12697 | `ensureSandboxObj` | fn |  |
| 12706 | `applyNoDisturbSwitch` | fn |  |
| 12710 | `recordAndMerge` | const | 关闭：仅回滚「本次新增」，绝不删除用户原有项。 |
| 12716 | `rollback` | const |  |
| 12764 | `setNoDisturbSwitch` | fn | 读-改-写（整文件原子替换），并维护 wbs.noDisturb.state |
| 12779 | `noDisturbAudit` | fn |  |
| 12814 | `acAppConfigPath` | fn |  |
| 12817 | `readAppConfig` | fn |  |
| 12825 | `writeAppConfig` | fn | 原子写 app-config.json：目录自动创建、0644、临时文件 + rename，写后由调用方读回校验 |
| 12830 | `acBlock` | fn |  |
| 12837 | `stripACBlocks` | fn |  |
| 12843 | `applyACBlock` | fn | 开启=追加（幂等：先剥离再追加，最终只保留一个最新 v1 块）；关闭=剥离 |
| 12849 | `acCustomPromptPresent` | fn |  |
| 12854 | `readAutoContinueState` | fn |  |
| 12869 | `setAutoContinue` | fn | 开启：先写 app-config（指令块），再持久化开关状态；关闭：先删除指令块，再持久化关闭状态 |
| 12886 | `refreshAutoContinueIfEnabled` | fn | 启动时调用：开关开启但指令块缺失/被外部改写 → 补写最新 v1 块；失败仅记录脱敏错误 |
| 12900 | `acDispatchEnter` | fn | 且内容非空时 Slate 自动隐藏占位符（解决 execCommand 模拟输入导致的占位符重叠/事件不生效）。 |
| 12917 | `acSendCurrentInput` | fn | 通过 CDP 直接发送「当前输入框已有内容」：仅聚焦 + 真实 Enter（不写入任何文字） |
| 12937 | `sessBuild` | fn |  |
| 12945 | `readSessionState` | fn |  |
| 12947 | `ns` | const |  |
| 12948 | `st` | const |  |
| 12980 | `writeSessionState` | fn |  |
| 12982 | `prior` | const |  |
| 12991 | `setSessionSwitch` | fn |  |
| 12999 | `addQuickPhrase` | fn |  |
| 13011 | `updateQuickPhrase` | fn |  |
| 13021 | `deleteQuickPhrases` | fn |  |
| 13030 | `reorderQuickPhrases` | fn | 任一不满足直接抛错 ⇒ 面板刷新后重试，避免「顺序被半截写入」把短语弄丢。 |
| 13048 | `insertQuickPhraseIntoComposer` | fn | 「替换并发送」语义 —— 用户可以先插入再自己改，不会误发。 |
| 13056 | `normalizeQuickPhraseIds` | fn |  |
| 13068 | `exportQuickPhrases` | fn |  |
| 13084 | `importQuickPhrases` | fn |  |
| 13109 | `acSendPhrase` | fn | 通过 CDP 发送指定短语：聚焦 composer → 全选 → 真实输入短语 → 真实 Enter（replace 式发送，多行短语按段落插入） |
| 13118 | `selectAutomationModelById` | fn |  |
| 13131 | `confirmAutomationModel` | fn |  |
| 13139 | `restoreAutomationNewTaskPreference` | fn |  |
| 13147 | `automationAgentSurfaceExpression` | fn |  |
| 13149 | `visible` | fn |  |
| 13150 | `isNewTask` | fn |  |
| 13151 | `composerText` | fn |  |
| 13178 | `readAutomationAgentSurface` | fn |  |
| 13186 | `ensureAutomationNewTask` | fn |  |
| 13246 | `openNewAutomationAgentTask` | fn |  |
| 13265 | `checkIdentityOnConnect` | fn |  |
| 13279 | `currentAccountWithPageCheck` | fn | 本地唯一配置决定面板当前项。页面只做交叉检查，不能把本地结果算作页面核实成功。 |
| 13281 | `switching` | const |  |
| 13285 | `finish` | fn |  |
| 13344 | `memoryAuditAccount` | fn | 体检只传递已确认的账号标识及来源，不向报告传递账号资料。 |
| 13352 | `memoryAuditAccount` | fn |  |
| 13360 | `currentAccount` | fn |  |
| 13366 | `a` | const |  |
| 13395 | `readAccountHealth` | fn |  |
| 13403 | `writeAccountHealth` | fn |  |
| 13419 | `recordAccountHealth` | fn |  |
| 13445 | `clearFailedCheckinCache` | fn |  |
| 13466 | `recoverAccountHealthAfterReauth` | fn |  |
| 13494 | `healthCheckinRecord` | fn |  |
| 13503 | `healthCheckinCache` | fn | 同上，但一次性过滤整张签到缓存（供 /api/accounts 复用同一份口径）。 |
| 13519 | `mergeLiveHealth` | fn |  |
| 13539 | `accountHealthRecords` | fn | 它只保留「今天签到成功」的记录，签到失败的 401 会被投影成 null，健康判据就断了。 |
| 13548 | `accountHealthBadges` | fn | 返回 `{ uid: 健康视图 }`。statusOnly=true 时去掉 uid 明细，只给状态接口用。 |
| 13565 | `groupAccountHealth` | fn | 按 state 分组 + 计数（`/api/account-health` 与面板概览用）。 |
| 13584 | `accountHealthSummary` | fn | 把健康视图投影成 /api/status 要的紧凑形状（**不带 uid 明细**）。 |
| 13600 | `sweepAccountHealth` | fn |  |
| 13619 | `buildFailoverHealthFilter` | fn |  |
| 13647 | `accountHealthUidOf` | fn | A8 端点的入参校验（与其他路由同一条 uid 口径）。 |
| 13657 | `accountHealthEcho` | fn |  |
| 13670 | `accountBackupFile` | fn |  |
| 13702 | `gatewayStatus` | fn |  |
| 13710 | `accountPool` | const | missing = 本仓有但池里没有（用户加的账号没进池）；stale = 池里有但本仓已删。 |
| 13756 | `gatewayCollectAccounts` | fn | 读本仓已登录的账号并解密（**复用 lib.js 的 [wd-compat] 解密器**，不另写一份帧格式）。 |
| 13765 | `auth` | const |  |
| 13766 | `account` | const |  |
| 13797 | `gatewaySyncAccounts` | fn |  |
| 13814 | `key` | const | 只在真的变了才写盘：本函数挂在每次账号备份之后，高频调用，无变化时不该碰磁盘。 |
| 13822 | `uidOf` | const |  |
| 13837 | `gatewaySyncAccountsQuiet` | fn | 同步后需要时给面板/日志一句话（安静版：只在真有变化时返回字符串）。 |
| 13852 | `gatewayProbeHealth` | fn | 探活（/healthz 免鉴权）。null = 不可达。 |
| 13871 | `gatewayFetchModels` | fn |  |
| 13903 | `sameGatewayOrigin` | fn |  |
| 13916 | `findGatewayModelEntry` | fn |  |
| 13928 | `readWorkbuddyModels` | fn |  |
| 13941 | `gatewayModelsOverview` | fn |  |
| 13979 | `by` | const |  |
| 13989 | `gatewayInstall` | fn | 下载 → SHA-256 校验 → 解压 → 凭证桥 → 生成 config。任一环节失败都不留半成品可用状态。 |
| 13991 | `task` | const |  |
| 14135 | `gatewayReadEnabled` | fn | 「用户是否启用」是 WorkDaddy 侧意图，与「装没装」分开记（沿用免打扰开关的记法）。 |
| 14142 | `gatewaySetEnabled` | fn |  |
| 14155 | `gatewayStart` | fn | 启动网关子进程（stdio 用 ['ignore','pipe','pipe']：本环境给子进程建 stdin 管道会 EBUSY）。 |
| 14189 | `gatewayStop` | fn |  |
| 14216 | `gatewayHealthSnapshot` | fn |  |
| 14227 | `normalizeGatewayHealth` | fn | 把 /healthz 原始结果规范成面板要用的形状。 |
| 14243 | `gatewayPoolSnapshot` | fn |  |
| 14245 | `accounts` | const |  |
| 14247 | `tu` | const |  |
| 14269 | `realmTotals` | const |  |
| 14283 | `gatewayFetchJson` | fn | 带鉴权地打网关自己的 HTTP 接口（本仓持有 api_key，前端不必知道它）。 |
| 14308 | `gatewayFindPidByPort` | fn |  |
| 14323 | `gatewayLogTail` | fn | 读网关日志尾部（面板排障用；只读最后 N 行，不整份加载）。 |
| 14345 | `refreshGatewayIfEnabled` | fn |  |
| 14384 | `tunnelPaths` | fn |  |
| 14394 | `tunnelReadEnabled` | fn |  |
| 14401 | `tunnelSetEnabled` | fn |  |
| 14411 | `tunnelConfigInfo` | fn | 从 frpc.toml 取 admin API 口子与远端映射（配置是用户可改的，所以每次都读盘，不缓存）。 |
| 14415 | `num` | const |  |
| 14416 | `str` | const |  |
| 14432 | `tunnelProbe` | fn |  |
| 14466 | `tunnelStatus` | fn |  |
| 14473 | `proxies` | const |  |
| 14497 | `tunnelStart` | fn | 启动隧道子进程（stdio 用 ['ignore','pipe','pipe']：本环境给子进程建 stdin 管道会 EBUSY）。 |
| 14539 | `tunnelScheduleRestart` | fn | 退避重拉：3s 起，每次 ×1.6，封顶 60s；连续 20 次仍失败就停手等人工。 |
| 14564 | `tunnelStop` | fn |  |
| 14594 | `tunnelLogTail` | fn | 读隧道日志尾部（面板排障用）。 |
| 14614 | `refreshTunnelIfEnabled` | fn | 启动时：用户启用过就自动拉起（与网关 autoStart 同模式；未安装则静默跳过）。 |
| 14651 | `stashDir` | fn | ================= 暂存提示词（stash）辅助 ================= |
| 14656 | `safeKey` | fn | 与 /api/stash 写入时相同的 key 生成规则：safe(uid) + '__' + safe(conversationId) |
| 14661 | `listStashRecords` | fn | 扫描 stash 目录，返回全部暂存记录（按 savedAt 倒序）及 uid -> nickname 映射 |
| 14688 | `stashFilePath` | fn | key 文件名校验：替换非法字符但不截断（key 本身由 safe() 逐段限制长度，可能超过 80 字符） |
| 14694 | `stashRecordByKey` | fn |  |
| 14701 | `fetchConvNames` | fn | 通过 CDP 抓取侧边栏会话列表，返回 conversationId -> 会话名 映射（用于筛选下拉展示会话名而非 id） |
| 14729 | `deleteStashRecord` | fn | 删除单条暂存记录（删文件 + 同步 stash-index.json） |
| 14752 | `buildBusyExpr` | fn |  |
| 14763 | `visibleIn` | fn | 误判空闲会在回复中输入，正文/图片回填容易失败，这是原设计刻意保守的原因。 |
| 14790 | `waitAiIdle` | fn | 等待 AI 空闲；超时返回 false |
| 14801 | `busy` | const |  |
| 14832 | `resolveUsageBoardPython` | fn | 解析可用的 python：环境变量 → 托管 venv → 托管 base（版本目录）→ PATH 兜底。 |
| 14854 | `latestUsageBoardHtml` | fn | usage-board 目录里最新一份看板 HTML 文件名；没有则返回 null。 |
| 14865 | `latestUsageUnifiedHtml` | fn | 统一用量看板的产物：unified-board-<stamp>.html。 |
| 14879 | `creditUsageQuery` | fn |  |
| 14887 | `readUsageStatusJson` | fn |  |
| 14892 | `runUsageStatusExtractor` | fn | 跑一次第三方抽取器（只为补充指标）。失败/超时都只返回 ok:false，绝不抛。 |
| 14898 | `done` | const |  |
| 14920 | `builtinAssetsDir` | fn |  |
| 14936 | `builtinWallpaperSource` | fn |  |
| 14945 | `initBuiltinAssets` | fn |  |
| 15180 | `listThemes` | fn | 主题列表（内置 + 用户自定义；自定义文件与内置同名时以文件为准，不重复列出） |
| 15207 | `getTheme` | fn | 取主题完整定义（含 colors）。优先读 themes/ 目录的自定义文件（可覆盖内置同名主题），否则回退内置 |
| 15240 | `releaseThemeByCdp` | fn | 原生外观归 WorkBuddy 管理。切号不迁移偏好；重连只恢复已开启的插件样式。 |
| 15246 | `restoreSavedTheme` | fn |  |
| 15282 | `loadThemePatches` | fn |  |
| 15298 | `themeExtrasCss` | fn | 主题附加样式：从 theme-patches.js 热加载，不硬编码在此 |
| 15310 | `loadThemeVars` | fn |  |
| 15326 | `themeVarsCss` | fn | 生成变量别名 CSS：isDark 时 darkOnly 条目加 html[data-theme="dark"] 前缀；浅色主题跳过 darkOnly 条目 |
| 15330 | `declOf` | const |  |
| 15341 | `lead` | const |  |
| 15349 | `readBackgroundBlur` | fn |  |
| 15361 | `themeMetaFile` | fn | 主题元数据文件位置：兼容 themes/<id>.json 与 themes/<id>/theme.json。 |
| 15370 | `streamVideoBodyToFile` | fn | 流式落盘视频上传，保留文件头用于格式嗅探。 |
| 15374 | `finish` | const |  |
| 15407 | `applyVideoWallpaperByCdp` | fn | 把视频层装入渲染进程；key 未变时复用已加载的 blob。 |
| 15431 | `disposeVideoWallpaperByCdp` | fn | 摘掉视频层（切回图片壁纸 / 移除视频 / 关闭接管）。 |
| 15443 | `writeThemeVideoMeta` | fn |  |
| 15452 | `handleThemeVideoUpload` | fn |  |
| 15490 | `handleThemeVideoDelete` | fn |  |
| 15509 | `applyThemeByCdp` | fn |  |
| 15518 | `colors` | const |  |
| 15635 | `captureView` | fn |  |
| 15637 | `field` | fn |  |
| 15640 | `attr` | fn |  |
| 15754 | `clearComposerByCdp` | fn |  |
| 15807 | `fnv1a32` | fn |  |
| 15824 | `composerDraftHash` | fn |  |
| 15841 | `composerDraftExpr` | fn |  |
| 15877 | `codeBuddySubmitExpr` | fn |  |
| 15906 | `composerDraftConsumed` | fn |  |
| 15937 | `composerSendExpr` | const |  |
| 15941 | `fiberOf` | fn |  |
| 15949 | `isStore` | fn |  |
| 16006 | `sendStashToComposer` | fn |  |
| 16012 | `guardedSend` | const |  |
| 16015 | `allItems` | const |  |
| 16024 | `s` | const |  |
| 16177 | `countBlocks` | const |  |
| 16187 | `pasteAndVerify` | const | 通用「合成 paste 后轮询验证 contentblock 增加」 |
| 16233 | `name` | const |  |
| 16249 | `disp` | const |  |
| 16281 | `visible` | fn |  |
| 16354 | `probeSendButton` | const | React may need more than one frame to enable the official send button. |
| 16368 | `readDraft` | const |  |
| 16376 | `draftConsumed` | const |  |
| 16379 | `awaitDraftConsumed` | const | 点击 / 接口调用之后统一的「草稿被吃掉了吗」等待（两条路径共用同一个判据）。 |
| 16490 | `fetchResource` | fn |  |
| 16524 | `data` | const |  |
| 16527 | `accounts` | const |  |
| 16559 | `fetchEnterpriseResource` | fn |  |
| 16605 | `robustFetchEnterpriseResource` | fn |  |
| 16628 | `resolveEnterpriseId` | fn |  |
| 16656 | `retryDelay` | const |  |
| 16660 | `robustFetchResource` | fn | 重试耗尽仍失败才抛出，由上层按现有错误路径处理。 |
| 16693 | `fetchCredits` | fn |  |
| 16752 | `refreshCreditRotationAccounts` | fn |  |
| 16779 | `rememberCreditRotation` | fn |  |
| 16791 | `cachedCreditRotationAccounts` | fn |  |
| 16803 | `listDailyUsage` | fn |  |
| 16809 | `syncCurrentCreditUsage` | fn |  |
| 16812 | `task` | const |  |
| 16858 | `exportSecretKey` | fn |  |
| 16862 | `decryptLegacyExport` | fn |  |
| 16880 | `activateAccountForGrowth` | fn |  |
| 16916 | `handleApiRoute` | fn |  |
| 17198 | `recordModelRateLimitFromBanner` | fn | 只在 /api/limit-failover/trigger 已用横幅文案精确复核过之后调用，模型与解封时间宁缺勿猜。 |
| 17203 | `hits` | const |  |
| 17277 | `currentHealth` | const |  |
| 17382 | `owned` | const |  |
| 17419 | `owned` | const |  |
| 18115 | `buildContextTiers` | const | 面板自己的 6 档预设不受影响（那是我们自己的下拉，不读这个数组）。 |
| 18337 | `uid` | const |  |
| 18405 | `d` | const |  |
| 18479 | `html` | const |  |
| 18583 | `runtimeScriptCompat` | fn |  |
| 18585 | `read` | const |  |
| 18885 | `uid` | const |  |
| 19039 | `dayOf` | const | 积分窗口与 token 窗口取同一个区间：分子分母同区间，否则 credit/1k 会被拉偏。 |
| 19097 | `finish` | const |  |
| 19174 | `pad` | const |  |
| 19182 | `prune` | const |  |
| 19283 | `active` | const |  |
| 19284 | `changed` | const |  |
| 19372 | `worker` | const |  |
| 19409 | `uid` | const |  |
| 20076 | `probeModelEndpoint` | fn | 2xx/3xx/401/403/400/405 视为端点真实命中并立即返回；404/5xx/网络错误则继续尝试下一个候选。 |
| 20440 | `run` | const |  |
| 20691 | `targetUid` | const |  |
| 20720 | `targetUid` | const |  |
| 21071 | `id` | const |  |
| 21360 | `uid` | const |  |
| 21361 | `conv` | const |  |
| 21362 | `safe` | const |  |
| 21368 | `items` | const |  |
| 21431 | `key` | const |  |
| 21444 | `key` | const |  |
| 21459 | `key` | const |  |
| 21516 | `uid` | const |  |
| 21747 | `handleApi` | fn |  |
| 21748 | `failure` | const |  |
| 21779 | `stopCaffeinate` | fn |  |
| 21799 | `stopUserActivity` | fn | 停止防锁屏：清除续期定时器并杀掉 -u 进程（UserIsActive 断言随之释放） |
| 21807 | `startUserActivityLoop` | fn | 无需辅助功能权限（-u 走系统 IOKit 用户活动断言）。 |
| 21810 | `tick` | const |  |
| 21822 | `startCaffeinate` | fn |  |
| 21853 | `applySleepMode` | fn |  |
| 21882 | `sleepNow` | fn |  |
| 21903 | `restoreSleepMode` | fn |  |
| 21914 | `startServer` | fn |  |
| 22099 | `cleanup` | const |  |
| 22116 | `tryListen` | const |  |
| 22216 | `cleanupClientTmpOnce` | fn | 上游没有回收机制 ⇒ 这里启动跑一次 + 每 24h 一次，只删超过 7 天的条目。 |
| 22268 | `runAutomationSchedules` | fn |  |

## scripts/inject.js  （27056 行 / 1142 个函数）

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
| 334 | `classifyAutoContinueError` | fn |  |
| 348 | `classifyAutoContinueControllerSnapshot` | fn | 空闲后仍未 complete 的助手消息才是结构化的“回复中断”证据。 |
| 369 | `autoContinueMessageText` | fn |  |
| 376 | `autoContinueControllerCompleted` | fn |  |
| 385 | `controllerAutoContinueDecision` | fn | 挡在门外，功能对这类会话彻底失效。判定与绑定必须共用同一份映射。 |
| 405 | `selectAutoContinueAssistant` | fn |  |
| 428 | `normalizeQueueText` | fn |  |
| 442 | `parseComposerContentBlock` | fn |  |
| 454 | `composerBlocksFromTree` | fn | separately from querySelectorAll loses that order when quotes are interleaved. |
| 457 | `appendText` | fn |  |
| 465 | `collect` | fn |  |
| 498 | `composerTextFromTree` | fn |  |
| 504 | `selectionQuoteMeta` | fn |  |
| 515 | `contentItemToBlock` | fn |  |
| 532 | `contentToBlocks` | fn | quotes keep their serializable metadata so the official editor can restore the tag. |
| 564 | `isStashQueueItem` | fn | forbidden because ordinary prompts commonly contain a stashed prompt. |
| 577 | `stashContentSignature` | fn |  |
| 585 | `stashContentMatches` | fn |  |
| 615 | `classifyNoDisturbApprovalCandidate` | fn | Keep this deliberately narrow: a generic "确认" button must never qualify. |
| 629 | `isSessionMonitorInProgress` | fn |  |
| 641 | `isSessionMonitorInterrupted` | fn | 同样不会绑定。 |
| 663 | `normalizeSessionMonitorStatus` | fn |  |
| 667 | `sessionMonitorLifecycleAction` | fn |  |
| 677 | `normalizeSessionMonitorResourceRecord` | fn | stale working field cannot mask a newer completed protocol status. |
| 721 | `subscribeSessionMonitorResource` | fn |  |
| 724 | `recordsFromPayload` | fn |  |
| 755 | `createSessionDirtyTracker` | fn | ids and event names, never message text or session contents. |
| 761 | `signature` | fn |  |
| 773 | `flush` | fn |  |
| 779 | `queue` | fn |  |
| 786 | `observe` | fn |  |
| 799 | `baseline` | fn |  |
| 807 | `destroy` | fn |  |
| 819 | `createSessionMonitorRegistry` | fn | surface and must not turn conversation activity into a local log file. |
| 825 | `ensure` | fn |  |
| 843 | `update` | fn |  |
| 854 | `append` | fn |  |
| 867 | `remove` | fn |  |
| 875 | `clear` | fn |  |
| 879 | `list` | fn |  |
| 889 | `conversationMessagesToMarkdown` | fn | 不搬上游那 30 个宿主函数（本地没有 wbs-session-usage-* 模块，见 reports/1.2.7 §3.2 R2/R4）。 |
| 891 | `roleOf` | fn |  |
| 897 | `blocksToMarkdown` | fn |  |
| 899 | `visit` | fn |  |
| 2114 | `wbsSystemLanguage` | fn |  |
| 2118 | `wbsNormalizeLanguage` | fn |  |
| 2123 | `escapeRegExp` | fn |  |
| 2124 | `wbsI18nBuildMatchers` | fn |  |
| 2161 | `wbsTranslateString` | fn |  |
| 2217 | `wbsAutoHiddenInList` | fn |  |
| 2221 | `wbsIsBuiltinAutomation` | fn |  |
| 2231 | `wbsBuiltinAutomationText` | fn |  |
| 2291 | `wbsAutomationText` | fn |  |
| 2296 | `wbsAutomationEditedText` | fn |  |
| 2318 | `wbsErrGate` | fn |  |
| 2337 | `wbsReportErr` | fn |  |
| 2381 | `wbsClientVersion` | fn |  |
| 2521 | `isIdentityExpired` | fn | 今日签到状态展示：账号卡片底部与积分余额并列显示 |
| 2538 | `accountHealthLocked` | fn | 那个看 tokenExpiresAt / 签到 401，这个看 daemon 下发的账号健康视图）。 |
| 2543 | `esc` | fn |  |
| 2544 | `escAttr` | fn |  |
| 2548 | `summarizeCreditDays` | fn | 同一天可能由多个账号的额度凑成 —— 分桶时保留逐账号明细，悬浮时才能看出归属。 |
| 2550 | `add` | fn |  |
| 2583 | `creditOpacity` | fn |  |
| 2592 | `createAvatarLibrary` | fn |  |
| 2594 | `validImage` | fn |  |
| 2610 | `snapshot` | fn |  |
| 2611 | `commit` | fn |  |
| 2618 | `select` | method |  |
| 2622 | `add` | method |  |
| 2629 | `remove` | method |  |
| 2638 | `resolveAvatarChoice` | fn |  |
| 2644 | `checkinHtml` | fn |  |
| 2665 | `isGrowthActiveToday` | fn |  |
| 2671 | `activityStreakHtml` | fn |  |
| 2682 | `isKnownActivityStreak` | fn |  |
| 2686 | `el` | fn |  |
| 2693 | `maskPhone` | fn |  |
| 2699 | `fmtTime` | fn |  |
| 2709 | `initial` | fn |  |
| 2715 | `api` | fn |  |
| 2744 | `collectAll` | fn | 调试：递归收集所有元素（含 shadowRoot 与同域 iframe），用于抓取输入框内容 |
| 2758 | `allElements` | fn |  |
| 2771 | `captureComposer` | fn | 调试：抓取 WorkBuddy 输入框当前内容（文字/图片/附件/连接器/skill） |
| 2830 | `findComposer` | fn |  |
| 2840 | `findComposerRaw` | fn |  |
| 2887 | `composerHasContent` | fn | composerTextFromTree 跳过这两类装饰子树。 |
| 2895 | `getComposerContent` | fn | 干净地抓取输入框内容：只取 Slate 节点（不受页面装饰干扰） |
| 2911 | `getConversationId` | fn | 尽量拿到当前会话 id（URL / 当前布局选中会话 / 标题兜底） |
| 2926 | `build` | fn |  |
| 2932 | `mountPersistentOverlay` | fn |  |
| 2940 | `send` | method |  |
| 2961 | `removeTimer` | fn |  |
| 2965 | `setBuildTimeout` | fn |  |
| 2973 | `setBuildInterval` | fn |  |
| 2980 | `requestBuildFrame` | fn |  |
| 2989 | `listen` | fn |  |
| 2996 | `toast` | fn |  |
| 3000 | `receiveToast` | fn |  |
| 3034 | `switchFlowAccountLabel` | fn |  |
| 3042 | `switchFlowMaskEl` | fn |  |
| 3044 | `buildSwitchFlowMask` | fn |  |
| 3077 | `copyProgressNote` | fn |  |
| 3089 | `renderSwitchFlow` | fn |  |
| 3171 | `cancelSwitchFlow` | fn |  |
| 3197 | `scheduleSwitchFlowPoll` | fn |  |
| 3202 | `pollSwitchFlow` | fn |  |
| 3242 | `isVisibleHealthNode` | fn |  |
| 3250 | `findBlockingPrompt` | fn |  |
| 3279 | `findSessionError` | fn |  |
| 3299 | `readAssistantHealth` | fn |  |
| 3330 | `setSessionHealthResult` | fn |  |
| 3353 | `scanSessionHealth` | fn |  |
| 3430 | `summary` | method |  |
| 3431 | `active` | method |  |
| 3432 | `generation` | method |  |
| 3433 | `root` | method |  |
| 3437 | `summary` | method |  |
| 3438 | `active` | method |  |
| 3439 | `generation` | method |  |
| 3440 | `root` | method |  |
| 3445 | `isUsableThemeAuditRoot` | fn |  |
| 3454 | `findThemeAuditRoot` | fn |  |
| 3465 | `syncThemeAuditRoot` | fn |  |
| 3487 | `applyI18n` | fn |  |
| 3532 | `setLanguage` | fn |  |
| 3561 | `applyInjectedI18n` | fn |  |
| 3821 | `qpDiag` | fn | 面板关闭/重开：点击选项（发送/编辑/任意项）后关闭面板；重新进入按钮区恢复 hover 可展示 |
| 3834 | `mountExplorePopover` | fn | keeps it above the usage summary even when the composer creates its own layer. |
| 3840 | `listen` | fn |  |
| 3844 | `cancelClose` | fn |  |
| 3845 | `close` | fn |  |
| 3846 | `open` | fn |  |
| 3856 | `delayedClose` | fn |  |
| 3879 | `acMenuClose` | fn |  |
| 3894 | `readMessageNavigationEnabled` | fn |  |
| 3897 | `writeMessageNavigationEnabled` | fn |  |
| 3900 | `readSelectionQuoteEnabled` | fn |  |
| 3903 | `writeSelectionQuoteEnabled` | fn |  |
| 3906 | `readForkEnabled` | fn |  |
| 3909 | `writeForkEnabled` | fn |  |
| 3912 | `readComposerStatsEnabled` | fn |  |
| 3915 | `writeComposerStatsEnabled` | fn |  |
| 3935 | `sessionControlsState` | fn |  |
| 3945 | `applySessionModule` | fn |  |
| 3984 | `syncSessionModule` | fn |  |
| 3997 | `setSessionSwitchWire` | fn | 开关切换：写 daemon 并回应用户界（设置失败回滚 UI 状态） |
| 4030 | `selectionQuoteElement` | fn | WorkBuddy 的 selection-quote renderer 会通过 InputContextTag 自己渲染消息图标。 |
| 4045 | `selectionQuoteBlock` | fn |  |
| 4062 | `hideSelectionQuoteButton` | fn |  |
| 4067 | `updateSelectionQuoteButton` | fn |  |
| 4090 | `scheduleSelectionQuoteButton` | fn |  |
| 4096 | `insertSelectionQuote` | fn |  |
| 4116 | `setupSelectionQuote` | fn |  |
| 4157 | `createQuickPhraseSorter` | fn | 返回一个 cleanup 函数：重建列表前调用，摘掉 document/window 级监听，防止处理器堆积。 |
| 4160 | `listen` | fn |  |
| 4164 | `rows` | fn |  |
| 4165 | `cancelAnimations` | fn |  |
| 4166 | `move` | fn |  |
| 4185 | `preview` | fn |  |
| 4197 | `stopScroll` | fn |  |
| 4198 | `scrollStep` | fn |  |
| 4208 | `finish` | fn |  |
| 4213 | `restore` | fn |  |
| 4214 | `cancel` | fn |  |
| 4267 | `renderQpList` | fn | 增强页快捷短语列表渲染（含批量模式） |
| 4362 | `renderExploreOptions` | fn | 发送按钮面板选项 = 快捷短语列表；点击项经 CDP 发送该短语（替换式，发完默认关面板） |
| 4459 | `closePhraseDialogs` | fn |  |
| 4465 | `setupQpDialogFocus` | fn |  |
| 4472 | `close` | fn |  |
| 4495 | `openQpEdit` | fn | 新增/编辑快捷短语弹窗（参考账号导出弹窗；textarea 最多 5 行 / 500 字） |
| 4541 | `confirmQpDelete` | fn | 删除二次确认弹窗（支持单选/批量） |
| 4559 | `closeQpDel` | fn |  |
| 4587 | `findActionRow` | fn | 定位输入框操作栏（含 voice-mic-wrap 的父容器） |
| 4617 | `findSendButton` | fn | 操作栏最右侧的「圆形可点击」元素才是发送按钮（左侧还可能有增强提示词/停止等圆形按钮） |
| 4645 | `isSendDisabled` | fn | 发送按钮是否处于「禁用」态（输入框为空时官方会禁用它） |
| 4656 | `insertStash` | fn | 新版或旧版内联工具栏存在时放进工具栏；带 voice-mic-wrap 的旧布局保持固定定位。 |
| 4685 | `isComposerAnchorVisible` | fn |  |
| 4694 | `positionExplore` | fn | 探索菜单按钮：位于暂存提示词按钮右侧（与暂存同款圆钮、发送图标，hover 悬浮菜单弹窗） |
| 4702 | `syncNativeStashLabelWidth` | fn | CodeBuddy 原生按钮宽 24px、文字放大后会溢出：把量到的宽度写进自定义属性，CSS 用它做展开宽度。 |
| 4710 | `applyThemeButtonColors` | fn |  |
| 4717 | `positionStash` | fn |  |
| 4784 | `removeStash` | fn |  |
| 4789 | `isWelcomePage` | fn | 用户要求欢迎页不展示暂存提示词按钮（欢迎页输入框只是快速提问入口，不需要暂存）。 |
| 4798 | `shouldShowStash` | fn | 欢迎页一律不显示。 |
| 4811 | `sessionId` | fn |  |
| 4815 | `currentStream` | fn |  |
| 4820 | `draw` | fn |  |
| 4898 | `toggle` | fn |  |
| 4903 | `reset` | fn |  |
| 4906 | `place` | fn |  |
| 4931 | `readCost` | fn |  |
| 4944 | `refresh` | fn |  |
| 4945 | `tick` | fn |  |
| 4956 | `setEnabled` | fn |  |
| 4973 | `syncStash` | fn |  |
| 5009 | `watchSend` | fn |  |
| 5023 | `watchRow` | fn |  |
| 5042 | `guardSessionChange` | fn | 标签同步只对当前会话生效（syncQueueTags 内按 sessionId 过滤），旧会话的标签由面板重渲染自然清除。 |
| 5051 | `createMessageNavigation` | fn | 会话消息导航：完整索引来自 controller.messageStore，DOM 仅用于判断当前可见位置。 |
| 5085 | `messageText` | fn | （换行、缩进、列表、代码块全靠空白表达），导致详情浮层里全挤成一坨。 |
| 5106 | `ensureRoot` | fn |  |
| 5150 | `position` | fn |  |
| 5171 | `setActive` | fn |  |
| 5182 | `hideTooltip` | fn |  |
| 5193 | `showTooltip` | fn |  |
| 5231 | `render` | fn |  |
| 5249 | `updateActive` | fn |  |
| 5284 | `scheduleActive` | fn |  |
| 5301 | `refreshFromStore` | fn |  |
| 5326 | `unbindStore` | fn |  |
| 5339 | `bindAdapter` | fn |  |
| 5356 | `sync` | fn |  |
| 5406 | `setEnabled` | fn |  |
| 5421 | `turnForButton` | fn |  |
| 5426 | `navigateToTurn` | fn |  |
| 5437 | `dragIndexAt` | fn |  |
| 5448 | `onNavPointerDown` | fn |  |
| 5460 | `onNavPointerMove` | fn |  |
| 5468 | `finishNavDrag` | fn |  |
| 5490 | `onNavPointerUp` | fn |  |
| 5491 | `onNavPointerCancel` | fn |  |
| 5492 | `onPointerOver` | fn |  |
| 5497 | `onPointerOut` | fn |  |
| 5503 | `onFocusIn` | fn |  |
| 5507 | `onFocusOut` | fn |  |
| 5511 | `onClick` | fn |  |
| 5523 | `onKeyDown` | fn |  |
| 5532 | `onWindowChange` | fn |  |
| 5566 | `hideForkTooltip` | fn |  |
| 5567 | `showForkTooltip` | fn |  |
| 5585 | `syncForkButtons` | fn |  |
| 5607 | `scheduleForkButtons` | fn |  |
| 5693 | `wbsPanelShown` | fn | 因此：① 只在可见时做面板内的工作；② 只对「与注入功能相关」的 mutation 反应。 |
| 5699 | `wbsTabActive` | fn |  |
| 5705 | `wbsMutationsRelevant` | fn |  |
| 5722 | `syncGlassComposerTriggerBackgrounds` | fn | 毛玻璃主题下按实际节点写入内联透明背景，并在节点重建时重新应用。 |
| 5743 | `onDomChange` | fn |  |
| 5759 | `onInputSync` | fn |  |
| 5790 | `scheduleDomChange` | fn |  |
| 5824 | `acLimitBannerPresent` | fn |  |
| 5836 | `acLimitWatchTick` | fn |  |
| 5873 | `readFabBottom` | fn |  |
| 5880 | `clampFabBottom` | fn |  |
| 5885 | `clampFabRight` | fn |  |
| 5890 | `applyFabPosition` | fn |  |
| 5903 | `scheduleFabPos` | fn |  |
| 5911 | `positionFab` | fn |  |
| 5929 | `fixWidgetIframeBg` | fn |  |
| 5962 | `syncModernQueueSnapshot` | fn |  |
| 6068 | `dropModernOptimisticItem` | fn |  |
| 6082 | `getModernQueueSnapshot` | fn |  |
| 6097 | `findWbsAdapter` | fn |  |
| 6140 | `get` | method |  |
| 6151 | `bootstrapModernQueueBridge` | fn |  |
| 6176 | `waitForModernQueueAdapter` | fn | 第二次点击会得到两条。这里异步等待官方 adapter + 当前会话，不阻塞渲染主线程。 |
| 6180 | `probe` | fn |  |
| 6203 | `warmModernQueueAdapter` | fn | 后台预热只做只读查找，不触碰用户操作；点击路径随后直接复用缓存。 |
| 6215 | `handleModernQueueActionClick` | fn |  |
| 6246 | `stashSigs` | fn |  |
| 6252 | `stashIds` | fn |  |
| 6258 | `recordStashQueueItem` | fn |  |
| 6287 | `isStashItem` | fn | 判断一个 queue item 是否为「暂存提示词」消息（按文本签名匹配，仅当前会话） |
| 6300 | `syncQueueDomIds` | fn |  |
| 6327 | `syncQueueTags` | fn | 同步标签（仅当前会话的暂存签名）。只做幂等 DOM 插入/移除，不改 React 属性。 |
| 6358 | `watchQueueOrder` | fn |  |
| 6374 | `stashOrderValid` | fn | 顺序合规判定：按 order 排序的 pending 项中，第一个不是暂存项（即普通项在最前） |
| 6385 | `guardStashedPause` | fn |  |
| 6534 | `enforceStashOrder` | fn |  |
| 6576 | `wrapQueueReorder` | fn | 兼容旧调用点（onDomChange/onInputSync/setTimeout 仍调用旧函数名，改为内部转发） |
| 6581 | `clearModernComposerDraft` | fn | 暂存会话完全一致的 store；持久化键删除是官方 store 更新未同步落盘时的窄兜底。 |
| 6620 | `clearComposerViaOnChange` | fn | 直接清 store/onChange 有渲染进程风险——一律跳过（输入框留着内容，用户可见可清）。 |
| 6707 | `saveAutomationDraft` | fn | rich blocks in the existing stash format; only status crosses CDP. |
| 6725 | `withQueueTimeout` | fn | 队列操作超时包装：WorkBuddy 内部 Promise 可能永不 settle，超时后走本地暂存兜底，避免"卡死" |
| 6740 | `enqueueToWorkBuddyQueue` | fn |  |
| 6811 | `crumb` | fn |  |
| 6898 | `robotDrawing` | fn |  |
| 6903 | `robotSamples` | fn |  |
| 6918 | `mountRobotFace` | fn | Only observe the visible composer control. A stop button disappearing is not a success sig |
| 6925 | `isReplying` | fn |  |
| 6928 | `paint` | fn |  |
| 6953 | `readControl` | fn |  |
| 6960 | `sync` | fn |  |
| 6979 | `schedule` | fn |  |
| 7042 | `bind` | fn |  |
| 7049 | `visitUpdates` | fn |  |
| 7067 | `findUsage` | fn |  |
| 7085 | `blockText` | fn |  |
| 7095 | `maxOf` | fn |  |
| 7104 | `consume` | fn |  |
| 7139 | `subscribe` | fn |  |
| 7158 | `status` | fn |  |
| 7192 | `destroy` | fn |  |
| 7221 | `maxW` | fn |  |
| 7222 | `maxH` | fn |  |
| 7223 | `apply` | fn |  |
| 7258 | `endDrag` | fn |  |
| 7296 | `preloadAutomationDiscovery` | fn |  |
| 7302 | `findCreditSegment` | fn |  |
| 7311 | `ensureStatusPopover` | fn |  |
| 7322 | `hideStatusPopover` | fn |  |
| 7330 | `positionStatusPopover` | fn |  |
| 7361 | `showStatusPopover` | fn |  |
| 7374 | `creditPopoverHtml` | fn |  |
| 7381 | `creditOwnersPopoverHtml` | fn |  |
| 7392 | `hideCreditTooltip` | fn |  |
| 7398 | `showCreditTooltip` | fn |  |
| 7425 | `rotationReminderEnabled` | fn |  |
| 7490 | `setupFoldCard` | fn | onChange(collapsed) 供调用方同步图标 / aria-label / 浮层；返回 setCollapsed 供程序化开合。 |
| 7501 | `apply` | fn |  |
| 7565 | `syncOpsDot` | fn |  |
| 7571 | `setOpsFlag` | fn | 供 renderFailoverCard / renderContextAuditCard 回填（函数声明会提升，可以先用后定义） |
| 7578 | `placeOpsPopover` | fn | 不用 fixed —— .wbs-panel 的 backdrop-filter 会把它降格成「相对面板」的绝对定位。 |
| 7592 | `setOpsPopover` | fn |  |
| 7638 | `idleMinutesText` | fn |  |
| 7649 | `fillIdleSummary` | fn | （命中词条后还会吞掉紧随的空格）。标签走整句词条，账号名/数字放 skip 子树。 |
| 7652 | `label` | fn |  |
| 7657 | `data` | fn |  |
| 7663 | `sep` | fn |  |
| 7664 | `gap` | fn |  |
| 7675 | `renderIdleCard` | fn |  |
| 7721 | `refreshIdleCard` | fn |  |
| 7729 | `saveIdleCard` | fn |  |
| 7789 | `failoverClock` | fn |  |
| 7794 | `failoverAccountLabel` | fn |  |
| 7803 | `failoverReasonText` | fn | 后端 reason（英文码）→ 一句整句中文词条。半句不命中词典，会被短词撕开。 |
| 7816 | `failoverDataRow` | fn | 拼在一起的账号名会被词典就地替换（「账号B」→「AccountB」，数据被当文案翻了）。 |
| 7830 | `failoverWindowRows` | fn | 前端不自己算窗口（两个时钟会对不上）—— 只挑出还没到期的那些。 |
| 7846 | `renderFailoverCard` | fn |  |
| 7894 | `refreshFailoverCard` | fn |  |
| 7956 | `caFindingRows` | fn | fix.kind 三态：auto=一键执行 / paste=复制指令粘给 AI / manual=只有建议文本。 |
| 8014 | `runContextFix` | fn | auto 类：直接调路由落地。前端**只传 fixId**，路径由后端算（避免面板成为任意路径移动的入口）。 |
| 8037 | `copyFixPrompt` | fn | paste 类：把 prompt 复制走 —— 老叶拿到直接粘给我就能执行，不用自己组织语言。 |
| 8040 | `done` | fn |  |
| 8045 | `fallback` | fn |  |
| 8068 | `renderContextAuditCard` | fn |  |
| 8118 | `loadContextAuditCard` | fn |  |
| 8144 | `openHandoff` | fn | 先选择来源，确认草稿后才写剪贴板。切换来源需要重新打开，避免覆盖编辑中的草稿。 |
| 8177 | `note` | fn |  |
| 8178 | `selectAll` | fn |  |
| 8179 | `close` | fn |  |
| 8197 | `resetPreview` | fn |  |
| 8310 | `openInheritance` | fn |  |
| 8338 | `note` | fn |  |
| 8339 | `close` | fn |  |
| 8345 | `paintGlobal` | fn |  |
| 8375 | `refresh` | fn |  |
| 8441 | `openAccountOrderModal` | fn |  |
| 8468 | `close` | fn |  |
| 8473 | `drawRows` | fn |  |
| 8482 | `move` | fn |  |
| 8488 | `syncMode` | fn |  |
| 8567 | `setupCreditSummary` | fn |  |
| 8577 | `hide` | fn |  |
| 8582 | `deferHide` | fn |  |
| 8583 | `show` | fn |  |
| 8642 | `openOfficialGrowthCenter` | fn |  |
| 8648 | `confirmCurrentGrowthAccount` | fn |  |
| 8659 | `setupAccountNotePopover` | fn |  |
| 8676 | `trigger` | fn |  |
| 8677 | `dirty` | fn |  |
| 8678 | `update` | fn |  |
| 8685 | `hide` | fn |  |
| 8700 | `position` | fn |  |
| 8712 | `show` | fn |  |
| 8733 | `deferHide` | fn |  |
| 8741 | `submit` | fn |  |
| 8813 | `setupDailyProgressPopover` | fn |  |
| 8820 | `findRing` | fn |  |
| 8828 | `hide` | fn |  |
| 8838 | `deferHide` | fn |  |
| 8848 | `show` | fn |  |
| 8866 | `updateDailyTravelCountdowns` | fn |  |
| 8975 | `setupModelRateLimitPopover` | fn |  |
| 8982 | `findBadge` | fn |  |
| 8990 | `hide` | fn |  |
| 9003 | `deferHide` | fn |  |
| 9013 | `show` | fn |  |
| 9025 | `showSummary` | fn |  |
| 9108 | `closeSecureTransferModal` | fn |  |
| 9112 | `openSecureTransferModal` | fn |  |
| 9151 | `selectedIds` | fn |  |
| 9152 | `syncSelection` | fn |  |
| 9272 | `downloadTransfer` | fn |  |
| 9289 | `readTransferFile` | fn |  |
| 9298 | `copyPlainText` | fn |  |
| 9318 | `onExportAccounts` | fn | 导出账号：密码必填，daemon 使用随机 salt 加密后触发浏览器下载。 |
| 9334 | `onConfirm` | method |  |
| 9347 | `onImportFile` | fn | 导入账号：读文件后输入密码；空密码仅对历史 workdaddy 格式有效。 |
| 9371 | `openAccountImportChoice` | fn |  |
| 9391 | `sync` | fn |  |
| 9413 | `formatTokenCount` | fn |  |
| 9422 | `usageTrendChartHtml` | fn |  |
| 9430 | `usageTrendColors` | fn |  |
| 9437 | `resolveUsageColor` | fn |  |
| 9450 | `usagePieData` | fn |  |
| 9465 | `usagePieHtml` | fn |  |
| 9470 | `percent` | fn |  |
| 9471 | `description` | fn |  |
| 9472 | `legendRow` | fn |  |
| 9499 | `wireUsagePies` | fn |  |
| 9503 | `clear` | fn |  |
| 9508 | `preview` | fn |  |
| 9537 | `usageTrendGroups` | fn |  |
| 9559 | `renderUsageBreakdown` | fn |  |
| 9609 | `renderUsageTrendChart` | fn |  |
| 9681 | `hideTooltip` | fn |  |
| 9682 | `showTooltip` | fn |  |
| 9723 | `usageTimeSegmentHtml` | fn |  |
| 9731 | `onTokenStats` | fn |  |
| 9753 | `closeStats` | fn |  |
| 9782 | `usageDays` | fn |  |
| 9799 | `renderCredits` | fn |  |
| 9833 | `setCreditBusy` | fn |  |
| 9840 | `creditQueryFailed` | fn |  |
| 9847 | `showCreditJob` | fn |  |
| 9867 | `pollCreditJob` | fn |  |
| 9880 | `loadCredits` | fn |  |
| 9930 | `load` | fn | 就失去了入口 ⇒ 死代码里的副本永远看不到，只会与真实现漂移，故摘掉。 |
| 9987 | `shellIcon` | fn | including late-mounted extensions. No duplicate IDs or alternate routing. |
| 9991 | `mountPanelShell` | fn |  |
| 10012 | `label` | fn |  |
| 10016 | `caption` | fn |  |
| 10023 | `dismiss` | fn |  |
| 10028 | `sync` | fn |  |
| 10066 | `outside` | fn |  |
| 10076 | `closeTaskLayers` | fn |  |
| 10080 | `bindPanelLayer` | fn |  |
| 10092 | `onKey` | fn |  |
| 10106 | `release` | fn |  |
| 10119 | `setDecisionTone` | fn |  |
| 10132 | `decisionError` | fn |  |
| 10153 | `perfTableHtml` | fn |  |
| 10191 | `onThinkingPerf` | fn |  |
| 10213 | `closePerf` | fn |  |
| 10227 | `load` | fn | 首屏慢（要扫 traces，首次 3–8 秒）⇒ 先渲染骨架再异步填表，绝不阻塞面板。 |
| 10261 | `wbsIsDarkTheme` | fn | 三维筛选（日期 × 账号 × 模型）与全部图表都在 HTML 内完成（数据内嵌 ⇒ 切筛选零延迟、断网可用）。 |
| 10273 | `onUsageBoard` | fn |  |
| 10306 | `boardUrl` | fn |  |
| 10310 | `closeBoard` | fn |  |
| 10324 | `showOverlay` | fn |  |
| 10325 | `hideOverlay` | fn |  |
| 10326 | `syncSrcBtn` | fn |  |
| 10327 | `loadBoard` | fn |  |
| 10340 | `fmtBoardTime` | fn |  |
| 10343 | `p2` | fn |  |
| 10346 | `generateBoard` | fn |  |
| 10386 | `panelText` | fn |  |
| 10387 | `updatePanelLabels` | fn |  |
| 10392 | `setQuickView` | fn |  |
| 10439 | `rememberTab` | fn |  |
| 10442 | `readPanelTab` | fn |  |
| 10454 | `restorePanelTab` | fn |  |
| 10476 | `switchTab` | fn |  |
| 10541 | `buildAutomationPane` | fn |  |
| 10545 | `defaultTask` | fn |  |
| 10548 | `triggerBadgesHtml` | fn |  |
| 10568 | `autoSyncSuffix` | fn | 纯数字 + 斜杠语言无关、不需要入典；但必须**拼在整句 label 之后**，否则短词条会把句子撕开。 |
| 10577 | `autoProtocolLabel` | fn |  |
| 10581 | `taskStatusLabel` | fn |  |
| 10593 | `lastRunLabel` | fn |  |
| 10599 | `runFor` | fn |  |
| 10600 | `selectedIds` | fn |  |
| 10604 | `matchesTask` | fn |  |
| 10612 | `taskFlag` | fn |  |
| 10620 | `selectableTasks` | fn |  |
| 10623 | `allSelected` | fn |  |
| 10624 | `syncBatchControls` | fn |  |
| 10632 | `render` | fn |  |
| 10703 | `load` | fn |  |
| 10706 | `renderExamples` | fn |  |
| 10720 | `loadAgentInfo` | fn |  |
| 10726 | `fuzzyTaskName` | fn |  |
| 10737 | `discoverySourceLabel` | fn |  |
| 10740 | `renderAutomationDiscovery` | fn |  |
| 10785 | `showAutomationDiscoveryGuide` | fn |  |
| 10795 | `showAutomationDiscovery` | fn |  |
| 10833 | `loadAutomationDiscovery` | fn |  |
| 10847 | `exampleById` | fn |  |
| 10850 | `generateAgentTask` | fn |  |
| 10868 | `finishSafetyReview` | fn |  |
| 10877 | `pollSafetyReview` | fn |  |
| 10892 | `startSafetyReview` | fn |  |
| 10903 | `closePanelModal` | fn |  |
| 10909 | `mountTaskLayer` | fn |  |
| 10913 | `close` | fn |  |
| 10918 | `showAutomationConfirm` | fn |  |
| 10942 | `showAutomationLogs` | fn |  |
| 10980 | `showEditor` | fn |  |
| 11006 | `syncScheduleFields` | fn |  |
| 11022 | `hideEditor` | fn |  |
| 11023 | `saveEditor` | fn |  |
| 11067 | `isScheduledSendTaskUI` | fn |  |
| 11070 | `schedPad2` | fn |  |
| 11071 | `schedLocalSlot` | fn |  |
| 11074 | `schedDefaultOnceAt` | fn |  |
| 11080 | `schedWhenLabel` | fn |  |
| 11091 | `schedConversationLabel` | fn |  |
| 11102 | `schedRequestFromTask` | fn | 任务被复制或改名后，meta.request 里的旧值不能回写到原任务。 |
| 11112 | `hideScheduledSend` | fn |  |
| 11114 | `showScheduledSend` | fn |  |
| 11172 | `whenValue` | fn |  |
| 11180 | `currentRequest` | fn |  |
| 11195 | `syncSummary` | fn |  |
| 11201 | `syncWhen` | fn |  |
| 11208 | `setTarget` | fn |  |
| 11221 | `fitConversationList` | fn | 行数按选项数取 2~6，选项少时不留一堆空行。 |
| 11236 | `renderConversations` | fn |  |
| 11250 | `loadConversations` | fn |  |
| 11271 | `saveScheduledSend` | fn |  |
| 11347 | `mountAutomationModal` | fn |  |
| 11372 | `showCapabilities` | fn |  |
| 11382 | `showExamples` | fn |  |
| 11391 | `syncDraft` | fn |  |
| 11403 | `exportAutomationTasks` | fn |  |
| 11412 | `importIssueLabel` | fn |  |
| 11422 | `showTaskImport` | fn |  |
| 11438 | `selected` | fn |  |
| 11439 | `syncSelection` | fn |  |
| 11456 | `readAutomationImport` | fn |  |
| 11471 | `startPicker` | fn |  |
| 11490 | `filterTasks` | fn |  |
| 11534 | `wbsOfficialEsc` | fn |  |
| 11540 | `wbsOfficialCardHTML` | fn |  |
| 11564 | `wbsOfficialEmpty` | fn |  |
| 11568 | `wbsLoadOfficial` | fn |  |
| 11702 | `isTaskSessionRecordUI` | fn |  |
| 11707 | `canonicalWorkspaceUI` | fn |  |
| 11724 | `sessionCopyAccountLabel` | fn |  |
| 11730 | `renderSessionCopyProgress` | fn |  |
| 11761 | `scheduleSessionCopyProgressPoll` | fn |  |
| 11765 | `pollActiveSessionCopyJob` | fn |  |
| 11784 | `fmtCostInt` | fn |  |
| 11786 | `renderSessionCostCard` | fn |  |
| 11815 | `metric` | fn |  |
| 11836 | `copyCurrentConversation` | fn | 取会话控制器复用本地既有 acFindConversationController（与成本卡同一个「当前会话」口径）。 |
| 11862 | `refreshSessionCost` | fn |  |
| 11899 | `settleCostFetch` | fn |  |
| 11911 | `startSessionCostPolling` | fn |  |
| 11920 | `stopSessionCostPolling` | fn |  |
| 11927 | `buildSessionsPane` | fn |  |
| 12049 | `renderSessionExport` | fn |  |
| 12071 | `renderExportReadFailure` | fn | 有限重试后给出明确出口：重试（重新轮询）/ 放弃（清空进度卡，恢复导出按钮）。 |
| 12086 | `pollSessionExport` | fn |  |
| 12115 | `cloudEls` | fn |  |
| 12127 | `cloudAccountName` | fn |  |
| 12135 | `renderCloudCard` | fn |  |
| 12186 | `checkCloudGhosts` | fn |  |
| 12208 | `runCloudPurge` | fn |  |
| 12237 | `wireCloudCard` | fn |  |
| 12257 | `loadSessionAccounts` | fn | 加载账号下拉（当前账号 + 全部备份账号 + 全部账号） |
| 12290 | `sessSizeFiltered` | fn | 账号总量是**全量口径**，跟筛选无关，所以它只认 sessionsState.totalBytes。 |
| 12304 | `sessMetaText` | fn | A10：每行「时间 · 体积」。体积读不出来的行**不显示**（不写成 0 B 冒充）。 |
| 12312 | `canRefreshSessions` | fn | 有勾选、在批量模式、有弹窗打开、或页面不可见时，一律不做静默刷新。 |
| 12321 | `refreshSessionsSilently` | fn |  |
| 12326 | `clearSessionResults` | fn | 搜索和体积筛选只能从当前账号、当前时间范围派生。切换范围时立即撤下旧行。 |
| 12337 | `loadSessions` | fn |  |
| 12400 | `renderSessions` | fn | 按空间分组渲染：每个空间最多显示 INIT 条 + 展开按钮（每次 +STEP）。 |
| 12416 | `canEditAutoCopy` | fn |  |
| 12420 | `sessSyncButton` | fn | 闭包外的变量在切片里不可见，用外部常量会挂。 |
| 12424 | `autoCopyButton` | fn |  |
| 12506 | `activeAutoCopyCount` | fn |  |
| 12512 | `updateSessFilterSummary` | fn |  |
| 12540 | `updateSessionSummary` | fn |  |
| 12552 | `updateAutoCopyAllButton` | fn |  |
| 12560 | `toggleAutoCopyAll` | fn |  |
| 12583 | `shortWs` | fn |  |
| 12588 | `bindSessEvents` | fn | 会话列表内事件委托 |
| 12644 | `toggleAutoCopyRule` | fn |  |
| 12675 | `updateAutoCopyButtons` | fn |  |
| 12703 | `updateSessCount` | fn |  |
| 12722 | `syncCheckAllBtn` | fn | 全选按钮：根据当前是否全选切换图标（勾选框 空/勾选 两种状态）与文案 |
| 12731 | `fmtHumanTime` | fn | 人性化时间：刚刚 / x 分钟前 / x 小时前 / 昨天 / x 天前 / 日期 |
| 12751 | `setSessBatchBar` | fn | 关闭时恢复。批量按钮行与筛选行共用 toolbar，不再另起一行。 |
| 12770 | `wireSessionsPane` | fn |  |
| 12772 | `filterSessions` | fn |  |
| 13063 | `openCopyModal` | fn | 复制弹窗：选目标账号（复制，非迁移——原会话保留） |
| 13126 | `openAutoCopyConflictModal` | fn | 硬合会产出重复/错序的 tool_call 配对 —— 宁可让用户选一份，也不自动产出坏会话。 |
| 13240 | `openSyncNowModal` | fn | 不切号、不刷新页面；复用后端同一个任务队列，因此进度条 / 暂停 / 继续 三个能力天然连通。 |
| 13281 | `syncForceUi` | fn | 前端先拦一次，与服务端 resolveSyncNowSources 的拦截同源 —— 别等 400 回来才说。 |
| 13331 | `pauseAutoCopy` | fn | 所以这里先提示，下一轮轮询就会拿到 paused 状态。 |
| 13349 | `resumeAutoCopy` | fn | 复制本身幂等（已完成的行按 mapping 判 skipped），重跑等于只搬剩下的。 |
| 13373 | `openDeleteModal` | fn | 否则界面说的和后端删的可能不是一回事。 |
| 13461 | `selectedSessIds` | fn |  |
| 13464 | `showSessModal` | fn |  |
| 13488 | `sessionReadFailed` | fn |  |
| 13496 | `sessionAccountLabel` | fn |  |
| 13503 | `modelMatches` | fn |  |
| 13509 | `modelHost` | fn |  |
| 13512 | `modelVisibleIds` | fn |  |
| 13515 | `resetModelFilter` | fn |  |
| 13521 | `buildModelsPane` | fn |  |
| 13553 | `maskModelKey` | fn | 前端脱敏：与后端 maskApiKey 一致。cell 列表展示短脱敏串，title 同样脱敏；编辑弹窗用明文原值 |
| 13560 | `modelDetailsHtml` | fn |  |
| 13573 | `modelReplacesExisting` | fn |  |
| 13577 | `modelRowHtml` | fn |  |
| 13611 | `loadModels` | fn |  |
| 13635 | `updateModelCounts` | fn |  |
| 13650 | `renderModels` | fn |  |
| 13710 | `updateModelBatchState` | fn |  |
| 13725 | `closeModelOverlays` | fn |  |
| 13732 | `showModelDialog` | fn |  |
| 13762 | `showModelConfirm` | fn |  |
| 13791 | `closeThirdPartyMenu` | fn |  |
| 13797 | `openThirdPartyModels` | fn |  |
| 13922 | `wireModelsPane` | fn |  |
| 13926 | `filterModels` | fn |  |
| 14110 | `findModelBackup` | fn |  |
| 14117 | `openModelEdit` | fn |  |
| 14182 | `gwCtxLabel` | fn |  |
| 14193 | `gwSetModelContext` | fn | 写一个模型的 maxInputTokens；value=0 表示删掉该字段（回落到客户端默认）。 |
| 14215 | `gwCtxInlineEdit` | fn | 提交成功才调用 onCommit；取消 / 非法则原样复位下拉，不写盘。 |
| 14240 | `close` | fn |  |
| 14244 | `commit` | fn |  |
| 14272 | `gwSetAllContexts` | fn | 批量：把同一档位应用到全部已注册条目。 |
| 14296 | `gwCardEl` | fn |  |
| 14297 | `gwDockEl` | fn |  |
| 14298 | `gwEl` | fn |  |
| 14300 | `gwSetDock` | fn | 折叠行 ↔ 大浮层：开 = 每次回到干净初始态（日志与模型面板收起）后刷新；关 = 复位到折叠行。 |
| 14318 | `gwBindDockKey` | fn |  |
| 14332 | `gwBtnEl` | fn |  |
| 14340 | `gwFmtCredits` | fn |  |
| 14345 | `gwFmtRel` | fn |  |
| 14355 | `gwAction` | fn |  |
| 14372 | `gwArm` | fn | 破坏性操作二次确认（armed 双点，替代风格突兀的 window.confirm）。 |
| 14386 | `gwRenderPool` | fn |  |
| 14437 | `gwRender` | fn |  |
| 14546 | `gwFetchPool` | fn |  |
| 14566 | `gwRenderTunnel` | fn |  |
| 14605 | `gwRefresh` | fn |  |
| 14615 | `gwCopyUsage` | fn |  |
| 14627 | `gwToggleLog` | fn |  |
| 14650 | `gwCreditsNum` | fn | 倍率 "x0.05" → 0.05（取不到时给个大值，排序时沉底）。 |
| 14656 | `gwModelBadges` | fn | 一个模型的徽标（思考档位 / 只能思考 / 视觉 / 上下文 / 倍率）。 |
| 14667 | `gwOpenModels` | fn | 打开「注册模型」选择面板：拉可取清单 → 渲染（默认只勾本插件已注册的）。 |
| 14692 | `gwCloseModels` | fn |  |
| 14700 | `gwRenderModels` | fn |  |
| 14803 | `gwOnCtxChange` | fn | 上下文下拉的 change 委托：读值 → 自定义走行内输入 → 写盘。 |
| 14818 | `gwUpdateModelsDiff` | fn | 差异预览：应用后会发生什么。基准 = 面板打开时的勾选快照（所以「只是打开」不算改动）。 |
| 14845 | `gwSyncModelsChecks` | fn | 勾选状态回填到 DOM（工具按钮改完 sel 后调用）。 |
| 14853 | `gwModelsTool` | fn |  |
| 14871 | `gwApplyModels` | fn |  |
| 14890 | `buildGatewayCard` | fn |  |
| 15055 | `setOpen` | fn |  |
| 15152 | `setupFabDrag` | fn |  |
| 15187 | `finishFabDrag` | fn |  |
| 15219 | `isDragging` | method |  |
| 15255 | `closeLoginModal` | fn |  |
| 15264 | `openLoginChoice` | fn |  |
| 15293 | `startSeamlessLogin` | fn |  |
| 15366 | `showEnhanceGroup` | fn | Keep controls mounted: changing groups must not reset edits or repeat setup requests. |
| 15377 | `closeEnhanceDock` | fn |  |
| 15383 | `resetPhraseSelection` | fn |  |
| 15389 | `enhanceRead` | fn |  |
| 15411 | `buildEnhancePane` | fn |  |
| 15597 | `loadDshOps` | fn | dsh-ops 集成：状态 / 一键安装 / 启停 / 卸载（写 mcp.json 与磁盘，重启 WorkBuddy 生效）。 |
| 15732 | `wireUpdatePolicy` | fn | 弹原生确认会静默返回 false，等于按钮永远点不动）。 |
| 15740 | `paint` | fn |  |
| 15749 | `sync` | fn |  |
| 15811 | `wireModelSwitchGuard` | fn |  |
| 15816 | `paint` | fn |  |
| 15820 | `sync` | fn |  |
| 15847 | `wireEnhancePane` | fn |  |
| 15880 | `appearanceSwitch` | fn | Appearance: wallpaper controls depend on takeover; identity and motion do not. |
| 15885 | `readPanelMode` | fn |  |
| 15888 | `panelModeIsDark` | fn |  |
| 15889 | `applyPanelMode` | fn |  |
| 15899 | `wirePanelMode` | fn |  |
| 15906 | `appearanceRange` | fn |  |
| 15910 | `appearanceBackground` | fn |  |
| 15941 | `panelSample` | fn | independent of the active theme. No user data is used for the preview. |
| 15942 | `scene` | fn |  |
| 15957 | `appearanceModes` | fn |  |
| 15974 | `buildThemePane` | fn |  |
| 16015 | `wireThemePane` | fn |  |
| 16016 | `showView` | fn |  |
| 16118 | `resetAppearanceDelete` | fn |  |
| 16127 | `confirmAppearanceDelete` | fn |  |
| 16138 | `syncAppearanceRead` | fn |  |
| 16146 | `syncThemeTakeoverVisibility` | fn |  |
| 16151 | `syncWallpaperCardVisibility` | fn |  |
| 16156 | `loadWallpapers` | fn |  |
| 16159 | `wireWallpaperEditor` | fn |  |
| 16166 | `paint` | fn |  |
| 16181 | `report` | fn |  |
| 16190 | `flush` | fn | Serialize writes: each endpoint reapplies the same client theme. Coalesce drag events per  |
| 16205 | `control` | fn |  |
| 16235 | `readControls` | fn |  |
| 16246 | `wireWallpaperLibrary` | fn |  |
| 16253 | `release` | fn |  |
| 16257 | `title` | fn |  |
| 16271 | `display` | fn |  |
| 16282 | `fetchImage` | fn | Electron file pages need blob URLs. Share the selected thumbnail with the preview and revo |
| 16286 | `fail` | fn |  |
| 16303 | `chooseSource` | fn |  |
| 16312 | `select` | fn |  |
| 16318 | `render` | fn |  |
| 16351 | `run` | fn |  |
| 16362 | `apply` | fn |  |
| 16371 | `addImage` | fn |  |
| 16410 | `showingVideo` | fn |  |
| 16411 | `labelPlayback` | fn |  |
| 16416 | `clearClip` | fn |  |
| 16423 | `unavailable` | fn |  |
| 16431 | `previewVisible` | fn |  |
| 16435 | `previewClip` | fn |  |
| 16453 | `refreshPreview` | fn |  |
| 16481 | `syncPreviewVisibility` | fn |  |
| 16503 | `pickVideo` | fn |  |
| 16558 | `lockPanelHeight` | fn | 面板高度固定为主题页高度：防止切 tab 时高度忽高忽低（首次主题页壁纸渲染后锁定一次） |
| 16578 | `buildPcPane` | fn |  |
| 16611 | `sleepMismatch` | fn |  |
| 16614 | `renderSleepState` | fn |  |
| 16647 | `postSleepMode` | fn |  |
| 16675 | `syncSleepState` | fn |  |
| 16693 | `buildAboutPane` | fn |  |
| 16761 | `wireTelemetrySettings` | fn |  |
| 16765 | `feedback` | fn |  |
| 16771 | `request` | fn |  |
| 16800 | `checkForUpdate` | fn |  |
| 16805 | `current` | fn |  |
| 16806 | `finish` | fn |  |
| 16830 | `notice` | fn |  |
| 16871 | `updateLogTimestamp` | fn |  |
| 16876 | `appendUpdateLog` | fn |  |
| 16889 | `formatDownloadRate` | fn |  |
| 16895 | `formatDownloadEta` | fn |  |
| 16903 | `formatDownloadTransfer` | fn |  |
| 16916 | `formatUpdateFailure` | fn |  |
| 16929 | `startUpdate` | fn | Windows 打开可见安装向导；macOS 等待目标版本的服务就绪。 |
| 16971 | `pollUpdateProgress` | fn |  |
| 16975 | `finish` | fn |  |
| 16987 | `renderRebootUi` | fn |  |
| 17085 | `buildTokenPane` | fn |  |
| 17132 | `setStatus` | fn |  |
| 17136 | `loadConfigured` | fn |  |
| 17143 | `renderModels` | fn |  |
| 17153 | `postJson` | fn |  |
| 17212 | `loadThemes` | fn |  |
| 17219 | `applyTheme` | fn |  |
| 17227 | `themeSelectValue` | fn | 当前主题 id（壁纸切换目标）：segmented 激活项；无则 nebula |
| 17245 | `openWebsite` | method |  |
| 17250 | `unlockDebug` | method |  |
| 17273 | `getItem` | method |  |
| 17274 | `setItem` | method |  |
| 17275 | `removeItem` | method |  |
| 17279 | `nativeAvatarSource` | fn |  |
| 17288 | `updateAvatarPreview` | fn |  |
| 17301 | `restoreAvatarDom` | fn |  |
| 17308 | `syncSidebarAvatar` | fn |  |
| 17341 | `applyAvatar` | fn |  |
| 17374 | `hexOf` | fn | 上传按钮/文件输入位于主题 pane（构建后由 wireThemePane 事件委托处理） |
| 17377 | `mixArr` | fn |  |
| 17378 | `extractPalette` | fn |  |
| 17412 | `imageToTheme` | fn |  |
| 17501 | `syncAskSwitch` | fn |  |
| 17549 | `ndEl` | fn |  |
| 17552 | `ndRefreshCount` | fn |  |
| 17562 | `ndSwitchEl` | fn |  |
| 17567 | `wireNoDisturbPane` | fn | 免打扰开关绑定（wireEnhancePane 调用） |
| 17607 | `bulkNoDisturb` | fn | 批量开/关：串行逐个应用（开需要已弹过确认；关直接执行） |
| 17641 | `setNoDisturb` | fn | 统一开关设置入口：POST daemon → 回写 UI 状态 → 联动 autoApprove observer |
| 17657 | `ndTitle` | fn |  |
| 17664 | `showNoDisturbConfirm` | fn | 挂载到面板容器（.wbs-panel）内并 absolute 覆盖，弹窗居中于面板而不是整个 WorkBuddy 窗口 |
| 17683 | `cleanup` | fn |  |
| 17687 | `onClick` | fn |  |
| 17700 | `syncNoDisturb` | fn | 从 daemon 拉开关状态并同步 UI（含自动点允许 observer 启停） |
| 17707 | `applyNoDisturbState` | fn |  |
| 17799 | `acLogLine` | fn |  |
| 17804 | `acLog` | fn |  |
| 17814 | `acLogR` | fn | 限频日志：同一 key 在窗口内最多打一条（流式 mutation 每帧都打会刷屏） |
| 17823 | `acSessionTitle` | fn |  |
| 17831 | `acMonitorLog` | fn |  |
| 17838 | `acScheduleMonitorLogRender` | fn |  |
| 17848 | `acResetState` | fn |  |
| 17880 | `acShowStatus` | fn |  |
| 17886 | `acHideStatus` | fn |  |
| 17891 | `acStartStatusAnim` | fn |  |
| 17892 | `acStopStatusAnim` | fn |  |
| 17895 | `acWeak` | fn | 弱提示：复用卡片标题右侧的 wbs-ac-status 小字，4s 后自动清除；若状态常驻显示则暂停，提示结束恢复 |
| 17908 | `acNotifyLimit` | fn |  |
| 17929 | `acPickBodyBlock` | fn | 取正文块：内容容器直接子块中排除 widget/推理/元信息折叠，优先最后一段文本内容块（_assistantTextContent/markdown） |
| 17946 | `acHasMarker` | fn | 匹配消息末尾的 [wbs-reply-done]: … 行（渲染不可见）。 |
| 17956 | `acHasCompletionActions` | fn |  |
| 17975 | `acSwitchConversationId` | fn | 读不到就返回空串 —— 不能为了「带上一个 id」把切换本身拖挂。 |
| 17983 | `acHasErrorSignal` | fn |  |
| 17997 | `acLooksTruncated` | fn |  |
| 18005 | `acReplyDecision` | fn |  |
| 18017 | `acIsBusyEl` | fn | 只认「可见 + 未隐藏 + 未禁用」的元素，避免把隐藏残留的停止按钮误判为忙碌 |
| 18033 | `acIsBusy` | fn |  |
| 18038 | `acFindComposer` | fn | 定位输入框：优先 textarea，其次 contenteditable；必须可见 |
| 18046 | `acComposerText` | fn |  |
| 18059 | `acFindSendButton` | fn | 定位发送按钮：最后一个可见、带 send/发送 语义的按钮 |
| 18075 | `acSetValue` | fn | 写入输入框（React 合成事件需 native setter；contenteditable/Slate 用插入文本） |
| 18096 | `acPressEnter` | fn |  |
| 18105 | `acAssistantMsgId` | fn | 用于 baseline 解锁/切换识别——只认官方 ID，绝不回退文本签名（文本变化不得视为新回复） |
| 18115 | `acMsgSignature` | fn | 消息稳定签名：正文规范化文本截断——DOM 虚拟列表重建后签名不变，可稳定判重（judgedMessages 用签名而非节点引用） |
| 18132 | `acUserMsgSnapshot` | fn | 用户消息快照（发送前后对比，作为真实发送证据） |
| 18154 | `acControllerComposerEmpty` | fn |  |
| 18162 | `acSendViaController` | fn | 不依赖输入框 DOM 与 CDP。只有控制器缺失/调用失败时才回退旧发送链。 |
| 18209 | `acSendContinue` | fn | 发送主流程：检测到异常中断先 toast 预告，记录发送前用户消息快照，然后发送固定文案 |
| 18246 | `acDoSend` | fn | CDP 失败才兜底：按钮可用（存在且未禁用）则先写入固定文案再点按钮；最后手段为本地模拟填写+合成 Enter。 |
| 18284 | `acVerifySent` | fn | 仅凭「输入框清空」不算成功（空输入框点发送=没发也清空）；证据缺失则重试，超时按失败汇报。 |
| 18332 | `acUserCancelled` | fn | 该消息是否为「用户主动取消」：内容容器带 cb-user-cancelled-indicator → 不发送继续，仅记日志 |
| 18338 | `acFindConversationController` | fn | WorkBuddy 与 WorkBuddy AI 若采用同一 controller 均走此路径。 |
| 18387 | `acCaptureControllerError` | fn |  |
| 18401 | `acRecordModelRateLimit` | fn |  |
| 18429 | `acControllerSnapshot` | fn |  |
| 18488 | `acControllerCheck` | fn |  |
| 18562 | `acBindController` | fn |  |
| 18595 | `acSettleCheck` | fn | 兜底：feedback 一直未出现（选择器失效）时，消息静默超 AC_IDLE_FALLBACK_MS 也判定一次 |
| 18690 | `acScheduleSettle` | fn |  |
| 18703 | `acActiveConversationId` | fn | 全部取不到返回 ''；绝不回退到任意会话、标题或文本（共享的 getConversationId 有任意会话兜底，本模块不用） |
| 18737 | `acSessionSig` | fn | 取不到返回 '' → 调用方保守跳过判定（绝不回退任意会话/标题/文本） |
| 18745 | `acSnapshot` | fn | 观察快照：最后一条助手消息「行」与内容容器 + 消息总数 |
| 18758 | `acOnMutation` | fn | 计数增加或消息 key 变化 → 解除等待进入新回复流；feedback/文本变化仅在非等待期判定 |
| 18857 | `acStartLegacyMonitor` | fn | 启动监控：优先绑定 ConversationController stores；旧客户端找不到 controller 时才挂 DOM observer。 |
| 18913 | `acStopLegacyMonitor` | fn |  |
| 18934 | `acMultiUpdateStatus` | fn |  |
| 18948 | `acMultiCreateSession` | fn |  |
| 18980 | `acMultiStatusFromResource` | fn |  |
| 18985 | `acMultiHandleSessionResourceUpdate` | fn |  |
| 19013 | `acMultiReconcileSidebar` | fn |  |
| 19023 | `panelScenery` | fn |  |
| 19030 | `mountSwitchPreferences` | fn | The footer stays put. Move the original controls once, retaining their handlers and fold p |
| 19053 | `close` | fn |  |
| 19061 | `lock` | fn |  |
| 19095 | `mountAccountDashboard` | fn | account button: no alternate API path, confirmation timer or health policy. |
| 19099 | `block` | fn |  |
| 19106 | `button` | fn |  |
| 19109 | `text` | fn |  |
| 19110 | `html` | fn |  |
| 19145 | `name` | fn |  |
| 19146 | `amount` | fn |  |
| 19147 | `label` | fn |  |
| 19152 | `value` | fn |  |
| 19153 | `balance` | fn |  |
| 19154 | `usage` | fn |  |
| 19158 | `activity` | fn |  |
| 19171 | `analyze` | fn | Unknown dates and expired segments never count as future allocations. |
| 19200 | `due` | fn |  |
| 19210 | `monogram` | fn |  |
| 19215 | `avatar` | fn |  |
| 19221 | `paintQuick` | fn |  |
| 19243 | `paintLedger` | fn |  |
| 19272 | `visibleCards` | fn |  |
| 19277 | `paint` | fn |  |
| 19337 | `reset` | fn |  |
| 19338 | `schedule` | fn |  |
| 19395 | `spaceText` | fn |  |
| 19396 | `localizeStorage` | fn |  |
| 19400 | `spaceMatches` | fn |  |
| 19407 | `spaceFocus` | fn |  |
| 19412 | `spaceNum` | fn |  |
| 19417 | `spaceShare` | fn |  |
| 19425 | `spaceTimeText` | fn |  |
| 19429 | `pad` | fn |  |
| 19433 | `spaceBaseName` | fn |  |
| 19438 | `spaceScanEls` | fn |  |
| 19455 | `setSpaceScanBox` | fn | state: '' 跑动中 / 'ok' / 'err' / 'paused'，与 .wbs-sess-progress 的修饰类一致。 |
| 19490 | `hideSpaceScanBox` | fn |  |
| 19503 | `stopSpacePolling` | fn |  |
| 19507 | `spaceJobSub` | fn |  |
| 19515 | `renderSpaceJob` | fn |  |
| 19535 | `spaceRowHtml` | fn |  |
| 19546 | `spaceRestRow` | fn |  |
| 19554 | `renderSpaceEmpty` | fn |  |
| 19573 | `spaceConvLabel` | fn | 标题只在会话库里，扫描器已透传到 space.conversations，这里把它提为主标签、路径降为副标签。 |
| 19581 | `spaceSubText` | fn |  |
| 19600 | `spaceSortOf` | fn |  |
| 19608 | `spaceSortClick` | fn | 第一下 = 从大到小 / 从多到少（用户要的默认），再点同一列才反过来；换一列 = 新列重新从大到小。 |
| 19616 | `spaceSortName` | fn |  |
| 19623 | `spaceSortList` | fn | 原地排序会让「默认顺序」在第二次渲染时已经无从恢复。 |
| 19644 | `spaceSortHeadHtml` | fn | 文案保持中文原文，交给 i18n 扫描器整句替换（两条 tooltip 必须整句入词典，否则会被撕成中英混合）。 |
| 19662 | `spaceSortRender` | fn | 用最近一次结果重渲染。数据没变、只是顺序变了 —— 不打 daemon、也不重新扫描。 |
| 19669 | `onSpaceSortClick` | fn | 所以每次重渲染都不需要重新绑事件。 |
| 19703 | `renderSpaceResult` | fn |  |
| 19854 | `sharedHint` | fn | 共享项是 dataRoot 的直接子项，给几个高频的补一句人话解释，其余留空。 |
| 19872 | `scheduleSpacePoll` | fn |  |
| 19880 | `spaceReadError` | fn |  |
| 19889 | `pollSpaceScan` | fn |  |
| 19922 | `startSpaceScan` | fn |  |
| 19945 | `cancelSpaceScan` | fn |  |
| 19964 | `refreshSpaceScan` | fn | 进入空间页：正在跑就接管进度，否则用缓存结果秒出；没有缓存才提示扫描。 |
| 19996 | `buildSpacesPane` | fn |  |
| 20054 | `sessionDirtyResourceRecords` | fn |  |
| 20065 | `bindSessionDirtyMonitor` | fn |  |
| 20097 | `acMultiBindSessionResource` | fn |  |
| 20110 | `acMultiUnbindSessionResource` | fn |  |
| 20119 | `acMultiSchedule` | fn |  |
| 20128 | `acMultiSend` | fn |  |
| 20171 | `acMultiCheckSession` | fn |  |
| 20270 | `acMultiBindController` | fn |  |
| 20321 | `acMultiFinishSession` | fn |  |
| 20330 | `acMultiDetachController` | fn |  |
| 20339 | `acMultiProbeSidebarApproval` | fn |  |
| 20396 | `acPendingItemSessionId` | fn | 解析侧栏待确认 .conversation-item → 官方会话 id（title 匹配 acMulti.sessions，key 需稳定 id） |
| 20419 | `acCdpClick` | fn |  |
| 20427 | `acAutoApproveClickItem` | fn |  |
| 20446 | `acAutoApproveItemByTitle` | fn |  |
| 20458 | `acAutoApprovePendingOnce` | fn |  |
| 20596 | `acAutoApproveReleaseStale` | fn | 不依赖易滞留的 session.status（sidebar 途径可能残留 awaiting-approval）。只有仍待确认的会话才保留 episodes。 |
| 20641 | `acAutoApproveFastStart` | fn |  |
| 20651 | `acAutoApproveFastStop` | fn |  |
| 20655 | `acMultiDiscover` | fn |  |
| 20691 | `acStartMultiMonitor` | fn |  |
| 20710 | `acStopMultiMonitor` | fn |  |
| 20728 | `acStartMonitor` | fn |  |
| 20733 | `acStopMonitor` | fn |  |
| 20739 | `acRenderLog` | fn | 把已累积日志渲染进开发者工具卡片（buildEnhancePane 重建后恢复显示） |
| 20750 | `acMonitorStatusLabel` | fn |  |
| 20759 | `acMonitorSafeDetail` | fn |  |
| 20771 | `acRenderMonitorLogModal` | fn |  |
| 20823 | `wireAutoContinuePane` | fn |  |
| 20856 | `wireSessionControls` | fn | 会话模块控件绑定：暂存提示词/消息索引/快捷短语开关 + 快捷短语列表。面板每次打开重建时重绑。 |
| 20870 | `paintMdOptions` | fn |  |
| 21013 | `syncAutoContinue` | fn |  |
| 21017 | `applyAutoContinueState` | fn |  |
| 21030 | `syncAutoContinueMonitor` | fn | 按 daemon 状态启动/停止监控（注入后、增强页构建时、开关切换时都会调用） |
| 21040 | `ensureAutoContinueMonitor` | fn | 注入后无条件检查一次开关状态（不依赖打开增强页），根除"开关开着但监控没跑" |
| 21046 | `acCheckPromptOnOpen` | fn | 每次打开面板时校验：开关开着但本地自定义指令块已丢失（外部重写/误删）→ 请求 daemon 补写（不弹 toast） |
| 21080 | `startNoDisturbAutoApprove` | fn | —— 弹窗自动点允许（兜底，默认关）—— |
| 21098 | `stopNoDisturbAutoApprove` | fn |  |
| 21103 | `scheduleNdScan` | fn |  |
| 21107 | `ndQueueScanRoot` | fn |  |
| 21127 | `ndVisible` | fn | background cards are intentionally allowed through the structured gate. |
| 21149 | `ndNormalizeLabel` | fn |  |
| 21153 | `ndIsDecisionGroup` | fn | 容器是否构成「允许+拒绝」决策组：含 ≥2 个按钮，且其中一个是精确 once 允许选项 |
| 21161 | `ndClassifyApprovalCandidate` | fn |  |
| 21172 | `ndSessionIdForNode` | fn |  |
| 21178 | `ndApprovalContext` | fn |  |
| 21214 | `scanNoDisturbApproval` | fn |  |
| 21244 | `toNdAudit` | fn |  |
| 21255 | `isSessionBusy` | fn | 因此这里只保留兼容旧版 DOM 的最后降级分支。 |
| 21287 | `discoverSleepSessionBusy` | fn |  |
| 21318 | `isAnySessionBusy` | fn |  |
| 21332 | `startUntilDoneCheck` | fn |  |
| 21345 | `stopUntilDoneCheck` | fn |  |
| 21353 | `fmtDateTime` | fn | 渲染账号列表 |
| 21360 | `fmtDateTimeSeconds` | fn |  |
| 21367 | `fmtCredits` | fn |  |
| 21374 | `fmtCreditExpiry` | fn |  |
| 21387 | `creditTip` | fn |  |
| 21399 | `creditBarHtml` | fn |  |
| 21416 | `todayUsageHtml` | fn |  |
| 21424 | `accountStatusTagsHtml` | fn |  |
| 21429 | `checkinBadgeHtml` | fn |  |
| 21438 | `healthBadgeHtml` | fn | 而 title 不参与 i18n 文本节点走查，不用为它造一个带占位符的词条。 |
| 21454 | `modelRateLimitTip` | fn |  |
| 21463 | `modelRateLimitBadgeHtml` | fn |  |
| 21475 | `modelRateLimitPopoverHtml` | fn |  |
| 21492 | `modelRateLimitSummaryPopoverHtml` | fn |  |
| 21514 | `accountActivityDetailHtml` | fn |  |
| 21531 | `paintAccountDetailActivity` | fn |  |
| 21536 | `creditDetailHtml` | fn |  |
| 21540 | `creditBlockHtml` | fn |  |
| 21561 | `creditExpiryHint` | fn |  |
| 21574 | `nearestCreditExpiry` | fn |  |
| 21586 | `sortAccountsByCreditExpiry` | fn |  |
| 21606 | `reorderAccountCards` | fn |  |
| 21619 | `mergeAccountSnapshot` | fn |  |
| 21645 | `dailyProgressLabel` | fn |  |
| 21671 | `dailyRingsSvg` | fn |  |
| 21678 | `dailyRingsHtml` | fn |  |
| 21687 | `formatDailyTravelCountdown` | fn |  |
| 21698 | `dailyTravelCountdownText` | fn |  |
| 21704 | `dailyCatDetail` | fn |  |
| 21723 | `formatGrowthTaskDeadline` | fn |  |
| 21731 | `sortGrowthTasks` | fn |  |
| 21749 | `growthTaskActions` | fn |  |
| 21754 | `ensureGrowthTaskActions` | fn | 动作表只取一次（静态、零网络代价；失败时静默降级为「全部走官网」而不是报错打断面板）。 |
| 21766 | `growthAutoOf` | fn |  |
| 21770 | `growthAutoActionFor` | fn |  |
| 21779 | `startGrowthAuto` | fn |  |
| 21807 | `pollGrowthAuto` | fn |  |
| 21847 | `stopGrowthAutoPoll` | fn |  |
| 21855 | `ensureGrowthAutoStatus` | fn | daemon 侧保留作业态，所以问一次就能接上）。 |
| 21869 | `growthTaskRewardHtml` | fn |  |
| 21881 | `dailyProgressPopoverHtml` | fn |  |
| 22025 | `updateDailyProgressCells` | fn |  |
| 22049 | `refreshDailyProgressAccount` | fn |  |
| 22077 | `fetchDailyProgressForAccounts` | fn |  |
| 22104 | `accountCardLayoutKey` | fn |  |
| 22124 | `fmtBytes` | fn |  |
| 22134 | `fmtDuration` | fn |  |
| 22143 | `autoCopyTotalFailed` | fn |  |
| 22154 | `autoCopyConflictCounts` | fn | 是两回事，标题必须分开，否则用户看不出「要不要自己动手」这个关键差别。 |
| 22160 | `autoCopyConflictTitle` | fn |  |
| 22166 | `autoCopyConflictDetail` | fn |  |
| 22176 | `autoCopyMetricText` | fn | 片段各自是独立词条（值带尾随空格），拼进整句时不会被短词条撕成中英混合。 |
| 22198 | `shouldShowAutoCopy` | fn | 30 分钟后回收），面板就应当显示它并提供「继续同步」。 |
| 22204 | `autoCopyProgressEls` | fn |  |
| 22217 | `hideAutoCopyProgress` | fn |  |
| 22224 | `renderAutoCopyProgress` | fn | 保证 15/22 这样的比例在任何时刻含义都一致。 |
| 22329 | `scheduleAutoCopyHide` | fn |  |
| 22342 | `watchAutoCopyProgress` | fn | 观察当前活跃的复制任务。可在任何时刻重复调用（切号、打开面板、注入完成）。 |
| 22409 | `pollAutoCopyJob` | fn |  |
| 22416 | `tokenState` | fn | token 过期状态：< 7 天 / 已过期 -> 红字高亮 |
| 22428 | `cancelAccountAction` | fn |  |
| 22442 | `confirmAccountAction` | fn |  |
| 22453 | `render` | fn |  |
| 22599 | `maskAccountName` | fn |  |
| 22607 | `maskAccountId` | fn |  |
| 22618 | `applyAccountMask` | fn | 眼睛按钮 + 卡片文本联动：恢复上次选择，点击切换脱敏/明文 |
| 22645 | `toggleAccountMask` | fn |  |
| 22654 | `dailyOverview` | fn | 汇总只读已加载的账号状态；缺失/跨日的热力图不能计作已完成或未完成。 |
| 22664 | `paintDailyOverview` | fn |  |
| 22686 | `mountDailyOverview` | fn |  |
| 22699 | `stopIdentityCheck` | fn |  |
| 22708 | `identityView` | fn |  |
| 22733 | `identityMarkup` | fn |  |
| 22740 | `paintAccountIdentity` | fn |  |
| 22758 | `applyIdentity` | fn |  |
| 22787 | `checkIdentity` | fn |  |
| 22811 | `showAccountStatus` | fn |  |
| 22839 | `resumeIdentityCheck` | fn |  |
| 22851 | `refresh` | fn |  |
| 22892 | `updateAccountSummary` | fn |  |
| 22917 | `rotationToday` | fn |  |
| 22922 | `closeRotationNotice` | fn |  |
| 22933 | `showRotationNotice` | fn |  |
| 22959 | `place` | fn |  |
| 23015 | `formatRotationEta` | fn |  |
| 23024 | `formatRotationDuration` | fn |  |
| 23035 | `checkCreditRotationAfterSession` | fn |  |
| 23037 | `run` | fn |  |
| 23059 | `updateCheckinCells` | fn |  |
| 23149 | `fetchActivityForAccounts` | fn |  |
| 23158 | `worker` | fn |  |
| 23211 | `requestCredit` | fn |  |
| 23237 | `updateCreditSummaryFromAccounts` | fn |  |
| 23246 | `refreshCreditForAccount` | fn |  |
| 23278 | `fetchCreditsForAccounts` | fn | 积分查询按 200ms 节奏发起，允许请求重叠，避免前一个账号的慢接口阻塞后续账号。 |
| 23283 | `settleBatch` | fn |  |
| 23293 | `queryAccount` | fn |  |
| 23347 | `updateCreditCell` | fn |  |
| 23393 | `updateDebugPanel` | fn |  |
| 23413 | `onDebugKey` | fn |  |
| 23422 | `markHealthGeneration` | fn |  |
| 23431 | `isHealthStopControl` | fn |  |
| 23436 | `isHealthSendControl` | fn |  |
| 23613 | `mdqvT` | fn | 去重不用数组：直接在 tab 元素上打 __wbsAdoptSkip（随元素移除自动回收） |
| 23615 | `mdqvReadEnabled` | fn |  |
| 23618 | `mdqvWriteEnabled` | fn |  |
| 23621 | `mdqvReadAdopt` | fn |  |
| 23624 | `mdqvWriteAdopt` | fn |  |
| 23629 | `mdqvFindPathByName` | fn | 用产物文件名在页面里反查绝对路径（正文产物卡 / 产物面板条目都带 data-dir）。 |
| 23650 | `mdqvAdoptTick` | fn | 成本：一次 querySelector 实测 0.02 ms 级，600 ms 一次 ⇒ 可忽略。 |
| 23670 | `mdqvAdoptStart` | fn |  |
| 23684 | `mdqvFileUrl` | fn | 不编码会因空格/中文导致 fetch 失败；整体 encodeURI 又会把已有的 % 二次编码。 |
| 23696 | `mdqvNormPath` | fn | 「未编码绝对路径」，否则会拼出 file:///file:///… 或中文二次编码。 |
| 23708 | `mdqvShortPath` | fn | 完整路径仍放在 title 里可悬停查看。 |
| 23719 | `mdqvRootRect` | fn | 面板要贴住的区域：整个应用的可见区（#root），拿不到就退回 window。 |
| 23727 | `mdqvDefaultWidth` | fn | 默认宽度：对齐官方文档视图的观感（约内容区 1/3），并夹到可用范围。 |
| 23735 | `mdqvReadWidth` | fn |  |
| 23742 | `mdqvWriteWidth` | fn |  |
| 23755 | `mdqvPlace` | fn |  |
| 23766 | `mdqvDetachShellGuard` | fn |  |
| 23772 | `mdqvReapply` | fn | 重算并写回让位量。观察者与窗口 resize 都走这里。 |
| 23795 | `mdqvAttachShellGuard` | fn | 1936 ⇄ 2296 之间跳（连带把对话区右边缘推过我的面板左边缘）。两个节点都守。 |
| 23811 | `mdqvApplyShift` | fn | 对话区会滑到面板底下。用父容器当前宽度反推，两种状态都自洽。 |
| 23840 | `mdqvRestoreShift` | fn |  |
| 23872 | `wbsHlClass` | fn |  |
| 23881 | `wbsHighlight` | fn | 高亮入口：返回**已转义**的 HTML 片段。 |
| 23914 | `wbsSafeImg` | fn | 其余属性一律丢弃 —— 防止 md 里塞 onerror 之类的注入面。 |
| 23925 | `mdqvInline` | fn | &amp; 当 URL 二次转义」这类双重转义（URL 进属性位一律走 escAttr）。 |
| 23966 | `mdqvRender` | fn | 分隔线 / 行内语法。**刻意不做**数学与 mermaid —— 遇到就给一行提示，不静默丢内容。 |
| 23970 | `flushPara` | fn |  |
| 23975 | `flushQuote` | fn |  |
| 23980 | `flushList` | fn |  |
| 23985 | `flushAll` | fn |  |
| 23986 | `warn` | fn |  |
| 23987 | `closeFence` | fn |  |
| 24001 | `cellsOf` | fn |  |
| 24007 | `alignsOf` | fn |  |
| 24105 | `mdqvCopyText` | fn | 复制文本（面板内代码块的「复制」用；不依赖 mdqvOpen 内的 flash）。 |
| 24133 | `mdqvBindCodeCopy` | fn | 给代码块顶栏的「复制」按钮接线（面板内走真实监听器；导出的离线页走内联脚本）。 |
| 24148 | `mdqvClose` | fn |  |
| 24163 | `mdqvOpen` | fn |  |
| 24371 | `mdqvStandalone` | fn | 跟随系统深色偏好。样式刻意不复用注入页那份（那份依赖 --wb-* 变量，外部没有）。 |
| 24430 | `mdqvInstall` | fn |  |
| 24465 | `registerBuild` | fn |  |
| 24489 | `wbsTapAdClose` | fn |  |
| 24507 | `startSidebarAdGuard` | fn |  |
| 24517 | `hideHost` | fn |  |
| 24524 | `releaseHost` | fn |  |
| 24532 | `scan` | fn |  |
| 24561 | `onAdGuardVisible` | fn | 窗口重新可见时立刻扫一次：后台被节流期间冒出来的广告不该再等 1.5 秒。 |
| 24574 | `stop` | method |  |
| 24603 | `modelSwitchGuardHost` | fn |  |
| 24608 | `modelSwitchGuardMessage` | fn |  |
| 24620 | `modelSwitchGuardNotify` | fn |  |
| 24635 | `pollModelSwitchGuard` | fn |  |
| 24650 | `startModelSwitchGuard` | fn |  |
| 24662 | `stop` | method |  |
| 24678 | `start` | fn |  |
| 24691 | `destroyWidget` | fn |  |
| 24717 | `readPerfMode` | fn |  |
| 24720 | `applyPerfMode` | fn |  |
| 24745 | `initTitleTips` | fn | 滚动/切页/关面板立即收起。 |
| 24759 | `label` | fn |  |
| 24762 | `skip` | fn |  |
| 24770 | `textOf` | fn |  |
| 24774 | `place` | fn |  |
| 24788 | `show` | fn |  |
| 24807 | `hide` | fn |  |
| 24820 | `target` | fn |  |
| 24826 | `onOver` | fn |  |
| 24833 | `onOut` | fn |  |
| 24840 | `onKey` | fn |  |
| 24841 | `onScroll` | fn |  |
| 27049 | `refresh` | method |  |
| 27051 | `getLanguage` | method |  |
| 27052 | `setLanguage` | method |  |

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

## scripts/lib.js  （2911 行 / 152 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 64 | `isWbEncryptedEnvelope` | fn |  |
| 68 | `wdCompatContainsEncryptedFields` | fn |  |
| 76 | `wdCompatText` | fn | 信封字段的展示兜底：取钥不可用时显示占位而非整段密文/[object Object]。 |
| 82 | `wdCompatAuthToken` | fn | 只返回可直接用于 HTTP 的明文 token；信封不可用时返回空字符串。 |
| 88 | `wdCompatHasAuthCredential` | fn |  |
| 94 | `wdCompatLog` | fn |  |
| 101 | `wdCompatConfiguredExe` | fn | 校验的主程序路径；只在 Node/daemon 侧读取，注入到 renderer 的 compat 脚本不会触发。 |
| 123 | `wdCompatVersionedExeCandidates` | fn |  |
| 143 | `wdCompatWindowsExeCandidates` | fn |  |
| 168 | `wdCompatExeCandidates` | fn |  |
| 191 | `wdCompatStaticKey` | fn |  |
| 219 | `wdCompatEnvelopeAAD` | fn | AAD 构造抽出来供加密复用：写入时必须与打开时的 AAD 完全一致，否则客户端解不开。 |
| 221 | `lp` | const |  |
| 222 | `u32` | const |  |
| 229 | `wdCompatOpenEnvelope` | fn |  |
| 237 | `wdCompatDecryptAuthJson` | fn | 原地解密 JSON 中的全部 $wbEncrypted 信封字段；失败字段保留原值，不抛错。 |
| 239 | `walk` | const |  |
| 261 | `wdCompatEncryptAuthJson` | fn | 按原备份的字段信封加密刷新结果；密钥或模板不可用时拒绝写入，绝不降级明文。 |
| 266 | `inspect` | const |  |
| 276 | `seal` | const |  |
| 287 | `walk` | const |  |
| 306 | `samePath` | fn | ===================== [wd-compat] 适配层结束 ===================== |
| 310 | `isLegacyDataDir` | fn |  |
| 336 | `officialAuthDir` | fn | 官方 5.13+ 认证存储目录：<profile.dataRoot>/auth（固定取本 profile 的 dataRoot，避免环境变量串到兄弟端）。 |
| 342 | `authMirrorPath` | fn | 官方 5.13+ 同名片镜像路径；显式 WBSWITCH_AUTH_FILE 时不做镜像映射。 |
| 352 | `authMirrorTargets` | fn | 只返回**目录已存在**的镜像路径，绝不凭空创建客户端没有的目录。 |
| 364 | `authStoragePaths` | fn | 同一登录态在扩展锚点与已存在的官方镜像目录中的全部副本路径（写文件/退出标记时成对覆盖）。 |
| 366 | `add` | const |  |
| 381 | `setWorkBuddyAuthMode` | fn |  |
| 388 | `getWorkBuddyAuthMode` | fn |  |
| 392 | `clientAuthFiles` | fn |  |
| 399 | `activeAuthFileName` | fn |  |
| 404 | `isInactiveAuthName` | fn | 与当前启动模式不符的另一份官方固定登录文件（普通模式下的 -dev.info，或 dev 模式下的普通 .info）。 |
| 409 | `isInactiveAuthAccount` | fn |  |
| 425 | `primaryAuthFile` | fn |  |
| 440 | `isPrimaryAuthLoggedOut` | fn |  |
| 455 | `prepareCliAuth` | fn |  |
| 484 | `authDir` | fn |  |
| 488 | `safeAuthFileName` | fn |  |
| 494 | `normalizeAuthDomain` | fn |  |
| 505 | `tokenIssuerOrigin` | fn |  |
| 517 | `allowedAuthOrigins` | fn |  |
| 533 | `authRecordFromJson` | fn |  |
| 567 | `parseAuthFile` | fn |  |
| 578 | `parseAuthJson` | fn |  |
| 587 | `normalizeAccountImportJson` | fn |  |
| 610 | `listAuthRecords` | fn |  |
| 622 | `addDir` | const |  |
| 649 | `resolveCurrentAuth` | fn |  |
| 671 | `currentAuthFile` | fn |  |
| 675 | `resolveLogoutAuth` | fn |  |
| 704 | `defaultDataDir` | fn |  |
| 711 | `accountsDir` | fn |  |
| 714 | `metaFile` | fn |  |
| 718 | `workbuddyModelsFile` | fn |  |
| 722 | `isManagedProfileDataDir` | fn |  |
| 728 | `migrateLegacyModelBackups` | fn |  |
| 755 | `modelBackupsDir` | fn |  |
| 763 | `maskApiKey` | fn |  |
| 774 | `sanitizeModel` | fn | 模型列表摘要。默认脱敏 apiKey；UI 需要明文展示（模型页 cell / 编辑弹窗）时传 { revealKey: true }。 |
| 789 | `checkinDisplayValue` | fn |  |
| 800 | `modelsFilePrefersObject` | fn | 按「这个文件属于哪个 profile」决定形态，读和写共用同一判据。 |
| 810 | `buildModelsFileDoc` | fn | CodeBuddy 侧即使原文件是裸数组，也要输出成对象形态 —— 否则客户端的迁移永远不生效。 |
| 836 | `normalizeModelsFileFormat` | fn |  |
| 850 | `readModelsFile` | fn |  |
| 880 | `writeModelsFile` | fn |  |
| 893 | `modelBackupPath` | fn |  |
| 899 | `readModelBackup` | fn |  |
| 910 | `listModelBackups` | fn |  |
| 938 | `listOfficialModels` | fn |  |
| 943 | `readOfficialModel` | fn |  |
| 952 | `deleteOfficialModels` | fn |  |
| 964 | `backupOfficialModel` | fn |  |
| 978 | `writeModelBackup` | fn |  |
| 987 | `copyModelBackup` | fn |  |
| 998 | `editModelBackup` | fn |  |
| 1017 | `deleteModelBackups` | fn |  |
| 1040 | `enableModelBackup` | fn |  |
| 1060 | `modelImportName` | fn |  |
| 1064 | `importModels` | fn |  |
| 1083 | `readMeta` | fn |  |
| 1095 | `writeMeta` | fn |  |
| 1105 | `canonicalWorkspace` | fn | 使用稳定路径键，不要求路径当前存在（空间可能已被移动或卸载）。 |
| 1117 | `ensureAutoCopyMeta` | fn |  |
| 1184 | `readAutoCopyConfig` | fn |  |
| 1206 | `autoCopyRuleKey` | fn |  |
| 1210 | `getAutoCopyRules` | fn |  |
| 1238 | `dedupeAutoCopySessionRows` | fn | row (the SQL callers order newest activity first) for plans and UI counts. |
| 1253 | `setAutoCopyAllSessions` | fn |  |
| 1261 | `isAutoCopySessionSelected` | fn |  |
| 1271 | `setAutoCopyRule` | fn |  |
| 1314 | `addLineageMember` | fn |  |
| 1321 | `getAutoCopySession` | fn |  |
| 1331 | `getAutoCopySessionMembers` | fn | the copier repair stale mappings without creating another row. |
| 1352 | `getAutoCopySessionMemberRecords` | fn | not only the account that happened to be active during the switch. |
| 1373 | `selectLatestAutoCopyMember` | fn | files.  Ties are resolved by member order so repeated switches stay stable. |
| 1388 | `ensureAutoCopySessions` | fn |  |
| 1412 | `ensureAutoCopySession` | fn |  |
| 1435 | `collectAutoCopyDuplicates` | fn |  |
| 1452 | `normalizeAutoCopyLineages` | fn |  |
| 1481 | `mergeAutoCopyLineages` | fn |  |
| 1536 | `addAutoCopySessionMember` | fn |  |
| 1558 | `removeAutoCopySessionMember` | fn | intentionally leaves the lineage and other account members intact. |
| 1593 | `pickArchivedCrossAccountTargets` | fn | 「同 lineage 且主账号那份确为 archived」的前置筛选在 daemon 侧 collectArchivedCopyState 完成。 |
| 1664 | `moveAutoCopySession` | fn |  |
| 1683 | `removeAutoCopySession` | fn |  |
| 1724 | `collectLineageMembersForDelete` | fn | 返回 [{ uid, id, lineageId }]；uid 可能为空（脏索引），id 必有值。 |
| 1739 | `addLink` | const |  |
| 1810 | `isAutoCopySuppressed` | fn |  |
| 1821 | `getSuppressedLineagesForTarget` | fn | 避免逐行读 meta。 |
| 1836 | `isAutoCopySuppressedForTarget` | fn | 便捷写法：自己读一次 meta。调用方已经有 config 时用 isAutoCopySuppressed(config, ...) 更省。 |
| 1843 | `setAutoCopySuppression` | fn |  |
| 1860 | `clearAutoCopySuppression` | fn |  |
| 1873 | `clearLineageSuppressions` | fn |  |
| 1909 | `resolveSessionDeletePlan` | fn |  |
| 1922 | `buildLocal` | const |  |
| 1938 | `buildCascade` | const |  |
| 1966 | `removeAutoCopyAccount` | fn |  |
| 1990 | `resolveMappingLineage` | fn |  |
| 2001 | `getAutoCopyMapping` | fn | while all persisted keys use lineageId + targetUid. |
| 2007 | `setAutoCopyMapping` | fn |  |
| 2019 | `deleteAutoCopyMapping` | fn |  |
| 2037 | `getAutoCopyLineageSyncedAt` | fn |  |
| 2056 | `setAutoCopyLineageSyncedAt` | fn |  |
| 2073 | `getAutoCopyJudge` | fn |  |
| 2077 | `setAutoCopyJudge` | fn |  |
| 2088 | `logFile` | fn |  |
| 2091 | `backupPath` | fn |  |
| 2096 | `retireLogoutMarker` | fn | WorkBuddy ignores auth files while .logged-out exists; retire markers in every known auth  |
| 2129 | `writeLogoutMarker` | fn | 写入 .logged-out 退出标记：5.13+ 官方客户端即使看到残留 .info 也会因标记忽略登录态。 |
| 2153 | `migrateLegacyDataDir` | fn |  |
| 2198 | `ensureDirs` | fn |  |
| 2209 | `readAuthFile` | fn | 读取登录信息文件并抽取账号关键字段（不返回令牌内容） |
| 2222 | `updateMeta` | fn | 残留 lastLogin 标记，也不得覆盖切换路径建立的绑定关系。 |
| 2247 | `backupAuthFile` | fn |  |
| 2268 | `backupCurrent` | fn | （真实事故：s 账号备份曾被 2026-08-21 存档覆盖成 8-19 的 token）。 |
| 2287 | `resolveAuthTarget` | fn |  |
| 2293 | `sameChannel` | const |  |
| 2334 | `getAccountOrder` | fn | 账号展示顺序保存在 profile 元数据中，不改写登录备份格式。0 表示未排序，排在末尾。 |
| 2338 | `setAccountOrder` | fn |  |
| 2358 | `setAccountNote` | fn | 备注仅写入当前 profile 的元数据，保留认证备份和其他账号设置。 |
| 2370 | `listAccounts` | fn | 列出所有已备份账号（直接读备份文件提取展示字段，按最近刷新时间倒序） |
| 2429 | `deleteAuthFilesForUid` | fn | 的根因：删除只清了 backups 目录，auth 目录里残留的存档会在下一次扫描时复活账号。 |
| 2466 | `deleteAccount` | fn | 永久删除某个账号的备份文件（不影响当前登录） |
| 2529 | `syncOfficialAuthFromSource` | fn |  |
| 2587 | `tmpQ` | const |  |
| 2610 | `authCredentialFacts` | fn | 解析 auth 原始字节的凭证时效（只读，不修改入参的磁盘内容）。 |
| 2628 | `authCredentialNewer` | fn | a 是否严格比 b 新（任一时效字段更大即视为更新）。 |
| 2637 | `officialAuthStorePath` | fn | 计算官方认证存储路径：<WORKBUDDY_CONFIG_DIR 或 dataRoot>/auth/<basename>；与真相源同路径时返回 null。 |
| 2649 | `writeRelaunchAuthFromBackup` | fn |  |
| 2695 | `syncAuthMirrorCopies` | fn | 把已写入的主登录文件同步到其它**目录已存在**的登录副本（绝不新建客户端没有的目录）。 |
| 2710 | `switchTo` | fn |  |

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

合计 **2368** 个函数。
