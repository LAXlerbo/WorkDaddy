'use strict';
// 跨渠道/版本一致性：hook 与 MCP 独立进程必须按 profile 解析各自数据根与库，不串用国内版路径。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const ck = require('../scripts/ck-memory');
const profiles = require('../scripts/profiles.js');
const tmp = fs.mkdtempSync(path.join(__dirname, 'memory-cross-channel-'));
let passed = 0;
function check(name, ok) { assert.ok(ok, name); passed++; console.log('  ok  ' + name); }

async function main() {
const cn = profiles.getProfile('workbuddy-cn');
const ai = profiles.getProfile('workbuddy-ai');
check('国内版与国际版数据根和会话库各自独立',
  cn.dataRoot !== ai.dataRoot && cn.sessionDb !== ai.sessionDb &&
  cn.sessionDb === path.join(cn.dataRoot, 'workbuddy.db') &&
  ai.sessionDb === path.join(ai.dataRoot, 'workbuddy.db'));
check('国内版与国际版模型配置各自独立', cn.modelsFile !== ai.modelsFile);
const cb = profiles.getProfile('codebuddy-cn');
check('CodeBuddy CN 会话库指向实际的 ~/.codebuddy/codebuddy.db',
  cb.sessionDb === path.join(cb.dataRoot, 'codebuddy.db') && cb.sessionDb !== cn.sessionDb && cb.sessionDb !== ai.sessionDb);
// userDataRoot 的平台父目录不同：macOS 在 Library/Application Support，Windows 在 %APPDATA%。
const expectedUserDataParent = process.platform === 'win32' ? process.env.APPDATA || '' : path.join(os.homedir(), 'Library', 'Application Support');
check('CodeBuddy CN userDataRoot 指向实际的 CodeBuddy CN 并保留更名目录候选',
  path.basename(cb.userDataRoot) === 'CodeBuddy CN' &&
  (!expectedUserDataParent || path.dirname(cb.userDataRoot).toLowerCase() === path.dirname(path.join(expectedUserDataParent, 'CodeBuddy CN')).toLowerCase()) &&
  (cb.legacyUserDataRoots || []).some(r => path.basename(r) === 'WorkBuddy Code CN'));

function setupProfile(id, dataRoot, dataDir) {
  fs.mkdirSync(dataRoot, { recursive: true });
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(path.join(dataRoot, 'settings.json'), JSON.stringify({ hooks: {} }));
  fs.writeFileSync(path.join(dataRoot, 'mcp.json'), JSON.stringify({ mcpServers: {} }));
  ck.configure({ dataRoot, dataDir, profile: id, log: () => {} });
  return { hook: ck.ensureHookConfig(), mcp: ck.ensureMcpConfig() };
}

const cnRoot = path.join(tmp, 'cn-home'), cnData = path.join(tmp, 'cn-data');
const aiRoot = path.join(tmp, 'ai-home'), aiData = path.join(tmp, 'ai-data');
const cnReg = setupProfile('workbuddy-cn', cnRoot, cnData);
const aiReg = setupProfile('workbuddy-ai', aiRoot, aiData);
const cnHook = JSON.parse(fs.readFileSync(path.join(cnRoot, 'settings.json'), 'utf8')).hooks.UserPromptSubmit[0].hooks[0].command;
const aiHook = JSON.parse(fs.readFileSync(path.join(aiRoot, 'settings.json'), 'utf8')).hooks.UserPromptSubmit[0].hooks[0].command;
check('国内版 hook 命令固化 workbuddy-cn 与对应数据目录',
  cnReg.hook.ok && cnHook.includes('--profile=workbuddy-cn') && cnHook.includes('--data-dir="' + cnData + '"'));
check('国际版 hook 命令固化 workbuddy-ai 与对应数据目录',
  aiReg.hook.ok && aiHook.includes('--profile=workbuddy-ai') && aiHook.includes('--data-dir="' + aiData + '"'));
check('两渠道 hook 命令不串用', cnHook !== aiHook && !aiHook.includes('--profile=workbuddy-cn'));

const cnMcp = JSON.parse(fs.readFileSync(path.join(cnRoot, 'mcp.json'), 'utf8')).mcpServers['ck-memory'];
const aiMcp = JSON.parse(fs.readFileSync(path.join(aiRoot, 'mcp.json'), 'utf8')).mcpServers['ck-memory'];
check('MCP 注册参数按渠道固化 profile 与数据目录',
  cnMcp.args.includes('--profile=workbuddy-cn') && cnMcp.args.includes('--data-dir=' + cnData) &&
  aiMcp.args.includes('--profile=workbuddy-ai') && aiMcp.args.includes('--data-dir=' + aiData));

// 老版本 MCP 条目（无 profile 参数）必须被幂等升级
const mcpFile = path.join(aiRoot, 'mcp.json');
const oldCfg = JSON.parse(fs.readFileSync(mcpFile, 'utf8'));
oldCfg.mcpServers['ck-memory'] = { command: process.execPath, args: ['--no-warnings', path.join(__dirname, '../scripts/ck-mcp.js')] };
fs.writeFileSync(mcpFile, JSON.stringify(oldCfg));
check('老 MCP 条目自动补齐渠道参数', ck.ensureMcpConfig().changed === true &&
  JSON.parse(fs.readFileSync(mcpFile, 'utf8')).mcpServers['ck-memory'].args.includes('--profile=workbuddy-ai'));
check('补齐后重复调用不再改动', ck.ensureMcpConfig().changed === false);

const hookSrc = fs.readFileSync(path.join(__dirname, '../scripts/ck-hook-prompt.js'), 'utf8');
const mcpSrc = fs.readFileSync(path.join(__dirname, '../scripts/ck-mcp.js'), 'utf8');
check('hook 源码不再硬编码 ~/.workbuddy 作为 dataRoot',
  !hookSrc.includes("dataRoot: path.join(os.homedir(), '.workbuddy')") && hookSrc.includes('profiles.getProfile('));
check('MCP 源码支持 profile / data-dir 参数', mcpSrc.includes("startsWith('--profile=')") && mcpSrc.includes('ck.configureFromArgs('));

// 真进程回放：传国际版参数，hook 应把 last-inject.json 写进指定 dataDir，而不是国内版目录
const hookData = path.join(tmp, 'hook-run-data');
fs.mkdirSync(path.join(hookData, 'ck-memory'), { recursive: true });
const run = spawnSync(process.execPath, [
  path.join(__dirname, '../scripts/ck-hook-prompt.js'),
  '--profile=workbuddy-ai', '--data-dir=' + hookData,
], { input: '{}', encoding: 'utf8', timeout: 15000 });
check('hook 独立进程按参数写指定数据目录且安全退出',
  run.status === 0 && !run.stdout.trim() &&
  fs.existsSync(path.join(hookData, 'ck-memory', 'last-inject.json')));
}

main().then(() => console.log(`==== test-memory-cross-channel: ${passed} passed, 0 failed ====`))
  .catch(e => { console.error(e); process.exitCode = 1; })
  .finally(() => {
    // Windows 上 SQLite 句柄释放有延迟，删临时目录可能 EBUSY/EPERM；
    // 清理失败不能掩盖真实测试结论，重试一次后静默放弃残留目录。
    for (let i = 0; i < 2; i++) {
      try { fs.rmSync(tmp, { recursive: true, force: true }); break; }
      catch (_) {}
    }
  });
