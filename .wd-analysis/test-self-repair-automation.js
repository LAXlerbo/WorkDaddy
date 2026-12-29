'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const auto = require(path.join(ROOT, 'scripts', 'automation.js'));
const guide = require(path.join(ROOT, 'scripts', 'self-repair-guide.js'));

let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); process.exitCode = 1; }
}
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const presetPath = path.join(ROOT, 'scripts/builtin/automations/plugin-self-repair.json');
const preset = JSON.parse(fs.readFileSync(presetPath, 'utf8'));

function tmpDir() { return fs.mkdtempSync(path.join(os.tmpdir(), 'wd-self-repair-test-')); }

function makePorts(scenario) {
  const state = { injected: !!scenario.alreadyHealthy, posts: [], gets: [], toasts: [], logs: [] };
  return {
    state,
    options: {
      httpRequest: async (req) => {
        if (req.method === 'POST') {
          state.posts.push(req.url);
          if (!scenario.healWorks) return { ok: false, status: 500, json: { ok: false } };
          state.injected = true;
          return { ok: true, status: 200, json: { ok: true, mounted: true } };
        }
        state.gets.push(req.url);
        if (!scenario.statusOk) throw new Error('HTTP 请求失败');
        return { ok: true, status: 200, json: { ok: true, client: { running: true, standby: false } } };
      },
      domAction: async (op) => {
        if (op === 'dom.find') {
          if (!state.injected) throw new Error('未找到页面元素');
          return { visible: true };
        }
        throw new Error('unexpected dom op ' + op);
      },
      notifyToast: async (level, message, detail) => {
        state.toasts.push({ level, message, id: detail.id });
        return { ok: true };
      },
      log: (line) => state.logs.push(String(line)),
    },
  };
}

function walkSteps(steps, fn) {
  (steps || []).forEach((s) => {
    fn(s);
    walkSteps(s.steps, fn);
    walkSteps(s.then, fn);
    walkSteps(s.else, fn);
    walkSteps(s.onError, fn);
  });
}

(async () => {
  // A. 预设结构与安装升级
  const validated = auto.validateTask(preset);
  ok(validated.id === 'plugin-self-repair' && validated.enabled === true && validated.schemaVersion === 3, '预设通过 validateTask 校验且默认启用');
  ok(validated.trigger.type === 'panelOpened' && validated.schedule.type === 'interval' && validated.schedule.minutes === 30, '触发方式为打开面板 + 30 分钟间隔巡检');

  const forbiddenOps = new Set(['session.create', 'session.send', 'session.sendCurrent', 'dom.type', 'account.forEach', 'account.failoverContinue']);
  const usedOps = new Set();
  walkSteps(preset.steps, (s) => usedOps.add(s.op));
  ok(!Array.from(usedOps).some((op) => forbiddenOps.has(op)), '预设不含切号、自动发消息或键入文字的副作用步骤');
  let toastCount = 0;
  walkSteps(preset.steps, (s) => {
    if (s.op === 'notify.toast') {
      toastCount++;
      if (!s.id || s.id.startsWith('{{')) toastCount += 100; // 必须有固定 id 防叠弹
    }
  });
  ok(toastCount === 2, '两条通知均使用固定 id 复用同一 toast，不叠加轰炸');

  const tmp = tmpDir();
  try {
    const r1 = auto.installBuiltinTask(tmp, presetPath);
    const r2 = auto.installBuiltinTask(tmp, presetPath);
    const tasks = auto.readAutomations(tmp);
    ok(r1.status === 'installed' && r2.status === 'skipped' && tasks.length === 1, 'installBuiltinTask 首次安装成功、重复安装幂等跳过');
    const markers = JSON.parse(fs.readFileSync(path.join(tmp, 'automation-builtins.json'), 'utf8'));
    ok(markers['plugin-self-repair'] && markers['plugin-self-repair'].managed === true, '内置标记 managed:true 已写入');

    // B. 真跑 executeTask 验证四种路径
    const pValid = auto.validateTask(preset);

    const s1 = makePorts({ statusOk: true, alreadyHealthy: true, healWorks: true });
    await auto.executeTask(pValid, s1.options);
    ok(s1.state.posts.length === 0 && s1.state.toasts.length === 0, '健康场景：只读检查通过，不重注入、不弹窗打扰');

    const s2 = makePorts({ statusOk: true, alreadyHealthy: false, healWorks: true });
    await auto.executeTask(pValid, s2.options);
    ok(s2.state.posts.length === 1 && s2.state.toasts.length === 1 && s2.state.toasts[0].level === 'success' && s2.state.toasts[0].id === 'wbs-self-repair-healed', '面板丢失但可自愈场景：调一次 /api/inject 后提示已恢复');

    const s3 = makePorts({ statusOk: true, alreadyHealthy: false, healWorks: false });
    await auto.executeTask(pValid, s3.options);
    ok(s3.state.posts.length === 1 && s3.state.toasts.length === 1 && s3.state.toasts[0].level === 'warning' && s3.state.toasts[0].id === 'wbs-self-repair-alert' && /Agent/.test(s3.state.toasts[0].message) && s3.state.toasts[0].message.includes('插件自查修复'), '自愈失败场景：只弹一次 warning 并明确引导到 Agent 自查修复入口');

    const s4 = makePorts({ statusOk: false, alreadyHealthy: false, healWorks: true });
    await auto.executeTask(pValid, s4.options);
    ok(s4.state.posts.length === 1 && s4.state.toasts.length === 1 && s4.state.toasts[0].level === 'success', '状态接口初始异常但可恢复场景：捕获异常进入自愈且恢复成功');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  // C. 通用提示词：环境变量免疫、零本机路径锚定、跨平台自主取证方法、手册 best-effort
  const zhPrompt = guide.buildSelfRepairPrompt('zh');
  ok(zhPrompt.includes('Get-CimInstance Win32_Process') && zhPrompt.includes('lsof') && zhPrompt.includes('curl.exe') && zhPrompt.includes('watchdog.js'), '中文提示词自带 Windows/macOS 双平台现场取证命令指引');
  ok(zhPrompt.includes('WBSWITCH_DATA_DIR') && zhPrompt.includes('WBSWITCH_PORT') && zhPrompt.includes('只作为排查起点线索') && zhPrompt.includes('环境变量'), '明确警示默认端口/目录可能是病根，须从实际监听与打开文件核实');
  ok(!zhPrompt.includes(os.homedir()) && !zhPrompt.includes(ROOT) && !/\/Users\/(?!张三|<)[^\s\/]+/.test(zhPrompt) && !/C:\\Users\\(?!(?:张三|<))[^\\\s]+/.test(zhPrompt), '提示词不含真实用户名目录或仓库绝对路径（仅占位示例除外）');
  ok(zhPrompt.includes('/api/status') && zhPrompt.includes('/api/inject') && zhPrompt.includes('.wbs-fab') && zhPrompt.includes('automations.json') && zhPrompt.includes('taskkill /IM node.exe'), '保留状态/注入接口、悬浮球验收点与安全红线');

  const savedEnv = { d: process.env.WBSWITCH_DATA_DIR, p: process.env.WBSWITCH_PORT, pr: process.env.WBSWITCH_PROFILE };
  try {
    process.env.WBSWITCH_DATA_DIR = '/tmp/wrong-env-data-dir-should-not-leak';
    process.env.WBSWITCH_PORT = '59999';
    process.env.WBSWITCH_PROFILE = 'codebuddy-intl';
    const pollutedPrompt = guide.buildSelfRepairPrompt('zh');
    ok(pollutedPrompt === zhPrompt && !pollutedPrompt.includes('wrong-env-data-dir-should-not-leak') && !pollutedPrompt.includes('59999'), '修改进程 WBSWITCH_* 环境变量后提示词逐字不变（零环境快照泄漏）');
  } finally {
    if (savedEnv.d === undefined) delete process.env.WBSWITCH_DATA_DIR; else process.env.WBSWITCH_DATA_DIR = savedEnv.d;
    if (savedEnv.p === undefined) delete process.env.WBSWITCH_PORT; else process.env.WBSWITCH_PORT = savedEnv.p;
    if (savedEnv.pr === undefined) delete process.env.WBSWITCH_PROFILE; else process.env.WBSWITCH_PROFILE = savedEnv.pr;
  }

  ok(zhPrompt.includes('```markdown') && zhPrompt.includes('脱敏反馈总结') && zhPrompt.includes('<REDACTED_TOKEN>') && zhPrompt.includes('<PHONE>') && zhPrompt.includes('<EMAIL>') && zhPrompt.includes('<HOME>'), '中文提示词要求结尾输出独立 markdown 围栏的脱敏反馈总结模板');
  ok(zhPrompt.includes('不要写前几位+后几位') && zhPrompt.includes('25 行以内') && zhPrompt.includes('会话标题或聊天内容') && zhPrompt.includes('疑似代码缺陷'), '脱敏规则覆盖禁止片段式 token、行数上限、禁贴聊天内容并要求区分用户规避与疑似缺陷建议');

  const enPrompt = guide.buildSelfRepairPrompt('en');
  ok(enPrompt.includes('Get-CimInstance') && enPrompt.includes('lsof') && !enPrompt.includes(os.homedir()) && enPrompt.includes('<actual-port>') && enPrompt.includes('```markdown') && enPrompt.includes('<REDACTED_TOKEN>'), '英文提示词同为通用自主取证版、无本机路径且含脱敏反馈块');

  const gTmp = tmpDir();
  try {
    const guideFile = guide.writeSelfRepairGuide(gTmp);
    ok(guideFile === path.join(gTmp, 'self-repair-guide.md') && fs.existsSync(guideFile) && fs.readFileSync(guideFile, 'utf8').includes('不预填任何机器专属路径'), '手册落盘成功且内容同为通用方法论');
    const blockerFile = path.join(gTmp, 'not-a-dir');
    fs.writeFileSync(blockerFile, 'x');
    const failedWrite = guide.writeSelfRepairGuide(path.join(blockerFile, 'sub'));
    ok(failedWrite === null, 'DATA_DIR 不可写/路径非法时 writeSelfRepairGuide 静默返回 null 不抛错（不拖累 Agent 启动）');
  } finally {
    fs.rmSync(gTmp, { recursive: true, force: true });
  }

  // D. 静态接线、构建产物与格式纪律
  const daemonSrc = read('scripts/daemon.js');
  ok(daemonSrc.includes("require('./self-repair-guide.js')") && daemonSrc.includes("p === '/api/self-repair/agent'") && daemonSrc.includes("p === '/api/self-repair/prompt'") && !daemonSrc.includes('buildLocalSelfRepairInfo'), 'daemon require 与两个 /api/self-repair 路由已接线且不再注入本机环境快照');
  ok(daemonSrc.includes("'plugin-self-repair.json'") && daemonSrc.includes("http://workdaddy.local/") && daemonSrc.includes('openNewAutomationAgentTask(prompt)'), 'daemon 启动安装内置巡检预设且支持 workdaddy.local 动态端口别名');

  const macSh = read('scripts/build-mac-dmg.sh');
  ok((macSh.match(/self-repair-guide\.js/g) || []).length === 2, 'mac 打包白名单两处均登记 self-repair-guide.js');
  execFileSync('bash', ['-n', path.join(ROOT, 'scripts/build-mac-dmg.sh')]);
  execFileSync(process.execPath, ['--check', path.join(ROOT, 'scripts/self-repair-guide.js')]);
  execFileSync(process.execPath, ['--check', path.join(ROOT, 'scripts/daemon.js')]);
  ok(true, 'shell bash -n 与 daemon/self-repair-guide node --check 语法通过');

  const panelSrc = read('panel-src/js/05-insights-tabs-automation.js');
  const builtInject = read('scripts/inject.js');
  ok(panelSrc.includes('id="wbs-auto-self-repair"') && builtInject.includes('wbs-auto-self-repair-submit') && builtInject.includes('/api/self-repair/agent'), '面板源码与重建 inject.js 均含自查修复按钮、弹窗与提交逻辑');

  const cssText = read('panel-src/ui/20-shell-automation.css');
  const selfRules = cssText.split(/\r?\n/).filter((l) => l.includes('.wbs-self-repair-points'));
  ok(selfRules.length === 2 && selfRules.every((l) => !l.includes("'") && !l.includes('\\') && l.endsWith('}')), '新增 CSS 规则符合构建器安全约束');

  const newFilesBuf = [fs.readFileSync(path.join(ROOT, 'scripts/self-repair-guide.js')), fs.readFileSync(presetPath)];
  const uniformEol = (b) => { const s = b.toString('binary'); const crlf = (s.match(/\r\n/g) || []).length; const lf = (s.match(/(?<!\r)\n/g) || []).length; const cr = (s.match(/\r(?!\n)/g) || []).length; return cr === 0 && ((crlf > 0 && lf === 0) || (lf > 0 && crlf === 0)); };
  ok(newFilesBuf.every(uniformEol), '新增 daemon 侧脚本与预设 JSON 行尾纯一（跨平台 checkout 不混用 CRLF/LF）');

  console.log('test-self-repair-automation: ' + pass + ' passed, ' + failed + ' failed');
  if (failed) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
