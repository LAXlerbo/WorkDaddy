'use strict';

const fs = require('fs');
const path = require('path');

const SELF_REPAIR_TASK_ID = 'plugin-self-repair';
const GUIDE_FILENAME = 'self-repair-guide.md';

// 手册与提示词均为「跨平台通用静态模板」，不注入当前进程的环境变量、端口或绝对路径：
// 故障根因往往就是 WBSWITCH_DATA_DIR / WBSWITCH_PORT / HOME 指错，若把当前进程看到的值当作「精确事实」交给
// Agent，反而会把排障锚定在错误的目录或端口上。一切路径与端口交由 Agent 从真实进程和监听状态中自行取证。

function writeGuideFile(file, content) {
  const text = String(content);
  try {
    if (fs.readFileSync(file, 'utf8') === text) return file;
  } catch (_) {}
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const tmp = file + '.tmp-' + process.pid + '-' + Date.now().toString(36);
  fs.writeFileSync(tmp, text, { encoding: 'utf8', mode: 0o600 });
  try { fs.renameSync(tmp, file); }
  catch (error) {
    try { fs.rmSync(file, { force: true }); fs.renameSync(tmp, file); }
    catch (_) { try { fs.rmSync(tmp, { force: true }); } catch (__) {} throw error; }
  }
  return file;
}

function buildSelfRepairGuide() {
  return [
    '# WorkDaddy 插件通用自查修复手册（与操作系统无关的方法论，路径端口需现场核实）',
    '',
    '本手册不预填任何机器专属路径、端口或环境变量值。常见默认值（端口 47832–47835、CDP 9333、目录 `~/Library/Application Support/WorkDaddy` 等）**只作为搜索起点线索**，故障根因可能就是 `WBSWITCH_DATA_DIR`、`WBSWITCH_PORT` 或 `HOME`/`USERPROFILE` 指错，必须以你从系统实时查到的证据为准。',
    '',
    '## 1. 现场取证（只读）：先找到真实进程、真实数据目录、真实端口',
    '- macOS / Linux shell：',
    '  - 查进程：`ps -axo pid,ppid,etime,command | grep -E "daemon\\.js|watchdog\\.js" | grep -v grep`（注意有没有多个 daemon 残留互抢）。',
    '  - 查真实监听端口：`lsof -nP -iTCP -sTCP:LISTEN -p <PID>`；查进程打开的真实日志/数据文件：`lsof -p <PID> | grep -E "daemon\\.log|\\.api-token"`。',
    '  - 查 launchd：`launchctl list | grep -i workbuddy` 或 `ls ~/Library/LaunchAgents/*workdaddy*.plist`，读 plist 里的 `ProgramArguments`、`EnvironmentVariables`（`WBSWITCH_DATA_DIR` / `WBSWITCH_PORT` / `WBSWITCH_PROFILE`）与 `StandardOutPath`。',
    '  - 若进程由 Node 直接运行（PPID 非 1），查父进程 `ps -p <PPID> -o command=` 看是不是启动器或手动 shell。',
    '- Windows PowerShell（显式用 `curl.exe` 避免 5.1 的 `curl` 别名）：',
    '  - 查进程：`Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match "daemon\\.js|watchdog\\.js|win-launcher\\.js" } | Select-Object ProcessId,ParentProcessId,CommandLine`。',
    '  - 查进程实际监听端口：`Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.OwningProcess -in @(<PID1>,<PID2>) }`（或 `netstat -ano` 按 PID 过滤）。',
    '  - 查启动器安装目录：从 `win-launcher.js` / `daemon.js` 所在路径反推安装根目录（`scripts` 的上一级），区分正式安装版与便携版/测试目录。',
    '- 交叉核对「进程实际打开的 `.api-token` / `daemon.log` 路径」与「环境变量里的 DATA_DIR」是否一致；若不一致，重点怀疑环境变量指错或多个数据目录混用。',
    '',
    '## 2. 后台探活与无损自愈',
    '- 用现场查到的端口请求 `GET http://127.0.0.1:<端口>/api/status`（基础状态字段通常无需鉴权；需完整字段时带 `x-workdaddy-token`，令牌从现场确认的 `.api-token` 文件读入变量，绝不打印明文）。',
    '- 后台健康但页面面板/悬浮球（`.wbs-fab`）丢失：用现场端口调 `POST http://127.0.0.1:<端口>/api/inject`（JSON body `{}`），期望 `{"ok":true,"mounted":true}`。',
    '',
    '## 3. 后台卡死或起不来时的重启原则（只动后台，不擅自关客户端）',
    '- 优先让官方启动入口或既有守护机制带上正确的环境去重启，避免手工拼环境变量漏设/设错：',
    '  - macOS 已确认由 launchd 注册且指向当前脚本路径的服务：`launchctl kickstart -k gui/$(id -u)/<核实的Label>`；路径指向陈旧或不是同一安装时，不要直接 kickstart 复活旧版本，先向用户说明。',
    '  - 有 `watchdog.js` 守护的进程（macOS 手动守护或 Windows）：只结束卡死的 `daemon.js` 子进程（先 SIGTERM/`Stop-Process`，无响应再强制），让看门狗按原环境自动重拉，随后轮询 `/api/status` 最多 30 秒。Windows 禁止杀 `watchdog.js`/`win-launcher.js`（除非用户明确要求彻底重启启动链），严禁 `taskkill /IM node.exe`。',
    '  - 非 launchd 托管也不是守护拉起的孤立进程：必须参考官方启动器（macOS 对应 `.app` 启动器 `open`、Windows 启动快捷方式或原 `win-launcher.js` 启动方式）恢复，只有确认官方入口不可用时才按原命令行与原环境变量手动拉起。',
    '- 若确认是 `WBSWITCH_DATA_DIR` / `WBSWITCH_PORT` 等环境变量配置错误：不要只临时改当前 shell 掩盖问题，要指出是哪一个启动配置（plist、启动脚本、快捷方式参数、系统环境变量）写错，备份后修正源头再经官方入口重启。',
    '',
    '## 4. 调试连接与配置损坏',
    '- `cdp.connected:false` / `client.needsDebugRelaunch:true`：先调 `/api/inject` 触发重连；仍失败先征得用户同意再引导通过启动器重启客户端（防丢草稿/打断任务），并留意客户端与后台运行权限是否一致（如 Windows 管理员权限差异）。',
    '- 配置 JSON 损坏：先复制备份到独立备份目录再修语法，保持任务 id 不变；先确认你改的是**进程实际使用的那个 DATA_DIR** 里的文件。',
    '',
    '## 5. 红线与验收',
    '- 不打印/上传 token、Cookie、凭据；不删除账号备份、会话或血缘数据；不手改 `automations.json`（除非备份后仅修 JSON 语法且保持 id 不变）；不 git commit/push。',
    '- 验收以现场证据闭环：`/api/status` 返回 `ok:true`、只有一个健康 daemon 进程、注入接口返回 `ok:true,mounted:true` 或页面 `.wbs-fab` 可见。最后用大白话汇报根因与预防建议。',
    '',
  ].join('\n');
}

function buildSelfRepairPrompt(language = 'zh') {
  if (language === 'en') {
    return [
      'You are the troubleshooting and self-healing engineer for the WorkDaddy plugin. The user reports broken or unusable plugin behavior. Diagnose it yourself from live system evidence and apply safe fixes.',
      '',
      'IMPORTANT — Do not assume default paths, ports or environment variables are correct:',
      '- The root cause may itself be wrong environment variables or paths (e.g. WBSWITCH_DATA_DIR pointing to the wrong directory, WBSWITCH_PORT conflict, HOME/USERPROFILE differences, multiple leftover daemons, or a wrong install directory).',
      '- Do NOT hardcode or trust defaults like port 47832 (common candidates are 47832-47835, CDP 9333) or standard data folders. Treat them only as starting hints. Verify against real processes, real listening TCP ports, and files actually opened by the running process.',
      '',
      'Step 1 — Read-only discovery (collect evidence before changing anything):',
      '- Find running daemon/launcher processes and their exact command lines and parent-child chain:',
      '  · Windows PowerShell: Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match "daemon\\.js|watchdog\\.js|win-launcher\\.js" } | Select-Object ProcessId,ParentProcessId,CommandLine',
      '  · macOS/Linux: ps -axo pid,ppid,etime,command | grep -E "daemon\\.js|watchdog\\.js" | grep -v grep',
      '- For each candidate PID, find the TCP ports it actually listens on (macOS: lsof -nP -iTCP -sTCP:LISTEN -p <PID>; Windows: Get-NetTCPConnection -State Listen / netstat -ano by PID) and the daemon.log / .api-token files it has open (macOS: lsof -p <PID>). On macOS also check LaunchAgents plists (launchctl list | grep -i workbuddy) for ProgramArguments and EnvironmentVariables (WBSWITCH_DATA_DIR, WBSWITCH_PORT, WBSWITCH_PROFILE) and StandardOutPath.',
      '- Identify which client (WorkBuddy CN/Intl or CodeBuddy) the user is currently using and its real CDP debug port from process args or http://127.0.0.1:<port>/json/list (not just the default).',
      '- Probe GET http://127.0.0.1:<actual-port>/api/status (basic fields usually need no token; read x-workdaddy-token from the verified .api-token only into a variable, NEVER print the token). Read the tail of the daemon.log and launcher.log actually written by that process (and rotated .1-.3 files if needed).',
      '- Cross-check whether DATA_DIR from env, DATA_DIR on disk, and open log/token paths match. A mismatch is a prime suspect.',
      '',
      'Step 2 — Fix safely by evidence (least destructive first; tell the user briefly what you are doing):',
      '- A: Backend healthy but FAB (.wbs-fab) / panel missing or broken -> call POST http://127.0.0.1:<actual-port>/api/inject with body {} (use curl.exe on Windows PowerShell). Verify {"ok":true,"mounted":true}.',
      '- B: Hung/crashed backend -> restart ONLY the backend, preferably via the official launcher entry or its own supervisor so environment variables are set by the official mechanism rather than hand-typed by you:',
      '  · If a watchdog.js supervises daemon.js: only stop the hung daemon.js child PID and let watchdog respawn it; poll /api/status up to 30s. On Windows NEVER run taskkill /IM node.exe, and do not kill watchdog.js/win-launcher.js unless doing an explicitly user-approved full launcher restart.',
      '  · If macOS launchd manages the verified matching label: confirm with launchctl print gui/$(id -u)/<label> and verify the plist script path matches the current install before launchctl kickstart -k (never kickstart a stale plist pointing to an old install).',
      '  · If no supervisor exists: prefer opening the official WorkDaddy launcher (.app on macOS via `open`, or the official shortcut / win-launcher.js entry on Windows) rather than guessing env vars; manual relaunch is a last resort.',
      '- C: Evidence shows wrong WBSWITCH_DATA_DIR / WBSWITCH_PORT or wrong data directory: back up config before edits, and fix the source of the env setting (plist, launch script, shortcut/system env) instead of masking it in one shell session.',
      '- D: cdp.connected false or client.needsDebugRelaunch true -> try POST /api/inject to reconnect first. NEVER restart or kill the WorkBuddy/CodeBuddy client without explicit user consent (unsent drafts / running tasks). Also check permission mismatches (e.g. client running as admin on Windows).',
      '',
      'Hard rules: never print/expose tokens, cookies or credentials; never delete account backups, conversations, lineage or automations; do not edit automations.json directly unless backing up first and only fixing JSON syntax with task ids unchanged; no git commit/push; no unrelated refactoring.',
      'Before finishing, summarize root cause with evidence, what you changed, current status, and how to run self-repair next time from Automation -> Plugin Self-Repair.',
      'MANDATORY FINAL DELIVERABLE — a share-ready sanitized report: at the very end, output one report inside a single ```markdown code fence (easy one-click copy for a GitHub Issue or the developer). Use this exact shape:',
      '```markdown',
      '### WorkDaddy Issue Summary',
      '- Environment: {OS/arch} | Client: {WorkBuddy CN/Intl or CodeBuddy + verified version} | Plugin: {version/buildId if known} | Profile: {profileId type only, NO account uid}',
      '- Symptom: {what broke + trigger scenario, 1-2 sentences}',
      '- Root cause & key errors (redacted):',
      '  {1-2 plain sentences; if unresolved write "Not fully root-caused; ruled out ..."}',
      '  {At most 3 short lines of key error snippets (error name + core message), redacted}',
      '- Actions taken & outcome: {steps tried -> recovered / partial / unresolved, with verification such as status ok or mounted}',
      '- Workaround or developer hint: {if fixed: steps to avoid it; if unresolved or likely plugin bug: mark "Suspected plugin defect", modules to inspect and reproduction clues}',
      '```',
      'Strict redaction rules for this block (it may go on a public Issue): NEVER include access_token/refresh_token/id_token/Authorization/Cookie values or JWT strings — replace with `<REDACTED_TOKEN>` (never first/last chars). NEVER include account uid, user IDs, phone numbers, emails, real names/nicknames, conversation titles or chat content (use `<UID>`, `<PHONE>`, `<EMAIL>`, omit nicknames/chats). Replace the whole home directory with `<HOME>` so the login username never appears, and non-loopback IPs with `<IP>` (keep 127.0.0.1). Keep the whole block within 25 lines and never paste long stacks or log dumps.',
    ].join('\n');
  }
  return [
    '你是 WorkDaddy 插件的排障与自愈工程师。用户反馈 WorkDaddy 插件出现不可控异常、功能无法正常使用。请你亲自从操作系统里查证现场，再动手做安全修复，全程用简洁中文说明你在查什么、发现了什么。',
    '',
    '【最重要的前提：不要预设路径、端口或环境变量就是对的】',
    '- 故障根因很可能本身就是环境变量或路径指错了：比如 WBSWITCH_DATA_DIR 指到了错误/空目录、WBSWITCH_PORT 被占用或指错、HOME/USERPROFILE 不一致、残留了多个不同版本的 daemon 进程互抢、或安装目录发生了迁移。',
    '- 因此不要轻信任何默认写法：默认端口 47832（常见候选区间 47832–47835）、默认 CDP 端口 9333、默认数据目录等**只作为排查起点线索**。一切以你在系统里实时查到的「真实进程 → 真实命令行/环境变量 → 实际监听的 TCP 端口 → 进程实际打开的日志与令牌文件」为准。',
    '',
    '【第一步：只读现场取证（先收集证据，不改任何东西）】',
    '1. 找进程与守护链（注意分辨是否有多个 daemon 残留）：',
    '   - Windows PowerShell：`Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match "daemon\\.js|watchdog\\.js|win-launcher\\.js" } | Select-Object ProcessId,ParentProcessId,CommandLine`',
    '   - macOS / Linux shell：`ps -axo pid,ppid,etime,command | grep -E "daemon\\.js|watchdog\\.js" | grep -v grep`，并追父进程 `ps -p <PPID> -o command=` 看是 launchd、启动器还是手动 shell 拉起的。',
    '2. 从进程反推真实端口和数据目录（不要靠猜）：',
    '   - 查进程实际监听的端口：macOS `lsof -nP -iTCP -sTCP:LISTEN -p <PID>`；Windows `Get-NetTCPConnection -State Listen` 按 OwningProcess 过滤或 `netstat -ano`。',
    '   - 查进程实际打开/写入的日志与令牌文件：macOS 可用 `lsof -p <PID>` 找 `daemon.log`、`.api-token` 的真实绝对路径（这能直接戳穿「看错另一个数据目录旧日志」的问题）。',
    '   - 查启动环境变量：macOS 看 LaunchAgents（`launchctl list | grep -i workbuddy`、`ls ~/Library/LaunchAgents/*workdaddy*.plist`）中 `EnvironmentVariables` 的 `WBSWITCH_DATA_DIR`、`WBSWITCH_PORT`、`WBSWITCH_PROFILE` 与 `StandardOutPath`、`ProgramArguments` 指向是否一致；Windows 结合 `daemon.js`/`win-launcher.js` 所在安装目录与父进程命令行判断 `DATA_DIR` 来源。',
    '3. 确认客户端与调试端口：确认用户当前用的是哪个客户端（WorkBuddy 国内版/国际版、CodeBuddy 等）、客户端进程是否在跑，并从进程参数或 `http://127.0.0.1:<实际端口>/json/list` 确认真实 CDP 调试端口，不默认等于 9333。',
    '4. 探活与读日志：用查到的真实端口请求 `GET http://127.0.0.1:<端口>/api/status`（基础字段通常无需 token；需鉴权时用从现场确认的 `.api-token` 读出的变量做 `x-workdaddy-token` 请求头，**绝不在回复或命令回显里打印完整 token**；Windows PowerShell 用显式 `curl.exe` 避免 `curl` 别名）。读取该进程实际写入的 `daemon.log`（含 `.1–.3` 滚动份）与 `launcher.log`（Windows 还看 `native-launcher.log`）尾部报错。',
    '5. 交叉核对：`DATA_DIR` 环境变量值、令牌/日志实际所在目录、面板配置读取的目录是否一致？若不一致，把「环境变量指向错误/多数据目录混用」列为重点怀疑对象。',
    '',
    '【第二步：按证据分级修复（先无损、后重启；只动后台，不擅自关客户端）】',
    '- 症状 A：后台健康，只是页面里看不到 WorkDaddy 悬浮球（`.wbs-fab`）/面板或注入异常 → 用现场查到的端口调 `POST http://127.0.0.1:<端口>/api/inject`（header 带 `x-workdaddy-token`，`Content-Type: application/json`，body `{}`），确认返回 `ok:true` 且 `mounted:true`。',
    '- 症状 B：后台卡死/持续超时、反复崩溃或多实例互抢 → 重启 WorkDaddy 后台（先简短告知用户会短暂中断正在跑的自动化任务，但不会关闭客户端窗口）。**优先走官方启动入口或既有守护机制，让环境变量由官方入口自己带上，避免你手工拼环境变量漏设或设错**：',
    '  · 有 `watchdog.js` 守护时：只对卡死的 `daemon.js` 子进程 PID 执行结束（Windows `Stop-Process`，macOS `kill`，无响应再强杀），让看门狗按原环境自动重拉；随后轮询 `/api/status` 最多 30 秒。Windows **严禁 `taskkill /IM node.exe`**，也不要杀 `watchdog.js`/`win-launcher.js`（除非向用户说明后做官方启动器级别的干净重启）。',
    '  · macOS 确认由 launchd 托管时：先 `launchctl print gui/$(id -u)/<标签>` 并核对 plist 里的 `ProgramArguments` 是否指向当前这套脚本（若指向旧安装目录，**不要** kickstart 把旧代码复活，先向用户说明），核对无误再 `launchctl kickstart -k gui/$(id -u)/<标签>`。',
    '  · 无守护、非 launchd 托管时：优先通过官方启动入口恢复（macOS 用 `open` 打开对应 WorkDaddy `.app` 启动器；Windows 用官方启动快捷方式或 `win-launcher.js` 入口），只有官方入口确实不可用时才按原命令行与原环境变量手动拉起。',
    '- 症状 C：证据指向环境变量或路径配置错误（如 `WBSWITCH_DATA_DIR`/`WBSWITCH_PORT` 写错、plist/启动脚本里写死的路径已失效）→ 先备份涉及文件，修正**配置源头**（plist、启动脚本、快捷方式或系统环境变量），而不是只在当前 shell 临时 export 掩盖问题，然后经官方入口重启验证。',
    '- 症状 D：`cdp.connected:false` 或 `client.needsDebugRelaunch:true` → 先调 `/api/inject` 触发后台重连 CDP。**不要直接强杀或重启客户端**（可能丢未发送草稿或打断正在跑的任务）；同时留意权限不一致（如 Windows 客户端用管理员权限运行、后台非管理员）。重连失败时向用户说明原因，征得明确同意后再引导经启动器重启客户端。',
    '- 症状 E：确认配置文件 JSON 损坏 → 先复制备份到独立备份目录（别删原文件），再参考 `.bak` 或默认值修复语法、保持任务 id 不变；动手前确认你改的是**进程实际使用的那个 DATA_DIR** 里的文件。',
    '',
    '【安全红线（必须遵守）】',
    '- 不打印、上传或外传 accessToken / refreshToken / Cookie / `.api-token` 原文。',
    '- 不删除账号备份、会话记录、会话血缘或自动化列表；不直接手改 `automations.json`（除非备份后仅修 JSON 语法且保持任务 id 不变）。',
    '- 不执行 `git commit` / `git push`，不做与恢复插件无关的代码重构或其他软件配置改动。',
    '',
    '【收尾必附：可直接提交的「脱敏反馈总结」】',
    '无论是否修好，都必须在最后额外输出一份反馈总结，**单独放在单个 ```markdown 代码围栏里**（方便用户一键复制贴到项目 Issues 或发给开发者），结构严格如下：',
    '```markdown',
    '### WorkDaddy 故障反馈总结',
    '- 环境：{操作系统/架构} | 客户端：{WorkBuddy 国内版/国际版/CodeBuddy 及核实到的版本} | 插件：{版本/buildId 若有} | Profile：{仅 profileId 类型，不写账号 uid}',
    '- 现象：{异常表现 + 触发场景，1–2 句}',
    '- 根因与关键报错（已脱敏）：',
    '  {1–2 句大白话根因；未定位则写「未完全定位，已排除…」}',
    '  {最多 3 行关键报错原文片段（错误名 + 核心 message），脱敏后放入}',
    '- 已尝试的处理与结果：{做了哪几步 → 已恢复 / 部分恢复 / 未恢复，附关键验证结果如 status ok 或 mounted}',
    '- 解决方案 / 给开发者的建议：{已修好：给其他用户的规避或操作步骤；未修好或疑似插件缺陷：标明「疑似代码缺陷」，写明建议开发者排查的模块/方向与复现条件}',
    '```',
    '这份总结的脱敏红线（贴进公开 Issue 前必须逐项自查，宁可少写不可泄露）：',
    '- 绝对禁止出现任何 access_token / refresh_token / id_token / Authorization / Cookie / `.api-token` 的值，或三段点分 JWT 字符串：统一替换为 `<REDACTED_TOKEN>`，**不要写前几位+后几位**。整份总结控制在 25 行以内，不整段粘贴长堆栈或日志文件。',
    '- 绝对禁止出现账号 uid、用户 ID、手机号、邮箱、真实姓名/昵称、会话标题或聊天内容（uid 用 `<UID>`、手机号用 `<PHONE>`、邮箱用 `<EMAIL>` 代替，昵称与聊天内容直接不写）。',
    '- 路径里的本机登录用户名必须脱敏：把用户主目录整体替换为 `<HOME>`（例如 `/Users/张三/...` 写成 `<HOME>/...`、`C:\\Users\\张三\\...` 写成 `<HOME>\\...`），不要把 `/Users/<真实名字>` 直接贴出来；非本机回环 IP 替换为 `<IP>`（`127.0.0.1` 可保留）。',
    '',
    '【验收与汇报】',
    '- 用现场证据闭环验收：真实端口 `/api/status` 返回 `ok:true`、目标 Profile 只有一个健康 daemon 进程、`/api/inject` 返回 `ok:true,mounted:true`（或页面 `.wbs-fab` 确实存在）。',
    '- 用大白话给用户总结：根因是什么（附关键证据，例如哪个环境变量或进程指到了哪里）→ 你改了哪几处 → 现在是否恢复 → 以后在「自动化」页可用「插件自查修复」一键发起。若没修好，说明卡在哪一步、关键报错（脱敏）与下一步建议。',
  ].join('\n');
}

function writeSelfRepairGuide(dataDir) {
  // best-effort：若 DATA_DIR 不可写或本身配置错误，绝不影响提示词生成与 Agent 启动。
  try {
    const dir = String(dataDir || '').trim();
    if (!dir) return null;
    return writeGuideFile(path.join(dir, GUIDE_FILENAME), buildSelfRepairGuide());
  } catch (_) {
    return null;
  }
}

module.exports = {
  SELF_REPAIR_TASK_ID,
  GUIDE_FILENAME,
  buildSelfRepairGuide,
  buildSelfRepairPrompt,
  writeSelfRepairGuide,
};
