# 代码索引（自动生成，勿手改）

> 由 `.wd-analysis/gen-code-index.js` 生成 · 2026-12-31 08:06:47
> 用途：定位大文件里的函数，**替代「grep 整个文件」**（索引按需读，不常驻上下文）。
> 查法：`node .wd-analysis/gen-code-index.js --grep <关键词>`

## scripts/daemon.js  （22851 行 / 770 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 67 | `resolveDaemonPrivilege` | fn |  |
| 329 | `readAutomationsTolerant` | fn |  |
| 404 | `dshOpsFindNodeExe` | fn | 探测 WorkBuddy 自带的 node（mcp.json 里 dsh-ops 条目需要绝对路径）。 |
| 417 | `dshOpsInspectDir` | fn | 读某目录下的部署状态（不抛异常）。 |
| 437 | `dshOpsReadMcp` | fn | 读 mcp.json（严格：存在但损坏时抛错，绝不覆盖用户配置）。 |
| 447 | `dshOpsStatus` | fn | 综合状态：安装 / 注册 / 启用。 |
| 476 | `dshOpsHttpGet` | fn | 下载（跟随重定向，120s 超时，200MB 上限）。 |
| 504 | `dshOpsUntar` | fn | 最小 tar 解析（npm tarball 为 ustar；只取普通文件，其余跳过）。 |
| 525 | `dshOpsVerifyIntegrity` | fn | sha512 完整性校验（integrity 形如 sha512-<base64>）。 |
| 533 | `dshOpsRegister` | fn | 把 dir 写成 mcp.json 的 dsh-ops 一条（幂等，保留既有 disabled 状态；顺手清 0.3.0 残留的 fastctx）。 |
| 547 | `dshOpsInstall` | fn | 安装：复用已有部署优先；否则从 npm 下载并校验后落盘。 |
| 604 | `dshOpsToggle` | fn | 启用 / 停用（只改 mcp.json 两条的 disabled）。 |
| 615 | `dshOpsUninstall` | fn | 从 mcp.json 注销；purge=true 时另删 WorkDaddy 自己装的目录（有 manifest 才删）。 |
| 1023 | `persistScheduleLedger` | fn |  |
| 1033 | `noteScheduleSlot` | fn | 槽位命中时登记「这一刻本该发生一次发送」（由 createScheduleTicker 的 onSlot 回调触发） |
| 1053 | `recordScheduleSlotOutcome` | fn | 运行结束后回填结果。只有登记过的槽位才回填（手动/事件/interval 运行不带 slot） |
| 1073 | `scheduleVerifyNotify` | fn |  |
| 1083 | `runScheduleVerify` | fn | 一拍：找出「该发而没发成」的槽位 → 写桌面人话报告 + 弹一次汇总提示 + 标记已上报 |
| 1090 | `nameOf` | const |  |
| 1140 | `waitForManualCdpReady` | fn |  |
| 1150 | `loadApiToken` | fn | 用 wx + 重读避免两个 watchdog 进程启动竞态时各自生成一枚 token。 |
| 1151 | `valid` | const |  |
| 1177 | `diagnosticsEnabled` | fn |  |
| 1185 | `redactDiagnosticText` | fn |  |
| 1198 | `shouldPersistBreadcrumb` | fn |  |
| 1204 | `validCdpPort` | fn |  |
| 1208 | `readCdpPortFile` | fn |  |
| 1218 | `writeCdpPortFile` | fn |  |
| 1233 | `readUiPortFile` | fn |  |
| 1237 | `writeUiPortFile` | fn |  |
| 1252 | `cdpPortCandidates` | fn |  |
| 1254 | `add` | const |  |
| 1262 | `isLocalPortAvailable` | fn |  |
| 1266 | `finish` | const |  |
| 1281 | `findAvailableCdpPort` | fn |  |
| 1288 | `selectCdpPort` | fn |  |
| 1346 | `updateBusy` | fn |  |
| 1350 | `updateSnapshot` | fn |  |
| 1358 | `sameUpdate` | fn |  |
| 1362 | `reportUpdateError` | fn |  |
| 1368 | `recoverUpdateAttempt` | fn |  |
| 1392 | `updateSourceOrder` | fn | 源尝试顺序：粘性源优先，其余按 UPDATE_SOURCES 定义顺序补齐 |
| 1397 | `updateDebug` | fn |  |
| 1398 | `scrub` | const |  |
| 1428 | `writeUpdateAttempt` | fn |  |
| 1439 | `macWorkDaddyAppPath` | fn |  |
| 1462 | `resolveApplyUpdateVbs` | fn |  |
| 1481 | `semverCompare` | fn | 简单 semver 比较：a > b → 1，a < b → -1，相等 → 0（忽略预发布后缀） |
| 1494 | `hardTimeout` | fn | 这里用独立定时器到点强制 destroy + reject，保证「检查更新」不会长时间挂着。返回取消函数。 |
| 1506 | `httpsGet` | fn | 带超时的 HTTPS GET（返回 statusCode + body + headers） |
| 1535 | `githubAuthHeaders` | fn |  |
| 1545 | `latestTagViaHtml` | fn | 这条路径不消耗 GitHub API 配额，是 API 被限流时的兜底检测手段（拿不到资产名与 SHA-256）。 |
| 1569 | `deterministicAssetURL` | fn | 用于 API 被限流、只剩「网页检测」时的下载兜底；URL 可用不代表有 SHA-256。 |
| 1576 | `selectUpdateAsset` | fn |  |
| 1584 | `validUpdateIdentity` | fn |  |
| 1592 | `updateTargetPath` | fn |  |
| 1598 | `shaFromReleasePage` | fn | 网页兜底专用：从 Release 页面正文取当前 profile 安装包的 SHA-256（不消耗 API 配额）。 |
| 1610 | `parseSha256` | fn | 多渠道发布只接受与安装包名称绑定的摘要，展示文案长度不影响校验。 |
| 1620 | `parseSha256Map` | fn | Gitee 镜像没有 asset.digest 字段，多资产发布必须在 notes 里逐文件给哈希。 |
| 1630 | `normalizeAssetSha256` | fn |  |
| 1635 | `expectedUpdateSha256` | fn |  |
| 1640 | `checkUpdate` | fn | 仅检查阶段允许刷新元数据，安装就绪状态只对原目标有效。 |
| 1653 | `checkUpdateOnce` | fn |  |
| 1731 | `applyCache` | const | 二次兜底：读上次成功缓存。只认同一仓库的缓存，避免换源后读到旧数据。 |
| 1798 | `versionCheckPayload` | fn | 「关于」页需要的版本汇总字段 |
| 1821 | `updateDownloadCandidates` | fn |  |
| 1827 | `updateDownloadChannel` | fn |  |
| 1839 | `invalidUpdateResponse` | fn |  |
| 1845 | `probeUpdateRoute` | fn | 每条线路共用一个截止时间，重定向不会延长测速。 |
| 1849 | `cancel` | const |  |
| 1862 | `visit` | fn |  |
| 1896 | `rankUpdateRoutes` | fn |  |
| 1917 | `preferFasterRoute` | fn |  |
| 1923 | `downloadUpdate` | fn |  |
| 1940 | `streamUpdateAsset` | fn | 单通道流式下载：跟随 302 但不覆写 updateState.dmgUrl（否则失败后无法回退其它候选） |
| 1946 | `fail` | const |  |
| 1957 | `armStall` | const |  |
| 2017 | `downloadUpdateInternal` | fn |  |
| 2073 | `tryCandidate` | const |  |
| 2144 | `sha256File` | fn | 计算文件 SHA-256 |
| 2148 | `inspectPackagedApp` | fn |  |
| 2165 | `packagedAppVersionError` | fn |  |
| 2179 | `validateUpdateArtifact` | fn | 和旧版残留文件都可能留下普通文件。hdiutil imageinfo 是 macOS UDIF 的确定性预检。 |
| 2231 | `apiHostForAccount` | fn |  |
| 2247 | `normTs` | fn | 时间戳归一化：秒/毫秒/字符串 → 毫秒；无效返回 null |
| 2255 | `httpJson` | fn | 带超时的 JSON 请求（返回解析后的 JSON；解析失败回退 {code,message}） |
| 2295 | `buildSeamlessAuthFile` | fn | （{account, auth, accounts, allAccounts}，与 lib.js switchTo 写回的格式一致） |
| 2362 | `scheduleOAuthStateCleanup` | fn |  |
| 2368 | `saveSeamlessAccount` | fn | 把无感登录采集到的账号写入 accounts/<uid>.info 备份（不触碰当前登录文件） |
| 2389 | `oauthPollOnce` | fn | 轮询一次授权结果：未完成返回 {done:false}；完成则入库并返回账号信息 |
| 2418 | `accData` | const |  |
| 2430 | `extractAppFromDmg` | fn | 从 dmg 中解出 WorkDaddy.app 到 UPDATE_DIR（挂载→拷贝→卸载），返回 app 目录 |
| 2479 | `applyUpdate` | fn | 由 Inno Setup 确认 WorkBuddy 已退出、替换文件并启动新版。 |
| 2490 | `applyUpdateOnce` | fn |  |
| 2516 | `markAttemptFailure` | const |  |
| 2525 | `markSpawnFailure` | const |  |
| 2639 | `rotateLogsIfNeeded` | fn | logWriteCount 声明在文件前部（模块初始化阶段也要能写日志，见那里的注释） |
| 2654 | `log` | fn |  |
| 2665 | `isLockPermissionError` | fn |  |
| 2669 | `reportDaemonLockFallback` | fn |  |
| 2679 | `isCurrentWindowsDaemonProcess` | fn |  |
| 2714 | `acquireDaemonLock` | fn | Windows 数据目录锁不可写时，使用同一台机器用户临时目录中的哈希锁继续保证单实例。 |
| 2771 | `releaseDaemonLock` | fn |  |
| 2790 | `selectWorkBuddyAuthMode` | fn |  |
| 2808 | `alignOfficialAuthStore` | fn |  |
| 2848 | `scheduleBackup` | fn |  |
| 2881 | `authWatchDirs` | fn | 兜底：登录文件本身变化（每次打开/刷新 WorkBuddy 都会重写该文件）。 |
| 2883 | `add` | const |  |
| 2893 | `handleAuthFsEvent` | fn |  |
| 2917 | `refreshOfficialAuthWatch` | fn |  |
| 2979 | `settlePendingReloadInjection` | fn |  |
| 2991 | `armPendingReloadInjection` | fn |  |
| 3013 | `runPendingReloadInjection` | fn |  |
| 3040 | `findCdpEndpoint` | fn |  |
| 3049 | `ports` | const | 不会退化成「只看标题」的猜测，也就不会误连兄弟端。 |
| 3084 | `targetsBelongToProfile` | fn |  |
| 3104 | `isWorkBuddyCdpTarget` | fn |  |
| 3110 | `getPageTarget` | fn |  |
| 3116 | `cleanupForeignInjectedTargets` | fn |  |
| 3124 | `cleanupForeignInjectedTarget` | fn |  |
| 3133 | `finish` | const |  |
| 3178 | `cdpFocusDiagnostics` | fn |  |
| 3192 | `cdpMouseClick` | fn |  |
| 3216 | `cdpSend` | fn |  |
| 3230 | `settle` | const |  |
| 3257 | `cdpActivatePage` | fn | 激活页面（强制 lifecycle active + 置前），供 cdpSend 自动恢复与 devtools-proxy 保活复用 |
| 3258 | `raw` | const |  |
| 3270 | `connectCdp` | fn |  |
| 3358 | `waitForPageReadyThenDispatch` | fn |  |
| 3360 | `retry` | const |  |
| 3373 | `dispatchAutomationEvent` | fn |  |
| 3409 | `onCdpEvent` | fn |  |
| 3417 | `url` | const |  |
| 3507 | `resetClientDebugState` | fn |  |
| 3517 | `updateClientDebugState` | fn | clientRunning: true=进程在跑 / false=没跑 / null=未知（探测失败时不计数，避免误报） |
| 3542 | `readRecentSessionModelId` | fn | 从当前会话最新 jsonl 尾部读最后一次成功调用的模型 id（用于消息流限流兜底，绝不编造 unknown-model）。 |
| 3581 | `readLimitMessage` | fn |  |
| 3586 | `recordModelRateLimitFromMessage` | fn |  |
| 3588 | `hits` | const |  |
| 3622 | `recordModelRateLimitFromBanner` | fn |  |
| 3630 | `hits` | const |  |
| 3658 | `scanWorkBuddyTranscriptLimits` | fn |  |
| 3684 | `safeClientRunning` | fn |  |
| 3713 | `lightClientRunning` | fn | 本函数只回答「在不在跑」。 |
| 3757 | `clientRunningRefreshDelay` | fn | 不提供 process，顶层读取会直接抛 ReferenceError。 |
| 3765 | `refreshClientRunning` | fn |  |
| 3787 | `startClientRunningMonitor` | fn | --probe-client-running 也会加载本文件，提前刷新会递归拉起探测子进程。 |
| 3798 | `clientRecoveryBlocked` | fn |  |
| 3806 | `quitForClientRecovery` | fn | 只用于 macOS 状态页恢复。取消退出、超时、进程状态未知均停止，不进入强杀路径。 |
| 3813 | `clientStandby` | fn |  |
| 3817 | `cdpLoop` | fn |  |
| 3874 | `ideSend` | fn |  |
| 3893 | `ideInjectPage` | fn |  |
| 3940 | `ideConnectPage` | fn |  |
| 3998 | `ideSyncScan` | fn |  |
| 4031 | `reloadIdeWorkbenchWindows` | fn | 会触发 clearHistoryIndexCache。reload 后 loadEventFired 处理器会自动补注入。 |
| 4050 | `plannedRelaunchDevMode` | fn | 计算「即将以调试端口拉起」的客户端登录模式：5.14.1+ 版本化主程序必为 dev（true），其余为 false/null。 |
| 4067 | `buildFastSwitchStopExpr` | fn | 可能在切到目标账号后继续往副本会话写文件（实测在 B 副本产生独有分支，触发 mtime 双向冲突自锁）。 |
| 4088 | `stopActiveGenerationBeforeFastSwitch` | fn |  |
| 4142 | `fastSwitchConfigPath` | fn | 并轮询页面内 wb.account.profile().uid 确认目标账号真的生效；超时或失败回退退出重启。 |
| 4144 | `readFastSwitchConfig` | fn |  |
| 4153 | `writeFastSwitchConfig` | fn |  |
| 4159 | `buildTargetAccountSnapshotFromDisk` | fn |  |
| 4179 | `buildRepairNavUrlExpression` | fn |  |
| 4181 | `embed` | const |  |
| 4187 | `fix` | fn |  |
| 4206 | `navigateWorkBuddyForAccountSwitch` | fn |  |
| 4261 | `restartWorkBuddyForAccountSwitch` | fn |  |
| 4335 | `reloadWorkBuddyPage` | fn |  |
| 4337 | `withTimeout` | const |  |
| 4379 | `autoFocusSessionByTitle` | fn | 并自动展开折叠的分组；最长约 26s，找不到则静默放弃。 |
| 4502 | `queryWindowsWorkBuddyProcesses` | fn |  |
| 4516 | `resolveWorkBuddyBinary` | fn |  |
| 4519 | `tryFile` | const |  |
| 4531 | `psCmd` | const |  |
| 4560 | `addCandidate` | const |  |
| 4567 | `psQuote` | const |  |
| 4645 | `runCommand` | fn |  |
| 4652 | `finish` | const |  |
| 4676 | `restoreWorkBuddyWindow` | fn | Windows 的 WorkBuddy 可能记住“最小化到托盘”状态；重启后显式恢复主窗口，避免只看到托盘图标。 |
| 4731 | `restoreWorkBuddyWindowWhenReady` | fn |  |
| 4740 | `verifiedWindowsWorkBuddyProcesses` | fn |  |
| 4756 | `revalidateWindowsWorkBuddyProcess` | fn |  |
| 4773 | `linuxWorkBuddyPids` | fn |  |
| 4797 | `workBuddyRunning` | fn |  |
| 4814 | `waitForWorkBuddyExit` | fn |  |
| 4829 | `waitForWorkBuddyExitTolerant` | fn |  |
| 4842 | `gracefulWindowCandidates` | fn | 只排除由原生参数明确标识的无窗口辅助进程；识别不出主进程时维持原流程。 |
| 4854 | `quitWorkBuddy` | fn |  |
| 4900 | `detail` | const |  |
| 4932 | `findWorkDaddyApp` | fn | 探测 WorkDaddy.app 位置（macOS 专用：退出登录后打开它，由其 launcher 以 CDP 模式重启 WorkBuddy 并注入组件） |
| 4958 | `resolveLauncherHome` | fn |  |
| 4968 | `resolveLinuxLaunchTarget` | fn |  |
| 4987 | `macWorkBuddyNeedsCdpDevEnv` | fn |  |
| 5002 | `macWorkBuddyCdpLaunchEnv` | fn |  |
| 5014 | `relaunchWorkBuddy` | fn | 重新启动 WorkBuddy：macOS 优先走 WorkDaddy.app launcher；Windows 直接带 CDP 参数重启 exe |
| 5098 | `clickByText` | fn |  |
| 5144 | `findByText` | fn |  |
| 5173 | `CLAIM_TEXTS` | const | ================= 自动领取积分（轮询点击"立即领取"） ================= |
| 5179 | `claimDebugFile` | fn | 临时调试日志：把领取查找过程写到 /tmp，方便排查"明明有按钮却识别不到" |
| 5182 | `claimLog` | fn |  |
| 5190 | `sleep` | fn |  |
| 5195 | `waitPageLoaded` | fn | 等待页面加载完成（reload 后调用），超时返回 false |
| 5242 | `automationStateFile` | const |  |
| 5243 | `readAutomationState` | fn |  |
| 5246 | `writeAutomationState` | fn |  |
| 5252 | `automationAccountStatus` | fn |  |
| 5286 | `automationDeepLocatorExpression` | fn |  |
| 5301 | `first` | fn |  |
| 5306 | `choose` | fn |  |
| 5307 | `firstByAttribute` | fn |  |
| 5317 | `automationDomAction` | fn |  |
| 5318 | `assertActive` | const |  |
| 5331 | `read` | const |  |
| 5387 | `automationHttpRequest` | fn |  |
| 5413 | `automationPublicRun` | fn |  |
| 5421 | `automationPanelSetInputActive` | fn | 运行结束若运行前面板本是展开的，再走「点机器人按钮」同一条 setOpen(true) 恢复。全程可逆。 |
| 5436 | `automationPanelSetOpen` | fn |  |
| 5444 | `automationPanelIsOpen` | fn | 读当前面板是否展开（.wbs-panel 是否带 .show，且视觉可见） |
| 5453 | `automationClearStaleHideTag` | fn | daemon 重启/运行中断可能残留，页面会一直面板不可见）。无 tag 时是 no-op，不影响面板开合状态。 |
| 5466 | `automationMarkerProbeExpression` | fn | 返回值 { lastText, lastDone, rowCount } |
| 5481 | `automationNotifyToast` | fn |  |
| 5511 | `forceReleaseAccountSwitchGate` | fn | 强制释放陈旧闸门；返回是否真的释放了。 |
| 5519 | `clearStaleAccountSwitchGate` | fn | 占用超硬上限即视为上一轮异常退出（只在新调用者进来时惰性判定，不起定时器）。 |
| 5534 | `isAutoCopyJobSettled` | fn | 本地作业模型：status ∈ queued\|running\|done\|partial\|conflict\|error\|paused，没有完成 Promise。 |
| 5535 | `assertAutoCopySucceeded` | fn |  |
| 5541 | `recordAccountSyncResult` | fn |  |
| 5553 | `switchGateLog` | fn |  |
| 5560 | `assertAccountSwitchIdle` | fn |  |
| 5588 | `automationSwitchProgress` | fn |  |
| 5596 | `waitAutomationSyncBounded` | fn | 等入向同步「落定且成功」。被停止时立刻抛出（让上层走收尾），超时抛错而不是无限等。 |
| 5613 | `drainAutoCopyJobBounded` | fn | 停止后仍要等正在写盘的作业落定再释放账号锁 —— 提前释放会让「还原账号」与文件提交撞车。 |
| 5619 | `acquireAutomationAccountSwitch` | fn | 抢账号锁：忙碌时**有界等待**（上游是无限轮询），超时抛错。 |
| 5667 | `limitFailoverManualPublic` | fn |  |
| 5686 | `readLimitFailoverState` | fn |  |
| 5695 | `writeLimitFailoverState` | fn |  |
| 5706 | `limitFailoverAccounts` | fn | 全量账号（保证顺序）+ 已缓存的积分段（若该账号被查过积分）。 |
| 5720 | `orderCheckinAccounts` | fn | 未知到期时间排最后；到期时间相同保持原顺序（稳定排序，同上游 accountCreditCache.order 语义）。 |
| 5736 | `runCdpExpression` | fn |  |
| 5748 | `readLimitBanner` | fn |  |
| 5763 | `readStructuredError` | fn |  |
| 5767 | `readLiveModel` | fn |  |
| 5771 | `setLiveModel` | fn |  |
| 5775 | `readLastUserTaskText` | fn |  |
| 5783 | `readFailoverSnapshot` | fn |  |
| 5799 | `pickWorkbuddyDaemonClient` | fn |  |
| 5801 | `walk` | fn |  |
| 5838 | `cloudAgentCallExpression` | fn | 拼一次「渲染层调用 daemonClient[method](params)」的自包含表达式。 |
| 5853 | `cloudAgentCall` | fn | 调一次云侧能力，永不外抛 —— 失败以 `{ok:false,error}` 返回，便于上层分类。 |
| 5870 | `edgeSyncMappingDbPath` | fn |  |
| 5885 | `getEdgeSyncDb` | fn |  |
| 5898 | `readEdgeSyncRows` | fn |  |
| 5911 | `listLocalSessionIds` | fn | 本地仍存在的会话 id 集合（跨全部账号）——只有「本地已没了」的才算残留。 |
| 5937 | `probeCloudConversations` | fn |  |
| 5964 | `collectCloudGhosts` | fn |  |
| 6002 | `purgeCloudConversations` | fn |  |
| 6036 | `purgeCloudCopiesAfterLocalDelete` | fn |  |
| 6053 | `waitCloudClientReady` | fn | 切号会让页面整页 reload，React 树随之重建 —— 等 daemon 客户端重新挂上再动手。 |
| 6071 | `purgeCloudGhostsSwitching` | fn |  |
| 6080 | `switchBack` | const |  |
| 6121 | `limitReplyStartedExpression` | fn | 续跑是否已经"跑起来"：消息流里出现流式请求，或最后一条是 assistant。 |
| 6131 | `limitReplyStarted` | fn |  |
| 6136 | `taskHasFailoverStep` | fn | 找出启用中、且带 account.failoverContinue 步骤的任务（不写死 id，用户改名换 id 也能用）。 |
| 6143 | `findLimitFailoverTask` | fn |  |
| 6147 | `runningLimitFailoverRun` | fn |  |
| 6151 | `waitLimitVerdict` | fn |  |
| 6176 | `runLimitFailoverCore` | fn |  |
| 6207 | `hits` | const |  |
| 6496 | `buildLimitFailoverPorts` | fn |  |
| 6581 | `limitFailoverDesktopLogDir` | fn |  |
| 6590 | `writeAccountSwitchDesktopLog` | fn | 写桌面日志。**任何情况下都不抛**：日志写不出来不能影响切号本身。 |
| 6604 | `limitFailoverNotify` | fn |  |
| 6612 | `readLimitReplyIdle` | fn |  |
| 6616 | `limitFailoverAccountByUid` | fn |  |
| 6622 | `limitFailoverPrimaryUid` | fn |  |
| 6630 | `limitFailoverBlockedUntil` | fn | 两处一旦口径分叉，「选备选账号」与「等主账号窗口」就会各按各的时间走。 |
| 6636 | `limitFailoverLiveRole` | fn | 当前账号相对这次切号计划的状态：target(还在续跑账号) / primary(已经回到主账号) / other / unknown |
| 6645 | `cancelLimitFailoverSwitchBack` | fn |  |
| 6658 | `limitFailoverPlanCancelled` | fn |  |
| 6662 | `finishLimitFailoverSwitchBack` | fn |  |
| 6685 | `waitLimitFailoverChunks` | fn | 分片等待：期间随时可被「新一轮切号 / 手动切号 / 取消」打断 |
| 6700 | `runLimitFailoverSwitchBack` | fn |  |
| 6701 | `isCancelled` | const |  |
| 6702 | `elapsedMs` | const |  |
| 6703 | `stopIfUnsafe` | const |  |
| 6823 | `scheduleLimitFailoverSwitchBack` | fn |  |
| 6858 | `handleLimitFailoverOutcome` | fn | 注意 skip 不算「触发」，不写日志也不排切回。 |
| 6920 | `idleSwitchbackBusy` | fn | 此刻是否「不该抢账号」：任何任务在跑、切号在飞、切回计划待执行都算 |
| 6930 | `readSessionActivity` | fn |  |
| 6935 | `idleSwitchbackPublicState` | fn |  |
| 6968 | `runIdleSwitchBack` | fn | 真正执行一次「闲置切回」。切之前把所有前置条件再确认一遍（等待期间世界可能已经变了）。 |
| 7046 | `idleSwitchbackTick` | fn |  |
| 7105 | `startIdleSwitchbackTicker` | fn |  |
| 7120 | `withAccountPrefTimeout` | fn |  |
| 7129 | `captureAccountPrefSyncSnapshot` | fn |  |
| 7171 | `applyAccountPrefSyncAfterSwitch` | fn |  |
| 7198 | `automationSwitchAccount` | fn |  |
| 7260 | `readAutomationTurnState` | fn | ⚠️ hydration 不算「在飞」：历史还在加载时切号是安全的（v1.3.16 的教训）。 |
| 7267 | `waitForAutomationReplySettle` | fn | 等「当前会话没有在生成的回合」，最长 maxMs。ok:false 表示等满预算仍在生成。 |
| 7285 | `automationSwitchAccountWithSync` | fn | 行为与改动前完全一致 —— 闸门只加在「切完号要跑 steps」这一条路径上。 |
| 7298 | `runSwitch` | const | 会把其它运行的 DOM/发送步骤一起堵死（withInput 是模块级共享闸门）。 |
| 7321 | `automationRestoreAccountDeferring` | fn | 而硬切会掐死在跑的定时任务；代价不对等。 |
| 7333 | `automationAccountSwitchGuarded` | fn |  |
| 7355 | `automationNotificationNamespace` | fn |  |
| 7361 | `startAutomationRun` | fn |  |
| 7377 | `isCancelled` | const |  |
| 7380 | `appendRunLog` | const |  |
| 7395 | `panelPrepare` | const |  |
| 7407 | `withInput` | const |  |
| 7424 | `unconfirmedSendError` | const | ⚠️ 语义对齐 daemon.js 里那条既有政策：Do not retry an unconfirmed send. |
| 7434 | `readSession` | const | 必须保持原语义，否则会波及后面的「发送是否被受理」判定）。 |
| 7442 | `sessionAction` | const |  |
| 7450 | `openedUid` | const |  |
| 7481 | `accountUid` | const |  |
| 7577 | `completionReport` | const |  |
| 7604 | `publicAccounts` | const |  |
| 7605 | `publicCurrent` | const |  |
| 7608 | `sessionActionWithReceipt` | const | 定时任务核验台账把它当成 success 的凭据存起来（不改任何发送行为，只是旁路记录）。 |
| 7683 | `resumeAutomationAfterNavigation` | fn |  |
| 7694 | `todayStr` | fn |  |
| 7696 | `z` | const |  |
| 7700 | `loadCheckinCache` | fn |  |
| 7707 | `saveCheckinCache` | fn |  |
| 7732 | `accountBackupSignature` | fn | 备份文件的「指纹」（mtime+size）：文件换了，落盘的那份刷新时间就不再可信。 |
| 7741 | `loadTokenRefreshState` | fn |  |
| 7752 | `saveTokenRefreshState` | fn |  |
| 7766 | `persistedTokenRefreshState` | fn | 只有「备份文件未变」时，落盘的那份刷新时间才可信（否则宁可当没刷过）。 |
| 7772 | `rememberTokenRefreshSuccess` | fn |  |
| 7789 | `listAccountsWithRuntimeTokenCache` | fn |  |
| 7816 | `persistRefreshedAccount` | fn |  |
| 7838 | `refreshAccountBackupToken` | fn | 账号备份刷新：同 uid 复用在途任务，读 → 刷 → 按原信封加密写回。 |
| 7849 | `refreshAccountBackupTokenExecute` | fn |  |
| 7920 | `refreshAllAccountTokensOnPanelOpen` | fn |  |
| 7922 | `task` | const |  |
| 7928 | `worker` | const |  |
| 7961 | `isDefiniteAuthRefreshError` | fn | 刷新失败是否属于「服务端明确拒绝凭据」；网络/本地异常仅告警，不阻断切号。 |
| 7972 | `precheckTargetCredentialsBeforeSwitch` | fn |  |
| 7998 | `prepareLiveAuthBeforeSwitch` | fn | 切号前等在途刷新落盘，把当前实时登录态对齐备份，并预检目标账号凭据。 |
| 8017 | `dailyCheckin` | fn |  |
| 8066 | `claimDailyForUid` | fn |  |
| 8075 | `performAccountCheckin` | fn |  |
| 8123 | `injectWidget` | fn | 通过 CDP 把右下角组件注入到 WorkBuddy 渲染进程（幂等，可反复调用） |
| 8189 | `desc` | const |  |
| 8238 | `buildInjectScript` | fn |  |
| 8280 | `html` | fn |  |
| 8282 | `set` | method |  |
| 8285 | `set` | method |  |
| 8288 | `value` | method |  |
| 8339 | `waitForCdpReady` | fn | c. 都不成才把原始错误交出去，由 launcher 按自己的节奏继续重试。 |
| 8352 | `ideChannelMounted` | fn |  |
| 8359 | `injectWidgetManual` | fn |  |
| 8381 | `readCdpTargets` | fn |  |
| 8392 | `readLogTail` | fn |  |
| 8403 | `collectDiagnostics` | fn |  |
| 8428 | `writeDiagnosticsSnapshot` | fn |  |
| 8472 | `codeBuddyProfileOwnerIds` | fn | 认不出来的 owner 保留（可能是删掉的账号或旧安装留下的），宁可多算也不静默丢。 |
| 8482 | `codeBuddyForeignOwnerIds` | fn |  |
| 8493 | `assertCodeBuddySessionsIdle` | fn | 渲染层问不到。运行中的会话被改归属会丢正文，所以写入前必须先问一次。 |
| 8496 | `sessions` | const |  |
| 8502 | `sqliteRun` | fn |  |
| 8505 | `sqliteQuery` | fn |  |
| 8520 | `officialSlotOf` | fn | 本地时区槽位 `YYYY-MM-DDTHH:MM`（与 scheduled-send 的 localSlot 同格式）。 |
| 8521 | `pad` | const |  |
| 8538 | `readOfficialAutomations` | fn |  |
| 8549 | `items` | const |  |
| 8583 | `findOfficialSlotConflicts` | fn |  |
| 8612 | `sessionPayloadExists` | fn | 会话载荷确实存在，并逐级拒绝符号链接/普通文件后再创建缺失目录。 |
| 8631 | `createDirectoryNoFollow` | fn |  |
| 8654 | `repairMissingSessionWorkspaces` | fn |  |
| 8728 | `sessionRangeMs` | fn |  |
| 8739 | `isCopyableSessionEntry` | fn | 并跳过目标已是源的同 inode 硬链接（内容已物理同源），避免 fs.cp 抛 EINVAL 误记 failedFiles。 |
| 8760 | `copySessionFiles` | fn | workspace/sessions/<id>/ 产物目录留到第二阶段单独复制，避免单条会话堵死整条串行队列。 |
| 8764 | `copyOne` | const |  |
| 8791 | `onlyCopyable` | const | 另外跳过已是同 inode 硬链接的目标文件（产物硬链接去重后的必然形态），防 fs.cp EINVAL。 |
| 8894 | `sessionBodyMtime` | fn |  |
| 8911 | `sessionContentMtime` | fn |  |
| 8915 | `visit` | const |  |
| 8949 | `directoryStats` | fn |  |
| 8978 | `measurePathBytes` | fn | 单条路径的体积：文件取 stat.size，目录递归求和。与 directoryStats 同口径（跳过符号链接）。 |
| 8989 | `sessionBucketPaths` | fn | 会话的全部本地路径，供体积统计与产物复制复用。 |
| 9015 | `sessionContentSize` | fn | 会话总体积 + 其中「产物目录」（workspace/sessions/<id>/）的体积。 |
| 9030 | `formatByteSize` | fn | 人类可读体积，用于日志与进度提示。 |
| 9041 | `autoCopySessionLabel` | fn | 会话展示名，用于进度条上「正在处理哪个会话」。 |
| 9061 | `sortAutoCopyPlanBySize` | fn |  |
| 9081 | `readCopyManifestCache` | fn |  |
| 9092 | `invalidateCopyManifestCache` | fn | 让缓存失效（写完清单后必须调，否则下一次排序还会拿到旧解析结果）。 |
| 9101 | `deriveCopyManifestFromCache` | fn |  |
| 9128 | `workspaceLinkMode` | fn | 读取 meta.autoCopy.workspaceLinkMode（'link' \| 'copy'），缺省为 link。 |
| 9139 | `detectWorkspaceLinkSupport` | fn | 一次性探测：当前卷是否支持硬链接。失败则本进程内永久回落复制。 |
| 9161 | `emptyWorkspaceCounters` | fn |  |
| 9169 | `transferWorkspaceTree` | fn |  |
| 9177 | `copyFileAt` | const |  |
| 9270 | `copySessionWorkspacePayload` | fn |  |
| 9292 | `outcome` | const |  |
| 9304 | `yieldAutoCopyToRenderer` | fn | reliable source of truth; choose the freshest on-disk snapshot first. |
| 9325 | `syncAutoCopyLineage` | fn | 不变量 I-1：全表 status='archived' 的行只允许属于主账号。 |
| 9459 | `changedSinceBaseline` | const | 若还让它拦在前面 return，内容判据永远走不到 —— 两条判据同时存在只会互相打架。 |
| 9483 | `forcedSource` | const | content 模式那两道闸门用的是另一个独立布尔 forcePinnedSource（见上）。 |
| 9495 | `trackPayload` | const |  |
| 9553 | `sleepMs` | const |  |
| 9664 | `autoCopyConflictSnapshot` | fn | 硬合会产出重复/错序的 tool_call 配对 —— 宁可让用户选一份，也不自动产出坏会话。 |
| 9710 | `listAutoCopyConflicts` | fn |  |
| 9723 | `dismissAutoCopyConflict` | fn | 只推进标尺、不碰会话内容 —— 这是「默认安全」的那一半：解掉自锁，数据一个字节都不动。 |
| 9737 | `preferAutoCopyConflict` | fn | 「以某个账号为准覆盖其余」——会丢数据，只在用户显式选择时调用。 |
| 9763 | `deleteSessionsCore` | fn | 删主账号的会话 → 向下级联，其他账号的同源副本一起删；删非主账号 → 只删本账号那一份。 |
| 9863 | `readNativeDeleteSweep` | fn |  |
| 9870 | `saveNativeDeleteSweep` | fn |  |
| 9883 | `pendingNativeDeletes` | fn | 水位线之后的待处理软删（只读，供进度展示与 sweep 使用） |
| 9890 | `sweepNativeSessionDeletes` | fn |  |
| 9962 | `readArchiveIsolation` | fn |  |
| 9969 | `saveArchiveIsolation` | fn |  |
| 9983 | `archiveIsolationEnabled` | fn |  |
| 9988 | `collectArchivedCopyState` | fn | 只读：全表 archived 活行 + 血缘登记索引（判定「这份副本在主账号那边还在不在」用） |
| 10004 | `members` | const |  |
| 10072 | `listArchivedCrossAccountCopies` | fn | 只读报告：主账号该留的 / 其他账号该清的 / 归类不明只上报的 |
| 10121 | `purgeLocalSessionCopyCore` | fn |  |
| 10153 | `purgeArchivedCrossAccountCopies` | fn |  |
| 10204 | `sweepArchivedCopies` | fn | 常驻拍子：只在「当前登录账号 ≠ 主账号」时删该账号名下的归档行（判定链见段首注释） |
| 10281 | `summarizeSessionImportErrors` | fn |  |
| 10291 | `archiveRelativePath` | fn |  |
| 10295 | `collectSessionArchiveFiles` | fn |  |
| 10298 | `collect` | const |  |
| 10338 | `ensureArchiveParentNoFollow` | fn |  |
| 10357 | `restoreSessionArchiveFiles` | fn |  |
| 10380 | `restoreStagedSessionArchiveFiles` | fn | from a JSON API payload or an unverified archive entry. |
| 10411 | `getSessionSyncCache` | fn |  |
| 10434 | `scheduleSessionSyncCacheSave` | fn | timer.unref() —— 缓存是尽力而为的，绝不允许它拖住 daemon 退出。 |
| 10450 | `isTaskSessionRecord` | fn |  |
| 10455 | `sqlPlaceholders` | fn |  |
| 10459 | `insertCopiedSession` | fn |  |
| 10489 | `createForkSession` | fn |  |
| 10529 | `prepareSessionExport` | fn |  |
| 10546 | `exportSessions` | fn |  |
| 10560 | `validImportedSessionUid` | fn |  |
| 10566 | `importSessions` | fn |  |
| 10570 | `importSessionArchives` | fn |  |
| 10618 | `adoptExistingCopyTarget` | fn |  |
| 10662 | `copySessionRecord` | fn |  |
| 10679 | `perform` | const |  |
| 10690 | `finishAutoDirty` | const |  |
| 10694 | `retain` | const |  |
| 10833 | `getSessionDirtyIndex` | fn |  |
| 10841 | `scheduleSessionDirtySave` | fn |  |
| 10858 | `markSessionDirty` | fn | 记一条脏标记；**只有真变化才置脏**（同一时刻的重复通知不写盘）。 |
| 10871 | `markSessionDirtyBaseline` | fn | renderer 建立基线（`body.ready`）。未建基线的账号一律 fail-open = 全当脏。 |
| 10876 | `clearSessionDirty` | fn | 清一条脏标记；`expectedAt` 不匹配就不清（**并发到来的新事件不许被旧的在飞清理抹掉**）。 |
| 10885 | `autoCopyDirtyFastpathEnabled` | fn | 批次 3 的开关：**默认关**（文件缺失 / 内容不是 {enabled:true} 都算关）。每次规划读一次。 |
| 10901 | `isAutoCopyRowCleanByDirty` | fn |  |
| 10906 | `lineageId` | const |  |
| 10915 | `buildAutoCopyPlan` | fn |  |
| 10998 | `isAutoCopyPausedError` | fn |  |
| 11005 | `beginRendererReloadPriority` | fn |  |
| 11020 | `hasPendingAutoCopyTo` | fn |  |
| 11029 | `pruneAutoCopyJobs` | fn |  |
| 11039 | `runAutoCopyQueue` | fn |  |
| 11072 | `autoCopyAfterAccountSwitch` | fn | 三个调用点统一走这里，别再各写一份（写散了必然漏）。 |
| 11139 | `enterSwitchFlowRunner` | fn | 进入一个切号流程；返回**幂等**的退出函数（重复调用不会把计数减成负）。 |
| 11168 | `setSwitchFlowPhase` | fn |  |
| 11174 | `terminal` | const |  |
| 11209 | `readSwitchFlowState` | fn | 读状态（惰性过期：终态留 TTL 供渲染层读到，过期即清）。 |
| 11221 | `requestSwitchFlowCancel` | fn | 「关闭弹窗」：置取消位 + 立刻请求中止复制（worker 在下个检查点收尾，不是硬停）。 |
| 11279 | `waitPreSyncSettled` | fn |  |
| 11333 | `preSyncBeforeSwitch` | fn |  |
| 11409 | `sids` | const |  |
| 11451 | `resolveSyncNowSources` | fn |  |
| 11452 | `all` | const |  |
| 11488 | `limitFailoverSyncWaitMs` | fn |  |
| 11523 | `openConversationById` | fn |  |
| 11547 | `fastExpr` | const |  |
| 11632 | `sidebarProbe` | const |  |
| 11802 | `prepareFailoverContinuation` | fn |  |
| 11808 | `degrade` | const |  |
| 11910 | `startAutoCopyJob` | fn |  |
| 11983 | `run` | const |  |
| 11991 | `finishPaused` | const | 任务（复制本身幂等：已完成的行按 mapping 判 skipped），重跑等于只搬剩下的。 |
| 12277 | `activeAutoCopyJob` | fn |  |
| 12290 | `publicAutoCopyJob` | fn |  |
| 12375 | `publicSpaceScanJob` | fn |  |
| 12399 | `buildSpaceScanResolvers` | fn |  |
| 12445 | `readSpaceScanCache` | fn | 读缓存：面板打开时先用旧结果秒出，再决定要不要重扫。 |
| 12457 | `startSpaceScanJob` | fn |  |
| 12547 | `isValidSessionId` | fn |  |
| 12556 | `matchedSessionIds` | fn |  |
| 12561 | `resolveManagedSessionTarget` | fn |  |
| 12574 | `isManagedDirectoryNoFollow` | fn |  |
| 12598 | `removeSessionAppCache` | fn | app/sessions.json 是共享窗口缓存，只移除所选会话的条目，不删除整个文件或 app 目录。 |
| 12632 | `deleteSessionFiles` | fn | tasks/<id>/、file-history/<id>/、artifact-index/<id>.json（全部按会话 id 精确删除，不可恢复） |
| 12638 | `delOne` | const |  |
| 12682 | `json` | fn |  |
| 12713 | `isAllowedApiOrigin` | fn |  |
| 12733 | `hasApiToken` | fn |  |
| 12740 | `isApiRequestAuthorized` | fn |  |
| 12750 | `isAllowedDevtoolsOrigin` | fn |  |
| 12790 | `readBody` | fn |  |
| 12795 | `ignoreLateError` | const |  |
| 12796 | `cleanup` | const |  |
| 12806 | `finish` | const |  |
| 12812 | `fail` | fn |  |
| 12818 | `onData` | fn |  |
| 12831 | `onEnd` | fn |  |
| 12842 | `onError` | fn |  |
| 12845 | `onIncomplete` | fn |  |
| 12877 | `workbuddySettingsPath` | fn |  |
| 12881 | `readWorkbuddySettings` | fn |  |
| 12891 | `ensureSettingsDirectory` | fn | 目录已存在（EEXIST 且确为目录）直接视为成功，避免把无害竞态误报成崩溃。 |
| 12907 | `settingsDirState` | fn | 上报纯状态布尔 + 脱敏后的原始错误消息，绝不携带用户主目录或凭据。 |
| 12924 | `writeWorkbuddySettings` | fn |  |
| 12930 | `buildAskRuleBlock` | fn |  |
| 12935 | `stripAskRule` | fn | 从 customPrompt 中移除 wbs 规则段（保留用户其它内容） |
| 12945 | `getAskModeState` | fn |  |
| 12947 | `customPrompt` | const |  |
| 12960 | `setAskMode` | fn |  |
| 12975 | `refreshAskModeIfEnabled` | fn | 启动时调用：如已启用决策弹窗，把旧的 ASK_MODE_RULE 替换为最新版本（用 ASK_MODE_TAG_START/END 精确识别） |
| 13017 | `buildZhReasoningBlock` | fn |  |
| 13022 | `stripZhReasoning` | fn | 从 customPrompt 中移除中文思考段（保留用户其它内容与决策弹窗段） |
| 13032 | `getZhReasoningState` | fn |  |
| 13034 | `customPrompt` | const |  |
| 13050 | `setZhReasoning` | fn |  |
| 13070 | `refreshZhReasoningIfEnabled` | fn | 启动时调用：如已启用中文思考，把旧的规则段替换为最新版本（用标记精确识别） |
| 13095 | `readNoDisturbState` | fn |  |
| 13098 | `state` | const |  |
| 13120 | `readNoDisturbApplied` | fn |  |
| 13124 | `hasAll` | const |  |
| 13139 | `removeListItems` | fn |  |
| 13145 | `ensureSandboxObj` | fn |  |
| 13154 | `applyNoDisturbSwitch` | fn |  |
| 13158 | `recordAndMerge` | const | 关闭：仅回滚「本次新增」，绝不删除用户原有项。 |
| 13164 | `rollback` | const |  |
| 13212 | `setNoDisturbSwitch` | fn | 读-改-写（整文件原子替换），并维护 wbs.noDisturb.state |
| 13227 | `noDisturbAudit` | fn |  |
| 13262 | `acAppConfigPath` | fn |  |
| 13265 | `readAppConfig` | fn |  |
| 13273 | `writeAppConfig` | fn | 原子写 app-config.json：目录自动创建、0644、临时文件 + rename，写后由调用方读回校验 |
| 13278 | `acBlock` | fn |  |
| 13285 | `stripACBlocks` | fn |  |
| 13291 | `applyACBlock` | fn | 开启=追加（幂等：先剥离再追加，最终只保留一个最新 v1 块）；关闭=剥离 |
| 13297 | `acCustomPromptPresent` | fn |  |
| 13302 | `readAutoContinueState` | fn |  |
| 13317 | `setAutoContinue` | fn | 开启：先写 app-config（指令块），再持久化开关状态；关闭：先删除指令块，再持久化关闭状态 |
| 13334 | `refreshAutoContinueIfEnabled` | fn | 启动时调用：开关开启但指令块缺失/被外部改写 → 补写最新 v1 块；失败仅记录脱敏错误 |
| 13348 | `acDispatchEnter` | fn | 且内容非空时 Slate 自动隐藏占位符（解决 execCommand 模拟输入导致的占位符重叠/事件不生效）。 |
| 13365 | `acSendCurrentInput` | fn | 通过 CDP 直接发送「当前输入框已有内容」：仅聚焦 + 真实 Enter（不写入任何文字） |
| 13385 | `sessBuild` | fn |  |
| 13393 | `readSessionState` | fn |  |
| 13395 | `ns` | const |  |
| 13396 | `st` | const |  |
| 13426 | `writeSessionState` | fn |  |
| 13428 | `prior` | const |  |
| 13437 | `setSessionSwitch` | fn |  |
| 13445 | `addQuickPhrase` | fn |  |
| 13457 | `updateQuickPhrase` | fn |  |
| 13467 | `deleteQuickPhrases` | fn |  |
| 13476 | `reorderQuickPhrases` | fn | 任一不满足直接抛错 ⇒ 面板刷新后重试，避免「顺序被半截写入」把短语弄丢。 |
| 13494 | `insertQuickPhraseIntoComposer` | fn | 「替换并发送」语义 —— 用户可以先插入再自己改，不会误发。 |
| 13502 | `normalizeQuickPhraseIds` | fn |  |
| 13514 | `exportQuickPhrases` | fn |  |
| 13530 | `importQuickPhrases` | fn |  |
| 13555 | `acSendPhrase` | fn | 通过 CDP 发送指定短语：聚焦 composer → 全选 → 真实输入短语 → 真实 Enter（replace 式发送，多行短语按段落插入） |
| 13564 | `selectAutomationModelById` | fn |  |
| 13577 | `confirmAutomationModel` | fn |  |
| 13585 | `restoreAutomationNewTaskPreference` | fn |  |
| 13593 | `automationAgentSurfaceExpression` | fn |  |
| 13595 | `visible` | fn |  |
| 13596 | `isNewTask` | fn |  |
| 13597 | `composerText` | fn |  |
| 13624 | `readAutomationAgentSurface` | fn |  |
| 13632 | `ensureAutomationNewTask` | fn |  |
| 13692 | `openNewAutomationAgentTask` | fn |  |
| 13711 | `checkIdentityOnConnect` | fn |  |
| 13725 | `currentAccountWithPageCheck` | fn | 本地唯一配置决定面板当前项。页面只做交叉检查，不能把本地结果算作页面核实成功。 |
| 13727 | `switching` | const |  |
| 13731 | `finish` | fn |  |
| 13790 | `memoryAuditAccount` | fn | 体检只传递已确认的账号标识及来源，不向报告传递账号资料。 |
| 13798 | `memoryAuditAccount` | fn |  |
| 13806 | `currentAccount` | fn |  |
| 13812 | `a` | const |  |
| 13841 | `readAccountHealth` | fn |  |
| 13849 | `writeAccountHealth` | fn |  |
| 13865 | `recordAccountHealth` | fn |  |
| 13891 | `clearFailedCheckinCache` | fn |  |
| 13912 | `recoverAccountHealthAfterReauth` | fn |  |
| 13940 | `healthCheckinRecord` | fn |  |
| 13949 | `healthCheckinCache` | fn | 同上，但一次性过滤整张签到缓存（供 /api/accounts 复用同一份口径）。 |
| 13965 | `mergeLiveHealth` | fn |  |
| 13985 | `accountHealthRecords` | fn | 它只保留「今天签到成功」的记录，签到失败的 401 会被投影成 null，健康判据就断了。 |
| 13994 | `accountHealthBadges` | fn | 返回 `{ uid: 健康视图 }`。statusOnly=true 时去掉 uid 明细，只给状态接口用。 |
| 14011 | `groupAccountHealth` | fn | 按 state 分组 + 计数（`/api/account-health` 与面板概览用）。 |
| 14030 | `accountHealthSummary` | fn | 把健康视图投影成 /api/status 要的紧凑形状（**不带 uid 明细**）。 |
| 14046 | `sweepAccountHealth` | fn |  |
| 14065 | `buildFailoverHealthFilter` | fn |  |
| 14093 | `accountHealthUidOf` | fn | A8 端点的入参校验（与其他路由同一条 uid 口径）。 |
| 14103 | `accountHealthEcho` | fn |  |
| 14116 | `accountBackupFile` | fn |  |
| 14148 | `gatewayStatus` | fn |  |
| 14156 | `accountPool` | const | missing = 本仓有但池里没有（用户加的账号没进池）；stale = 池里有但本仓已删。 |
| 14202 | `gatewayCollectAccounts` | fn | 读本仓已登录的账号并解密（**复用 lib.js 的 [wd-compat] 解密器**，不另写一份帧格式）。 |
| 14211 | `auth` | const |  |
| 14212 | `account` | const |  |
| 14243 | `gatewaySyncAccounts` | fn |  |
| 14260 | `key` | const | 只在真的变了才写盘：本函数挂在每次账号备份之后，高频调用，无变化时不该碰磁盘。 |
| 14268 | `uidOf` | const |  |
| 14283 | `gatewaySyncAccountsQuiet` | fn | 同步后需要时给面板/日志一句话（安静版：只在真有变化时返回字符串）。 |
| 14298 | `gatewayProbeHealth` | fn | 探活（/healthz 免鉴权）。null = 不可达。 |
| 14317 | `gatewayFetchModels` | fn |  |
| 14349 | `sameGatewayOrigin` | fn |  |
| 14362 | `findGatewayModelEntry` | fn |  |
| 14374 | `readWorkbuddyModels` | fn |  |
| 14387 | `gatewayModelsOverview` | fn |  |
| 14425 | `by` | const |  |
| 14435 | `gatewayInstall` | fn | 下载 → SHA-256 校验 → 解压 → 凭证桥 → 生成 config。任一环节失败都不留半成品可用状态。 |
| 14437 | `task` | const |  |
| 14581 | `gatewayReadEnabled` | fn | 「用户是否启用」是 WorkDaddy 侧意图，与「装没装」分开记（沿用免打扰开关的记法）。 |
| 14588 | `gatewaySetEnabled` | fn |  |
| 14601 | `gatewayStart` | fn | 启动网关子进程（stdio 用 ['ignore','pipe','pipe']：本环境给子进程建 stdin 管道会 EBUSY）。 |
| 14635 | `gatewayStop` | fn |  |
| 14662 | `gatewayHealthSnapshot` | fn |  |
| 14673 | `normalizeGatewayHealth` | fn | 把 /healthz 原始结果规范成面板要用的形状。 |
| 14689 | `gatewayPoolSnapshot` | fn |  |
| 14691 | `accounts` | const |  |
| 14693 | `tu` | const |  |
| 14715 | `realmTotals` | const |  |
| 14729 | `gatewayFetchJson` | fn | 带鉴权地打网关自己的 HTTP 接口（本仓持有 api_key，前端不必知道它）。 |
| 14754 | `gatewayFindPidByPort` | fn |  |
| 14769 | `gatewayLogTail` | fn | 读网关日志尾部（面板排障用；只读最后 N 行，不整份加载）。 |
| 14791 | `refreshGatewayIfEnabled` | fn |  |
| 14830 | `tunnelPaths` | fn |  |
| 14840 | `tunnelReadEnabled` | fn |  |
| 14847 | `tunnelSetEnabled` | fn |  |
| 14857 | `tunnelConfigInfo` | fn | 从 frpc.toml 取 admin API 口子与远端映射（配置是用户可改的，所以每次都读盘，不缓存）。 |
| 14861 | `num` | const |  |
| 14862 | `str` | const |  |
| 14878 | `tunnelProbe` | fn |  |
| 14912 | `tunnelStatus` | fn |  |
| 14919 | `proxies` | const |  |
| 14943 | `tunnelStart` | fn | 启动隧道子进程（stdio 用 ['ignore','pipe','pipe']：本环境给子进程建 stdin 管道会 EBUSY）。 |
| 14985 | `tunnelScheduleRestart` | fn | 退避重拉：3s 起，每次 ×1.6，封顶 60s；连续 20 次仍失败就停手等人工。 |
| 15010 | `tunnelStop` | fn |  |
| 15040 | `tunnelLogTail` | fn | 读隧道日志尾部（面板排障用）。 |
| 15060 | `refreshTunnelIfEnabled` | fn | 启动时：用户启用过就自动拉起（与网关 autoStart 同模式；未安装则静默跳过）。 |
| 15097 | `stashDir` | fn | ================= 暂存提示词（stash）辅助 ================= |
| 15102 | `safeKey` | fn | 与 /api/stash 写入时相同的 key 生成规则：safe(uid) + '__' + safe(conversationId) |
| 15107 | `listStashRecords` | fn | 扫描 stash 目录，返回全部暂存记录（按 savedAt 倒序）及 uid -> nickname 映射 |
| 15134 | `stashFilePath` | fn | key 文件名校验：替换非法字符但不截断（key 本身由 safe() 逐段限制长度，可能超过 80 字符） |
| 15140 | `stashRecordByKey` | fn |  |
| 15147 | `fetchConvNames` | fn | 通过 CDP 抓取侧边栏会话列表，返回 conversationId -> 会话名 映射（用于筛选下拉展示会话名而非 id） |
| 15175 | `deleteStashRecord` | fn | 删除单条暂存记录（删文件 + 同步 stash-index.json） |
| 15198 | `buildBusyExpr` | fn |  |
| 15209 | `visibleIn` | fn | 误判空闲会在回复中输入，正文/图片回填容易失败，这是原设计刻意保守的原因。 |
| 15236 | `waitAiIdle` | fn | 等待 AI 空闲；超时返回 false |
| 15247 | `busy` | const |  |
| 15278 | `resolveUsageBoardPython` | fn | 解析可用的 python：环境变量 → 托管 venv → 托管 base（版本目录）→ PATH 兜底。 |
| 15300 | `latestUsageBoardHtml` | fn | usage-board 目录里最新一份看板 HTML 文件名；没有则返回 null。 |
| 15311 | `latestUsageUnifiedHtml` | fn | 统一用量看板的产物：unified-board-<stamp>.html。 |
| 15325 | `creditUsageQuery` | fn |  |
| 15333 | `readUsageStatusJson` | fn |  |
| 15338 | `runUsageStatusExtractor` | fn | 跑一次第三方抽取器（只为补充指标）。失败/超时都只返回 ok:false，绝不抛。 |
| 15344 | `done` | const |  |
| 15366 | `builtinAssetsDir` | fn |  |
| 15382 | `builtinWallpaperSource` | fn |  |
| 15391 | `initBuiltinAssets` | fn |  |
| 15626 | `listThemes` | fn | 主题列表（内置 + 用户自定义；自定义文件与内置同名时以文件为准，不重复列出） |
| 15653 | `getTheme` | fn | 取主题完整定义（含 colors）。优先读 themes/ 目录的自定义文件（可覆盖内置同名主题），否则回退内置 |
| 15686 | `releaseThemeByCdp` | fn | 原生外观归 WorkBuddy 管理。切号不迁移偏好；重连只恢复已开启的插件样式。 |
| 15692 | `restoreSavedTheme` | fn |  |
| 15728 | `loadThemePatches` | fn |  |
| 15744 | `themeExtrasCss` | fn | 主题附加样式：从 theme-patches.js 热加载，不硬编码在此 |
| 15756 | `loadThemeVars` | fn |  |
| 15772 | `themeVarsCss` | fn | 生成变量别名 CSS：isDark 时 darkOnly 条目加 html[data-theme="dark"] 前缀；浅色主题跳过 darkOnly 条目 |
| 15776 | `declOf` | const |  |
| 15787 | `lead` | const |  |
| 15795 | `readBackgroundBlur` | fn |  |
| 15807 | `themeMetaFile` | fn | 主题元数据文件位置：兼容 themes/<id>.json 与 themes/<id>/theme.json。 |
| 15816 | `streamVideoBodyToFile` | fn | 流式落盘视频上传，保留文件头用于格式嗅探。 |
| 15820 | `finish` | const |  |
| 15853 | `applyVideoWallpaperByCdp` | fn | 把视频层装入渲染进程；key 未变时复用已加载的 blob。 |
| 15877 | `disposeVideoWallpaperByCdp` | fn | 摘掉视频层（切回图片壁纸 / 移除视频 / 关闭接管）。 |
| 15889 | `writeThemeVideoMeta` | fn |  |
| 15898 | `handleThemeVideoUpload` | fn |  |
| 15936 | `handleThemeVideoDelete` | fn |  |
| 15955 | `applyThemeByCdp` | fn |  |
| 15964 | `colors` | const |  |
| 16081 | `captureView` | fn |  |
| 16083 | `field` | fn |  |
| 16086 | `attr` | fn |  |
| 16200 | `clearComposerByCdp` | fn |  |
| 16253 | `fnv1a32` | fn |  |
| 16270 | `composerDraftHash` | fn |  |
| 16287 | `composerDraftExpr` | fn |  |
| 16323 | `codeBuddySubmitExpr` | fn |  |
| 16352 | `composerDraftConsumed` | fn |  |
| 16383 | `composerSendExpr` | const |  |
| 16387 | `fiberOf` | fn |  |
| 16395 | `isStore` | fn |  |
| 16452 | `sendStashToComposer` | fn |  |
| 16458 | `guardedSend` | const |  |
| 16461 | `allItems` | const |  |
| 16470 | `s` | const |  |
| 16623 | `countBlocks` | const |  |
| 16633 | `pasteAndVerify` | const | 通用「合成 paste 后轮询验证 contentblock 增加」 |
| 16679 | `name` | const |  |
| 16695 | `disp` | const |  |
| 16727 | `visible` | fn |  |
| 16800 | `probeSendButton` | const | React may need more than one frame to enable the official send button. |
| 16814 | `readDraft` | const |  |
| 16822 | `draftConsumed` | const |  |
| 16825 | `awaitDraftConsumed` | const | 点击 / 接口调用之后统一的「草稿被吃掉了吗」等待（两条路径共用同一个判据）。 |
| 16936 | `fetchResource` | fn |  |
| 16970 | `data` | const |  |
| 16973 | `accounts` | const |  |
| 17005 | `fetchEnterpriseResource` | fn |  |
| 17051 | `robustFetchEnterpriseResource` | fn |  |
| 17074 | `resolveEnterpriseId` | fn |  |
| 17102 | `retryDelay` | const |  |
| 17106 | `robustFetchResource` | fn | 重试耗尽仍失败才抛出，由上层按现有错误路径处理。 |
| 17139 | `fetchCredits` | fn |  |
| 17198 | `refreshCreditRotationAccounts` | fn |  |
| 17225 | `rememberCreditRotation` | fn |  |
| 17237 | `cachedCreditRotationAccounts` | fn |  |
| 17249 | `listDailyUsage` | fn |  |
| 17255 | `syncCurrentCreditUsage` | fn |  |
| 17258 | `task` | const |  |
| 17304 | `exportSecretKey` | fn |  |
| 17308 | `decryptLegacyExport` | fn |  |
| 17326 | `activateAccountForGrowth` | fn |  |
| 17362 | `handleApiRoute` | fn |  |
| 17733 | `currentHealth` | const |  |
| 17838 | `owned` | const |  |
| 18566 | `buildContextTiers` | const | 面板自己的 6 档预设不受影响（那是我们自己的下拉，不读这个数组）。 |
| 18788 | `uid` | const |  |
| 18856 | `d` | const |  |
| 18930 | `html` | const |  |
| 19034 | `runtimeScriptCompat` | fn |  |
| 19036 | `read` | const |  |
| 19338 | `uid` | const |  |
| 19492 | `dayOf` | const | 积分窗口与 token 窗口取同一个区间：分子分母同区间，否则 credit/1k 会被拉偏。 |
| 19550 | `finish` | const |  |
| 19627 | `pad` | const |  |
| 19635 | `prune` | const |  |
| 19736 | `active` | const |  |
| 19737 | `changed` | const |  |
| 19825 | `worker` | const |  |
| 19862 | `uid` | const |  |
| 20529 | `probeModelEndpoint` | fn | 2xx/3xx/401/403/400/405 视为端点真实命中并立即返回；404/5xx/网络错误则继续尝试下一个候选。 |
| 20894 | `run` | const |  |
| 21145 | `targetUid` | const |  |
| 21174 | `targetUid` | const |  |
| 21556 | `id` | const |  |
| 21845 | `uid` | const |  |
| 21846 | `conv` | const |  |
| 21847 | `safe` | const |  |
| 21853 | `items` | const |  |
| 21916 | `key` | const |  |
| 21929 | `key` | const |  |
| 21944 | `key` | const |  |
| 22001 | `uid` | const |  |
| 22256 | `handleApi` | fn |  |
| 22257 | `failure` | const |  |
| 22288 | `stopCaffeinate` | fn |  |
| 22308 | `stopUserActivity` | fn | 停止防锁屏：清除续期定时器并杀掉 -u 进程（UserIsActive 断言随之释放） |
| 22316 | `startUserActivityLoop` | fn | 无需辅助功能权限（-u 走系统 IOKit 用户活动断言）。 |
| 22319 | `tick` | const |  |
| 22331 | `startCaffeinate` | fn |  |
| 22362 | `applySleepMode` | fn |  |
| 22391 | `sleepNow` | fn |  |
| 22412 | `restoreSleepMode` | fn |  |
| 22423 | `startServer` | fn |  |
| 22608 | `cleanup` | const |  |
| 22625 | `tryListen` | const |  |
| 22725 | `cleanupClientTmpOnce` | fn | 上游没有回收机制 ⇒ 这里启动跑一次 + 每 24h 一次，只删超过 7 天的条目。 |
| 22782 | `runAutomationSchedules` | fn |  |

## scripts/inject.js  （27695 行 / 1158 个函数）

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
| 2115 | `wbsSystemLanguage` | fn |  |
| 2119 | `wbsNormalizeLanguage` | fn |  |
| 2124 | `escapeRegExp` | fn |  |
| 2125 | `wbsI18nBuildMatchers` | fn |  |
| 2162 | `wbsTranslateString` | fn |  |
| 2218 | `wbsAutoHiddenInList` | fn |  |
| 2222 | `wbsIsBuiltinAutomation` | fn |  |
| 2232 | `wbsBuiltinAutomationText` | fn |  |
| 2300 | `wbsAutomationText` | fn |  |
| 2305 | `wbsAutomationEditedText` | fn |  |
| 2327 | `wbsErrGate` | fn |  |
| 2346 | `wbsReportErr` | fn |  |
| 2390 | `wbsClientVersion` | fn |  |
| 2530 | `isIdentityExpired` | fn | 今日签到状态展示：账号卡片底部与积分余额并列显示 |
| 2547 | `accountHealthLocked` | fn | 那个看 tokenExpiresAt / 签到 401，这个看 daemon 下发的账号健康视图）。 |
| 2552 | `esc` | fn |  |
| 2553 | `escAttr` | fn |  |
| 2557 | `summarizeCreditDays` | fn | 同一天可能由多个账号的额度凑成 —— 分桶时保留逐账号明细，悬浮时才能看出归属。 |
| 2559 | `add` | fn |  |
| 2592 | `creditOpacity` | fn |  |
| 2601 | `createAvatarLibrary` | fn |  |
| 2603 | `validImage` | fn |  |
| 2619 | `snapshot` | fn |  |
| 2620 | `commit` | fn |  |
| 2627 | `select` | method |  |
| 2631 | `add` | method |  |
| 2638 | `remove` | method |  |
| 2647 | `resolveAvatarChoice` | fn |  |
| 2653 | `checkinHtml` | fn |  |
| 2674 | `isGrowthActiveToday` | fn |  |
| 2680 | `activityStreakHtml` | fn |  |
| 2691 | `isKnownActivityStreak` | fn |  |
| 2695 | `el` | fn |  |
| 2702 | `maskPhone` | fn |  |
| 2708 | `fmtTime` | fn |  |
| 2718 | `initial` | fn |  |
| 2724 | `api` | fn |  |
| 2753 | `collectAll` | fn | 调试：递归收集所有元素（含 shadowRoot 与同域 iframe），用于抓取输入框内容 |
| 2767 | `allElements` | fn |  |
| 2780 | `captureComposer` | fn | 调试：抓取 WorkBuddy 输入框当前内容（文字/图片/附件/连接器/skill） |
| 2839 | `findComposer` | fn |  |
| 2849 | `findComposerRaw` | fn |  |
| 2896 | `composerHasContent` | fn | composerTextFromTree 跳过这两类装饰子树。 |
| 2904 | `getComposerContent` | fn | 干净地抓取输入框内容：只取 Slate 节点（不受页面装饰干扰） |
| 2920 | `getConversationId` | fn | 尽量拿到当前会话 id（URL / 当前布局选中会话 / 标题兜底） |
| 2935 | `build` | fn |  |
| 2941 | `mountPersistentOverlay` | fn |  |
| 2949 | `send` | method |  |
| 2970 | `removeTimer` | fn |  |
| 2974 | `setBuildTimeout` | fn |  |
| 2982 | `setBuildInterval` | fn |  |
| 2989 | `requestBuildFrame` | fn |  |
| 2998 | `listen` | fn |  |
| 3005 | `toast` | fn |  |
| 3009 | `receiveToast` | fn |  |
| 3044 | `switchFlowAccountLabel` | fn |  |
| 3052 | `switchFlowMaskEl` | fn |  |
| 3054 | `setFlowText` | fn |  |
| 3058 | `setFlowAttr` | fn |  |
| 3064 | `setFlowDisabled` | fn |  |
| 3068 | `buildSwitchFlowMask` | fn |  |
| 3123 | `copyProgressNote` | fn |  |
| 3135 | `renderSwitchFlow` | fn |  |
| 3239 | `cancelSwitchFlow` | fn |  |
| 3265 | `scheduleSwitchFlowPoll` | fn |  |
| 3270 | `pollSwitchFlow` | fn |  |
| 3308 | `isVisibleHealthNode` | fn |  |
| 3316 | `findBlockingPrompt` | fn |  |
| 3345 | `findSessionError` | fn |  |
| 3365 | `readAssistantHealth` | fn |  |
| 3396 | `setSessionHealthResult` | fn |  |
| 3419 | `scanSessionHealth` | fn |  |
| 3496 | `summary` | method |  |
| 3497 | `active` | method |  |
| 3498 | `generation` | method |  |
| 3499 | `root` | method |  |
| 3503 | `summary` | method |  |
| 3504 | `active` | method |  |
| 3505 | `generation` | method |  |
| 3506 | `root` | method |  |
| 3511 | `isUsableThemeAuditRoot` | fn |  |
| 3520 | `findThemeAuditRoot` | fn |  |
| 3531 | `syncThemeAuditRoot` | fn |  |
| 3553 | `applyI18n` | fn |  |
| 3598 | `setLanguage` | fn |  |
| 3627 | `applyInjectedI18n` | fn |  |
| 3886 | `qpDiag` | fn | 面板关闭/重开：点击选项（发送/编辑/任意项）后关闭面板；重新进入按钮区恢复 hover 可展示 |
| 3899 | `mountExplorePopover` | fn | keeps it above the usage summary even when the composer creates its own layer. |
| 3905 | `listen` | fn |  |
| 3909 | `cancelClose` | fn |  |
| 3910 | `close` | fn |  |
| 3911 | `open` | fn |  |
| 3921 | `delayedClose` | fn |  |
| 3944 | `acMenuClose` | fn |  |
| 3959 | `readMessageNavigationEnabled` | fn |  |
| 3962 | `writeMessageNavigationEnabled` | fn |  |
| 3965 | `readSelectionQuoteEnabled` | fn |  |
| 3968 | `writeSelectionQuoteEnabled` | fn |  |
| 3971 | `readForkEnabled` | fn |  |
| 3974 | `writeForkEnabled` | fn |  |
| 3977 | `readComposerStatsEnabled` | fn |  |
| 3980 | `writeComposerStatsEnabled` | fn |  |
| 4000 | `sessionControlsState` | fn |  |
| 4010 | `applySessionModule` | fn |  |
| 4049 | `syncSessionModule` | fn |  |
| 4062 | `setSessionSwitchWire` | fn | 开关切换：写 daemon 并回应用户界（设置失败回滚 UI 状态） |
| 4095 | `selectionQuoteElement` | fn | WorkBuddy 的 selection-quote renderer 会通过 InputContextTag 自己渲染消息图标。 |
| 4110 | `selectionQuoteBlock` | fn |  |
| 4127 | `hideSelectionQuoteButton` | fn |  |
| 4132 | `updateSelectionQuoteButton` | fn |  |
| 4155 | `scheduleSelectionQuoteButton` | fn |  |
| 4161 | `insertSelectionQuote` | fn |  |
| 4181 | `setupSelectionQuote` | fn |  |
| 4222 | `createQuickPhraseSorter` | fn | 返回一个 cleanup 函数：重建列表前调用，摘掉 document/window 级监听，防止处理器堆积。 |
| 4225 | `listen` | fn |  |
| 4229 | `rows` | fn |  |
| 4230 | `cancelAnimations` | fn |  |
| 4231 | `move` | fn |  |
| 4250 | `preview` | fn |  |
| 4262 | `stopScroll` | fn |  |
| 4263 | `scrollStep` | fn |  |
| 4273 | `finish` | fn |  |
| 4278 | `restore` | fn |  |
| 4279 | `cancel` | fn |  |
| 4332 | `renderQpList` | fn | 增强页快捷短语列表渲染（含批量模式） |
| 4427 | `renderExploreOptions` | fn | 发送按钮面板选项 = 快捷短语列表；点击项经 CDP 发送该短语（替换式，发完默认关面板） |
| 4524 | `closePhraseDialogs` | fn |  |
| 4530 | `setupQpDialogFocus` | fn |  |
| 4537 | `close` | fn |  |
| 4560 | `openQpEdit` | fn | 新增/编辑快捷短语弹窗（参考账号导出弹窗；textarea 最多 5 行 / 500 字） |
| 4606 | `confirmQpDelete` | fn | 删除二次确认弹窗（支持单选/批量） |
| 4624 | `closeQpDel` | fn |  |
| 4652 | `findActionRow` | fn | 定位输入框操作栏（含 voice-mic-wrap 的父容器） |
| 4682 | `findSendButton` | fn | 操作栏最右侧的「圆形可点击」元素才是发送按钮（左侧还可能有增强提示词/停止等圆形按钮） |
| 4710 | `isSendDisabled` | fn | 发送按钮是否处于「禁用」态（输入框为空时官方会禁用它） |
| 4721 | `insertStash` | fn | 新版或旧版内联工具栏存在时放进工具栏；带 voice-mic-wrap 的旧布局保持固定定位。 |
| 4750 | `isComposerAnchorVisible` | fn |  |
| 4759 | `positionExplore` | fn | 探索菜单按钮：位于暂存提示词按钮右侧（与暂存同款圆钮、发送图标，hover 悬浮菜单弹窗） |
| 4767 | `syncNativeStashLabelWidth` | fn | CodeBuddy 原生按钮宽 24px、文字放大后会溢出：把量到的宽度写进自定义属性，CSS 用它做展开宽度。 |
| 4775 | `applyThemeButtonColors` | fn |  |
| 4782 | `positionStash` | fn |  |
| 4849 | `removeStash` | fn |  |
| 4854 | `isWelcomePage` | fn | 用户要求欢迎页不展示暂存提示词按钮（欢迎页输入框只是快速提问入口，不需要暂存）。 |
| 4863 | `shouldShowStash` | fn | 欢迎页一律不显示。 |
| 4873 | `isLatestGen` | fn |  |
| 4882 | `sessionId` | fn |  |
| 4886 | `currentStream` | fn |  |
| 4891 | `draw` | fn |  |
| 4969 | `toggle` | fn |  |
| 4974 | `reset` | fn |  |
| 4977 | `place` | fn |  |
| 5004 | `readCost` | fn |  |
| 5017 | `refresh` | fn |  |
| 5018 | `tick` | fn |  |
| 5030 | `setEnabled` | fn |  |
| 5055 | `syncStash` | fn |  |
| 5092 | `watchSend` | fn |  |
| 5106 | `watchRow` | fn |  |
| 5125 | `guardSessionChange` | fn | 标签同步只对当前会话生效（syncQueueTags 内按 sessionId 过滤），旧会话的标签由面板重渲染自然清除。 |
| 5134 | `createMessageNavigation` | fn | 会话消息导航：完整索引来自 controller.messageStore，DOM 仅用于判断当前可见位置。 |
| 5168 | `messageText` | fn | （换行、缩进、列表、代码块全靠空白表达），导致详情浮层里全挤成一坨。 |
| 5189 | `ensureRoot` | fn |  |
| 5233 | `position` | fn |  |
| 5254 | `setActive` | fn |  |
| 5265 | `hideTooltip` | fn |  |
| 5276 | `showTooltip` | fn |  |
| 5314 | `render` | fn |  |
| 5332 | `updateActive` | fn |  |
| 5367 | `scheduleActive` | fn |  |
| 5384 | `refreshFromStore` | fn |  |
| 5409 | `unbindStore` | fn |  |
| 5422 | `bindAdapter` | fn |  |
| 5439 | `sync` | fn |  |
| 5489 | `setEnabled` | fn |  |
| 5504 | `turnForButton` | fn |  |
| 5509 | `navigateToTurn` | fn |  |
| 5520 | `dragIndexAt` | fn |  |
| 5531 | `onNavPointerDown` | fn |  |
| 5543 | `onNavPointerMove` | fn |  |
| 5551 | `finishNavDrag` | fn |  |
| 5573 | `onNavPointerUp` | fn |  |
| 5574 | `onNavPointerCancel` | fn |  |
| 5575 | `onPointerOver` | fn |  |
| 5580 | `onPointerOut` | fn |  |
| 5586 | `onFocusIn` | fn |  |
| 5590 | `onFocusOut` | fn |  |
| 5594 | `onClick` | fn |  |
| 5606 | `onKeyDown` | fn |  |
| 5615 | `onWindowChange` | fn |  |
| 5649 | `hideForkTooltip` | fn |  |
| 5650 | `showForkTooltip` | fn |  |
| 5668 | `syncForkButtons` | fn |  |
| 5690 | `scheduleForkButtons` | fn |  |
| 5776 | `wbsPanelShown` | fn | 因此：① 只在可见时做面板内的工作；② 只对「与注入功能相关」的 mutation 反应。 |
| 5782 | `wbsTabActive` | fn |  |
| 5788 | `wbsMutationsRelevant` | fn |  |
| 5805 | `syncGlassComposerTriggerBackgrounds` | fn | 毛玻璃主题下按实际节点写入内联透明背景，并在节点重建时重新应用。 |
| 5826 | `onDomChange` | fn |  |
| 5842 | `onInputSync` | fn |  |
| 5873 | `scheduleDomChange` | fn |  |
| 5907 | `acLimitBannerPresent` | fn |  |
| 5919 | `acLimitWatchTick` | fn |  |
| 5956 | `readFabBottom` | fn |  |
| 5963 | `clampFabBottom` | fn |  |
| 5968 | `clampFabRight` | fn |  |
| 5973 | `applyFabPosition` | fn |  |
| 5986 | `scheduleFabPos` | fn |  |
| 5994 | `positionFab` | fn |  |
| 6012 | `fixWidgetIframeBg` | fn |  |
| 6045 | `syncModernQueueSnapshot` | fn |  |
| 6151 | `dropModernOptimisticItem` | fn |  |
| 6165 | `getModernQueueSnapshot` | fn |  |
| 6180 | `findWbsAdapter` | fn |  |
| 6223 | `get` | method |  |
| 6234 | `bootstrapModernQueueBridge` | fn |  |
| 6259 | `waitForModernQueueAdapter` | fn | 第二次点击会得到两条。这里异步等待官方 adapter + 当前会话，不阻塞渲染主线程。 |
| 6263 | `probe` | fn |  |
| 6286 | `warmModernQueueAdapter` | fn | 后台预热只做只读查找，不触碰用户操作；点击路径随后直接复用缓存。 |
| 6298 | `handleModernQueueActionClick` | fn |  |
| 6329 | `stashSigs` | fn |  |
| 6335 | `stashIds` | fn |  |
| 6341 | `recordStashQueueItem` | fn |  |
| 6370 | `isStashItem` | fn | 判断一个 queue item 是否为「暂存提示词」消息（按文本签名匹配，仅当前会话） |
| 6383 | `syncQueueDomIds` | fn |  |
| 6410 | `syncQueueTags` | fn | 同步标签（仅当前会话的暂存签名）。只做幂等 DOM 插入/移除，不改 React 属性。 |
| 6441 | `watchQueueOrder` | fn |  |
| 6457 | `stashOrderValid` | fn | 顺序合规判定：按 order 排序的 pending 项中，第一个不是暂存项（即普通项在最前） |
| 6468 | `guardStashedPause` | fn |  |
| 6617 | `enforceStashOrder` | fn |  |
| 6659 | `wrapQueueReorder` | fn | 兼容旧调用点（onDomChange/onInputSync/setTimeout 仍调用旧函数名，改为内部转发） |
| 6664 | `clearModernComposerDraft` | fn | 暂存会话完全一致的 store；持久化键删除是官方 store 更新未同步落盘时的窄兜底。 |
| 6703 | `clearComposerViaOnChange` | fn | 直接清 store/onChange 有渲染进程风险——一律跳过（输入框留着内容，用户可见可清）。 |
| 6790 | `saveAutomationDraft` | fn | rich blocks in the existing stash format; only status crosses CDP. |
| 6808 | `withQueueTimeout` | fn | 队列操作超时包装：WorkBuddy 内部 Promise 可能永不 settle，超时后走本地暂存兜底，避免"卡死" |
| 6823 | `enqueueToWorkBuddyQueue` | fn |  |
| 6894 | `crumb` | fn |  |
| 6981 | `robotDrawing` | fn |  |
| 6986 | `robotSamples` | fn |  |
| 7001 | `mountRobotFace` | fn | Only observe the visible composer control. A stop button disappearing is not a success sig |
| 7008 | `isReplying` | fn |  |
| 7011 | `paint` | fn |  |
| 7036 | `readControl` | fn |  |
| 7043 | `sync` | fn |  |
| 7062 | `schedule` | fn |  |
| 7125 | `bind` | fn |  |
| 7132 | `visitUpdates` | fn |  |
| 7150 | `findUsage` | fn |  |
| 7168 | `blockText` | fn |  |
| 7178 | `maxOf` | fn |  |
| 7187 | `consume` | fn |  |
| 7222 | `handleConversation` | fn |  |
| 7232 | `subscribe` | fn |  |
| 7261 | `status` | fn |  |
| 7295 | `destroy` | fn |  |
| 7324 | `maxW` | fn |  |
| 7325 | `maxH` | fn |  |
| 7326 | `apply` | fn |  |
| 7361 | `endDrag` | fn |  |
| 7399 | `preloadAutomationDiscovery` | fn |  |
| 7405 | `findCreditSegment` | fn |  |
| 7414 | `ensureStatusPopover` | fn |  |
| 7425 | `hideStatusPopover` | fn |  |
| 7433 | `positionStatusPopover` | fn |  |
| 7464 | `showStatusPopover` | fn |  |
| 7477 | `creditOwnersPopoverHtml` | fn |  |
| 7488 | `hideCreditTooltip` | fn |  |
| 7505 | `rotationReminderEnabled` | fn |  |
| 7570 | `setupFoldCard` | fn | onChange(collapsed) 供调用方同步图标 / aria-label / 浮层；返回 setCollapsed 供程序化开合。 |
| 7581 | `apply` | fn |  |
| 7645 | `syncOpsDot` | fn |  |
| 7651 | `setOpsFlag` | fn | 供 renderFailoverCard / renderContextAuditCard 回填（函数声明会提升，可以先用后定义） |
| 7658 | `placeOpsPopover` | fn | 不用 fixed —— .wbs-panel 的 backdrop-filter 会把它降格成「相对面板」的绝对定位。 |
| 7672 | `setOpsPopover` | fn |  |
| 7718 | `idleMinutesText` | fn |  |
| 7729 | `fillIdleSummary` | fn | （命中词条后还会吞掉紧随的空格）。标签走整句词条，账号名/数字放 skip 子树。 |
| 7732 | `label` | fn |  |
| 7737 | `data` | fn |  |
| 7743 | `sep` | fn |  |
| 7744 | `gap` | fn |  |
| 7755 | `renderIdleCard` | fn |  |
| 7801 | `refreshIdleCard` | fn |  |
| 7809 | `saveIdleCard` | fn |  |
| 7869 | `failoverClock` | fn |  |
| 7874 | `failoverAccountLabel` | fn |  |
| 7883 | `failoverReasonText` | fn | 后端 reason（英文码）→ 一句整句中文词条。半句不命中词典，会被短词撕开。 |
| 7896 | `failoverDataRow` | fn | 拼在一起的账号名会被词典就地替换（「账号B」→「AccountB」，数据被当文案翻了）。 |
| 7910 | `failoverWindowRows` | fn | 前端不自己算窗口（两个时钟会对不上）—— 只挑出还没到期的那些。 |
| 7926 | `renderFailoverCard` | fn |  |
| 7974 | `refreshFailoverCard` | fn |  |
| 8036 | `caFindingRows` | fn | fix.kind 三态：auto=一键执行 / paste=复制指令粘给 AI / manual=只有建议文本。 |
| 8094 | `runContextFix` | fn | auto 类：直接调路由落地。前端**只传 fixId**，路径由后端算（避免面板成为任意路径移动的入口）。 |
| 8117 | `copyFixPrompt` | fn | paste 类：把 prompt 复制走 —— 老叶拿到直接粘给我就能执行，不用自己组织语言。 |
| 8120 | `done` | fn |  |
| 8125 | `fallback` | fn |  |
| 8148 | `renderContextAuditCard` | fn |  |
| 8198 | `loadContextAuditCard` | fn |  |
| 8224 | `openHandoff` | fn | 先选择来源，确认草稿后才写剪贴板。切换来源需要重新打开，避免覆盖编辑中的草稿。 |
| 8257 | `note` | fn |  |
| 8258 | `selectAll` | fn |  |
| 8259 | `close` | fn |  |
| 8277 | `resetPreview` | fn |  |
| 8390 | `openInheritance` | fn |  |
| 8430 | `note` | fn |  |
| 8431 | `close` | fn |  |
| 8437 | `fmtDate` | fn |  |
| 8440 | `paintGlobal` | fn |  |
| 8470 | `accountLabel` | fn |  |
| 8474 | `refresh` | fn |  |
| 8543 | `openAccountOrderModal` | fn |  |
| 8570 | `close` | fn |  |
| 8575 | `drawRows` | fn |  |
| 8584 | `move` | fn |  |
| 8590 | `syncMode` | fn |  |
| 8669 | `setupCreditSummary` | fn |  |
| 8679 | `hide` | fn |  |
| 8684 | `deferHide` | fn |  |
| 8685 | `show` | fn |  |
| 8744 | `openOfficialGrowthCenter` | fn |  |
| 8750 | `confirmCurrentGrowthAccount` | fn |  |
| 8761 | `setupAccountNotePopover` | fn |  |
| 8778 | `trigger` | fn |  |
| 8779 | `dirty` | fn |  |
| 8780 | `update` | fn |  |
| 8787 | `hide` | fn |  |
| 8802 | `position` | fn |  |
| 8814 | `show` | fn |  |
| 8835 | `deferHide` | fn |  |
| 8843 | `submit` | fn |  |
| 8915 | `setupDailyProgressPopover` | fn |  |
| 8922 | `findRing` | fn |  |
| 8930 | `hide` | fn |  |
| 8940 | `deferHide` | fn |  |
| 8950 | `show` | fn |  |
| 8968 | `updateDailyTravelCountdowns` | fn |  |
| 9077 | `setupModelRateLimitPopover` | fn |  |
| 9084 | `findBadge` | fn |  |
| 9092 | `hide` | fn |  |
| 9105 | `deferHide` | fn |  |
| 9115 | `show` | fn |  |
| 9127 | `showSummary` | fn |  |
| 9210 | `closeSecureTransferModal` | fn |  |
| 9214 | `openSecureTransferModal` | fn |  |
| 9253 | `selectedIds` | fn |  |
| 9254 | `syncSelection` | fn |  |
| 9374 | `downloadTransfer` | fn |  |
| 9391 | `readTransferFile` | fn |  |
| 9400 | `copyPlainText` | fn |  |
| 9420 | `onExportAccounts` | fn | 导出账号：密码必填，daemon 使用随机 salt 加密后触发浏览器下载。 |
| 9436 | `onConfirm` | method |  |
| 9449 | `onImportFile` | fn | 导入账号：读文件后输入密码；空密码仅对历史 workdaddy 格式有效。 |
| 9473 | `openAccountImportChoice` | fn |  |
| 9493 | `sync` | fn |  |
| 9515 | `formatTokenCount` | fn |  |
| 9524 | `usageTrendChartHtml` | fn |  |
| 9532 | `usageTrendColors` | fn |  |
| 9539 | `resolveUsageColor` | fn |  |
| 9552 | `usagePieData` | fn |  |
| 9567 | `usagePieHtml` | fn |  |
| 9572 | `percent` | fn |  |
| 9573 | `description` | fn |  |
| 9574 | `legendRow` | fn |  |
| 9601 | `wireUsagePies` | fn |  |
| 9605 | `clear` | fn |  |
| 9610 | `preview` | fn |  |
| 9639 | `usageTrendGroups` | fn |  |
| 9661 | `renderUsageBreakdown` | fn |  |
| 9711 | `renderUsageTrendChart` | fn |  |
| 9783 | `hideTooltip` | fn |  |
| 9784 | `showTooltip` | fn |  |
| 9825 | `usageTimeSegmentHtml` | fn |  |
| 9833 | `onTokenStats` | fn |  |
| 9855 | `closeStats` | fn |  |
| 9884 | `usageDays` | fn |  |
| 9901 | `renderCredits` | fn |  |
| 9935 | `setCreditBusy` | fn |  |
| 9942 | `creditQueryFailed` | fn |  |
| 9949 | `showCreditJob` | fn |  |
| 9969 | `pollCreditJob` | fn |  |
| 9982 | `loadCredits` | fn |  |
| 10032 | `load` | fn | 就失去了入口 ⇒ 死代码里的副本永远看不到，只会与真实现漂移，故摘掉。 |
| 10089 | `shellIcon` | fn | including late-mounted extensions. No duplicate IDs or alternate routing. |
| 10093 | `mountPanelShell` | fn |  |
| 10114 | `label` | fn |  |
| 10118 | `caption` | fn |  |
| 10125 | `dismiss` | fn |  |
| 10130 | `sync` | fn |  |
| 10168 | `outside` | fn |  |
| 10178 | `closeTaskLayers` | fn |  |
| 10182 | `bindPanelLayer` | fn |  |
| 10194 | `onKey` | fn |  |
| 10208 | `release` | fn |  |
| 10221 | `setDecisionTone` | fn |  |
| 10234 | `decisionError` | fn |  |
| 10255 | `perfTableHtml` | fn |  |
| 10293 | `onThinkingPerf` | fn |  |
| 10315 | `closePerf` | fn |  |
| 10329 | `load` | fn | 首屏慢（要扫 traces，首次 3–8 秒）⇒ 先渲染骨架再异步填表，绝不阻塞面板。 |
| 10363 | `wbsIsDarkTheme` | fn | 三维筛选（日期 × 账号 × 模型）与全部图表都在 HTML 内完成（数据内嵌 ⇒ 切筛选零延迟、断网可用）。 |
| 10375 | `onUsageBoard` | fn |  |
| 10408 | `boardUrl` | fn |  |
| 10412 | `closeBoard` | fn |  |
| 10426 | `showOverlay` | fn |  |
| 10427 | `hideOverlay` | fn |  |
| 10428 | `syncSrcBtn` | fn |  |
| 10429 | `loadBoard` | fn |  |
| 10442 | `fmtBoardTime` | fn |  |
| 10445 | `p2` | fn |  |
| 10448 | `generateBoard` | fn |  |
| 10488 | `panelText` | fn |  |
| 10489 | `updatePanelLabels` | fn |  |
| 10498 | `setQuickView` | fn |  |
| 10545 | `rememberTab` | fn |  |
| 10548 | `readPanelTab` | fn |  |
| 10560 | `restorePanelTab` | fn |  |
| 10586 | `selfRepairTipSeen` | fn |  |
| 10589 | `writeSelfRepairTipSeen` | fn |  |
| 10592 | `setSelfRepairTabDot` | fn |  |
| 10596 | `dismissSelfRepairScriptTip` | fn |  |
| 10599 | `checkSelfRepairTipInit` | fn |  |
| 10612 | `checkSelfRepairTabVisit` | fn |  |
| 10625 | `switchTab` | fn |  |
| 10691 | `buildAutomationPane` | fn |  |
| 10695 | `defaultTask` | fn |  |
| 10698 | `triggerBadgesHtml` | fn |  |
| 10718 | `autoSyncSuffix` | fn | 纯数字 + 斜杠语言无关、不需要入典；但必须**拼在整句 label 之后**，否则短词条会把句子撕开。 |
| 10727 | `autoProtocolLabel` | fn |  |
| 10731 | `taskStatusLabel` | fn |  |
| 10743 | `lastRunLabel` | fn |  |
| 10749 | `runFor` | fn |  |
| 10750 | `selectedIds` | fn |  |
| 10754 | `matchesTask` | fn |  |
| 10762 | `taskFlag` | fn |  |
| 10770 | `selectableTasks` | fn |  |
| 10773 | `allSelected` | fn |  |
| 10774 | `syncBatchControls` | fn |  |
| 10782 | `render` | fn |  |
| 10858 | `load` | fn |  |
| 10861 | `renderExamples` | fn |  |
| 10875 | `loadAgentInfo` | fn |  |
| 10881 | `fuzzyTaskName` | fn |  |
| 10892 | `discoverySourceLabel` | fn |  |
| 10895 | `renderAutomationDiscovery` | fn |  |
| 10940 | `showAutomationDiscoveryGuide` | fn |  |
| 10950 | `showAutomationDiscovery` | fn |  |
| 10988 | `loadAutomationDiscovery` | fn |  |
| 11002 | `exampleById` | fn |  |
| 11005 | `generateAgentTask` | fn |  |
| 11023 | `finishSafetyReview` | fn |  |
| 11032 | `pollSafetyReview` | fn |  |
| 11047 | `startSafetyReview` | fn |  |
| 11058 | `closePanelModal` | fn |  |
| 11064 | `mountTaskLayer` | fn |  |
| 11068 | `close` | fn |  |
| 11073 | `showAutomationConfirm` | fn |  |
| 11097 | `showAutomationLogs` | fn |  |
| 11135 | `showEditor` | fn |  |
| 11161 | `syncScheduleFields` | fn |  |
| 11177 | `hideEditor` | fn |  |
| 11178 | `saveEditor` | fn |  |
| 11222 | `isScheduledSendTaskUI` | fn |  |
| 11225 | `schedPad2` | fn |  |
| 11226 | `schedLocalSlot` | fn |  |
| 11229 | `schedDefaultOnceAt` | fn |  |
| 11235 | `schedWhenLabel` | fn |  |
| 11246 | `schedConversationLabel` | fn |  |
| 11257 | `schedRequestFromTask` | fn | 任务被复制或改名后，meta.request 里的旧值不能回写到原任务。 |
| 11267 | `hideScheduledSend` | fn |  |
| 11269 | `showScheduledSend` | fn |  |
| 11327 | `whenValue` | fn |  |
| 11335 | `currentRequest` | fn |  |
| 11350 | `syncSummary` | fn |  |
| 11356 | `syncWhen` | fn |  |
| 11363 | `setTarget` | fn |  |
| 11376 | `fitConversationList` | fn | 行数按选项数取 2~6，选项少时不留一堆空行。 |
| 11391 | `renderConversations` | fn |  |
| 11405 | `loadConversations` | fn |  |
| 11426 | `saveScheduledSend` | fn |  |
| 11502 | `mountAutomationModal` | fn |  |
| 11527 | `showCapabilities` | fn |  |
| 11537 | `showExamples` | fn |  |
| 11546 | `syncDraft` | fn |  |
| 11558 | `showSelfRepairDialog` | fn |  |
| 11575 | `doCopy` | fn |  |
| 11616 | `exportAutomationTasks` | fn |  |
| 11625 | `importIssueLabel` | fn |  |
| 11635 | `showTaskImport` | fn |  |
| 11651 | `selected` | fn |  |
| 11652 | `syncSelection` | fn |  |
| 11669 | `readAutomationImport` | fn |  |
| 11684 | `startPicker` | fn |  |
| 11703 | `filterTasks` | fn |  |
| 11747 | `wbsOfficialEsc` | fn |  |
| 11753 | `wbsOfficialCardHTML` | fn |  |
| 11777 | `wbsOfficialEmpty` | fn |  |
| 11781 | `wbsLoadOfficial` | fn |  |
| 11911 | `showSelfRepairIntroBanner` | fn |  |
| 11923 | `closeBanner` | fn |  |
| 11937 | `isTaskSessionRecordUI` | fn |  |
| 11942 | `canonicalWorkspaceUI` | fn |  |
| 11959 | `sessionCopyAccountLabel` | fn |  |
| 11965 | `renderSessionCopyProgress` | fn |  |
| 11996 | `scheduleSessionCopyProgressPoll` | fn |  |
| 12000 | `pollActiveSessionCopyJob` | fn |  |
| 12019 | `fmtCostInt` | fn |  |
| 12021 | `renderSessionCostCard` | fn |  |
| 12050 | `metric` | fn |  |
| 12071 | `copyCurrentConversation` | fn | 取会话控制器复用本地既有 acFindConversationController（与成本卡同一个「当前会话」口径）。 |
| 12097 | `refreshSessionCost` | fn |  |
| 12134 | `settleCostFetch` | fn |  |
| 12146 | `startSessionCostPolling` | fn |  |
| 12155 | `stopSessionCostPolling` | fn |  |
| 12162 | `buildSessionsPane` | fn |  |
| 12296 | `renderSessionExport` | fn |  |
| 12318 | `renderExportReadFailure` | fn | 有限重试后给出明确出口：重试（重新轮询）/ 放弃（清空进度卡，恢复导出按钮）。 |
| 12333 | `pollSessionExport` | fn |  |
| 12362 | `cloudEls` | fn |  |
| 12374 | `cloudAccountName` | fn |  |
| 12382 | `renderCloudCard` | fn |  |
| 12433 | `checkCloudGhosts` | fn |  |
| 12455 | `runCloudPurge` | fn |  |
| 12484 | `wireCloudCard` | fn |  |
| 12504 | `loadSessionAccounts` | fn | 加载账号下拉（当前账号 + 全部备份账号 + 全部账号） |
| 12537 | `sessSizeFiltered` | fn | 账号总量是**全量口径**，跟筛选无关，所以它只认 sessionsState.totalBytes。 |
| 12552 | `sessMetaText` | fn | A10：每行「时间 · 体积」。体积读不出来的行**不显示**（不写成 0 B 冒充）。 |
| 12560 | `canRefreshSessions` | fn | 有勾选、在批量模式、有弹窗打开、或页面不可见时，一律不做静默刷新。 |
| 12569 | `refreshSessionsSilently` | fn |  |
| 12574 | `clearSessionResults` | fn | 搜索和体积筛选只能从当前账号、当前时间范围派生。切换范围时立即撤下旧行。 |
| 12585 | `loadSessions` | fn |  |
| 12649 | `renderSessions` | fn | 按空间分组渲染：每个空间最多显示 INIT 条 + 展开按钮（每次 +STEP）。 |
| 12667 | `canEditAutoCopy` | fn |  |
| 12671 | `sessSyncButton` | fn | 闭包外的变量在切片里不可见，用外部常量会挂。 |
| 12675 | `autoCopyButton` | fn |  |
| 12761 | `activeAutoCopyCount` | fn |  |
| 12767 | `updateSessFilterSummary` | fn |  |
| 12798 | `updateSessionSummary` | fn |  |
| 12817 | `updateAutoCopyAllButton` | fn |  |
| 12826 | `toggleAutoCopyAll` | fn |  |
| 12852 | `autoCopyRuleCounts` | fn |  |
| 12859 | `updateSessionGuideBar` | fn |  |
| 12923 | `runAutoCopySeq` | fn |  |
| 12926 | `openAutoCopyGuideConfirm` | fn |  |
| 12957 | `bindSessionAutoCopyGuide` | fn |  |
| 13071 | `shortWs` | fn |  |
| 13076 | `bindSessEvents` | fn | 会话列表内事件委托 |
| 13136 | `toggleAutoCopyRule` | fn |  |
| 13176 | `updateAutoCopyButtons` | fn |  |
| 13212 | `updateSessCount` | fn |  |
| 13231 | `syncCheckAllBtn` | fn | 全选按钮：根据当前是否全选切换图标（勾选框 空/勾选 两种状态）与文案 |
| 13240 | `fmtHumanTime` | fn | 人性化时间：刚刚 / x 分钟前 / x 小时前 / 昨天 / x 天前 / 日期 |
| 13260 | `setSessBatchBar` | fn | 关闭时恢复。批量按钮行与筛选行共用 toolbar，不再另起一行。 |
| 13279 | `wireSessionsPane` | fn |  |
| 13282 | `setSyncFilter` | fn |  |
| 13293 | `filterSessions` | fn |  |
| 13588 | `openCopyModal` | fn | 复制弹窗：选目标账号（复制，非迁移——原会话保留） |
| 13651 | `openAutoCopyConflictModal` | fn | 硬合会产出重复/错序的 tool_call 配对 —— 宁可让用户选一份，也不自动产出坏会话。 |
| 13765 | `openSyncNowModal` | fn | 不切号、不刷新页面；复用后端同一个任务队列，因此进度条 / 暂停 / 继续 三个能力天然连通。 |
| 13806 | `syncForceUi` | fn | 前端先拦一次，与服务端 resolveSyncNowSources 的拦截同源 —— 别等 400 回来才说。 |
| 13856 | `pauseAutoCopy` | fn | 所以这里先提示，下一轮轮询就会拿到 paused 状态。 |
| 13874 | `resumeAutoCopy` | fn | 复制本身幂等（已完成的行按 mapping 判 skipped），重跑等于只搬剩下的。 |
| 13898 | `openDeleteModal` | fn | 否则界面说的和后端删的可能不是一回事。 |
| 13986 | `selectedSessIds` | fn |  |
| 13989 | `showSessModal` | fn |  |
| 14013 | `sessionReadFailed` | fn |  |
| 14021 | `sessionAccountLabel` | fn |  |
| 14028 | `modelMatches` | fn |  |
| 14034 | `modelHost` | fn |  |
| 14037 | `modelVisibleIds` | fn |  |
| 14040 | `resetModelFilter` | fn |  |
| 14046 | `buildModelsPane` | fn |  |
| 14078 | `maskModelKey` | fn | 前端脱敏：与后端 maskApiKey 一致。cell 列表展示短脱敏串，title 同样脱敏；编辑弹窗用明文原值 |
| 14085 | `modelDetailsHtml` | fn |  |
| 14098 | `modelReplacesExisting` | fn |  |
| 14102 | `modelRowHtml` | fn |  |
| 14136 | `loadModels` | fn |  |
| 14160 | `updateModelCounts` | fn |  |
| 14175 | `renderModels` | fn |  |
| 14235 | `updateModelBatchState` | fn |  |
| 14250 | `closeModelOverlays` | fn |  |
| 14257 | `showModelDialog` | fn |  |
| 14287 | `showModelConfirm` | fn |  |
| 14316 | `closeThirdPartyMenu` | fn |  |
| 14322 | `openThirdPartyModels` | fn |  |
| 14447 | `wireModelsPane` | fn |  |
| 14451 | `filterModels` | fn |  |
| 14635 | `findModelBackup` | fn |  |
| 14642 | `openModelEdit` | fn |  |
| 14707 | `gwCtxLabel` | fn |  |
| 14718 | `gwSetModelContext` | fn | 写一个模型的 maxInputTokens；value=0 表示删掉该字段（回落到客户端默认）。 |
| 14740 | `gwCtxInlineEdit` | fn | 提交成功才调用 onCommit；取消 / 非法则原样复位下拉，不写盘。 |
| 14765 | `close` | fn |  |
| 14769 | `commit` | fn |  |
| 14797 | `gwSetAllContexts` | fn | 批量：把同一档位应用到全部已注册条目。 |
| 14821 | `gwCardEl` | fn |  |
| 14822 | `gwDockEl` | fn |  |
| 14823 | `gwEl` | fn |  |
| 14825 | `gwSetDock` | fn | 折叠行 ↔ 大浮层：开 = 每次回到干净初始态（日志与模型面板收起）后刷新；关 = 复位到折叠行。 |
| 14843 | `gwBindDockKey` | fn |  |
| 14857 | `gwBtnEl` | fn |  |
| 14865 | `gwFmtCredits` | fn |  |
| 14870 | `gwFmtRel` | fn |  |
| 14880 | `gwAction` | fn |  |
| 14897 | `gwArm` | fn | 破坏性操作二次确认（armed 双点，替代风格突兀的 window.confirm）。 |
| 14911 | `gwRenderPool` | fn |  |
| 14962 | `gwRender` | fn |  |
| 15071 | `gwFetchPool` | fn |  |
| 15091 | `gwRenderTunnel` | fn |  |
| 15130 | `gwRefresh` | fn |  |
| 15140 | `gwCopyUsage` | fn |  |
| 15152 | `gwToggleLog` | fn |  |
| 15175 | `gwCreditsNum` | fn | 倍率 "x0.05" → 0.05（取不到时给个大值，排序时沉底）。 |
| 15181 | `gwModelBadges` | fn | 一个模型的徽标（思考档位 / 只能思考 / 视觉 / 上下文 / 倍率）。 |
| 15192 | `gwOpenModels` | fn | 打开「注册模型」选择面板：拉可取清单 → 渲染（默认只勾本插件已注册的）。 |
| 15217 | `gwCloseModels` | fn |  |
| 15225 | `gwRenderModels` | fn |  |
| 15328 | `gwOnCtxChange` | fn | 上下文下拉的 change 委托：读值 → 自定义走行内输入 → 写盘。 |
| 15343 | `gwUpdateModelsDiff` | fn | 差异预览：应用后会发生什么。基准 = 面板打开时的勾选快照（所以「只是打开」不算改动）。 |
| 15370 | `gwSyncModelsChecks` | fn | 勾选状态回填到 DOM（工具按钮改完 sel 后调用）。 |
| 15378 | `gwModelsTool` | fn |  |
| 15396 | `gwApplyModels` | fn |  |
| 15415 | `buildGatewayCard` | fn |  |
| 15580 | `setOpen` | fn |  |
| 15678 | `setupFabDrag` | fn |  |
| 15713 | `finishFabDrag` | fn |  |
| 15745 | `isDragging` | method |  |
| 15781 | `closeLoginModal` | fn |  |
| 15790 | `openLoginChoice` | fn |  |
| 15819 | `startSeamlessLogin` | fn |  |
| 15892 | `showEnhanceGroup` | fn | Keep controls mounted: changing groups must not reset edits or repeat setup requests. |
| 15903 | `closeEnhanceDock` | fn |  |
| 15909 | `resetPhraseSelection` | fn |  |
| 15915 | `enhanceRead` | fn |  |
| 15937 | `buildEnhancePane` | fn |  |
| 16133 | `loadDshOps` | fn | dsh-ops 集成：状态 / 一键安装 / 启停 / 卸载（写 mcp.json 与磁盘，重启 WorkBuddy 生效）。 |
| 16268 | `wireUpdatePolicy` | fn | 弹原生确认会静默返回 false，等于按钮永远点不动）。 |
| 16276 | `paint` | fn |  |
| 16285 | `sync` | fn |  |
| 16347 | `wireModelSwitchGuard` | fn |  |
| 16352 | `paint` | fn |  |
| 16356 | `sync` | fn |  |
| 16383 | `wireAccountPrefSync` | fn |  |
| 16387 | `paint` | fn |  |
| 16388 | `sync` | fn |  |
| 16412 | `wireEnhancePane` | fn |  |
| 16468 | `appearanceSwitch` | fn | Appearance: wallpaper controls depend on takeover; identity and motion do not. |
| 16473 | `readPanelMode` | fn |  |
| 16476 | `panelModeIsDark` | fn |  |
| 16477 | `applyPanelMode` | fn |  |
| 16487 | `wirePanelMode` | fn |  |
| 16494 | `appearanceRange` | fn |  |
| 16498 | `appearanceBackground` | fn |  |
| 16529 | `panelSample` | fn | independent of the active theme. No user data is used for the preview. |
| 16530 | `scene` | fn |  |
| 16545 | `appearanceModes` | fn |  |
| 16562 | `buildThemePane` | fn |  |
| 16603 | `wireThemePane` | fn |  |
| 16604 | `showView` | fn |  |
| 16706 | `resetAppearanceDelete` | fn |  |
| 16715 | `confirmAppearanceDelete` | fn |  |
| 16726 | `syncAppearanceRead` | fn |  |
| 16734 | `syncThemeTakeoverVisibility` | fn |  |
| 16739 | `syncWallpaperCardVisibility` | fn |  |
| 16744 | `loadWallpapers` | fn |  |
| 16747 | `wireWallpaperEditor` | fn |  |
| 16754 | `paint` | fn |  |
| 16769 | `report` | fn |  |
| 16778 | `flush` | fn | Serialize writes: each endpoint reapplies the same client theme. Coalesce drag events per  |
| 16793 | `control` | fn |  |
| 16823 | `readControls` | fn |  |
| 16834 | `wireWallpaperLibrary` | fn |  |
| 16841 | `release` | fn |  |
| 16845 | `title` | fn |  |
| 16859 | `display` | fn |  |
| 16870 | `fetchImage` | fn | Electron file pages need blob URLs. Share the selected thumbnail with the preview and revo |
| 16874 | `fail` | fn |  |
| 16891 | `chooseSource` | fn |  |
| 16900 | `select` | fn |  |
| 16906 | `render` | fn |  |
| 16939 | `run` | fn |  |
| 16950 | `apply` | fn |  |
| 16959 | `addImage` | fn |  |
| 16998 | `showingVideo` | fn |  |
| 16999 | `labelPlayback` | fn |  |
| 17004 | `clearClip` | fn |  |
| 17011 | `unavailable` | fn |  |
| 17019 | `previewVisible` | fn |  |
| 17023 | `previewClip` | fn |  |
| 17041 | `refreshPreview` | fn |  |
| 17069 | `syncPreviewVisibility` | fn |  |
| 17091 | `pickVideo` | fn |  |
| 17146 | `lockPanelHeight` | fn | 面板高度固定为主题页高度：防止切 tab 时高度忽高忽低（首次主题页壁纸渲染后锁定一次） |
| 17166 | `buildPcPane` | fn |  |
| 17199 | `sleepMismatch` | fn |  |
| 17202 | `renderSleepState` | fn |  |
| 17235 | `postSleepMode` | fn |  |
| 17263 | `syncSleepState` | fn |  |
| 17281 | `buildAboutPane` | fn |  |
| 17349 | `wireTelemetrySettings` | fn |  |
| 17353 | `feedback` | fn |  |
| 17359 | `request` | fn |  |
| 17388 | `checkForUpdate` | fn |  |
| 17393 | `current` | fn |  |
| 17394 | `finish` | fn |  |
| 17418 | `notice` | fn |  |
| 17459 | `updateLogTimestamp` | fn |  |
| 17464 | `appendUpdateLog` | fn |  |
| 17477 | `formatDownloadRate` | fn |  |
| 17483 | `formatDownloadEta` | fn |  |
| 17491 | `formatDownloadTransfer` | fn |  |
| 17504 | `formatUpdateFailure` | fn |  |
| 17517 | `startUpdate` | fn | Windows 打开可见安装向导；macOS 等待目标版本的服务就绪。 |
| 17559 | `pollUpdateProgress` | fn |  |
| 17563 | `finish` | fn |  |
| 17575 | `renderRebootUi` | fn |  |
| 17673 | `buildTokenPane` | fn |  |
| 17720 | `setStatus` | fn |  |
| 17724 | `loadConfigured` | fn |  |
| 17731 | `renderModels` | fn |  |
| 17741 | `postJson` | fn |  |
| 17744 | `openConsole` | fn |  |
| 17804 | `loadThemes` | fn |  |
| 17811 | `applyTheme` | fn |  |
| 17819 | `themeSelectValue` | fn | 当前主题 id（壁纸切换目标）：segmented 激活项；无则 nebula |
| 17837 | `openWebsite` | method |  |
| 17842 | `unlockDebug` | method |  |
| 17865 | `getItem` | method |  |
| 17866 | `setItem` | method |  |
| 17867 | `removeItem` | method |  |
| 17871 | `nativeAvatarSource` | fn |  |
| 17880 | `updateAvatarPreview` | fn |  |
| 17893 | `restoreAvatarDom` | fn |  |
| 17900 | `syncSidebarAvatar` | fn |  |
| 17933 | `applyAvatar` | fn |  |
| 17966 | `hexOf` | fn | 上传按钮/文件输入位于主题 pane（构建后由 wireThemePane 事件委托处理） |
| 17969 | `mixArr` | fn |  |
| 17970 | `extractPalette` | fn |  |
| 18004 | `imageToTheme` | fn |  |
| 18093 | `syncAskSwitch` | fn |  |
| 18141 | `ndEl` | fn |  |
| 18144 | `ndRefreshCount` | fn |  |
| 18154 | `ndSwitchEl` | fn |  |
| 18159 | `wireNoDisturbPane` | fn | 免打扰开关绑定（wireEnhancePane 调用） |
| 18199 | `bulkNoDisturb` | fn | 批量开/关：串行逐个应用（开需要已弹过确认；关直接执行） |
| 18233 | `setNoDisturb` | fn | 统一开关设置入口：POST daemon → 回写 UI 状态 → 联动 autoApprove observer |
| 18249 | `ndTitle` | fn |  |
| 18256 | `showNoDisturbConfirm` | fn | 挂载到面板容器（.wbs-panel）内并 absolute 覆盖，弹窗居中于面板而不是整个 WorkBuddy 窗口 |
| 18275 | `cleanup` | fn |  |
| 18279 | `onClick` | fn |  |
| 18292 | `syncNoDisturb` | fn | 从 daemon 拉开关状态并同步 UI（含自动点允许 observer 启停） |
| 18299 | `applyNoDisturbState` | fn |  |
| 18391 | `acLogLine` | fn |  |
| 18396 | `acLog` | fn |  |
| 18406 | `acLogR` | fn | 限频日志：同一 key 在窗口内最多打一条（流式 mutation 每帧都打会刷屏） |
| 18415 | `acSessionTitle` | fn |  |
| 18423 | `acMonitorLog` | fn |  |
| 18430 | `acScheduleMonitorLogRender` | fn |  |
| 18440 | `acResetState` | fn |  |
| 18472 | `acShowStatus` | fn |  |
| 18478 | `acHideStatus` | fn |  |
| 18483 | `acStartStatusAnim` | fn |  |
| 18484 | `acStopStatusAnim` | fn |  |
| 18487 | `acWeak` | fn | 弱提示：复用卡片标题右侧的 wbs-ac-status 小字，4s 后自动清除；若状态常驻显示则暂停，提示结束恢复 |
| 18500 | `acNotifyLimit` | fn |  |
| 18521 | `acPickBodyBlock` | fn | 取正文块：内容容器直接子块中排除 widget/推理/元信息折叠，优先最后一段文本内容块（_assistantTextContent/markdown） |
| 18538 | `acHasMarker` | fn | 匹配消息末尾的 [wbs-reply-done]: … 行（渲染不可见）。 |
| 18548 | `acHasCompletionActions` | fn |  |
| 18567 | `acSwitchConversationId` | fn | 读不到就返回空串 —— 不能为了「带上一个 id」把切换本身拖挂。 |
| 18575 | `acHasErrorSignal` | fn |  |
| 18589 | `acLooksTruncated` | fn |  |
| 18597 | `acReplyDecision` | fn |  |
| 18609 | `acIsBusyEl` | fn | 只认「可见 + 未隐藏 + 未禁用」的元素，避免把隐藏残留的停止按钮误判为忙碌 |
| 18625 | `acIsBusy` | fn |  |
| 18630 | `acFindComposer` | fn | 定位输入框：优先 textarea，其次 contenteditable；必须可见 |
| 18638 | `acComposerText` | fn |  |
| 18651 | `acFindSendButton` | fn | 定位发送按钮：最后一个可见、带 send/发送 语义的按钮 |
| 18667 | `acSetValue` | fn | 写入输入框（React 合成事件需 native setter；contenteditable/Slate 用插入文本） |
| 18688 | `acPressEnter` | fn |  |
| 18697 | `acAssistantMsgId` | fn | 用于 baseline 解锁/切换识别——只认官方 ID，绝不回退文本签名（文本变化不得视为新回复） |
| 18707 | `acMsgSignature` | fn | 消息稳定签名：正文规范化文本截断——DOM 虚拟列表重建后签名不变，可稳定判重（judgedMessages 用签名而非节点引用） |
| 18724 | `acUserMsgSnapshot` | fn | 用户消息快照（发送前后对比，作为真实发送证据） |
| 18746 | `acControllerComposerEmpty` | fn |  |
| 18754 | `acSendViaController` | fn | 不依赖输入框 DOM 与 CDP。只有控制器缺失/调用失败时才回退旧发送链。 |
| 18801 | `acSendContinue` | fn | 发送主流程：检测到异常中断先 toast 预告，记录发送前用户消息快照，然后发送固定文案 |
| 18838 | `acDoSend` | fn | CDP 失败才兜底：按钮可用（存在且未禁用）则先写入固定文案再点按钮；最后手段为本地模拟填写+合成 Enter。 |
| 18876 | `acVerifySent` | fn | 仅凭「输入框清空」不算成功（空输入框点发送=没发也清空）；证据缺失则重试，超时按失败汇报。 |
| 18924 | `acUserCancelled` | fn | 该消息是否为「用户主动取消」：内容容器带 cb-user-cancelled-indicator → 不发送继续，仅记日志 |
| 18930 | `acFindConversationController` | fn | WorkBuddy 与 WorkBuddy AI 若采用同一 controller 均走此路径。 |
| 18979 | `acCaptureControllerError` | fn |  |
| 18993 | `acRecordModelRateLimit` | fn |  |
| 19021 | `acControllerSnapshot` | fn |  |
| 19080 | `acControllerCheck` | fn |  |
| 19154 | `acBindController` | fn |  |
| 19187 | `acSettleCheck` | fn | 兜底：feedback 一直未出现（选择器失效）时，消息静默超 AC_IDLE_FALLBACK_MS 也判定一次 |
| 19282 | `acScheduleSettle` | fn |  |
| 19295 | `acActiveConversationId` | fn | 全部取不到返回 ''；绝不回退到任意会话、标题或文本（共享的 getConversationId 有任意会话兜底，本模块不用） |
| 19329 | `acSessionSig` | fn | 取不到返回 '' → 调用方保守跳过判定（绝不回退任意会话/标题/文本） |
| 19337 | `acSnapshot` | fn | 观察快照：最后一条助手消息「行」与内容容器 + 消息总数 |
| 19350 | `acOnMutation` | fn | 计数增加或消息 key 变化 → 解除等待进入新回复流；feedback/文本变化仅在非等待期判定 |
| 19449 | `acStartLegacyMonitor` | fn | 启动监控：优先绑定 ConversationController stores；旧客户端找不到 controller 时才挂 DOM observer。 |
| 19505 | `acStopLegacyMonitor` | fn |  |
| 19526 | `acMultiUpdateStatus` | fn |  |
| 19540 | `acMultiCreateSession` | fn |  |
| 19572 | `acMultiStatusFromResource` | fn |  |
| 19577 | `acMultiHandleSessionResourceUpdate` | fn |  |
| 19605 | `acMultiReconcileSidebar` | fn |  |
| 19615 | `panelScenery` | fn |  |
| 19622 | `mountSwitchPreferences` | fn | The footer stays put. Move the original controls once, retaining their handlers and fold p |
| 19645 | `close` | fn |  |
| 19653 | `lock` | fn |  |
| 19687 | `mountAccountDashboard` | fn | account button: no alternate API path, confirmation timer or health policy. |
| 19691 | `block` | fn |  |
| 19698 | `button` | fn |  |
| 19701 | `text` | fn |  |
| 19702 | `html` | fn |  |
| 19737 | `name` | fn |  |
| 19738 | `amount` | fn |  |
| 19739 | `label` | fn |  |
| 19744 | `value` | fn |  |
| 19745 | `balance` | fn |  |
| 19746 | `usage` | fn |  |
| 19750 | `activity` | fn |  |
| 19763 | `analyze` | fn | Unknown dates and expired segments never count as future allocations. |
| 19792 | `due` | fn |  |
| 19802 | `monogram` | fn |  |
| 19807 | `avatar` | fn |  |
| 19813 | `paintQuick` | fn |  |
| 19835 | `paintLedger` | fn |  |
| 19864 | `visibleCards` | fn |  |
| 19869 | `paint` | fn |  |
| 19929 | `reset` | fn |  |
| 19930 | `schedule` | fn |  |
| 19987 | `spaceText` | fn |  |
| 19988 | `localizeStorage` | fn |  |
| 19992 | `spaceMatches` | fn |  |
| 19999 | `spaceFocus` | fn |  |
| 20004 | `spaceNum` | fn |  |
| 20009 | `spaceShare` | fn |  |
| 20017 | `spaceTimeText` | fn |  |
| 20021 | `pad` | fn |  |
| 20025 | `spaceBaseName` | fn |  |
| 20030 | `spaceScanEls` | fn |  |
| 20047 | `setSpaceScanBox` | fn | state: '' 跑动中 / 'ok' / 'err' / 'paused'，与 .wbs-sess-progress 的修饰类一致。 |
| 20082 | `hideSpaceScanBox` | fn |  |
| 20095 | `stopSpacePolling` | fn |  |
| 20099 | `spaceJobSub` | fn |  |
| 20107 | `renderSpaceJob` | fn |  |
| 20127 | `spaceRowHtml` | fn |  |
| 20138 | `spaceRestRow` | fn |  |
| 20146 | `renderSpaceEmpty` | fn |  |
| 20165 | `spaceConvLabel` | fn | 标题只在会话库里，扫描器已透传到 space.conversations，这里把它提为主标签、路径降为副标签。 |
| 20173 | `spaceSubText` | fn |  |
| 20192 | `spaceSortOf` | fn |  |
| 20200 | `spaceSortClick` | fn | 第一下 = 从大到小 / 从多到少（用户要的默认），再点同一列才反过来；换一列 = 新列重新从大到小。 |
| 20208 | `spaceSortName` | fn |  |
| 20215 | `spaceSortList` | fn | 原地排序会让「默认顺序」在第二次渲染时已经无从恢复。 |
| 20236 | `spaceSortHeadHtml` | fn | 文案保持中文原文，交给 i18n 扫描器整句替换（两条 tooltip 必须整句入词典，否则会被撕成中英混合）。 |
| 20254 | `spaceSortRender` | fn | 用最近一次结果重渲染。数据没变、只是顺序变了 —— 不打 daemon、也不重新扫描。 |
| 20261 | `onSpaceSortClick` | fn | 所以每次重渲染都不需要重新绑事件。 |
| 20295 | `renderSpaceResult` | fn |  |
| 20446 | `sharedHint` | fn | 共享项是 dataRoot 的直接子项，给几个高频的补一句人话解释，其余留空。 |
| 20464 | `scheduleSpacePoll` | fn |  |
| 20472 | `spaceReadError` | fn |  |
| 20481 | `pollSpaceScan` | fn |  |
| 20514 | `startSpaceScan` | fn |  |
| 20537 | `cancelSpaceScan` | fn |  |
| 20556 | `refreshSpaceScan` | fn | 进入空间页：正在跑就接管进度，否则用缓存结果秒出；没有缓存才提示扫描。 |
| 20588 | `buildSpacesPane` | fn |  |
| 20646 | `sessionDirtyResourceRecords` | fn |  |
| 20657 | `bindSessionDirtyMonitor` | fn |  |
| 20689 | `acMultiBindSessionResource` | fn |  |
| 20702 | `acMultiUnbindSessionResource` | fn |  |
| 20711 | `acMultiSchedule` | fn |  |
| 20720 | `acMultiSend` | fn |  |
| 20763 | `acMultiCheckSession` | fn |  |
| 20862 | `acMultiBindController` | fn |  |
| 20913 | `acMultiFinishSession` | fn |  |
| 20922 | `acMultiDetachController` | fn |  |
| 20931 | `acMultiProbeSidebarApproval` | fn |  |
| 20988 | `acPendingItemSessionId` | fn | 解析侧栏待确认 .conversation-item → 官方会话 id（title 匹配 acMulti.sessions，key 需稳定 id） |
| 21011 | `acCdpClick` | fn |  |
| 21019 | `acAutoApproveClickItem` | fn |  |
| 21038 | `acAutoApproveItemByTitle` | fn |  |
| 21050 | `acAutoApprovePendingOnce` | fn |  |
| 21188 | `acAutoApproveReleaseStale` | fn | 不依赖易滞留的 session.status（sidebar 途径可能残留 awaiting-approval）。只有仍待确认的会话才保留 episodes。 |
| 21233 | `acAutoApproveFastStart` | fn |  |
| 21243 | `acAutoApproveFastStop` | fn |  |
| 21247 | `acMultiDiscover` | fn |  |
| 21283 | `acStartMultiMonitor` | fn |  |
| 21302 | `acStopMultiMonitor` | fn |  |
| 21320 | `acStartMonitor` | fn |  |
| 21325 | `acStopMonitor` | fn |  |
| 21331 | `acRenderLog` | fn | 把已累积日志渲染进开发者工具卡片（buildEnhancePane 重建后恢复显示） |
| 21342 | `acMonitorStatusLabel` | fn |  |
| 21351 | `acMonitorSafeDetail` | fn |  |
| 21363 | `acRenderMonitorLogModal` | fn |  |
| 21415 | `wireAutoContinuePane` | fn |  |
| 21448 | `wireSessionControls` | fn | 会话模块控件绑定：暂存提示词/消息索引/快捷短语开关 + 快捷短语列表。面板每次打开重建时重绑。 |
| 21462 | `paintMdOptions` | fn |  |
| 21605 | `syncAutoContinue` | fn |  |
| 21609 | `applyAutoContinueState` | fn |  |
| 21622 | `syncAutoContinueMonitor` | fn | 按 daemon 状态启动/停止监控（注入后、增强页构建时、开关切换时都会调用） |
| 21632 | `ensureAutoContinueMonitor` | fn | 注入后无条件检查一次开关状态（不依赖打开增强页），根除"开关开着但监控没跑" |
| 21638 | `acCheckPromptOnOpen` | fn | 每次打开面板时校验：开关开着但本地自定义指令块已丢失（外部重写/误删）→ 请求 daemon 补写（不弹 toast） |
| 21672 | `startNoDisturbAutoApprove` | fn | —— 弹窗自动点允许（兜底，默认关）—— |
| 21690 | `stopNoDisturbAutoApprove` | fn |  |
| 21695 | `scheduleNdScan` | fn |  |
| 21699 | `ndQueueScanRoot` | fn |  |
| 21719 | `ndVisible` | fn | background cards are intentionally allowed through the structured gate. |
| 21741 | `ndNormalizeLabel` | fn |  |
| 21745 | `ndIsDecisionGroup` | fn | 容器是否构成「允许+拒绝」决策组：含 ≥2 个按钮，且其中一个是精确 once 允许选项 |
| 21753 | `ndClassifyApprovalCandidate` | fn |  |
| 21764 | `ndSessionIdForNode` | fn |  |
| 21770 | `ndApprovalContext` | fn |  |
| 21806 | `scanNoDisturbApproval` | fn |  |
| 21836 | `toNdAudit` | fn |  |
| 21847 | `isSessionBusy` | fn | 因此这里只保留兼容旧版 DOM 的最后降级分支。 |
| 21879 | `discoverSleepSessionBusy` | fn |  |
| 21910 | `isAnySessionBusy` | fn |  |
| 21924 | `startUntilDoneCheck` | fn |  |
| 21937 | `stopUntilDoneCheck` | fn |  |
| 21945 | `fmtDateTime` | fn | 渲染账号列表 |
| 21952 | `fmtDateTimeSeconds` | fn |  |
| 21959 | `fmtCredits` | fn |  |
| 21966 | `fmtCreditExpiry` | fn |  |
| 21979 | `creditTip` | fn |  |
| 21991 | `creditBarHtml` | fn |  |
| 22008 | `todayUsageHtml` | fn |  |
| 22016 | `accountStatusTagsHtml` | fn |  |
| 22021 | `checkinBadgeHtml` | fn |  |
| 22030 | `healthBadgeHtml` | fn | 而 title 不参与 i18n 文本节点走查，不用为它造一个带占位符的词条。 |
| 22046 | `modelRateLimitTip` | fn |  |
| 22054 | `dedupeModelRateLimits` | fn | 解封时间完全相同却在弹窗重复展示。按基础模型名归并，优先保留信息更完整的一条。 |
| 22074 | `activeModelRateLimits` | fn |  |
| 22084 | `modelRateLimitResetInfo` | fn |  |
| 22094 | `modelRateLimitBadgeHtml` | fn |  |
| 22104 | `modelRateLimitPopoverHtml` | fn |  |
| 22117 | `modelRateLimitSummaryPopoverHtml` | fn |  |
| 22135 | `accountActivityDetailHtml` | fn |  |
| 22152 | `paintAccountDetailActivity` | fn |  |
| 22157 | `creditDetailHtml` | fn |  |
| 22161 | `creditBlockHtml` | fn |  |
| 22182 | `creditExpiryHint` | fn |  |
| 22195 | `nearestCreditExpiry` | fn |  |
| 22207 | `sortAccountsByCreditExpiry` | fn |  |
| 22227 | `reorderAccountCards` | fn |  |
| 22240 | `mergeAccountSnapshot` | fn |  |
| 22266 | `dailyProgressLabel` | fn |  |
| 22292 | `dailyRingsSvg` | fn |  |
| 22299 | `dailyRingsHtml` | fn |  |
| 22308 | `formatDailyTravelCountdown` | fn |  |
| 22319 | `dailyTravelCountdownText` | fn |  |
| 22325 | `dailyCatDetail` | fn |  |
| 22344 | `formatGrowthTaskDeadline` | fn |  |
| 22352 | `sortGrowthTasks` | fn |  |
| 22370 | `growthTaskActions` | fn |  |
| 22375 | `ensureGrowthTaskActions` | fn | 动作表只取一次（静态、零网络代价；失败时静默降级为「全部走官网」而不是报错打断面板）。 |
| 22387 | `growthAutoOf` | fn |  |
| 22391 | `growthAutoActionFor` | fn |  |
| 22400 | `startGrowthAuto` | fn |  |
| 22428 | `pollGrowthAuto` | fn |  |
| 22468 | `stopGrowthAutoPoll` | fn |  |
| 22476 | `ensureGrowthAutoStatus` | fn | daemon 侧保留作业态，所以问一次就能接上）。 |
| 22490 | `growthTaskRewardHtml` | fn |  |
| 22502 | `dailyProgressPopoverHtml` | fn |  |
| 22646 | `updateDailyProgressCells` | fn |  |
| 22670 | `refreshDailyProgressAccount` | fn |  |
| 22698 | `fetchDailyProgressForAccounts` | fn |  |
| 22725 | `accountCardLayoutKey` | fn |  |
| 22745 | `fmtBytes` | fn |  |
| 22755 | `fmtDuration` | fn |  |
| 22764 | `autoCopyTotalFailed` | fn |  |
| 22775 | `autoCopyConflictCounts` | fn | 是两回事，标题必须分开，否则用户看不出「要不要自己动手」这个关键差别。 |
| 22781 | `autoCopyConflictTitle` | fn |  |
| 22787 | `autoCopyConflictDetail` | fn |  |
| 22797 | `autoCopyMetricText` | fn | 片段各自是独立词条（值带尾随空格），拼进整句时不会被短词条撕成中英混合。 |
| 22819 | `shouldShowAutoCopy` | fn | 30 分钟后回收），面板就应当显示它并提供「继续同步」。 |
| 22825 | `autoCopyProgressEls` | fn |  |
| 22838 | `hideAutoCopyProgress` | fn |  |
| 22845 | `renderAutoCopyProgress` | fn | 保证 15/22 这样的比例在任何时刻含义都一致。 |
| 22950 | `scheduleAutoCopyHide` | fn |  |
| 22963 | `watchAutoCopyProgress` | fn | 观察当前活跃的复制任务。可在任何时刻重复调用（切号、打开面板、注入完成）。 |
| 23030 | `pollAutoCopyJob` | fn |  |
| 23037 | `tokenState` | fn | token 过期状态：< 7 天 / 已过期 -> 红字高亮 |
| 23049 | `cancelAccountAction` | fn |  |
| 23063 | `confirmAccountAction` | fn |  |
| 23074 | `render` | fn |  |
| 23220 | `maskAccountName` | fn |  |
| 23228 | `maskAccountId` | fn |  |
| 23239 | `applyAccountMask` | fn | 眼睛按钮 + 卡片文本联动：恢复上次选择，点击切换脱敏/明文 |
| 23266 | `toggleAccountMask` | fn |  |
| 23275 | `dailyOverview` | fn | 汇总只读已加载的账号状态；缺失/跨日的热力图不能计作已完成或未完成。 |
| 23285 | `paintDailyOverview` | fn |  |
| 23307 | `mountDailyOverview` | fn |  |
| 23320 | `stopIdentityCheck` | fn |  |
| 23329 | `identityView` | fn |  |
| 23354 | `identityMarkup` | fn |  |
| 23361 | `paintAccountIdentity` | fn |  |
| 23379 | `applyIdentity` | fn |  |
| 23408 | `checkIdentity` | fn |  |
| 23432 | `showAccountStatus` | fn |  |
| 23460 | `resumeIdentityCheck` | fn |  |
| 23472 | `refresh` | fn |  |
| 23513 | `updateAccountSummary` | fn |  |
| 23538 | `rotationToday` | fn |  |
| 23543 | `closeRotationNotice` | fn |  |
| 23554 | `showRotationNotice` | fn |  |
| 23580 | `place` | fn |  |
| 23636 | `formatRotationEta` | fn |  |
| 23645 | `formatRotationDuration` | fn |  |
| 23656 | `checkCreditRotationAfterSession` | fn |  |
| 23658 | `run` | fn |  |
| 23680 | `updateCheckinCells` | fn |  |
| 23770 | `fetchActivityForAccounts` | fn |  |
| 23779 | `worker` | fn |  |
| 23832 | `requestCredit` | fn |  |
| 23858 | `updateCreditSummaryFromAccounts` | fn |  |
| 23867 | `refreshCreditForAccount` | fn |  |
| 23899 | `fetchCreditsForAccounts` | fn | 积分查询按 200ms 节奏发起，允许请求重叠，避免前一个账号的慢接口阻塞后续账号。 |
| 23904 | `settleBatch` | fn |  |
| 23914 | `queryAccount` | fn |  |
| 23968 | `updateCreditCell` | fn |  |
| 24014 | `updateDebugPanel` | fn |  |
| 24034 | `onDebugKey` | fn |  |
| 24043 | `markHealthGeneration` | fn |  |
| 24052 | `isHealthStopControl` | fn |  |
| 24057 | `isHealthSendControl` | fn |  |
| 24234 | `mdqvT` | fn | 去重不用数组：直接在 tab 元素上打 __wbsAdoptSkip（随元素移除自动回收） |
| 24236 | `mdqvReadEnabled` | fn |  |
| 24239 | `mdqvWriteEnabled` | fn |  |
| 24242 | `mdqvReadAdopt` | fn |  |
| 24245 | `mdqvWriteAdopt` | fn |  |
| 24250 | `mdqvFindPathByName` | fn | 用产物文件名在页面里反查绝对路径（正文产物卡 / 产物面板条目都带 data-dir）。 |
| 24271 | `mdqvAdoptTick` | fn | 成本：一次 querySelector 实测 0.02 ms 级，600 ms 一次 ⇒ 可忽略。 |
| 24294 | `mdqvAdoptStart` | fn |  |
| 24308 | `mdqvFileUrl` | fn | 不编码会因空格/中文导致 fetch 失败；整体 encodeURI 又会把已有的 % 二次编码。 |
| 24320 | `mdqvNormPath` | fn | 「未编码绝对路径」，否则会拼出 file:///file:///… 或中文二次编码。 |
| 24332 | `mdqvShortPath` | fn | 完整路径仍放在 title 里可悬停查看。 |
| 24343 | `mdqvRootRect` | fn | 面板要贴住的区域：整个应用的可见区（#root），拿不到就退回 window。 |
| 24351 | `mdqvDefaultWidth` | fn | 默认宽度：对齐官方文档视图的观感（约内容区 1/3），并夹到可用范围。 |
| 24359 | `mdqvReadWidth` | fn |  |
| 24366 | `mdqvWriteWidth` | fn |  |
| 24379 | `mdqvPlace` | fn |  |
| 24390 | `mdqvDetachShellGuard` | fn |  |
| 24396 | `mdqvReapply` | fn | 重算并写回让位量。观察者与窗口 resize 都走这里。 |
| 24419 | `mdqvAttachShellGuard` | fn | 1936 ⇄ 2296 之间跳（连带把对话区右边缘推过我的面板左边缘）。两个节点都守。 |
| 24435 | `mdqvApplyShift` | fn | 对话区会滑到面板底下。用父容器当前宽度反推，两种状态都自洽。 |
| 24464 | `mdqvRestoreShift` | fn |  |
| 24496 | `wbsHlClass` | fn |  |
| 24505 | `wbsHighlight` | fn | 高亮入口：返回**已转义**的 HTML 片段。 |
| 24538 | `wbsSafeImg` | fn | 其余属性一律丢弃 —— 防止 md 里塞 onerror 之类的注入面。 |
| 24549 | `mdqvInline` | fn | &amp; 当 URL 二次转义」这类双重转义（URL 进属性位一律走 escAttr）。 |
| 24590 | `mdqvRender` | fn | 分隔线 / 行内语法。**刻意不做**数学与 mermaid —— 遇到就给一行提示，不静默丢内容。 |
| 24594 | `flushPara` | fn |  |
| 24599 | `flushQuote` | fn |  |
| 24604 | `flushList` | fn |  |
| 24609 | `flushAll` | fn |  |
| 24610 | `warn` | fn |  |
| 24611 | `closeFence` | fn |  |
| 24625 | `cellsOf` | fn |  |
| 24631 | `alignsOf` | fn |  |
| 24729 | `mdqvCopyText` | fn | 复制文本（面板内代码块的「复制」用；不依赖 mdqvOpen 内的 flash）。 |
| 24757 | `mdqvBindCodeCopy` | fn | 给代码块顶栏的「复制」按钮接线（面板内走真实监听器；导出的离线页走内联脚本）。 |
| 24772 | `mdqvClose` | fn |  |
| 24787 | `mdqvOpen` | fn |  |
| 24995 | `mdqvStandalone` | fn | 跟随系统深色偏好。样式刻意不复用注入页那份（那份依赖 --wb-* 变量，外部没有）。 |
| 25054 | `mdqvInstall` | fn |  |
| 25089 | `registerBuild` | fn |  |
| 25113 | `wbsTapAdClose` | fn |  |
| 25131 | `startSidebarAdGuard` | fn |  |
| 25141 | `hideHost` | fn |  |
| 25148 | `releaseHost` | fn |  |
| 25156 | `scan` | fn |  |
| 25185 | `onAdGuardVisible` | fn | 窗口重新可见时立刻扫一次：后台被节流期间冒出来的广告不该再等 1.5 秒。 |
| 25198 | `stop` | method |  |
| 25227 | `modelSwitchGuardHost` | fn |  |
| 25232 | `modelSwitchGuardMessage` | fn |  |
| 25244 | `modelSwitchGuardNotify` | fn |  |
| 25259 | `pollModelSwitchGuard` | fn |  |
| 25274 | `startModelSwitchGuard` | fn |  |
| 25286 | `stop` | method |  |
| 25302 | `start` | fn |  |
| 25315 | `destroyWidget` | fn |  |
| 25341 | `readPerfMode` | fn |  |
| 25344 | `applyPerfMode` | fn |  |
| 27688 | `refresh` | method |  |
| 27690 | `getLanguage` | method |  |
| 27691 | `setLanguage` | method |  |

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

## scripts/lib.js  （3033 行 / 156 个函数）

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
| 775 | `plainModelApiKey` | fn | 直接 String() 会得到 "[object Object]"。只读消费统一走这里拿到明文，不改原对象。 |
| 788 | `sanitizeModel` | fn | 模型列表摘要。默认脱敏 apiKey；UI 需要明文展示（模型页 cell / 编辑弹窗）时传 { revealKey: true }。 |
| 803 | `checkinDisplayValue` | fn |  |
| 814 | `modelsFilePrefersObject` | fn | 按「这个文件属于哪个 profile」决定形态，读和写共用同一判据。 |
| 824 | `buildModelsFileDoc` | fn | CodeBuddy 侧即使原文件是裸数组，也要输出成对象形态 —— 否则客户端的迁移永远不生效。 |
| 850 | `normalizeModelsFileFormat` | fn |  |
| 864 | `readModelsFile` | fn |  |
| 894 | `writeModelsFile` | fn |  |
| 907 | `modelBackupPath` | fn |  |
| 913 | `readModelBackup` | fn |  |
| 924 | `listModelBackups` | fn |  |
| 952 | `listOfficialModels` | fn |  |
| 957 | `readOfficialModel` | fn |  |
| 966 | `deleteOfficialModels` | fn |  |
| 978 | `backupOfficialModel` | fn |  |
| 992 | `writeModelBackup` | fn |  |
| 1001 | `copyModelBackup` | fn |  |
| 1012 | `editModelBackup` | fn |  |
| 1031 | `deleteModelBackups` | fn |  |
| 1054 | `enableModelBackup` | fn |  |
| 1074 | `modelImportName` | fn |  |
| 1078 | `importModels` | fn |  |
| 1097 | `readMeta` | fn |  |
| 1109 | `writeMeta` | fn |  |
| 1119 | `canonicalWorkspace` | fn | 使用稳定路径键，不要求路径当前存在（空间可能已被移动或卸载）。 |
| 1131 | `ensureAutoCopyMeta` | fn |  |
| 1198 | `readAutoCopyConfig` | fn |  |
| 1220 | `autoCopyRuleKey` | fn |  |
| 1224 | `getAutoCopyRules` | fn |  |
| 1252 | `dedupeAutoCopySessionRows` | fn | row (the SQL callers order newest activity first) for plans and UI counts. |
| 1267 | `setAutoCopyAllSessions` | fn |  |
| 1275 | `isAutoCopySessionSelected` | fn |  |
| 1285 | `setAutoCopyRule` | fn |  |
| 1328 | `addLineageMember` | fn |  |
| 1335 | `getAutoCopySession` | fn |  |
| 1345 | `getAutoCopySessionMembers` | fn | the copier repair stale mappings without creating another row. |
| 1366 | `getAutoCopySessionMemberRecords` | fn | not only the account that happened to be active during the switch. |
| 1387 | `selectLatestAutoCopyMember` | fn | files.  Ties are resolved by member order so repeated switches stay stable. |
| 1402 | `ensureAutoCopySessions` | fn |  |
| 1426 | `ensureAutoCopySession` | fn |  |
| 1449 | `collectAutoCopyDuplicates` | fn |  |
| 1466 | `normalizeAutoCopyLineages` | fn |  |
| 1495 | `mergeAutoCopyLineages` | fn |  |
| 1550 | `addAutoCopySessionMember` | fn |  |
| 1572 | `removeAutoCopySessionMember` | fn | intentionally leaves the lineage and other account members intact. |
| 1607 | `pickArchivedCrossAccountTargets` | fn | 「同 lineage 且主账号那份确为 archived」的前置筛选在 daemon 侧 collectArchivedCopyState 完成。 |
| 1678 | `moveAutoCopySession` | fn |  |
| 1697 | `removeAutoCopySession` | fn |  |
| 1738 | `collectLineageMembersForDelete` | fn | 返回 [{ uid, id, lineageId }]；uid 可能为空（脏索引），id 必有值。 |
| 1753 | `addLink` | const |  |
| 1824 | `isAutoCopySuppressed` | fn |  |
| 1835 | `getSuppressedLineagesForTarget` | fn | 避免逐行读 meta。 |
| 1850 | `isAutoCopySuppressedForTarget` | fn | 便捷写法：自己读一次 meta。调用方已经有 config 时用 isAutoCopySuppressed(config, ...) 更省。 |
| 1857 | `setAutoCopySuppression` | fn |  |
| 1874 | `clearAutoCopySuppression` | fn |  |
| 1887 | `clearLineageSuppressions` | fn |  |
| 1923 | `resolveSessionDeletePlan` | fn |  |
| 1936 | `buildLocal` | const |  |
| 1952 | `buildCascade` | const |  |
| 1980 | `removeAutoCopyAccount` | fn |  |
| 2004 | `resolveMappingLineage` | fn |  |
| 2015 | `getAutoCopyMapping` | fn | while all persisted keys use lineageId + targetUid. |
| 2021 | `setAutoCopyMapping` | fn |  |
| 2033 | `deleteAutoCopyMapping` | fn |  |
| 2051 | `getAutoCopyLineageSyncedAt` | fn |  |
| 2070 | `setAutoCopyLineageSyncedAt` | fn |  |
| 2087 | `getAutoCopyJudge` | fn |  |
| 2091 | `setAutoCopyJudge` | fn |  |
| 2102 | `logFile` | fn |  |
| 2105 | `backupPath` | fn |  |
| 2110 | `retireLogoutMarker` | fn | WorkBuddy ignores auth files while .logged-out exists; retire markers in every known auth  |
| 2143 | `writeLogoutMarker` | fn | 写入 .logged-out 退出标记：5.13+ 官方客户端即使看到残留 .info 也会因标记忽略登录态。 |
| 2167 | `migrateLegacyDataDir` | fn |  |
| 2212 | `ensureDirs` | fn |  |
| 2223 | `readAuthFile` | fn | 读取登录信息文件并抽取账号关键字段（不返回令牌内容） |
| 2236 | `updateMeta` | fn | 残留 lastLogin 标记，也不得覆盖切换路径建立的绑定关系。 |
| 2261 | `backupAuthFile` | fn |  |
| 2282 | `backupCurrent` | fn | （真实事故：s 账号备份曾被 2026-08-21 存档覆盖成 8-19 的 token）。 |
| 2301 | `resolveAuthTarget` | fn |  |
| 2307 | `sameChannel` | const |  |
| 2348 | `getAccountOrder` | fn | 账号展示顺序保存在 profile 元数据中，不改写登录备份格式。0 表示未排序，排在末尾。 |
| 2352 | `setAccountOrder` | fn |  |
| 2372 | `setAccountNote` | fn | 备注仅写入当前 profile 的元数据，保留认证备份和其他账号设置。 |
| 2384 | `listAccounts` | fn | 列出所有已备份账号（直接读备份文件提取展示字段，按最近刷新时间倒序） |
| 2443 | `deleteAuthFilesForUid` | fn | 的根因：删除只清了 backups 目录，auth 目录里残留的存档会在下一次扫描时复活账号。 |
| 2480 | `deleteAccount` | fn | 永久删除某个账号的备份文件（不影响当前登录） |
| 2543 | `syncOfficialAuthFromSource` | fn |  |
| 2601 | `tmpQ` | const |  |
| 2624 | `authCredentialFacts` | fn | 解析 auth 原始字节的凭证时效（只读，不修改入参的磁盘内容）。 |
| 2642 | `authCredentialNewer` | fn | a 是否严格比 b 新（任一时效字段更大即视为更新）。 |
| 2651 | `officialAuthStorePath` | fn | 计算官方认证存储路径：<WORKBUDDY_CONFIG_DIR 或 dataRoot>/auth/<basename>；与真相源同路径时返回 null。 |
| 2663 | `writeRelaunchAuthFromBackup` | fn |  |
| 2718 | `prepareAuthBeforeClientLaunch` | fn |  |
| 2723 | `add` | const |  |
| 2791 | `syncMacDevAuthMirror` | fn |  |
| 2813 | `syncAuthMirrorCopies` | fn | 把已写入的主登录文件同步到其它**目录已存在**的登录副本（绝不新建客户端没有的目录）。 |
| 2829 | `switchTo` | fn |  |

## scripts/win-launcher.js  （2069 行 / 107 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 115 | `injectRetryDelay` | fn | 24 次合计覆盖约 60 秒。WorkBuddy 维持原样。 |
| 125 | `log` | fn |  |
| 132 | `sleep` | fn | ---------- 小工具 ---------- |
| 134 | `clientBinaryVersion` | fn | 仅从客户端路径解析版本号/文件名，不把用户目录带进 Sentry。 |
| 139 | `startupLogTail` | fn | 采集 launcher.log 尾部作为客户端启动崩溃的归因线索（脱敏 + 限长）。 |
| 147 | `readApiToken` | fn |  |
| 154 | `localApiHeaders` | fn |  |
| 159 | `readUiPortFile` | fn |  |
| 163 | `writeUiPortFile` | fn |  |
| 172 | `useUiPort` | fn |  |
| 179 | `configureUiPort` | fn |  |
| 204 | `relaunchWithDesktopShell` | fn |  |
| 221 | `runHiddenPowerShell` | fn |  |
| 250 | `showWindowsMessageBox` | fn |  |
| 256 | `showWindowsNotification` | fn |  |
| 267 | `powershellQuote` | fn |  |
| 271 | `reportAndExit` | fn |  |
| 276 | `validCdpPort` | fn |  |
| 280 | `readCdpPortFile` | fn |  |
| 287 | `writeCdpPortFile` | fn |  |
| 296 | `cdpPortCandidates` | fn |  |
| 299 | `add` | const |  |
| 307 | `portOpen` | fn |  |
| 316 | `isLocalPortAvailable` | fn |  |
| 320 | `finish` | const |  |
| 335 | `reserveEphemeralCdpPort` | fn |  |
| 339 | `finish` | const |  |
| 352 | `httpGet` | fn |  |
| 364 | `httpPost` | fn |  |
| 378 | `isWorkBuddyCdp` | fn |  |
| 382 | `isWorkBuddyCdpAt` | fn |  |
| 401 | `configureCdpPort` | fn |  |
| 433 | `strictPowerShellLines` | fn |  |
| 443 | `bestEffortPowerShellLines` | fn |  |
| 452 | `powershellLiteral` | fn |  |
| 457 | `getWorkBuddyProcesses` | fn | 通过 CIM 查询当前 profile 主程序的路径、父 PID 和命令行；命令行正文绝不写入日志/Sentry。 |
| 476 | `daemonRunning` | fn | 仅保留为本地端口诊断；daemon 启动成功必须走 exactDaemonStatus 完整身份校验。 |
| 480 | `isPrewarmProcess` | fn |  |
| 484 | `workBuddyProcesses` | fn |  |
| 499 | `tasklistProcessIds` | fn | 只读诊断：tasklist 结果仅写入失败快照，绝不进入任何 taskkill 参数或退出判定。 |
| 515 | `processCdpPort` | fn |  |
| 521 | `processHasCdpArg` | fn |  |
| 525 | `processDiagnostics` | fn |  |
| 546 | `logProcessDiagnostics` | fn |  |
| 554 | `requireWorkBuddyClosedBeforeLaunch` | fn | 通过 quitWorkBuddy() 对当前 profile 的已验证进程做精确重启。 |
| 570 | `readDaemonVersion` | fn |  |
| 578 | `readDaemonIdentity` | fn |  |
| 591 | `findNode` | fn | ---------- 定位 node（安装包内置优先，WorkBuddy 托管运行时次之，最后 PATH） ---------- |
| 631 | `findWorkBuddy` | fn |  |
| 633 | `tryFile` | const |  |
| 658 | `addCandidate` | const |  |
| 665 | `psQuote` | const |  |
| 751 | `psLiteral` | const |  |
| 777 | `listenerPids` | fn |  |
| 793 | `queryNodeProcesses` | fn |  |
| 820 | `uniqueNodeProcess` | fn |  |
| 832 | `hasAnyNodeProcess` | fn | 多个 daemon，所以这里只要**存在任一**即可，不能用 uniqueNodeProcess（它要求唯一）。 |
| 840 | `readWatchdogPid` | fn |  |
| 852 | `watchdogState` | fn |  |
| 910 | `validateDaemonProcess` | fn |  |
| 922 | `exactDaemonStatus` | fn |  |
| 939 | `readStatus` | fn |  |
| 946 | `authenticatedElevatedDaemonStatus` | fn |  |
| 958 | `waitForExactDaemon` | fn |  |
| 972 | `killVerifiedNodeProcess` | fn |  |
| 992 | `authorizeDaemonTermination` | fn |  |
| 1005 | `removeWatchdogPidIf` | fn |  |
| 1012 | `stopDaemonByPort` | fn |  |
| 1056 | `ensureDaemon` | fn |  |
| 1125 | `workBuddyRunning` | fn | ---------- 2/3. WorkBuddy CDP 处理 ---------- |
| 1129 | `runTaskkill` | fn |  |
| 1133 | `finish` | const |  |
| 1146 | `waitForWorkBuddyExit` | fn |  |
| 1155 | `exitSnapshot` | fn |  |
| 1163 | `killForExit` | fn |  |
| 1180 | `killVerifiedWorkBuddyProcess` | fn |  |
| 1198 | `quitWorkBuddy` | fn |  |
| 1237 | `launchWorkBuddy` | fn |  |
| 1268 | `waitForWorkBuddyCdp` | fn |  |
| 1275 | `start` | const |  |
| 1336 | `findNextAvailableCdpPort` | fn |  |
| 1345 | `injectNow` | fn |  |
| 1381 | `injectNowOrPending` | fn |  |
| 1392 | `hasElevatedSessionConsent` | fn |  |
| 1400 | `nativeHelperPath` | fn |  |
| 1404 | `runNativeHelper` | fn |  |
| 1420 | `nativeWorkBuddyProcessSummary` | fn |  |
| 1443 | `nativeWorkBuddyDiscoverySummary` | fn |  |
| 1447 | `nativeWorkBuddyRunning` | fn |  |
| 1454 | `stopNativeWorkBuddy` | fn |  |
| 1485 | `isAccessDeniedStopError` | fn |  |
| 1502 | `tryStopNativeWorkBuddy` | fn |  |
| 1517 | `findWorkBuddyNative` | fn |  |
| 1529 | `add` | const |  |
| 1628 | `stopVerifiedLegacyManagedLifecycle` | fn |  |
| 1636 | `nativeDaemonDiagnostics` | fn |  |
| 1675 | `nativeCdpDiagnostics` | fn |  |
| 1700 | `nativeDaemonStatusMatches` | fn |  |
| 1717 | `waitForNativeDaemon` | fn |  |
| 1736 | `stopNativeLifecycle` | fn |  |
| 1746 | `ensureDaemonNative` | fn |  |
| 1763 | `startWatchdog` | const |  |
| 1776 | `waitWithProgress` | const |  |
| 1801 | `waitForWorkBuddyCdpNative` | fn |  |
| 1806 | `start` | const |  |
| 1877 | `nativeLaunchFailed` | fn |  |
| 1884 | `nativeStartupMain` | fn |  |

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

合计 **2408** 个函数。
