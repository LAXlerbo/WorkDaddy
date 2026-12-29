# 代码索引（自动生成，勿手改）

> 由 `.wd-analysis/gen-code-index.js` 生成 · 2026-12-29 17:47:34
> 用途：定位大文件里的函数，**替代「grep 整个文件」**（索引按需读，不常驻上下文）。
> 查法：`node .wd-analysis/gen-code-index.js --grep <关键词>`

## scripts/daemon.js  （22797 行 / 769 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 67 | `resolveDaemonPrivilege` | fn |  |
| 325 | `readAutomationsTolerant` | fn |  |
| 400 | `dshOpsFindNodeExe` | fn | 探测 WorkBuddy 自带的 node（mcp.json 里 dsh-ops 条目需要绝对路径）。 |
| 413 | `dshOpsInspectDir` | fn | 读某目录下的部署状态（不抛异常）。 |
| 433 | `dshOpsReadMcp` | fn | 读 mcp.json（严格：存在但损坏时抛错，绝不覆盖用户配置）。 |
| 443 | `dshOpsStatus` | fn | 综合状态：安装 / 注册 / 启用。 |
| 472 | `dshOpsHttpGet` | fn | 下载（跟随重定向，120s 超时，200MB 上限）。 |
| 500 | `dshOpsUntar` | fn | 最小 tar 解析（npm tarball 为 ustar；只取普通文件，其余跳过）。 |
| 521 | `dshOpsVerifyIntegrity` | fn | sha512 完整性校验（integrity 形如 sha512-<base64>）。 |
| 529 | `dshOpsRegister` | fn | 把 dir 写成 mcp.json 的 dsh-ops 一条（幂等，保留既有 disabled 状态；顺手清 0.3.0 残留的 fastctx）。 |
| 543 | `dshOpsInstall` | fn | 安装：复用已有部署优先；否则从 npm 下载并校验后落盘。 |
| 600 | `dshOpsToggle` | fn | 启用 / 停用（只改 mcp.json 两条的 disabled）。 |
| 611 | `dshOpsUninstall` | fn | 从 mcp.json 注销；purge=true 时另删 WorkDaddy 自己装的目录（有 manifest 才删）。 |
| 1019 | `persistScheduleLedger` | fn |  |
| 1029 | `noteScheduleSlot` | fn | 槽位命中时登记「这一刻本该发生一次发送」（由 createScheduleTicker 的 onSlot 回调触发） |
| 1049 | `recordScheduleSlotOutcome` | fn | 运行结束后回填结果。只有登记过的槽位才回填（手动/事件/interval 运行不带 slot） |
| 1069 | `scheduleVerifyNotify` | fn |  |
| 1079 | `runScheduleVerify` | fn | 一拍：找出「该发而没发成」的槽位 → 写桌面人话报告 + 弹一次汇总提示 + 标记已上报 |
| 1086 | `nameOf` | const |  |
| 1136 | `waitForManualCdpReady` | fn |  |
| 1146 | `loadApiToken` | fn | 用 wx + 重读避免两个 watchdog 进程启动竞态时各自生成一枚 token。 |
| 1147 | `valid` | const |  |
| 1173 | `diagnosticsEnabled` | fn |  |
| 1181 | `redactDiagnosticText` | fn |  |
| 1194 | `shouldPersistBreadcrumb` | fn |  |
| 1200 | `validCdpPort` | fn |  |
| 1204 | `readCdpPortFile` | fn |  |
| 1214 | `writeCdpPortFile` | fn |  |
| 1229 | `readUiPortFile` | fn |  |
| 1233 | `writeUiPortFile` | fn |  |
| 1248 | `cdpPortCandidates` | fn |  |
| 1250 | `add` | const |  |
| 1258 | `isLocalPortAvailable` | fn |  |
| 1262 | `finish` | const |  |
| 1277 | `findAvailableCdpPort` | fn |  |
| 1284 | `selectCdpPort` | fn |  |
| 1342 | `updateBusy` | fn |  |
| 1346 | `updateSnapshot` | fn |  |
| 1354 | `sameUpdate` | fn |  |
| 1358 | `reportUpdateError` | fn |  |
| 1364 | `recoverUpdateAttempt` | fn |  |
| 1388 | `updateSourceOrder` | fn | 源尝试顺序：粘性源优先，其余按 UPDATE_SOURCES 定义顺序补齐 |
| 1393 | `updateDebug` | fn |  |
| 1394 | `scrub` | const |  |
| 1424 | `writeUpdateAttempt` | fn |  |
| 1435 | `macWorkDaddyAppPath` | fn |  |
| 1458 | `resolveApplyUpdateVbs` | fn |  |
| 1477 | `semverCompare` | fn | 简单 semver 比较：a > b → 1，a < b → -1，相等 → 0（忽略预发布后缀） |
| 1490 | `hardTimeout` | fn | 这里用独立定时器到点强制 destroy + reject，保证「检查更新」不会长时间挂着。返回取消函数。 |
| 1502 | `httpsGet` | fn | 带超时的 HTTPS GET（返回 statusCode + body + headers） |
| 1531 | `githubAuthHeaders` | fn |  |
| 1541 | `latestTagViaHtml` | fn | 这条路径不消耗 GitHub API 配额，是 API 被限流时的兜底检测手段（拿不到资产名与 SHA-256）。 |
| 1565 | `deterministicAssetURL` | fn | 用于 API 被限流、只剩「网页检测」时的下载兜底；URL 可用不代表有 SHA-256。 |
| 1572 | `selectUpdateAsset` | fn |  |
| 1580 | `validUpdateIdentity` | fn |  |
| 1588 | `updateTargetPath` | fn |  |
| 1594 | `shaFromReleasePage` | fn | 网页兜底专用：从 Release 页面正文取当前 profile 安装包的 SHA-256（不消耗 API 配额）。 |
| 1606 | `parseSha256` | fn | 多渠道发布只接受与安装包名称绑定的摘要，展示文案长度不影响校验。 |
| 1616 | `parseSha256Map` | fn | Gitee 镜像没有 asset.digest 字段，多资产发布必须在 notes 里逐文件给哈希。 |
| 1626 | `normalizeAssetSha256` | fn |  |
| 1631 | `expectedUpdateSha256` | fn |  |
| 1636 | `checkUpdate` | fn | 仅检查阶段允许刷新元数据，安装就绪状态只对原目标有效。 |
| 1649 | `checkUpdateOnce` | fn |  |
| 1727 | `applyCache` | const | 二次兜底：读上次成功缓存。只认同一仓库的缓存，避免换源后读到旧数据。 |
| 1794 | `versionCheckPayload` | fn | 「关于」页需要的版本汇总字段 |
| 1817 | `updateDownloadCandidates` | fn |  |
| 1823 | `updateDownloadChannel` | fn |  |
| 1835 | `invalidUpdateResponse` | fn |  |
| 1841 | `probeUpdateRoute` | fn | 每条线路共用一个截止时间，重定向不会延长测速。 |
| 1845 | `cancel` | const |  |
| 1858 | `visit` | fn |  |
| 1892 | `rankUpdateRoutes` | fn |  |
| 1913 | `preferFasterRoute` | fn |  |
| 1919 | `downloadUpdate` | fn |  |
| 1936 | `streamUpdateAsset` | fn | 单通道流式下载：跟随 302 但不覆写 updateState.dmgUrl（否则失败后无法回退其它候选） |
| 1942 | `fail` | const |  |
| 1953 | `armStall` | const |  |
| 2013 | `downloadUpdateInternal` | fn |  |
| 2069 | `tryCandidate` | const |  |
| 2140 | `sha256File` | fn | 计算文件 SHA-256 |
| 2144 | `inspectPackagedApp` | fn |  |
| 2161 | `packagedAppVersionError` | fn |  |
| 2175 | `validateUpdateArtifact` | fn | 和旧版残留文件都可能留下普通文件。hdiutil imageinfo 是 macOS UDIF 的确定性预检。 |
| 2227 | `apiHostForAccount` | fn |  |
| 2243 | `normTs` | fn | 时间戳归一化：秒/毫秒/字符串 → 毫秒；无效返回 null |
| 2251 | `httpJson` | fn | 带超时的 JSON 请求（返回解析后的 JSON；解析失败回退 {code,message}） |
| 2291 | `buildSeamlessAuthFile` | fn | （{account, auth, accounts, allAccounts}，与 lib.js switchTo 写回的格式一致） |
| 2358 | `scheduleOAuthStateCleanup` | fn |  |
| 2364 | `saveSeamlessAccount` | fn | 把无感登录采集到的账号写入 accounts/<uid>.info 备份（不触碰当前登录文件） |
| 2385 | `oauthPollOnce` | fn | 轮询一次授权结果：未完成返回 {done:false}；完成则入库并返回账号信息 |
| 2414 | `accData` | const |  |
| 2426 | `extractAppFromDmg` | fn | 从 dmg 中解出 WorkDaddy.app 到 UPDATE_DIR（挂载→拷贝→卸载），返回 app 目录 |
| 2475 | `applyUpdate` | fn | 由 Inno Setup 确认 WorkBuddy 已退出、替换文件并启动新版。 |
| 2486 | `applyUpdateOnce` | fn |  |
| 2512 | `markAttemptFailure` | const |  |
| 2521 | `markSpawnFailure` | const |  |
| 2635 | `rotateLogsIfNeeded` | fn | logWriteCount 声明在文件前部（模块初始化阶段也要能写日志，见那里的注释） |
| 2650 | `log` | fn |  |
| 2661 | `isLockPermissionError` | fn |  |
| 2665 | `reportDaemonLockFallback` | fn |  |
| 2675 | `isCurrentWindowsDaemonProcess` | fn |  |
| 2710 | `acquireDaemonLock` | fn | Windows 数据目录锁不可写时，使用同一台机器用户临时目录中的哈希锁继续保证单实例。 |
| 2767 | `releaseDaemonLock` | fn |  |
| 2786 | `selectWorkBuddyAuthMode` | fn |  |
| 2804 | `alignOfficialAuthStore` | fn |  |
| 2840 | `scheduleBackup` | fn |  |
| 2873 | `authWatchDirs` | fn | 兜底：登录文件本身变化（每次打开/刷新 WorkBuddy 都会重写该文件）。 |
| 2875 | `add` | const |  |
| 2885 | `handleAuthFsEvent` | fn |  |
| 2909 | `refreshOfficialAuthWatch` | fn |  |
| 2971 | `settlePendingReloadInjection` | fn |  |
| 2983 | `armPendingReloadInjection` | fn |  |
| 3005 | `runPendingReloadInjection` | fn |  |
| 3032 | `findCdpEndpoint` | fn |  |
| 3041 | `ports` | const | 不会退化成「只看标题」的猜测，也就不会误连兄弟端。 |
| 3076 | `targetsBelongToProfile` | fn |  |
| 3096 | `isWorkBuddyCdpTarget` | fn |  |
| 3102 | `getPageTarget` | fn |  |
| 3108 | `cleanupForeignInjectedTargets` | fn |  |
| 3116 | `cleanupForeignInjectedTarget` | fn |  |
| 3125 | `finish` | const |  |
| 3170 | `cdpFocusDiagnostics` | fn |  |
| 3184 | `cdpMouseClick` | fn |  |
| 3208 | `cdpSend` | fn |  |
| 3222 | `settle` | const |  |
| 3249 | `cdpActivatePage` | fn | 激活页面（强制 lifecycle active + 置前），供 cdpSend 自动恢复与 devtools-proxy 保活复用 |
| 3250 | `raw` | const |  |
| 3262 | `connectCdp` | fn |  |
| 3350 | `waitForPageReadyThenDispatch` | fn |  |
| 3352 | `retry` | const |  |
| 3365 | `dispatchAutomationEvent` | fn |  |
| 3401 | `onCdpEvent` | fn |  |
| 3409 | `url` | const |  |
| 3499 | `resetClientDebugState` | fn |  |
| 3509 | `updateClientDebugState` | fn | clientRunning: true=进程在跑 / false=没跑 / null=未知（探测失败时不计数，避免误报） |
| 3534 | `readRecentSessionModelId` | fn | 从当前会话最新 jsonl 尾部读最后一次成功调用的模型 id（用于消息流限流兜底，绝不编造 unknown-model）。 |
| 3573 | `readLimitMessage` | fn |  |
| 3578 | `recordModelRateLimitFromMessage` | fn |  |
| 3580 | `hits` | const |  |
| 3614 | `recordModelRateLimitFromBanner` | fn |  |
| 3622 | `hits` | const |  |
| 3650 | `scanWorkBuddyTranscriptLimits` | fn |  |
| 3676 | `safeClientRunning` | fn |  |
| 3705 | `lightClientRunning` | fn | 本函数只回答「在不在跑」。 |
| 3749 | `clientRunningRefreshDelay` | fn | 不提供 process，顶层读取会直接抛 ReferenceError。 |
| 3757 | `refreshClientRunning` | fn |  |
| 3779 | `startClientRunningMonitor` | fn | --probe-client-running 也会加载本文件，提前刷新会递归拉起探测子进程。 |
| 3790 | `clientRecoveryBlocked` | fn |  |
| 3798 | `quitForClientRecovery` | fn | 只用于 macOS 状态页恢复。取消退出、超时、进程状态未知均停止，不进入强杀路径。 |
| 3805 | `clientStandby` | fn |  |
| 3809 | `cdpLoop` | fn |  |
| 3866 | `ideSend` | fn |  |
| 3885 | `ideInjectPage` | fn |  |
| 3932 | `ideConnectPage` | fn |  |
| 3990 | `ideSyncScan` | fn |  |
| 4023 | `reloadIdeWorkbenchWindows` | fn | 会触发 clearHistoryIndexCache。reload 后 loadEventFired 处理器会自动补注入。 |
| 4042 | `plannedRelaunchDevMode` | fn | 计算「即将以调试端口拉起」的客户端登录模式：5.14.1+ 版本化主程序必为 dev（true），其余为 false/null。 |
| 4059 | `buildFastSwitchStopExpr` | fn | 可能在切到目标账号后继续往副本会话写文件（实测在 B 副本产生独有分支，触发 mtime 双向冲突自锁）。 |
| 4080 | `stopActiveGenerationBeforeFastSwitch` | fn |  |
| 4134 | `fastSwitchConfigPath` | fn | 并轮询页面内 wb.account.profile().uid 确认目标账号真的生效；超时或失败回退退出重启。 |
| 4136 | `readFastSwitchConfig` | fn |  |
| 4145 | `writeFastSwitchConfig` | fn |  |
| 4151 | `buildTargetAccountSnapshotFromDisk` | fn |  |
| 4171 | `buildRepairNavUrlExpression` | fn |  |
| 4173 | `embed` | const |  |
| 4179 | `fix` | fn |  |
| 4198 | `navigateWorkBuddyForAccountSwitch` | fn |  |
| 4253 | `restartWorkBuddyForAccountSwitch` | fn |  |
| 4327 | `reloadWorkBuddyPage` | fn |  |
| 4329 | `withTimeout` | const |  |
| 4371 | `autoFocusSessionByTitle` | fn | 并自动展开折叠的分组；最长约 26s，找不到则静默放弃。 |
| 4494 | `queryWindowsWorkBuddyProcesses` | fn |  |
| 4508 | `resolveWorkBuddyBinary` | fn |  |
| 4511 | `tryFile` | const |  |
| 4523 | `psCmd` | const |  |
| 4552 | `addCandidate` | const |  |
| 4559 | `psQuote` | const |  |
| 4637 | `runCommand` | fn |  |
| 4644 | `finish` | const |  |
| 4668 | `restoreWorkBuddyWindow` | fn | Windows 的 WorkBuddy 可能记住“最小化到托盘”状态；重启后显式恢复主窗口，避免只看到托盘图标。 |
| 4723 | `restoreWorkBuddyWindowWhenReady` | fn |  |
| 4732 | `verifiedWindowsWorkBuddyProcesses` | fn |  |
| 4748 | `revalidateWindowsWorkBuddyProcess` | fn |  |
| 4765 | `linuxWorkBuddyPids` | fn |  |
| 4789 | `workBuddyRunning` | fn |  |
| 4806 | `waitForWorkBuddyExit` | fn |  |
| 4821 | `waitForWorkBuddyExitTolerant` | fn |  |
| 4834 | `gracefulWindowCandidates` | fn | 只排除由原生参数明确标识的无窗口辅助进程；识别不出主进程时维持原流程。 |
| 4846 | `quitWorkBuddy` | fn |  |
| 4892 | `detail` | const |  |
| 4924 | `findWorkDaddyApp` | fn | 探测 WorkDaddy.app 位置（macOS 专用：退出登录后打开它，由其 launcher 以 CDP 模式重启 WorkBuddy 并注入组件） |
| 4950 | `resolveLauncherHome` | fn |  |
| 4960 | `resolveLinuxLaunchTarget` | fn |  |
| 4975 | `relaunchWorkBuddy` | fn | 重新启动 WorkBuddy：macOS 优先走 WorkDaddy.app launcher；Windows 直接带 CDP 参数重启 exe |
| 5053 | `clickByText` | fn |  |
| 5099 | `findByText` | fn |  |
| 5128 | `CLAIM_TEXTS` | const | ================= 自动领取积分（轮询点击"立即领取"） ================= |
| 5134 | `claimDebugFile` | fn | 临时调试日志：把领取查找过程写到 /tmp，方便排查"明明有按钮却识别不到" |
| 5137 | `claimLog` | fn |  |
| 5145 | `sleep` | fn |  |
| 5150 | `waitPageLoaded` | fn | 等待页面加载完成（reload 后调用），超时返回 false |
| 5197 | `automationStateFile` | const |  |
| 5198 | `readAutomationState` | fn |  |
| 5201 | `writeAutomationState` | fn |  |
| 5207 | `automationAccountStatus` | fn |  |
| 5241 | `automationDeepLocatorExpression` | fn |  |
| 5256 | `first` | fn |  |
| 5261 | `choose` | fn |  |
| 5262 | `firstByAttribute` | fn |  |
| 5272 | `automationDomAction` | fn |  |
| 5273 | `assertActive` | const |  |
| 5286 | `read` | const |  |
| 5342 | `automationHttpRequest` | fn |  |
| 5368 | `automationPublicRun` | fn |  |
| 5376 | `automationPanelSetInputActive` | fn | 运行结束若运行前面板本是展开的，再走「点机器人按钮」同一条 setOpen(true) 恢复。全程可逆。 |
| 5391 | `automationPanelSetOpen` | fn |  |
| 5399 | `automationPanelIsOpen` | fn | 读当前面板是否展开（.wbs-panel 是否带 .show，且视觉可见） |
| 5408 | `automationClearStaleHideTag` | fn | daemon 重启/运行中断可能残留，页面会一直面板不可见）。无 tag 时是 no-op，不影响面板开合状态。 |
| 5421 | `automationMarkerProbeExpression` | fn | 返回值 { lastText, lastDone, rowCount } |
| 5436 | `automationNotifyToast` | fn |  |
| 5466 | `forceReleaseAccountSwitchGate` | fn | 强制释放陈旧闸门；返回是否真的释放了。 |
| 5474 | `clearStaleAccountSwitchGate` | fn | 占用超硬上限即视为上一轮异常退出（只在新调用者进来时惰性判定，不起定时器）。 |
| 5489 | `isAutoCopyJobSettled` | fn | 本地作业模型：status ∈ queued\|running\|done\|partial\|conflict\|error\|paused，没有完成 Promise。 |
| 5490 | `assertAutoCopySucceeded` | fn |  |
| 5496 | `recordAccountSyncResult` | fn |  |
| 5508 | `switchGateLog` | fn |  |
| 5515 | `assertAccountSwitchIdle` | fn |  |
| 5543 | `automationSwitchProgress` | fn |  |
| 5551 | `waitAutomationSyncBounded` | fn | 等入向同步「落定且成功」。被停止时立刻抛出（让上层走收尾），超时抛错而不是无限等。 |
| 5568 | `drainAutoCopyJobBounded` | fn | 停止后仍要等正在写盘的作业落定再释放账号锁 —— 提前释放会让「还原账号」与文件提交撞车。 |
| 5574 | `acquireAutomationAccountSwitch` | fn | 抢账号锁：忙碌时**有界等待**（上游是无限轮询），超时抛错。 |
| 5622 | `limitFailoverManualPublic` | fn |  |
| 5641 | `readLimitFailoverState` | fn |  |
| 5650 | `writeLimitFailoverState` | fn |  |
| 5661 | `limitFailoverAccounts` | fn | 全量账号（保证顺序）+ 已缓存的积分段（若该账号被查过积分）。 |
| 5675 | `orderCheckinAccounts` | fn | 未知到期时间排最后；到期时间相同保持原顺序（稳定排序，同上游 accountCreditCache.order 语义）。 |
| 5691 | `runCdpExpression` | fn |  |
| 5703 | `readLimitBanner` | fn |  |
| 5718 | `readStructuredError` | fn |  |
| 5722 | `readLiveModel` | fn |  |
| 5726 | `setLiveModel` | fn |  |
| 5730 | `readLastUserTaskText` | fn |  |
| 5738 | `readFailoverSnapshot` | fn |  |
| 5754 | `pickWorkbuddyDaemonClient` | fn |  |
| 5756 | `walk` | fn |  |
| 5793 | `cloudAgentCallExpression` | fn | 拼一次「渲染层调用 daemonClient[method](params)」的自包含表达式。 |
| 5808 | `cloudAgentCall` | fn | 调一次云侧能力，永不外抛 —— 失败以 `{ok:false,error}` 返回，便于上层分类。 |
| 5825 | `edgeSyncMappingDbPath` | fn |  |
| 5840 | `getEdgeSyncDb` | fn |  |
| 5853 | `readEdgeSyncRows` | fn |  |
| 5866 | `listLocalSessionIds` | fn | 本地仍存在的会话 id 集合（跨全部账号）——只有「本地已没了」的才算残留。 |
| 5892 | `probeCloudConversations` | fn |  |
| 5919 | `collectCloudGhosts` | fn |  |
| 5957 | `purgeCloudConversations` | fn |  |
| 5991 | `purgeCloudCopiesAfterLocalDelete` | fn |  |
| 6008 | `waitCloudClientReady` | fn | 切号会让页面整页 reload，React 树随之重建 —— 等 daemon 客户端重新挂上再动手。 |
| 6026 | `purgeCloudGhostsSwitching` | fn |  |
| 6035 | `switchBack` | const |  |
| 6076 | `limitReplyStartedExpression` | fn | 续跑是否已经"跑起来"：消息流里出现流式请求，或最后一条是 assistant。 |
| 6086 | `limitReplyStarted` | fn |  |
| 6091 | `taskHasFailoverStep` | fn | 找出启用中、且带 account.failoverContinue 步骤的任务（不写死 id，用户改名换 id 也能用）。 |
| 6098 | `findLimitFailoverTask` | fn |  |
| 6102 | `runningLimitFailoverRun` | fn |  |
| 6106 | `waitLimitVerdict` | fn |  |
| 6131 | `runLimitFailoverCore` | fn |  |
| 6162 | `hits` | const |  |
| 6451 | `buildLimitFailoverPorts` | fn |  |
| 6536 | `limitFailoverDesktopLogDir` | fn |  |
| 6545 | `writeAccountSwitchDesktopLog` | fn | 写桌面日志。**任何情况下都不抛**：日志写不出来不能影响切号本身。 |
| 6559 | `limitFailoverNotify` | fn |  |
| 6567 | `readLimitReplyIdle` | fn |  |
| 6571 | `limitFailoverAccountByUid` | fn |  |
| 6577 | `limitFailoverPrimaryUid` | fn |  |
| 6585 | `limitFailoverBlockedUntil` | fn | 两处一旦口径分叉，「选备选账号」与「等主账号窗口」就会各按各的时间走。 |
| 6591 | `limitFailoverLiveRole` | fn | 当前账号相对这次切号计划的状态：target(还在续跑账号) / primary(已经回到主账号) / other / unknown |
| 6600 | `cancelLimitFailoverSwitchBack` | fn |  |
| 6613 | `limitFailoverPlanCancelled` | fn |  |
| 6617 | `finishLimitFailoverSwitchBack` | fn |  |
| 6640 | `waitLimitFailoverChunks` | fn | 分片等待：期间随时可被「新一轮切号 / 手动切号 / 取消」打断 |
| 6655 | `runLimitFailoverSwitchBack` | fn |  |
| 6656 | `isCancelled` | const |  |
| 6657 | `elapsedMs` | const |  |
| 6658 | `stopIfUnsafe` | const |  |
| 6778 | `scheduleLimitFailoverSwitchBack` | fn |  |
| 6813 | `handleLimitFailoverOutcome` | fn | 注意 skip 不算「触发」，不写日志也不排切回。 |
| 6875 | `idleSwitchbackBusy` | fn | 此刻是否「不该抢账号」：任何任务在跑、切号在飞、切回计划待执行都算 |
| 6885 | `readSessionActivity` | fn |  |
| 6890 | `idleSwitchbackPublicState` | fn |  |
| 6923 | `runIdleSwitchBack` | fn | 真正执行一次「闲置切回」。切之前把所有前置条件再确认一遍（等待期间世界可能已经变了）。 |
| 7001 | `idleSwitchbackTick` | fn |  |
| 7060 | `startIdleSwitchbackTicker` | fn |  |
| 7075 | `withAccountPrefTimeout` | fn |  |
| 7084 | `captureAccountPrefSyncSnapshot` | fn |  |
| 7126 | `applyAccountPrefSyncAfterSwitch` | fn |  |
| 7153 | `automationSwitchAccount` | fn |  |
| 7215 | `readAutomationTurnState` | fn | ⚠️ hydration 不算「在飞」：历史还在加载时切号是安全的（v1.3.16 的教训）。 |
| 7222 | `waitForAutomationReplySettle` | fn | 等「当前会话没有在生成的回合」，最长 maxMs。ok:false 表示等满预算仍在生成。 |
| 7240 | `automationSwitchAccountWithSync` | fn | 行为与改动前完全一致 —— 闸门只加在「切完号要跑 steps」这一条路径上。 |
| 7253 | `runSwitch` | const | 会把其它运行的 DOM/发送步骤一起堵死（withInput 是模块级共享闸门）。 |
| 7276 | `automationRestoreAccountDeferring` | fn | 而硬切会掐死在跑的定时任务；代价不对等。 |
| 7288 | `automationAccountSwitchGuarded` | fn |  |
| 7310 | `automationNotificationNamespace` | fn |  |
| 7316 | `startAutomationRun` | fn |  |
| 7332 | `isCancelled` | const |  |
| 7335 | `appendRunLog` | const |  |
| 7350 | `panelPrepare` | const |  |
| 7362 | `withInput` | const |  |
| 7379 | `unconfirmedSendError` | const | ⚠️ 语义对齐 daemon.js 里那条既有政策：Do not retry an unconfirmed send. |
| 7389 | `readSession` | const | 必须保持原语义，否则会波及后面的「发送是否被受理」判定）。 |
| 7397 | `sessionAction` | const |  |
| 7405 | `openedUid` | const |  |
| 7436 | `accountUid` | const |  |
| 7532 | `completionReport` | const |  |
| 7559 | `publicAccounts` | const |  |
| 7560 | `publicCurrent` | const |  |
| 7563 | `sessionActionWithReceipt` | const | 定时任务核验台账把它当成 success 的凭据存起来（不改任何发送行为，只是旁路记录）。 |
| 7638 | `resumeAutomationAfterNavigation` | fn |  |
| 7649 | `todayStr` | fn |  |
| 7651 | `z` | const |  |
| 7655 | `loadCheckinCache` | fn |  |
| 7662 | `saveCheckinCache` | fn |  |
| 7687 | `accountBackupSignature` | fn | 备份文件的「指纹」（mtime+size）：文件换了，落盘的那份刷新时间就不再可信。 |
| 7696 | `loadTokenRefreshState` | fn |  |
| 7707 | `saveTokenRefreshState` | fn |  |
| 7721 | `persistedTokenRefreshState` | fn | 只有「备份文件未变」时，落盘的那份刷新时间才可信（否则宁可当没刷过）。 |
| 7727 | `rememberTokenRefreshSuccess` | fn |  |
| 7744 | `listAccountsWithRuntimeTokenCache` | fn |  |
| 7771 | `persistRefreshedAccount` | fn |  |
| 7793 | `refreshAccountBackupToken` | fn | 账号备份刷新：同 uid 复用在途任务，读 → 刷 → 按原信封加密写回。 |
| 7804 | `refreshAccountBackupTokenExecute` | fn |  |
| 7875 | `refreshAllAccountTokensOnPanelOpen` | fn |  |
| 7877 | `task` | const |  |
| 7883 | `worker` | const |  |
| 7916 | `isDefiniteAuthRefreshError` | fn | 刷新失败是否属于「服务端明确拒绝凭据」；网络/本地异常仅告警，不阻断切号。 |
| 7927 | `precheckTargetCredentialsBeforeSwitch` | fn |  |
| 7953 | `prepareLiveAuthBeforeSwitch` | fn | 切号前等在途刷新落盘，把当前实时登录态对齐备份，并预检目标账号凭据。 |
| 7972 | `dailyCheckin` | fn |  |
| 8021 | `claimDailyForUid` | fn |  |
| 8030 | `performAccountCheckin` | fn |  |
| 8078 | `injectWidget` | fn | 通过 CDP 把右下角组件注入到 WorkBuddy 渲染进程（幂等，可反复调用） |
| 8144 | `desc` | const |  |
| 8193 | `buildInjectScript` | fn |  |
| 8235 | `html` | fn |  |
| 8237 | `set` | method |  |
| 8240 | `set` | method |  |
| 8243 | `value` | method |  |
| 8294 | `waitForCdpReady` | fn | c. 都不成才把原始错误交出去，由 launcher 按自己的节奏继续重试。 |
| 8307 | `ideChannelMounted` | fn |  |
| 8314 | `injectWidgetManual` | fn |  |
| 8336 | `readCdpTargets` | fn |  |
| 8347 | `readLogTail` | fn |  |
| 8358 | `collectDiagnostics` | fn |  |
| 8383 | `writeDiagnosticsSnapshot` | fn |  |
| 8427 | `codeBuddyProfileOwnerIds` | fn | 认不出来的 owner 保留（可能是删掉的账号或旧安装留下的），宁可多算也不静默丢。 |
| 8437 | `codeBuddyForeignOwnerIds` | fn |  |
| 8448 | `assertCodeBuddySessionsIdle` | fn | 渲染层问不到。运行中的会话被改归属会丢正文，所以写入前必须先问一次。 |
| 8451 | `sessions` | const |  |
| 8457 | `sqliteRun` | fn |  |
| 8460 | `sqliteQuery` | fn |  |
| 8475 | `officialSlotOf` | fn | 本地时区槽位 `YYYY-MM-DDTHH:MM`（与 scheduled-send 的 localSlot 同格式）。 |
| 8476 | `pad` | const |  |
| 8493 | `readOfficialAutomations` | fn |  |
| 8504 | `items` | const |  |
| 8538 | `findOfficialSlotConflicts` | fn |  |
| 8567 | `sessionPayloadExists` | fn | 会话载荷确实存在，并逐级拒绝符号链接/普通文件后再创建缺失目录。 |
| 8586 | `createDirectoryNoFollow` | fn |  |
| 8609 | `repairMissingSessionWorkspaces` | fn |  |
| 8683 | `sessionRangeMs` | fn |  |
| 8694 | `isCopyableSessionEntry` | fn | 并跳过目标已是源的同 inode 硬链接（内容已物理同源），避免 fs.cp 抛 EINVAL 误记 failedFiles。 |
| 8715 | `copySessionFiles` | fn | workspace/sessions/<id>/ 产物目录留到第二阶段单独复制，避免单条会话堵死整条串行队列。 |
| 8719 | `copyOne` | const |  |
| 8746 | `onlyCopyable` | const | 另外跳过已是同 inode 硬链接的目标文件（产物硬链接去重后的必然形态），防 fs.cp EINVAL。 |
| 8849 | `sessionBodyMtime` | fn |  |
| 8866 | `sessionContentMtime` | fn |  |
| 8870 | `visit` | const |  |
| 8904 | `directoryStats` | fn |  |
| 8933 | `measurePathBytes` | fn | 单条路径的体积：文件取 stat.size，目录递归求和。与 directoryStats 同口径（跳过符号链接）。 |
| 8944 | `sessionBucketPaths` | fn | 会话的全部本地路径，供体积统计与产物复制复用。 |
| 8970 | `sessionContentSize` | fn | 会话总体积 + 其中「产物目录」（workspace/sessions/<id>/）的体积。 |
| 8985 | `formatByteSize` | fn | 人类可读体积，用于日志与进度提示。 |
| 8996 | `autoCopySessionLabel` | fn | 会话展示名，用于进度条上「正在处理哪个会话」。 |
| 9016 | `sortAutoCopyPlanBySize` | fn |  |
| 9036 | `readCopyManifestCache` | fn |  |
| 9047 | `invalidateCopyManifestCache` | fn | 让缓存失效（写完清单后必须调，否则下一次排序还会拿到旧解析结果）。 |
| 9056 | `deriveCopyManifestFromCache` | fn |  |
| 9083 | `workspaceLinkMode` | fn | 读取 meta.autoCopy.workspaceLinkMode（'link' \| 'copy'），缺省为 link。 |
| 9094 | `detectWorkspaceLinkSupport` | fn | 一次性探测：当前卷是否支持硬链接。失败则本进程内永久回落复制。 |
| 9116 | `emptyWorkspaceCounters` | fn |  |
| 9124 | `transferWorkspaceTree` | fn |  |
| 9132 | `copyFileAt` | const |  |
| 9225 | `copySessionWorkspacePayload` | fn |  |
| 9247 | `outcome` | const |  |
| 9259 | `yieldAutoCopyToRenderer` | fn | reliable source of truth; choose the freshest on-disk snapshot first. |
| 9280 | `syncAutoCopyLineage` | fn | 不变量 I-1：全表 status='archived' 的行只允许属于主账号。 |
| 9414 | `changedSinceBaseline` | const | 若还让它拦在前面 return，内容判据永远走不到 —— 两条判据同时存在只会互相打架。 |
| 9438 | `forcedSource` | const | content 模式那两道闸门用的是另一个独立布尔 forcePinnedSource（见上）。 |
| 9450 | `trackPayload` | const |  |
| 9508 | `sleepMs` | const |  |
| 9619 | `autoCopyConflictSnapshot` | fn | 硬合会产出重复/错序的 tool_call 配对 —— 宁可让用户选一份，也不自动产出坏会话。 |
| 9665 | `listAutoCopyConflicts` | fn |  |
| 9678 | `dismissAutoCopyConflict` | fn | 只推进标尺、不碰会话内容 —— 这是「默认安全」的那一半：解掉自锁，数据一个字节都不动。 |
| 9692 | `preferAutoCopyConflict` | fn | 「以某个账号为准覆盖其余」——会丢数据，只在用户显式选择时调用。 |
| 9718 | `deleteSessionsCore` | fn | 删主账号的会话 → 向下级联，其他账号的同源副本一起删；删非主账号 → 只删本账号那一份。 |
| 9818 | `readNativeDeleteSweep` | fn |  |
| 9825 | `saveNativeDeleteSweep` | fn |  |
| 9838 | `pendingNativeDeletes` | fn | 水位线之后的待处理软删（只读，供进度展示与 sweep 使用） |
| 9845 | `sweepNativeSessionDeletes` | fn |  |
| 9917 | `readArchiveIsolation` | fn |  |
| 9924 | `saveArchiveIsolation` | fn |  |
| 9938 | `archiveIsolationEnabled` | fn |  |
| 9943 | `collectArchivedCopyState` | fn | 只读：全表 archived 活行 + 血缘登记索引（判定「这份副本在主账号那边还在不在」用） |
| 9959 | `members` | const |  |
| 10027 | `listArchivedCrossAccountCopies` | fn | 只读报告：主账号该留的 / 其他账号该清的 / 归类不明只上报的 |
| 10076 | `purgeLocalSessionCopyCore` | fn |  |
| 10108 | `purgeArchivedCrossAccountCopies` | fn |  |
| 10159 | `sweepArchivedCopies` | fn | 常驻拍子：只在「当前登录账号 ≠ 主账号」时删该账号名下的归档行（判定链见段首注释） |
| 10236 | `summarizeSessionImportErrors` | fn |  |
| 10246 | `archiveRelativePath` | fn |  |
| 10250 | `collectSessionArchiveFiles` | fn |  |
| 10253 | `collect` | const |  |
| 10293 | `ensureArchiveParentNoFollow` | fn |  |
| 10312 | `restoreSessionArchiveFiles` | fn |  |
| 10335 | `restoreStagedSessionArchiveFiles` | fn | from a JSON API payload or an unverified archive entry. |
| 10366 | `getSessionSyncCache` | fn |  |
| 10389 | `scheduleSessionSyncCacheSave` | fn | timer.unref() —— 缓存是尽力而为的，绝不允许它拖住 daemon 退出。 |
| 10405 | `isTaskSessionRecord` | fn |  |
| 10410 | `sqlPlaceholders` | fn |  |
| 10414 | `insertCopiedSession` | fn |  |
| 10444 | `createForkSession` | fn |  |
| 10484 | `prepareSessionExport` | fn |  |
| 10501 | `exportSessions` | fn |  |
| 10515 | `validImportedSessionUid` | fn |  |
| 10521 | `importSessions` | fn |  |
| 10525 | `importSessionArchives` | fn |  |
| 10573 | `adoptExistingCopyTarget` | fn |  |
| 10617 | `copySessionRecord` | fn |  |
| 10634 | `perform` | const |  |
| 10645 | `finishAutoDirty` | const |  |
| 10649 | `retain` | const |  |
| 10788 | `getSessionDirtyIndex` | fn |  |
| 10796 | `scheduleSessionDirtySave` | fn |  |
| 10813 | `markSessionDirty` | fn | 记一条脏标记；**只有真变化才置脏**（同一时刻的重复通知不写盘）。 |
| 10826 | `markSessionDirtyBaseline` | fn | renderer 建立基线（`body.ready`）。未建基线的账号一律 fail-open = 全当脏。 |
| 10831 | `clearSessionDirty` | fn | 清一条脏标记；`expectedAt` 不匹配就不清（**并发到来的新事件不许被旧的在飞清理抹掉**）。 |
| 10840 | `autoCopyDirtyFastpathEnabled` | fn | 批次 3 的开关：**默认关**（文件缺失 / 内容不是 {enabled:true} 都算关）。每次规划读一次。 |
| 10856 | `isAutoCopyRowCleanByDirty` | fn |  |
| 10861 | `lineageId` | const |  |
| 10870 | `buildAutoCopyPlan` | fn |  |
| 10953 | `isAutoCopyPausedError` | fn |  |
| 10960 | `beginRendererReloadPriority` | fn |  |
| 10975 | `hasPendingAutoCopyTo` | fn |  |
| 10984 | `pruneAutoCopyJobs` | fn |  |
| 10994 | `runAutoCopyQueue` | fn |  |
| 11027 | `autoCopyAfterAccountSwitch` | fn | 三个调用点统一走这里，别再各写一份（写散了必然漏）。 |
| 11094 | `enterSwitchFlowRunner` | fn | 进入一个切号流程；返回**幂等**的退出函数（重复调用不会把计数减成负）。 |
| 11123 | `setSwitchFlowPhase` | fn |  |
| 11129 | `terminal` | const |  |
| 11164 | `readSwitchFlowState` | fn | 读状态（惰性过期：终态留 TTL 供渲染层读到，过期即清）。 |
| 11176 | `requestSwitchFlowCancel` | fn | 「关闭弹窗」：置取消位 + 立刻请求中止复制（worker 在下个检查点收尾，不是硬停）。 |
| 11234 | `waitPreSyncSettled` | fn |  |
| 11288 | `preSyncBeforeSwitch` | fn |  |
| 11364 | `sids` | const |  |
| 11406 | `resolveSyncNowSources` | fn |  |
| 11407 | `all` | const |  |
| 11443 | `limitFailoverSyncWaitMs` | fn |  |
| 11478 | `openConversationById` | fn |  |
| 11502 | `fastExpr` | const |  |
| 11587 | `sidebarProbe` | const |  |
| 11757 | `prepareFailoverContinuation` | fn |  |
| 11763 | `degrade` | const |  |
| 11865 | `startAutoCopyJob` | fn |  |
| 11938 | `run` | const |  |
| 11946 | `finishPaused` | const | 任务（复制本身幂等：已完成的行按 mapping 判 skipped），重跑等于只搬剩下的。 |
| 12232 | `activeAutoCopyJob` | fn |  |
| 12245 | `publicAutoCopyJob` | fn |  |
| 12330 | `publicSpaceScanJob` | fn |  |
| 12354 | `buildSpaceScanResolvers` | fn |  |
| 12400 | `readSpaceScanCache` | fn | 读缓存：面板打开时先用旧结果秒出，再决定要不要重扫。 |
| 12412 | `startSpaceScanJob` | fn |  |
| 12502 | `isValidSessionId` | fn |  |
| 12511 | `matchedSessionIds` | fn |  |
| 12516 | `resolveManagedSessionTarget` | fn |  |
| 12529 | `isManagedDirectoryNoFollow` | fn |  |
| 12553 | `removeSessionAppCache` | fn | app/sessions.json 是共享窗口缓存，只移除所选会话的条目，不删除整个文件或 app 目录。 |
| 12587 | `deleteSessionFiles` | fn | tasks/<id>/、file-history/<id>/、artifact-index/<id>.json（全部按会话 id 精确删除，不可恢复） |
| 12593 | `delOne` | const |  |
| 12637 | `json` | fn |  |
| 12668 | `isAllowedApiOrigin` | fn |  |
| 12688 | `hasApiToken` | fn |  |
| 12695 | `isApiRequestAuthorized` | fn |  |
| 12704 | `isAllowedDevtoolsOrigin` | fn |  |
| 12744 | `readBody` | fn |  |
| 12749 | `ignoreLateError` | const |  |
| 12750 | `cleanup` | const |  |
| 12760 | `finish` | const |  |
| 12766 | `fail` | fn |  |
| 12772 | `onData` | fn |  |
| 12785 | `onEnd` | fn |  |
| 12796 | `onError` | fn |  |
| 12799 | `onIncomplete` | fn |  |
| 12831 | `workbuddySettingsPath` | fn |  |
| 12835 | `readWorkbuddySettings` | fn |  |
| 12845 | `ensureSettingsDirectory` | fn | 目录已存在（EEXIST 且确为目录）直接视为成功，避免把无害竞态误报成崩溃。 |
| 12861 | `settingsDirState` | fn | 上报纯状态布尔 + 脱敏后的原始错误消息，绝不携带用户主目录或凭据。 |
| 12878 | `writeWorkbuddySettings` | fn |  |
| 12884 | `buildAskRuleBlock` | fn |  |
| 12889 | `stripAskRule` | fn | 从 customPrompt 中移除 wbs 规则段（保留用户其它内容） |
| 12899 | `getAskModeState` | fn |  |
| 12901 | `customPrompt` | const |  |
| 12914 | `setAskMode` | fn |  |
| 12929 | `refreshAskModeIfEnabled` | fn | 启动时调用：如已启用决策弹窗，把旧的 ASK_MODE_RULE 替换为最新版本（用 ASK_MODE_TAG_START/END 精确识别） |
| 12971 | `buildZhReasoningBlock` | fn |  |
| 12976 | `stripZhReasoning` | fn | 从 customPrompt 中移除中文思考段（保留用户其它内容与决策弹窗段） |
| 12986 | `getZhReasoningState` | fn |  |
| 12988 | `customPrompt` | const |  |
| 13004 | `setZhReasoning` | fn |  |
| 13024 | `refreshZhReasoningIfEnabled` | fn | 启动时调用：如已启用中文思考，把旧的规则段替换为最新版本（用标记精确识别） |
| 13049 | `readNoDisturbState` | fn |  |
| 13052 | `state` | const |  |
| 13074 | `readNoDisturbApplied` | fn |  |
| 13078 | `hasAll` | const |  |
| 13093 | `removeListItems` | fn |  |
| 13099 | `ensureSandboxObj` | fn |  |
| 13108 | `applyNoDisturbSwitch` | fn |  |
| 13112 | `recordAndMerge` | const | 关闭：仅回滚「本次新增」，绝不删除用户原有项。 |
| 13118 | `rollback` | const |  |
| 13166 | `setNoDisturbSwitch` | fn | 读-改-写（整文件原子替换），并维护 wbs.noDisturb.state |
| 13181 | `noDisturbAudit` | fn |  |
| 13216 | `acAppConfigPath` | fn |  |
| 13219 | `readAppConfig` | fn |  |
| 13227 | `writeAppConfig` | fn | 原子写 app-config.json：目录自动创建、0644、临时文件 + rename，写后由调用方读回校验 |
| 13232 | `acBlock` | fn |  |
| 13239 | `stripACBlocks` | fn |  |
| 13245 | `applyACBlock` | fn | 开启=追加（幂等：先剥离再追加，最终只保留一个最新 v1 块）；关闭=剥离 |
| 13251 | `acCustomPromptPresent` | fn |  |
| 13256 | `readAutoContinueState` | fn |  |
| 13271 | `setAutoContinue` | fn | 开启：先写 app-config（指令块），再持久化开关状态；关闭：先删除指令块，再持久化关闭状态 |
| 13288 | `refreshAutoContinueIfEnabled` | fn | 启动时调用：开关开启但指令块缺失/被外部改写 → 补写最新 v1 块；失败仅记录脱敏错误 |
| 13302 | `acDispatchEnter` | fn | 且内容非空时 Slate 自动隐藏占位符（解决 execCommand 模拟输入导致的占位符重叠/事件不生效）。 |
| 13319 | `acSendCurrentInput` | fn | 通过 CDP 直接发送「当前输入框已有内容」：仅聚焦 + 真实 Enter（不写入任何文字） |
| 13339 | `sessBuild` | fn |  |
| 13347 | `readSessionState` | fn |  |
| 13349 | `ns` | const |  |
| 13350 | `st` | const |  |
| 13380 | `writeSessionState` | fn |  |
| 13382 | `prior` | const |  |
| 13391 | `setSessionSwitch` | fn |  |
| 13399 | `addQuickPhrase` | fn |  |
| 13411 | `updateQuickPhrase` | fn |  |
| 13421 | `deleteQuickPhrases` | fn |  |
| 13430 | `reorderQuickPhrases` | fn | 任一不满足直接抛错 ⇒ 面板刷新后重试，避免「顺序被半截写入」把短语弄丢。 |
| 13448 | `insertQuickPhraseIntoComposer` | fn | 「替换并发送」语义 —— 用户可以先插入再自己改，不会误发。 |
| 13456 | `normalizeQuickPhraseIds` | fn |  |
| 13468 | `exportQuickPhrases` | fn |  |
| 13484 | `importQuickPhrases` | fn |  |
| 13509 | `acSendPhrase` | fn | 通过 CDP 发送指定短语：聚焦 composer → 全选 → 真实输入短语 → 真实 Enter（replace 式发送，多行短语按段落插入） |
| 13518 | `selectAutomationModelById` | fn |  |
| 13531 | `confirmAutomationModel` | fn |  |
| 13539 | `restoreAutomationNewTaskPreference` | fn |  |
| 13547 | `automationAgentSurfaceExpression` | fn |  |
| 13549 | `visible` | fn |  |
| 13550 | `isNewTask` | fn |  |
| 13551 | `composerText` | fn |  |
| 13578 | `readAutomationAgentSurface` | fn |  |
| 13586 | `ensureAutomationNewTask` | fn |  |
| 13646 | `openNewAutomationAgentTask` | fn |  |
| 13665 | `checkIdentityOnConnect` | fn |  |
| 13679 | `currentAccountWithPageCheck` | fn | 本地唯一配置决定面板当前项。页面只做交叉检查，不能把本地结果算作页面核实成功。 |
| 13681 | `switching` | const |  |
| 13685 | `finish` | fn |  |
| 13744 | `memoryAuditAccount` | fn | 体检只传递已确认的账号标识及来源，不向报告传递账号资料。 |
| 13752 | `memoryAuditAccount` | fn |  |
| 13760 | `currentAccount` | fn |  |
| 13766 | `a` | const |  |
| 13795 | `readAccountHealth` | fn |  |
| 13803 | `writeAccountHealth` | fn |  |
| 13819 | `recordAccountHealth` | fn |  |
| 13845 | `clearFailedCheckinCache` | fn |  |
| 13866 | `recoverAccountHealthAfterReauth` | fn |  |
| 13894 | `healthCheckinRecord` | fn |  |
| 13903 | `healthCheckinCache` | fn | 同上，但一次性过滤整张签到缓存（供 /api/accounts 复用同一份口径）。 |
| 13919 | `mergeLiveHealth` | fn |  |
| 13939 | `accountHealthRecords` | fn | 它只保留「今天签到成功」的记录，签到失败的 401 会被投影成 null，健康判据就断了。 |
| 13948 | `accountHealthBadges` | fn | 返回 `{ uid: 健康视图 }`。statusOnly=true 时去掉 uid 明细，只给状态接口用。 |
| 13965 | `groupAccountHealth` | fn | 按 state 分组 + 计数（`/api/account-health` 与面板概览用）。 |
| 13984 | `accountHealthSummary` | fn | 把健康视图投影成 /api/status 要的紧凑形状（**不带 uid 明细**）。 |
| 14000 | `sweepAccountHealth` | fn |  |
| 14019 | `buildFailoverHealthFilter` | fn |  |
| 14047 | `accountHealthUidOf` | fn | A8 端点的入参校验（与其他路由同一条 uid 口径）。 |
| 14057 | `accountHealthEcho` | fn |  |
| 14070 | `accountBackupFile` | fn |  |
| 14102 | `gatewayStatus` | fn |  |
| 14110 | `accountPool` | const | missing = 本仓有但池里没有（用户加的账号没进池）；stale = 池里有但本仓已删。 |
| 14156 | `gatewayCollectAccounts` | fn | 读本仓已登录的账号并解密（**复用 lib.js 的 [wd-compat] 解密器**，不另写一份帧格式）。 |
| 14165 | `auth` | const |  |
| 14166 | `account` | const |  |
| 14197 | `gatewaySyncAccounts` | fn |  |
| 14214 | `key` | const | 只在真的变了才写盘：本函数挂在每次账号备份之后，高频调用，无变化时不该碰磁盘。 |
| 14222 | `uidOf` | const |  |
| 14237 | `gatewaySyncAccountsQuiet` | fn | 同步后需要时给面板/日志一句话（安静版：只在真有变化时返回字符串）。 |
| 14252 | `gatewayProbeHealth` | fn | 探活（/healthz 免鉴权）。null = 不可达。 |
| 14271 | `gatewayFetchModels` | fn |  |
| 14303 | `sameGatewayOrigin` | fn |  |
| 14316 | `findGatewayModelEntry` | fn |  |
| 14328 | `readWorkbuddyModels` | fn |  |
| 14341 | `gatewayModelsOverview` | fn |  |
| 14379 | `by` | const |  |
| 14389 | `gatewayInstall` | fn | 下载 → SHA-256 校验 → 解压 → 凭证桥 → 生成 config。任一环节失败都不留半成品可用状态。 |
| 14391 | `task` | const |  |
| 14535 | `gatewayReadEnabled` | fn | 「用户是否启用」是 WorkDaddy 侧意图，与「装没装」分开记（沿用免打扰开关的记法）。 |
| 14542 | `gatewaySetEnabled` | fn |  |
| 14555 | `gatewayStart` | fn | 启动网关子进程（stdio 用 ['ignore','pipe','pipe']：本环境给子进程建 stdin 管道会 EBUSY）。 |
| 14589 | `gatewayStop` | fn |  |
| 14616 | `gatewayHealthSnapshot` | fn |  |
| 14627 | `normalizeGatewayHealth` | fn | 把 /healthz 原始结果规范成面板要用的形状。 |
| 14643 | `gatewayPoolSnapshot` | fn |  |
| 14645 | `accounts` | const |  |
| 14647 | `tu` | const |  |
| 14669 | `realmTotals` | const |  |
| 14683 | `gatewayFetchJson` | fn | 带鉴权地打网关自己的 HTTP 接口（本仓持有 api_key，前端不必知道它）。 |
| 14708 | `gatewayFindPidByPort` | fn |  |
| 14723 | `gatewayLogTail` | fn | 读网关日志尾部（面板排障用；只读最后 N 行，不整份加载）。 |
| 14745 | `refreshGatewayIfEnabled` | fn |  |
| 14784 | `tunnelPaths` | fn |  |
| 14794 | `tunnelReadEnabled` | fn |  |
| 14801 | `tunnelSetEnabled` | fn |  |
| 14811 | `tunnelConfigInfo` | fn | 从 frpc.toml 取 admin API 口子与远端映射（配置是用户可改的，所以每次都读盘，不缓存）。 |
| 14815 | `num` | const |  |
| 14816 | `str` | const |  |
| 14832 | `tunnelProbe` | fn |  |
| 14866 | `tunnelStatus` | fn |  |
| 14873 | `proxies` | const |  |
| 14897 | `tunnelStart` | fn | 启动隧道子进程（stdio 用 ['ignore','pipe','pipe']：本环境给子进程建 stdin 管道会 EBUSY）。 |
| 14939 | `tunnelScheduleRestart` | fn | 退避重拉：3s 起，每次 ×1.6，封顶 60s；连续 20 次仍失败就停手等人工。 |
| 14964 | `tunnelStop` | fn |  |
| 14994 | `tunnelLogTail` | fn | 读隧道日志尾部（面板排障用）。 |
| 15014 | `refreshTunnelIfEnabled` | fn | 启动时：用户启用过就自动拉起（与网关 autoStart 同模式；未安装则静默跳过）。 |
| 15051 | `stashDir` | fn | ================= 暂存提示词（stash）辅助 ================= |
| 15056 | `safeKey` | fn | 与 /api/stash 写入时相同的 key 生成规则：safe(uid) + '__' + safe(conversationId) |
| 15061 | `listStashRecords` | fn | 扫描 stash 目录，返回全部暂存记录（按 savedAt 倒序）及 uid -> nickname 映射 |
| 15088 | `stashFilePath` | fn | key 文件名校验：替换非法字符但不截断（key 本身由 safe() 逐段限制长度，可能超过 80 字符） |
| 15094 | `stashRecordByKey` | fn |  |
| 15101 | `fetchConvNames` | fn | 通过 CDP 抓取侧边栏会话列表，返回 conversationId -> 会话名 映射（用于筛选下拉展示会话名而非 id） |
| 15129 | `deleteStashRecord` | fn | 删除单条暂存记录（删文件 + 同步 stash-index.json） |
| 15152 | `buildBusyExpr` | fn |  |
| 15163 | `visibleIn` | fn | 误判空闲会在回复中输入，正文/图片回填容易失败，这是原设计刻意保守的原因。 |
| 15190 | `waitAiIdle` | fn | 等待 AI 空闲；超时返回 false |
| 15201 | `busy` | const |  |
| 15232 | `resolveUsageBoardPython` | fn | 解析可用的 python：环境变量 → 托管 venv → 托管 base（版本目录）→ PATH 兜底。 |
| 15254 | `latestUsageBoardHtml` | fn | usage-board 目录里最新一份看板 HTML 文件名；没有则返回 null。 |
| 15265 | `latestUsageUnifiedHtml` | fn | 统一用量看板的产物：unified-board-<stamp>.html。 |
| 15279 | `creditUsageQuery` | fn |  |
| 15287 | `readUsageStatusJson` | fn |  |
| 15292 | `runUsageStatusExtractor` | fn | 跑一次第三方抽取器（只为补充指标）。失败/超时都只返回 ok:false，绝不抛。 |
| 15298 | `done` | const |  |
| 15320 | `builtinAssetsDir` | fn |  |
| 15336 | `builtinWallpaperSource` | fn |  |
| 15345 | `initBuiltinAssets` | fn |  |
| 15580 | `listThemes` | fn | 主题列表（内置 + 用户自定义；自定义文件与内置同名时以文件为准，不重复列出） |
| 15607 | `getTheme` | fn | 取主题完整定义（含 colors）。优先读 themes/ 目录的自定义文件（可覆盖内置同名主题），否则回退内置 |
| 15640 | `releaseThemeByCdp` | fn | 原生外观归 WorkBuddy 管理。切号不迁移偏好；重连只恢复已开启的插件样式。 |
| 15646 | `restoreSavedTheme` | fn |  |
| 15682 | `loadThemePatches` | fn |  |
| 15698 | `themeExtrasCss` | fn | 主题附加样式：从 theme-patches.js 热加载，不硬编码在此 |
| 15710 | `loadThemeVars` | fn |  |
| 15726 | `themeVarsCss` | fn | 生成变量别名 CSS：isDark 时 darkOnly 条目加 html[data-theme="dark"] 前缀；浅色主题跳过 darkOnly 条目 |
| 15730 | `declOf` | const |  |
| 15741 | `lead` | const |  |
| 15749 | `readBackgroundBlur` | fn |  |
| 15761 | `themeMetaFile` | fn | 主题元数据文件位置：兼容 themes/<id>.json 与 themes/<id>/theme.json。 |
| 15770 | `streamVideoBodyToFile` | fn | 流式落盘视频上传，保留文件头用于格式嗅探。 |
| 15774 | `finish` | const |  |
| 15807 | `applyVideoWallpaperByCdp` | fn | 把视频层装入渲染进程；key 未变时复用已加载的 blob。 |
| 15831 | `disposeVideoWallpaperByCdp` | fn | 摘掉视频层（切回图片壁纸 / 移除视频 / 关闭接管）。 |
| 15843 | `writeThemeVideoMeta` | fn |  |
| 15852 | `handleThemeVideoUpload` | fn |  |
| 15890 | `handleThemeVideoDelete` | fn |  |
| 15909 | `applyThemeByCdp` | fn |  |
| 15918 | `colors` | const |  |
| 16035 | `captureView` | fn |  |
| 16037 | `field` | fn |  |
| 16040 | `attr` | fn |  |
| 16154 | `clearComposerByCdp` | fn |  |
| 16207 | `fnv1a32` | fn |  |
| 16224 | `composerDraftHash` | fn |  |
| 16241 | `composerDraftExpr` | fn |  |
| 16277 | `codeBuddySubmitExpr` | fn |  |
| 16306 | `composerDraftConsumed` | fn |  |
| 16337 | `composerSendExpr` | const |  |
| 16341 | `fiberOf` | fn |  |
| 16349 | `isStore` | fn |  |
| 16406 | `sendStashToComposer` | fn |  |
| 16412 | `guardedSend` | const |  |
| 16415 | `allItems` | const |  |
| 16424 | `s` | const |  |
| 16577 | `countBlocks` | const |  |
| 16587 | `pasteAndVerify` | const | 通用「合成 paste 后轮询验证 contentblock 增加」 |
| 16633 | `name` | const |  |
| 16649 | `disp` | const |  |
| 16681 | `visible` | fn |  |
| 16754 | `probeSendButton` | const | React may need more than one frame to enable the official send button. |
| 16768 | `readDraft` | const |  |
| 16776 | `draftConsumed` | const |  |
| 16779 | `awaitDraftConsumed` | const | 点击 / 接口调用之后统一的「草稿被吃掉了吗」等待（两条路径共用同一个判据）。 |
| 16890 | `fetchResource` | fn |  |
| 16924 | `data` | const |  |
| 16927 | `accounts` | const |  |
| 16959 | `fetchEnterpriseResource` | fn |  |
| 17005 | `robustFetchEnterpriseResource` | fn |  |
| 17028 | `resolveEnterpriseId` | fn |  |
| 17056 | `retryDelay` | const |  |
| 17060 | `robustFetchResource` | fn | 重试耗尽仍失败才抛出，由上层按现有错误路径处理。 |
| 17093 | `fetchCredits` | fn |  |
| 17152 | `refreshCreditRotationAccounts` | fn |  |
| 17179 | `rememberCreditRotation` | fn |  |
| 17191 | `cachedCreditRotationAccounts` | fn |  |
| 17203 | `listDailyUsage` | fn |  |
| 17209 | `syncCurrentCreditUsage` | fn |  |
| 17212 | `task` | const |  |
| 17258 | `exportSecretKey` | fn |  |
| 17262 | `decryptLegacyExport` | fn |  |
| 17280 | `activateAccountForGrowth` | fn |  |
| 17316 | `handleApiRoute` | fn |  |
| 17677 | `currentHealth` | const |  |
| 17782 | `owned` | const |  |
| 17819 | `owned` | const |  |
| 18547 | `buildContextTiers` | const | 面板自己的 6 档预设不受影响（那是我们自己的下拉，不读这个数组）。 |
| 18769 | `uid` | const |  |
| 18837 | `d` | const |  |
| 18911 | `html` | const |  |
| 19015 | `runtimeScriptCompat` | fn |  |
| 19017 | `read` | const |  |
| 19319 | `uid` | const |  |
| 19473 | `dayOf` | const | 积分窗口与 token 窗口取同一个区间：分子分母同区间，否则 credit/1k 会被拉偏。 |
| 19531 | `finish` | const |  |
| 19608 | `pad` | const |  |
| 19616 | `prune` | const |  |
| 19717 | `active` | const |  |
| 19718 | `changed` | const |  |
| 19806 | `worker` | const |  |
| 19843 | `uid` | const |  |
| 20510 | `probeModelEndpoint` | fn | 2xx/3xx/401/403/400/405 视为端点真实命中并立即返回；404/5xx/网络错误则继续尝试下一个候选。 |
| 20874 | `run` | const |  |
| 21125 | `targetUid` | const |  |
| 21154 | `targetUid` | const |  |
| 21505 | `id` | const |  |
| 21794 | `uid` | const |  |
| 21795 | `conv` | const |  |
| 21796 | `safe` | const |  |
| 21802 | `items` | const |  |
| 21865 | `key` | const |  |
| 21878 | `key` | const |  |
| 21893 | `key` | const |  |
| 21950 | `uid` | const |  |
| 22205 | `handleApi` | fn |  |
| 22206 | `failure` | const |  |
| 22237 | `stopCaffeinate` | fn |  |
| 22257 | `stopUserActivity` | fn | 停止防锁屏：清除续期定时器并杀掉 -u 进程（UserIsActive 断言随之释放） |
| 22265 | `startUserActivityLoop` | fn | 无需辅助功能权限（-u 走系统 IOKit 用户活动断言）。 |
| 22268 | `tick` | const |  |
| 22280 | `startCaffeinate` | fn |  |
| 22311 | `applySleepMode` | fn |  |
| 22340 | `sleepNow` | fn |  |
| 22361 | `restoreSleepMode` | fn |  |
| 22372 | `startServer` | fn |  |
| 22557 | `cleanup` | const |  |
| 22574 | `tryListen` | const |  |
| 22674 | `cleanupClientTmpOnce` | fn | 上游没有回收机制 ⇒ 这里启动跑一次 + 每 24h 一次，只删超过 7 天的条目。 |
| 22728 | `runAutomationSchedules` | fn |  |

## scripts/inject.js  （27556 行 / 1152 个函数）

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
| 7222 | `subscribe` | fn |  |
| 7241 | `status` | fn |  |
| 7275 | `destroy` | fn |  |
| 7304 | `maxW` | fn |  |
| 7305 | `maxH` | fn |  |
| 7306 | `apply` | fn |  |
| 7341 | `endDrag` | fn |  |
| 7379 | `preloadAutomationDiscovery` | fn |  |
| 7385 | `findCreditSegment` | fn |  |
| 7394 | `ensureStatusPopover` | fn |  |
| 7405 | `hideStatusPopover` | fn |  |
| 7413 | `positionStatusPopover` | fn |  |
| 7444 | `showStatusPopover` | fn |  |
| 7457 | `creditOwnersPopoverHtml` | fn |  |
| 7468 | `hideCreditTooltip` | fn |  |
| 7485 | `rotationReminderEnabled` | fn |  |
| 7550 | `setupFoldCard` | fn | onChange(collapsed) 供调用方同步图标 / aria-label / 浮层；返回 setCollapsed 供程序化开合。 |
| 7561 | `apply` | fn |  |
| 7625 | `syncOpsDot` | fn |  |
| 7631 | `setOpsFlag` | fn | 供 renderFailoverCard / renderContextAuditCard 回填（函数声明会提升，可以先用后定义） |
| 7638 | `placeOpsPopover` | fn | 不用 fixed —— .wbs-panel 的 backdrop-filter 会把它降格成「相对面板」的绝对定位。 |
| 7652 | `setOpsPopover` | fn |  |
| 7698 | `idleMinutesText` | fn |  |
| 7709 | `fillIdleSummary` | fn | （命中词条后还会吞掉紧随的空格）。标签走整句词条，账号名/数字放 skip 子树。 |
| 7712 | `label` | fn |  |
| 7717 | `data` | fn |  |
| 7723 | `sep` | fn |  |
| 7724 | `gap` | fn |  |
| 7735 | `renderIdleCard` | fn |  |
| 7781 | `refreshIdleCard` | fn |  |
| 7789 | `saveIdleCard` | fn |  |
| 7849 | `failoverClock` | fn |  |
| 7854 | `failoverAccountLabel` | fn |  |
| 7863 | `failoverReasonText` | fn | 后端 reason（英文码）→ 一句整句中文词条。半句不命中词典，会被短词撕开。 |
| 7876 | `failoverDataRow` | fn | 拼在一起的账号名会被词典就地替换（「账号B」→「AccountB」，数据被当文案翻了）。 |
| 7890 | `failoverWindowRows` | fn | 前端不自己算窗口（两个时钟会对不上）—— 只挑出还没到期的那些。 |
| 7906 | `renderFailoverCard` | fn |  |
| 7954 | `refreshFailoverCard` | fn |  |
| 8016 | `caFindingRows` | fn | fix.kind 三态：auto=一键执行 / paste=复制指令粘给 AI / manual=只有建议文本。 |
| 8074 | `runContextFix` | fn | auto 类：直接调路由落地。前端**只传 fixId**，路径由后端算（避免面板成为任意路径移动的入口）。 |
| 8097 | `copyFixPrompt` | fn | paste 类：把 prompt 复制走 —— 老叶拿到直接粘给我就能执行，不用自己组织语言。 |
| 8100 | `done` | fn |  |
| 8105 | `fallback` | fn |  |
| 8128 | `renderContextAuditCard` | fn |  |
| 8178 | `loadContextAuditCard` | fn |  |
| 8204 | `openHandoff` | fn | 先选择来源，确认草稿后才写剪贴板。切换来源需要重新打开，避免覆盖编辑中的草稿。 |
| 8237 | `note` | fn |  |
| 8238 | `selectAll` | fn |  |
| 8239 | `close` | fn |  |
| 8257 | `resetPreview` | fn |  |
| 8370 | `openInheritance` | fn |  |
| 8398 | `note` | fn |  |
| 8399 | `close` | fn |  |
| 8405 | `paintGlobal` | fn |  |
| 8435 | `refresh` | fn |  |
| 8501 | `openAccountOrderModal` | fn |  |
| 8528 | `close` | fn |  |
| 8533 | `drawRows` | fn |  |
| 8542 | `move` | fn |  |
| 8548 | `syncMode` | fn |  |
| 8627 | `setupCreditSummary` | fn |  |
| 8637 | `hide` | fn |  |
| 8642 | `deferHide` | fn |  |
| 8643 | `show` | fn |  |
| 8702 | `openOfficialGrowthCenter` | fn |  |
| 8708 | `confirmCurrentGrowthAccount` | fn |  |
| 8719 | `setupAccountNotePopover` | fn |  |
| 8736 | `trigger` | fn |  |
| 8737 | `dirty` | fn |  |
| 8738 | `update` | fn |  |
| 8745 | `hide` | fn |  |
| 8760 | `position` | fn |  |
| 8772 | `show` | fn |  |
| 8793 | `deferHide` | fn |  |
| 8801 | `submit` | fn |  |
| 8873 | `setupDailyProgressPopover` | fn |  |
| 8880 | `findRing` | fn |  |
| 8888 | `hide` | fn |  |
| 8898 | `deferHide` | fn |  |
| 8908 | `show` | fn |  |
| 8926 | `updateDailyTravelCountdowns` | fn |  |
| 9035 | `setupModelRateLimitPopover` | fn |  |
| 9042 | `findBadge` | fn |  |
| 9050 | `hide` | fn |  |
| 9063 | `deferHide` | fn |  |
| 9073 | `show` | fn |  |
| 9085 | `showSummary` | fn |  |
| 9168 | `closeSecureTransferModal` | fn |  |
| 9172 | `openSecureTransferModal` | fn |  |
| 9211 | `selectedIds` | fn |  |
| 9212 | `syncSelection` | fn |  |
| 9332 | `downloadTransfer` | fn |  |
| 9349 | `readTransferFile` | fn |  |
| 9358 | `copyPlainText` | fn |  |
| 9378 | `onExportAccounts` | fn | 导出账号：密码必填，daemon 使用随机 salt 加密后触发浏览器下载。 |
| 9394 | `onConfirm` | method |  |
| 9407 | `onImportFile` | fn | 导入账号：读文件后输入密码；空密码仅对历史 workdaddy 格式有效。 |
| 9431 | `openAccountImportChoice` | fn |  |
| 9451 | `sync` | fn |  |
| 9473 | `formatTokenCount` | fn |  |
| 9482 | `usageTrendChartHtml` | fn |  |
| 9490 | `usageTrendColors` | fn |  |
| 9497 | `resolveUsageColor` | fn |  |
| 9510 | `usagePieData` | fn |  |
| 9525 | `usagePieHtml` | fn |  |
| 9530 | `percent` | fn |  |
| 9531 | `description` | fn |  |
| 9532 | `legendRow` | fn |  |
| 9559 | `wireUsagePies` | fn |  |
| 9563 | `clear` | fn |  |
| 9568 | `preview` | fn |  |
| 9597 | `usageTrendGroups` | fn |  |
| 9619 | `renderUsageBreakdown` | fn |  |
| 9669 | `renderUsageTrendChart` | fn |  |
| 9741 | `hideTooltip` | fn |  |
| 9742 | `showTooltip` | fn |  |
| 9783 | `usageTimeSegmentHtml` | fn |  |
| 9791 | `onTokenStats` | fn |  |
| 9813 | `closeStats` | fn |  |
| 9842 | `usageDays` | fn |  |
| 9859 | `renderCredits` | fn |  |
| 9893 | `setCreditBusy` | fn |  |
| 9900 | `creditQueryFailed` | fn |  |
| 9907 | `showCreditJob` | fn |  |
| 9927 | `pollCreditJob` | fn |  |
| 9940 | `loadCredits` | fn |  |
| 9990 | `load` | fn | 就失去了入口 ⇒ 死代码里的副本永远看不到，只会与真实现漂移，故摘掉。 |
| 10047 | `shellIcon` | fn | including late-mounted extensions. No duplicate IDs or alternate routing. |
| 10051 | `mountPanelShell` | fn |  |
| 10072 | `label` | fn |  |
| 10076 | `caption` | fn |  |
| 10083 | `dismiss` | fn |  |
| 10088 | `sync` | fn |  |
| 10126 | `outside` | fn |  |
| 10136 | `closeTaskLayers` | fn |  |
| 10140 | `bindPanelLayer` | fn |  |
| 10152 | `onKey` | fn |  |
| 10166 | `release` | fn |  |
| 10179 | `setDecisionTone` | fn |  |
| 10192 | `decisionError` | fn |  |
| 10213 | `perfTableHtml` | fn |  |
| 10251 | `onThinkingPerf` | fn |  |
| 10273 | `closePerf` | fn |  |
| 10287 | `load` | fn | 首屏慢（要扫 traces，首次 3–8 秒）⇒ 先渲染骨架再异步填表，绝不阻塞面板。 |
| 10321 | `wbsIsDarkTheme` | fn | 三维筛选（日期 × 账号 × 模型）与全部图表都在 HTML 内完成（数据内嵌 ⇒ 切筛选零延迟、断网可用）。 |
| 10333 | `onUsageBoard` | fn |  |
| 10366 | `boardUrl` | fn |  |
| 10370 | `closeBoard` | fn |  |
| 10384 | `showOverlay` | fn |  |
| 10385 | `hideOverlay` | fn |  |
| 10386 | `syncSrcBtn` | fn |  |
| 10387 | `loadBoard` | fn |  |
| 10400 | `fmtBoardTime` | fn |  |
| 10403 | `p2` | fn |  |
| 10406 | `generateBoard` | fn |  |
| 10446 | `panelText` | fn |  |
| 10447 | `updatePanelLabels` | fn |  |
| 10456 | `setQuickView` | fn |  |
| 10503 | `rememberTab` | fn |  |
| 10506 | `readPanelTab` | fn |  |
| 10518 | `restorePanelTab` | fn |  |
| 10544 | `selfRepairTipSeen` | fn |  |
| 10547 | `writeSelfRepairTipSeen` | fn |  |
| 10550 | `setSelfRepairTabDot` | fn |  |
| 10554 | `dismissSelfRepairScriptTip` | fn |  |
| 10557 | `checkSelfRepairTipInit` | fn |  |
| 10570 | `checkSelfRepairTabVisit` | fn |  |
| 10583 | `switchTab` | fn |  |
| 10649 | `buildAutomationPane` | fn |  |
| 10653 | `defaultTask` | fn |  |
| 10656 | `triggerBadgesHtml` | fn |  |
| 10676 | `autoSyncSuffix` | fn | 纯数字 + 斜杠语言无关、不需要入典；但必须**拼在整句 label 之后**，否则短词条会把句子撕开。 |
| 10685 | `autoProtocolLabel` | fn |  |
| 10689 | `taskStatusLabel` | fn |  |
| 10701 | `lastRunLabel` | fn |  |
| 10707 | `runFor` | fn |  |
| 10708 | `selectedIds` | fn |  |
| 10712 | `matchesTask` | fn |  |
| 10720 | `taskFlag` | fn |  |
| 10728 | `selectableTasks` | fn |  |
| 10731 | `allSelected` | fn |  |
| 10732 | `syncBatchControls` | fn |  |
| 10740 | `render` | fn |  |
| 10816 | `load` | fn |  |
| 10819 | `renderExamples` | fn |  |
| 10833 | `loadAgentInfo` | fn |  |
| 10839 | `fuzzyTaskName` | fn |  |
| 10850 | `discoverySourceLabel` | fn |  |
| 10853 | `renderAutomationDiscovery` | fn |  |
| 10898 | `showAutomationDiscoveryGuide` | fn |  |
| 10908 | `showAutomationDiscovery` | fn |  |
| 10946 | `loadAutomationDiscovery` | fn |  |
| 10960 | `exampleById` | fn |  |
| 10963 | `generateAgentTask` | fn |  |
| 10981 | `finishSafetyReview` | fn |  |
| 10990 | `pollSafetyReview` | fn |  |
| 11005 | `startSafetyReview` | fn |  |
| 11016 | `closePanelModal` | fn |  |
| 11022 | `mountTaskLayer` | fn |  |
| 11026 | `close` | fn |  |
| 11031 | `showAutomationConfirm` | fn |  |
| 11055 | `showAutomationLogs` | fn |  |
| 11093 | `showEditor` | fn |  |
| 11119 | `syncScheduleFields` | fn |  |
| 11135 | `hideEditor` | fn |  |
| 11136 | `saveEditor` | fn |  |
| 11180 | `isScheduledSendTaskUI` | fn |  |
| 11183 | `schedPad2` | fn |  |
| 11184 | `schedLocalSlot` | fn |  |
| 11187 | `schedDefaultOnceAt` | fn |  |
| 11193 | `schedWhenLabel` | fn |  |
| 11204 | `schedConversationLabel` | fn |  |
| 11215 | `schedRequestFromTask` | fn | 任务被复制或改名后，meta.request 里的旧值不能回写到原任务。 |
| 11225 | `hideScheduledSend` | fn |  |
| 11227 | `showScheduledSend` | fn |  |
| 11285 | `whenValue` | fn |  |
| 11293 | `currentRequest` | fn |  |
| 11308 | `syncSummary` | fn |  |
| 11314 | `syncWhen` | fn |  |
| 11321 | `setTarget` | fn |  |
| 11334 | `fitConversationList` | fn | 行数按选项数取 2~6，选项少时不留一堆空行。 |
| 11349 | `renderConversations` | fn |  |
| 11363 | `loadConversations` | fn |  |
| 11384 | `saveScheduledSend` | fn |  |
| 11460 | `mountAutomationModal` | fn |  |
| 11485 | `showCapabilities` | fn |  |
| 11495 | `showExamples` | fn |  |
| 11504 | `syncDraft` | fn |  |
| 11516 | `showSelfRepairDialog` | fn |  |
| 11533 | `doCopy` | fn |  |
| 11574 | `exportAutomationTasks` | fn |  |
| 11583 | `importIssueLabel` | fn |  |
| 11593 | `showTaskImport` | fn |  |
| 11609 | `selected` | fn |  |
| 11610 | `syncSelection` | fn |  |
| 11627 | `readAutomationImport` | fn |  |
| 11642 | `startPicker` | fn |  |
| 11661 | `filterTasks` | fn |  |
| 11705 | `wbsOfficialEsc` | fn |  |
| 11711 | `wbsOfficialCardHTML` | fn |  |
| 11735 | `wbsOfficialEmpty` | fn |  |
| 11739 | `wbsLoadOfficial` | fn |  |
| 11869 | `showSelfRepairIntroBanner` | fn |  |
| 11881 | `closeBanner` | fn |  |
| 11895 | `isTaskSessionRecordUI` | fn |  |
| 11900 | `canonicalWorkspaceUI` | fn |  |
| 11917 | `sessionCopyAccountLabel` | fn |  |
| 11923 | `renderSessionCopyProgress` | fn |  |
| 11954 | `scheduleSessionCopyProgressPoll` | fn |  |
| 11958 | `pollActiveSessionCopyJob` | fn |  |
| 11977 | `fmtCostInt` | fn |  |
| 11979 | `renderSessionCostCard` | fn |  |
| 12008 | `metric` | fn |  |
| 12029 | `copyCurrentConversation` | fn | 取会话控制器复用本地既有 acFindConversationController（与成本卡同一个「当前会话」口径）。 |
| 12055 | `refreshSessionCost` | fn |  |
| 12092 | `settleCostFetch` | fn |  |
| 12104 | `startSessionCostPolling` | fn |  |
| 12113 | `stopSessionCostPolling` | fn |  |
| 12120 | `buildSessionsPane` | fn |  |
| 12254 | `renderSessionExport` | fn |  |
| 12276 | `renderExportReadFailure` | fn | 有限重试后给出明确出口：重试（重新轮询）/ 放弃（清空进度卡，恢复导出按钮）。 |
| 12291 | `pollSessionExport` | fn |  |
| 12320 | `cloudEls` | fn |  |
| 12332 | `cloudAccountName` | fn |  |
| 12340 | `renderCloudCard` | fn |  |
| 12391 | `checkCloudGhosts` | fn |  |
| 12413 | `runCloudPurge` | fn |  |
| 12442 | `wireCloudCard` | fn |  |
| 12462 | `loadSessionAccounts` | fn | 加载账号下拉（当前账号 + 全部备份账号 + 全部账号） |
| 12495 | `sessSizeFiltered` | fn | 账号总量是**全量口径**，跟筛选无关，所以它只认 sessionsState.totalBytes。 |
| 12510 | `sessMetaText` | fn | A10：每行「时间 · 体积」。体积读不出来的行**不显示**（不写成 0 B 冒充）。 |
| 12518 | `canRefreshSessions` | fn | 有勾选、在批量模式、有弹窗打开、或页面不可见时，一律不做静默刷新。 |
| 12527 | `refreshSessionsSilently` | fn |  |
| 12532 | `clearSessionResults` | fn | 搜索和体积筛选只能从当前账号、当前时间范围派生。切换范围时立即撤下旧行。 |
| 12543 | `loadSessions` | fn |  |
| 12607 | `renderSessions` | fn | 按空间分组渲染：每个空间最多显示 INIT 条 + 展开按钮（每次 +STEP）。 |
| 12625 | `canEditAutoCopy` | fn |  |
| 12629 | `sessSyncButton` | fn | 闭包外的变量在切片里不可见，用外部常量会挂。 |
| 12633 | `autoCopyButton` | fn |  |
| 12719 | `activeAutoCopyCount` | fn |  |
| 12725 | `updateSessFilterSummary` | fn |  |
| 12756 | `updateSessionSummary` | fn |  |
| 12775 | `updateAutoCopyAllButton` | fn |  |
| 12784 | `toggleAutoCopyAll` | fn |  |
| 12810 | `autoCopyRuleCounts` | fn |  |
| 12817 | `updateSessionGuideBar` | fn |  |
| 12880 | `runAutoCopySeq` | fn |  |
| 12883 | `openAutoCopyGuideConfirm` | fn |  |
| 12914 | `bindSessionAutoCopyGuide` | fn |  |
| 12972 | `shortWs` | fn |  |
| 12977 | `bindSessEvents` | fn | 会话列表内事件委托 |
| 13037 | `toggleAutoCopyRule` | fn |  |
| 13077 | `updateAutoCopyButtons` | fn |  |
| 13113 | `updateSessCount` | fn |  |
| 13132 | `syncCheckAllBtn` | fn | 全选按钮：根据当前是否全选切换图标（勾选框 空/勾选 两种状态）与文案 |
| 13141 | `fmtHumanTime` | fn | 人性化时间：刚刚 / x 分钟前 / x 小时前 / 昨天 / x 天前 / 日期 |
| 13161 | `setSessBatchBar` | fn | 关闭时恢复。批量按钮行与筛选行共用 toolbar，不再另起一行。 |
| 13180 | `wireSessionsPane` | fn |  |
| 13183 | `setSyncFilter` | fn |  |
| 13194 | `filterSessions` | fn |  |
| 13489 | `openCopyModal` | fn | 复制弹窗：选目标账号（复制，非迁移——原会话保留） |
| 13552 | `openAutoCopyConflictModal` | fn | 硬合会产出重复/错序的 tool_call 配对 —— 宁可让用户选一份，也不自动产出坏会话。 |
| 13666 | `openSyncNowModal` | fn | 不切号、不刷新页面；复用后端同一个任务队列，因此进度条 / 暂停 / 继续 三个能力天然连通。 |
| 13707 | `syncForceUi` | fn | 前端先拦一次，与服务端 resolveSyncNowSources 的拦截同源 —— 别等 400 回来才说。 |
| 13757 | `pauseAutoCopy` | fn | 所以这里先提示，下一轮轮询就会拿到 paused 状态。 |
| 13775 | `resumeAutoCopy` | fn | 复制本身幂等（已完成的行按 mapping 判 skipped），重跑等于只搬剩下的。 |
| 13799 | `openDeleteModal` | fn | 否则界面说的和后端删的可能不是一回事。 |
| 13887 | `selectedSessIds` | fn |  |
| 13890 | `showSessModal` | fn |  |
| 13914 | `sessionReadFailed` | fn |  |
| 13922 | `sessionAccountLabel` | fn |  |
| 13929 | `modelMatches` | fn |  |
| 13935 | `modelHost` | fn |  |
| 13938 | `modelVisibleIds` | fn |  |
| 13941 | `resetModelFilter` | fn |  |
| 13947 | `buildModelsPane` | fn |  |
| 13979 | `maskModelKey` | fn | 前端脱敏：与后端 maskApiKey 一致。cell 列表展示短脱敏串，title 同样脱敏；编辑弹窗用明文原值 |
| 13986 | `modelDetailsHtml` | fn |  |
| 13999 | `modelReplacesExisting` | fn |  |
| 14003 | `modelRowHtml` | fn |  |
| 14037 | `loadModels` | fn |  |
| 14061 | `updateModelCounts` | fn |  |
| 14076 | `renderModels` | fn |  |
| 14136 | `updateModelBatchState` | fn |  |
| 14151 | `closeModelOverlays` | fn |  |
| 14158 | `showModelDialog` | fn |  |
| 14188 | `showModelConfirm` | fn |  |
| 14217 | `closeThirdPartyMenu` | fn |  |
| 14223 | `openThirdPartyModels` | fn |  |
| 14348 | `wireModelsPane` | fn |  |
| 14352 | `filterModels` | fn |  |
| 14536 | `findModelBackup` | fn |  |
| 14543 | `openModelEdit` | fn |  |
| 14608 | `gwCtxLabel` | fn |  |
| 14619 | `gwSetModelContext` | fn | 写一个模型的 maxInputTokens；value=0 表示删掉该字段（回落到客户端默认）。 |
| 14641 | `gwCtxInlineEdit` | fn | 提交成功才调用 onCommit；取消 / 非法则原样复位下拉，不写盘。 |
| 14666 | `close` | fn |  |
| 14670 | `commit` | fn |  |
| 14698 | `gwSetAllContexts` | fn | 批量：把同一档位应用到全部已注册条目。 |
| 14722 | `gwCardEl` | fn |  |
| 14723 | `gwDockEl` | fn |  |
| 14724 | `gwEl` | fn |  |
| 14726 | `gwSetDock` | fn | 折叠行 ↔ 大浮层：开 = 每次回到干净初始态（日志与模型面板收起）后刷新；关 = 复位到折叠行。 |
| 14744 | `gwBindDockKey` | fn |  |
| 14758 | `gwBtnEl` | fn |  |
| 14766 | `gwFmtCredits` | fn |  |
| 14771 | `gwFmtRel` | fn |  |
| 14781 | `gwAction` | fn |  |
| 14798 | `gwArm` | fn | 破坏性操作二次确认（armed 双点，替代风格突兀的 window.confirm）。 |
| 14812 | `gwRenderPool` | fn |  |
| 14863 | `gwRender` | fn |  |
| 14972 | `gwFetchPool` | fn |  |
| 14992 | `gwRenderTunnel` | fn |  |
| 15031 | `gwRefresh` | fn |  |
| 15041 | `gwCopyUsage` | fn |  |
| 15053 | `gwToggleLog` | fn |  |
| 15076 | `gwCreditsNum` | fn | 倍率 "x0.05" → 0.05（取不到时给个大值，排序时沉底）。 |
| 15082 | `gwModelBadges` | fn | 一个模型的徽标（思考档位 / 只能思考 / 视觉 / 上下文 / 倍率）。 |
| 15093 | `gwOpenModels` | fn | 打开「注册模型」选择面板：拉可取清单 → 渲染（默认只勾本插件已注册的）。 |
| 15118 | `gwCloseModels` | fn |  |
| 15126 | `gwRenderModels` | fn |  |
| 15229 | `gwOnCtxChange` | fn | 上下文下拉的 change 委托：读值 → 自定义走行内输入 → 写盘。 |
| 15244 | `gwUpdateModelsDiff` | fn | 差异预览：应用后会发生什么。基准 = 面板打开时的勾选快照（所以「只是打开」不算改动）。 |
| 15271 | `gwSyncModelsChecks` | fn | 勾选状态回填到 DOM（工具按钮改完 sel 后调用）。 |
| 15279 | `gwModelsTool` | fn |  |
| 15297 | `gwApplyModels` | fn |  |
| 15316 | `buildGatewayCard` | fn |  |
| 15481 | `setOpen` | fn |  |
| 15579 | `setupFabDrag` | fn |  |
| 15614 | `finishFabDrag` | fn |  |
| 15646 | `isDragging` | method |  |
| 15682 | `closeLoginModal` | fn |  |
| 15691 | `openLoginChoice` | fn |  |
| 15720 | `startSeamlessLogin` | fn |  |
| 15793 | `showEnhanceGroup` | fn | Keep controls mounted: changing groups must not reset edits or repeat setup requests. |
| 15804 | `closeEnhanceDock` | fn |  |
| 15810 | `resetPhraseSelection` | fn |  |
| 15816 | `enhanceRead` | fn |  |
| 15838 | `buildEnhancePane` | fn |  |
| 16034 | `loadDshOps` | fn | dsh-ops 集成：状态 / 一键安装 / 启停 / 卸载（写 mcp.json 与磁盘，重启 WorkBuddy 生效）。 |
| 16169 | `wireUpdatePolicy` | fn | 弹原生确认会静默返回 false，等于按钮永远点不动）。 |
| 16177 | `paint` | fn |  |
| 16186 | `sync` | fn |  |
| 16248 | `wireModelSwitchGuard` | fn |  |
| 16253 | `paint` | fn |  |
| 16257 | `sync` | fn |  |
| 16284 | `wireAccountPrefSync` | fn |  |
| 16288 | `paint` | fn |  |
| 16289 | `sync` | fn |  |
| 16313 | `wireEnhancePane` | fn |  |
| 16369 | `appearanceSwitch` | fn | Appearance: wallpaper controls depend on takeover; identity and motion do not. |
| 16374 | `readPanelMode` | fn |  |
| 16377 | `panelModeIsDark` | fn |  |
| 16378 | `applyPanelMode` | fn |  |
| 16388 | `wirePanelMode` | fn |  |
| 16395 | `appearanceRange` | fn |  |
| 16399 | `appearanceBackground` | fn |  |
| 16430 | `panelSample` | fn | independent of the active theme. No user data is used for the preview. |
| 16431 | `scene` | fn |  |
| 16446 | `appearanceModes` | fn |  |
| 16463 | `buildThemePane` | fn |  |
| 16504 | `wireThemePane` | fn |  |
| 16505 | `showView` | fn |  |
| 16607 | `resetAppearanceDelete` | fn |  |
| 16616 | `confirmAppearanceDelete` | fn |  |
| 16627 | `syncAppearanceRead` | fn |  |
| 16635 | `syncThemeTakeoverVisibility` | fn |  |
| 16640 | `syncWallpaperCardVisibility` | fn |  |
| 16645 | `loadWallpapers` | fn |  |
| 16648 | `wireWallpaperEditor` | fn |  |
| 16655 | `paint` | fn |  |
| 16670 | `report` | fn |  |
| 16679 | `flush` | fn | Serialize writes: each endpoint reapplies the same client theme. Coalesce drag events per  |
| 16694 | `control` | fn |  |
| 16724 | `readControls` | fn |  |
| 16735 | `wireWallpaperLibrary` | fn |  |
| 16742 | `release` | fn |  |
| 16746 | `title` | fn |  |
| 16760 | `display` | fn |  |
| 16771 | `fetchImage` | fn | Electron file pages need blob URLs. Share the selected thumbnail with the preview and revo |
| 16775 | `fail` | fn |  |
| 16792 | `chooseSource` | fn |  |
| 16801 | `select` | fn |  |
| 16807 | `render` | fn |  |
| 16840 | `run` | fn |  |
| 16851 | `apply` | fn |  |
| 16860 | `addImage` | fn |  |
| 16899 | `showingVideo` | fn |  |
| 16900 | `labelPlayback` | fn |  |
| 16905 | `clearClip` | fn |  |
| 16912 | `unavailable` | fn |  |
| 16920 | `previewVisible` | fn |  |
| 16924 | `previewClip` | fn |  |
| 16942 | `refreshPreview` | fn |  |
| 16970 | `syncPreviewVisibility` | fn |  |
| 16992 | `pickVideo` | fn |  |
| 17047 | `lockPanelHeight` | fn | 面板高度固定为主题页高度：防止切 tab 时高度忽高忽低（首次主题页壁纸渲染后锁定一次） |
| 17067 | `buildPcPane` | fn |  |
| 17100 | `sleepMismatch` | fn |  |
| 17103 | `renderSleepState` | fn |  |
| 17136 | `postSleepMode` | fn |  |
| 17164 | `syncSleepState` | fn |  |
| 17182 | `buildAboutPane` | fn |  |
| 17250 | `wireTelemetrySettings` | fn |  |
| 17254 | `feedback` | fn |  |
| 17260 | `request` | fn |  |
| 17289 | `checkForUpdate` | fn |  |
| 17294 | `current` | fn |  |
| 17295 | `finish` | fn |  |
| 17319 | `notice` | fn |  |
| 17360 | `updateLogTimestamp` | fn |  |
| 17365 | `appendUpdateLog` | fn |  |
| 17378 | `formatDownloadRate` | fn |  |
| 17384 | `formatDownloadEta` | fn |  |
| 17392 | `formatDownloadTransfer` | fn |  |
| 17405 | `formatUpdateFailure` | fn |  |
| 17418 | `startUpdate` | fn | Windows 打开可见安装向导；macOS 等待目标版本的服务就绪。 |
| 17460 | `pollUpdateProgress` | fn |  |
| 17464 | `finish` | fn |  |
| 17476 | `renderRebootUi` | fn |  |
| 17574 | `buildTokenPane` | fn |  |
| 17621 | `setStatus` | fn |  |
| 17625 | `loadConfigured` | fn |  |
| 17632 | `renderModels` | fn |  |
| 17642 | `postJson` | fn |  |
| 17701 | `loadThemes` | fn |  |
| 17708 | `applyTheme` | fn |  |
| 17716 | `themeSelectValue` | fn | 当前主题 id（壁纸切换目标）：segmented 激活项；无则 nebula |
| 17734 | `openWebsite` | method |  |
| 17739 | `unlockDebug` | method |  |
| 17762 | `getItem` | method |  |
| 17763 | `setItem` | method |  |
| 17764 | `removeItem` | method |  |
| 17768 | `nativeAvatarSource` | fn |  |
| 17777 | `updateAvatarPreview` | fn |  |
| 17790 | `restoreAvatarDom` | fn |  |
| 17797 | `syncSidebarAvatar` | fn |  |
| 17830 | `applyAvatar` | fn |  |
| 17863 | `hexOf` | fn | 上传按钮/文件输入位于主题 pane（构建后由 wireThemePane 事件委托处理） |
| 17866 | `mixArr` | fn |  |
| 17867 | `extractPalette` | fn |  |
| 17901 | `imageToTheme` | fn |  |
| 17990 | `syncAskSwitch` | fn |  |
| 18038 | `ndEl` | fn |  |
| 18041 | `ndRefreshCount` | fn |  |
| 18051 | `ndSwitchEl` | fn |  |
| 18056 | `wireNoDisturbPane` | fn | 免打扰开关绑定（wireEnhancePane 调用） |
| 18096 | `bulkNoDisturb` | fn | 批量开/关：串行逐个应用（开需要已弹过确认；关直接执行） |
| 18130 | `setNoDisturb` | fn | 统一开关设置入口：POST daemon → 回写 UI 状态 → 联动 autoApprove observer |
| 18146 | `ndTitle` | fn |  |
| 18153 | `showNoDisturbConfirm` | fn | 挂载到面板容器（.wbs-panel）内并 absolute 覆盖，弹窗居中于面板而不是整个 WorkBuddy 窗口 |
| 18172 | `cleanup` | fn |  |
| 18176 | `onClick` | fn |  |
| 18189 | `syncNoDisturb` | fn | 从 daemon 拉开关状态并同步 UI（含自动点允许 observer 启停） |
| 18196 | `applyNoDisturbState` | fn |  |
| 18288 | `acLogLine` | fn |  |
| 18293 | `acLog` | fn |  |
| 18303 | `acLogR` | fn | 限频日志：同一 key 在窗口内最多打一条（流式 mutation 每帧都打会刷屏） |
| 18312 | `acSessionTitle` | fn |  |
| 18320 | `acMonitorLog` | fn |  |
| 18327 | `acScheduleMonitorLogRender` | fn |  |
| 18337 | `acResetState` | fn |  |
| 18369 | `acShowStatus` | fn |  |
| 18375 | `acHideStatus` | fn |  |
| 18380 | `acStartStatusAnim` | fn |  |
| 18381 | `acStopStatusAnim` | fn |  |
| 18384 | `acWeak` | fn | 弱提示：复用卡片标题右侧的 wbs-ac-status 小字，4s 后自动清除；若状态常驻显示则暂停，提示结束恢复 |
| 18397 | `acNotifyLimit` | fn |  |
| 18418 | `acPickBodyBlock` | fn | 取正文块：内容容器直接子块中排除 widget/推理/元信息折叠，优先最后一段文本内容块（_assistantTextContent/markdown） |
| 18435 | `acHasMarker` | fn | 匹配消息末尾的 [wbs-reply-done]: … 行（渲染不可见）。 |
| 18445 | `acHasCompletionActions` | fn |  |
| 18464 | `acSwitchConversationId` | fn | 读不到就返回空串 —— 不能为了「带上一个 id」把切换本身拖挂。 |
| 18472 | `acHasErrorSignal` | fn |  |
| 18486 | `acLooksTruncated` | fn |  |
| 18494 | `acReplyDecision` | fn |  |
| 18506 | `acIsBusyEl` | fn | 只认「可见 + 未隐藏 + 未禁用」的元素，避免把隐藏残留的停止按钮误判为忙碌 |
| 18522 | `acIsBusy` | fn |  |
| 18527 | `acFindComposer` | fn | 定位输入框：优先 textarea，其次 contenteditable；必须可见 |
| 18535 | `acComposerText` | fn |  |
| 18548 | `acFindSendButton` | fn | 定位发送按钮：最后一个可见、带 send/发送 语义的按钮 |
| 18564 | `acSetValue` | fn | 写入输入框（React 合成事件需 native setter；contenteditable/Slate 用插入文本） |
| 18585 | `acPressEnter` | fn |  |
| 18594 | `acAssistantMsgId` | fn | 用于 baseline 解锁/切换识别——只认官方 ID，绝不回退文本签名（文本变化不得视为新回复） |
| 18604 | `acMsgSignature` | fn | 消息稳定签名：正文规范化文本截断——DOM 虚拟列表重建后签名不变，可稳定判重（judgedMessages 用签名而非节点引用） |
| 18621 | `acUserMsgSnapshot` | fn | 用户消息快照（发送前后对比，作为真实发送证据） |
| 18643 | `acControllerComposerEmpty` | fn |  |
| 18651 | `acSendViaController` | fn | 不依赖输入框 DOM 与 CDP。只有控制器缺失/调用失败时才回退旧发送链。 |
| 18698 | `acSendContinue` | fn | 发送主流程：检测到异常中断先 toast 预告，记录发送前用户消息快照，然后发送固定文案 |
| 18735 | `acDoSend` | fn | CDP 失败才兜底：按钮可用（存在且未禁用）则先写入固定文案再点按钮；最后手段为本地模拟填写+合成 Enter。 |
| 18773 | `acVerifySent` | fn | 仅凭「输入框清空」不算成功（空输入框点发送=没发也清空）；证据缺失则重试，超时按失败汇报。 |
| 18821 | `acUserCancelled` | fn | 该消息是否为「用户主动取消」：内容容器带 cb-user-cancelled-indicator → 不发送继续，仅记日志 |
| 18827 | `acFindConversationController` | fn | WorkBuddy 与 WorkBuddy AI 若采用同一 controller 均走此路径。 |
| 18876 | `acCaptureControllerError` | fn |  |
| 18890 | `acRecordModelRateLimit` | fn |  |
| 18918 | `acControllerSnapshot` | fn |  |
| 18977 | `acControllerCheck` | fn |  |
| 19051 | `acBindController` | fn |  |
| 19084 | `acSettleCheck` | fn | 兜底：feedback 一直未出现（选择器失效）时，消息静默超 AC_IDLE_FALLBACK_MS 也判定一次 |
| 19179 | `acScheduleSettle` | fn |  |
| 19192 | `acActiveConversationId` | fn | 全部取不到返回 ''；绝不回退到任意会话、标题或文本（共享的 getConversationId 有任意会话兜底，本模块不用） |
| 19226 | `acSessionSig` | fn | 取不到返回 '' → 调用方保守跳过判定（绝不回退任意会话/标题/文本） |
| 19234 | `acSnapshot` | fn | 观察快照：最后一条助手消息「行」与内容容器 + 消息总数 |
| 19247 | `acOnMutation` | fn | 计数增加或消息 key 变化 → 解除等待进入新回复流；feedback/文本变化仅在非等待期判定 |
| 19346 | `acStartLegacyMonitor` | fn | 启动监控：优先绑定 ConversationController stores；旧客户端找不到 controller 时才挂 DOM observer。 |
| 19402 | `acStopLegacyMonitor` | fn |  |
| 19423 | `acMultiUpdateStatus` | fn |  |
| 19437 | `acMultiCreateSession` | fn |  |
| 19469 | `acMultiStatusFromResource` | fn |  |
| 19474 | `acMultiHandleSessionResourceUpdate` | fn |  |
| 19502 | `acMultiReconcileSidebar` | fn |  |
| 19512 | `panelScenery` | fn |  |
| 19519 | `mountSwitchPreferences` | fn | The footer stays put. Move the original controls once, retaining their handlers and fold p |
| 19542 | `close` | fn |  |
| 19550 | `lock` | fn |  |
| 19584 | `mountAccountDashboard` | fn | account button: no alternate API path, confirmation timer or health policy. |
| 19588 | `block` | fn |  |
| 19595 | `button` | fn |  |
| 19598 | `text` | fn |  |
| 19599 | `html` | fn |  |
| 19634 | `name` | fn |  |
| 19635 | `amount` | fn |  |
| 19636 | `label` | fn |  |
| 19641 | `value` | fn |  |
| 19642 | `balance` | fn |  |
| 19643 | `usage` | fn |  |
| 19647 | `activity` | fn |  |
| 19660 | `analyze` | fn | Unknown dates and expired segments never count as future allocations. |
| 19689 | `due` | fn |  |
| 19699 | `monogram` | fn |  |
| 19704 | `avatar` | fn |  |
| 19710 | `paintQuick` | fn |  |
| 19732 | `paintLedger` | fn |  |
| 19761 | `visibleCards` | fn |  |
| 19766 | `paint` | fn |  |
| 19826 | `reset` | fn |  |
| 19827 | `schedule` | fn |  |
| 19884 | `spaceText` | fn |  |
| 19885 | `localizeStorage` | fn |  |
| 19889 | `spaceMatches` | fn |  |
| 19896 | `spaceFocus` | fn |  |
| 19901 | `spaceNum` | fn |  |
| 19906 | `spaceShare` | fn |  |
| 19914 | `spaceTimeText` | fn |  |
| 19918 | `pad` | fn |  |
| 19922 | `spaceBaseName` | fn |  |
| 19927 | `spaceScanEls` | fn |  |
| 19944 | `setSpaceScanBox` | fn | state: '' 跑动中 / 'ok' / 'err' / 'paused'，与 .wbs-sess-progress 的修饰类一致。 |
| 19979 | `hideSpaceScanBox` | fn |  |
| 19992 | `stopSpacePolling` | fn |  |
| 19996 | `spaceJobSub` | fn |  |
| 20004 | `renderSpaceJob` | fn |  |
| 20024 | `spaceRowHtml` | fn |  |
| 20035 | `spaceRestRow` | fn |  |
| 20043 | `renderSpaceEmpty` | fn |  |
| 20062 | `spaceConvLabel` | fn | 标题只在会话库里，扫描器已透传到 space.conversations，这里把它提为主标签、路径降为副标签。 |
| 20070 | `spaceSubText` | fn |  |
| 20089 | `spaceSortOf` | fn |  |
| 20097 | `spaceSortClick` | fn | 第一下 = 从大到小 / 从多到少（用户要的默认），再点同一列才反过来；换一列 = 新列重新从大到小。 |
| 20105 | `spaceSortName` | fn |  |
| 20112 | `spaceSortList` | fn | 原地排序会让「默认顺序」在第二次渲染时已经无从恢复。 |
| 20133 | `spaceSortHeadHtml` | fn | 文案保持中文原文，交给 i18n 扫描器整句替换（两条 tooltip 必须整句入词典，否则会被撕成中英混合）。 |
| 20151 | `spaceSortRender` | fn | 用最近一次结果重渲染。数据没变、只是顺序变了 —— 不打 daemon、也不重新扫描。 |
| 20158 | `onSpaceSortClick` | fn | 所以每次重渲染都不需要重新绑事件。 |
| 20192 | `renderSpaceResult` | fn |  |
| 20343 | `sharedHint` | fn | 共享项是 dataRoot 的直接子项，给几个高频的补一句人话解释，其余留空。 |
| 20361 | `scheduleSpacePoll` | fn |  |
| 20369 | `spaceReadError` | fn |  |
| 20378 | `pollSpaceScan` | fn |  |
| 20411 | `startSpaceScan` | fn |  |
| 20434 | `cancelSpaceScan` | fn |  |
| 20453 | `refreshSpaceScan` | fn | 进入空间页：正在跑就接管进度，否则用缓存结果秒出；没有缓存才提示扫描。 |
| 20485 | `buildSpacesPane` | fn |  |
| 20543 | `sessionDirtyResourceRecords` | fn |  |
| 20554 | `bindSessionDirtyMonitor` | fn |  |
| 20586 | `acMultiBindSessionResource` | fn |  |
| 20599 | `acMultiUnbindSessionResource` | fn |  |
| 20608 | `acMultiSchedule` | fn |  |
| 20617 | `acMultiSend` | fn |  |
| 20660 | `acMultiCheckSession` | fn |  |
| 20759 | `acMultiBindController` | fn |  |
| 20810 | `acMultiFinishSession` | fn |  |
| 20819 | `acMultiDetachController` | fn |  |
| 20828 | `acMultiProbeSidebarApproval` | fn |  |
| 20885 | `acPendingItemSessionId` | fn | 解析侧栏待确认 .conversation-item → 官方会话 id（title 匹配 acMulti.sessions，key 需稳定 id） |
| 20908 | `acCdpClick` | fn |  |
| 20916 | `acAutoApproveClickItem` | fn |  |
| 20935 | `acAutoApproveItemByTitle` | fn |  |
| 20947 | `acAutoApprovePendingOnce` | fn |  |
| 21085 | `acAutoApproveReleaseStale` | fn | 不依赖易滞留的 session.status（sidebar 途径可能残留 awaiting-approval）。只有仍待确认的会话才保留 episodes。 |
| 21130 | `acAutoApproveFastStart` | fn |  |
| 21140 | `acAutoApproveFastStop` | fn |  |
| 21144 | `acMultiDiscover` | fn |  |
| 21180 | `acStartMultiMonitor` | fn |  |
| 21199 | `acStopMultiMonitor` | fn |  |
| 21217 | `acStartMonitor` | fn |  |
| 21222 | `acStopMonitor` | fn |  |
| 21228 | `acRenderLog` | fn | 把已累积日志渲染进开发者工具卡片（buildEnhancePane 重建后恢复显示） |
| 21239 | `acMonitorStatusLabel` | fn |  |
| 21248 | `acMonitorSafeDetail` | fn |  |
| 21260 | `acRenderMonitorLogModal` | fn |  |
| 21312 | `wireAutoContinuePane` | fn |  |
| 21345 | `wireSessionControls` | fn | 会话模块控件绑定：暂存提示词/消息索引/快捷短语开关 + 快捷短语列表。面板每次打开重建时重绑。 |
| 21359 | `paintMdOptions` | fn |  |
| 21502 | `syncAutoContinue` | fn |  |
| 21506 | `applyAutoContinueState` | fn |  |
| 21519 | `syncAutoContinueMonitor` | fn | 按 daemon 状态启动/停止监控（注入后、增强页构建时、开关切换时都会调用） |
| 21529 | `ensureAutoContinueMonitor` | fn | 注入后无条件检查一次开关状态（不依赖打开增强页），根除"开关开着但监控没跑" |
| 21535 | `acCheckPromptOnOpen` | fn | 每次打开面板时校验：开关开着但本地自定义指令块已丢失（外部重写/误删）→ 请求 daemon 补写（不弹 toast） |
| 21569 | `startNoDisturbAutoApprove` | fn | —— 弹窗自动点允许（兜底，默认关）—— |
| 21587 | `stopNoDisturbAutoApprove` | fn |  |
| 21592 | `scheduleNdScan` | fn |  |
| 21596 | `ndQueueScanRoot` | fn |  |
| 21616 | `ndVisible` | fn | background cards are intentionally allowed through the structured gate. |
| 21638 | `ndNormalizeLabel` | fn |  |
| 21642 | `ndIsDecisionGroup` | fn | 容器是否构成「允许+拒绝」决策组：含 ≥2 个按钮，且其中一个是精确 once 允许选项 |
| 21650 | `ndClassifyApprovalCandidate` | fn |  |
| 21661 | `ndSessionIdForNode` | fn |  |
| 21667 | `ndApprovalContext` | fn |  |
| 21703 | `scanNoDisturbApproval` | fn |  |
| 21733 | `toNdAudit` | fn |  |
| 21744 | `isSessionBusy` | fn | 因此这里只保留兼容旧版 DOM 的最后降级分支。 |
| 21776 | `discoverSleepSessionBusy` | fn |  |
| 21807 | `isAnySessionBusy` | fn |  |
| 21821 | `startUntilDoneCheck` | fn |  |
| 21834 | `stopUntilDoneCheck` | fn |  |
| 21842 | `fmtDateTime` | fn | 渲染账号列表 |
| 21849 | `fmtDateTimeSeconds` | fn |  |
| 21856 | `fmtCredits` | fn |  |
| 21863 | `fmtCreditExpiry` | fn |  |
| 21876 | `creditTip` | fn |  |
| 21888 | `creditBarHtml` | fn |  |
| 21905 | `todayUsageHtml` | fn |  |
| 21913 | `accountStatusTagsHtml` | fn |  |
| 21918 | `checkinBadgeHtml` | fn |  |
| 21927 | `healthBadgeHtml` | fn | 而 title 不参与 i18n 文本节点走查，不用为它造一个带占位符的词条。 |
| 21943 | `modelRateLimitTip` | fn |  |
| 21954 | `dedupeModelRateLimits` | fn | 解封时间完全相同却在弹窗重复展示。按基础模型名归并，优先保留信息更完整的一条。 |
| 21970 | `modelRateLimitBadgeHtml` | fn |  |
| 21980 | `modelRateLimitPopoverHtml` | fn |  |
| 21995 | `modelRateLimitSummaryPopoverHtml` | fn |  |
| 22015 | `accountActivityDetailHtml` | fn |  |
| 22032 | `paintAccountDetailActivity` | fn |  |
| 22037 | `creditDetailHtml` | fn |  |
| 22041 | `creditBlockHtml` | fn |  |
| 22062 | `creditExpiryHint` | fn |  |
| 22075 | `nearestCreditExpiry` | fn |  |
| 22087 | `sortAccountsByCreditExpiry` | fn |  |
| 22107 | `reorderAccountCards` | fn |  |
| 22120 | `mergeAccountSnapshot` | fn |  |
| 22146 | `dailyProgressLabel` | fn |  |
| 22172 | `dailyRingsSvg` | fn |  |
| 22179 | `dailyRingsHtml` | fn |  |
| 22188 | `formatDailyTravelCountdown` | fn |  |
| 22199 | `dailyTravelCountdownText` | fn |  |
| 22205 | `dailyCatDetail` | fn |  |
| 22224 | `formatGrowthTaskDeadline` | fn |  |
| 22232 | `sortGrowthTasks` | fn |  |
| 22250 | `growthTaskActions` | fn |  |
| 22255 | `ensureGrowthTaskActions` | fn | 动作表只取一次（静态、零网络代价；失败时静默降级为「全部走官网」而不是报错打断面板）。 |
| 22267 | `growthAutoOf` | fn |  |
| 22271 | `growthAutoActionFor` | fn |  |
| 22280 | `startGrowthAuto` | fn |  |
| 22308 | `pollGrowthAuto` | fn |  |
| 22348 | `stopGrowthAutoPoll` | fn |  |
| 22356 | `ensureGrowthAutoStatus` | fn | daemon 侧保留作业态，所以问一次就能接上）。 |
| 22370 | `growthTaskRewardHtml` | fn |  |
| 22382 | `dailyProgressPopoverHtml` | fn |  |
| 22526 | `updateDailyProgressCells` | fn |  |
| 22550 | `refreshDailyProgressAccount` | fn |  |
| 22578 | `fetchDailyProgressForAccounts` | fn |  |
| 22605 | `accountCardLayoutKey` | fn |  |
| 22625 | `fmtBytes` | fn |  |
| 22635 | `fmtDuration` | fn |  |
| 22644 | `autoCopyTotalFailed` | fn |  |
| 22655 | `autoCopyConflictCounts` | fn | 是两回事，标题必须分开，否则用户看不出「要不要自己动手」这个关键差别。 |
| 22661 | `autoCopyConflictTitle` | fn |  |
| 22667 | `autoCopyConflictDetail` | fn |  |
| 22677 | `autoCopyMetricText` | fn | 片段各自是独立词条（值带尾随空格），拼进整句时不会被短词条撕成中英混合。 |
| 22699 | `shouldShowAutoCopy` | fn | 30 分钟后回收），面板就应当显示它并提供「继续同步」。 |
| 22705 | `autoCopyProgressEls` | fn |  |
| 22718 | `hideAutoCopyProgress` | fn |  |
| 22725 | `renderAutoCopyProgress` | fn | 保证 15/22 这样的比例在任何时刻含义都一致。 |
| 22830 | `scheduleAutoCopyHide` | fn |  |
| 22843 | `watchAutoCopyProgress` | fn | 观察当前活跃的复制任务。可在任何时刻重复调用（切号、打开面板、注入完成）。 |
| 22910 | `pollAutoCopyJob` | fn |  |
| 22917 | `tokenState` | fn | token 过期状态：< 7 天 / 已过期 -> 红字高亮 |
| 22929 | `cancelAccountAction` | fn |  |
| 22943 | `confirmAccountAction` | fn |  |
| 22954 | `render` | fn |  |
| 23100 | `maskAccountName` | fn |  |
| 23108 | `maskAccountId` | fn |  |
| 23119 | `applyAccountMask` | fn | 眼睛按钮 + 卡片文本联动：恢复上次选择，点击切换脱敏/明文 |
| 23146 | `toggleAccountMask` | fn |  |
| 23155 | `dailyOverview` | fn | 汇总只读已加载的账号状态；缺失/跨日的热力图不能计作已完成或未完成。 |
| 23165 | `paintDailyOverview` | fn |  |
| 23187 | `mountDailyOverview` | fn |  |
| 23200 | `stopIdentityCheck` | fn |  |
| 23209 | `identityView` | fn |  |
| 23234 | `identityMarkup` | fn |  |
| 23241 | `paintAccountIdentity` | fn |  |
| 23259 | `applyIdentity` | fn |  |
| 23288 | `checkIdentity` | fn |  |
| 23312 | `showAccountStatus` | fn |  |
| 23340 | `resumeIdentityCheck` | fn |  |
| 23352 | `refresh` | fn |  |
| 23393 | `updateAccountSummary` | fn |  |
| 23418 | `rotationToday` | fn |  |
| 23423 | `closeRotationNotice` | fn |  |
| 23434 | `showRotationNotice` | fn |  |
| 23460 | `place` | fn |  |
| 23516 | `formatRotationEta` | fn |  |
| 23525 | `formatRotationDuration` | fn |  |
| 23536 | `checkCreditRotationAfterSession` | fn |  |
| 23538 | `run` | fn |  |
| 23560 | `updateCheckinCells` | fn |  |
| 23650 | `fetchActivityForAccounts` | fn |  |
| 23659 | `worker` | fn |  |
| 23712 | `requestCredit` | fn |  |
| 23738 | `updateCreditSummaryFromAccounts` | fn |  |
| 23747 | `refreshCreditForAccount` | fn |  |
| 23779 | `fetchCreditsForAccounts` | fn | 积分查询按 200ms 节奏发起，允许请求重叠，避免前一个账号的慢接口阻塞后续账号。 |
| 23784 | `settleBatch` | fn |  |
| 23794 | `queryAccount` | fn |  |
| 23848 | `updateCreditCell` | fn |  |
| 23894 | `updateDebugPanel` | fn |  |
| 23914 | `onDebugKey` | fn |  |
| 23923 | `markHealthGeneration` | fn |  |
| 23932 | `isHealthStopControl` | fn |  |
| 23937 | `isHealthSendControl` | fn |  |
| 24114 | `mdqvT` | fn | 去重不用数组：直接在 tab 元素上打 __wbsAdoptSkip（随元素移除自动回收） |
| 24116 | `mdqvReadEnabled` | fn |  |
| 24119 | `mdqvWriteEnabled` | fn |  |
| 24122 | `mdqvReadAdopt` | fn |  |
| 24125 | `mdqvWriteAdopt` | fn |  |
| 24130 | `mdqvFindPathByName` | fn | 用产物文件名在页面里反查绝对路径（正文产物卡 / 产物面板条目都带 data-dir）。 |
| 24151 | `mdqvAdoptTick` | fn | 成本：一次 querySelector 实测 0.02 ms 级，600 ms 一次 ⇒ 可忽略。 |
| 24174 | `mdqvAdoptStart` | fn |  |
| 24188 | `mdqvFileUrl` | fn | 不编码会因空格/中文导致 fetch 失败；整体 encodeURI 又会把已有的 % 二次编码。 |
| 24200 | `mdqvNormPath` | fn | 「未编码绝对路径」，否则会拼出 file:///file:///… 或中文二次编码。 |
| 24212 | `mdqvShortPath` | fn | 完整路径仍放在 title 里可悬停查看。 |
| 24223 | `mdqvRootRect` | fn | 面板要贴住的区域：整个应用的可见区（#root），拿不到就退回 window。 |
| 24231 | `mdqvDefaultWidth` | fn | 默认宽度：对齐官方文档视图的观感（约内容区 1/3），并夹到可用范围。 |
| 24239 | `mdqvReadWidth` | fn |  |
| 24246 | `mdqvWriteWidth` | fn |  |
| 24259 | `mdqvPlace` | fn |  |
| 24270 | `mdqvDetachShellGuard` | fn |  |
| 24276 | `mdqvReapply` | fn | 重算并写回让位量。观察者与窗口 resize 都走这里。 |
| 24299 | `mdqvAttachShellGuard` | fn | 1936 ⇄ 2296 之间跳（连带把对话区右边缘推过我的面板左边缘）。两个节点都守。 |
| 24315 | `mdqvApplyShift` | fn | 对话区会滑到面板底下。用父容器当前宽度反推，两种状态都自洽。 |
| 24344 | `mdqvRestoreShift` | fn |  |
| 24376 | `wbsHlClass` | fn |  |
| 24385 | `wbsHighlight` | fn | 高亮入口：返回**已转义**的 HTML 片段。 |
| 24418 | `wbsSafeImg` | fn | 其余属性一律丢弃 —— 防止 md 里塞 onerror 之类的注入面。 |
| 24429 | `mdqvInline` | fn | &amp; 当 URL 二次转义」这类双重转义（URL 进属性位一律走 escAttr）。 |
| 24470 | `mdqvRender` | fn | 分隔线 / 行内语法。**刻意不做**数学与 mermaid —— 遇到就给一行提示，不静默丢内容。 |
| 24474 | `flushPara` | fn |  |
| 24479 | `flushQuote` | fn |  |
| 24484 | `flushList` | fn |  |
| 24489 | `flushAll` | fn |  |
| 24490 | `warn` | fn |  |
| 24491 | `closeFence` | fn |  |
| 24505 | `cellsOf` | fn |  |
| 24511 | `alignsOf` | fn |  |
| 24609 | `mdqvCopyText` | fn | 复制文本（面板内代码块的「复制」用；不依赖 mdqvOpen 内的 flash）。 |
| 24637 | `mdqvBindCodeCopy` | fn | 给代码块顶栏的「复制」按钮接线（面板内走真实监听器；导出的离线页走内联脚本）。 |
| 24652 | `mdqvClose` | fn |  |
| 24667 | `mdqvOpen` | fn |  |
| 24875 | `mdqvStandalone` | fn | 跟随系统深色偏好。样式刻意不复用注入页那份（那份依赖 --wb-* 变量，外部没有）。 |
| 24934 | `mdqvInstall` | fn |  |
| 24969 | `registerBuild` | fn |  |
| 24993 | `wbsTapAdClose` | fn |  |
| 25011 | `startSidebarAdGuard` | fn |  |
| 25021 | `hideHost` | fn |  |
| 25028 | `releaseHost` | fn |  |
| 25036 | `scan` | fn |  |
| 25065 | `onAdGuardVisible` | fn | 窗口重新可见时立刻扫一次：后台被节流期间冒出来的广告不该再等 1.5 秒。 |
| 25078 | `stop` | method |  |
| 25107 | `modelSwitchGuardHost` | fn |  |
| 25112 | `modelSwitchGuardMessage` | fn |  |
| 25124 | `modelSwitchGuardNotify` | fn |  |
| 25139 | `pollModelSwitchGuard` | fn |  |
| 25154 | `startModelSwitchGuard` | fn |  |
| 25166 | `stop` | method |  |
| 25182 | `start` | fn |  |
| 25195 | `destroyWidget` | fn |  |
| 25221 | `readPerfMode` | fn |  |
| 25224 | `applyPerfMode` | fn |  |
| 27549 | `refresh` | method |  |
| 27551 | `getLanguage` | method |  |
| 27552 | `setLanguage` | method |  |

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

## scripts/win-launcher.js  （2064 行 / 107 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 114 | `injectRetryDelay` | fn | 24 次合计覆盖约 60 秒。WorkBuddy 维持原样。 |
| 124 | `log` | fn |  |
| 131 | `sleep` | fn | ---------- 小工具 ---------- |
| 133 | `clientBinaryVersion` | fn | 仅从客户端路径解析版本号/文件名，不把用户目录带进 Sentry。 |
| 138 | `startupLogTail` | fn | 采集 launcher.log 尾部作为客户端启动崩溃的归因线索（脱敏 + 限长）。 |
| 146 | `readApiToken` | fn |  |
| 153 | `localApiHeaders` | fn |  |
| 158 | `readUiPortFile` | fn |  |
| 162 | `writeUiPortFile` | fn |  |
| 171 | `useUiPort` | fn |  |
| 178 | `configureUiPort` | fn |  |
| 203 | `relaunchWithDesktopShell` | fn |  |
| 220 | `runHiddenPowerShell` | fn |  |
| 249 | `showWindowsMessageBox` | fn |  |
| 255 | `showWindowsNotification` | fn |  |
| 266 | `powershellQuote` | fn |  |
| 270 | `reportAndExit` | fn |  |
| 275 | `validCdpPort` | fn |  |
| 279 | `readCdpPortFile` | fn |  |
| 286 | `writeCdpPortFile` | fn |  |
| 295 | `cdpPortCandidates` | fn |  |
| 298 | `add` | const |  |
| 306 | `portOpen` | fn |  |
| 315 | `isLocalPortAvailable` | fn |  |
| 319 | `finish` | const |  |
| 334 | `reserveEphemeralCdpPort` | fn |  |
| 338 | `finish` | const |  |
| 351 | `httpGet` | fn |  |
| 363 | `httpPost` | fn |  |
| 377 | `isWorkBuddyCdp` | fn |  |
| 381 | `isWorkBuddyCdpAt` | fn |  |
| 400 | `configureCdpPort` | fn |  |
| 432 | `strictPowerShellLines` | fn |  |
| 442 | `bestEffortPowerShellLines` | fn |  |
| 451 | `powershellLiteral` | fn |  |
| 456 | `getWorkBuddyProcesses` | fn | 通过 CIM 查询当前 profile 主程序的路径、父 PID 和命令行；命令行正文绝不写入日志/Sentry。 |
| 475 | `daemonRunning` | fn | 仅保留为本地端口诊断；daemon 启动成功必须走 exactDaemonStatus 完整身份校验。 |
| 479 | `isPrewarmProcess` | fn |  |
| 483 | `workBuddyProcesses` | fn |  |
| 498 | `tasklistProcessIds` | fn | 只读诊断：tasklist 结果仅写入失败快照，绝不进入任何 taskkill 参数或退出判定。 |
| 514 | `processCdpPort` | fn |  |
| 520 | `processHasCdpArg` | fn |  |
| 524 | `processDiagnostics` | fn |  |
| 545 | `logProcessDiagnostics` | fn |  |
| 553 | `requireWorkBuddyClosedBeforeLaunch` | fn | 通过 quitWorkBuddy() 对当前 profile 的已验证进程做精确重启。 |
| 569 | `readDaemonVersion` | fn |  |
| 577 | `readDaemonIdentity` | fn |  |
| 590 | `findNode` | fn | ---------- 定位 node（安装包内置优先，WorkBuddy 托管运行时次之，最后 PATH） ---------- |
| 630 | `findWorkBuddy` | fn |  |
| 632 | `tryFile` | const |  |
| 657 | `addCandidate` | const |  |
| 664 | `psQuote` | const |  |
| 750 | `psLiteral` | const |  |
| 776 | `listenerPids` | fn |  |
| 792 | `queryNodeProcesses` | fn |  |
| 819 | `uniqueNodeProcess` | fn |  |
| 831 | `hasAnyNodeProcess` | fn | 多个 daemon，所以这里只要**存在任一**即可，不能用 uniqueNodeProcess（它要求唯一）。 |
| 839 | `readWatchdogPid` | fn |  |
| 851 | `watchdogState` | fn |  |
| 909 | `validateDaemonProcess` | fn |  |
| 921 | `exactDaemonStatus` | fn |  |
| 938 | `readStatus` | fn |  |
| 945 | `authenticatedElevatedDaemonStatus` | fn |  |
| 957 | `waitForExactDaemon` | fn |  |
| 971 | `killVerifiedNodeProcess` | fn |  |
| 991 | `authorizeDaemonTermination` | fn |  |
| 1004 | `removeWatchdogPidIf` | fn |  |
| 1011 | `stopDaemonByPort` | fn |  |
| 1055 | `ensureDaemon` | fn |  |
| 1124 | `workBuddyRunning` | fn | ---------- 2/3. WorkBuddy CDP 处理 ---------- |
| 1128 | `runTaskkill` | fn |  |
| 1132 | `finish` | const |  |
| 1145 | `waitForWorkBuddyExit` | fn |  |
| 1154 | `exitSnapshot` | fn |  |
| 1162 | `killForExit` | fn |  |
| 1179 | `killVerifiedWorkBuddyProcess` | fn |  |
| 1197 | `quitWorkBuddy` | fn |  |
| 1236 | `launchWorkBuddy` | fn |  |
| 1263 | `waitForWorkBuddyCdp` | fn |  |
| 1270 | `start` | const |  |
| 1331 | `findNextAvailableCdpPort` | fn |  |
| 1340 | `injectNow` | fn |  |
| 1376 | `injectNowOrPending` | fn |  |
| 1387 | `hasElevatedSessionConsent` | fn |  |
| 1395 | `nativeHelperPath` | fn |  |
| 1399 | `runNativeHelper` | fn |  |
| 1415 | `nativeWorkBuddyProcessSummary` | fn |  |
| 1438 | `nativeWorkBuddyDiscoverySummary` | fn |  |
| 1442 | `nativeWorkBuddyRunning` | fn |  |
| 1449 | `stopNativeWorkBuddy` | fn |  |
| 1480 | `isAccessDeniedStopError` | fn |  |
| 1497 | `tryStopNativeWorkBuddy` | fn |  |
| 1512 | `findWorkBuddyNative` | fn |  |
| 1524 | `add` | const |  |
| 1623 | `stopVerifiedLegacyManagedLifecycle` | fn |  |
| 1631 | `nativeDaemonDiagnostics` | fn |  |
| 1670 | `nativeCdpDiagnostics` | fn |  |
| 1695 | `nativeDaemonStatusMatches` | fn |  |
| 1712 | `waitForNativeDaemon` | fn |  |
| 1731 | `stopNativeLifecycle` | fn |  |
| 1741 | `ensureDaemonNative` | fn |  |
| 1758 | `startWatchdog` | const |  |
| 1771 | `waitWithProgress` | const |  |
| 1796 | `waitForWorkBuddyCdpNative` | fn |  |
| 1801 | `start` | const |  |
| 1872 | `nativeLaunchFailed` | fn |  |
| 1879 | `nativeStartupMain` | fn |  |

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

合计 **2397** 个函数。
