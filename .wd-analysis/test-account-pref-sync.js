const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const mod = require('../scripts/account-pref-sync.js');

let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); process.exitCode = 1; }
}

function makePage({ uid = 'u-target', localInit = {}, inspectSource = 'user' } = {}) {
  let now = 1000000;
  const store = Object.assign(Object.create(null), localInit);
  const setCalls = [];
  const localStorage = {
    get length() { return Object.keys(store).length; },
    key(i) { return Object.keys(store)[i] || null; },
    getItem(k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem(k, v) { store[k] = String(v); },
  };
  const sandbox = {
    localStorage,
    Date: { now: () => now },
    setTimeout: (fn, ms) => { now += Number(ms) || 0; fn(); return 1; },
    wb: {
      config: {
        inspect: async () => ({ source: inspectSource, userValue: 'model-from-source' }),
        setPreference: async (k, v) => { setCalls.push({ k, v }); },
      },
      account: { profile: async () => ({ uid }) },
    },
  };
  sandbox.globalThis = sandbox;
  return { sandbox, store, setCalls, eval: (expr) => vm.runInNewContext(expr, sandbox) };
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-apref-'));
  try {
    ok(mod.readConfig(tmp).enabled === false, '新环境默认关闭');
    fs.writeFileSync(path.join(tmp, 'account-pref-sync.json'), '{bad json');
    ok(mod.readConfig(tmp).enabled === false, '配置文件损坏时 fail-closed 保持关闭');
    mod.setEnabled(tmp, true);
    ok(mod.readConfig(tmp).enabled === true, 'setEnabled(true) 持久化生效');
    mod.setEnabled(tmp, false);
    ok(mod.readConfig(tmp).enabled === false, 'setEnabled(false) 持久化生效');

    const clean = mod.sanitizeSnapshot({
      prefs: [
        { key: 'defaultModelId', value: 'gpt-x' },
        { key: 'sandboxSafetyEnabled', value: 'false' },
        { key: 'localTaskPermissionMode', value: 'allow-all' },
      ],
      localEntries: [
        { key: 'cb-newtask:model:', value: '{"id":"m1"}' },
        { key: 'cb-effort:by-model:', value: '{"m1":"high"}' },
        { key: 'cb-thinking-pref:by-model:', value: '{"m1":true}' },
        { key: 'workbuddy.other:', value: 'should-drop' },
      ],
    }, 'u-target');
    ok(clean.prefs.length === 1 && clean.prefs[0].value === 'gpt-x', 'sanitizeSnapshot 只保留 defaultModelId 且拒绝权限键');
    ok(clean.localEntries.length === 3 && clean.localEntries.every((x) => x.key.endsWith(':u-target')), '三个模型/思考强度前缀全部改写为目标 uid 后缀');
    let uidErr = false;
    try { mod.sanitizeSnapshot({}, ''); } catch (_) { uidErr = true; }
    ok(uidErr, '目标 uid 缺失时 sanitizeSnapshot 拒绝执行');

    // [B] 页面表达式真跑（VM）：只抓源 uid 的三个键，不串其它账号
    const page = makePage({
      uid: 'u-src',
      localInit: {
        'cb-newtask:model:u-src': '{"id":"src-model"}',
        'cb-effort:by-model:u-src': '{"src-model":"high"}',
        'cb-thinking-pref:by-model:u-src': '{"src-model":true}',
        'cb-newtask:model:u-other': '{"id":"other-model"}',
      },
    });
    const snapRaw = await page.eval(mod.buildSnapshotExpression('u-src'));
    ok(snapRaw.ok === true && snapRaw.localEntries.length === 3 && snapRaw.localEntries.every((x) => mod.LOCAL_PREFIXES.includes(x.key)), '快照表达式只抓源 uid 的三个键，不带其它账号');
    const snapForTarget = mod.sanitizeSnapshot(snapRaw, 'u-target');
    await page.eval(mod.buildPreWriteLocalExpression(snapForTarget.localEntries));
    ok(page.store['cb-newtask:model:u-target'] === '{"id":"src-model"}' && page.store['cb-newtask:model:u-src'] === '{"id":"src-model"}' && page.store['cb-newtask:model:u-other'] === '{"id":"other-model"}', '切号前预写只写目标 uid 键，源账号与其他账号键原样不动');

    // [C] 后置 apply：账号校验、写入、fail-closed
    const targetPage = makePage({ uid: 'u-target' });
    const applyOk = await targetPage.eval(mod.buildApplyExpression(snapForTarget, 'u-target'));
    ok(applyOk.ok === true && applyOk.applied.join(',') === 'defaultModelId' && targetPage.setCalls.length === 1, '目标账号就绪后写入 defaultModelId 成功');
    const wrongPage = makePage({ uid: 'u-src', localInit: { 'cb-effort:by-model:u-target': 'keep' } });
    const wrong = await wrongPage.eval(mod.buildApplyExpression(snapForTarget, 'u-target'));
    ok(wrong.ok === false && wrong.reason === 'account-not-ready' && wrongPage.setCalls.length === 0 && wrongPage.store['cb-effort:by-model:u-target'] === 'keep', '红线：页面仍停在源账号时绝不写目标配置');

    // [D] 静态接线与打包守卫
    const daemonSrc = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'daemon.js'), 'utf8');
    ok(daemonSrc.includes("require('./account-pref-sync.js')") && daemonSrc.includes("p === '/api/account-pref-sync'") && daemonSrc.includes("p === '/api/account-pref-sync-set'"), 'daemon require 与 GET/POST 路由已接线');
    const autoFn = daemonSrc.slice(daemonSrc.indexOf('function automationSwitchAccount('));
    const autoFnSlice = autoFn.slice(0, 3200);
    ok(autoFnSlice.indexOf('captureAccountPrefSyncSnapshot') > 0 && autoFnSlice.indexOf('captureAccountPrefSyncSnapshot') < autoFnSlice.indexOf('switchTo(') && autoFnSlice.indexOf('applyAccountPrefSyncAfterSwitch') > autoFnSlice.indexOf('reloadWorkBuddyPage('), '自动化切号：抓快照与预写在 switchTo 前、后置应用 reload 后');
    const swIdx = daemonSrc.indexOf("p === '/api/switch'");
    const swSlice = daemonSrc.slice(swIdx, swIdx + 14000);
    ok(swSlice.indexOf('captureAccountPrefSyncSnapshot') < swSlice.indexOf('const acct = switchTo(') && swSlice.indexOf('applyAccountPrefSyncAfterSwitch') > swSlice.indexOf('await restartWorkBuddyForAccountSwitch('), '手动切号：抓快照在 switchTo 前、后置应用在重启完成后');
    const macSh = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'build-mac-dmg.sh'), 'utf8');
    ok((macSh.match(/account-pref-sync\.js/g) || []).length === 2, 'mac 打包白名单两处均登记 account-pref-sync.js');
    const injectSrc = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'inject.js'), 'utf8');
    ok(injectSrc.includes('wbs-account-pref-switch') && injectSrc.includes('/api/account-pref-sync-set'), 'inject.js 含新开关及 API 绑定');
    ok(daemonSrc.includes('模型与思考强度 localStorage 已在切号前预写 ') && daemonSrc.includes("reason: 'local-already-applied', localApplied: pending.snapshot.localEntries.length"), 'local-already-applied 分支输出预写项数日志并返回 localApplied 计数');
  } finally {
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  }
  console.log('test-account-pref-sync: ' + pass + ' passed, ' + failed + ' failed');
})().catch((e) => { console.error(e); process.exit(1); });
