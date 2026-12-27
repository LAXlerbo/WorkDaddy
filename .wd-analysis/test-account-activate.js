/**
 * test-account-activate.js —— 2026-12-15 「连续登录自动补活跃」回归套件
 *
 * 覆盖：
 *   A  account.activate op 真跑（按账号调用、prompt/model 透传、saveAs、缺能力报错）
 *   B  daemon 接线（路由与自动化共用一份实现、路由 ok:true 契约不变、端口在无活跃时抛错）
 *   C  内置任务与面板文案（安装清单 / schema 校验 / 不切号不碰 renderer / i18n 词典）
 *
 * 跑法：node .wd-analysis/test-account-activate.js
 */
const fs = require('fs');
const path = require('path');
const automation = require('../scripts/automation.js');

const repo = path.join(__dirname, '..');
const normalize = (text) => String(text).replace(/\r\n/g, '\n');
const daemonSrc = normalize(fs.readFileSync(path.join(repo, 'scripts', 'daemon.js'), 'utf8'));
const injectSrc = normalize(fs.readFileSync(path.join(repo, 'scripts', 'inject.js'), 'utf8'));
const preset = JSON.parse(fs.readFileSync(path.join(repo, 'scripts', 'builtin', 'automations', 'daily-account-activate.json'), 'utf8'));

let pass = 0;
const failures = [];
function ok(cond, label, extra) {
  if (cond) { pass += 1; console.log('  ok   ' + label); }
  else {
    failures.push(label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
    console.log('  FAIL ' + label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra)));
  }
}
function section(title) { console.log('\n--- ' + title + ' ---'); }

(async () => {
  section('A. account.activate op 真跑');

  ok(automation.SUPPORTED_OPS.has('account.activate'), 'A0 ⭐ op 已注册（SUPPORTED_OPS 取自 CAPABILITIES，漏登记就永远用不了）');
  ok(automation.validateTask({
    schemaVersion: 2, id: 't-act', name: 't', enabled: false,
    trigger: { type: 'manual' }, schedule: { type: 'manual' }, variables: {},
    steps: [{ op: 'account.forEach', accounts: 'all', switch: false, steps: [{ op: 'account.activate', saveAs: 'act' }] }],
    onSuccess: [], onFailure: [],
  }), 'A1 validateTask 接受 account.activate');

  const ACCOUNTS = [{ uid: 'u1', nickname: '甲' }, { uid: 'u2', nickname: '乙' }];
  const calls = [];
  const logs = [];
  const baseDeps = {
    listAccounts: async () => ACCOUNTS,
    currentAccount: async () => ACCOUNTS[0],
    getState: async () => undefined,
    setState: async () => {},
    log: (line) => logs.push(String(line)),
    now: 1700000000000,
    accountActivate: async (account, detail) => {
      calls.push({ uid: account.uid, detail: detail || {} });
      return { ok: true, uid: account.uid, activated: account.uid === 'u1', alreadyActive: account.uid !== 'u1' };
    },
  };
  const task = {
    schemaVersion: 2, id: 't-act-run', name: 't', enabled: false,
    trigger: { type: 'manual' }, schedule: { type: 'manual' }, variables: {},
    steps: [{
      op: 'account.forEach', accounts: 'all', switch: false,
      steps: [
        { op: 'account.activate', saveAs: 'act', prompt: '你好', model: 'deepseek-r1' },
        { op: 'log.write', message: 'act:{ok}', params: { ok: '{{vars.act.activated}}' } },
      ],
    }],
    onSuccess: [], onFailure: [],
  };
  await automation.executeTask(task, baseDeps);
  ok(calls.length === 2, 'A2 对每个账号各调用一次 accountActivate', calls.length);
  ok(calls.map((c) => c.uid).join(',') === 'u1,u2', 'A3 账号上下文正确（account.forEach 内拿到循环账号）', calls.map((c) => c.uid));
  ok(calls.every((c) => c.detail.prompt === '你好' && c.detail.model === 'deepseek-r1'),
    'A4 ⭐ prompt/model 从步骤透传到 daemon 端口', calls.map((c) => c.detail));
  ok(logs.some((line) => /act:true/.test(line)) && logs.some((line) => /act:false/.test(line)),
    'A5 ⭐ saveAs 生效：{{vars.act.activated}} 被后续步骤读到', logs.filter((l) => l.indexOf('act:') === 0));

  let threw = false;
  try {
    await automation.executeTask(task, Object.assign({}, baseDeps, { accountActivate: undefined }));
  } catch (_) { threw = true; }
  ok(threw, 'A6 没有 accountActivate 能力时明确报错（不静默跳过）');

  section('B. daemon 接线');

  ok((daemonSrc.match(/await activateAccountForGrowth\(/g) || []).length === 2,
    'B0 ⭐⭐ 路由与自动化端口都走同一份实现（避免两处各写一遍走样）',
    (daemonSrc.match(/await activateAccountForGrowth\(/g) || []).length);
  ok(daemonSrc.indexOf('return json(res, 200, Object.assign({}, result, { ok: true }));') > 0,
    'B1 ⭐ /api/growth/activate 的历史契约「200 + ok:true」保持不变（即使未记为活跃）');
  const portAt = daemonSrc.indexOf('accountActivate: async (account, detail) =>');
  const throwAt = daemonSrc.indexOf("throw new Error('会话已发起，但今日仍未记录为活跃')", portAt);
  ok(portAt > 0 && throwAt > portAt && throwAt - portAt < 800,
    'B2 ⭐ 自动化端口在未激活时抛错（logic.catch / 运行台账能看到失败）');
  ok(daemonSrc.indexOf("appendRunLog('account:activate:'") > 0,
    'B3 端口写运行日志：skipped / success / failed 三态可追溯');
  ok((daemonSrc.indexOf("fetchGrowthTodayActive(token, { apiHost: PROFILE.apiHost })") > 0
      || daemonSrc.indexOf('fetchGrowthTodayActive(token, { apiHost })') > 0)
    && daemonSrc.indexOf("if (before.is_active) return { ok: true, uid, activated: false, alreadyActive: true") > 0,
    'B4 ⭐ 当天已活跃零请求（heatmap 先查，跳过时不发任何会话）');
  ok(daemonSrc.indexOf("purpose: 'growth-activate'") > 0,
    'B5 最小会话走 growth-activate 用途（不串到 completion-report 的 2000 字提示词口径）');

  section('C. 内置任务与面板文案');

  ok(preset.id === 'daily-account-activate' && preset.enabled === false,
    'C0 内置任务 id 唯一且默认关闭（会花积分，需用户主动开）', { id: preset.id, enabled: preset.enabled });
  ok(preset.trigger.types.join(',') === 'clientLoaded,panelOpened' && preset.schedule.minutes === 60,
    'C1 触发节奏与签到一致：加载 / 开面板 / 每小时', { t: preset.trigger.types, s: preset.schedule });
  ok(automation.validateTask(preset), 'C2 内置任务通过 schema 校验（能装得进自动化引擎）');
  const stepText = JSON.stringify(preset.steps);
  ok(/"op":"account\.activate"/.test(stepText) && !/"switch":true/.test(stepText) && !/"op":"session\./.test(stepText),
    'C3 ⭐ 不切号、不走 session./dom. ⇒ 不会撞会话同步，也不抢渲染器租约');
  ok(daemonSrc.indexOf("'daily-account-activate.json'") > 0,
    'C4 workbuddy-cn 启动时安装该内置任务');
  ok(injectSrc.indexOf("'daily-account-activate'") > 0,
    'C5 面板把它识别为内置任务（不会被当成用户自建任务改坏）');
  ok(injectSrc.indexOf('"循环账号自动补连续登录"') > 0
    && injectSrc.indexOf('"Keep daily streaks across accounts"') > 0,
    'C6 中英文案都进词典（英文模式不会渲染成 undefined）');

  console.log('\n===== 结果：' + pass + ' 通过 / ' + failures.length + ' 失败 =====');
  if (failures.length) {
    for (const f of failures) console.log('  - ' + f);
    process.exitCode = 1;
  }
})();
