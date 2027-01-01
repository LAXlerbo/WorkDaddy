'use strict';
// Optional integration suite: run with jsdom 26 in NODE_PATH. No requests leave this window.
const { JSDOM, VirtualConsole } = require('jsdom');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, '../scripts', name), 'utf8');
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push(e.message.slice(0, 160)));
const dom = new JSDOM('<html><head></head><body></body></html>', { url: 'https://panel.invalid/?conversationId=s1', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
const w = dom.window;
const $ = s => w.document.querySelector(s);
const $$ = s => Array.from(w.document.querySelectorAll(s));
const calls = [];
const demoModels = [
  {index:7,id:'atlas-pro',name:'工作助手 · 主力',vendor:'Atlas',url:'https://chat.atlas.invalid/v1',apiKey:'demo-only-placeholder',supportsToolCall:true,supportsImages:true,supportsReasoning:true},
  {index:9,id:'atlas-lite',name:'轻量对话',vendor:'Atlas',url:'https://edge.atlas.invalid/v1',supportsToolCall:true},
  {index:12,id:'studio-code-v3',name:'代码审阅与项目规划',vendor:'Studio',url:'https://models.studio.invalid/v1',supportsReasoning:true},
  {index:16,id:'studio-vision',name:'图片理解',vendor:'Studio',url:'https://images.studio.invalid/v1',supportsImages:true}
];
const demoGroups = [{id:'atlas-pro',items:[{...demoModels[0],backupId:'primary-a',name:'工作助手 · 团队配置'}, {...demoModels[0],backupId:'primary-b',name:'工作助手 · 个人配置',url:'https://alt.atlas.invalid/v1'}]}, {id:'nova-2',items:[{id:'nova-2',backupId:'other-c',name:'备用推理模型',vendor:'Nova',url:'https://nova.invalid/v1',supportsReasoning:true}]}];
let modelError = '', failModels = false;
const looks = {opacity:0.2,blur:0.1,enabled:true};
let badBlur = false, badGallery = false, badSave = false, badApply = false, pendingApply = false;
const themeWrites = [], revoked = [];
const gallery = {ok:true,currentWallpaper:'custom-demo.webp',customWallpapers:[{name:'custom-demo.webp',title:'自定义壁纸 主题'}],wallpapers:Array.from({length:12},(_,i)=>({name:'wallpaper-'+String(i+1).padStart(2,'0')+'.webp',title:'官方壁纸 '+(i+1)}))};
w.URL.createObjectURL = value => 'blob:'+value;
w.URL.revokeObjectURL = url => revoked.push(url);
let failSessionRead = false, failSessionWrite = false, failGuard = false, failUpdate = false;
const phraseDemo = [{id:'p1',text:'账号 主题'}, {id:'p2',text:'<demo>\n请整理这次迭代的验收清单，列出未完成的部分。'}, {id:'p3',text:'继续'}];
const prefs = {ok:true,stashEnabled:true,phraseEnabled:false,themeTakeoverEnabled:true,phrases:phraseDemo};
let storageJob = null, storageError = false, storageSnapshot = null, cancelledJob, readFailures = 0;
const storageDemo = {
  finishedAt: Date.now(), elapsedMs: 12500,
  totals: {bytes: 10485760, rawBytes: 12582912, dedupedFiles: 11, dedupedBytes: 2097152, files: 12000, dirs: 85, unreadable: 2},
  accounts: [{nickname:'小账户',uid:'s',sessions:1,files:98,bytes:512}, {nickname:'账号 主题',uid:'l',sessions:2,files:56,bytes:4096}],
  spaces: Array.from({length:19}, (_,i) => ({cwd:'/work/studio-'+i,bytes:1000-i,files:i,conversations:[{title:'测试工作目录 '+i},{title:'尾部检索 '+i}]})),
  conversations: [{title:'会话 主题 <demo>',cwd:'/work/space',sessions:3,bytes:456,files:4}],
  shared: [{name:'logs',bytes:12,files:1}],unattributed:{bytes:9,files:2}
};
const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
const accounts = [{ uid: 'alpha', nickname: 'Work', checkin: { ok: true }, credits: 850 }, { uid: 'beta', nickname: 'Other', credits: 120 }];
const tasks = [
  { id: 'daily-checkin', name: '每日自动签到', description: '每天 08:00 自动登录并领取积分', schemaVersion: 3, enabled: true, compatible: true, manualRunnable: false, builtinManaged: true, trigger: { type: 'schedule', types: ['manual', 'accountSwitched'], schedule: { type: 'daily', time: '08:00' } }, steps: [] },
  { id: 'weekly-report', name: '每周工作摘要', description: '整理本周会话摘要', schemaVersion: 3, enabled: true, compatible: true, manualRunnable: true, trigger: { type: 'manual', types: ['manual'] }, steps: [] },
  { id: 'keep-active', name: '保持账号活跃', description: '定时发送轻量消息', schemaVersion: 3, enabled: false, compatible: true, manualRunnable: false, trigger: { type: 'schedule', types: ['manual'], schedule: { type: 'interval', minutes: 30 } }, steps: [] },
  { id: 'mu0mg334-rate-limit-auto-switch', name: '限流换号', description: '内置入口在账号页', schemaVersion: 3, enabled: true, compatible: true, manualRunnable: false, trigger: { type: 'schedule', types: ['pageReady'], schedule: { type: 'interval', minutes: 1 } }, steps: [] }
];
const runs = [
  { id: 'run1', taskId: 'daily-checkin', status: 'running', phase: 'switching-account', startedAt: Date.now() - 4000, sync: { processed: 2, total: 5 } },
  { id: 'run0', taskId: 'weekly-report', status: 'success', startedAt: Date.now() - 3600000, finishedAt: Date.now() - 3590000 }
];
const sessions = [
  { id: 's1', title: '整理插件回归测试与发布说明', cwd: '/work/project', user_id: 'alpha', last_activity_at: Date.now() - 1000 * 60 * 12, totalBytes: 184320, autoCopySession: true },
  { id: 's2', title: '检查账号页面布局', cwd: '/work/project', user_id: 'alpha', last_activity_at: Date.now() - 1000 * 60 * 95, totalBytes: 96500 }
];
let sleepPolicy = {mode:'keep',displaySleep:true,active:true}, pendingSleep, failPowerRead=false, failPowerSave=false;
let diagnostics = {enabled:false,managed:true}, failDiagnostics=true, rejectDiagnostics=false;
let updateResult = {current:'1.11.8',latest:'1.11.8',upstreamVersion:'1.12.8'}, slowUpdate, slowAbout;
const powerWrites = [];
w.fetch = async (url, opts = {}) => {
  const route = new URL(url, w.location.href).pathname;
  calls.push(route);
  let data = { ok: true };
  if (route === '/api/sleep-mode') {
    if (opts.method === 'POST') {
      powerWrites.push(JSON.parse(opts.body));
      if (failPowerSave) throw Error('Not saved');
      sleepPolicy = {...powerWrites.at(-1),active:powerWrites.at(-1).mode!=='allow'};
    } else if (failPowerRead) throw Error('Offline');
    data = {ok:true,...sleepPolicy};
    if (pendingSleep && opts.method !== 'POST') await new Promise(resolve=>{pendingSleep=resolve});
  }
  if (route === '/api/about') {
    if (slowAbout) await new Promise(resolve=>{slowAbout=resolve});
    data = {ok:true,name:'WorkDaddy',version:'1.11.8',selfVersion:'1.11.8',upstreamVersion:'1.12.8',license:'AGPL-3.0'};
  }
  if (route === '/api/telemetry-settings') {
    if (failDiagnostics) throw Error('Offline');
    if (opts.method === 'POST') {
      if (rejectDiagnostics) throw Error('Not saved');
      diagnostics.enabled = JSON.parse(opts.body).enabled;
    }
    data = {ok:true,...diagnostics};
  }
  if (route === '/api/update-check') {
    data = {ok:true,...updateResult};
    if (slowUpdate) await new Promise(resolve=>{slowUpdate=resolve});
  }
  if (route === '/api/accounts') data = { ok: true, current: accounts[0], accounts };
  if (route === '/api/credits') data = { ok: true, credits: 850, segments: [{ remaining: 850, expiresAt: Date.now() + 3600000 }] };
  if (route === '/api/growth/today-active') data = { ok: true, date: today, is_active: true };
  if (route === '/api/growth/streak') data.activityStreak = { days: 3, status: 'ready' };
  if (route === '/api/growth/daily-progress') data = { ok: true, results: [] };
  if (route === '/api/automations') data = { ok: true, tasks: JSON.parse(JSON.stringify(tasks)), runs: JSON.parse(JSON.stringify(runs)) };
  if (route === '/api/automations/agent-info') data = { ok: true, examples: [] };
  if (route === '/api/session-module') {
    if (failSessionRead) throw new Error('Offline');
    data = {...prefs};
  }
  if (route === '/api/session-module-set') {
    if (failSessionWrite) throw new Error('Not saved');
    const {name,enabled} = JSON.parse(opts.body);
    prefs[name] = enabled;
    data = {...prefs};
  }
  if (route.startsWith('/wallpapers/')) return {ok:true,blob:async()=>route};
  if (route === '/api/wallpapers') { if (badGallery) throw new Error('Offline'); data = gallery; }
  if (route === '/api/theme-video/upload') {
    assert.ok(opts.body instanceof w.File);
    data = {ok:true,video:'background.webm',mounted:true};
  }
  if (route === '/api/theme-video') {
    if (!opts.method) return {ok:true,blob:async()=>route,headers:{get:()=>null}};
    data = opts.method === 'DELETE' ? {ok:true,removed:true,applied:true} : {ok:true,video:'background.webm',mounted:true};
  }
  if (route === '/api/theme-bg') {
    const body = JSON.parse(opts.body); themeWrites.push(body);
    if (badApply) throw new Error('Offline');
    gallery.currentWallpaper = body.wallpaper || body.custom; data.applied = !pendingApply;
  }
  if (route === '/api/custom-wallpapers' && opts.method==='DELETE') { gallery.customWallpapers = []; }
  const field = {'/api/mask':'opacity','/api/blur':'blur','/api/theme-text-shadow':'enabled'}[route];
  if (field) {
    if (field==='blur' && badBlur) throw new Error('Offline');
    if (opts.method==='POST') {
      const body=JSON.parse(opts.body); themeWrites.push(body);
      if (badSave) throw new Error('Not saved');
      looks[field]=body[field]; data.applied = !pendingApply;
    }
    data[field]=looks[field];
  }
  if (route === '/api/zh-reasoning') data.enabled = false;
  if (route === '/api/auto-continue') Object.assign(data,{platformSupported:true,enabled:false});
  if (route === '/api/model-switch-check') { if (failGuard) throw new Error('Offline'); data.enabled = true; }
  if (route === '/api/client-update-policy') Object.assign(data,{supported:true,mute:false});
  if (route === '/api/client-update-policy-set') data = failUpdate ? {ok:false,error:'Not saved'} : {ok:true,mute:JSON.parse(opts.body).mute};
  if (route === '/api/dsh-ops/status') Object.assign(data,{supported:false,platform:'darwin'});
  if (route === '/api/space/scan/status') {
    if (storageError) { readFailures++; throw new Error('Storage offline'); }
    data.job = storageJob;
  }
  if (route === '/api/space/scan/result') data.result = storageSnapshot;
  if (route === '/api/space/scan/start') data.job = storageJob = {id:'scan-1',status:'running',processed:120,files:90,dirs:30};
  if (route === '/api/space/scan/cancel') {
    cancelledJob = JSON.parse(opts.body).jobId;
    data.job = storageJob = {...storageJob, status:'cancelled'};
  }
  if (route === '/api/models') {
    if (failModels) throw new Error('Demo offline');
    data = {ok:true,official:modelError ? [] : demoModels,officialError:modelError,backups:demoGroups,imports:[{shared:true,name:'Demo',profileId:'demo'}]};
  }
  if (route === '/api/automations/discovery') data = { ok: true, tasks: [] };
  if (route === '/api/official-automations') data = { ok: true, official: { supported: true, items: [] }, conflicts: [] };
  if (route === '/api/sessions') data = { ok: true, sessions, totalBytes: 280820, autoCopy: {}, autoCopyAll: false };
  if (route === '/api/sessions/auto-copy/active') data = { ok: true, job: null };
  if (route === '/api/sessions/export') data = { ok: true, job: null };
  if (route === '/api/cloud/ghosts') data = { ok: true, currentUid: 'alpha', summary: { deletable: 1, needsSwitch: 0 }, plan: { current: [{ uid: 'alpha' }], other: [] }, accounts };
  if (route === '/api/session-cost') data = { ok: true, data: { state: 'ok', credit: { settledRounds: 12, total: 128.4, marginal: 8.2, nextRoundsCost: 82, windowCount: 10 }, context: { ratio: 0.63, used: 82000, size: 130000 }, cache: { hitRate: 0.74, replyHitRate: 0.68, replyCalls: 8 }, model: 'default' } };
  return { ok: true, json: async () => data, text: async () => JSON.stringify(data) };
};
w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
w.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
w.__wbsPanelOpen = true;
w.localStorage.setItem('workdaddy.ui.language', 'zh');
w.localStorage.setItem('workdaddy.ui.panelSize', '630x620');
const caps = require('../scripts/profiles').getProfile('workbuddy-cn').capabilities;
const code = read('inject.js').replaceAll('__WBS_API__', 'https://panel.invalid').replaceAll('__WBS_CAPS__', JSON.stringify(caps)).replaceAll('__WBS_DIAGNOSTICS_ENABLED__', 'false').replaceAll('__WBS_PLATFORM__', '"darwin"').replaceAll('__WBS_PROFILE__', 'workbuddy-cn');
const tick = () => new Promise(resolve => setImmediate(resolve));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function waitFor(check) {
  const end = Date.now() + 4000;
  while (!check() && Date.now() < end) await tick();
  assert.ok(check(), String(check) + ' ' + errors.join('; '));
}
(async () => {
  w.eval(read('toast-runtime.js'));
  w.eval(read('workbuddy-compat.js'));
  w.eval(code);
  await waitFor(() => $('.wbs-card.cur'));
  const panel = $('.wbs-panel');

  // System pages: simulated service state, delayed responses, failures and recovery.
  const power = mode => $('input[name="wbs-sleep-mode"][value="'+mode+'"]');
  const visit = name => $('.wbs-tab[data-tab="'+name+'"]').click();
  visit('pc');
  await waitFor(()=>$('#wd-power-state')?.textContent==='正在保持唤醒');
  assert.ok(power('keep').checked && $('#wbs-display-switch').checked);
  power('until-done').click();
  assert.equal(powerWrites.length,0); assert.ok(power('keep').checked);
  failPowerSave=true; power('allow').click();
  await waitFor(()=>$('#wd-power-note').textContent.includes('保存失败'));
  assert.ok(power('keep').checked && !power('keep').disabled);
  failPowerSave=false; $('#wbs-display-switch').click();
  await waitFor(()=>!$('#wbs-display-switch').disabled && !$('#wbs-display-switch').checked);
  assert.deepEqual(powerWrites.at(-1),{mode:'keep',displaySleep:false});
  sleepPolicy.active=false; visit('account'); visit('pc');
  await waitFor(()=>$('#wd-power-state').textContent==='策略未生效');
  assert.ok(!$('#wbs-fab-sleep-light')?.classList.contains('sleep-on'));
  $('[data-pane="pc"] .wd-look-retry').click();
  await waitFor(()=>$('#wd-power-state').textContent==='正在保持唤醒');
  pendingSleep=true; visit('account'); visit('pc');
  await waitFor(()=>typeof pendingSleep==='function');
  const lateSleep=pendingSleep; pendingSleep=null; power('allow').click();
  await waitFor(()=>$('#wd-power-state').textContent==='由系统管理');
  lateSleep(); await tick(); assert.ok(power('allow').checked && $('#wbs-display-switch').disabled);
  failPowerRead=true; visit('account'); visit('pc');
  await waitFor(()=>power('allow').disabled); assert.equal($('#wd-power-state').textContent,'运行状态未知');
  failPowerRead=false; $('[data-pane="pc"] .wd-look-retry').click(); await waitFor(()=>!power('allow').disabled);
  slowUpdate=slowAbout=true; visit('about');
  await waitFor(()=>typeof slowUpdate==='function' && typeof slowAbout==='function' && $('#wbs-telemetry-status').textContent.includes('无法读取'));
  const delayedCheck=slowUpdate, delayedAbout=slowAbout; slowUpdate=slowAbout=null;
  const diagnosticsToggle=$('#wbs-telemetry-switch'); assert.ok(diagnosticsToggle.disabled && !diagnosticsToggle.checked);
  failDiagnostics=false; $('#wbs-telemetry-card button').click(); await waitFor(()=>!diagnosticsToggle.disabled);
  rejectDiagnostics=true; diagnosticsToggle.click(); await waitFor(()=>$('#wbs-telemetry-status').textContent.includes('保存失败'));
  assert.equal(diagnosticsToggle.checked,false); rejectDiagnostics=false;
  diagnosticsToggle.click(); await waitFor(()=>diagnostics.enabled && !diagnosticsToggle.disabled);
  diagnosticsToggle.click(); await waitFor(()=>!diagnostics.enabled && !diagnosticsToggle.disabled);
  // 即使接口仍带上游字段，面板也只展示「当前版本」，不显示上游基线
  updateResult={...updateResult,upstreamHasUpdate:true,upstreamLatest:'1.13.0',upstreamReleaseUrl:'https://example.invalid/release'};
  $('#wbs-check-update').click(); await waitFor(()=>typeof delayedCheck==='function' && typeof delayedAbout==='function');
  delayedCheck(); delayedAbout(); await tick();
  assert.ok(!$('#wbs-upstream-ver')); assert.equal($('#wbs-self-ver').textContent,'v1.11.8');
  assert.equal($('#wd-plugin-update').style.display,'none'); assert.equal($('#wbs-about-ver').textContent,'v1.11.8');
  assert.ok($('#wbs-ver-status').textContent.includes('已是最新版本'));
  updateResult={...updateResult,hasUpdate:true,latest:'1.11.9',installable:false,releaseUrl:'https://example.invalid/release'};
  $('#wbs-check-update').click(); await waitFor(()=>$$('#wbs-upstream-tip a').length===1); assert.equal($('#wd-plugin-update').style.display,'none');
  updateResult.installable=true; updateResult.notes='- Example\nSHA256 (app): test';
  $('#wbs-check-update').click(); await waitFor(()=>$('#wd-plugin-update').style.display===''); assert.equal($('#wbs-update-notes').textContent,'Example');
  assert.ok(!calls.includes('/api/update-download'));
  console.log('PASS: sleep policy vs active service, stale responses, retries, diagnostics rollback, current-version check');
  $('[data-wbs-lang="en"]').click();assert.equal($('#wd-power-state').textContent,'Managed by system');
  assert.equal($('#wbs-telemetry-card summary').textContent,'What data is counted?');
  assert.equal($('[data-wbs-lang="en"]').getAttribute('aria-pressed'),'true'); $('[data-wbs-lang="zh"]').click();
  visit('account');
  // Appearance: all reads, assets, writes and removal are in-memory fixtures.
  failSessionRead = true;
  $('.wbs-tab[data-tab="theme"]').click();
  const look = k => $(`[data-look="${k}"]`).click();
  const takeover = $('#wbs-theme-takeover'), mask = $('#wbs-mask-range'), blur = $('#wbs-bg-blur-range');
  await waitFor(()=>!$('#wd-look-sync').hidden);
  assert.ok(takeover.disabled && !calls.includes('/api/wallpapers'));
  failSessionRead = false; badBlur = badGallery = true; $('#wd-look-sync').click();
  await waitFor(()=>!$('#wd-look-reload').hidden && !$('#wd-look-fix').hidden);
  assert.equal($('#wbs-mask-val').textContent,'20%'); assert.ok(blur.disabled);
  badBlur = badGallery = false; $('#wd-look-fix').click(); $('#wd-look-reload').click();
  await waitFor(()=>$('.wd-look-scene img').src && !blur.disabled && $('[data-wp]:not(:disabled)'));
  assert.equal($('.wd-look-sources [aria-pressed="true"]').dataset.src,'custom');
  assert.equal($('[data-wp][aria-pressed="true"]').dataset.wp,gallery.currentWallpaper);
  assert.ok(!calls.some(x=>x.includes('/wallpapers/wallpaper-')));
  assert.equal($('.wd-look-scene img').src,'blob:/wallpapers/custom-demo.webp');
  const slide=(el,n)=>{el.value=String(n);el.dispatchEvent(new w.Event('input',{bubbles:true}));};
  slide(mask,35); slide(mask,45); slide(blur,25);
  assert.equal($('.wd-look-scene').style.getPropertyValue('--look-blur'),'3.0px');
  assert.equal(Number($('.wd-look-scene').style.getPropertyValue('--look-dim')),Number($('#wbs-mask-range').value)*0.006);
  assert.equal($('#wbs-mask-val').textContent,'45%'); assert.ok(takeover.disabled);
  await waitFor(()=>looks.blur===0.25 && !takeover.disabled);
  assert.equal(looks.opacity,0.45); assert.equal(themeWrites.length,2);
  badSave = true; slide(mask,90); await waitFor(()=>!takeover.disabled);
  assert.equal(mask.value,'45'); assert.equal($('#wbs-mask-val').textContent,'45%');
  assert.match($('#wd-look-feedback').textContent,/恢复/);
  $('#wbs-text-shadow').click(); await waitFor(()=>!takeover.disabled);
  assert.ok($('#wbs-text-shadow').checked && $('.wd-look-scene').classList.contains('shadow'));
  badSave = false; $('.wd-look-sources [data-src="official"]').click();
  badApply = true; $('#wbs-wallpapers [data-wp]').click(); await waitFor(()=>!takeover.disabled);
  assert.equal($('[data-wp][aria-pressed="true"]').dataset.wp,'custom-demo.webp');
  badApply = false; pendingApply = true; $('#wbs-wallpapers [data-wp]').click();
  await waitFor(()=>!takeover.disabled); assert.match($('#wd-look-operation').textContent,/尚未应用/);
  assert.equal($('.wd-look-scene img').src,'blob:/wallpapers/wallpaper-01.webp');
  assert.equal($$('[data-wp][aria-pressed="true"]').length,1); pendingApply = false;
  $('.wd-look-sources [data-src="custom"]').click(); $('[data-del]').click(); look('identity'); look('wall');
  assert.ok(!$('[data-del]').classList.contains('armed')); $('[data-del]').click();
  assert.ok(!calls.includes('/api/custom-wallpapers')); $('[data-del]').click();
  await waitFor(()=>!takeover.disabled && !$('[data-del]')); assert.equal(revoked.length,13);
  assert.equal($('.wd-look-scene img').src,'blob:/wallpapers/wallpaper-01.webp');
  const movie = $('.wd-look-scene video'), applyMovie = $('#wbs-video-apply');
  const videoTab = $('[data-src="video"]'), uploader = $('#wbs-video-upload');
  movie.pause = movie.load = () => {};
  Object.defineProperty(movie,'videoWidth',{value:640});
  const dropMovie = () => uploader.dispatchEvent(Object.assign(new w.Event('drop'), {dataTransfer:{files:[new w.File(['sample'],'sample.webm',{type:'video/webm'})]}}));
  assert.ok(uploader.closest('[data-src-panel]').hidden);
  videoTab.click(); dropMovie();
  assert.ok(applyMovie.disabled && !calls.includes('/api/theme-video/upload'));
  movie.dispatchEvent(new w.Event('error')); assert.ok(applyMovie.disabled);
  $('#wbs-video-cancel').click(); assert.ok(movie.hidden && !$('.wd-look-scene img').hidden);
  dropMovie(); movie.dispatchEvent(new w.Event('loadeddata'));
  assert.ok(!movie.hidden && !applyMovie.disabled && !calls.includes('/api/theme-video/upload'));
  const beforeClose = revoked.length;
  panel.classList.remove('show');
  await waitFor(()=>movie.hidden && !movie.hasAttribute('src'));
  assert.equal(revoked.length,beforeClose+1);
  assert.ok(applyMovie.disabled);
  panel.classList.add('show');
  await waitFor(()=>movie.hasAttribute('src'));
  movie.dispatchEvent(new w.Event('loadeddata'));
  assert.equal(uploader.querySelector('strong').textContent,'sample.webm');
  look('motion'); await waitFor(()=>!movie.hasAttribute('src'));
  look('wall'); await waitFor(()=>movie.hasAttribute('src'));
  movie.dispatchEvent(new w.Event('loadeddata'));
  assert.ok(!applyMovie.disabled && !calls.includes('/api/theme-video/upload'));
  applyMovie.click(); await waitFor(()=>!takeover.disabled && !$('#wbs-video-remove').hidden);
  assert.equal(calls.filter(x=>x==='/api/theme-video/upload').length,1);
  assert.ok(!$('[data-wp][aria-pressed="true"]'));
  $('[data-src="official"]').click(); assert.ok(!movie.hidden);
  $('#wbs-wallpapers [data-wp]').click(); await waitFor(()=>!takeover.disabled && movie.hidden);
  videoTab.click(); await waitFor(()=>movie.hasAttribute('src'));
  movie.dispatchEvent(new w.Event('loadeddata')); applyMovie.click();
  await waitFor(()=>!takeover.disabled && applyMovie.hidden);
  assert.equal(calls.filter(x=>x==='/api/theme-video/upload').length,1);
  $('#wbs-video-remove').click(); assert.ok($('#wbs-video-remove').classList.contains('armed'));
  $('#wbs-video-remove').click(); await waitFor(()=>!takeover.disabled && movie.hidden);
  assert.ok(!$('.wd-look-scene img').hidden && $('#wbs-video-remove').hidden);
  console.log('PASS: wallpaper video preview, cancel, apply, image fallback, reuse and confirmed removal');
  takeover.click(); await waitFor(()=>!takeover.disabled && !prefs.themeTakeoverEnabled);
  assert.equal($('#wbs-wallpaper-card').style.display,'none'); look('identity');
  assert.equal($('[data-look-view]:not([hidden])').dataset.lookView,'identity');
  assert.ok(!$('#wbs-fab-auto-dock').disabled); $('input[name="wbs-robot-style"][value="black"]').click();
  assert.equal($('.wd-bot-samples').dataset.wbsRobotStyle,'black');
  look('motion');
  assert.equal($$('input[name="wbs-panel-mode"]').length,3);
  const modeGroups = $$('#wbs-motion-card [role="radiogroup"]');
  assert.deepEqual(modeGroups.map(g => w.document.getElementById(g.getAttribute('aria-labelledby')).textContent), ['面板明暗','动效']);
  assert.deepEqual(modeGroups.map(g => g.querySelectorAll('input:checked').length), [1,1]);
  assert.deepEqual($$('.wd-panel-sample').map(s => s.querySelectorAll('svg').length), [2,1,1]);
  const activeHint = () => $$('[data-motion-hint]:not([hidden])').map(x => x.dataset.motionHint);
  assert.deepEqual(activeHint(), ['off']);
  $('.wd-sample-light + .wd-sample-dark').closest('label').click();
  assert.equal($('.wbs-root').dataset.wbsPanelMode,'auto');
  $('input[name="wbs-panel-mode"][value="dark"]').click(); assert.equal($('.wbs-root').dataset.wbsPanelMode,'dark'); assert.ok($('.wbs-root').classList.contains('wbs-panel-mode-dark'));
  $('input[name="wbs-panel-mode"][value="light"]').click(); assert.equal($('.wbs-root').dataset.wbsPanelMode,'light'); assert.ok($('.wbs-root').classList.contains('wbs-panel-mode-light'));
  $('input[name="wbs-panel-mode"][value="auto"]').click(); assert.equal($('.wbs-root').dataset.wbsPanelMode,'auto');
  $('input[name="wbs-motion-mode"][value="turbo"]').closest('label').click();
  assert.equal(w.document.documentElement.dataset.wbsMotion,'turbo'); assert.deepEqual(activeHint(), ['turbo']);
  assert.equal($('[data-motion-hint]:not([hidden])').id, $('input[name="wbs-motion-mode"]:checked').getAttribute('aria-describedby'));
  $('input[name="wbs-motion-mode"][value="lite"]').click();
  assert.deepEqual(activeHint(), ['lite']);
  assert.equal(w.document.documentElement.dataset.wbsMotion,'lite'); $('input[name="wbs-motion-mode"][value="off"]').click();
  assert.deepEqual(activeHint(), ['off']);
  assert.ok(!w.document.documentElement.dataset.wbsMotion);
  w.__wbsWidget.setLanguage('en'); assert.equal($('[data-look="identity"]').textContent,'Avatar & robot');
  assert.equal($('#wd-panel-title').textContent, 'Panel appearance');
  assert.equal($('#wd-motion-off').textContent, 'Keep decorative animations and loading indicators.');
  assert.doesNotMatch($('#wbs-motion-card').textContent, /[\u4e00-\u9fff]/);
  assert.equal($('.wd-look-editor figcaption').textContent,'Built-in 1'); w.__wbsWidget.setLanguage('zh');
  look('wall'); takeover.click(); await waitFor(()=>prefs.themeTakeoverEnabled && !takeover.disabled);
  assert.equal($('#wbs-wallpaper-card').style.display,'');
  // Enhance: reads, failed writes and dialogs all use the stubbed window above.
  failSessionRead = failGuard = true;
  $('.wbs-tab[data-tab="enhance"]').click();
  const group = k => $(`[data-enhance-group="${k}"]`).click();
  const activeGroup = () => $$('[data-enhance-view]:not([hidden])').map(x=>x.dataset.enhanceView);
  assert.deepEqual(activeGroup(), ['chat']);
  await waitFor(() => !$('.wd-enh-feedback').hidden && $('#wbs-msguard-card .wd-enh-retry:not([hidden])'));
  assert.ok($('#wbs-sess-stash').disabled && $('#wbs-msguard-toggle').disabled);
  failSessionRead = failGuard = false;
  $('.wd-enh-feedback button').click();
  await waitFor(() => !$('#wbs-sess-stash').disabled && $('#wbs-sess-stash').checked);
  const md = $('#wbs-md-quick-view'), adopt = $('#wbs-md-auto-adopt');
  assert.ok(md.checked && adopt.checked); md.click();
  assert.ok(!md.checked && adopt.disabled && !adopt.checked);
  md.click(); assert.ok(adopt.checked && !adopt.disabled);
  adopt.click(); md.click(); md.click(); assert.ok(!adopt.checked && !adopt.disabled);
  group('phrases'); assert.deepEqual(activeGroup(),['phrases']);
  assert.ok(!$('#wbs-sess-phrase').checked && $('#wbs-qp-area').style.display !== 'none');
  assert.equal($('#wd-qp-total').textContent,'3');
  failSessionRead = failSessionWrite = true;
  $('#wbs-sess-phrase').click(); await waitFor(() => !$('.wd-enh-feedback').hidden);
  assert.ok(!$('#wbs-sess-phrase').checked && $('#wbs-sess-phrase').disabled);
  failSessionRead = failSessionWrite = false;
  $('.wd-enh-feedback button').click(); await waitFor(() => !$('#wbs-sess-phrase').disabled);
  $('#wbs-sess-phrase').click(); await waitFor(() => !$('#wbs-sess-phrase').disabled && prefs.phraseEnabled);
  w.__wbsWidget.setLanguage('en');
  assert.equal($('.wbs-qp-text').textContent,'账号 主题');
  assert.equal($('[data-enhance-group="advanced"]').textContent,'Advanced');
  assert.equal($('#wbs-md-quick-view-label').textContent,'Markdown preview');
  w.__wbsWidget.setLanguage('zh');
  $('#wbs-qp-batch').click(); $('.wbs-qp-check').click();
  assert.equal(w.document.activeElement,$('.wbs-qp-check'));
  $('#wbs-qp-checkall').click(); assert.equal($$('.wbs-qp-check:checked').length,3);
  $('#wbs-qp-batch-del').click(); assert.equal($$('#wd-qp-preview>div').length,3);
  assert.equal($('#wd-qp-preview demo'),null); assert.equal(w.document.activeElement,$('#wbs-qp-del-cancel'));
  const beforePhrase = w.fetch;
  w.fetch = (url,opts) => String(url).includes('/api/quick-phrase-delete') ? Promise.reject(new Error('fixture failure')) : beforePhrase(url,opts);
  $('#wbs-qp-del-ok').click(); await waitFor(()=>$('#wbs-qp-del-modal [role="alert"]'));
  assert.equal($('#wbs-qp-del-ok').disabled,false); assert.ok($('#wd-qp-preview').textContent);
  w.fetch = beforePhrase;
  $('#wbs-qp-del-cancel').click(); group('permissions'); assert.deepEqual(activeGroup(),['permissions']);
  group('phrases'); assert.equal($('.wbs-qp-check'),null);
  group('advanced'); assert.deepEqual(activeGroup(),['advanced']);
  $('#wbs-msguard-card .wd-enh-retry').click(); await waitFor(() => $('#wbs-msguard-toggle').checked);
  assert.ok($('#wd-enh-advanced #wbs-gw-card') && $('#wbs-gw-dock').hidden);
  assert.equal($('#wbs-dshops-status').textContent,'仅支持 Windows x64');
  failUpdate = true; $('#wbs-update-mute').click(); await waitFor(() => !$('#wbs-update-mute').disabled);
  assert.ok(!$('#wbs-update-mute').checked && $('#wbs-update-restart-row').style.display === 'none');
  failUpdate = false; $('#wbs-update-mute').click(); await waitFor(() => $('#wbs-update-restart-row').style.display !== 'none');
  $('#wbs-update-restart').click(); assert.match($('#wbs-update-restart').textContent,/确认/);
  assert.ok(!calls.some(x=>['/api/client/relaunch','/api/no-disturb-set','/api/quick-phrase-delete','/api/dsh-ops/install'].includes(x)));
  group('phrases'); assert.equal($('#wbs-update-restart').textContent,'重启客户端');
  $('#wbs-qp-add').click(); assert.ok($('#wbs-qp-edit-modal'));
  $('.wbs-tab[data-tab="sessions"]').click(); assert.equal($('#wbs-qp-edit-modal'),null);
  assert.equal(errors.length,0,errors.join('; '));
  console.log('PASS: enhance groups, preferences, failed reads/writes, phrase library, keyboard focus, bilingual text, restart confirmation and overlay cleanup');
  // Sessions page: flat toolbar, collapsed filters, named tools.
  $('.wbs-tab[data-tab="sessions"]').click();
  await waitFor(() => $('.wbs-sess-toolbar') && $$('.wbs-sess-row').length === 2);
  const search = (field, text) => {
    field.value = text;
    field.dispatchEvent(new w.Event('input', {bubbles:true}));
  };
  const sessQuery = $('#wd-session-query');
  const reads = calls.filter(route => route === '/api/sessions').length;
  search(sessQuery, '回归测试');
  assert.equal($$('.wbs-sess-row').length, 1);
  assert.match($('.wbs-sess-count').textContent, /账号总量 274/);
  search(sessQuery, 'PROJECT');
  assert.equal($$('.wbs-sess-row').length, 2);
  search(sessQuery, 'not-present');
  $('[data-wd-clear-search]').click();
  assert.equal(w.document.activeElement, sessQuery);
  assert.equal($$('.wbs-sess-row').length,2);
  assert.equal(calls.filter(route => route === '/api/sessions').length, reads);
  w.__wbsWidget.setLanguage('en');
  assert.equal(sessQuery.placeholder, 'Search chats or spaces');
  assert.equal($$('.wbs-sess-title')[1].textContent, sessions[1].title);
  w.__wbsWidget.setLanguage('zh');
  const sessTools = $('.wbs-sess-tools');
  assert.equal(sessTools.open, false);
  assert.equal(sessTools.querySelector('summary').textContent.trim(), '会话工具');
  assert.ok(sessTools.querySelector('#wbs-sess-batch') && sessTools.querySelector('#wbs-sess-import'));
  assert.ok($('.wbs-sess-toolbar #wbs-sess-sync-now') && $('.wbs-sess-toolbar #wbs-sess-auto-all'));
  const filterPanel = $('.wbs-sess-filter-panel');
  assert.equal(filterPanel.open, false);
  await waitFor(() => $('#wbs-sess-filter-summary').textContent.includes('Work'));
  assert.match($('#wbs-sess-filter-summary').textContent, /全部时间/);
  assert.ok($('.wbs-sess-toolbar #wbs-sess-account-select'), 'account selector stays in toolbar');
  filterPanel.open = true;
  $('#wbs-sess-range-seg [data-range="7d"]').click();
  await waitFor(() => $('#wbs-sess-filter-summary').textContent.includes('近 7 天'));
  $('#wbs-sess-size-seg [data-size="10485760"]').click();
  await waitFor(() => $('#wbs-sess-filter-summary').textContent.includes('10 MB'));
  await waitFor(() => $('#wbs-sess-list').getAttribute('aria-busy') === 'false');
  assert.match($('.wbs-sess-count').textContent, /共 0 个会话/);
  $('#wbs-sess-size-seg [data-size="0"]').click();
  await waitFor(() => /共 2 个会话/.test($('.wbs-sess-count').textContent));
  assert.doesNotMatch($('#wbs-sess-filter-summary').textContent, /10 MB/);
  sessTools.open = true;
  $('#wbs-sess-batch').click();
  assert.equal(sessTools.open, false);
  assert.equal(sessTools.style.display, 'none');
  assert.equal($('#wbs-sess-batchbar').style.display, 'flex');
  assert.equal($$('.wbs-sess-row .wbs-sess-check').length, 2);
  $('#wbs-sess-check-all').click();
  assert.equal($$('.wbs-sess-check:checked').length, 2);
  const originalFetch = w.fetch;
  let finishPlan, planReads = 0;
  const planFixture = {ok:true,mode:'cascade',requested:2,total:3,accounts:[{uid:'test',nickname:'<demo>',count:3,isPrimary:true}]};
  const planResponse = () => ({ok:true,json:async()=>planFixture});
  w.fetch = (url,opts) => {
    if (!String(url).includes('/api/sessions/delete-plan')) return originalFetch(url,opts);
    planReads++;
    if (planReads === 1) return new Promise(resolve=>{finishPlan=()=>resolve(planResponse());});
    if (planReads === 2) return Promise.reject(new Error('offline'));
    return Promise.resolve(planResponse());
  };
  const delSessions=$('#wbs-sess-delete'), sessOK=$('#wbs-sess-modal-ok'), sessCancel=$('#wbs-sess-modal-cancel');
  delSessions.focus(); delSessions.click(); assert.equal(w.document.activeElement,sessCancel);
  sessCancel.click(); assert.equal(w.document.activeElement,delSessions);
  $('#wbs-sess-sync-now').click(); await waitFor(()=>$('#wbs-sess-sync-target'));
  finishPlan(); await sleep(15); assert.ok($('#wbs-sess-sync-target')); assert.equal(sessOK.textContent,'开始同步');
  $('#wbs-sess-sync-force').click(); assert.ok($('#wbs-sess-modal').classList.contains('wd-destructive'));
  $('#wbs-sess-sync-force').click(); assert.ok(!$('#wbs-sess-modal').classList.contains('wd-destructive'));
  sessCancel.click(); delSessions.click(); await waitFor(()=>sessOK.textContent==='重试');
  assert.ok($('#wbs-sess-modal [role="alert"]')); assert.equal($('#wbs-sess-modal').classList.contains('wd-destructive'),false);
  sessOK.click(); await waitFor(()=>sessOK.textContent==='继续确认');
  assert.equal($('#wbs-sess-modal-body demo'),null); assert.equal(planReads,3);
  sessOK.click(); assert.equal(sessOK.textContent,'永久删除'); assert.equal(w.document.activeElement,sessCancel);
  sessCancel.click(); assert.ok(!calls.includes('/api/sessions/delete')); w.fetch=originalFetch;
  search(sessQuery, '回归');
  assert.equal($$('.wbs-sess-check:checked').length, 0);
  $('#wbs-sess-check-all').click();
  assert.equal($('#wbs-sess-batch-count').textContent, '已选 1');
  sessQuery.dispatchEvent(new w.KeyboardEvent('keydown', {key:'Escape',bubbles:true}));
  assert.equal(sessQuery.value, '');
  assert.equal($$('.wbs-sess-check:checked').length, 0);
  $('#wbs-sess-done').click();
  assert.equal(sessTools.style.display, '');
  assert.equal($('#wbs-sess-batchbar').style.display, 'none');

  // Cost card keeps its compact data grid and moves prose into an explicit disclosure.
  await waitFor(() => $('#wbs-cost-body').textContent.includes('128.40'));
  const explain = $('#wbs-cost-body .wbs-cost-explain');
  assert.ok(explain && explain.open === false);
  assert.match(explain.querySelector('summary').textContent, /口径说明/);
  assert.match($('#wbs-cost-body .wbs-cost-hitrow').textContent, /68\.0%/);
  assert.match($('#wbs-cost-body .wbs-cost-note').textContent, /正文回复轮/);
  assert.match($('#wbs-cost-body .wbs-cost-note').textContent, /含工具调用的全部调用缓存：74\.0%/);
  assert.match($('#wbs-cost-body .wbs-cost-grid').textContent, /128\.40/);

  // A pending or failed account read must never expose rows from the previous scope.
  const account = $('#wbs-sess-account-select');
  const fetchDemo = w.fetch;
  let releaseRead;
  w.fetch = (url, opts) => {
    const request = new URL(url, w.location.href);
    if (request.pathname !== '/api/sessions' || request.searchParams.get('uid') !== 'beta') return fetchDemo(url, opts);
    return new Promise((resolve,reject) => { releaseRead = () => reject(new Error('demo unavailable')); });
  };
  $('#wbs-sess-batch').click();
  $('#wbs-sess-check-all').click();
  account.value = 'beta';
  account.dispatchEvent(new w.Event('change', {bubbles:true}));
  search(sessQuery, '回归');
  assert.equal($$('.wbs-sess-row').length,0);
  assert.equal($('#wbs-sess-batchbar').style.display, 'none');
  assert.equal($('#wbs-sess-list').getAttribute('aria-busy'),'true');
  assert.doesNotMatch($('.wbs-sess-count').textContent, /274/);
  await waitFor(() => releaseRead);
  releaseRead();
  await waitFor(() => $('[data-wd-retry-sessions]'));
  search(sessQuery, '');
  assert.ok($('[data-wd-retry-sessions]'));
  assert.equal($$('.wbs-sess-row').length,0);
  w.fetch = async (url, opts) => {
    if (new URL(url, w.location.href).pathname !== '/api/sessions') return fetchDemo(url, opts);
    const result = {ok:true, sessions:[{id:'b',user_id:'beta',title:'新的工作空间',cwd:'/work/demo'}]};
    return {ok:true, json:async()=>result, text:async()=>JSON.stringify(result)};
  };
  $('[data-wd-retry-sessions]').click();
  await waitFor(() => $('.wbs-sess-title')?.textContent === '新的工作空间');
  assert.equal($$('.wbs-sess-row').length,1);
  assert.equal($('#wbs-sess-list').getAttribute('aria-busy'),'false');
  w.fetch = fetchDemo;

  // Automation page: tools disclosure, flat rows, stable polling, batch mode.
  const listCallCount = () => calls.filter(url => url === '/api/automations').length;
  const beforeFirstOpen = listCallCount();
  $('.wbs-tab[data-tab="automations"]').click();
  await waitFor(() => $$('.wbs-auto-row').length === 3);
  assert.ok(!$('.wbs-auto-row[data-task-id="mu0mg334-rate-limit-auto-switch"]'), 'hidden builtin task stays out of list');
  assert.equal(listCallCount() - beforeFirstOpen, 1, 'one list request on first open');
  const autoQuery = $('#wd-task-query');
  const status = key => $('[data-wd-status="'+key+'"]');
  assert.equal(status('all').querySelector('b').textContent, '3');
  assert.equal(status('running').querySelector('b').textContent, '1');
  assert.equal(status('off').querySelector('b').textContent, '1');
  status('running').click();
  assert.equal($('.wbs-auto-row').dataset.taskId,'daily-checkin');
  assert.equal($$('.wbs-auto-row').length,1);
  assert.match($('.wbs-auto-triggers').textContent,/08:00/);
  search(autoQuery, '每周');
  assert.equal($$('.wbs-auto-row').length,0);
  $('[data-wd-reset-tasks]').click();
  assert.equal(w.document.activeElement,autoQuery);
  assert.equal(status('all').getAttribute('aria-pressed'),'true');
  search(autoQuery, '轻量消息');
  assert.equal($('.wbs-auto-row').dataset.taskId,'keep-active');
  search(autoQuery, '');
  const autoTools = $('.wbs-auto-tools');
  assert.equal(autoTools.open, false);
  assert.equal(autoTools.querySelector('summary').textContent.trim(), '自动化工具');
  assert.ok($('#wbs-auto-new') && !autoTools.contains($('#wbs-auto-new')), 'new task stays primary');
  assert.ok(autoTools.querySelector('#wbs-auto-normal-actions #wbs-auto-sched'));
  assert.ok(autoTools.querySelector('#wbs-auto-import-file'));
  assert.equal($$('.wbs-auto-row-head .wbs-auto-icon').length, 2, 'only run/stop stays in row head');
  const firstRow = $('.wbs-auto-row');
  const firstMore = firstRow.querySelector('.wbs-auto-more');
  assert.ok(firstMore.querySelector('[data-auto-review]') && firstMore.querySelector('[data-auto-logs]') && firstMore.querySelector('[data-auto-edit]') && firstMore.querySelector('[data-auto-copy]') && firstMore.querySelector('[data-auto-delete]'));
  assert.ok(firstRow.querySelector('[data-auto-stop]'));
  assert.ok($('.wbs-auto-row[data-task-id="weekly-report"] [data-auto-run]'));
  firstMore.open = true;
  await sleep(2800);
  assert.equal($('.wbs-auto-row'), firstRow, 'unchanged poll data must not rebuild the list');
  assert.equal($('.wbs-auto-row .wbs-auto-more').open, true, 'open row menu survives polling');
  firstMore.querySelector('summary').dispatchEvent(new w.KeyboardEvent('keydown', {key:'Escape',bubbles:true}));
  assert.equal(firstMore.open,false);
  assert.equal(w.document.activeElement,firstMore.querySelector('summary'));
  firstMore.open = true; firstMore.querySelector('[data-auto-logs]').click();
  const clearLogs = $('#wbs-auto-clear-logs'); clearLogs.focus(); clearLogs.click();
  const autoCancel = $('[data-auto-confirm="cancel"]');
  assert.equal(w.document.activeElement,autoCancel);
  assert.ok(clearLogs.closest('[inert]'));
  const dialogKey = (key,opts={}) => w.document.activeElement.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true,...opts}));
  dialogKey('Tab',{shiftKey:true}); assert.equal(w.document.activeElement,$('[data-auto-confirm="ok"]'));
  dialogKey('Tab'); assert.equal(w.document.activeElement,autoCancel);
  dialogKey('Escape',{isComposing:true}); assert.ok(autoCancel.isConnected);
  dialogKey('Escape'); assert.ok(!autoCancel.isConnected && clearLogs.isConnected);
  assert.equal(w.document.activeElement,clearLogs); assert.ok(!clearLogs.closest('[inert]'));
  dialogKey('Escape'); assert.equal(w.document.activeElement,firstMore.querySelector('summary'));
  firstMore.open = true; firstMore.querySelector('[data-auto-delete]').click();
  assert.ok($('.wd-decision .wd-decision-target')?.textContent); dialogKey('Escape');
  assert.ok(!calls.includes('/api/automations/logs/clear') && !calls.includes('/api/automations/bulk'));
  autoTools.open = true;
  $('#wbs-auto-batch').click();
  assert.equal($('#wbs-auto-normal-actions').style.display, 'none');
  assert.equal($('#wbs-auto-batch-actions').style.display, 'flex');
  assert.equal($$('.wbs-auto-row .wbs-auto-check').length, 3);
  status('off').click();
  $('#wbs-auto-select-all').click();
  assert.equal($('#wbs-auto-batch-count').textContent,'已选 1');
  assert.equal($('[data-auto-select]:checked').dataset.autoSelect, 'keep-active');
  status('all').click();
  assert.equal($('#wbs-auto-batch-count').textContent,'已选 0');
  assert.equal($$('[data-auto-select]:checked').length,0);
  $('#wbs-auto-batch-cancel').click();
  assert.equal($('#wbs-auto-normal-actions').style.display, 'flex');
  assert.equal($('#wbs-auto-batch-actions').style.display, 'none');
  assert.equal(autoTools.open, false);
  assert.equal($$('.wbs-auto-row .wbs-auto-check').length, 0);
  // Simulate an interrupted write while a previous list request is still in flight.
  const pane = $$('#wbs-auto-list, [data-built]').find(el => typeof el.__wbsReload === 'function');
  assert.ok(pane);
  let finishOld, countReads = 0;
  const rejectedStore = {ok:false, json:async()=>({ok:false, code:'AUTOMATION_CONFIG_CORRUPT',error:'fixture'})};
  w.fetch = async (url, opts) => {
    const route = new URL(url, w.location.href).pathname;
    if (route === '/api/automations/bulk') return rejectedStore;
    if (route !== '/api/automations') return fetchDemo(url, opts);
    countReads++;
    if (countReads === 1) return new Promise(resolve => {finishOld = () => resolve(fetchDemo(url, opts));});
    if (countReads === 2) throw new Error('fixture offline');
    if (countReads === 3) return rejectedStore;
    return fetchDemo(url, opts);
  };
  const oldRead = pane.__wbsReload();
  assert.equal(pane.__wbsReload(), oldRead);
  $('[data-auto-enabled="daily-checkin"]').click();
  await waitFor(() => $('#wbs-auto-config-corrupt'));
  finishOld(); await oldRead;
  await pane.__wbsReload();
  assert.equal(countReads, 1, 'stale read must not resume polling');
  assert.ok($('#wbs-auto-new').disabled && $('[data-auto-edit]').disabled && $('[data-auto-enabled]').disabled);
  assert.ok(!$('[data-auto-stop]').disabled && !$('#wbs-auto-self-repair').disabled);
  search(autoQuery, '每周');
  assert.ok($('[data-auto-run]').disabled, 'filter rerender must preserve read-only mode');
  search(autoQuery, '');
  const retry = $('[data-auto-corrupt-retry]');
  for (const n of [2,3]) {
    retry.click(); retry.click();
    await waitFor(() => !retry.disabled);
    assert.equal(countReads, n);
    assert.ok($('#wbs-auto-config-corrupt') && $('#wbs-auto-import').disabled);
  }
  retry.click();
  await waitFor(() => !$('#wbs-auto-config-corrupt'));
  assert.ok(!$('#wbs-auto-import').disabled && !$('[data-auto-edit]').disabled);
  assert.equal(countReads, 4);
  w.fetch = fetchDemo;
  // Models: search, ability filter, actions and confirmation use mock records only.
  $('[data-tab="models"]').click();
  const modelRows = () => $$('#wbs-model-list .wbs-model-row');
  await waitFor(() => modelRows().length === 4);
  const modelQuery = $('#wd-model-query');
  const ability = $('#wd-model-feature');
  const chooseFeature = value => { ability.value = value; ability.dispatchEvent(new w.Event('change', {bubbles:true})); };
  const keydown = (node,key) => node.dispatchEvent(new w.KeyboardEvent('keydown', {key,bubbles:true,cancelable:true}));
  const tab = name => $('[data-model-tab="'+name+'"]');
  assert.equal($('#wbs-model-official-count').textContent,'4');
  assert.equal($('#wbs-model-mine-count').textContent,'3');
  assert.ok(!$('#wbs-model-list').innerHTML.includes(demoModels[0].apiKey));
  assert.equal($('.wbs-model-details').open,false);
  search(modelQuery, 'placeholder');
  assert.equal(modelRows().length,0);
  $('[data-wd-model-clear]').click();
  assert.equal(w.document.activeElement,modelQuery);
  search(modelQuery, 'ATLAS');
  assert.equal(modelRows().length,2);
  chooseFeature('supportsImages');
  assert.equal(modelRows().length,1);
  assert.equal($('[data-model-test]').dataset.modelTest,'7');
  $('#wbs-model-batch').click();
  $('#wbs-model-check-all').click();
  assert.deepEqual($$('[data-model-select]:checked').map(box=>box.dataset.modelSelect),['official:7']);
  assert.equal($('[data-model-delete-official]'), null);
  keydown(modelQuery,'Escape');
  assert.equal(modelRows().length,2);
  assert.equal($$('[data-model-select]:checked').length,0);
  assert.equal($('#wbs-model-batch-action').disabled,true);
  $('#wbs-model-check-all').click();
  $('#wbs-model-batch-action').click();
  assert.match($('#wbs-model-confirm-body').textContent,/已选 2/);
  assert.equal($('#wbs-model-confirm-ok').textContent,'删除'); assert.ok($('#wbs-model-confirm').classList.contains('wd-destructive'));
  assert.equal(w.document.activeElement,$('#wbs-model-confirm-cancel'));
  keydown(w.document.activeElement,'Escape');
  assert.equal($('#wbs-model-confirm').style.display,'none');
  $('#wbs-model-done').click();
  chooseFeature('');
  keydown(tab('official'),'ArrowRight');
  assert.equal(w.document.activeElement,tab('mine'));
  assert.equal($$('.wbs-model-group').length,2);
  assert.match(modelRows()[0].textContent,/替换同 ID/);
  assert.match(modelRows()[2].textContent,/新增配置/);
  search(modelQuery,'alt.atlas');
  assert.equal($$('.wbs-model-group').length,1);
  assert.equal($('.wbs-model-group-count').textContent,'1');
  const edit = $('[data-model-edit]'); edit.focus(); edit.click();
  assert.equal(w.document.activeElement,$('#wbs-model-edit-name'));
  assert.equal($('#wbs-model-edit-key').type,'password');
  assert.ok(!$('#wbs-model-edit-key').hasAttribute('data-original-mask'));
  keydown(w.document.activeElement,'Escape');
  assert.equal(w.document.activeElement,edit);
  assert.equal($('#wbs-model-edit-key').value,'');
  $('[data-model-enable]').click();
  assert.match($('#wbs-model-confirm-body').textContent,/个人配置/);
  assert.equal($('#wbs-model-confirm-ok').textContent,'启用'); assert.ok(!$('#wbs-model-confirm').classList.contains('wd-destructive'));
  assert.match($('#wbs-model-confirm-body').textContent,/替换所有相同 ID/);
  $('#wbs-model-confirm-cancel').click();
  search(modelQuery,'nova');
  $('[data-model-enable]').click();
  assert.match($('#wbs-model-confirm-body').textContent,/添加到已配置列表/);
  $('#wbs-model-confirm-cancel').click();
  assert.equal(calls.filter(x=>x.startsWith('/api/models/')).length,0);
  assert.equal(calls.filter(x=>x==='/api/models').length,1);
  search(modelQuery,'');
  w.__wbsWidget.setLanguage('en');
  assert.equal(modelQuery.placeholder,'Search models or providers');
  assert.equal($('.wbs-model-name').textContent, demoGroups[0].items[0].name);
  w.__wbsWidget.setLanguage('zh');
  modelError = 'Demo read error';
  $('#wd-model-refresh').click();
  await waitFor(() => modelRows().length === 3);
  assert.equal($('.wd-model-effect'),null);
  assert.ok($$('[data-model-enable]').every(button=>button.disabled));
  assert.match($('#wbs-model-tip').textContent,/请先刷新/);
  tab('official').click();
  assert.equal($('#wbs-model-official-count').textContent,'—');
  assert.match($('#wbs-model-list').textContent,/Demo read error/);
  failModels = true; modelError = '';
  $('[data-wd-model-retry]').click();
  await waitFor(() => $('#wbs-model-list').textContent.includes('Demo offline'));
  tab('mine').click();
  assert.equal(modelRows().length,0);
  failModels = false; $('[data-wd-model-retry]').click();
  await waitFor(() => modelRows().length === 3);
  assert.equal($('#wbs-model-official-count').textContent,'4');
  // Storage: exercise the bundled pane with synthetic snapshots and jobs only.
  const storageTab = () => $('[data-tab="spaces"]').click();
  const view = id => $(`[data-space-view="${id}"]`);
  const rescan = () => $('#wbs-space-rescan');
  const storageRows = () => $$('#wd-space-details .wbs-space-row:not(.wbs-space-row-more)');
  storageTab();
  await waitFor(() => $('#wbs-space-start'));
  assert.ok(rescan().hidden);
  assert.equal(calls.filter(x=>x.endsWith('/space/scan/start')).length,0);
  $('#wbs-space-start').click();
  await waitFor(() => !$('#wbs-space-scan-btn').hidden);
  assert.ok(!$('#wbs-space-start') && rescan().hidden);
  $('#wbs-space-scan-btn').click();
  assert.ok($('#wbs-space-scan-btn').disabled);
  await waitFor(() => $('#wbs-space-scan.paused'));
  assert.equal(cancelledJob,'scan-1');
  assert.ok(!rescan().hidden && !$('#wbs-space-start'));
  storageSnapshot = storageDemo; storageJob = null;
  $('[data-tab="models"]').click(); storageTab();
  await waitFor(() => view('accounts'));
  assert.equal($$('[data-space-view]').length,4);
  assert.equal($('.wbs-space-hero strong').textContent,'10 MB');
  assert.match($('.wbs-space-note.warn').textContent,/2 个条目/);
  assert.match($('#wbs-space-stamp').textContent,/^\d{4}-\d\d-\d\d/);
  assert.equal(storageRows()[0].querySelector('b').textContent,'账号 主题');
  assert.equal(storageRows()[0].querySelector('.wbs-space-size i').textContent,'<0.1%');
  const storageReads = calls.filter(x=>x.startsWith('/api/space/')).length;
  $('[data-space-key="files"]').click();
  assert.equal(storageRows()[0].querySelector('b').textContent,'小账户');
  assert.equal(w.document.activeElement.dataset.spaceKey,'files');
  view('spaces').click();
  assert.equal(storageRows().length,15);
  assert.ok($('.wbs-space-row-more'));
  $('[data-space-more]').click();
  assert.equal(storageRows().length,19);
  const sq = $('#wd-space-query'); sq.focus(); search(sq,'尾部检索 18');
  assert.equal(storageRows().length,1); assert.equal(sq,w.document.activeElement);
  assert.match(storageRows()[0].textContent,/studio-18/);
  search(sq,'/work/studio-17'); assert.equal(storageRows().length,1);
  search(sq,'not-there'); $('[data-space-clear]').click(); assert.equal(sq.value,'');
  assert.equal(sq,w.document.activeElement);
  view('conversations').click();
  assert.equal($('.wbs-space-name b').textContent,'会话 主题 <demo>');
  w.__wbsWidget.setLanguage('en');
  assert.equal($('.wbs-space-name b').textContent,'会话 主题 <demo>');
  assert.equal(sq.placeholder,'Search names or paths');
  assert.match($('.wbs-space-name i').textContent,/Copies ×3/);
  w.__wbsWidget.setLanguage('zh');
  view('shared').click(); assert.equal(storageRows().length,2);
  view('accounts').click(); assert.equal($('.wbs-space-sort.on').dataset.spaceKey,'files');
  assert.equal(calls.filter(x=>x.startsWith('/api/space/')).length,storageReads);
  rescan().click(); await waitFor(() => !$('#wbs-space-scan-btn').hidden);
  view('spaces').click(); assert.ok(rescan().hidden && !$('.wd-space-previous').hidden);
  storageSnapshot = {...storageDemo,totals:{...storageDemo.totals,bytes:11534336}};
  storageJob = {...storageJob,status:'done'};
  await waitFor(() => $('.wbs-space-hero strong').textContent === '11 MB');
  assert.ok($('.wd-space-previous').hidden && !rescan().hidden);
  rescan().click(); await waitFor(() => !$('#wbs-space-scan-btn').hidden);
  storageError = true;
  await sleep(5900);
  await waitFor(() => $('#wbs-space-scan.err'));
  assert.equal(readFailures,5); assert.equal(rescan().textContent,'重新读取');
  assert.equal($('.wbs-space-hero strong').textContent,'11 MB');
  storageError = false; storageJob = null;
  rescan().click(); await waitFor(() => !$('#wbs-space-scan.on'));
  assert.equal(calls.filter(x=>x.endsWith('/space/scan/start')).length,3);
  assert.ok(!calls.some(x=>x.startsWith('/api/space/') && !/\/scan\/(start|status|result|cancel)$/.test(x)));
  console.log('PASS: storage snapshot, local search, sorting, pagination, cancellation, five-failure cap and retry');
  panel.classList.add('wbs-quick');
  assert.ok(errors.length === 0, errors.join('; '));
  console.log('PASS: sessions, automation and models; filters, selection scope, polling, dialogs, masking, keyboard and retry');
  process.exit(0);
})().catch(err => { console.error('FAIL:', err && err.stack || err); process.exit(1); });
