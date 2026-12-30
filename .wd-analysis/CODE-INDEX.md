# 代码索引（自动生成，勿手改）

> 由 `.wd-analysis/gen-code-index.js` 生成 · 2026-12-30 06:54:13
> 用途：定位大文件里的函数，**替代「grep 整个文件」**（索引按需读，不常驻上下文）。
> 查法：`node .wd-analysis/gen-code-index.js --grep <关键词>`

## scripts/daemon.js  （22854 行 / 771 个函数）

| 行 | 函数 | 类型 | 摘要 |
|---|---|---|---|
| 67 | `resolveDaemonPrivilege` | fn |  |
| 327 | `readAutomationsTolerant` | fn |  |
| 402 | `dshOpsFindNodeExe` | fn | 探测 WorkBuddy 自带的 node（mcp.json 里 dsh-ops 条目需要绝对路径）。 |
| 415 | `dshOpsInspectDir` | fn | 读某目录下的部署状态（不抛异常）。 |
| 435 | `dshOpsReadMcp` | fn | 读 mcp.json（严格：存在但损坏时抛错，绝不覆盖用户配置）。 |
| 445 | `dshOpsStatus` | fn | 综合状态：安装 / 注册 / 启用。 |
| 474 | `dshOpsHttpGet` | fn | 下载（跟随重定向，120s 超时，200MB 上限）。 |
| 502 | `dshOpsUntar` | fn | 最小 tar 解析（npm tarball 为 ustar；只取普通文件，其余跳过）。 |
| 523 | `dshOpsVerifyIntegrity` | fn | sha512 完整性校验（integrity 形如 sha512-<base64>）。 |
| 531 | `dshOpsRegister` | fn | 把 dir 写成 mcp.json 的 dsh-ops 一条（幂等，保留既有 disabled 状态；顺手清 0.3.0 残留的 fastctx）。 |
| 545 | `dshOpsInstall` | fn | 安装：复用已有部署优先；否则从 npm 下载并校验后落盘。 |
| 602 | `dshOpsToggle` | fn | 启用 / 停用（只改 mcp.json 两条的 disabled）。 |
| 613 | `dshOpsUninstall` | fn | 从 mcp.json 注销；purge=true 时另删 WorkDaddy 自己装的目录（有 manifest 才删）。 |
| 1021 | `persistScheduleLedger` | fn |  |
| 1031 | `noteScheduleSlot` | fn | 槽位命中时登记「这一刻本该发生一次发送」（由 createScheduleTicker 的 onSlot 回调触发） |
| 1051 | `recordScheduleSlotOutcome` | fn | 运行结束后回填结果。只有登记过的槽位才回填（手动/事件/interval 运行不带 slot） |
| 1071 | `scheduleVerifyNotify` | fn |  |
| 1081 | `runScheduleVerify` | fn | 一拍：找出「该发而没发成」的槽位 → 写桌面人话报告 + 弹一次汇总提示 + 标记已上报 |
| 1088 | `nameOf` | const |  |
| 1138 | `waitForManualCdpReady` | fn |  |
| 1148 | `loadApiToken` | fn | 用 wx + 重读避免两个 watchdog 进程启动竞态时各自生成一枚 token。 |
| 1149 | `valid` | const |  |
| 1175 | `diagnosticsEnabled` | fn |  |
| 1183 | `redactDiagnosticText` | fn |  |
| 1196 | `shouldPersistBreadcrumb` | fn |  |
| 1202 | `validCdpPort` | fn |  |
| 1206 | `readCdpPortFile` | fn |  |
| 1216 | `writeCdpPortFile` | fn |  |
| 1231 | `readUiPortFile` | fn |  |
| 1235 | `writeUiPortFile` | fn |  |
| 1250 | `cdpPortCandidates` | fn |  |
| 1252 | `add` | const |  |
| 1260 | `isLocalPortAvailable` | fn |  |
| 1264 | `finish` | const |  |
| 1279 | `findAvailableCdpPort` | fn |  |
| 1286 | `selectCdpPort` | fn |  |
| 1344 | `updateBusy` | fn |  |
| 1348 | `updateSnapshot` | fn |  |
| 1356 | `sameUpdate` | fn |  |
| 1360 | `reportUpdateError` | fn |  |
| 1366 | `recoverUpdateAttempt` | fn |  |
| 1390 | `updateSourceOrder` | fn | 源尝试顺序：粘性源优先，其余按 UPDATE_SOURCES 定义顺序补齐 |
| 1395 | `updateDebug` | fn |  |
| 1396 | `scrub` | const |  |
| 1426 | `writeUpdateAttempt` | fn |  |
| 1437 | `macWorkDaddyAppPath` | fn |  |
| 1460 | `resolveApplyUpdateVbs` | fn |  |
| 1479 | `semverCompare` | fn | 简单 semver 比较：a > b → 1，a < b → -1，相等 → 0（忽略预发布后缀） |
| 1492 | `hardTimeout` | fn | 这里用独立定时器到点强制 destroy + reject，保证「检查更新」不会长时间挂着。返回取消函数。 |
| 1504 | `httpsGet` | fn | 带超时的 HTTPS GET（返回 statusCode + body + headers） |
| 1533 | `githubAuthHeaders` | fn |  |
| 1543 | `latestTagViaHtml` | fn | 这条路径不消耗 GitHub API 配额，是 API 被限流时的兜底检测手段（拿不到资产名与 SHA-256）。 |
| 1567 | `deterministicAssetURL` | fn | 用于 API 被限流、只剩「网页检测」时的下载兜底；URL 可用不代表有 SHA-256。 |
| 1574 | `selectUpdateAsset` | fn |  |
| 1582 | `validUpdateIdentity` | fn |  |
| 1590 | `updateTargetPath` | fn |  |
| 1596 | `shaFromReleasePage` | fn | 网页兜底专用：从 Release 页面正文取当前 profile 安装包的 SHA-256（不消耗 API 配额）。 |
| 1608 | `parseSha256` | fn | 多渠道发布只接受与安装包名称绑定的摘要，展示文案长度不影响校验。 |
| 1618 | `parseSha256Map` | fn | Gitee 镜像没有 asset.digest 字段，多资产发布必须在 notes 里逐文件给哈希。 |
| 1628 | `normalizeAssetSha256` | fn |  |
| 1633 | `expectedUpdateSha256` | fn |  |
| 1638 | `checkUpdate` | fn | 仅检查阶段允许刷新元数据，安装就绪状态只对原目标有效。 |
| 1651 | `checkUpdateOnce` | fn |  |
| 1729 | `applyCache` | const | 二次兜底：读上次成功缓存。只认同一仓库的缓存，避免换源后读到旧数据。 |
| 1796 | `versionCheckPayload` | fn | 「关于」页需要的版本汇总字段 |
| 1819 | `updateDownloadCandidates` | fn |  |
| 1825 | `updateDownloadChannel` | fn |  |
| 1837 | `invalidUpdateResponse` | fn |  |
| 1843 | `probeUpdateRoute` | fn | 每条线路共用一个截止时间，重定向不会延长测速。 |
| 1847 | `cancel` | const |  |
| 1860 | `visit` | fn |  |
| 1894 | `rankUpdateRoutes` | fn |  |
| 1915 | `preferFasterRoute` | fn |  |
| 1921 | `downloadUpdate` | fn |  |
| 1938 | `streamUpdateAsset` | fn | 单通道流式下载：跟随 302 但不覆写 updateState.dmgUrl（否则失败后无法回退其它候选） |
| 1944 | `fail` | const |  |
| 1955 | `armStall` | const |  |
| 2015 | `downloadUpdateInternal` | fn |  |
| 2071 | `tryCandidate` | const |  |
| 2142 | `sha256File` | fn | 计算文件 SHA-256 |
| 2146 | `inspectPackagedApp` | fn |  |
| 2163 | `packagedAppVersionError` | fn |  |
| 2177 | `validateUpdateArtifact` | fn | 和旧版残留文件都可能留下普通文件。hdiutil imageinfo 是 macOS UDIF 的确定性预检。 |
| 2229 | `apiHostForAccount` | fn |  |
| 2245 | `normTs` | fn | 时间戳归一化：秒/毫秒/字符串 → 毫秒；无效返回 null |
| 2253 | `httpJson` | fn | 带超时的 JSON 请求（返回解析后的 JSON；解析失败回退 {code,message}） |
| 2293 | `buildSeamlessAuthFile` | fn | （{account, auth, accounts, allAccounts}，与 lib.js switchTo 写回的格式一致） |
| 2360 | `scheduleOAuthStateCleanup` | fn |  |
| 2366 | `saveSeamlessAccount` | fn | 把无感登录采集到的账号写入 accounts/<uid>.info 备份（不触碰当前登录文件） |
| 2387 | `oauthPollOnce` | fn | 轮询一次授权结果：未完成返回 {done:false}；完成则入库并返回账号信息 |
| 2416 | `accData` | const |  |
| 2428 | `extractAppFromDmg` | fn | 从 dmg 中解出 WorkDaddy.app 到 UPDATE_DIR（挂载→拷贝→卸载），返回 app 目录 |
| 2477 | `applyUpdate` | fn | 由 Inno Setup 确认 WorkBuddy 已退出、替换文件并启动新版。 |
| 2488 | `applyUpdateOnce` | fn |  |
| 2514 | `markAttemptFailure` | const |  |
| 2523 | `markSpawnFailure` | const |  |
| 2637 | `rotateLogsIfNeeded` | fn | logWriteCount 声明在文件前部（模块初始化阶段也要能写日志，见那里的注释） |
| 2652 | `log` | fn |  |
| 2663 | `isLockPermissionError` | fn |  |
| 2667 | `reportDaemonLockFallback` | fn |  |
| 2677 | `isCurrentWindowsDaemonProcess` | fn |  |
| 2712 | `acquireDaemonLock` | fn | Windows 数据目录锁不可写时，使用同一台机器用户临时目录中的哈希锁继续保证单实例。 |
| 2769 | `releaseDaemonLock` | fn |  |
| 2788 | `selectWorkBuddyAuthMode` | fn |  |
| 2806 | `alignOfficialAuthStore` | fn |  |
| 2846 | `scheduleBackup` | fn |  |
| 2879 | `authWatchDirs` | fn | 兜底：登录文件本身变化（每次打开/刷新 WorkBuddy 都会重写该文件）。 |
| 2881 | `add` | const |  |
| 2891 | `handleAuthFsEvent` | fn |  |
| 2915 | `refreshOfficialAuthWatch` | fn |  |
| 2977 | `settlePendingReloadInjection` | fn |  |
| 2989 | `armPendingReloadInjection` | fn |  |
| 3011 | `runPendingReloadInjection` | fn |  |
| 3038 | `findCdpEndpoint` | fn |  |
| 3047 | `ports` | const | 不会退化成「只看标题」的猜测，也就不会误连兄弟端。 |
| 3082 | `targetsBelongToProfile` | fn |  |
| 3102 | `isWorkBuddyCdpTarget` | fn |  |
| 3108 | `getPageTarget` | fn |  |
| 3114 | `cleanupForeignInjectedTargets` | fn |  |
| 3122 | `cleanupForeignInjectedTarget` | fn |  |
| 3131 | `finish` | const |  |
| 3176 | `cdpFocusDiagnostics` | fn |  |
| 3190 | `cdpMouseClick` | fn |  |
| 3214 | `cdpSend` | fn |  |
| 3228 | `settle` | const |  |
| 3255 | `cdpActivatePage` | fn | 激活页面（强制 lifecycle active + 置前），供 cdpSend 自动恢复与 devtools-proxy 保活复用 |
| 3256 | `raw` | const |  |
| 3268 | `connectCdp` | fn |  |
| 3356 | `waitForPageReadyThenDispatch` | fn |  |
| 3358 | `retry` | const |  |
| 3371 | `dispatchAutomationEvent` | fn |  |
| 3407 | `onCdpEvent` | fn |  |
| 3415 | `url` | const |  |
| 3505 | `resetClientDebugState` | fn |  |
| 3515 | `updateClientDebugState` | fn | clientRunning: true=进程在跑 / false=没跑 / null=未知（探测失败时不计数，避免误报） |
| 3540 | `readRecentSessionModelId` | fn | 从当前会话最新 jsonl 尾部读最后一次成功调用的模型 id（用于消息流限流兜底，绝不编造 unknown-model）。 |
| 3579 | `readLimitMessage` | fn |  |
| 3584 | `recordModelRateLimitFromMessage` | fn |  |
| 3586 | `hits` | const |  |
| 3620 | `recordModelRateLimitFromBanner` | fn |  |
| 3628 | `hits` | const |  |
| 3656 | `scanWorkBuddyTranscriptLimits` | fn |  |
| 3682 | `safeClientRunning` | fn |  |
| 3711 | `lightClientRunning` | fn | 本函数只回答「在不在跑」。 |
| 3755 | `clientRunningRefreshDelay` | fn | 不提供 process，顶层读取会直接抛 ReferenceError。 |
| 3763 | `refreshClientRunning` | fn |  |
| 3785 | `startClientRunningMonitor` | fn | --probe-client-running 也会加载本文件，提前刷新会递归拉起探测子进程。 |
| 3796 | `clientRecoveryBlocked` | fn |  |
| 3804 | `quitForClientRecovery` | fn | 只用于 macOS 状态页恢复。取消退出、超时、进程状态未知均停止，不进入强杀路径。 |
| 3811 | `clientStandby` | fn |  |
| 3815 | `cdpLoop` | fn |  |
| 3872 | `ideSend` | fn |  |
| 3891 | `ideInjectPage` | fn |  |
| 3938 | `ideConnectPage` | fn |  |
| 3996 | `ideSyncScan` | fn |  |
| 4029 | `reloadIdeWorkbenchWindows` | fn | 会触发 clearHistoryIndexCache。reload 后 loadEventFired 处理器会自动补注入。 |
| 4048 | `plannedRelaunchDevMode` | fn | 计算「即将以调试端口拉起」的客户端登录模式：5.14.1+ 版本化主程序必为 dev（true），其余为 false/null。 |
| 4065 | `buildFastSwitchStopExpr` | fn | 可能在切到目标账号后继续往副本会话写文件（实测在 B 副本产生独有分支，触发 mtime 双向冲突自锁）。 |
| 4086 | `stopActiveGenerationBeforeFastSwitch` | fn |  |
| 4140 | `fastSwitchConfigPath` | fn | 并轮询页面内 wb.account.profile().uid 确认目标账号真的生效；超时或失败回退退出重启。 |
| 4142 | `readFastSwitchConfig` | fn |  |
| 4151 | `writeFastSwitchConfig` | fn |  |
| 4157 | `buildTargetAccountSnapshotFromDisk` | fn |  |
| 4177 | `buildRepairNavUrlExpression` | fn |  |
| 4179 | `embed` | const |  |
| 4185 | `fix` | fn |  |
| 4204 | `navigateWorkBuddyForAccountSwitch` | fn |  |
| 4259 | `restartWorkBuddyForAccountSwitch` | fn |  |
| 4333 | `reloadWorkBuddyPage` | fn |  |
| 4335 | `withTimeout` | const |  |
| 4377 | `autoFocusSessionByTitle` | fn | 并自动展开折叠的分组；最长约 26s，找不到则静默放弃。 |
| 4500 | `queryWindowsWorkBuddyProcesses` | fn |  |
| 4514 | `resolveWorkBuddyBinary` | fn |  |
| 4517 | `tryFile` | const |  |
| 4529 | `psCmd` | const |  |
| 4558 | `addCandidate` | const |  |
| 4565 | `psQuote` | const |  |
| 4643 | `runCommand` | fn |  |
| 4650 | `finish` | const |  |
| 4674 | `restoreWorkBuddyWindow` | fn | Windows 的 WorkBuddy 可能记住“最小化到托盘”状态；重启后显式恢复主窗口，避免只看到托盘图标。 |
| 4729 | `restoreWorkBuddyWindowWhenReady` | fn |  |
| 4738 | `verifiedWindowsWorkBuddyProcesses` | fn |  |
| 4754 | `revalidateWindowsWorkBuddyProcess` | fn |  |
| 4771 | `linuxWorkBuddyPids` | fn |  |
| 4795 | `workBuddyRunning` | fn |  |
| 4812 | `waitForWorkBuddyExit` | fn |  |
| 4827 | `waitForWorkBuddyExitTolerant` | fn |  |
| 4840 | `gracefulWindowCandidates` | fn | 只排除由原生参数明确标识的无窗口辅助进程；识别不出主进程时维持原流程。 |
| 4852 | `quitWorkBuddy` | fn |  |
| 4898 | `detail` | const |  |
| 4930 | `findWorkDaddyApp` | fn | 探测 WorkDaddy.app 位置（macOS 专用：退出登录后打开它，由其 launcher 以 CDP 模式重启 WorkBuddy 并注入组件） |
| 4956 | `resolveLauncherHome` | fn |  |
| 4966 | `resolveLinuxLaunchTarget` | fn |  |
| 4985 | `macWorkBuddyNeedsCdpDevEnv` | fn |  |
| 5000 | `macWorkBuddyCdpLaunchEnv` | fn |  |
| 5012 | `relaunchWorkBuddy` | fn | 重新启动 WorkBuddy：macOS 优先走 WorkDaddy.app launcher；Windows 直接带 CDP 参数重启 exe |
| 5096 | `clickByText` | fn |  |
| 5142 | `findByText` | fn |  |
| 5171 | `CLAIM_TEXTS` | const | ================= 自动领取积分（轮询点击"立即领取"） ================= |
| 5177 | `claimDebugFile` | fn | 临时调试日志：把领取查找过程写到 /tmp，方便排查"明明有按钮却识别不到" |
| 5180 | `claimLog` | fn |  |
| 5188 | `sleep` | fn |  |
| 5193 | `waitPageLoaded` | fn | 等待页面加载完成（reload 后调用），超时返回 false |
| 5240 | `automationStateFile` | const |  |
| 5241 | `readAutomationState` | fn |  |
| 5244 | `writeAutomationState` | fn |  |
| 5250 | `automationAccountStatus` | fn |  |
| 5284 | `automationDeepLocatorExpression` | fn |  |
| 5299 | `first` | fn |  |
| 5304 | `choose` | fn |  |
| 5305 | `firstByAttribute` | fn |  |
| 5315 | `automationDomAction` | fn |  |
| 5316 | `assertActive` | const |  |
| 5329 | `read` | const |  |
| 5385 | `automationHttpRequest` | fn |  |
| 5411 | `automationPublicRun` | fn |  |
| 5419 | `automationPanelSetInputActive` | fn | 运行结束若运行前面板本是展开的，再走「点机器人按钮」同一条 setOpen(true) 恢复。全程可逆。 |
| 5434 | `automationPanelSetOpen` | fn |  |
| 5442 | `automationPanelIsOpen` | fn | 读当前面板是否展开（.wbs-panel 是否带 .show，且视觉可见） |
| 5451 | `automationClearStaleHideTag` | fn | daemon 重启/运行中断可能残留，页面会一直面板不可见）。无 tag 时是 no-op，不影响面板开合状态。 |
| 5464 | `automationMarkerProbeExpression` | fn | 返回值 { lastText, lastDone, rowCount } |
| 5479 | `automationNotifyToast` | fn |  |
| 5509 | `forceReleaseAccountSwitchGate` | fn | 强制释放陈旧闸门；返回是否真的释放了。 |
| 5517 | `clearStaleAccountSwitchGate` | fn | 占用超硬上限即视为上一轮异常退出（只在新调用者进来时惰性判定，不起定时器）。 |
| 5532 | `isAutoCopyJobSettled` | fn | 本地作业模型：status ∈ queued\|running\|done\|partial\|conflict\|error\|paused，没有完成 Promise。 |
| 5533 | `assertAutoCopySucceeded` | fn |  |
| 5539 | `recordAccountSyncResult` | fn |  |
| 5551 | `switchGateLog` | fn |  |
| 5558 | `assertAccountSwitchIdle` | fn |  |
| 5586 | `automationSwitchProgress` | fn |  |
| 5594 | `waitAutomationSyncBounded` | fn | 等入向同步「落定且成功」。被停止时立刻抛出（让上层走收尾），超时抛错而不是无限等。 |
| 5611 | `drainAutoCopyJobBounded` | fn | 停止后仍要等正在写盘的作业落定再释放账号锁 —— 提前释放会让「还原账号」与文件提交撞车。 |
| 5617 | `acquireAutomationAccountSwitch` | fn | 抢账号锁：忙碌时**有界等待**（上游是无限轮询），超时抛错。 |
| 5665 | `limitFailoverManualPublic` | fn |  |
| 5684 | `readLimitFailoverState` | fn |  |
| 5693 | `writeLimitFailoverState` | fn |  |
| 5704 | `limitFailoverAccounts` | fn | 全量账号（保证顺序）+ 已缓存的积分段（若该账号被查过积分）。 |
| 5718 | `orderCheckinAccounts` | fn | 未知到期时间排最后；到期时间相同保持原顺序（稳定排序，同上游 accountCreditCache.order 语义）。 |
| 5734 | `runCdpExpression` | fn |  |
| 5746 | `readLimitBanner` | fn |  |
| 5761 | `readStructuredError` | fn |  |
| 5765 | `readLiveModel` | fn |  |
| 5769 | `setLiveModel` | fn |  |
| 5773 | `readLastUserTaskText` | fn |  |
| 5781 | `readFailoverSnapshot` | fn |  |
| 5797 | `pickWorkbuddyDaemonClient` | fn |  |
| 5799 | `walk` | fn |  |
| 5836 | `cloudAgentCallExpression` | fn | 拼一次「渲染层调用 daemonClient[method](params)」的自包含表达式。 |
| 5851 | `cloudAgentCall` | fn | 调一次云侧能力，永不外抛 —— 失败以 `{ok:false,error}` 返回，便于上层分类。 |
| 5868 | `edgeSyncMappingDbPath` | fn |  |
| 5883 | `getEdgeSyncDb` | fn |  |
| 5896 | `readEdgeSyncRows` | fn |  |
| 5909 | `listLocalSessionIds` | fn | 本地仍存在的会话 id 集合（跨全部账号）——只有「本地已没了」的才算残留。 |
| 5935 | `probeCloudConversations` | fn |  |
| 5962 | `collectCloudGhosts` | fn |  |
| 6000 | `purgeCloudConversations` | fn |  |
| 6034 | `purgeCloudCopiesAfterLocalDelete` | fn |  |
| 6051 | `waitCloudClientReady` | fn | 切号会让页面整页 reload，React 树随之重建 —— 等 daemon 客户端重新挂上再动手。 |
| 6069 | `purgeCloudGhostsSwitching` | fn |  |
| 6078 | `switchBack` | const |  |
| 6119 | `limitReplyStartedExpression` | fn | 续跑是否已经"跑起来"：消息流里出现流式请求，或最后一条是 assistant。 |
| 6129 | `limitReplyStarted` | fn |  |
| 6134 | `taskHasFailoverStep` | fn | 找出启用中、且带 account.failoverContinue 步骤的任务（不写死 id，用户改名换 id 也能用）。 |
| 6141 | `findLimitFailoverTask` | fn |  |
| 6145 | `runningLimitFailoverRun` | fn |  |
| 6149 | `waitLimitVerdict` | fn |  |
| 6174 | `runLimitFailoverCore` | fn |  |
| 6205 | `hits` | const |  |
| 6494 | `buildLimitFailoverPorts` | fn |  |
| 6579 | `limitFailoverDesktopLogDir` | fn |  |
| 6588 | `writeAccountSwitchDesktopLog` | fn | 写桌面日志。**任何情况下都不抛**：日志写不出来不能影响切号本身。 |
| 6602 | `limitFailoverNotify` | fn |  |
| 6610 | `readLimitReplyIdle` | fn |  |
| 6614 | `limitFailoverAccountByUid` | fn |  |
| 6620 | `limitFailoverPrimaryUid` | fn |  |
| 6628 | `limitFailoverBlockedUntil` | fn | 两处一旦口径分叉，「选备选账号」与「等主账号窗口」就会各按各的时间走。 |
| 6634 | `limitFailoverLiveRole` | fn | 当前账号相对这次切号计划的状态：target(还在续跑账号) / primary(已经回到主账号) / other / unknown |
| 6643 | `cancelLimitFailoverSwitchBack` | fn |  |
| 6656 | `limitFailoverPlanCancelled` | fn |  |
| 6660 | `finishLimitFailoverSwitchBack` | fn |  |
| 6683 | `waitLimitFailoverChunks` | fn | 分片等待：期间随时可被「新一轮切号 / 手动切号 / 取消」打断 |
| 6698 | `runLimitFailoverSwitchBack` | fn |  |
| 6699 | `isCancelled` | const |  |
| 6700 | `elapsedMs` | const |  |
| 6701 | `stopIfUnsafe` | const |  |
| 6821 | `scheduleLimitFailoverSwitchBack` | fn |  |
| 6856 | `handleLimitFailoverOutcome` | fn | 注意 skip 不算「触发」，不写日志也不排切回。 |
| 6918 | `idleSwitchbackBusy` | fn | 此刻是否「不该抢账号」：任何任务在跑、切号在飞、切回计划待执行都算 |
| 6928 | `readSessionActivity` | fn |  |
| 6933 | `idleSwitchbackPublicState` | fn |  |
| 6966 | `runIdleSwitchBack` | fn | 真正执行一次「闲置切回」。切之前把所有前置条件再确认一遍（等待期间世界可能已经变了）。 |
| 7044 | `idleSwitchbackTick` | fn |  |
| 7103 | `startIdleSwitchbackTicker` | fn |  |
| 7118 | `withAccountPrefTimeout` | fn |  |
| 7127 | `captureAccountPrefSyncSnapshot` | fn |  |
| 7169 | `applyAccountPrefSyncAfterSwitch` | fn |  |
| 7196 | `automationSwitchAccount` | fn |  |
| 7258 | `readAutomationTurnState` | fn | ⚠️ hydration 不算「在飞」：历史还在加载时切号是安全的（v1.3.16 的教训）。 |
| 7265 | `waitForAutomationReplySettle` | fn | 等「当前会话没有在生成的回合」，最长 maxMs。ok:false 表示等满预算仍在生成。 |
| 7283 | `automationSwitchAccountWithSync` | fn | 行为与改动前完全一致 —— 闸门只加在「切完号要跑 steps」这一条路径上。 |
| 7296 | `runSwitch` | const | 会把其它运行的 DOM/发送步骤一起堵死（withInput 是模块级共享闸门）。 |
| 7319 | `automationRestoreAccountDeferring` | fn | 而硬切会掐死在跑的定时任务；代价不对等。 |
| 7331 | `automationAccountSwitchGuarded` | fn |  |
| 7353 | `automationNotificationNamespace` | fn |  |
| 7359 | `startAutomationRun` | fn |  |
| 7375 | `isCancelled` | const |  |
| 7378 | `appendRunLog` | const |  |
| 7393 | `panelPrepare` | const |  |
| 7405 | `withInput` | const |  |
| 7422 | `unconfirmedSendError` | const | ⚠️ 语义对齐 daemon.js 里那条既有政策：Do not retry an unconfirmed send. |
| 7432 | `readSession` | const | 必须保持原语义，否则会波及后面的「发送是否被受理」判定）。 |
| 7440 | `sessionAction` | const |  |
| 7448 | `openedUid` | const |  |
| 7479 | `accountUid` | const |  |
| 7575 | `completionReport` | const |  |
| 7602 | `publicAccounts` | const |  |
| 7603 | `publicCurrent` | const |  |
| 7606 | `sessionActionWithReceipt` | const | 定时任务核验台账把它当成 success 的凭据存起来（不改任何发送行为，只是旁路记录）。 |
| 7681 | `resumeAutomationAfterNavigation` | fn |  |
| 7692 | `todayStr` | fn |  |
| 7694 | `z` | const |  |
| 7698 | `loadCheckinCache` | fn |  |
| 7705 | `saveCheckinCache` | fn |  |
| 7730 | `accountBackupSignature` | fn | 备份文件的「指纹」（mtime+size）：文件换了，落盘的那份刷新时间就不再可信。 |
| 7739 | `loadTokenRefreshState` | fn |  |
| 7750 | `saveTokenRefreshState` | fn |  |
| 7764 | `persistedTokenRefreshState` | fn | 只有「备份文件未变」时，落盘的那份刷新时间才可信（否则宁可当没刷过）。 |
| 7770 | `rememberTokenRefreshSuccess` | fn |  |
| 7787 | `listAccountsWithRuntimeTokenCache` | fn |  |
| 7814 | `persistRefreshedAccount` | fn |  |
| 7836 | `refreshAccountBackupToken` | fn | 账号备份刷新：同 uid 复用在途任务，读 → 刷 → 按原信封加密写回。 |
| 7847 | `refreshAccountBackupTokenExecute` | fn |  |
| 7918 | `refreshAllAccountTokensOnPanelOpen` | fn |  |
| 7920 | `task` | const |  |
| 7926 | `worker` | const |  |
| 7959 | `isDefiniteAuthRefreshError` | fn | 刷新失败是否属于「服务端明确拒绝凭据」；网络/本地异常仅告警，不阻断切号。 |
| 7970 | `precheckTargetCredentialsBeforeSwitch` | fn |  |
| 7996 | `prepareLiveAuthBeforeSwitch` | fn | 切号前等在途刷新落盘，把当前实时登录态对齐备份，并预检目标账号凭据。 |
| 8015 | `dailyCheckin` | fn |  |
| 8064 | `claimDailyForUid` | fn |  |
| 8073 | `performAccountCheckin` | fn |  |
| 8121 | `injectWidget` | fn | 通过 CDP 把右下角组件注入到 WorkBuddy 渲染进程（幂等，可反复调用） |
| 8187 | `desc` | const |  |
| 8236 | `buildInjectScript` | fn |  |
| 8278 | `html` | fn |  |
| 8280 | `set` | method |  |
| 8283 | `set` | method |  |
| 8286 | `value` | method |  |
| 8337 | `waitForCdpReady` | fn | c. 都不成才把原始错误交出去，由 launcher 按自己的节奏继续重试。 |
| 8350 | `ideChannelMounted` | fn |  |
| 8357 | `injectWidgetManual` | fn |  |
| 8379 | `readCdpTargets` | fn |  |
| 8390 | `readLogTail` | fn |  |
| 8401 | `collectDiagnostics` | fn |  |
| 8426 | `writeDiagnosticsSnapshot` | fn |  |
| 8470 | `codeBuddyProfileOwnerIds` | fn | 认不出来的 owner 保留（可能是删掉的账号或旧安装留下的），宁可多算也不静默丢。 |
| 8480 | `codeBuddyForeignOwnerIds` | fn |  |
| 8491 | `assertCodeBuddySessionsIdle` | fn | 渲染层问不到。运行中的会话被改归属会丢正文，所以写入前必须先问一次。 |
| 8494 | `sessions` | const |  |
| 8500 | `sqliteRun` | fn |  |
| 8503 | `sqliteQuery` | fn |  |
| 8518 | `officialSlotOf` | fn | 本地时区槽位 `YYYY-MM-DDTHH:MM`（与 scheduled-send 的 localSlot 同格式）。 |
| 8519 | `pad` | const |  |
| 8536 | `readOfficialAutomations` | fn |  |
| 8547 | `items` | const |  |
| 8581 | `findOfficialSlotConflicts` | fn |  |
| 8610 | `sessionPayloadExists` | fn | 会话载荷确实存在，并逐级拒绝符号链接/普通文件后再创建缺失目录。 |
| 8629 | `createDirectoryNoFollow` | fn |  |
| 8652 | `repairMissingSessionWorkspaces` | fn |  |
| 8726 | `sessionRangeMs` | fn |  |
| 8737 | `isCopyableSessionEntry` | fn | 并跳过目标已是源的同 inode 硬链接（内容已物理同源），避免 fs.cp 抛 EINVAL 误记 failedFiles。 |
| 8758 | `copySessionFiles` | fn | workspace/sessions/<id>/ 产物目录留到第二阶段单独复制，避免单条会话堵死整条串行队列。 |
| 8762 | `copyOne` | const |  |
| 8789 | `onlyCopyable` | const | 另外跳过已是同 inode 硬链接的目标文件（产物硬链接去重后的必然形态），防 fs.cp EINVAL。 |
| 8892 | `sessionBodyMtime` | fn |  |
| 8909 | `sessionContentMtime` | fn |  |
| 8913 | `visit` | const |  |
| 8947 | `directoryStats` | fn |  |
| 8976 | `measurePathBytes` | fn | 单条路径的体积：文件取 stat.size，目录递归求和。与 directoryStats 同口径（跳过符号链接）。 |
| 8987 | `sessionBucketPaths` | fn | 会话的全部本地路径，供体积统计与产物复制复用。 |
| 9013 | `sessionContentSize` | fn | 会话总体积 + 其中「产物目录」（workspace/sessions/<id>/）的体积。 |
| 9028 | `formatByteSize` | fn | 人类可读体积，用于日志与进度提示。 |
| 9039 | `autoCopySessionLabel` | fn | 会话展示名，用于进度条上「正在处理哪个会话」。 |
| 9059 | `sortAutoCopyPlanBySize` | fn |  |
| 9079 | `readCopyManifestCache` | fn |  |
| 9090 | `invalidateCopyManifestCache` | fn | 让缓存失效（写完清单后必须调，否则下一次排序还会拿到旧解析结果）。 |
| 9099 | `deriveCopyManifestFromCache` | fn |  |
| 9126 | `workspaceLinkMode` | fn | 读取 meta.autoCopy.workspaceLinkMode（'link' \| 'copy'），缺省为 link。 |
| 9137 | `detectWorkspaceLinkSupport` | fn | 一次性探测：当前卷是否支持硬链接。失败则本进程内永久回落复制。 |
| 9159 | `emptyWorkspaceCounters` | fn |  |
| 9167 | `transferWorkspaceTree` | fn |  |
| 9175 | `copyFileAt` | const |  |
| 9268 | `copySessionWorkspacePayload` | fn |  |
| 9290 | `outcome` | const |  |
| 9302 | `yieldAutoCopyToRenderer` | fn | reliable source of truth; choose the freshest on-disk snapshot first. |
| 9323 | `syncAutoCopyLineage` | fn | 不变量 I-1：全表 status='archived' 的行只允许属于主账号。 |
| 9457 | `changedSinceBaseline` | const | 若还让它拦在前面 return，内容判据永远走不到 —— 两条判据同时存在只会互相打架。 |
| 9481 | `forcedSource` | const | content 模式那两道闸门用的是另一个独立布尔 forcePinnedSource（见上）。 |
| 9493 | `trackPayload` | const |  |
| 9551 | `sleepMs` | const |  |
| 9662 | `autoCopyConflictSnapshot` | fn | 硬合会产出重复/错序的 tool_call 配对 —— 宁可让用户选一份，也不自动产出坏会话。 |
| 9708 | `listAutoCopyConflicts` | fn |  |
| 9721 | `dismissAutoCopyConflict` | fn | 只推进标尺、不碰会话内容 —— 这是「默认安全」的那一半：解掉自锁，数据一个字节都不动。 |
| 9735 | `preferAutoCopyConflict` | fn | 「以某个账号为准覆盖其余」——会丢数据，只在用户显式选择时调用。 |
| 9761 | `deleteSessionsCore` | fn | 删主账号的会话 → 向下级联，其他账号的同源副本一起删；删非主账号 → 只删本账号那一份。 |
| 9861 | `readNativeDeleteSweep` | fn |  |
| 9868 | `saveNativeDeleteSweep` | fn |  |
| 9881 | `pendingNativeDeletes` | fn | 水位线之后的待处理软删（只读，供进度展示与 sweep 使用） |
| 9888 | `sweepNativeSessionDeletes` | fn |  |
| 9960 | `readArchiveIsolation` | fn |  |
| 9967 | `saveArchiveIsolation` | fn |  |
| 9981 | `archiveIsolationEnabled` | fn |  |
| 9986 | `collectArchivedCopyState` | fn | 只读：全表 archived 活行 + 血缘登记索引（判定「这份副本在主账号那边还在不在」用） |
| 10002 | `members` | const |  |
| 10070 | `listArchivedCrossAccountCopies` | fn | 只读报告：主账号该留的 / 其他账号该清的 / 归类不明只上报的 |
| 10119 | `purgeLocalSessionCopyCore` | fn |  |
| 10151 | `purgeArchivedCrossAccountCopies` | fn |  |
| 10202 | `sweepArchivedCopies` | fn | 常驻拍子：只在「当前登录账号 ≠ 主账号」时删该账号名下的归档行（判定链见段首注释） |
| 10279 | `summarizeSessionImportErrors` | fn |  |
| 10289 | `archiveRelativePath` | fn |  |
| 10293 | `collectSessionArchiveFiles` | fn |  |
| 10296 | `collect` | const |  |
| 10336 | `ensureArchiveParentNoFollow` | fn |  |
| 10355 | `restoreSessionArchiveFiles` | fn |  |
| 10378 | `restoreStagedSessionArchiveFiles` | fn | from a JSON API payload or an unverified archive entry. |
| 10409 | `getSessionSyncCache` | fn |  |
| 10432 | `scheduleSessionSyncCacheSave` | fn | timer.unref() —— 缓存是尽力而为的，绝不允许它拖住 daemon 退出。 |
| 10448 | `isTaskSessionRecord` | fn |  |
| 10453 | `sqlPlaceholders` | fn |  |
| 10457 | `insertCopiedSession` | fn |  |
| 10487 | `createForkSession` | fn |  |
| 10527 | `prepareSessionExport` | fn |  |
| 10544 | `exportSessions` | fn |  |
| 10558 | `validImportedSessionUid` | fn |  |
| 10564 | `importSessions` | fn |  |
| 10568 | `importSessionArchives` | fn |  |
| 10616 | `adoptExistingCopyTarget` | fn |  |
| 10660 | `copySessionRecord` | fn |  |
| 10677 | `perform` | const |  |
| 10688 | `finishAutoDirty` | const |  |
| 10692 | `retain` | const |  |
| 10831 | `getSessionDirtyIndex` | fn |  |
| 10839 | `scheduleSessionDirtySave` | fn |  |
| 10856 | `markSessionDirty` | fn | 记一条脏标记；**只有真变化才置脏**（同一时刻的重复通知不写盘）。 |
| 10869 | `markSessionDirtyBaseline` | fn | renderer 建立基线（`body.ready`）。未建基线的账号一律 fail-open = 全当脏。 |
| 10874 | `clearSessionDirty` | fn | 清一条脏标记；`expectedAt` 不匹配就不清（**并发到来的新事件不许被旧的在飞清理抹掉**）。 |
| 10883 | `autoCopyDirtyFastpathEnabled` | fn | 批次 3 的开关：**默认关**（文件缺失 / 内容不是 {enabled:true} 都算关）。每次规划读一次。 |
| 10899 | `isAutoCopyRowCleanByDirty` | fn |  |
| 10904 | `lineageId` | const |  |
| 10913 | `buildAutoCopyPlan` | fn |  |
| 10996 | `isAutoCopyPausedError` | fn |  |
| 11003 | `beginRendererReloadPriority` | fn |  |
| 11018 | `hasPendingAutoCopyTo` | fn |  |
| 11027 | `pruneAutoCopyJobs` | fn |  |
| 11037 | `runAutoCopyQueue` | fn |  |
| 11070 | `autoCopyAfterAccountSwitch` | fn | 三个调用点统一走这里，别再各写一份（写散了必然漏）。 |
| 11137 | `enterSwitchFlowRunner` | fn | 进入一个切号流程；返回**幂等**的退出函数（重复调用不会把计数减成负）。 |
| 11166 | `setSwitchFlowPhase` | fn |  |
| 11172 | `terminal` | const |  |
| 11207 | `readSwitchFlowState` | fn | 读状态（惰性过期：终态留 TTL 供渲染层读到，过期即清）。 |
| 11219 | `requestSwitchFlowCancel` | fn | 「关闭弹窗」：置取消位 + 立刻请求中止复制（worker 在下个检查点收尾，不是硬停）。 |
| 11277 | `waitPreSyncSettled` | fn |  |
| 11331 | `preSyncBeforeSwitch` | fn |  |
| 11407 | `sids` | const |  |
| 11449 | `resolveSyncNowSources` | fn |  |
| 11450 | `all` | const |  |
| 11486 | `limitFailoverSyncWaitMs` | fn |  |
| 11521 | `openConversationById` | fn |  |
| 11545 | `fastExpr` | const |  |
| 11630 | `sidebarProbe` | const |  |
| 11800 | `prepareFailoverContinuation` | fn |  |
| 11806 | `degrade` | const |  |
| 11908 | `startAutoCopyJob` | fn |  |
| 11981 | `run` | const |  |
| 11989 | `finishPaused` | const | 任务（复制本身幂等：已完成的行按 mapping 判 skipped），重跑等于只搬剩下的。 |
| 12275 | `activeAutoCopyJob` | fn |  |
| 12288 | `publicAutoCopyJob` | fn |  |
| 12373 | `publicSpaceScanJob` | fn |  |
| 12397 | `buildSpaceScanResolvers` | fn |  |
| 12443 | `readSpaceScanCache` | fn | 读缓存：面板打开时先用旧结果秒出，再决定要不要重扫。 |
| 12455 | `startSpaceScanJob` | fn |  |
| 12545 | `isValidSessionId` | fn |  |
| 12554 | `matchedSessionIds` | fn |  |
| 12559 | `resolveManagedSessionTarget` | fn |  |
| 12572 | `isManagedDirectoryNoFollow` | fn |  |
| 12596 | `removeSessionAppCache` | fn | app/sessions.json 是共享窗口缓存，只移除所选会话的条目，不删除整个文件或 app 目录。 |
| 12630 | `deleteSessionFiles` | fn | tasks/<id>/、file-history/<id>/、artifact-index/<id>.json（全部按会话 id 精确删除，不可恢复） |
| 12636 | `delOne` | const |  |
| 12680 | `json` | fn |  |
| 12711 | `isAllowedApiOrigin` | fn |  |
| 12731 | `hasApiToken` | fn |  |
| 12738 | `isApiRequestAuthorized` | fn |  |
| 12748 | `isAllowedDevtoolsOrigin` | fn |  |
| 12788 | `readBody` | fn |  |
| 12793 | `ignoreLateError` | const |  |
| 12794 | `cleanup` | const |  |
| 12804 | `finish` | const |  |
| 12810 | `fail` | fn |  |
| 12816 | `onData` | fn |  |
| 12829 | `onEnd` | fn |  |
| 12840 | `onError` | fn |  |
| 12843 | `onIncomplete` | fn |  |
| 12875 | `workbuddySettingsPath` | fn |  |
| 12879 | `readWorkbuddySettings` | fn |  |
| 12889 | `ensureSettingsDirectory` | fn | 目录已存在（EEXIST 且确为目录）直接视为成功，避免把无害竞态误报成崩溃。 |
| 12905 | `settingsDirState` | fn | 上报纯状态布尔 + 脱敏后的原始错误消息，绝不携带用户主目录或凭据。 |
| 12922 | `writeWorkbuddySettings` | fn |  |
| 12928 | `buildAskRuleBlock` | fn |  |
| 12933 | `stripAskRule` | fn | 从 customPrompt 中移除 wbs 规则段（保留用户其它内容） |
| 12943 | `getAskModeState` | fn |  |
| 12945 | `customPrompt` | const |  |
| 12958 | `setAskMode` | fn |  |
| 12973 | `refreshAskModeIfEnabled` | fn | 启动时调用：如已启用决策弹窗，把旧的 ASK_MODE_RULE 替换为最新版本（用 ASK_MODE_TAG_START/END 精确识别） |
| 13015 | `buildZhReasoningBlock` | fn |  |
| 13020 | `stripZhReasoning` | fn | 从 customPrompt 中移除中文思考段（保留用户其它内容与决策弹窗段） |
| 13030 | `getZhReasoningState` | fn |  |
| 13032 | `customPrompt` | const |  |
| 13048 | `setZhReasoning` | fn |  |
| 13068 | `refreshZhReasoningIfEnabled` | fn | 启动时调用：如已启用中文思考，把旧的规则段替换为最新版本（用标记精确识别） |
| 13093 | `readNoDisturbState` | fn |  |
| 13096 | `state` | const |  |
| 13118 | `readNoDisturbApplied` | fn |  |
| 13122 | `hasAll` | const |  |
| 13137 | `removeListItems` | fn |  |
| 13143 | `ensureSandboxObj` | fn |  |
| 13152 | `applyNoDisturbSwitch` | fn |  |
| 13156 | `recordAndMerge` | const | 关闭：仅回滚「本次新增」，绝不删除用户原有项。 |
| 13162 | `rollback` | const |  |
| 13210 | `setNoDisturbSwitch` | fn | 读-改-写（整文件原子替换），并维护 wbs.noDisturb.state |
| 13225 | `noDisturbAudit` | fn |  |
| 13260 | `acAppConfigPath` | fn |  |
| 13263 | `readAppConfig` | fn |  |
| 13271 | `writeAppConfig` | fn | 原子写 app-config.json：目录自动创建、0644、临时文件 + rename，写后由调用方读回校验 |
| 13276 | `acBlock` | fn |  |
| 13283 | `stripACBlocks` | fn |  |
| 13289 | `applyACBlock` | fn | 开启=追加（幂等：先剥离再追加，最终只保留一个最新 v1 块）；关闭=剥离 |
| 13295 | `acCustomPromptPresent` | fn |  |
| 13300 | `readAutoContinueState` | fn |  |
| 13315 | `setAutoContinue` | fn | 开启：先写 app-config（指令块），再持久化开关状态；关闭：先删除指令块，再持久化关闭状态 |
| 13332 | `refreshAutoContinueIfEnabled` | fn | 启动时调用：开关开启但指令块缺失/被外部改写 → 补写最新 v1 块；失败仅记录脱敏错误 |
| 13346 | `acDispatchEnter` | fn | 且内容非空时 Slate 自动隐藏占位符（解决 execCommand 模拟输入导致的占位符重叠/事件不生效）。 |
| 13363 | `acSendCurrentInput` | fn | 通过 CDP 直接发送「当前输入框已有内容」：仅聚焦 + 真实 Enter（不写入任何文字） |
| 13383 | `sessBuild` | fn |  |
| 13391 | `readSessionState` | fn |  |
| 13393 | `ns` | const |  |
| 13394 | `st` | const |  |
| 13424 | `writeSessionState` | fn |  |
| 13426 | `prior` | const |  |
| 13435 | `setSessionSwitch` | fn |  |
| 13443 | `addQuickPhrase` | fn |  |
| 13455 | `updateQuickPhrase` | fn |  |
| 13465 | `deleteQuickPhrases` | fn |  |
| 13474 | `reorderQuickPhrases` | fn | 任一不满足直接抛错 ⇒ 面板刷新后重试，避免「顺序被半截写入」把短语弄丢。 |
| 13492 | `insertQuickPhraseIntoComposer` | fn | 「替换并发送」语义 —— 用户可以先插入再自己改，不会误发。 |
| 13500 | `normalizeQuickPhraseIds` | fn |  |
| 13512 | `exportQuickPhrases` | fn |  |
| 13528 | `importQuickPhrases` | fn |  |
| 13553 | `acSendPhrase` | fn | 通过 CDP 发送指定短语：聚焦 composer → 全选 → 真实输入短语 → 真实 Enter（replace 式发送，多行短语按段落插入） |
| 13562 | `selectAutomationModelById` | fn |  |
| 13575 | `confirmAutomationModel` | fn |  |
| 13583 | `restoreAutomationNewTaskPreference` | fn |  |
| 13591 | `automationAgentSurfaceExpression` | fn |  |
| 13593 | `visible` | fn |  |
| 13594 | `isNewTask` | fn |  |
| 13595 | `composerText` | fn |  |
| 13622 | `readAutomationAgentSurface` | fn |  |
| 13630 | `ensureAutomationNewTask` | fn |  |
| 13690 | `openNewAutomationAgentTask` | fn |  |
| 13709 | `checkIdentityOnConnect` | fn |  |
| 13723 | `currentAccountWithPageCheck` | fn | 本地唯一配置决定面板当前项。页面只做交叉检查，不能把本地结果算作页面核实成功。 |
| 13725 | `switching` | const |  |
| 13729 | `finish` | fn |  |
| 13788 | `memoryAuditAccount` | fn | 体检只传递已确认的账号标识及来源，不向报告传递账号资料。 |
| 13796 | `memoryAuditAccount` | fn |  |
| 13804 | `currentAccount` | fn |  |
| 13810 | `a` | const |  |
| 13839 | `readAccountHealth` | fn |  |
| 13847 | `writeAccountHealth` | fn |  |
| 13863 | `recordAccountHealth` | fn |  |
| 13889 | `clearFailedCheckinCache` | fn |  |
| 13910 | `recoverAccountHealthAfterReauth` | fn |  |
| 13938 | `healthCheckinRecord` | fn |  |
| 13947 | `healthCheckinCache` | fn | 同上，但一次性过滤整张签到缓存（供 /api/accounts 复用同一份口径）。 |
| 13963 | `mergeLiveHealth` | fn |  |
| 13983 | `accountHealthRecords` | fn | 它只保留「今天签到成功」的记录，签到失败的 401 会被投影成 null，健康判据就断了。 |
| 13992 | `accountHealthBadges` | fn | 返回 `{ uid: 健康视图 }`。statusOnly=true 时去掉 uid 明细，只给状态接口用。 |
| 14009 | `groupAccountHealth` | fn | 按 state 分组 + 计数（`/api/account-health` 与面板概览用）。 |
| 14028 | `accountHealthSummary` | fn | 把健康视图投影成 /api/status 要的紧凑形状（**不带 uid 明细**）。 |
| 14044 | `sweepAccountHealth` | fn |  |
| 14063 | `buildFailoverHealthFilter` | fn |  |
| 14091 | `accountHealthUidOf` | fn | A8 端点的入参校验（与其他路由同一条 uid 口径）。 |
| 14101 | `accountHealthEcho` | fn |  |
| 14114 | `accountBackupFile` | fn |  |
| 14146 | `gatewayStatus` | fn |  |
| 14154 | `accountPool` | const | missing = 本仓有但池里没有（用户加的账号没进池）；stale = 池里有但本仓已删。 |
| 14200 | `gatewayCollectAccounts` | fn | 读本仓已登录的账号并解密（**复用 lib.js 的 [wd-compat] 解密器**，不另写一份帧格式）。 |
| 14209 | `auth` | const |  |
| 14210 | `account` | const |  |
| 14241 | `gatewaySyncAccounts` | fn |  |
| 14258 | `key` | const | 只在真的变了才写盘：本函数挂在每次账号备份之后，高频调用，无变化时不该碰磁盘。 |
| 14266 | `uidOf` | const |  |
| 14281 | `gatewaySyncAccountsQuiet` | fn | 同步后需要时给面板/日志一句话（安静版：只在真有变化时返回字符串）。 |
| 14296 | `gatewayProbeHealth` | fn | 探活（/healthz 免鉴权）。null = 不可达。 |
| 14315 | `gatewayFetchModels` | fn |  |
| 14347 | `sameGatewayOrigin` | fn |  |
| 14360 | `findGatewayModelEntry` | fn |  |
| 14372 | `readWorkbuddyModels` | fn |  |
| 14385 | `gatewayModelsOverview` | fn |  |
| 14423 | `by` | const |  |
| 14433 | `gatewayInstall` | fn | 下载 → SHA-256 校验 → 解压 → 凭证桥 → 生成 config。任一环节失败都不留半成品可用状态。 |
| 14435 | `task` | const |  |
| 14579 | `gatewayReadEnabled` | fn | 「用户是否启用」是 WorkDaddy 侧意图，与「装没装」分开记（沿用免打扰开关的记法）。 |
| 14586 | `gatewaySetEnabled` | fn |  |
| 14599 | `gatewayStart` | fn | 启动网关子进程（stdio 用 ['ignore','pipe','pipe']：本环境给子进程建 stdin 管道会 EBUSY）。 |
| 14633 | `gatewayStop` | fn |  |
| 14660 | `gatewayHealthSnapshot` | fn |  |
| 14671 | `normalizeGatewayHealth` | fn | 把 /healthz 原始结果规范成面板要用的形状。 |
| 14687 | `gatewayPoolSnapshot` | fn |  |
| 14689 | `accounts` | const |  |
| 14691 | `tu` | const |  |
| 14713 | `realmTotals` | const |  |
| 14727 | `gatewayFetchJson` | fn | 带鉴权地打网关自己的 HTTP 接口（本仓持有 api_key，前端不必知道它）。 |
| 14752 | `gatewayFindPidByPort` | fn |  |
| 14767 | `gatewayLogTail` | fn | 读网关日志尾部（面板排障用；只读最后 N 行，不整份加载）。 |
| 14789 | `refreshGatewayIfEnabled` | fn |  |
| 14828 | `tunnelPaths` | fn |  |
| 14838 | `tunnelReadEnabled` | fn |  |
| 14845 | `tunnelSetEnabled` | fn |  |
| 14855 | `tunnelConfigInfo` | fn | 从 frpc.toml 取 admin API 口子与远端映射（配置是用户可改的，所以每次都读盘，不缓存）。 |
| 14859 | `num` | const |  |
| 14860 | `str` | const |  |
| 14876 | `tunnelProbe` | fn |  |
| 14910 | `tunnelStatus` | fn |  |
| 14917 | `proxies` | const |  |
| 14941 | `tunnelStart` | fn | 启动隧道子进程（stdio 用 ['ignore','pipe','pipe']：本环境给子进程建 stdin 管道会 EBUSY）。 |
| 14983 | `tunnelScheduleRestart` | fn | 退避重拉：3s 起，每次 ×1.6，封顶 60s；连续 20 次仍失败就停手等人工。 |
| 15008 | `tunnelStop` | fn |  |
| 15038 | `tunnelLogTail` | fn | 读隧道日志尾部（面板排障用）。 |
| 15058 | `refreshTunnelIfEnabled` | fn | 启动时：用户启用过就自动拉起（与网关 autoStart 同模式；未安装则静默跳过）。 |
| 15095 | `stashDir` | fn | ================= 暂存提示词（stash）辅助 ================= |
| 15100 | `safeKey` | fn | 与 /api/stash 写入时相同的 key 生成规则：safe(uid) + '__' + safe(conversationId) |
| 15105 | `listStashRecords` | fn | 扫描 stash 目录，返回全部暂存记录（按 savedAt 倒序）及 uid -> nickname 映射 |
| 15132 | `stashFilePath` | fn | key 文件名校验：替换非法字符但不截断（key 本身由 safe() 逐段限制长度，可能超过 80 字符） |
| 15138 | `stashRecordByKey` | fn |  |
| 15145 | `fetchConvNames` | fn | 通过 CDP 抓取侧边栏会话列表，返回 conversationId -> 会话名 映射（用于筛选下拉展示会话名而非 id） |
| 15173 | `deleteStashRecord` | fn | 删除单条暂存记录（删文件 + 同步 stash-index.json） |
| 15196 | `buildBusyExpr` | fn |  |
| 15207 | `visibleIn` | fn | 误判空闲会在回复中输入，正文/图片回填容易失败，这是原设计刻意保守的原因。 |
| 15234 | `waitAiIdle` | fn | 等待 AI 空闲；超时返回 false |
| 15245 | `busy` | const |  |
| 15276 | `resolveUsageBoardPython` | fn | 解析可用的 python：环境变量 → 托管 venv → 托管 base（版本目录）→ PATH 兜底。 |
| 15298 | `latestUsageBoardHtml` | fn | usage-board 目录里最新一份看板 HTML 文件名；没有则返回 null。 |
| 15309 | `latestUsageUnifiedHtml` | fn | 统一用量看板的产物：unified-board-<stamp>.html。 |
| 15323 | `creditUsageQuery` | fn |  |
| 15331 | `readUsageStatusJson` | fn |  |
| 15336 | `runUsageStatusExtractor` | fn | 跑一次第三方抽取器（只为补充指标）。失败/超时都只返回 ok:false，绝不抛。 |
| 15342 | `done` | const |  |
| 15364 | `builtinAssetsDir` | fn |  |
| 15380 | `builtinWallpaperSource` | fn |  |
| 15389 | `initBuiltinAssets` | fn |  |
| 15624 | `listThemes` | fn | 主题列表（内置 + 用户自定义；自定义文件与内置同名时以文件为准，不重复列出） |
| 15651 | `getTheme` | fn | 取主题完整定义（含 colors）。优先读 themes/ 目录的自定义文件（可覆盖内置同名主题），否则回退内置 |
| 15684 | `releaseThemeByCdp` | fn | 原生外观归 WorkBuddy 管理。切号不迁移偏好；重连只恢复已开启的插件样式。 |
| 15690 | `restoreSavedTheme` | fn |  |
| 15726 | `loadThemePatches` | fn |  |
| 15742 | `themeExtrasCss` | fn | 主题附加样式：从 theme-patches.js 热加载，不硬编码在此 |
| 15754 | `loadThemeVars` | fn |  |
| 15770 | `themeVarsCss` | fn | 生成变量别名 CSS：isDark 时 darkOnly 条目加 html[data-theme="dark"] 前缀；浅色主题跳过 darkOnly 条目 |
| 15774 | `declOf` | const |  |
| 15785 | `lead` | const |  |
| 15793 | `readBackgroundBlur` | fn |  |
| 15805 | `themeMetaFile` | fn | 主题元数据文件位置：兼容 themes/<id>.json 与 themes/<id>/theme.json。 |
| 15814 | `streamVideoBodyToFile` | fn | 流式落盘视频上传，保留文件头用于格式嗅探。 |
| 15818 | `finish` | const |  |
| 15851 | `applyVideoWallpaperByCdp` | fn | 把视频层装入渲染进程；key 未变时复用已加载的 blob。 |
| 15875 | `disposeVideoWallpaperByCdp` | fn | 摘掉视频层（切回图片壁纸 / 移除视频 / 关闭接管）。 |
| 15887 | `writeThemeVideoMeta` | fn |  |
| 15896 | `handleThemeVideoUpload` | fn |  |
| 15934 | `handleThemeVideoDelete` | fn |  |
| 15953 | `applyThemeByCdp` | fn |  |
| 15962 | `colors` | const |  |
| 16079 | `captureView` | fn |  |
| 16081 | `field` | fn |  |
| 16084 | `attr` | fn |  |
| 16198 | `clearComposerByCdp` | fn |  |
| 16251 | `fnv1a32` | fn |  |
| 16268 | `composerDraftHash` | fn |  |
| 16285 | `composerDraftExpr` | fn |  |
| 16321 | `codeBuddySubmitExpr` | fn |  |
| 16350 | `composerDraftConsumed` | fn |  |
| 16381 | `composerSendExpr` | const |  |
| 16385 | `fiberOf` | fn |  |
| 16393 | `isStore` | fn |  |
| 16450 | `sendStashToComposer` | fn |  |
| 16456 | `guardedSend` | const |  |
| 16459 | `allItems` | const |  |
| 16468 | `s` | const |  |
| 16621 | `countBlocks` | const |  |
| 16631 | `pasteAndVerify` | const | 通用「合成 paste 后轮询验证 contentblock 增加」 |
| 16677 | `name` | const |  |
| 16693 | `disp` | const |  |
| 16725 | `visible` | fn |  |
| 16798 | `probeSendButton` | const | React may need more than one frame to enable the official send button. |
| 16812 | `readDraft` | const |  |
| 16820 | `draftConsumed` | const |  |
| 16823 | `awaitDraftConsumed` | const | 点击 / 接口调用之后统一的「草稿被吃掉了吗」等待（两条路径共用同一个判据）。 |
| 16934 | `fetchResource` | fn |  |
| 16968 | `data` | const |  |
| 16971 | `accounts` | const |  |
| 17003 | `fetchEnterpriseResource` | fn |  |
| 17049 | `robustFetchEnterpriseResource` | fn |  |
| 17072 | `resolveEnterpriseId` | fn |  |
| 17100 | `retryDelay` | const |  |
| 17104 | `robustFetchResource` | fn | 重试耗尽仍失败才抛出，由上层按现有错误路径处理。 |
| 17137 | `fetchCredits` | fn |  |
| 17196 | `refreshCreditRotationAccounts` | fn |  |
| 17223 | `rememberCreditRotation` | fn |  |
| 17235 | `cachedCreditRotationAccounts` | fn |  |
| 17247 | `listDailyUsage` | fn |  |
| 17253 | `syncCurrentCreditUsage` | fn |  |
| 17256 | `task` | const |  |
| 17302 | `exportSecretKey` | fn |  |
| 17306 | `decryptLegacyExport` | fn |  |
| 17324 | `activateAccountForGrowth` | fn |  |
| 17360 | `handleApiRoute` | fn |  |
| 17731 | `currentHealth` | const |  |
| 17836 | `owned` | const |  |
| 17873 | `owned` | const |  |
| 18601 | `buildContextTiers` | const | 面板自己的 6 档预设不受影响（那是我们自己的下拉，不读这个数组）。 |
| 18823 | `uid` | const |  |
| 18891 | `d` | const |  |
| 18965 | `html` | const |  |
| 19069 | `runtimeScriptCompat` | fn |  |
| 19071 | `read` | const |  |
| 19373 | `uid` | const |  |
| 19527 | `dayOf` | const | 积分窗口与 token 窗口取同一个区间：分子分母同区间，否则 credit/1k 会被拉偏。 |
| 19585 | `finish` | const |  |
| 19662 | `pad` | const |  |
| 19670 | `prune` | const |  |
| 19771 | `active` | const |  |
| 19772 | `changed` | const |  |
| 19860 | `worker` | const |  |
| 19897 | `uid` | const |  |
| 20564 | `probeModelEndpoint` | fn | 2xx/3xx/401/403/400/405 视为端点真实命中并立即返回；404/5xx/网络错误则继续尝试下一个候选。 |
| 20928 | `run` | const |  |
| 21179 | `targetUid` | const |  |
| 21208 | `targetUid` | const |  |
| 21559 | `id` | const |  |
| 21848 | `uid` | const |  |
| 21849 | `conv` | const |  |
| 21850 | `safe` | const |  |
| 21856 | `items` | const |  |
| 21919 | `key` | const |  |
| 21932 | `key` | const |  |
| 21947 | `key` | const |  |
| 22004 | `uid` | const |  |
| 22259 | `handleApi` | fn |  |
| 22260 | `failure` | const |  |
| 22291 | `stopCaffeinate` | fn |  |
| 22311 | `stopUserActivity` | fn | 停止防锁屏：清除续期定时器并杀掉 -u 进程（UserIsActive 断言随之释放） |
| 22319 | `startUserActivityLoop` | fn | 无需辅助功能权限（-u 走系统 IOKit 用户活动断言）。 |
| 22322 | `tick` | const |  |
| 22334 | `startCaffeinate` | fn |  |
| 22365 | `applySleepMode` | fn |  |
| 22394 | `sleepNow` | fn |  |
| 22415 | `restoreSleepMode` | fn |  |
| 22426 | `startServer` | fn |  |
| 22611 | `cleanup` | const |  |
| 22628 | `tryListen` | const |  |
| 22728 | `cleanupClientTmpOnce` | fn | 上游没有回收机制 ⇒ 这里启动跑一次 + 每 24h 一次，只删超过 7 天的条目。 |
| 22785 | `runAutomationSchedules` | fn |  |

## scripts/inject.js  （27593 行 / 1155 个函数）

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
| 8418 | `note` | fn |  |
| 8419 | `close` | fn |  |
| 8425 | `paintGlobal` | fn |  |
| 8455 | `refresh` | fn |  |
| 8521 | `openAccountOrderModal` | fn |  |
| 8548 | `close` | fn |  |
| 8553 | `drawRows` | fn |  |
| 8562 | `move` | fn |  |
| 8568 | `syncMode` | fn |  |
| 8647 | `setupCreditSummary` | fn |  |
| 8657 | `hide` | fn |  |
| 8662 | `deferHide` | fn |  |
| 8663 | `show` | fn |  |
| 8722 | `openOfficialGrowthCenter` | fn |  |
| 8728 | `confirmCurrentGrowthAccount` | fn |  |
| 8739 | `setupAccountNotePopover` | fn |  |
| 8756 | `trigger` | fn |  |
| 8757 | `dirty` | fn |  |
| 8758 | `update` | fn |  |
| 8765 | `hide` | fn |  |
| 8780 | `position` | fn |  |
| 8792 | `show` | fn |  |
| 8813 | `deferHide` | fn |  |
| 8821 | `submit` | fn |  |
| 8893 | `setupDailyProgressPopover` | fn |  |
| 8900 | `findRing` | fn |  |
| 8908 | `hide` | fn |  |
| 8918 | `deferHide` | fn |  |
| 8928 | `show` | fn |  |
| 8946 | `updateDailyTravelCountdowns` | fn |  |
| 9055 | `setupModelRateLimitPopover` | fn |  |
| 9062 | `findBadge` | fn |  |
| 9070 | `hide` | fn |  |
| 9083 | `deferHide` | fn |  |
| 9093 | `show` | fn |  |
| 9105 | `showSummary` | fn |  |
| 9188 | `closeSecureTransferModal` | fn |  |
| 9192 | `openSecureTransferModal` | fn |  |
| 9231 | `selectedIds` | fn |  |
| 9232 | `syncSelection` | fn |  |
| 9352 | `downloadTransfer` | fn |  |
| 9369 | `readTransferFile` | fn |  |
| 9378 | `copyPlainText` | fn |  |
| 9398 | `onExportAccounts` | fn | 导出账号：密码必填，daemon 使用随机 salt 加密后触发浏览器下载。 |
| 9414 | `onConfirm` | method |  |
| 9427 | `onImportFile` | fn | 导入账号：读文件后输入密码；空密码仅对历史 workdaddy 格式有效。 |
| 9451 | `openAccountImportChoice` | fn |  |
| 9471 | `sync` | fn |  |
| 9493 | `formatTokenCount` | fn |  |
| 9502 | `usageTrendChartHtml` | fn |  |
| 9510 | `usageTrendColors` | fn |  |
| 9517 | `resolveUsageColor` | fn |  |
| 9530 | `usagePieData` | fn |  |
| 9545 | `usagePieHtml` | fn |  |
| 9550 | `percent` | fn |  |
| 9551 | `description` | fn |  |
| 9552 | `legendRow` | fn |  |
| 9579 | `wireUsagePies` | fn |  |
| 9583 | `clear` | fn |  |
| 9588 | `preview` | fn |  |
| 9617 | `usageTrendGroups` | fn |  |
| 9639 | `renderUsageBreakdown` | fn |  |
| 9689 | `renderUsageTrendChart` | fn |  |
| 9761 | `hideTooltip` | fn |  |
| 9762 | `showTooltip` | fn |  |
| 9803 | `usageTimeSegmentHtml` | fn |  |
| 9811 | `onTokenStats` | fn |  |
| 9833 | `closeStats` | fn |  |
| 9862 | `usageDays` | fn |  |
| 9879 | `renderCredits` | fn |  |
| 9913 | `setCreditBusy` | fn |  |
| 9920 | `creditQueryFailed` | fn |  |
| 9927 | `showCreditJob` | fn |  |
| 9947 | `pollCreditJob` | fn |  |
| 9960 | `loadCredits` | fn |  |
| 10010 | `load` | fn | 就失去了入口 ⇒ 死代码里的副本永远看不到，只会与真实现漂移，故摘掉。 |
| 10067 | `shellIcon` | fn | including late-mounted extensions. No duplicate IDs or alternate routing. |
| 10071 | `mountPanelShell` | fn |  |
| 10092 | `label` | fn |  |
| 10096 | `caption` | fn |  |
| 10103 | `dismiss` | fn |  |
| 10108 | `sync` | fn |  |
| 10146 | `outside` | fn |  |
| 10156 | `closeTaskLayers` | fn |  |
| 10160 | `bindPanelLayer` | fn |  |
| 10172 | `onKey` | fn |  |
| 10186 | `release` | fn |  |
| 10199 | `setDecisionTone` | fn |  |
| 10212 | `decisionError` | fn |  |
| 10233 | `perfTableHtml` | fn |  |
| 10271 | `onThinkingPerf` | fn |  |
| 10293 | `closePerf` | fn |  |
| 10307 | `load` | fn | 首屏慢（要扫 traces，首次 3–8 秒）⇒ 先渲染骨架再异步填表，绝不阻塞面板。 |
| 10341 | `wbsIsDarkTheme` | fn | 三维筛选（日期 × 账号 × 模型）与全部图表都在 HTML 内完成（数据内嵌 ⇒ 切筛选零延迟、断网可用）。 |
| 10353 | `onUsageBoard` | fn |  |
| 10386 | `boardUrl` | fn |  |
| 10390 | `closeBoard` | fn |  |
| 10404 | `showOverlay` | fn |  |
| 10405 | `hideOverlay` | fn |  |
| 10406 | `syncSrcBtn` | fn |  |
| 10407 | `loadBoard` | fn |  |
| 10420 | `fmtBoardTime` | fn |  |
| 10423 | `p2` | fn |  |
| 10426 | `generateBoard` | fn |  |
| 10466 | `panelText` | fn |  |
| 10467 | `updatePanelLabels` | fn |  |
| 10476 | `setQuickView` | fn |  |
| 10523 | `rememberTab` | fn |  |
| 10526 | `readPanelTab` | fn |  |
| 10538 | `restorePanelTab` | fn |  |
| 10564 | `selfRepairTipSeen` | fn |  |
| 10567 | `writeSelfRepairTipSeen` | fn |  |
| 10570 | `setSelfRepairTabDot` | fn |  |
| 10574 | `dismissSelfRepairScriptTip` | fn |  |
| 10577 | `checkSelfRepairTipInit` | fn |  |
| 10590 | `checkSelfRepairTabVisit` | fn |  |
| 10603 | `switchTab` | fn |  |
| 10669 | `buildAutomationPane` | fn |  |
| 10673 | `defaultTask` | fn |  |
| 10676 | `triggerBadgesHtml` | fn |  |
| 10696 | `autoSyncSuffix` | fn | 纯数字 + 斜杠语言无关、不需要入典；但必须**拼在整句 label 之后**，否则短词条会把句子撕开。 |
| 10705 | `autoProtocolLabel` | fn |  |
| 10709 | `taskStatusLabel` | fn |  |
| 10721 | `lastRunLabel` | fn |  |
| 10727 | `runFor` | fn |  |
| 10728 | `selectedIds` | fn |  |
| 10732 | `matchesTask` | fn |  |
| 10740 | `taskFlag` | fn |  |
| 10748 | `selectableTasks` | fn |  |
| 10751 | `allSelected` | fn |  |
| 10752 | `syncBatchControls` | fn |  |
| 10760 | `render` | fn |  |
| 10836 | `load` | fn |  |
| 10839 | `renderExamples` | fn |  |
| 10853 | `loadAgentInfo` | fn |  |
| 10859 | `fuzzyTaskName` | fn |  |
| 10870 | `discoverySourceLabel` | fn |  |
| 10873 | `renderAutomationDiscovery` | fn |  |
| 10918 | `showAutomationDiscoveryGuide` | fn |  |
| 10928 | `showAutomationDiscovery` | fn |  |
| 10966 | `loadAutomationDiscovery` | fn |  |
| 10980 | `exampleById` | fn |  |
| 10983 | `generateAgentTask` | fn |  |
| 11001 | `finishSafetyReview` | fn |  |
| 11010 | `pollSafetyReview` | fn |  |
| 11025 | `startSafetyReview` | fn |  |
| 11036 | `closePanelModal` | fn |  |
| 11042 | `mountTaskLayer` | fn |  |
| 11046 | `close` | fn |  |
| 11051 | `showAutomationConfirm` | fn |  |
| 11075 | `showAutomationLogs` | fn |  |
| 11113 | `showEditor` | fn |  |
| 11139 | `syncScheduleFields` | fn |  |
| 11155 | `hideEditor` | fn |  |
| 11156 | `saveEditor` | fn |  |
| 11200 | `isScheduledSendTaskUI` | fn |  |
| 11203 | `schedPad2` | fn |  |
| 11204 | `schedLocalSlot` | fn |  |
| 11207 | `schedDefaultOnceAt` | fn |  |
| 11213 | `schedWhenLabel` | fn |  |
| 11224 | `schedConversationLabel` | fn |  |
| 11235 | `schedRequestFromTask` | fn | 任务被复制或改名后，meta.request 里的旧值不能回写到原任务。 |
| 11245 | `hideScheduledSend` | fn |  |
| 11247 | `showScheduledSend` | fn |  |
| 11305 | `whenValue` | fn |  |
| 11313 | `currentRequest` | fn |  |
| 11328 | `syncSummary` | fn |  |
| 11334 | `syncWhen` | fn |  |
| 11341 | `setTarget` | fn |  |
| 11354 | `fitConversationList` | fn | 行数按选项数取 2~6，选项少时不留一堆空行。 |
| 11369 | `renderConversations` | fn |  |
| 11383 | `loadConversations` | fn |  |
| 11404 | `saveScheduledSend` | fn |  |
| 11480 | `mountAutomationModal` | fn |  |
| 11505 | `showCapabilities` | fn |  |
| 11515 | `showExamples` | fn |  |
| 11524 | `syncDraft` | fn |  |
| 11536 | `showSelfRepairDialog` | fn |  |
| 11553 | `doCopy` | fn |  |
| 11594 | `exportAutomationTasks` | fn |  |
| 11603 | `importIssueLabel` | fn |  |
| 11613 | `showTaskImport` | fn |  |
| 11629 | `selected` | fn |  |
| 11630 | `syncSelection` | fn |  |
| 11647 | `readAutomationImport` | fn |  |
| 11662 | `startPicker` | fn |  |
| 11681 | `filterTasks` | fn |  |
| 11725 | `wbsOfficialEsc` | fn |  |
| 11731 | `wbsOfficialCardHTML` | fn |  |
| 11755 | `wbsOfficialEmpty` | fn |  |
| 11759 | `wbsLoadOfficial` | fn |  |
| 11889 | `showSelfRepairIntroBanner` | fn |  |
| 11901 | `closeBanner` | fn |  |
| 11915 | `isTaskSessionRecordUI` | fn |  |
| 11920 | `canonicalWorkspaceUI` | fn |  |
| 11937 | `sessionCopyAccountLabel` | fn |  |
| 11943 | `renderSessionCopyProgress` | fn |  |
| 11974 | `scheduleSessionCopyProgressPoll` | fn |  |
| 11978 | `pollActiveSessionCopyJob` | fn |  |
| 11997 | `fmtCostInt` | fn |  |
| 11999 | `renderSessionCostCard` | fn |  |
| 12028 | `metric` | fn |  |
| 12049 | `copyCurrentConversation` | fn | 取会话控制器复用本地既有 acFindConversationController（与成本卡同一个「当前会话」口径）。 |
| 12075 | `refreshSessionCost` | fn |  |
| 12112 | `settleCostFetch` | fn |  |
| 12124 | `startSessionCostPolling` | fn |  |
| 12133 | `stopSessionCostPolling` | fn |  |
| 12140 | `buildSessionsPane` | fn |  |
| 12274 | `renderSessionExport` | fn |  |
| 12296 | `renderExportReadFailure` | fn | 有限重试后给出明确出口：重试（重新轮询）/ 放弃（清空进度卡，恢复导出按钮）。 |
| 12311 | `pollSessionExport` | fn |  |
| 12340 | `cloudEls` | fn |  |
| 12352 | `cloudAccountName` | fn |  |
| 12360 | `renderCloudCard` | fn |  |
| 12411 | `checkCloudGhosts` | fn |  |
| 12433 | `runCloudPurge` | fn |  |
| 12462 | `wireCloudCard` | fn |  |
| 12482 | `loadSessionAccounts` | fn | 加载账号下拉（当前账号 + 全部备份账号 + 全部账号） |
| 12515 | `sessSizeFiltered` | fn | 账号总量是**全量口径**，跟筛选无关，所以它只认 sessionsState.totalBytes。 |
| 12530 | `sessMetaText` | fn | A10：每行「时间 · 体积」。体积读不出来的行**不显示**（不写成 0 B 冒充）。 |
| 12538 | `canRefreshSessions` | fn | 有勾选、在批量模式、有弹窗打开、或页面不可见时，一律不做静默刷新。 |
| 12547 | `refreshSessionsSilently` | fn |  |
| 12552 | `clearSessionResults` | fn | 搜索和体积筛选只能从当前账号、当前时间范围派生。切换范围时立即撤下旧行。 |
| 12563 | `loadSessions` | fn |  |
| 12627 | `renderSessions` | fn | 按空间分组渲染：每个空间最多显示 INIT 条 + 展开按钮（每次 +STEP）。 |
| 12645 | `canEditAutoCopy` | fn |  |
| 12649 | `sessSyncButton` | fn | 闭包外的变量在切片里不可见，用外部常量会挂。 |
| 12653 | `autoCopyButton` | fn |  |
| 12739 | `activeAutoCopyCount` | fn |  |
| 12745 | `updateSessFilterSummary` | fn |  |
| 12776 | `updateSessionSummary` | fn |  |
| 12795 | `updateAutoCopyAllButton` | fn |  |
| 12804 | `toggleAutoCopyAll` | fn |  |
| 12830 | `autoCopyRuleCounts` | fn |  |
| 12837 | `updateSessionGuideBar` | fn |  |
| 12900 | `runAutoCopySeq` | fn |  |
| 12903 | `openAutoCopyGuideConfirm` | fn |  |
| 12934 | `bindSessionAutoCopyGuide` | fn |  |
| 12992 | `shortWs` | fn |  |
| 12997 | `bindSessEvents` | fn | 会话列表内事件委托 |
| 13057 | `toggleAutoCopyRule` | fn |  |
| 13097 | `updateAutoCopyButtons` | fn |  |
| 13133 | `updateSessCount` | fn |  |
| 13152 | `syncCheckAllBtn` | fn | 全选按钮：根据当前是否全选切换图标（勾选框 空/勾选 两种状态）与文案 |
| 13161 | `fmtHumanTime` | fn | 人性化时间：刚刚 / x 分钟前 / x 小时前 / 昨天 / x 天前 / 日期 |
| 13181 | `setSessBatchBar` | fn | 关闭时恢复。批量按钮行与筛选行共用 toolbar，不再另起一行。 |
| 13200 | `wireSessionsPane` | fn |  |
| 13203 | `setSyncFilter` | fn |  |
| 13214 | `filterSessions` | fn |  |
| 13509 | `openCopyModal` | fn | 复制弹窗：选目标账号（复制，非迁移——原会话保留） |
| 13572 | `openAutoCopyConflictModal` | fn | 硬合会产出重复/错序的 tool_call 配对 —— 宁可让用户选一份，也不自动产出坏会话。 |
| 13686 | `openSyncNowModal` | fn | 不切号、不刷新页面；复用后端同一个任务队列，因此进度条 / 暂停 / 继续 三个能力天然连通。 |
| 13727 | `syncForceUi` | fn | 前端先拦一次，与服务端 resolveSyncNowSources 的拦截同源 —— 别等 400 回来才说。 |
| 13777 | `pauseAutoCopy` | fn | 所以这里先提示，下一轮轮询就会拿到 paused 状态。 |
| 13795 | `resumeAutoCopy` | fn | 复制本身幂等（已完成的行按 mapping 判 skipped），重跑等于只搬剩下的。 |
| 13819 | `openDeleteModal` | fn | 否则界面说的和后端删的可能不是一回事。 |
| 13907 | `selectedSessIds` | fn |  |
| 13910 | `showSessModal` | fn |  |
| 13934 | `sessionReadFailed` | fn |  |
| 13942 | `sessionAccountLabel` | fn |  |
| 13949 | `modelMatches` | fn |  |
| 13955 | `modelHost` | fn |  |
| 13958 | `modelVisibleIds` | fn |  |
| 13961 | `resetModelFilter` | fn |  |
| 13967 | `buildModelsPane` | fn |  |
| 13999 | `maskModelKey` | fn | 前端脱敏：与后端 maskApiKey 一致。cell 列表展示短脱敏串，title 同样脱敏；编辑弹窗用明文原值 |
| 14006 | `modelDetailsHtml` | fn |  |
| 14019 | `modelReplacesExisting` | fn |  |
| 14023 | `modelRowHtml` | fn |  |
| 14057 | `loadModels` | fn |  |
| 14081 | `updateModelCounts` | fn |  |
| 14096 | `renderModels` | fn |  |
| 14156 | `updateModelBatchState` | fn |  |
| 14171 | `closeModelOverlays` | fn |  |
| 14178 | `showModelDialog` | fn |  |
| 14208 | `showModelConfirm` | fn |  |
| 14237 | `closeThirdPartyMenu` | fn |  |
| 14243 | `openThirdPartyModels` | fn |  |
| 14368 | `wireModelsPane` | fn |  |
| 14372 | `filterModels` | fn |  |
| 14556 | `findModelBackup` | fn |  |
| 14563 | `openModelEdit` | fn |  |
| 14628 | `gwCtxLabel` | fn |  |
| 14639 | `gwSetModelContext` | fn | 写一个模型的 maxInputTokens；value=0 表示删掉该字段（回落到客户端默认）。 |
| 14661 | `gwCtxInlineEdit` | fn | 提交成功才调用 onCommit；取消 / 非法则原样复位下拉，不写盘。 |
| 14686 | `close` | fn |  |
| 14690 | `commit` | fn |  |
| 14718 | `gwSetAllContexts` | fn | 批量：把同一档位应用到全部已注册条目。 |
| 14742 | `gwCardEl` | fn |  |
| 14743 | `gwDockEl` | fn |  |
| 14744 | `gwEl` | fn |  |
| 14746 | `gwSetDock` | fn | 折叠行 ↔ 大浮层：开 = 每次回到干净初始态（日志与模型面板收起）后刷新；关 = 复位到折叠行。 |
| 14764 | `gwBindDockKey` | fn |  |
| 14778 | `gwBtnEl` | fn |  |
| 14786 | `gwFmtCredits` | fn |  |
| 14791 | `gwFmtRel` | fn |  |
| 14801 | `gwAction` | fn |  |
| 14818 | `gwArm` | fn | 破坏性操作二次确认（armed 双点，替代风格突兀的 window.confirm）。 |
| 14832 | `gwRenderPool` | fn |  |
| 14883 | `gwRender` | fn |  |
| 14992 | `gwFetchPool` | fn |  |
| 15012 | `gwRenderTunnel` | fn |  |
| 15051 | `gwRefresh` | fn |  |
| 15061 | `gwCopyUsage` | fn |  |
| 15073 | `gwToggleLog` | fn |  |
| 15096 | `gwCreditsNum` | fn | 倍率 "x0.05" → 0.05（取不到时给个大值，排序时沉底）。 |
| 15102 | `gwModelBadges` | fn | 一个模型的徽标（思考档位 / 只能思考 / 视觉 / 上下文 / 倍率）。 |
| 15113 | `gwOpenModels` | fn | 打开「注册模型」选择面板：拉可取清单 → 渲染（默认只勾本插件已注册的）。 |
| 15138 | `gwCloseModels` | fn |  |
| 15146 | `gwRenderModels` | fn |  |
| 15249 | `gwOnCtxChange` | fn | 上下文下拉的 change 委托：读值 → 自定义走行内输入 → 写盘。 |
| 15264 | `gwUpdateModelsDiff` | fn | 差异预览：应用后会发生什么。基准 = 面板打开时的勾选快照（所以「只是打开」不算改动）。 |
| 15291 | `gwSyncModelsChecks` | fn | 勾选状态回填到 DOM（工具按钮改完 sel 后调用）。 |
| 15299 | `gwModelsTool` | fn |  |
| 15317 | `gwApplyModels` | fn |  |
| 15336 | `buildGatewayCard` | fn |  |
| 15501 | `setOpen` | fn |  |
| 15599 | `setupFabDrag` | fn |  |
| 15634 | `finishFabDrag` | fn |  |
| 15666 | `isDragging` | method |  |
| 15702 | `closeLoginModal` | fn |  |
| 15711 | `openLoginChoice` | fn |  |
| 15740 | `startSeamlessLogin` | fn |  |
| 15813 | `showEnhanceGroup` | fn | Keep controls mounted: changing groups must not reset edits or repeat setup requests. |
| 15824 | `closeEnhanceDock` | fn |  |
| 15830 | `resetPhraseSelection` | fn |  |
| 15836 | `enhanceRead` | fn |  |
| 15858 | `buildEnhancePane` | fn |  |
| 16054 | `loadDshOps` | fn | dsh-ops 集成：状态 / 一键安装 / 启停 / 卸载（写 mcp.json 与磁盘，重启 WorkBuddy 生效）。 |
| 16189 | `wireUpdatePolicy` | fn | 弹原生确认会静默返回 false，等于按钮永远点不动）。 |
| 16197 | `paint` | fn |  |
| 16206 | `sync` | fn |  |
| 16268 | `wireModelSwitchGuard` | fn |  |
| 16273 | `paint` | fn |  |
| 16277 | `sync` | fn |  |
| 16304 | `wireAccountPrefSync` | fn |  |
| 16308 | `paint` | fn |  |
| 16309 | `sync` | fn |  |
| 16333 | `wireEnhancePane` | fn |  |
| 16389 | `appearanceSwitch` | fn | Appearance: wallpaper controls depend on takeover; identity and motion do not. |
| 16394 | `readPanelMode` | fn |  |
| 16397 | `panelModeIsDark` | fn |  |
| 16398 | `applyPanelMode` | fn |  |
| 16408 | `wirePanelMode` | fn |  |
| 16415 | `appearanceRange` | fn |  |
| 16419 | `appearanceBackground` | fn |  |
| 16450 | `panelSample` | fn | independent of the active theme. No user data is used for the preview. |
| 16451 | `scene` | fn |  |
| 16466 | `appearanceModes` | fn |  |
| 16483 | `buildThemePane` | fn |  |
| 16524 | `wireThemePane` | fn |  |
| 16525 | `showView` | fn |  |
| 16627 | `resetAppearanceDelete` | fn |  |
| 16636 | `confirmAppearanceDelete` | fn |  |
| 16647 | `syncAppearanceRead` | fn |  |
| 16655 | `syncThemeTakeoverVisibility` | fn |  |
| 16660 | `syncWallpaperCardVisibility` | fn |  |
| 16665 | `loadWallpapers` | fn |  |
| 16668 | `wireWallpaperEditor` | fn |  |
| 16675 | `paint` | fn |  |
| 16690 | `report` | fn |  |
| 16699 | `flush` | fn | Serialize writes: each endpoint reapplies the same client theme. Coalesce drag events per  |
| 16714 | `control` | fn |  |
| 16744 | `readControls` | fn |  |
| 16755 | `wireWallpaperLibrary` | fn |  |
| 16762 | `release` | fn |  |
| 16766 | `title` | fn |  |
| 16780 | `display` | fn |  |
| 16791 | `fetchImage` | fn | Electron file pages need blob URLs. Share the selected thumbnail with the preview and revo |
| 16795 | `fail` | fn |  |
| 16812 | `chooseSource` | fn |  |
| 16821 | `select` | fn |  |
| 16827 | `render` | fn |  |
| 16860 | `run` | fn |  |
| 16871 | `apply` | fn |  |
| 16880 | `addImage` | fn |  |
| 16919 | `showingVideo` | fn |  |
| 16920 | `labelPlayback` | fn |  |
| 16925 | `clearClip` | fn |  |
| 16932 | `unavailable` | fn |  |
| 16940 | `previewVisible` | fn |  |
| 16944 | `previewClip` | fn |  |
| 16962 | `refreshPreview` | fn |  |
| 16990 | `syncPreviewVisibility` | fn |  |
| 17012 | `pickVideo` | fn |  |
| 17067 | `lockPanelHeight` | fn | 面板高度固定为主题页高度：防止切 tab 时高度忽高忽低（首次主题页壁纸渲染后锁定一次） |
| 17087 | `buildPcPane` | fn |  |
| 17120 | `sleepMismatch` | fn |  |
| 17123 | `renderSleepState` | fn |  |
| 17156 | `postSleepMode` | fn |  |
| 17184 | `syncSleepState` | fn |  |
| 17202 | `buildAboutPane` | fn |  |
| 17270 | `wireTelemetrySettings` | fn |  |
| 17274 | `feedback` | fn |  |
| 17280 | `request` | fn |  |
| 17309 | `checkForUpdate` | fn |  |
| 17314 | `current` | fn |  |
| 17315 | `finish` | fn |  |
| 17339 | `notice` | fn |  |
| 17380 | `updateLogTimestamp` | fn |  |
| 17385 | `appendUpdateLog` | fn |  |
| 17398 | `formatDownloadRate` | fn |  |
| 17404 | `formatDownloadEta` | fn |  |
| 17412 | `formatDownloadTransfer` | fn |  |
| 17425 | `formatUpdateFailure` | fn |  |
| 17438 | `startUpdate` | fn | Windows 打开可见安装向导；macOS 等待目标版本的服务就绪。 |
| 17480 | `pollUpdateProgress` | fn |  |
| 17484 | `finish` | fn |  |
| 17496 | `renderRebootUi` | fn |  |
| 17594 | `buildTokenPane` | fn |  |
| 17641 | `setStatus` | fn |  |
| 17645 | `loadConfigured` | fn |  |
| 17652 | `renderModels` | fn |  |
| 17662 | `postJson` | fn |  |
| 17721 | `loadThemes` | fn |  |
| 17728 | `applyTheme` | fn |  |
| 17736 | `themeSelectValue` | fn | 当前主题 id（壁纸切换目标）：segmented 激活项；无则 nebula |
| 17754 | `openWebsite` | method |  |
| 17759 | `unlockDebug` | method |  |
| 17782 | `getItem` | method |  |
| 17783 | `setItem` | method |  |
| 17784 | `removeItem` | method |  |
| 17788 | `nativeAvatarSource` | fn |  |
| 17797 | `updateAvatarPreview` | fn |  |
| 17810 | `restoreAvatarDom` | fn |  |
| 17817 | `syncSidebarAvatar` | fn |  |
| 17850 | `applyAvatar` | fn |  |
| 17883 | `hexOf` | fn | 上传按钮/文件输入位于主题 pane（构建后由 wireThemePane 事件委托处理） |
| 17886 | `mixArr` | fn |  |
| 17887 | `extractPalette` | fn |  |
| 17921 | `imageToTheme` | fn |  |
| 18010 | `syncAskSwitch` | fn |  |
| 18058 | `ndEl` | fn |  |
| 18061 | `ndRefreshCount` | fn |  |
| 18071 | `ndSwitchEl` | fn |  |
| 18076 | `wireNoDisturbPane` | fn | 免打扰开关绑定（wireEnhancePane 调用） |
| 18116 | `bulkNoDisturb` | fn | 批量开/关：串行逐个应用（开需要已弹过确认；关直接执行） |
| 18150 | `setNoDisturb` | fn | 统一开关设置入口：POST daemon → 回写 UI 状态 → 联动 autoApprove observer |
| 18166 | `ndTitle` | fn |  |
| 18173 | `showNoDisturbConfirm` | fn | 挂载到面板容器（.wbs-panel）内并 absolute 覆盖，弹窗居中于面板而不是整个 WorkBuddy 窗口 |
| 18192 | `cleanup` | fn |  |
| 18196 | `onClick` | fn |  |
| 18209 | `syncNoDisturb` | fn | 从 daemon 拉开关状态并同步 UI（含自动点允许 observer 启停） |
| 18216 | `applyNoDisturbState` | fn |  |
| 18308 | `acLogLine` | fn |  |
| 18313 | `acLog` | fn |  |
| 18323 | `acLogR` | fn | 限频日志：同一 key 在窗口内最多打一条（流式 mutation 每帧都打会刷屏） |
| 18332 | `acSessionTitle` | fn |  |
| 18340 | `acMonitorLog` | fn |  |
| 18347 | `acScheduleMonitorLogRender` | fn |  |
| 18357 | `acResetState` | fn |  |
| 18389 | `acShowStatus` | fn |  |
| 18395 | `acHideStatus` | fn |  |
| 18400 | `acStartStatusAnim` | fn |  |
| 18401 | `acStopStatusAnim` | fn |  |
| 18404 | `acWeak` | fn | 弱提示：复用卡片标题右侧的 wbs-ac-status 小字，4s 后自动清除；若状态常驻显示则暂停，提示结束恢复 |
| 18417 | `acNotifyLimit` | fn |  |
| 18438 | `acPickBodyBlock` | fn | 取正文块：内容容器直接子块中排除 widget/推理/元信息折叠，优先最后一段文本内容块（_assistantTextContent/markdown） |
| 18455 | `acHasMarker` | fn | 匹配消息末尾的 [wbs-reply-done]: … 行（渲染不可见）。 |
| 18465 | `acHasCompletionActions` | fn |  |
| 18484 | `acSwitchConversationId` | fn | 读不到就返回空串 —— 不能为了「带上一个 id」把切换本身拖挂。 |
| 18492 | `acHasErrorSignal` | fn |  |
| 18506 | `acLooksTruncated` | fn |  |
| 18514 | `acReplyDecision` | fn |  |
| 18526 | `acIsBusyEl` | fn | 只认「可见 + 未隐藏 + 未禁用」的元素，避免把隐藏残留的停止按钮误判为忙碌 |
| 18542 | `acIsBusy` | fn |  |
| 18547 | `acFindComposer` | fn | 定位输入框：优先 textarea，其次 contenteditable；必须可见 |
| 18555 | `acComposerText` | fn |  |
| 18568 | `acFindSendButton` | fn | 定位发送按钮：最后一个可见、带 send/发送 语义的按钮 |
| 18584 | `acSetValue` | fn | 写入输入框（React 合成事件需 native setter；contenteditable/Slate 用插入文本） |
| 18605 | `acPressEnter` | fn |  |
| 18614 | `acAssistantMsgId` | fn | 用于 baseline 解锁/切换识别——只认官方 ID，绝不回退文本签名（文本变化不得视为新回复） |
| 18624 | `acMsgSignature` | fn | 消息稳定签名：正文规范化文本截断——DOM 虚拟列表重建后签名不变，可稳定判重（judgedMessages 用签名而非节点引用） |
| 18641 | `acUserMsgSnapshot` | fn | 用户消息快照（发送前后对比，作为真实发送证据） |
| 18663 | `acControllerComposerEmpty` | fn |  |
| 18671 | `acSendViaController` | fn | 不依赖输入框 DOM 与 CDP。只有控制器缺失/调用失败时才回退旧发送链。 |
| 18718 | `acSendContinue` | fn | 发送主流程：检测到异常中断先 toast 预告，记录发送前用户消息快照，然后发送固定文案 |
| 18755 | `acDoSend` | fn | CDP 失败才兜底：按钮可用（存在且未禁用）则先写入固定文案再点按钮；最后手段为本地模拟填写+合成 Enter。 |
| 18793 | `acVerifySent` | fn | 仅凭「输入框清空」不算成功（空输入框点发送=没发也清空）；证据缺失则重试，超时按失败汇报。 |
| 18841 | `acUserCancelled` | fn | 该消息是否为「用户主动取消」：内容容器带 cb-user-cancelled-indicator → 不发送继续，仅记日志 |
| 18847 | `acFindConversationController` | fn | WorkBuddy 与 WorkBuddy AI 若采用同一 controller 均走此路径。 |
| 18896 | `acCaptureControllerError` | fn |  |
| 18910 | `acRecordModelRateLimit` | fn |  |
| 18938 | `acControllerSnapshot` | fn |  |
| 18997 | `acControllerCheck` | fn |  |
| 19071 | `acBindController` | fn |  |
| 19104 | `acSettleCheck` | fn | 兜底：feedback 一直未出现（选择器失效）时，消息静默超 AC_IDLE_FALLBACK_MS 也判定一次 |
| 19199 | `acScheduleSettle` | fn |  |
| 19212 | `acActiveConversationId` | fn | 全部取不到返回 ''；绝不回退到任意会话、标题或文本（共享的 getConversationId 有任意会话兜底，本模块不用） |
| 19246 | `acSessionSig` | fn | 取不到返回 '' → 调用方保守跳过判定（绝不回退任意会话/标题/文本） |
| 19254 | `acSnapshot` | fn | 观察快照：最后一条助手消息「行」与内容容器 + 消息总数 |
| 19267 | `acOnMutation` | fn | 计数增加或消息 key 变化 → 解除等待进入新回复流；feedback/文本变化仅在非等待期判定 |
| 19366 | `acStartLegacyMonitor` | fn | 启动监控：优先绑定 ConversationController stores；旧客户端找不到 controller 时才挂 DOM observer。 |
| 19422 | `acStopLegacyMonitor` | fn |  |
| 19443 | `acMultiUpdateStatus` | fn |  |
| 19457 | `acMultiCreateSession` | fn |  |
| 19489 | `acMultiStatusFromResource` | fn |  |
| 19494 | `acMultiHandleSessionResourceUpdate` | fn |  |
| 19522 | `acMultiReconcileSidebar` | fn |  |
| 19532 | `panelScenery` | fn |  |
| 19539 | `mountSwitchPreferences` | fn | The footer stays put. Move the original controls once, retaining their handlers and fold p |
| 19562 | `close` | fn |  |
| 19570 | `lock` | fn |  |
| 19604 | `mountAccountDashboard` | fn | account button: no alternate API path, confirmation timer or health policy. |
| 19608 | `block` | fn |  |
| 19615 | `button` | fn |  |
| 19618 | `text` | fn |  |
| 19619 | `html` | fn |  |
| 19654 | `name` | fn |  |
| 19655 | `amount` | fn |  |
| 19656 | `label` | fn |  |
| 19661 | `value` | fn |  |
| 19662 | `balance` | fn |  |
| 19663 | `usage` | fn |  |
| 19667 | `activity` | fn |  |
| 19680 | `analyze` | fn | Unknown dates and expired segments never count as future allocations. |
| 19709 | `due` | fn |  |
| 19719 | `monogram` | fn |  |
| 19724 | `avatar` | fn |  |
| 19730 | `paintQuick` | fn |  |
| 19752 | `paintLedger` | fn |  |
| 19781 | `visibleCards` | fn |  |
| 19786 | `paint` | fn |  |
| 19846 | `reset` | fn |  |
| 19847 | `schedule` | fn |  |
| 19904 | `spaceText` | fn |  |
| 19905 | `localizeStorage` | fn |  |
| 19909 | `spaceMatches` | fn |  |
| 19916 | `spaceFocus` | fn |  |
| 19921 | `spaceNum` | fn |  |
| 19926 | `spaceShare` | fn |  |
| 19934 | `spaceTimeText` | fn |  |
| 19938 | `pad` | fn |  |
| 19942 | `spaceBaseName` | fn |  |
| 19947 | `spaceScanEls` | fn |  |
| 19964 | `setSpaceScanBox` | fn | state: '' 跑动中 / 'ok' / 'err' / 'paused'，与 .wbs-sess-progress 的修饰类一致。 |
| 19999 | `hideSpaceScanBox` | fn |  |
| 20012 | `stopSpacePolling` | fn |  |
| 20016 | `spaceJobSub` | fn |  |
| 20024 | `renderSpaceJob` | fn |  |
| 20044 | `spaceRowHtml` | fn |  |
| 20055 | `spaceRestRow` | fn |  |
| 20063 | `renderSpaceEmpty` | fn |  |
| 20082 | `spaceConvLabel` | fn | 标题只在会话库里，扫描器已透传到 space.conversations，这里把它提为主标签、路径降为副标签。 |
| 20090 | `spaceSubText` | fn |  |
| 20109 | `spaceSortOf` | fn |  |
| 20117 | `spaceSortClick` | fn | 第一下 = 从大到小 / 从多到少（用户要的默认），再点同一列才反过来；换一列 = 新列重新从大到小。 |
| 20125 | `spaceSortName` | fn |  |
| 20132 | `spaceSortList` | fn | 原地排序会让「默认顺序」在第二次渲染时已经无从恢复。 |
| 20153 | `spaceSortHeadHtml` | fn | 文案保持中文原文，交给 i18n 扫描器整句替换（两条 tooltip 必须整句入词典，否则会被撕成中英混合）。 |
| 20171 | `spaceSortRender` | fn | 用最近一次结果重渲染。数据没变、只是顺序变了 —— 不打 daemon、也不重新扫描。 |
| 20178 | `onSpaceSortClick` | fn | 所以每次重渲染都不需要重新绑事件。 |
| 20212 | `renderSpaceResult` | fn |  |
| 20363 | `sharedHint` | fn | 共享项是 dataRoot 的直接子项，给几个高频的补一句人话解释，其余留空。 |
| 20381 | `scheduleSpacePoll` | fn |  |
| 20389 | `spaceReadError` | fn |  |
| 20398 | `pollSpaceScan` | fn |  |
| 20431 | `startSpaceScan` | fn |  |
| 20454 | `cancelSpaceScan` | fn |  |
| 20473 | `refreshSpaceScan` | fn | 进入空间页：正在跑就接管进度，否则用缓存结果秒出；没有缓存才提示扫描。 |
| 20505 | `buildSpacesPane` | fn |  |
| 20563 | `sessionDirtyResourceRecords` | fn |  |
| 20574 | `bindSessionDirtyMonitor` | fn |  |
| 20606 | `acMultiBindSessionResource` | fn |  |
| 20619 | `acMultiUnbindSessionResource` | fn |  |
| 20628 | `acMultiSchedule` | fn |  |
| 20637 | `acMultiSend` | fn |  |
| 20680 | `acMultiCheckSession` | fn |  |
| 20779 | `acMultiBindController` | fn |  |
| 20830 | `acMultiFinishSession` | fn |  |
| 20839 | `acMultiDetachController` | fn |  |
| 20848 | `acMultiProbeSidebarApproval` | fn |  |
| 20905 | `acPendingItemSessionId` | fn | 解析侧栏待确认 .conversation-item → 官方会话 id（title 匹配 acMulti.sessions，key 需稳定 id） |
| 20928 | `acCdpClick` | fn |  |
| 20936 | `acAutoApproveClickItem` | fn |  |
| 20955 | `acAutoApproveItemByTitle` | fn |  |
| 20967 | `acAutoApprovePendingOnce` | fn |  |
| 21105 | `acAutoApproveReleaseStale` | fn | 不依赖易滞留的 session.status（sidebar 途径可能残留 awaiting-approval）。只有仍待确认的会话才保留 episodes。 |
| 21150 | `acAutoApproveFastStart` | fn |  |
| 21160 | `acAutoApproveFastStop` | fn |  |
| 21164 | `acMultiDiscover` | fn |  |
| 21200 | `acStartMultiMonitor` | fn |  |
| 21219 | `acStopMultiMonitor` | fn |  |
| 21237 | `acStartMonitor` | fn |  |
| 21242 | `acStopMonitor` | fn |  |
| 21248 | `acRenderLog` | fn | 把已累积日志渲染进开发者工具卡片（buildEnhancePane 重建后恢复显示） |
| 21259 | `acMonitorStatusLabel` | fn |  |
| 21268 | `acMonitorSafeDetail` | fn |  |
| 21280 | `acRenderMonitorLogModal` | fn |  |
| 21332 | `wireAutoContinuePane` | fn |  |
| 21365 | `wireSessionControls` | fn | 会话模块控件绑定：暂存提示词/消息索引/快捷短语开关 + 快捷短语列表。面板每次打开重建时重绑。 |
| 21379 | `paintMdOptions` | fn |  |
| 21522 | `syncAutoContinue` | fn |  |
| 21526 | `applyAutoContinueState` | fn |  |
| 21539 | `syncAutoContinueMonitor` | fn | 按 daemon 状态启动/停止监控（注入后、增强页构建时、开关切换时都会调用） |
| 21549 | `ensureAutoContinueMonitor` | fn | 注入后无条件检查一次开关状态（不依赖打开增强页），根除"开关开着但监控没跑" |
| 21555 | `acCheckPromptOnOpen` | fn | 每次打开面板时校验：开关开着但本地自定义指令块已丢失（外部重写/误删）→ 请求 daemon 补写（不弹 toast） |
| 21589 | `startNoDisturbAutoApprove` | fn | —— 弹窗自动点允许（兜底，默认关）—— |
| 21607 | `stopNoDisturbAutoApprove` | fn |  |
| 21612 | `scheduleNdScan` | fn |  |
| 21616 | `ndQueueScanRoot` | fn |  |
| 21636 | `ndVisible` | fn | background cards are intentionally allowed through the structured gate. |
| 21658 | `ndNormalizeLabel` | fn |  |
| 21662 | `ndIsDecisionGroup` | fn | 容器是否构成「允许+拒绝」决策组：含 ≥2 个按钮，且其中一个是精确 once 允许选项 |
| 21670 | `ndClassifyApprovalCandidate` | fn |  |
| 21681 | `ndSessionIdForNode` | fn |  |
| 21687 | `ndApprovalContext` | fn |  |
| 21723 | `scanNoDisturbApproval` | fn |  |
| 21753 | `toNdAudit` | fn |  |
| 21764 | `isSessionBusy` | fn | 因此这里只保留兼容旧版 DOM 的最后降级分支。 |
| 21796 | `discoverSleepSessionBusy` | fn |  |
| 21827 | `isAnySessionBusy` | fn |  |
| 21841 | `startUntilDoneCheck` | fn |  |
| 21854 | `stopUntilDoneCheck` | fn |  |
| 21862 | `fmtDateTime` | fn | 渲染账号列表 |
| 21869 | `fmtDateTimeSeconds` | fn |  |
| 21876 | `fmtCredits` | fn |  |
| 21883 | `fmtCreditExpiry` | fn |  |
| 21896 | `creditTip` | fn |  |
| 21908 | `creditBarHtml` | fn |  |
| 21925 | `todayUsageHtml` | fn |  |
| 21933 | `accountStatusTagsHtml` | fn |  |
| 21938 | `checkinBadgeHtml` | fn |  |
| 21947 | `healthBadgeHtml` | fn | 而 title 不参与 i18n 文本节点走查，不用为它造一个带占位符的词条。 |
| 21963 | `modelRateLimitTip` | fn |  |
| 21971 | `dedupeModelRateLimits` | fn | 解封时间完全相同却在弹窗重复展示。按基础模型名归并，优先保留信息更完整的一条。 |
| 21991 | `activeModelRateLimits` | fn |  |
| 22001 | `modelRateLimitResetInfo` | fn |  |
| 22011 | `modelRateLimitBadgeHtml` | fn |  |
| 22021 | `modelRateLimitPopoverHtml` | fn |  |
| 22034 | `modelRateLimitSummaryPopoverHtml` | fn |  |
| 22052 | `accountActivityDetailHtml` | fn |  |
| 22069 | `paintAccountDetailActivity` | fn |  |
| 22074 | `creditDetailHtml` | fn |  |
| 22078 | `creditBlockHtml` | fn |  |
| 22099 | `creditExpiryHint` | fn |  |
| 22112 | `nearestCreditExpiry` | fn |  |
| 22124 | `sortAccountsByCreditExpiry` | fn |  |
| 22144 | `reorderAccountCards` | fn |  |
| 22157 | `mergeAccountSnapshot` | fn |  |
| 22183 | `dailyProgressLabel` | fn |  |
| 22209 | `dailyRingsSvg` | fn |  |
| 22216 | `dailyRingsHtml` | fn |  |
| 22225 | `formatDailyTravelCountdown` | fn |  |
| 22236 | `dailyTravelCountdownText` | fn |  |
| 22242 | `dailyCatDetail` | fn |  |
| 22261 | `formatGrowthTaskDeadline` | fn |  |
| 22269 | `sortGrowthTasks` | fn |  |
| 22287 | `growthTaskActions` | fn |  |
| 22292 | `ensureGrowthTaskActions` | fn | 动作表只取一次（静态、零网络代价；失败时静默降级为「全部走官网」而不是报错打断面板）。 |
| 22304 | `growthAutoOf` | fn |  |
| 22308 | `growthAutoActionFor` | fn |  |
| 22317 | `startGrowthAuto` | fn |  |
| 22345 | `pollGrowthAuto` | fn |  |
| 22385 | `stopGrowthAutoPoll` | fn |  |
| 22393 | `ensureGrowthAutoStatus` | fn | daemon 侧保留作业态，所以问一次就能接上）。 |
| 22407 | `growthTaskRewardHtml` | fn |  |
| 22419 | `dailyProgressPopoverHtml` | fn |  |
| 22563 | `updateDailyProgressCells` | fn |  |
| 22587 | `refreshDailyProgressAccount` | fn |  |
| 22615 | `fetchDailyProgressForAccounts` | fn |  |
| 22642 | `accountCardLayoutKey` | fn |  |
| 22662 | `fmtBytes` | fn |  |
| 22672 | `fmtDuration` | fn |  |
| 22681 | `autoCopyTotalFailed` | fn |  |
| 22692 | `autoCopyConflictCounts` | fn | 是两回事，标题必须分开，否则用户看不出「要不要自己动手」这个关键差别。 |
| 22698 | `autoCopyConflictTitle` | fn |  |
| 22704 | `autoCopyConflictDetail` | fn |  |
| 22714 | `autoCopyMetricText` | fn | 片段各自是独立词条（值带尾随空格），拼进整句时不会被短词条撕成中英混合。 |
| 22736 | `shouldShowAutoCopy` | fn | 30 分钟后回收），面板就应当显示它并提供「继续同步」。 |
| 22742 | `autoCopyProgressEls` | fn |  |
| 22755 | `hideAutoCopyProgress` | fn |  |
| 22762 | `renderAutoCopyProgress` | fn | 保证 15/22 这样的比例在任何时刻含义都一致。 |
| 22867 | `scheduleAutoCopyHide` | fn |  |
| 22880 | `watchAutoCopyProgress` | fn | 观察当前活跃的复制任务。可在任何时刻重复调用（切号、打开面板、注入完成）。 |
| 22947 | `pollAutoCopyJob` | fn |  |
| 22954 | `tokenState` | fn | token 过期状态：< 7 天 / 已过期 -> 红字高亮 |
| 22966 | `cancelAccountAction` | fn |  |
| 22980 | `confirmAccountAction` | fn |  |
| 22991 | `render` | fn |  |
| 23137 | `maskAccountName` | fn |  |
| 23145 | `maskAccountId` | fn |  |
| 23156 | `applyAccountMask` | fn | 眼睛按钮 + 卡片文本联动：恢复上次选择，点击切换脱敏/明文 |
| 23183 | `toggleAccountMask` | fn |  |
| 23192 | `dailyOverview` | fn | 汇总只读已加载的账号状态；缺失/跨日的热力图不能计作已完成或未完成。 |
| 23202 | `paintDailyOverview` | fn |  |
| 23224 | `mountDailyOverview` | fn |  |
| 23237 | `stopIdentityCheck` | fn |  |
| 23246 | `identityView` | fn |  |
| 23271 | `identityMarkup` | fn |  |
| 23278 | `paintAccountIdentity` | fn |  |
| 23296 | `applyIdentity` | fn |  |
| 23325 | `checkIdentity` | fn |  |
| 23349 | `showAccountStatus` | fn |  |
| 23377 | `resumeIdentityCheck` | fn |  |
| 23389 | `refresh` | fn |  |
| 23430 | `updateAccountSummary` | fn |  |
| 23455 | `rotationToday` | fn |  |
| 23460 | `closeRotationNotice` | fn |  |
| 23471 | `showRotationNotice` | fn |  |
| 23497 | `place` | fn |  |
| 23553 | `formatRotationEta` | fn |  |
| 23562 | `formatRotationDuration` | fn |  |
| 23573 | `checkCreditRotationAfterSession` | fn |  |
| 23575 | `run` | fn |  |
| 23597 | `updateCheckinCells` | fn |  |
| 23687 | `fetchActivityForAccounts` | fn |  |
| 23696 | `worker` | fn |  |
| 23749 | `requestCredit` | fn |  |
| 23775 | `updateCreditSummaryFromAccounts` | fn |  |
| 23784 | `refreshCreditForAccount` | fn |  |
| 23816 | `fetchCreditsForAccounts` | fn | 积分查询按 200ms 节奏发起，允许请求重叠，避免前一个账号的慢接口阻塞后续账号。 |
| 23821 | `settleBatch` | fn |  |
| 23831 | `queryAccount` | fn |  |
| 23885 | `updateCreditCell` | fn |  |
| 23931 | `updateDebugPanel` | fn |  |
| 23951 | `onDebugKey` | fn |  |
| 23960 | `markHealthGeneration` | fn |  |
| 23969 | `isHealthStopControl` | fn |  |
| 23974 | `isHealthSendControl` | fn |  |
| 24151 | `mdqvT` | fn | 去重不用数组：直接在 tab 元素上打 __wbsAdoptSkip（随元素移除自动回收） |
| 24153 | `mdqvReadEnabled` | fn |  |
| 24156 | `mdqvWriteEnabled` | fn |  |
| 24159 | `mdqvReadAdopt` | fn |  |
| 24162 | `mdqvWriteAdopt` | fn |  |
| 24167 | `mdqvFindPathByName` | fn | 用产物文件名在页面里反查绝对路径（正文产物卡 / 产物面板条目都带 data-dir）。 |
| 24188 | `mdqvAdoptTick` | fn | 成本：一次 querySelector 实测 0.02 ms 级，600 ms 一次 ⇒ 可忽略。 |
| 24211 | `mdqvAdoptStart` | fn |  |
| 24225 | `mdqvFileUrl` | fn | 不编码会因空格/中文导致 fetch 失败；整体 encodeURI 又会把已有的 % 二次编码。 |
| 24237 | `mdqvNormPath` | fn | 「未编码绝对路径」，否则会拼出 file:///file:///… 或中文二次编码。 |
| 24249 | `mdqvShortPath` | fn | 完整路径仍放在 title 里可悬停查看。 |
| 24260 | `mdqvRootRect` | fn | 面板要贴住的区域：整个应用的可见区（#root），拿不到就退回 window。 |
| 24268 | `mdqvDefaultWidth` | fn | 默认宽度：对齐官方文档视图的观感（约内容区 1/3），并夹到可用范围。 |
| 24276 | `mdqvReadWidth` | fn |  |
| 24283 | `mdqvWriteWidth` | fn |  |
| 24296 | `mdqvPlace` | fn |  |
| 24307 | `mdqvDetachShellGuard` | fn |  |
| 24313 | `mdqvReapply` | fn | 重算并写回让位量。观察者与窗口 resize 都走这里。 |
| 24336 | `mdqvAttachShellGuard` | fn | 1936 ⇄ 2296 之间跳（连带把对话区右边缘推过我的面板左边缘）。两个节点都守。 |
| 24352 | `mdqvApplyShift` | fn | 对话区会滑到面板底下。用父容器当前宽度反推，两种状态都自洽。 |
| 24381 | `mdqvRestoreShift` | fn |  |
| 24413 | `wbsHlClass` | fn |  |
| 24422 | `wbsHighlight` | fn | 高亮入口：返回**已转义**的 HTML 片段。 |
| 24455 | `wbsSafeImg` | fn | 其余属性一律丢弃 —— 防止 md 里塞 onerror 之类的注入面。 |
| 24466 | `mdqvInline` | fn | &amp; 当 URL 二次转义」这类双重转义（URL 进属性位一律走 escAttr）。 |
| 24507 | `mdqvRender` | fn | 分隔线 / 行内语法。**刻意不做**数学与 mermaid —— 遇到就给一行提示，不静默丢内容。 |
| 24511 | `flushPara` | fn |  |
| 24516 | `flushQuote` | fn |  |
| 24521 | `flushList` | fn |  |
| 24526 | `flushAll` | fn |  |
| 24527 | `warn` | fn |  |
| 24528 | `closeFence` | fn |  |
| 24542 | `cellsOf` | fn |  |
| 24548 | `alignsOf` | fn |  |
| 24646 | `mdqvCopyText` | fn | 复制文本（面板内代码块的「复制」用；不依赖 mdqvOpen 内的 flash）。 |
| 24674 | `mdqvBindCodeCopy` | fn | 给代码块顶栏的「复制」按钮接线（面板内走真实监听器；导出的离线页走内联脚本）。 |
| 24689 | `mdqvClose` | fn |  |
| 24704 | `mdqvOpen` | fn |  |
| 24912 | `mdqvStandalone` | fn | 跟随系统深色偏好。样式刻意不复用注入页那份（那份依赖 --wb-* 变量，外部没有）。 |
| 24971 | `mdqvInstall` | fn |  |
| 25006 | `registerBuild` | fn |  |
| 25030 | `wbsTapAdClose` | fn |  |
| 25048 | `startSidebarAdGuard` | fn |  |
| 25058 | `hideHost` | fn |  |
| 25065 | `releaseHost` | fn |  |
| 25073 | `scan` | fn |  |
| 25102 | `onAdGuardVisible` | fn | 窗口重新可见时立刻扫一次：后台被节流期间冒出来的广告不该再等 1.5 秒。 |
| 25115 | `stop` | method |  |
| 25144 | `modelSwitchGuardHost` | fn |  |
| 25149 | `modelSwitchGuardMessage` | fn |  |
| 25161 | `modelSwitchGuardNotify` | fn |  |
| 25176 | `pollModelSwitchGuard` | fn |  |
| 25191 | `startModelSwitchGuard` | fn |  |
| 25203 | `stop` | method |  |
| 25219 | `start` | fn |  |
| 25232 | `destroyWidget` | fn |  |
| 25258 | `readPerfMode` | fn |  |
| 25261 | `applyPerfMode` | fn |  |
| 27586 | `refresh` | method |  |
| 27588 | `getLanguage` | method |  |
| 27589 | `setLanguage` | method |  |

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

## scripts/lib.js  （3018 行 / 155 个函数）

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
| 2704 | `prepareAuthBeforeClientLaunch` | fn |  |
| 2709 | `add` | const |  |
| 2777 | `syncMacDevAuthMirror` | fn |  |
| 2799 | `syncAuthMirrorCopies` | fn | 把已写入的主登录文件同步到其它**目录已存在**的登录副本（绝不新建客户端没有的目录）。 |
| 2815 | `switchTo` | fn |  |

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

合计 **2405** 个函数。
