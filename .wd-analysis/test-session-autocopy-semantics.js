'use strict';
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const caps = require(path.join(ROOT, 'scripts', 'profiles')).getProfile('workbuddy-cn').capabilities;
const readScripts = (n) => fs.readFileSync(path.join(ROOT, 'scripts', n), 'utf8');

let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); process.exitCode = 1; }
}
const tick = () => new Promise((r) => setImmediate(r));
async function waitFor(fn, ms = 4000) {
  const end = Date.now() + ms;
  while (!fn() && Date.now() < end) await tick();
  return fn();
}

(async () => {
  // A. 静态语义断言
  const src = readScripts('inject.js');
  ok(src.includes("var label = isWs ? '整空间自动同步' : (inherited ? '随空间同步' : '本条自动同步')") && (src.match(/wbs-sess-auto-label/g) || []).length >= 4, '三档按钮文案在渲染与局部刷新两处都统一赋值：整空间自动同步 / 本条自动同步 / 随空间同步');
  ok(src.includes('id="wbs-sess-autocopy-guide"') && src.includes('data-guide-act="drop-workspaces"') && src.includes('data-guide-act="clear-all"'), '含可展开规则说明条与两个减负快捷操作');
  ok(/#wbs-sess-autocopy-guide:not\(\[open\]\) > \.wbs-sess-guide-body\{display:none/.test(src), '收起态 CSS 显式 display:none 不被 flex 覆盖（折叠真正只占一行）');
  ok(src.includes('会复制哪些文件到目标账号') && src.includes('多账号臃肿与磁盘占用') && src.includes('硬链接去重') && src.includes('本地删除抑制') && src.includes('按场景怎么选') && src.includes('data-guide-act="open-spaces"'), '说明文案覆盖复制文件、多账号臃肿/硬链接边界、分叉覆盖、删除抑制与场景建议')
  ok(!/title="' \+ escAttr\(title\)[\s\S]{0,120}disabled/.test(src.slice(src.indexOf('function autoCopyButton('), src.indexOf('function autoCopyButton(') + 1800)), '随空间同步不再用 disabled 锁死开关');

  // B. JSDOM + 有状态后端规则模型（与 lib.js isAutoCopySessionSelected 并集语义一致）
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => errors.push(e.message.slice(0, 160)));
  const dom = new JSDOM('<html><head></head><body></body></html>', { url: 'https://panel.invalid/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
  const w = dom.window;
  const $ = (s) => w.document.querySelector(s);
  const $$ = (s) => [...w.document.querySelectorAll(s)];

  const backend = {
    all: false,
    workspaces: { '/work/projA': '/work/projA' },
    sessionIds: new Set(['s3']),
  };
  const posts = [];
  const baseSessions = [
    { id: 's1', user_id: 'alpha', cwd: '/work/projA', title: '项目A 第一条', last_activity_at: Date.now() },
    { id: 's2', user_id: 'alpha', cwd: '/work/projA', title: '项目A 第二条', last_activity_at: Date.now() - 1000 },
    { id: 's3', user_id: 'alpha', cwd: '/work/projB', title: '项目B 单独勾选', last_activity_at: Date.now() - 2000 },
  ];
  w.fetch = async (url, opts = {}) => {
    const route = new URL(url, w.location.href).pathname;
    let data = { ok: true };
    if (route === '/api/accounts') data = { ok: true, accounts: [{ uid: 'alpha', nickname: 'Alpha', isCurrent: true }, { uid: 'beta', nickname: 'Beta' }] };
    if (route === '/api/sessions') {
      data = {
        ok: true, uid: 'alpha', totalBytes: 3000, autoCopyAll: backend.all,
        autoCopy: { sessionIds: Array.from(backend.sessionIds), workspaces: Object.keys(backend.workspaces) },
        sessions: baseSessions.map((s) => Object.assign({}, s, {
          autoCopySession: backend.sessionIds.has(s.id),
          autoCopyWorkspace: Object.prototype.hasOwnProperty.call(backend.workspaces, s.cwd),
        })),
      };
    } else if (route === '/api/sessions/auto-copy' && opts.method === 'POST') {
      const body = JSON.parse(opts.body);
      posts.push(body);
      if (body.kind === 'workspace') {
        if (body.enabled) backend.workspaces[body.key] = body.key; else delete backend.workspaces[body.key];
      } else if (body.kind === 'session') {
        if (body.enabled) backend.sessionIds.add(body.key); else backend.sessionIds.delete(body.key);
      }
      data = { ok: true, rules: { sessionIds: Array.from(backend.sessionIds), workspaces: Object.keys(backend.workspaces) } };
    } else if (route === '/api/sessions/auto-copy-all' && opts.method === 'POST') {
      backend.all = JSON.parse(opts.body).enabled;
      data = { ok: true, autoCopyAll: backend.all };
    }
    return { ok: true, json: async () => data, text: async () => JSON.stringify(data) };
  };
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
  w.__wbsPanelOpen = true;
  w.localStorage.setItem('workdaddy.ui.language', 'zh');
  w.eval(readScripts('toast-runtime.js'));
  w.eval(readScripts('workbuddy-compat.js'));
  const code = readScripts('inject.js')
    .replaceAll('__WBS_API__', 'https://panel.invalid')
    .replaceAll('__WBS_CAPS__', JSON.stringify(caps))
    .replaceAll('__WBS_DIAGNOSTICS_ENABLED__', 'false')
    .replaceAll('__WBS_PLATFORM__', '"darwin"')
    .replaceAll('__WBS_PROFILE__', 'workbuddy-cn');
  w.eval(code);

  await waitFor(() => $('.wbs-tab[data-tab="sessions"]'));
  $('.wbs-tab[data-tab="sessions"]').click();
  await waitFor(() => $('.wbs-sess-row .wbs-sess-auto[data-auto-kind="session"]'));

  const modeText = $('#wbs-sess-guide-mode') && $('#wbs-sess-guide-mode').textContent;
  const briefText = $('#wbs-sess-guide-brief') && $('#wbs-sess-guide-brief').textContent;
  ok(modeText === '按空间和单条同步' && briefText.includes('1 个空间 · 1 条指定会话') && briefText.includes('新会话也会同步'), '说明条实时显示「按空间和单条同步」及精确规则数（不被列表筛选干扰）: ' + modeText + ' / ' + briefText);
  ok($('#wbs-sess-auto-all .wbs-sess-auto-all-label').textContent === '切号同步全部会话', '顶部总开关文案为「切号同步全部会话」');

  const s1Btn = $('.wbs-sess-auto[data-auto-kind="session"][data-auto-key="s1"]');
  const wsBtn = $('.wbs-sess-auto[data-auto-kind="workspace"][data-auto-key="/work/projA"]');
  const s3Btn = $('.wbs-sess-auto[data-auto-kind="session"][data-auto-key="s3"]');
  ok(wsBtn && wsBtn.querySelector('.wbs-sess-auto-label').textContent === '整空间自动同步' && wsBtn.getAttribute('aria-pressed') === 'true', '空间头按钮明确标为「整空间自动同步」且显示已开启');
  ok(s1Btn && s1Btn.querySelector('.wbs-sess-auto-label').textContent === '随空间同步' && s1Btn.classList.contains('inherited') && !s1Btn.disabled, '受空间规则覆盖的会话显示「随空间同步」徽标态而非锁死开关');
  ok(s3Btn && s3Btn.querySelector('.wbs-sess-auto-label').textContent === '本条自动同步' && s3Btn.getAttribute('aria-pressed') === 'true', '单独勾选的会话显示「本条自动同步」');

  // 点击随空间同步：只解释，不写后端、不误关
  const postsBefore = posts.length;
  s1Btn.click();
  await new Promise((r) => setTimeout(r, 120));
  ok(posts.length === postsBefore && backend.workspaces['/work/projA'] === '/work/projA', '点击「随空间同步」不会误发请求改变空间规则，只给出原因提示');

  // 关闭空间规则：s1/s2 自动掉出同步，s3 单条勾选完好保留
  wsBtn.click();
  await waitFor(() => {
    const b1 = $('.wbs-sess-auto[data-auto-kind="session"][data-auto-key="s1"]');
    return b1 && !b1.classList.contains('inherited') && b1.getAttribute('aria-pressed') === 'false' && Object.keys(backend.workspaces).length === 0 && $('#wbs-sess-guide-mode').textContent === '仅单条同步';
  });
  const s1After = $('.wbs-sess-auto[data-auto-kind="session"][data-auto-key="s1"]');
  const s3After = $('.wbs-sess-auto[data-auto-kind="session"][data-auto-key="s3"]');
  ok(s1After.querySelector('.wbs-sess-auto-label').textContent === '本条自动同步' && !backend.sessionIds.has('s1'), '关闭整空间规则后，未单独勾选的 s1 不再自动同步');
  ok(s3After.getAttribute('aria-pressed') === 'true' && backend.sessionIds.has('s3'), '关闭整空间规则后，单独勾选的 s3 规则完整保留');
  ok($('#wbs-sess-guide-mode').textContent === '仅单条同步' && $('#wbs-sess-guide-brief').textContent.includes('1 条指定会话'), '说明条随即更新为「仅单条同步 1 条指定会话」');

  // 同步视图只缩小展示范围，不能改规则；隐藏行也要随空间更新。
  const beforeFilter = posts.length;
  const only = () => $('.wbs-sess-summary-auto');
  const find = $('#wd-session-query');
  function search(text) { find.value = text; find.dispatchEvent(new w.Event('input')); }
  only().click();
  ok(only().getAttribute('aria-pressed') === 'true' && w.document.activeElement === only() && $$('.wbs-sess-row').length === 1 && $('.wbs-sess-sync').dataset.id === 's3', '只看同步过滤掉未选会话，键盘焦点保留');
  search('第一条');
  ok(!$('.wbs-sess-row') && $('#wbs-sess-guide-mode').textContent === '仅单条同步', '搜索与同步取交集，概览不随空结果误报');
  $('[data-wd-show-unsynced]').click();
  ok(posts.length === beforeFilter && $$('.wbs-sess-row').length === 1 && find.value === '第一条', '退出只看同步保留搜索词且不修改规则');
  $('.wbs-sess-auto[data-auto-kind="workspace"]').click();
  await waitFor(() => $('#wbs-sess-guide-mode').textContent === '按空间和单条同步');
  search('');
  ok($$('.wbs-sess-auto.inherited').length === 2, '搜索隐藏的同空间会话也更新继承状态');
  $('.wbs-sess-auto[data-auto-kind="workspace"]').click();
  await waitFor(() => $('#wbs-sess-guide-mode').textContent === '仅单条同步');
  const topics = $$('.wbs-sess-guide-sec');
  ok(topics.length === 4 && topics.every(t => t.tagName === 'DETAILS' && !t.open), '四类说明按需展开');
  topics[0].open = true;
  w.__wbsWidget.setLanguage('en');
  ok($('#wbs-sess-guide-mode').textContent === 'Selected sessions only' && $('.wbs-sess-guide-sec').open, '切到英文保留展开项并更新概览');
  w.__wbsWidget.setLanguage('zh');
  ok($('#wbs-sess-guide-mode').textContent === '仅单条同步' && $('.wbs-sess-tools #wbs-cloud-card') && $('#wbs-sess-main-card #wbs-cost-card'), '切回中文，云端残留归入工具，成本随主区滚动');
  const account = $('#wbs-sess-account-select');
  account.value = '*'; account.dispatchEvent(new w.Event('change'));
  await waitFor(() => $('#wbs-sess-guide-mode').textContent === '查看全部账号');
  ok($('#wbs-sess-guide-mode').textContent === '查看全部账号' && !$('[data-guide-act="clear-all"]'), '全部账号视图不误报规则或提供单账号清空操作');
  account.value = ''; account.dispatchEvent(new w.Event('change'));
  await waitFor(() => $('#wbs-sess-guide-mode').textContent === '仅单条同步');

  // 展开说明并一键关闭全部自动同步：弹自定义确认，确认后才清空
  $('#wbs-sess-autocopy-guide').open = true;
  const clearBtn = $('[data-guide-act="clear-all"]');
  ok(!!clearBtn, '展开说明区后能看到「关闭全部自动同步（切号最快）」操作按钮');
  clearBtn.click();
  await waitFor(() => $('#wbs-sess-modal') && $('#wbs-sess-modal').getAttribute('data-open') === 'true');
  ok($('#wbs-sess-modal-body').textContent.includes('不会删除任何已有会话') && $('#wbs-sess-modal-body').textContent.includes('直接切换'), '确认弹窗明确承诺不删已有会话并说明切号将直接进行');
  ok(backend.sessionIds.size === 1 && !backend.all, '确认前不提前修改后端规则');
  $('#wbs-sess-modal-ok').click();
  await waitFor(() => backend.sessionIds.size === 0 && Object.keys(backend.workspaces).length === 0 && $('#wbs-sess-guide-mode').textContent === '未开启自动同步');
  ok(!backend.all && $('#wbs-sess-guide-mode').textContent === '未开启自动同步' && $('#wbs-sess-guide-brief').textContent.includes('不复制文件'), '确认后规则全部清零且说明条切到「未开启自动同步（不复制文件）」');

  only().click();
  ok(!$('.wbs-sess-row') && $('[data-wd-show-unsynced]'), '无自动同步会话时可恢复筛选');
  // 顶部总开关开启：说明条切到切号时同步全部会话并提示接管
  $('#wbs-sess-auto-all').click();
  await waitFor(() => backend.all === true && $('#wbs-sess-guide-mode').textContent === '切号时同步全部会话');
  ok($('#wbs-sess-guide-brief').textContent.includes('接管'), '开启顶部总开关后说明条明确提示「接管下方开关」且后端规则独立保留');

  ok($$('.wbs-sess-row').length === 3 && only().getAttribute('aria-pressed') === 'true', '全量模式显示所有命中会话');
  // 关掉总开关后展开说明，检查 4 个主题块与跳空间页导航
  $('#wbs-sess-auto-all').click();
  await waitFor(() => backend.all === false && $('#wbs-sess-guide-mode').textContent === '未开启自动同步');
  $('#wbs-sess-autocopy-guide').open = true;
  ok(w.document.querySelectorAll('#wbs-sess-guide-body .wbs-sess-guide-sec').length === 4, '展开说明区渲染 4 个主题板块（文件/臃肿/坑/建议）而非只谈快慢');
  const spBtn = $('[data-guide-act="open-spaces"]');
  ok(!!spBtn, '说明区提供直达「空间」页查看体积占用的入口按钮');
  spBtn.click();
  await tick();
  ok($('.wbs-pane[data-pane="spaces"]').classList.contains('active'), '点击空间占用入口能切换到「空间」tab');


  process.exitCode = failed ? 1 : 0;
  console.log('test-session-autocopy-semantics: ' + pass + ' passed, ' + failed + ' failed');
  process.exit(process.exitCode || 0);
})().catch((e) => { console.error(e); process.exit(1); });
