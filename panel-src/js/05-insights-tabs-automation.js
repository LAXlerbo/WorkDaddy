    // ===== 模型效率（T20：思考效率与模型性价比）=====
    // 为什么单独一个入口，而不是并进「用量看板」（2026-09-23 决策，两条理由）：
    //   ① 看板是**生成期把数据内嵌**的离线快照（还带「重新生成」按钮），而思考秒数来自
    //      traces、每天新增几百个文件 —— 塞进快照当场就旧了，还会拖慢看板首屏；
    //   ② 看板已有「积分效率（积分 ÷ 百万 token）」，与本表的「credit/1k（积分 ÷ 千 token）」
    //      是**同一比值的两种刻度** —— 两处并存就得回答「为什么两个数」（本仓『同页两个数
    //      不许打架』纪律）。⇒ 独立入口，只回答一个问题：哪个模型快、哪个划算。
    // ⚠️ 历史：原「用量统计」（自绘折线/排行）的入口在 2026-09-23 融合进看板时被刻意摘掉
    //    （见 .wd-tmp/patch-inject-unified.js），其 onTokenStats 已成死代码 —— 所以 T20 的表
    //    不能挂在那里（挂上去用户永远看不到）。
    var perfDays = 7;
    function perfTableHtml(stats) {
      var all = (stats && stats.models) || [];
      // 本表只表达「时间维度 × token 维度」两列（输出 / tok/s）。只有积分、既没有可观测
      // token 又没有时长的模型（实测本机 7 天里的 glm-5.2）留在这里就是**一行全是「—」**，
      // 看着像 bug。⇒ 不列入，但**明说省了多少**，不静默丢。
      var rows = all.filter(function (item) { return item.thinkingSec || item.output; });
      var creditOnly = all.length - rows.length;
      var pick = function (value, digits) {
        if (value === null || value === undefined) return '—';
        if (!Number.isFinite(Number(value))) return '—';
        return digits === undefined ? String(Math.round(Number(value))) : Number(value).toFixed(digits);
      };
      if (!rows.length) return '<div class="wbs-perf-note">暂无数据</div>';
      var html = '<div class="wbs-perf-table">' +
        '<div class="wbs-perf-row wbs-perf-head"><span>模型</span><span>输出</span><span>tok/s</span><span>缓存</span><span>credit/1k</span><span>每次</span></div>' +
        rows.slice(0, 10).map(function (item) {
          return '<div class="wbs-perf-row"><span title="' + escAttr(item.model) + '">' + esc(item.model) + '</span>' +
            '<b>' + (item.output === null || item.output === undefined ? '—' : esc(formatTokenCount(item.output))) + '</b>' +
            '<b>' + esc(pick(item.tokPerSec, 1)) + '</b>' +
            '<b>' + esc(item.replyHitRate === null || item.replyHitRate === undefined ? '—' : pick(item.replyHitRate * 100, 1) + '%') + '</b>' +
            '<b>' + esc(pick(item.creditPer1kTokens, 3)) + '</b>' +
            '<em>' + esc(pick(item.creditPerTrace, 2)) + '</em></div>';
        }).join('') + '</div>' +
        '<div class="wbs-perf-note">tok/s = 同模型成功调用输出 token ÷ 调用总耗时（含首字等待、不含工具执行）｜缓存 = 仅正文回复轮命中率｜credit/1k = 积分 ÷ 千输出 token｜每次 = 每个 agent 轮次均摊的积分</div>';
      // 一行一个文本节点（禁 join 拼整句）：i18n 扫描器逐个文本节点查词典，
      // 拼成一整句会让「模型归属率 91%」这类带动态数的句子整句落空。
      var ratio = stats.coverage && stats.coverage.attributedRatio;
      if (Number.isFinite(Number(ratio))) {
        html += '<div class="wbs-perf-note">模型归属率 ' + esc(String(Math.round(Number(ratio) * 100))) + '%</div>';
      }
      if (creditOnly > 0) {
        html += '<div class="wbs-perf-note">另有 ' + esc(String(creditOnly)) + ' 个模型只有积分记录、没有可观测的 token 或时长，未列入本表</div>';
      }
      var warn = (stats.warnings || [])[0];
      // 服务端告警是「数据」不是「文案」：加 data-wbs-i18n-skip，别让翻译层去猜它
      if (warn) html += '<div class="wbs-perf-note" data-wbs-i18n-skip>' + esc(warn) + '</div>';
      return html;
    }
    function onThinkingPerf() {
      if (typeof hideCreditTooltip === 'function') hideCreditTooltip();
      if (typeof closeDailyProgressPopover === 'function') closeDailyProgressPopover();
      var existing = document.getElementById('wbs-thinking-perf-modal');
      if (existing) { if (existing.__wbsClose) existing.__wbsClose(); else existing.remove(); }
      var mask = document.createElement('div');
      mask.id = 'wbs-thinking-perf-modal';
      mask.className = 'wbs-modal-mask wbs-usage-modal-mask';
      mask.innerHTML = '<div class="wbs-modal wbs-token-stats-modal wbs-perf-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-thinking-perf-title">' +
        '<div class="wbs-usage-header"><div class="wbs-modal-title" id="wbs-thinking-perf-title">模型效率</div>' +
        '<div class="wbs-usage-period"><span>时间</span><div class="wbs-usage-segment" role="group" aria-label="统计时间">' +
        [1, 7, 30, 90].map(function (days) {
          return '<button type="button" data-perf-days="' + days + '" aria-pressed="' + (days === perfDays) + '"' + (days === perfDays ? ' class="active"' : '') + '>' +
            ({ 1: '今天', 7: '近 7 天', 30: '近 30 天', 90: '近 90 天' })[days] + '</button>';
        }).join('') + '</div></div></div>' +
        '<div class="wbs-usage-scroll"><div class="wbs-token-stats-body" data-perf-body>' +
        '<div class="wbs-token-stats-loading" role="status">正在读取 traces…（首次约 3 秒）</div></div></div>' +
        '<div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" data-perf-close>关闭</button></div></div>';
      mountPersistentOverlay(mask);
      var body = mask.querySelector('[data-perf-body]');
      var focusBefore = document.activeElement;
      var serial = 0;
      function closePerf() {
        mask.remove();
        if (focusBefore && focusBefore.isConnected) focusBefore.focus();
      }
      mask.__wbsClose = closePerf;
      registerDisposer(function () { mask.remove(); });
      mask.querySelector('[data-perf-close]').addEventListener('click', closePerf);
      mask.addEventListener('click', function (event) { event.stopPropagation(); if (event.target === mask) closePerf(); });
      ['pointerdown', 'pointerup', 'keyup', 'keypress'].forEach(function (name) { mask.addEventListener(name, function (event) { event.stopPropagation(); }); });
      mask.addEventListener('keydown', function (event) {
        event.stopPropagation();
        if (event.key === 'Escape') { event.preventDefault(); closePerf(); }
      });
      // 首屏慢（要扫 traces，首次 3–8 秒）⇒ 先渲染骨架再异步填表，绝不阻塞面板。
      function load() {
        var current = ++serial;
        body.innerHTML = '<div class="wbs-token-stats-loading" role="status">正在读取 traces…（首次约 3 秒）</div>';
        api('/api/thinking-stats?days=' + encodeURIComponent(perfDays)).then(function (reply) {
          if (current !== serial || !mask.isConnected) return;
          body.innerHTML = perfTableHtml((reply && reply.stats) || {});
          applyI18n(body);
        }).catch(function () {
          if (current !== serial || !mask.isConnected) return;
          body.innerHTML = '<div class="wbs-perf-note">读取失败（traces 统计不可用）</div>';
          applyI18n(body);
        });
      }
      mask.querySelectorAll('[data-perf-days]').forEach(function (button) {
        button.addEventListener('click', function () {
          var next = Number(button.getAttribute('data-perf-days'));
          if (!next || next === perfDays) return;
          perfDays = next;
          mask.querySelectorAll('[data-perf-days]').forEach(function (item) {
            var on = Number(item.getAttribute('data-perf-days')) === perfDays;
            item.classList.toggle('active', on);
            item.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
          load();
        });
      });
      load();
      applyI18n(mask);
    }

    // ===== 用量看板（统一版）=====
    // 2026-09-23 融合：原「用量统计」（自绘折线/排行）与第三方 Usage Status 看板合成**一个** HTML 面板。
    // 面板侧只做两件事：把 daemon 静态服务 /usage-unified/ 的最新产物塞进 iframe、按需 POST 重算；
    // 三维筛选（日期 × 账号 × 模型）与全部图表都在 HTML 内完成（数据内嵌 ⇒ 切筛选零延迟、断网可用）。
    function wbsIsDarkTheme() {
      try {
        var h = document.documentElement;
        if (h.classList.contains('cb-dark')) return true;
        var t = String(h.getAttribute('data-theme') || '').toLowerCase();
        if (!t) t = String(document.body.getAttribute('data-theme') || '').toLowerCase();
        if (t === 'dark') return true;
        var v = String(document.body.getAttribute('data-vscode-theme-name') || '').toLowerCase();
        return v.indexOf('dark') >= 0;
      } catch (_) { return false; }
    }

    function onUsageBoard() {
      if (typeof hideCreditTooltip === 'function') hideCreditTooltip();
      if (typeof closeDailyProgressPopover === 'function') closeDailyProgressPopover();
      var existing = document.getElementById('wbs-usage-board-modal');
      if (existing) { if (existing.__wbsClose) existing.__wbsClose(); else existing.remove(); }
      var mask = document.createElement('div');
      mask.id = 'wbs-usage-board-modal';
      mask.className = 'wbs-modal-mask wbs-usage-modal-mask';
      mask.innerHTML = '<div class="wbs-modal wbs-usage-board-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-usage-board-title">' +
        '<div class="wbs-usage-header wbs-usage-board-head"><div class="wbs-token-stats-head">' +
        '<div class="wbs-modal-title" id="wbs-usage-board-title">用量看板<span class="wbs-usage-board-tag">统一版 · 账号 × 模型 × 日期</span><span class="wbs-usage-board-time" data-board-time></span></div>' +
        '<span class="wbs-usage-board-acts">' +
        '<button type="button" class="wbs-usage-board-refresh" data-board-src title="切到第三方 Usage Status 原版看板（与补充指标同源）">第三方原版</button>' +
        '<button type="button" class="wbs-usage-board-refresh" data-board-refresh title="重新扫描本机数据并重算看板">重新生成</button>' +
        '</span>' +
        '</div></div>' +
        '<div class="wbs-usage-board-body">' +
        '<iframe class="wbs-usage-board-frame" data-board-frame title="WorkBuddy 用量看板"></iframe>' +
        '<div class="wbs-usage-board-overlay" data-board-overlay role="status" aria-live="polite"><div class="wbs-token-stats-spinner"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle></svg></div><span data-board-msg>正在载入看板…</span></div>' +
        '</div>' +
        '<div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" data-board-close>关闭</button></div></div>';
      mountPersistentOverlay(mask);
      var frame = mask.querySelector('[data-board-frame]');
      var overlay = mask.querySelector('[data-board-overlay]');
      var msg = mask.querySelector('[data-board-msg]');
      var refreshBtn = mask.querySelector('[data-board-refresh]');
      var srcBtn = mask.querySelector('[data-board-src]');
      var timeLabel = mask.querySelector('[data-board-time]');
      var unifiedUrl = API + '/usage-unified/';
      var legacyUrl = API + '/usage-board/';
      var useLegacy = false;
      var focusBefore = document.activeElement;
      var loadTimer = null;
      function boardUrl() {
        var base = useLegacy ? legacyUrl : unifiedUrl;
        return base + '?theme=' + (wbsIsDarkTheme() ? 'dark' : 'light');
      }
      function closeBoard() {
        if (loadTimer) clearTimeout(loadTimer);
        mask.remove();
        if (focusBefore && focusBefore.isConnected) focusBefore.focus();
      }
      mask.__wbsClose = closeBoard;
      registerDisposer(function () { if (loadTimer) clearTimeout(loadTimer); mask.remove(); });
      mask.querySelector('[data-board-close]').addEventListener('click', closeBoard);
      mask.addEventListener('click', function (event) { event.stopPropagation(); if (event.target === mask) closeBoard(); });
      ['pointerdown', 'pointerup', 'keyup', 'keypress'].forEach(function (name) { mask.addEventListener(name, function (event) { event.stopPropagation(); }); });
      mask.addEventListener('keydown', function (event) {
        event.stopPropagation();
        if (event.key === 'Escape') { event.preventDefault(); closeBoard(); }
      });
      function showOverlay(text) { if (msg) msg.textContent = text; overlay.removeAttribute('hidden'); }
      function hideOverlay() { overlay.setAttribute('hidden', ''); }
      function syncSrcBtn() { if (srcBtn) srcBtn.textContent = useLegacy ? '返回统一版' : '第三方原版'; }
      function loadBoard(bust) {
        showOverlay('正在载入看板…');
        if (loadTimer) clearTimeout(loadTimer);
        loadTimer = setTimeout(function () {
          if (!overlay.hasAttribute('hidden')) showOverlay('看板仍在载入…若长时间空白，点右上角「重新生成」。');
        }, 6000);
        frame.addEventListener('load', function onLoad() {
          frame.removeEventListener('load', onLoad);
          if (loadTimer) clearTimeout(loadTimer);
          hideOverlay();
        });
        frame.src = boardUrl() + (bust ? '&t=' + Date.now() : '');
      }
      function fmtBoardTime(ms) {
        if (!ms) return '';
        var d = new Date(ms);
        function p2(n) { return String(n).padStart(2, '0'); }
        return '生成于 ' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
      }
      function generateBoard(reloadAfter) {
        refreshBtn.disabled = true;
        if (srcBtn) srcBtn.disabled = true;
        showOverlay('正在扫描本机数据并重算看板…约 10–30 秒（含第三方补充指标）');
        return api('/api/usage-unified/generate', { method: 'POST' }).then(function (r) {
          if (timeLabel && r && r.elapsedMs) timeLabel.textContent = '本次重算 ' + Math.round(r.elapsedMs / 1000) + 's';
          showOverlay('生成完成，正在载入…');
          if (useLegacy) { useLegacy = false; syncSrcBtn(); }
          loadBoard(reloadAfter !== false);
        }).catch(function (err) {
          showOverlay('生成失败：' + ((err && err.message) || '未知错误') + '\n可点右上角「重新生成」重试；原始数据未受影响。');
        }).then(function () { refreshBtn.disabled = false; if (srcBtn) srcBtn.disabled = false; });
      }
      refreshBtn.addEventListener('click', function () {
        if (refreshBtn.disabled) return;
        generateBoard(true);
      });
      if (srcBtn) srcBtn.addEventListener('click', function () {
        useLegacy = !useLegacy;
        syncSrcBtn();
        if (useLegacy) { loadBoard(true); return; }
        api('/api/usage-unified/status').then(function (s) {
          if (s && s.exists) loadBoard(true); else generateBoard(true);
        }).catch(function () { generateBoard(true); });
      });
      mask.querySelector('[data-board-close]').focus();
      // 首次打开先问状态：有产物直接载入；没有就自动算一次（否则用户点开的是一个空窗口）。
      api('/api/usage-unified/status').then(function (s) {
        if (timeLabel) timeLabel.textContent = (s && s.exists) ? fmtBoardTime(s.mtime) : '';
        if (s && s.exists) return loadBoard(false);
        return generateBoard(false);
      }).catch(function () { loadBoard(false); });
    }

    // ===== Tab 切换 =====
    // 快捷视图只改变现有面板的呈现，复用账号行、权限判断和二次确认。
    var viewKey = 'workdaddy.ui.quick.' + PROFILE_ID;
    var modeButton = panel.querySelector('#wbs-view-toggle');
    var dashboard = null, panelShell = null;
    var fullSize = null;
    function panelText(zh, en) { return WBS_LANGUAGE === 'en' ? en : zh; }
    function updatePanelLabels() {
      if (sessionsPane && sessionsPane.dataset.built && sessionsPane.dataset.guideLang !== WBS_LANGUAGE) {
        updateSessionGuideBar();
        updateSessFilterSummary();
      }
      var compact = panel.classList.contains('wbs-quick');
      if (dashboard) dashboard.paint();
      if (panelShell) panelShell.sync(compact);
    }
    function setQuickView(compact) {
      if (!modeButton || compact === panel.classList.contains('wbs-quick')) return;
      clearTimeout(panelTabRetry);
      cancelAccountAction(true);
      panel.classList.toggle('wbs-quick', compact);
      if (compact) {
        fullSize = [panel.style.maxWidth, panel.style.maxHeight];
        panel.style.maxWidth = 'min(392px, 94vw)';
        panel.style.maxHeight = 'min(460px, calc(100vh - 90px))';
        switchTab('account');
      } else if (fullSize) {
        panel.style.maxWidth = fullSize[0];
        panel.style.maxHeight = fullSize[1];
        fullSize = null;
      }
      if (dashboard) dashboard.reset();
      updatePanelLabels();
      try { localStorage.setItem(viewKey, compact ? '1' : '0'); } catch (_) {}
    }
    if (tabBar && modeButton) {
      tabBar.id = 'wbs-primary-tabs';
      tabBar.setAttribute('aria-orientation', 'vertical');
      ['account','credits','sessions','automations','spaces','models','enhance','token','theme','pc','settings','about'].forEach(function (name) {
        var tab = tabBar.querySelector('[data-tab="' + name + '"]');
        if (tab) tabBar.appendChild(tab);
      });
      tabBar.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        var tabs = Array.from(tabBar.querySelectorAll('.wbs-tab:not([disabled])')).filter(function (t) { return !t.hidden && t.style.display !== 'none'; });
        var idx = tabs.indexOf(e.target);
        if (idx < 0) return;
        e.preventDefault(); e.stopPropagation();
        tabs[(idx + (e.key === 'ArrowUp' ? -1 : 1) + tabs.length) % tabs.length].focus();
      });
      modeButton.addEventListener('click', function () {
        setQuickView(!panel.classList.contains('wbs-quick'));
        if (!panel.classList.contains('wbs-quick')) restorePanelTab(0);
      });
      panel.classList.add('wbs-primary-nav');
      panelShell = mountPanelShell();
      updatePanelLabels();
    }

    // ===== 标签记忆：记住上次停在哪一页 =====
    // ⚠️ 面板不记忆的代价是实打实的：「记忆」排在第 10 位，每次重开面板都要从「账号」
    //    横跨整条标签栏重新点一次。存 localStorage 并按 profile 分开，多客户端互不覆盖。
    var PANEL_TAB_KEY = 'wbs-panel-tab-' + PROFILE_ID;
    function rememberTab(name) {
      try { if (name && /^[a-z]{3,16}$/.test(name)) localStorage.setItem(PANEL_TAB_KEY, name); } catch (_) {}
    }
    function readPanelTab() {
      try {
        var v = localStorage.getItem(PANEL_TAB_KEY);
        return (v && /^[a-z]{3,16}$/.test(v)) ? v : '';
      } catch (_) { return ''; }
    }
    /**
     * 打开面板时恢复到上次那一页。
     * ⚠️ 必须带重试：外挂页（如「记忆」）是后注入的，面板刚显示时它的 tab/pane 可能还没挂上；
     *    只试一次就会「有时恢复得回去、有时回不去」。用局部 setTimeout，不依赖外层具名定时器。
     */
    var panelTabRetry = null;
    function restorePanelTab(tries) {
      if (modeButton) {
        try { if (localStorage.getItem(viewKey) === '1') { setQuickView(true); return; } } catch (_) {}
      }
      var want = readPanelTab();
      if (!want) return;
      var t = root.querySelector('.wbs-tab[data-tab="' + want + '"]');
      var p = root.querySelector('.wbs-pane[data-pane="' + want + '"]');
      if (!t || !p) {
        if ((tries || 0) < 8 && state.open) {
          panelTabRetry = setTimeout(function () { panelTabRetry = null; restorePanelTab((tries || 0) + 1); }, 200);
        }
        return;
      }
      if (!t.classList.contains('active') || want === 'ckmemory') switchTab(want);
    }
    // Keep late-mounted extensions on the same route and modal stack as native tabs.
    panel.__memoryHost = { select: function () { switchTab('ckmemory'); }, layer: bindPanelLayer, tone: setDecisionTone };
    registerDisposer(function () { if (panel.__memoryLeave) panel.__memoryLeave(); delete panel.__memoryHost; });
    try { window.__wbsRememberTab = rememberTab; } catch (_) {}
    try { window.__wbsRestoreTab = restorePanelTab; } catch (_) {}

    var SELF_REPAIR_TASK_ID = 'plugin-self-repair';
    var SELF_REPAIR_SEEN_KEY = 'wbs.selfRepairIntro.seen.v1';
    var SELF_REPAIR_TOAST_ID = 'wbs-self-repair-guide-toast';
    var SELF_REPAIR_SCRIPT_TIP_MSG = '新增「Agent 插件自动修复」：遇到插件异常可交给 Agent 自查修复。打开左侧「自动化」tab 查看详情。';
    function selfRepairTipSeen() {
      try { return localStorage.getItem(SELF_REPAIR_SEEN_KEY) === '1'; } catch (_) { return false; }
    }
    function writeSelfRepairTipSeen() {
      try { localStorage.setItem(SELF_REPAIR_SEEN_KEY, '1'); } catch (_) {}
    }
    function setSelfRepairTabDot(on) {
      var tabs = root.querySelectorAll('.wbs-tab[data-tab="automations"]');
      for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('wbs-tab-dot', !!on);
    }
    function dismissSelfRepairScriptTip() {
      try { if (window.__wbsToastRuntime && window.__wbsToastRuntime.dismiss) window.__wbsToastRuntime.dismiss(SELF_REPAIR_TOAST_ID); } catch (_) {}
    }
    function checkSelfRepairTipInit() {
      if (selfRepairTipSeen()) { setSelfRepairTabDot(false); return; }
      setSelfRepairTabDot(true);
      if (window.__wbsSelfRepairTipToastFired) return;
      window.__wbsSelfRepairTipToastFired = true;
      try {
        if (window.__wbsToastRuntime && window.__wbsToastRuntime.show) {
          window.__wbsToastRuntime.show({ id: SELF_REPAIR_TOAST_ID, level: 'info', duration: 60000, message: SELF_REPAIR_SCRIPT_TIP_MSG });
          return;
        }
      } catch (_) {}
      toast(SELF_REPAIR_SCRIPT_TIP_MSG, false, root);
    }
    function checkSelfRepairTabVisit() {
      if (selfRepairTipSeen()) return;
      var pane = root.querySelector('.wbs-pane[data-pane="automations"]');
      if (!pane || !pane.classList.contains('active')) return;
      writeSelfRepairTipSeen();
      setSelfRepairTabDot(false);
      dismissSelfRepairScriptTip();
      if (automationPane && typeof automationPane.__wbsShowSelfRepairIntro === 'function') {
        try { automationPane.__wbsShowSelfRepairIntro(); } catch (_) {}
      }
    }
    checkSelfRepairTipInit();

    function switchTab(name) {
      if (name !== 'account' && dashboard) dashboard.preferences.close(false);
      if (name !== 'models') closeModelOverlays();
      if (name !== 'sessions' && sessionsPane && sessionsPane.dataset.built) showSessModal(false, false);
      if (name !== 'automations') closeTaskLayers();
      if (name !== 'theme') resetAppearanceDelete();
      if (name !== 'enhance' && enhancePane && enhancePane.dataset.built) {
        closeEnhanceDock();
        closePhraseDialogs();
        resetPhraseSelection();
      }
      if (name !== 'account' && modeButton) {
        cancelAccountAction(true);
        setQuickView(false);
      }
      if (typeof closeAccountNotePopover === 'function') closeAccountNotePopover();
      if (!panel.classList.contains('wbs-quick')) rememberTab(name);
      var tabs = root.querySelectorAll('.wbs-tab');
      var panes = root.querySelectorAll('.wbs-pane');
      for (var i = 0; i < tabs.length; i++) {
        var selected = tabs[i].getAttribute('data-tab') === name;
        tabs[i].classList.toggle('active', selected);
        tabs[i].setAttribute('aria-selected', selected ? 'true' : 'false');
      }
      for (var j = 0; j < panes.length; j++) panes[j].classList.toggle('active', panes[j].getAttribute('data-pane') === name);
      if (dashboard && (name === 'credits' || name === 'account')) dashboard.paint();
      if (panelShell) panelShell.caption();
      if (name === 'ckmemory') { if (panel.__memoryEnter) panel.__memoryEnter(); }
      else if (panel.__memoryLeave) panel.__memoryLeave();
      if (name === 'theme') {
        if (themePane && !themePane.dataset.built) buildThemePane();
        syncWallpaperCardVisibility('nebula');
      }
      if (name === 'sessions' && sessionsPane && !sessionsPane.dataset.built) buildSessionsPane();
      if (name === 'spaces' && spacesPane && !spacesPane.dataset.built) buildSpacesPane();
      // 空间页只读：进入时先取缓存秒出，没有缓存就给「开始扫描」，同时接管正在跑的任务进度。
      if (name === 'spaces') { try { refreshSpaceScan(); } catch (e) {} }
      // 账号页：每次进入都刷一次「账号自动切换」卡片的闲置进度（后端算的 idleMs，前端不自己计时）
      if (name === 'account') { try { refreshIdleCard(); } catch (e) {} }
      if (name === 'account') { try { refreshFailoverCard(); } catch (e) {} }
      // 每次进入会话页都补一次进度探测（面板可能刚重建，定时器已被清理）
      if (name === 'sessions') { try { watchAutoCopyProgress(); } catch (e) {} }
      // 成本卡：进入会话页立刻取一次，之后按 20s 轮询（仅本页可见且窗口未隐藏时）
      if (name === 'sessions') { try { refreshSessionCost(); startSessionCostPolling(); } catch (e) {} }
      else { try { stopSessionCostPolling(); } catch (e) {} }
      if (name === 'models' && modelsPane && !modelsPane.dataset.built) buildModelsPane();
      if (name === 'enhance' && enhancePane && !enhancePane.dataset.built) buildEnhancePane();
      if (name === 'token' && tokenPane && !tokenPane.dataset.built) buildTokenPane();
      if (name === 'automations' && automationPane && !automationPane.dataset.built) buildAutomationPane(api);
      // 轮询已改为「可见才跑」，故进入本页时主动补一次加载（已内置过则走 __wbsReload）
      if (name === 'automations' && automationPane && typeof automationPane.__wbsReload === 'function') { try { automationPane.__wbsReload(); } catch (e) {} }
      if (name === 'pc' && pcPane) {
        if (!pcPane.dataset.built) buildPcPane();
        syncSleepState();
      }
      if (name === 'about' && aboutPane && !aboutPane.dataset.built) buildAboutPane();
      if (name === 'settings' && settingsPane && !settingsPane.dataset.built) buildSettingsPane();
      if (name === 'automations') checkSelfRepairTabVisit();
    }
    var tabBtns = root.querySelectorAll('.wbs-tab');
    for (var ti = 0; ti < tabBtns.length; ti++) {
      (function (btn) {
        btn.addEventListener('click', function () { switchTab(btn.getAttribute('data-tab')); });
      })(tabBtns[ti]);
    }

    function buildAutomationPane(request) {
      if (!automationPane) return;
      automationPane.dataset.built = '1';
      var automationState = { tasks: [], runs: [], examples: [], selected: {}, batchMode: false, editingId: null, pollTimer: null, reviewPollTimer: null, reviewingId: null, stopping: {}, agentDraft: '', agentCreating: false, selfRepairStarting: false, discovery: null, discoveryLoading: true, discoveryError: '', configCorrupt: false };
      function defaultTask() {
        return { schemaVersion: 3, id: 'task_' + Date.now().toString(36), name: '新自动化任务', description: '', enabled: true, concurrency: { policy: 'skip' }, trigger: { type: 'manual', oncePerNavigation: true }, variables: {}, steps: [] };
      }
      function triggerBadgesHtml(task) {
        var trigger = task.trigger || {};
        var types = Array.isArray(trigger.types) ? trigger.types : [trigger.type || 'manual'];
        var names = types.filter(function (type) { return type !== 'manual'; }).map(function (type) { return ({ pageReady: '页面就绪', pageLoaded: '页面加载', accountSwitched: '账号切换后', clientLoaded: '客户端加载', panelOpened: '打开面板' })[type] || type; });
        var schedule = task.schedule || trigger.schedule || {};
        if (schedule.type === 'interval') names.push('每 ' + schedule.minutes + ' 分钟');
        if (schedule.type === 'daily') names.push('每天\u00a0' + schedule.time);
        if (schedule.type === 'weekly') names.push((schedule.days || []).map(function (day) { return ['周日','周一','周二','周三','周四','周五','周六'][day]; }).join('、') + ' ' + schedule.time);
        if (schedule.type === 'monthly') names.push('每月 ' + schedule.day + ' 日 ' + schedule.time);
        if (schedule.type === 'once') names.push('单次 ' + String(schedule.at || '').replace('T', ' '));
        if (!names.length) names.push('手动触发');
        return names.map(function (name) { return '<span class="wbs-auto-trigger-chip">' + esc(name) + '</span>'; }).join('');
      }
      // B6（协议 V3）：run-status 的相位文案。daemon 侧相位由 automationSwitchProgress 产出：
      // queued / waiting-sync / switching-account / syncing-sessions / restoring-account /
      // executing / stopping / stopping-sync。未识别相位一律退回「执行中」——
      // **绝不把原始英文相位名透到界面上**（那会变成「英语界面里夹一个英文枚举值」）。
      var AUTO_PHASE_LABELS = { queued: '排队中', 'waiting-sync': '等待会话同步', 'switching-account': '切换账号中', 'syncing-sessions': '同步会话中', 'restoring-account': '恢复原账号', executing: '执行中', stopping: '正在安全停止', 'stopping-sync': '等待同步安全收尾' };
      // 「同步 X/Y」后缀：daemon 只有在真的等某次入向同步时才有 run.sync。
      // 纯数字 + 斜杠语言无关、不需要入典；但必须**拼在整句 label 之后**，否则短词条会把句子撕开。
      function autoSyncSuffix(run) {
        var sync = run && run.sync;
        if (!sync || sync.total == null) return '';
        return ' ' + Number(sync.processed || 0) + '/' + Number(sync.total || 0);
      }
      // B6：协议版本标题。词典只收**当前**协议版本；老 daemon 报不出 supportedSchemaVersions
      // （或报了意料之外的版本）时退化成不带版本号的标题，绝不让没入典的串漏到界面上。
      var AUTO_PROTOCOL_LABELS = { 3: '自动化接口协议 V3' };
      var AUTO_MORE_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.65"/><circle cx="12" cy="12" r="1.65"/><circle cx="19" cy="12" r="1.65"/></svg>';
      function autoProtocolLabel(versions) {
        var list = (Array.isArray(versions) ? versions : []).map(Number).filter(function (n) { return Number.isFinite(n); });
        return (list.length ? AUTO_PROTOCOL_LABELS[Math.max.apply(null, list)] : '') || '自动化接口协议';
      }
      function taskStatusLabel(task, run, stopping) {
        if (task.compatible === false) return '任务不兼容';
        var phase = String(run && run.phase || '');
        // 相位优先：running 时按 daemon 相位显示；收尾窗口（已点停止 / daemon 已受理
        // stopRequested）即使 status 已被置成 cancelled，也仍按收尾相位显示。
        if (run && run.status === 'running') return (AUTO_PHASE_LABELS[phase] || (stopping ? '正在安全停止' : '执行中')) + autoSyncSuffix(run);
        if (stopping) return (AUTO_PHASE_LABELS[phase] || '正在安全停止') + autoSyncSuffix(run);
        if (!task.enabled && !task.manualRunnable) return '已停用';
        var events = task.trigger && (Array.isArray(task.trigger.types) ? task.trigger.types : [task.trigger.type]) || [];
        if (task.schedule && task.schedule.type === 'once' && new Date(task.schedule.at).getTime() + 60000 <= Date.now() && !events.some(function (type) { return type && type !== 'manual'; })) return '定时已结束';
        return task.manualRunnable ? '手动运行' : '等待触发';
      }
      function lastRunLabel(run) {
        if (!run || run.status === 'running') return '';
        var label = ({ success: '上次已完成', failed: '上次失败', cancelled: '上次已停止' })[run.status] || '';
        var at = Number(run.finishedAt || run.startedAt);
        return label + (at ? ' · ' + new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');
      }
      function runFor(taskId) { var latest = null; for (var i = 0; i < automationState.runs.length; i++) { var item = automationState.runs[i]; if (item.taskId !== taskId) continue; if (item.status === 'running') return item; if (!latest || Number(item.startedAt || 0) > Number(latest.startedAt || 0)) latest = item; } return latest; }
      function selectedIds() { return Object.keys(automationState.selected).filter(function (id) { return automationState.selected[id]; }); }
      // ⚠️ 全选只针对**列表里看得见**的任务。隐藏项（限流换号）若被顺手选上，
      //   用户点「删除选中」会删掉一条他从没见过的任务。
      var taskQuery = '', taskFilter = 'all';
      function matchesTask(task) {
        if (wbsAutoHiddenInList(task)) return false;
        if (!taskQuery) return true;
        return ['name', 'description'].some(function (key) {
          var text = String(task[key] || '');
          return text.toLowerCase().includes(taskQuery) || (WBS_LANGUAGE === 'en' && wbsBuiltinAutomationText(task, key) && wbsTranslateString(text, 'en').toLowerCase().includes(taskQuery));
        });
      }
      function taskFlag(task) {
        var run = runFor(task.id);
        if (run && (run.status === 'running' || (run.stopRequested && /^(stopping|stopping-sync)$/.test(run.phase)))) return 'running';
        if (task.compatible === false) return 'attention';
        if (!task.enabled && !task.manualRunnable) return 'off';
        if (run && run.status === 'failed') return 'attention';
        return 'ready';
      }
      function selectableTasks() {
        return automationState.tasks.filter(function (task) { return matchesTask(task) && (taskFilter === 'all' || taskFlag(task) === taskFilter); });
      }
      function allSelected() { var list = selectableTasks(); return list.length > 0 && list.every(function (task) { return automationState.selected[task.id]; }); }
      function syncBatchControls() {
        var count = automationPane.querySelector('#wbs-auto-batch-count');
        var selectAll = automationPane.querySelector('#wbs-auto-select-all');
        if (count) count.textContent = '已选 ' + selectedIds().length;
        if (selectAll) selectAll.textContent = allSelected() ? '取消全选' : '全选';
        var exportButton = automationPane.querySelector('#wbs-auto-export');
        if (exportButton) exportButton.disabled = automationState.configCorrupt || !selectedIds().length || !!automationState.exporting;
        if (automationState.configCorrupt) syncConfigControls();
      }
      function render(force) {
        var list = automationPane.querySelector('#wbs-auto-list');
        var count = automationPane.querySelector('#wbs-auto-count');
        if (!list) return;
        // 【性能】不可见就别重建（innerHTML + scrollTop 读写 = 两次强制布局）
        if (!wbsPanelShown() || !wbsTabActive("automations")) return;
        // 清理已结束的“停止中”标记：run 不再 running 即视为停止完成
        if (automationState.stopping && Object.keys(automationState.stopping).length) {
          Object.keys(automationState.stopping).forEach(function (rid) {
            var still = automationState.runs.some(function (r2) { return r2.id === rid && r2.status === 'running'; });
            if (!still) delete automationState.stopping[rid];
          });
        }
        // 列表里可展示的任务（隐藏掉入口已在别处的内置任务）
        var found = automationState.tasks.filter(matchesTask).sort(function (a, b) {
          var ap = a && a.id === SELF_REPAIR_TASK_ID ? 0 : 1;
          var bp = b && b.id === SELF_REPAIR_TASK_ID ? 0 : 1;
          return ap - bp;
        });
        var totals = { all: found.length, running: 0, attention: 0, off: 0, ready: 0 };
        var visibleTasks = found.filter(function (task) {
          var flag = taskFlag(task);
          totals[flag]++;
          return taskFilter === 'all' || taskFilter === flag;
        });
        var visibleIds = new Set(visibleTasks.map(function (task) { return String(task.id); }));
        Object.keys(automationState.selected).forEach(function (id) { if (!visibleIds.has(id)) delete automationState.selected[id]; });
        automationPane.querySelectorAll('[data-wd-status]').forEach(function (button) {
          var key = button.dataset.wdStatus;
          var number = button.querySelector('b');
          if (number.textContent !== String(totals[key])) number.textContent = String(totals[key]);
          button.setAttribute('aria-pressed', String(taskFilter === key));
        });
        if (count) count.textContent = String(visibleTasks.length);
        // 轮询每 2.5s 一次：数据没变就不重建 DOM，避免展开的更多菜单、悬停和焦点被反复抢走。
        var signature = JSON.stringify([taskFilter, taskQuery, visibleTasks, automationState.runs, automationState.batchMode, automationState.selected, automationState.reviewingId, automationState.stopping]);
        if (!force && signature === automationState.renderSignature) { syncBatchControls(); return; }
        automationState.renderSignature = signature;
        var scrollTop = list.scrollTop;
        list.innerHTML = '';
        if (!visibleTasks.length) {
          list.innerHTML = taskQuery || taskFilter !== 'all' ? '<div class="wbs-auto-empty">没有匹配的任务<button class="wbs-empty-action" type="button" data-wd-reset-tasks>清除筛选</button></div>' : '<div class="wbs-auto-empty">暂无自动化任务</div>';
          syncBatchControls(); return;
        }
        visibleTasks.forEach(function (task) {
          var row = document.createElement('div'); row.className = 'wbs-auto-row'; row.setAttribute('data-task-id', task.id);
          row.dataset.wdFlag = taskFlag(task);
          var run = runFor(task.id);
          var running = !!(run && run.status === 'running');
          var runPhase = String(run && run.phase || '');
          // B6：停止态有两个来源 —— 本地「已点停止等确认」，和 daemon 已受理的 stopRequested。
          // ⚠️ daemon 出于既有语义会在受理停止时**立刻**置 status='cancelled'，所以收尾窗口里
          // running 已经是 false，必须靠 stopRequested + 收尾相位自己认出来（否则「正在安全停止」永远不显示）。
          var draining = !!(run && run.stopRequested && (runPhase === 'stopping' || runPhase === 'stopping-sync'));
          var stopping = !!(run && (running ? (!!automationState.stopping[run.id] || !!run.stopRequested) : draining));
          var active = running || stopping;
          var check = automationState.batchMode ? '<label class="wbs-auto-check"><input type="checkbox" data-auto-select="' + escAttr(task.id) + '"' + (automationState.selected[task.id] ? ' checked' : '') + '><span></span></label>' : '';
          var stateClass = active ? 'running' : !task.enabled && !task.manualRunnable ? 'off' : 'idle';
          var action = running ? '<button type="button" class="wbs-auto-icon wbs-auto-run-btn is-running' + (stopping ? ' is-stopping' : '') + '" data-auto-stop="' + escAttr(run.id) + '" title="' + (stopping ? '正在安全停止' : '停止本次执行') + '" aria-label="' + (stopping ? '正在安全停止' : '停止本次执行') + '" aria-busy="true"' + (stopping ? ' disabled' : '') + '>' + (stopping ? AUTO_STOPPING_SVG : AUTO_STOP_SVG) + '</button>'
            : task.manualRunnable ? '<button type="button" class="wbs-auto-icon wbs-auto-run-btn" data-auto-run="' + escAttr(task.id) + '" title="立即运行" aria-label="立即运行">' + MODEL_ENABLE_SVG + '</button>' : '';
          var reviewing = automationState.reviewingId === task.id;
          var selfRepairMenuItem = task.id === SELF_REPAIR_TASK_ID ? '<button type="button" class="wbs-auto-menu-item" data-auto-self-repair="1">Agent 自查修复</button>' : '';
          var more = '<details class="wbs-auto-more"><summary title="更多任务操作" aria-label="更多任务操作">' + AUTO_MORE_SVG + '</summary><div class="wbs-auto-more-menu">' + selfRepairMenuItem + '<button type="button" class="wbs-auto-menu-item" data-auto-review="' + escAttr(task.id) + '"' + (automationState.reviewingId ? ' disabled' : '') + '>' + (reviewing ? '评估中…' : '安全评估') + '</button><button type="button" class="wbs-auto-menu-item" data-auto-logs="' + escAttr(task.id) + '">运行日志</button><button type="button" class="wbs-auto-menu-item" data-auto-edit="' + escAttr(task.id) + '">编辑</button><button type="button" class="wbs-auto-menu-item" data-auto-copy="' + escAttr(task.id) + '">复制</button><button type="button" class="wbs-auto-menu-item danger" data-auto-delete="' + escAttr(task.id) + '">删除</button></div></details>';
          row.innerHTML = '<div class="wbs-auto-row-head">' + check +
            '<div class="wbs-auto-main"><div class="wbs-auto-name"' + (wbsBuiltinAutomationText(task, 'name') ? '' : ' data-wbs-i18n-skip="1"') + ' title="' + escAttr(task.name) + '">' + esc(task.name) + '</div>' +
            (task.description ? '<div class="wbs-auto-description"' + (wbsBuiltinAutomationText(task, 'description') ? '' : ' data-wbs-i18n-skip="1"') + ' title="' + escAttr(task.description) + '">' + esc(task.description) + '</div>' : '') +
            '</div><div class="wbs-auto-actions">' + action +
            '<label class="wbs-switch wbs-auto-enabled" title="' + (task.manualRunnable ? '手动任务无需自动触发' : '启用自动触发') + '"' + (task.manualRunnable || task.compatible === false ? ' hidden' : '') + '><input type="checkbox" data-auto-enabled="' + escAttr(task.id) + '" aria-label="启用自动触发"' + (task.enabled ? ' checked' : '') + '><span class="wbs-switch-slider"></span></label>' + more + '</div></div>' +
            '<div class="wbs-auto-row-foot"><div class="wbs-auto-details"><div class="wbs-auto-triggers" aria-label="触发方式">' + triggerBadgesHtml(task) + '</div><div class="wbs-auto-state-line"><span class="wbs-auto-state ' + stateClass + '">' + esc(taskStatusLabel(task, run, stopping)) + '</span>' +
            (lastRunLabel(run) ? '<span class="wbs-auto-last-run' + (run.status === 'failed' ? ' failed' : '') + '">' + esc(lastRunLabel(run)) + '</span>' : '') + '</div></div></div>';
          list.appendChild(row);
        });
        list.scrollTop = scrollTop;
        applyI18n(list);
        syncBatchControls();
      }
      var activeRead = null;
      var disposed = false;
      var configControls = '#wbs-auto-new,#wbs-auto-sched,#wbs-auto-import,#wbs-auto-create,#wbs-auto-discover,#wbs-auto-batch,#wbs-auto-batch-apply,#wbs-auto-select-all,[data-auto-select],[data-auto-enabled],[data-auto-edit],[data-auto-copy],[data-auto-delete],[data-auto-run],[data-auto-review]';
      function syncConfigControls() {
        automationPane.querySelectorAll(configControls).forEach(function (control) {
          if (automationState.configCorrupt && !control.disabled) {
            control.dataset.configLocked = '1';
            control.disabled = true;
          } else if (!automationState.configCorrupt && control.dataset.configLocked) {
            delete control.dataset.configLocked;
            control.disabled = false;
          }
        });
      }
      function isConfigError(error) {
        var code = error && error.payload && error.payload.code;
        return code ? code === 'AUTOMATION_CONFIG_CORRUPT' : /^自动化任务文件内容已损坏/.test(String(error && error.message || ''));
      }
      function lockConfig(error) {
        if (disposed) return;
        activeRead = null; // 写请求发现损坏时，之前发出的读取结果也随即失效。
        automationState.configCorrupt = true;
        automationState.selected = {};
        syncBatchControls();
        showConfigCorruptBanner(error.message);
      }
      // 统一覆盖已打开的编辑器、导入对话框及批量确认。停止运行、查日志和自修复不依赖配置。
      function api(url, opts) {
        var needsConfig = opts && opts.method === 'POST' && (url === '/api/scheduled-send' ||
          (/^\/api\/automations(?:\/|$)/.test(url) && url !== '/api/automations/stop' && url !== '/api/automations/logs/clear'));
        if (!needsConfig) return request(url, opts);
        if (automationState.configCorrupt) return Promise.reject(new Error('请先修复自动化配置并重新加载。'));
        return request(url, opts).catch(function (error) {
          if (isConfigError(error)) lockConfig(error);
          throw error;
        });
      }
      function load(mode) {
        if (disposed || (automationState.configCorrupt && mode !== 'retry')) return Promise.resolve();
        // 普通轮询和切页共享进行中的读取；写成功后必须以新快照替换写前读取。
        if (activeRead && mode !== 'changed') return activeRead;
        var current = api('/api/automations').then(function (result) {
          if (current !== activeRead || disposed) return;
          var wasLocked = automationState.configCorrupt;
          automationState.configCorrupt = false;
          if (wasLocked) {
            syncConfigControls();
            var card = automationPane.querySelector('#wbs-auto-config-corrupt');
            if (card) card.remove();
          }
          automationState.tasks = result.tasks || [];
          automationState.runs = result.runs || [];
          render(wasLocked);
        }).catch(function (error) {
          if (current !== activeRead || disposed) return;
          if (isConfigError(error)) lockConfig(error);
          else toast(error.message || '加载自动化失败', true, root);
        }).finally(function () {
          if (current === activeRead) activeRead = null;
        });
        activeRead = current;
        return current;
      }
      function reloadAfterChange() { return load('changed'); }
      function showConfigCorruptBanner(msg) {
        if (!automationPane) return;
        var old = automationPane.querySelector('#wbs-auto-config-corrupt');
        if (old) return;
        var banner = document.createElement('div');
        banner.id = 'wbs-auto-config-corrupt';
        banner.className = 'wbs-self-repair-intro wbs-auto-config-corrupt';
        banner.setAttribute('role', 'alert');
        banner.innerHTML = '<div class="wbs-self-repair-intro-head"><b>自动化配置需要修复</b></div>' +
          '<p class="wbs-self-repair-intro-body">' + esc(msg || 'automations.json 无法解析') +
          ' 已暂停刷新和任务修改。请检查 automations.json 或从备份恢复，然后点击「重新加载」。</p>' +
          '<div class="wbs-self-repair-intro-actions">' +
          '<button type="button" class="wbs-modal-btn" data-auto-corrupt-dir>打开数据目录</button>' +
          '<button type="button" class="wbs-modal-btn wbs-modal-ok" data-auto-corrupt-retry>重新加载</button></div>';
        banner.querySelector('[data-auto-corrupt-dir]').addEventListener('click', function () {
          api('/api/open-dir').catch(function (err) { toast(err.message || '打开数据目录失败', true, root); });
        });
        var retry = banner.querySelector('[data-auto-corrupt-retry]');
        retry.addEventListener('click', function () {
          retry.disabled = true;
          load('retry').finally(function () { retry.disabled = false; });
        });
        var listEl = automationPane.querySelector('#wbs-auto-list');
        if (listEl && listEl.parentNode) listEl.parentNode.insertBefore(banner, listEl); else automationPane.appendChild(banner);
        applyI18n(banner);
      }
      function renderExamples() {
        var list = (panel || root).querySelector('#wbs-auto-examples');
        if (!list) return;
        list.innerHTML = '';
        automationState.examples.forEach(function (example) {
          var title = WBS_LANGUAGE === 'en' ? example.titleEn : example.titleZh;
          var button = document.createElement('button'); button.type = 'button'; button.className = 'wbs-auto-textbtn wbs-auto-example-fill';
          button.setAttribute('data-auto-example-fill', example.id);
          button.title = title;
          button.textContent = automationState.examples.length === 1 ? '示例' : title;
          list.appendChild(button);
        });
        applyI18n(list);
      }
      function loadAgentInfo() {
        return api('/api/automations/agent-info').then(function (result) { automationState.examples = result.examples || []; renderExamples(); }).catch(function (e) {
          var list = (panel || root).querySelector('#wbs-auto-examples');
          if (list) list.innerHTML = '<div class="wbs-auto-example-empty">' + esc(e.message || '加载示例失败') + '</div>';
        });
      }
      function fuzzyTaskName(name, query) {
        var value = String(name || '').toLocaleLowerCase();
        var wanted = String(query || '').trim().toLocaleLowerCase();
        if (!wanted || value.indexOf(wanted) >= 0) return true;
        var cursor = 0;
        for (var i = 0; i < value.length && cursor < wanted.length; i++) {
          if (/\s/.test(wanted[cursor])) { cursor++; i--; continue; }
          if (value[i] === wanted[cursor]) cursor++;
        }
        return cursor === wanted.length;
      }
      function discoverySourceLabel(source) {
        return (source.platform === 'github' ? 'GitHub' : 'Gitee') + ' · ' + source.repository;
      }
      function renderAutomationDiscovery(mask) {
        var list = mask.querySelector('.wbs-auto-discovery-list');
        var query = mask.querySelector('.wbs-auto-discovery-search').value;
        var tasks = automationState.discovery && automationState.discovery.tasks || [];
        var matches = tasks.filter(function (task) { return fuzzyTaskName(task.name, query); });
        var pageSize = 8;
        var pages = Math.max(1, Math.ceil(matches.length / pageSize));
        var page = mask.__wbsDiscoveryPage = Math.min(Math.max(1, mask.__wbsDiscoveryPage || 1), pages);
        mask.querySelector('.wbs-auto-discovery-total').textContent = '共 ' + tasks.length + ' 个任务' + (query.trim() ? ' · 匹配 ' + matches.length + ' 个' : '');
        mask.querySelector('.wbs-auto-discovery-page').textContent = page + ' / ' + pages;
        mask.querySelector('[data-auto-discovery-page="prev"]').disabled = page <= 1;
        mask.querySelector('[data-auto-discovery-page="next"]').disabled = page >= pages;
        list.innerHTML = '';
        if (!matches.length) {
          var empty = document.createElement('div'); empty.className = 'wbs-auto-discovery-empty';
          empty.textContent = tasks.length ? '没有匹配的任务' : (automationState.discoveryError || '暂未发现公开任务');
          list.appendChild(empty); return;
        }
        matches.slice((page - 1) * pageSize, page * pageSize).forEach(function (task) {
          var item = document.createElement('section'); item.className = 'wbs-auto-discovery-item';
          item.innerHTML = '<div class="wbs-auto-discovery-head"><div class="wbs-auto-discovery-name" data-wbs-i18n-skip="1"></div><span class="wbs-auto-discovery-version"></span></div><div class="wbs-auto-discovery-description" data-wbs-i18n-skip="1"></div><div class="wbs-auto-discovery-foot"><div class="wbs-auto-sources"></div><button class="wbs-modal-btn wbs-modal-ok" type="button" data-auto-discovery-import></button></div>';
          item.querySelector('.wbs-auto-discovery-name').textContent = task.name || '未命名任务';
          item.querySelector('.wbs-auto-discovery-version').textContent = 'API V' + (Number(task.schemaVersion) || 1);
          var description = item.querySelector('.wbs-auto-discovery-description');
          description.textContent = task.description || '暂无说明';
          var sources = item.querySelector('.wbs-auto-sources');
          var seenRepositories = {};
          (task.sources || []).filter(function (source) {
            var repository = String(source.repository || '').toLocaleLowerCase();
            var key = source.platform + ':' + repository;
            if (['github', 'gitee'].indexOf(source.platform) < 0 || !repository || seenRepositories[key]) return false;
            seenRepositories[key] = true; return true;
          }).forEach(function (source) {
            var button = document.createElement('button'); button.type = 'button'; button.className = 'wbs-auto-source';
            button.setAttribute('data-auto-discovery-source', source.repositoryUrl || '');
            button.textContent = discoverySourceLabel(source); button.title = source.path || source.repository;
            sources.appendChild(button);
          });
          var importButton = item.querySelector('[data-auto-discovery-import]');
          importButton.setAttribute('data-auto-discovery-import', task.key || '');
          importButton.disabled = task.compatible === false;
          importButton.textContent = task.compatible === false ? '不兼容' : '导入';
          list.appendChild(item);
        });
      }
      function showAutomationDiscoveryGuide() {
        var mask = document.createElement('div'); mask.id = 'wbs-auto-discovery-guide'; mask.className = 'wbs-modal-mask wbs-usage-modal-mask wbs-auto-dialog-mask';
        mask.innerHTML = '<div class="wbs-modal wbs-auto-guide-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-auto-guide-title"><div class="wbs-auto-modal-head"><div class="wbs-modal-title" id="wbs-auto-guide-title">提交公开任务</div><button class="wbs-auto-modal-close" type="button" data-auto-close title="关闭" aria-label="关闭"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 3l10 10M13 3 3 13"/></svg></button></div><div class="wbs-auto-guide-body"><p>收录 GitHub 和 Gitee 公开仓库。参考 <button type="button" class="wbs-auto-textbtn" data-auto-discovery-example>babygoton/workdaddy-official-plugin</button>。</p><p>将任务 JSON 放在 tasks/ 目录，并在仓库描述中加入 WorkDaddyAutomationRepository。</p></div><div class="wbs-modal-actions"><button class="wbs-modal-btn wbs-modal-ok" type="button" data-auto-discovery-example>查看示例仓库</button></div></div>';
        mask.querySelector('.wbs-auto-guide-body').innerHTML = '<p>收录 GitHub 和 Gitee 公开仓库。参考 <button type="button" class="wbs-auto-textbtn" data-auto-discovery-example>babygoton/workdaddy-official-plugin</button>。</p><ol><li>克隆示例仓库：<code>git clone https://github.com/babygoton/workdaddy-official-plugin.git</code></li><li>删除 <code>tasks/</code> 目录中不需要的示例任务。</li><li>把你的自动化任务 JSON 放进 <code>tasks/</code> 目录。</li><li>提交改动并推送到 GitHub 或 Gitee。</li><li>在仓库简介中加入关键词 <code>WorkDaddyAutomationRepository</code>。</li></ol>';
        mountAutomationModal(mask);
        mask.addEventListener('click', function (event) {
          if (!event.target.closest || !event.target.closest('[data-auto-discovery-example]')) return;
          api('/api/open-url', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://gitee.com/babygoton/workdaddy-official-plugin' }) }).catch(function (error) { toast(error.message || '无法打开仓库', true, root); });
        });
      }
      function showAutomationDiscovery() {
        closePanelModal(root.querySelector('#wbs-auto-discovery-mask'));
        var mask = document.createElement('div'); mask.id = 'wbs-auto-discovery-mask'; mask.className = 'wbs-modal-mask wbs-usage-modal-mask wbs-auto-dialog-mask';
        mask.innerHTML = '<div class="wbs-modal wbs-token-stats-modal wbs-auto-discovery-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-auto-discovery-title"><div class="wbs-usage-header wbs-auto-discovery-header"><div class="wbs-auto-modal-head"><div><div class="wbs-modal-title" id="wbs-auto-discovery-title">发现更多自动化任务</div><div class="wbs-auto-discovery-note">这些任务来自互联网公开仓库，均为第三方内容，与 WorkDaddy 无归属关系。导入后默认停用，请先安全评估再启用。</div><div class="wbs-auto-discovery-note wbs-auto-discovery-status" hidden>部分来源暂时无法访问，当前显示上次缓存的结果。</div></div><div class="wbs-auto-discovery-head-actions"><button class="wbs-auto-textbtn" type="button" data-auto-discovery-guide>我也要出现在这里</button><button class="wbs-auto-modal-close" type="button" data-auto-close title="关闭" aria-label="关闭"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 3l10 10M13 3 3 13"/></svg></button></div></div><input class="wbs-auto-discovery-search" type="search" maxlength="120" aria-label="搜索任务名称" placeholder="搜索任务名称"></div><div class="wbs-usage-scroll wbs-auto-discovery-list"></div><div class="wbs-modal-actions wbs-auto-discovery-pagination"><span class="wbs-auto-discovery-total" role="status"></span><button class="wbs-modal-btn" type="button" data-auto-discovery-page="prev" aria-label="上一页">上一页</button><span class="wbs-auto-discovery-page"></span><button class="wbs-modal-btn" type="button" data-auto-discovery-page="next" aria-label="下一页">下一页</button></div></div>';
        mask.querySelector('.wbs-auto-discovery-status').hidden = !(automationState.discovery && automationState.discovery.stale);
        mountAutomationModal(mask);
        renderAutomationDiscovery(mask);
        var search = mask.querySelector('.wbs-auto-discovery-search');
        search.addEventListener('input', function () { mask.__wbsDiscoveryPage = 1; renderAutomationDiscovery(mask); mask.querySelector('.wbs-auto-discovery-list').scrollTop = 0; });
        mask.querySelector('[data-auto-discovery-guide]').addEventListener('click', showAutomationDiscoveryGuide);
        mask.querySelector('.wbs-auto-discovery-pagination').addEventListener('click', function (event) {
          var button = event.target.closest && event.target.closest('[data-auto-discovery-page]');
          if (!button || button.disabled) return;
          mask.__wbsDiscoveryPage += button.getAttribute('data-auto-discovery-page') === 'next' ? 1 : -1;
          renderAutomationDiscovery(mask);
          mask.querySelector('.wbs-auto-discovery-list').scrollTop = 0;
        });
        mask.querySelector('.wbs-auto-discovery-list').addEventListener('click', function (event) {
          var source = event.target.closest && event.target.closest('[data-auto-discovery-source]');
          if (source) {
            var url = source.getAttribute('data-auto-discovery-source');
            if (url) api('/api/open-url', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: url }) }).catch(function (error) { toast(error.message || '无法打开仓库', true, root); });
            return;
          }
          var button = event.target.closest && event.target.closest('[data-auto-discovery-import]');
          if (!button || button.disabled) return;
          button.disabled = true; button.textContent = '导入中…';
          api('/api/automations/discovery/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: button.getAttribute('data-auto-discovery-import') }) }).then(function (result) {
            closePanelModal(mask);
            toast(result.imported ? '任务已导入，启用后生效' : '任务已存在，未重复导入', false, root);
            return reloadAfterChange();
          }).catch(function (error) {
            button.disabled = false; button.textContent = '导入';
            toast(error.message || '导入失败', true, root);
          });
        });
        search.focus();
      }
      function loadAutomationDiscovery() {
        var button = automationPane.querySelector('#wbs-auto-discover');
        automationState.discoveryLoading = true; automationState.discoveryError = '';
        if (button) { button.disabled = true; button.classList.add('is-loading'); button.querySelector('span').textContent = '正在发现…'; }
        return preloadAutomationDiscovery().then(function (result) {
          automationState.discovery = result;
          return result;
        }).catch(function (error) {
          automationState.discoveryError = error.message || '公开任务加载失败';
        }).finally(function () {
          automationState.discoveryLoading = false;
          if (button) { button.disabled = false; button.classList.remove('is-loading'); button.querySelector('span').textContent = '发现更多自动化任务 (' + (automationState.discovery && automationState.discovery.tasks || []).length + ')'; }
        });
      }
      function exampleById(id) {
        return automationState.examples.filter(function (item) { return item.id === id; })[0] || null;
      }
      function generateAgentTask(mask) {
        if (automationState.agentCreating) return;
        var input = mask.querySelector('#wbs-auto-agent-prompt');
        var prompt = input.value.trim();
        if (!prompt || prompt.length > 6000) { input.focus(); return; }
        automationState.agentDraft = input.value;
        automationState.agentCreating = true;
        closePanelModal(mask);
        setOpen(false);
        api('/api/automations/agent-generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: prompt, language: WBS_LANGUAGE }) }).then(function () {
          automationState.agentCreating = false; automationState.agentDraft = '';
          toast('已创建新会话，WorkBuddy 完成后任务会自动出现', false, root);
        }).catch(function (error) {
          automationState.agentCreating = false;
          setOpen(true, { automation: true }); switchTab('automations'); showExamples();
          toast('WorkBuddy 创建失败：' + (error.message || error), true, root);
        });
      }
      function finishSafetyReview(error) {
        automationState.reviewingId = null;
        if (!alive) return;
        render();
        if (error) {
          setOpen(true, { automation: true }); switchTab('automations');
          toast('安全评估失败：' + error, true, root);
        } else toast('安全评估会话已创建', false, root);
      }
      function pollSafetyReview(runId, startedAt) {
        api('/api/automations/run-status?id=' + encodeURIComponent(runId)).then(function (result) {
          if (!alive) return;
          var run = result.run || {};
          if (run.status === 'success') return finishSafetyReview(null);
          if (run.status === 'failed' || run.status === 'cancelled') return finishSafetyReview(run.error || '会话创建失败');
          if (Date.now() - startedAt >= 120000) {
            automationState.reviewingId = null;
            render();
            toast('评估会话仍在创建，请稍后查看 WorkBuddy', false, root);
            return;
          }
          automationState.reviewPollTimer = setTimeout(function () { pollSafetyReview(runId, startedAt); }, 800);
        }).catch(function (error) { if (alive) finishSafetyReview(error.message || '无法读取评估状态'); });
      }
      function startSafetyReview(task) {
        if (!task || automationState.reviewingId) return;
        automationState.reviewingId = task.id;
        render();
        setOpen(false);
        api('/api/automations/safety-review', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: task.id }) }).then(function (result) {
          if (!alive) return;
          if (!result.runId) throw new Error('未返回安全评估运行记录');
          pollSafetyReview(result.runId, Date.now());
        }).catch(function (error) { if (alive) finishSafetyReview(error.message || '无法创建会话'); });
      }
      function closePanelModal(mask) {
        if (!mask) return;
        if (mask.__wbsKeyHandler) document.removeEventListener('keydown', mask.__wbsKeyHandler, true);
        mask.remove();
        if (mask.__wbsFocusBefore && mask.__wbsFocusBefore.isConnected) mask.__wbsFocusBefore.focus();
      }
      function mountTaskLayer(mask, initial) {
        mask.setAttribute('data-wd-auto-layer', '');
        (panel || root).appendChild(mask);
        var release = bindPanelLayer(mask, initial, close);
        function close(restore) { mask.remove(); release(restore); }
        mask.__wdClose = close;
        mask.addEventListener('click', function (event) { if (event.target === mask) close(); });
        return close;
      }
      function showAutomationConfirm(title, bodyText, onConfirm, confirmText, ids) {
        var mask = document.createElement('div');
        mask.className = 'wbs-modal-mask wbs-modal-mask-panel';
        mask.innerHTML = '<div class="wbs-modal" role="dialog" aria-modal="true" aria-labelledby="wd-auto-confirm-title" aria-describedby="wd-auto-confirm-body"><div class="wbs-modal-title" id="wd-auto-confirm-title"></div><div class="wbs-modal-body" id="wd-auto-confirm-body"></div><div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" data-auto-confirm="cancel">取消</button><button class="wbs-modal-btn wbs-modal-ok" type="button" data-auto-confirm="ok">删除</button></div></div>';
        var body = mask.querySelector('.wbs-modal-body');
        var cancel = mask.querySelector('[data-auto-confirm="cancel"]');
        var ok = mask.querySelector('[data-auto-confirm="ok"]');
        mask.querySelector('.wbs-modal-title').textContent = title;
        var targets = document.createElement('div'); targets.className = 'wd-decision-target';
        var byId = new Map(automationState.tasks.map(function (task) { return [task.id, task]; }));
        ids.forEach(function (id) {
          var task = byId.get(id), row = document.createElement('div');
          row.textContent = task && task.name || id;
          if (!task || !wbsBuiltinAutomationText(task, 'name')) row.setAttribute('data-wbs-i18n-skip', '');
          targets.appendChild(row);
        });
        body.appendChild(targets);
        var description = document.createElement('p'); description.textContent = bodyText; body.appendChild(description);
        ok.textContent = confirmText || '删除';
        setDecisionTone(mask, true);
        var close = mountTaskLayer(mask, cancel);
        cancel.onclick = close;
        ok.onclick = function () { if (!mask.isConnected) return; ok.disabled = true; close(); onConfirm(); };
      }
      function showAutomationLogs(task) {
        if (!task) return;
        var runs = automationState.runs.filter(function (run) { return run.taskId === task.id; }).sort(function (a, b) { return Number(b.startedAt || 0) - Number(a.startedAt || 0); });
        var mask = document.createElement('div');
        mask.className = 'wbs-modal-mask wbs-modal-mask-panel';
        mask.innerHTML = '<div class="wbs-modal wbs-auto-log-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-auto-log-title"><div class="wbs-auto-modal-head"><div><div class="wbs-modal-title" id="wbs-auto-log-title">运行日志</div><div class="wbs-auto-modal-subtitle"></div></div><div class="wbs-auto-log-head-actions"><button class="wbs-auto-textbtn" type="button" id="wbs-auto-clear-logs">清除日志</button><button class="wbs-auto-modal-close" type="button" title="关闭" aria-label="关闭"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 3l10 10M13 3 3 13"/></svg></button></div></div><div class="wbs-auto-log-list"></div></div>';
        mask.querySelector('.wbs-auto-modal-subtitle').textContent = task.name || '';
        if (!wbsBuiltinAutomationText(task, 'name')) mask.querySelector('.wbs-auto-modal-subtitle').setAttribute('data-wbs-i18n-skip', '1');
        var list = mask.querySelector('.wbs-auto-log-list');
        if (!runs.length) {
          var empty = document.createElement('div'); empty.className = 'wbs-auto-log-empty'; empty.textContent = '暂无运行日志'; list.appendChild(empty);
        } else {
          runs.forEach(function (run) {
            var item = document.createElement('section'); item.className = 'wbs-auto-log-run';
            var head = document.createElement('div'); head.className = 'wbs-auto-log-head';
            var status = document.createElement('span'); status.className = 'wbs-auto-log-status ' + String(run.status || ''); status.textContent = ({ running: '运行中', success: '已成功', failed: '失败', cancelled: '已停止' })[run.status] || run.status || '未运行';
            var time = document.createElement('span'); time.className = 'wbs-auto-log-time'; time.textContent = new Date(Number(run.startedAt || 0)).toLocaleString(WBS_LANGUAGE === 'en' ? 'en-US' : 'zh-CN');
            head.appendChild(status); head.appendChild(time); item.appendChild(head);
            var facts = document.createElement('div'); facts.className = 'wbs-auto-log-facts';
            var started = document.createElement('span'); started.textContent = (WBS_LANGUAGE === 'en' ? 'Started: ' : '开始时间：') + new Date(Number(run.startedAt || 0)).toLocaleString(WBS_LANGUAGE === 'en' ? 'en-US' : 'zh-CN'); facts.appendChild(started);
            var finished = document.createElement('span'); finished.textContent = (WBS_LANGUAGE === 'en' ? 'Finished: ' : '结束时间：') + (run.finishedAt ? new Date(Number(run.finishedAt)).toLocaleString(WBS_LANGUAGE === 'en' ? 'en-US' : 'zh-CN') : (WBS_LANGUAGE === 'en' ? 'Still running' : '尚未结束')); facts.appendChild(finished);
            item.appendChild(facts);
            var pre = document.createElement('pre'); pre.className = 'wbs-auto-log-output'; pre.textContent = (run.logs || []).map(function (entry) { return new Date(Number(entry.at || 0)).toLocaleTimeString(WBS_LANGUAGE === 'en' ? 'en-US' : 'zh-CN') + '  ' + String(entry.message || ''); }).join('\n') || (WBS_LANGUAGE === 'en' ? 'No execution log entries' : '暂无执行日志'); item.appendChild(pre);
            list.appendChild(item);
          });
        }
        var closeButton = mask.querySelector('.wbs-auto-modal-close');
        var close = mountTaskLayer(mask, closeButton);
        closeButton.addEventListener('click', close);
        mask.querySelector('#wbs-auto-clear-logs').addEventListener('click', function () {
          showAutomationConfirm('清除运行日志？', '仅清除已结束的运行记录。', function () {
            api('/api/automations/logs/clear', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ taskId: task.id }) }).then(function () {
              automationState.runs = automationState.runs.filter(function (run) { return run.taskId !== task.id || run.status === 'running'; });
              if (mask.isConnected && !mask.hasAttribute('inert')) { close(); showAutomationLogs(task); }
            }).catch(function (error) { toast(error.message || '清除日志失败', true, root); });
          }, '清除', [task.id]);
        });
      }
      function showEditor(task) {
        if (task && task.compatible === false) { toast('任务与当前 WorkDaddy 不兼容，请升级或使用适配版本', true, root); return; }
        hideEditor();
        var mask = document.createElement('div');
        mask.id = 'wbs-auto-editor-mask';
        mask.className = 'wbs-modal-mask wbs-modal-mask-panel';
        mask.innerHTML = '<div class="wbs-modal wbs-auto-editor-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-auto-editor-title"><div class="wbs-auto-modal-head"><div class="wbs-modal-title" id="wbs-auto-editor-title">编辑任务</div><button class="wbs-auto-modal-close" type="button" title="关闭" aria-label="关闭"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 3l10 10M13 3 3 13"/></svg></button></div><div class="wbs-auto-editor-body"><label class="wbs-auto-field"><span>任务名称</span><input data-auto-field="name" type="text" maxlength="120"></label><label class="wbs-auto-field"><span>任务说明</span><textarea data-auto-field="description" rows="3" maxlength="500"></textarea></label><div class="wbs-auto-field"><span>事件触发（可多选）</span><div class="wbs-auto-trigger-options" data-auto-field="trigger" role="group" aria-label="触发方式"><label><input type="checkbox" value="pageReady"><span>页面就绪</span></label><label><input type="checkbox" value="pageLoaded"><span>页面加载</span></label><label><input type="checkbox" value="accountSwitched"><span>账号切换后</span></label><label><input type="checkbox" value="clientLoaded"><span>客户端加载</span></label><label><input type="checkbox" value="panelOpened"><span>打开面板</span></label></div><div class="wbs-auto-schedule"><label>定时方式 <select data-auto-field="scheduleType" aria-label="定时方式"><option value="manual">不定时</option><option value="interval">按间隔</option><option value="daily">每天</option><option value="weekly">每周</option><option value="monthly">每月</option><option value="once">指定时间一次</option></select></label><label data-schedule-for="interval">每 <input type="number" data-auto-field="intervalValue" min="1" max="10080" step="1" aria-label="间隔数值"><select data-auto-field="intervalUnit" aria-label="间隔单位"><option value="1">分钟</option><option value="60">小时</option><option value="1440">天</option></select></label><label data-schedule-for="monthly">日期 <input type="number" data-auto-field="monthDay" min="1" max="31" aria-label="每月日期"></label><label data-schedule-for="daily weekly monthly">时间 <input type="time" data-auto-field="time" aria-label="执行时间"></label><label data-schedule-for="once">日期时间 <input type="datetime-local" data-auto-field="onceAt" aria-label="执行日期和时间"></label><div class="wbs-auto-weekdays" data-schedule-for="weekly"><label><input type="checkbox" data-auto-weekday="1"><span>周一</span></label><label><input type="checkbox" data-auto-weekday="2"><span>周二</span></label><label><input type="checkbox" data-auto-weekday="3"><span>周三</span></label><label><input type="checkbox" data-auto-weekday="4"><span>周四</span></label><label><input type="checkbox" data-auto-weekday="5"><span>周五</span></label><label><input type="checkbox" data-auto-weekday="6"><span>周六</span></label><label><input type="checkbox" data-auto-weekday="0"><span>周日</span></label><button type="button" class="wbs-auto-textbtn" data-auto-workdays>工作日</button></div><div class="wbs-auto-schedule-hint" data-schedule-for="interval daily weekly monthly once">按电脑本地时间执行；错过不补跑，运行中跳过。</div><div class="wbs-auto-schedule-hint" data-schedule-for="monthly">当月没有该日期时跳过。</div></div></div><label class="wbs-auto-field wbs-auto-steps-field"><span>步骤 JSON</span><textarea data-auto-field="steps" spellcheck="false"></textarea></label></div><div class="wbs-modal-actions wbs-auto-editor-actions"><button class="wbs-modal-btn" type="button" id="wbs-auto-cancel">取消</button>' + (wbsIsBuiltinAutomation(task) ? '' : '<button class="wbs-modal-btn wbs-modal-ok" type="button" id="wbs-auto-save">保存</button>') + '</div></div>';
        (panel || root).appendChild(mask);
        var editor = mask.querySelector('.wbs-auto-editor-modal');
        automationState.editingId = task && task.id || null;
        editor.querySelector('[data-auto-field="name"]').value = wbsAutomationText(task, 'name');
        editor.querySelector('[data-auto-field="description"]').value = wbsAutomationText(task, 'description');
        var trigger = task && task.trigger || {};
        var triggerTypes = Array.isArray(trigger.types) ? trigger.types : [trigger.type || 'manual'];
        editor.querySelectorAll('[data-auto-field="trigger"] input').forEach(function (input) { input.checked = triggerTypes.indexOf(input.value) >= 0; });
        var schedule = task && task.schedule || { type: 'manual' };
        var scheduleType = editor.querySelector('[data-auto-field="scheduleType"]');
        scheduleType.value = schedule.type;
        var interval = Number(schedule.minutes) || 60;
        var unit = interval % 1440 === 0 ? 1440 : interval % 60 === 0 ? 60 : 1;
        editor.querySelector('[data-auto-field="intervalValue"]').value = interval / unit;
        editor.querySelector('[data-auto-field="intervalUnit"]').value = String(unit);
        editor.querySelector('[data-auto-field="time"]').value = schedule.time || '09:00';
        editor.querySelector('[data-auto-field="monthDay"]').value = schedule.day || 1;
        editor.querySelector('[data-auto-field="onceAt"]').value = schedule.at || '';
        editor.querySelectorAll('[data-auto-weekday]').forEach(function (input) { input.checked = (schedule.days || [1,2,3,4,5]).indexOf(Number(input.dataset.autoWeekday)) >= 0; });
        function syncScheduleFields() {
          editor.querySelectorAll('[data-schedule-for]').forEach(function (field) { field.hidden = field.dataset.scheduleFor.split(' ').indexOf(scheduleType.value) < 0; });
        }
        scheduleType.addEventListener('change', syncScheduleFields); syncScheduleFields();
        editor.querySelector('[data-auto-workdays]').addEventListener('click', function () { editor.querySelectorAll('[data-auto-weekday]').forEach(function (input) { input.checked = Number(input.dataset.autoWeekday) > 0 && Number(input.dataset.autoWeekday) < 6; }); });
        editor.querySelector('[data-auto-field="steps"]').value = JSON.stringify(task ? task.steps : [], null, 2);
        mask.__wbsKeyHandler = function (event) { if (event.key === 'Escape') hideEditor(); };
        document.addEventListener('keydown', mask.__wbsKeyHandler, true);
        var saveButton = mask.querySelector('#wbs-auto-save');
        if (saveButton) saveButton.addEventListener('click', saveEditor);
        mask.querySelector('#wbs-auto-cancel').addEventListener('click', hideEditor);
        mask.querySelector('.wbs-auto-modal-close').addEventListener('click', hideEditor);
        mask.addEventListener('click', function (event) { if (event.target === mask) hideEditor(); });
        applyI18n(mask);
        editor.querySelector('[data-auto-field="name"]').focus();
      }
      function hideEditor() { closePanelModal((panel || root).querySelector('#wbs-auto-editor-mask')); automationState.editingId = null; }
      function saveEditor() {
        var editor = (panel || root).querySelector('.wbs-auto-editor-modal');
        if (!editor) return;
        var steps;
        try { steps = JSON.parse(editor.querySelector('[data-auto-field="steps"]').value || '[]'); } catch (_) { toast('步骤 JSON 格式无效', true, root); return; }
        if (!Array.isArray(steps)) { toast('步骤 JSON 必须是数组', true, root); return; }
        var existing = automationState.tasks.filter(function (item) { return item.id === automationState.editingId; })[0];
        var task = existing ? JSON.parse(JSON.stringify(existing)) : defaultTask();
        var selectedTriggers = Array.from(editor.querySelectorAll('[data-auto-field="trigger"] input:checked')).map(function (input) { return input.value; });
        var scheduleType = editor.querySelector('[data-auto-field="scheduleType"]').value;
        var schedule = { type: scheduleType };
        if (scheduleType === 'interval') {
          schedule.minutes = Number(editor.querySelector('[data-auto-field="intervalValue"]').value) * Number(editor.querySelector('[data-auto-field="intervalUnit"]').value);
          if (!Number.isInteger(schedule.minutes) || schedule.minutes < 1 || schedule.minutes > 10080) { toast('定时间隔必须是 1–10080 分钟的整数', true, root); return; }
        }
        if (['daily', 'weekly', 'monthly'].indexOf(scheduleType) >= 0) {
          schedule.time = editor.querySelector('[data-auto-field="time"]').value;
          if (!schedule.time) { toast('请选择有效的执行时间', true, root); return; }
        }
        if (scheduleType === 'weekly') {
          schedule.days = Array.from(editor.querySelectorAll('[data-auto-weekday]:checked')).map(function (input) { return Number(input.dataset.autoWeekday); });
          if (!schedule.days.length) { toast('请至少选择一个星期', true, root); return; }
        }
        if (scheduleType === 'monthly') schedule.day = Number(editor.querySelector('[data-auto-field="monthDay"]').value);
        if (scheduleType === 'once') {
          schedule.at = editor.querySelector('[data-auto-field="onceAt"]').value;
          if (!schedule.at || (new Date(schedule.at).getTime() <= Date.now() && (!existing || !existing.schedule || existing.schedule.at !== schedule.at))) { toast('请选择将来的执行日期和时间', true, root); return; }
        }
        task.schedule = schedule;
        task.id = automationState.editingId || task.id; task.name = wbsAutomationEditedText(existing, 'name', editor.querySelector('[data-auto-field="name"]').value) || '未命名任务'; task.description = wbsAutomationEditedText(existing, 'description', editor.querySelector('[data-auto-field="description"]').value); task.enabled = existing ? existing.enabled !== false : true; task.trigger = Object.assign({}, task.trigger || {}, { type: selectedTriggers[0] || 'manual', types: selectedTriggers, oncePerNavigation: true }); task.steps = steps;
        api('/api/automations', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ task: task }) }).then(function () { hideEditor(); toast('任务已保存', false, root); return reloadAfterChange(); }).catch(function (e) { toast(e.message || '保存失败', true, root); });
      }

      /* ===== 定时发送：预输入命令 · 到点由插件自动切号 / 进会话 / 设模型 / 发送 =====
       * 向导只收集输入，任务形态交给后端 scheduled-send.js 编译成一条标准自动化任务，
       * 因此到点执行完全复用现成的调度器与执行器（去重、错过不补跑、输入框闸门、面板收起）。 */
      var SCHED_MARKER = 'workdaddyScheduledSend';
      var SCHED_NEW = 'new';
      var SCHED_WEEK_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      // 对话列表框可见行数（<=6 行，够看又不占满向导）；行高兜底值 = option 上下 padding 3+3 + 行盒 16
      var SCHED_CONV_MIN_ROWS = 2;
      var SCHED_CONV_MAX_ROWS = 6;
      var SCHED_CONV_ROW_H_FALLBACK = 22;

      function isScheduledSendTaskUI(task) {
        return !!(task && task.meta && Number(task.meta[SCHED_MARKER]) === 1);
      }
      function schedPad2(n) { return String(n).padStart(2, '0'); }
      function schedLocalSlot(date) {
        return date.getFullYear() + '-' + schedPad2(date.getMonth() + 1) + '-' + schedPad2(date.getDate()) + 'T' + schedPad2(date.getHours()) + ':' + schedPad2(date.getMinutes());
      }
      function schedDefaultOnceAt() {
        // 默认下一个整点：用户打开面板时默认值不会一上来就是过去时间。
        var date = new Date(Date.now() + 3600000);
        date.setMinutes(0, 0, 0);
        return schedLocalSlot(date);
      }
      function schedWhenLabel(schedule) {
        var s = schedule || {};
        if (s.type === 'daily') return '每天 ' + s.time;
        if (s.type === 'weekly') {
          var days = (s.days || []).map(function (d) { return SCHED_WEEK_LABELS[Number(d)] || ''; }).filter(Boolean).join('、');
          return (days ? days + ' ' : '') + s.time;
        }
        if (s.type === 'monthly') return '每月 ' + s.day + ' 日 ' + s.time;
        if (s.type === 'interval') return '每 ' + s.minutes + ' 分钟';
        return '单次 ' + String(s.at || '').replace('T', ' ');
      }
      function schedConversationLabel(item) {
        var title = String(item.custom_title || item.title || '').trim() || '(未命名对话)';
        var at = Number(item.last_activity_at || item.updated_at || item.created_at || 0);
        if (!at) return title;
        var when = new Date(at);
        if (isNaN(when.getTime())) return title;
        return title + ' · ' + when.getFullYear() + '-' + schedPad2(when.getMonth() + 1) + '-' + schedPad2(when.getDate());
      }

      /** 已保存的定时发送任务 → 向导表单状态。顶层 id/name/schedule 才是权威：
       *  任务被复制或改名后，meta.request 里的旧值不能回写到原任务。 */
      function schedRequestFromTask(task) {
        var meta = (task && task.meta) || {};
        if (!meta.request || typeof meta.request !== 'object') return null;
        var saved = JSON.parse(JSON.stringify(meta.request));
        saved.id = String(task.id || '');
        saved.name = String(task.name || saved.name || '');
        if (task.schedule && task.schedule.type) saved.schedule = JSON.parse(JSON.stringify(task.schedule));
        return saved;
      }

      function hideScheduledSend() { closePanelModal((panel || root).querySelector('#wbs-sched-mask')); }

      function showScheduledSend(task) {
        hideScheduledSend();
        var draft = task ? schedRequestFromTask(task) : null;
        if (task && !draft) { toast('这条任务不是由「定时发送」创建的，请用任务编辑修改', true, root); return; }
        var schedule = (draft && draft.schedule) || { type: 'once', at: schedDefaultOnceAt() };

        var mask = document.createElement('div');
        mask.id = 'wbs-sched-mask';
        mask.className = 'wbs-modal-mask wbs-modal-mask-panel wbs-auto-dialog-mask';
        mask.innerHTML = '<div class="wbs-modal wbs-sched-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-sched-title">'
          + '<div class="wbs-auto-modal-head"><div class="wbs-modal-title" id="wbs-sched-title">定时发送</div><button class="wbs-auto-modal-close" type="button" title="关闭" aria-label="关闭"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M3 3l10 10M13 3 3 13"/></svg></button></div>'
          + '<div class="wbs-sched-body">'
          + '<label class="wbs-auto-field"><span>命令内容</span><textarea data-sched-field="message" rows="7" placeholder="到点后原样发送这条命令"></textarea></label>'
          + '<div class="wbs-sched-row">'
          + '<label class="wbs-auto-field"><span>发送账号</span><select data-sched-field="account" aria-label="发送账号"></select></label>'
          + '<label class="wbs-auto-field"><span>使用模型</span><select data-sched-field="model" aria-label="使用模型"></select></label>'
          + '</div>'
          + '<div class="wbs-auto-field"><span>发送到</span><div class="wbs-sched-seg" role="group" aria-label="发送到"><button type="button" class="wbs-sched-seg-btn" data-sched-target="existing">已有对话</button><button type="button" class="wbs-sched-seg-btn" data-sched-target="new">新建对话</button></div></div>'
          + '<div class="wbs-auto-field" data-sched-for="existing"><span>选择对话</span><input type="search" data-sched-field="convSearch" placeholder="输入关键词筛选对话标题"><select data-sched-field="conversation" size="6" aria-label="选择对话"></select><span class="wbs-sched-hint" data-sched-field="convHint" data-wbs-i18n-skip="1"></span></div>'
          + '<div class="wbs-auto-field"><span>触发时间</span><div class="wbs-auto-schedule">'
          + '<label>触发方式 <select data-sched-field="scheduleType" aria-label="触发方式"><option value="once">指定时间一次</option><option value="daily">每天</option><option value="weekly">每周</option><option value="monthly">每月</option></select></label>'
          + '<label data-sched-when="once">执行时间 <input type="datetime-local" data-sched-field="onceAt" aria-label="执行时间"></label>'
          + '<label data-sched-when="daily weekly monthly">时间 <input type="time" data-sched-field="time" step="60" aria-label="执行时间"></label>'
          + '<label data-sched-when="monthly">日期 <input type="number" data-sched-field="monthDay" min="1" max="31" aria-label="每月日期"></label>'
          + '<div class="wbs-auto-weekdays" data-sched-when="weekly" role="group" aria-label="每周"></div>'
          + '<span class="wbs-auto-schedule-hint">到点后插件会自动切到该账号、打开目标对话、切到所选模型并发送。WorkBuddy 未运行或输入框已有草稿时当次跳过，绝不覆盖草稿、不重复发送。</span>'
          + '</div></div>'
          + '<label class="wbs-auto-field"><span>任务名称</span><input type="text" data-sched-field="name" maxlength="120" placeholder="留空则按命令首行自动命名"></label>'
          + '<div class="wbs-sched-summary" data-sched-field="summary" data-wbs-i18n-skip="1"></div>'
          + '</div>'
          + '<div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" data-sched-cancel>取消</button><button class="wbs-modal-btn wbs-modal-ok" type="button" data-sched-save>保存并排定</button></div>'
          + '</div>';
        (panel || root).appendChild(mask);

        var messageEl = mask.querySelector('[data-sched-field="message"]');
        var accountEl = mask.querySelector('[data-sched-field="account"]');
        var modelEl = mask.querySelector('[data-sched-field="model"]');
        var convEl = mask.querySelector('[data-sched-field="conversation"]');
        var convSearchEl = mask.querySelector('[data-sched-field="convSearch"]');
        var convHintEl = mask.querySelector('[data-sched-field="convHint"]');
        var nameEl = mask.querySelector('[data-sched-field="name"]');
        var scheduleTypeEl = mask.querySelector('[data-sched-field="scheduleType"]');
        var onceAtEl = mask.querySelector('[data-sched-field="onceAt"]');
        var timeEl = mask.querySelector('[data-sched-field="time"]');
        var monthDayEl = mask.querySelector('[data-sched-field="monthDay"]');
        var weekEl = mask.querySelector('.wbs-auto-weekdays');
        var summaryEl = mask.querySelector('[data-sched-field="summary"]');
        var saveButton = mask.querySelector('[data-sched-save]');
        var target = draft && draft.conversationId === SCHED_NEW ? 'new' : 'existing';
        var accounts = [];
        var models = [];
        var conversations = [];
        var convFailed = false;

        weekEl.innerHTML = SCHED_WEEK_LABELS.map(function (label, index) {
          return '<label><input type="checkbox" data-sched-weekday="' + index + '"><span>' + esc(label) + '</span></label>';
        }).join('');

        function whenValue() {
          var out = { type: scheduleTypeEl.value };
          if (out.type === 'once') out.at = onceAtEl.value;
          if (['daily', 'weekly', 'monthly'].indexOf(out.type) >= 0) out.time = timeEl.value;
          if (out.type === 'weekly') out.days = Array.prototype.slice.call(mask.querySelectorAll('[data-sched-weekday]:checked')).map(function (input) { return Number(input.getAttribute('data-sched-weekday')); });
          if (out.type === 'monthly') out.day = Number(monthDayEl.value);
          return out;
        }
        function currentRequest() {
          var account = accounts.filter(function (item) { return item.uid === accountEl.value; })[0] || null;
          var conv = target === SCHED_NEW ? null : (conversations.filter(function (item) { return String(item.id) === String(convEl.value); })[0] || null);
          return {
            id: draft ? String(draft.id || '') : '',
            name: nameEl.value,
            message: messageEl.value,
            accountUid: accountEl.value,
            accountNickname: account ? String(account.nickname || '') : '',
            conversationId: target === SCHED_NEW ? SCHED_NEW : String(convEl.value || ''),
            conversationTitle: conv ? String(conv.custom_title || conv.title || '') : '',
            modelId: modelEl.value,
            schedule: whenValue()
          };
        }
        function syncSummary() {
          var req = currentRequest();
          var where = req.conversationId === SCHED_NEW ? '新建对话' : (req.conversationTitle ? '对话「' + req.conversationTitle + '」' : '未选择对话');
          var who = req.accountNickname || req.accountUid || '未选择账号';
          summaryEl.textContent = schedWhenLabel(req.schedule) + ' · ' + where + ' · 账号 ' + who + ' · ' + (req.modelId ? '模型 ' + req.modelId : '模型保持当前');
        }
        function syncWhen() {
          var type = scheduleTypeEl.value;
          mask.querySelectorAll('[data-sched-when]').forEach(function (field) {
            field.hidden = field.getAttribute('data-sched-when').split(' ').indexOf(type) < 0;
          });
          syncSummary();
        }
        function setTarget(next) {
          target = next;
          mask.querySelectorAll('[data-sched-target]').forEach(function (btn) {
            btn.classList.toggle('active', btn.getAttribute('data-sched-target') === target);
          });
          mask.querySelectorAll('[data-sched-for]').forEach(function (field) {
            field.hidden = field.getAttribute('data-sched-for') !== target;
          });
          syncSummary();
        }
        /** 列表框高度必须显式给：它是滚动容器，`height:auto` 在本 flex 列里实测算成 0
         *  （32 条对话只露出 0.36 行）。行高从第一行**实测**取，主题/字号变了也跟得上；
         *  行数按选项数取 2~6，选项少时不留一堆空行。 */
        function fitConversationList(rowCount) {
          var rows = Math.max(SCHED_CONV_MIN_ROWS, Math.min(SCHED_CONV_MAX_ROWS, Number(rowCount) || 0));
          try { convEl.size = rows; } catch (_) {}
          var first = convEl.options.length ? convEl.options[0] : null;
          var rowH = 0;
          if (first) {
            var rect = first.getBoundingClientRect();
            rowH = (rect && rect.height) || first.offsetHeight || 0;
          }
          if (!rowH) rowH = SCHED_CONV_ROW_H_FALLBACK;   // 空列表（加载中/筛不到）时按既有行高兜底
          var cs = getComputedStyle(convEl);
          var extra = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0)
            + (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
          convEl.style.height = Math.ceil(rows * rowH + extra) + 'px';
        }
        function renderConversations() {
          var keyword = String(convSearchEl.value || '').trim().toLowerCase();
          var keep = String(convEl.value || '');
          var list = keyword ? conversations.filter(function (item) { return String(item.custom_title || item.title || '').toLowerCase().indexOf(keyword) >= 0; }) : conversations;
          convEl.innerHTML = list.map(function (item) {
            return '<option value="' + escAttr(String(item.id)) + '" data-wbs-i18n-skip="1">' + esc(schedConversationLabel(item)) + '</option>';
          }).join('');
          fitConversationList(list.length);
          if (keep && list.some(function (item) { return String(item.id) === keep; })) convEl.value = keep;
          if (convFailed) convHintEl.textContent = '对话加载失败，可改用「新建对话」';
          else if (!conversations.length) convHintEl.textContent = '该账号下暂无可选对话，改用「新建对话」即可';
          else if (keyword) convHintEl.textContent = '共 ' + conversations.length + ' 条，匹配 ' + list.length + ' 条';
          else convHintEl.textContent = '共 ' + conversations.length + ' 条对话';
        }
        function loadConversations(uid, preferId) {
          conversations = [];
          convFailed = false;
          convEl.innerHTML = '';
          fitConversationList(0);   // 加载中也保持一个 2 行的框，别塌成一条缝
          convHintEl.textContent = uid ? '加载中…' : '请先选择账号';
          if (!uid) { syncSummary(); return Promise.resolve(); }
          return api('/api/sessions?range=all&uid=' + encodeURIComponent(uid)).then(function (data) {
            conversations = ((data && data.sessions) || []).slice().sort(function (a, b) {
              return Number(b.last_activity_at || b.updated_at || b.created_at || 0) - Number(a.last_activity_at || a.updated_at || a.created_at || 0);
            });
            renderConversations();
            if (preferId && conversations.some(function (item) { return String(item.id) === String(preferId); })) convEl.value = String(preferId);
            syncSummary();
          }).catch(function (e) {
            convFailed = true;
            renderConversations();
            convHintEl.textContent = '对话加载失败：' + String(e.message || e);
            syncSummary();
          });
        }
        function saveScheduledSend() {
          if (saveButton.disabled) return;
          var req = currentRequest();
          saveButton.disabled = true;
          api('/api/scheduled-send', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ request: req }) })
            .then(function () { hideScheduledSend(); toast('已排定定时发送', false, root); return reloadAfterChange(); })
            .catch(function (e) { toast(e.message || '排定失败', true, root); })
            .finally(function () { saveButton.disabled = false; });
        }

        messageEl.value = draft ? String(draft.message || '') : '';
        nameEl.value = draft ? String(draft.name || '') : '';
        scheduleTypeEl.value = schedule.type || 'once';
        onceAtEl.value = schedule.type === 'once' ? String(schedule.at || schedDefaultOnceAt()) : schedDefaultOnceAt();
        timeEl.value = ['daily', 'weekly', 'monthly'].indexOf(schedule.type) >= 0 ? String(schedule.time || '02:00') : '02:00';
        monthDayEl.value = String(schedule.day || 1);
        var defaultDays = Array.isArray(schedule.days) && schedule.days.length ? schedule.days.map(Number) : [1, 2, 3, 4, 5];
        mask.querySelectorAll('[data-sched-weekday]').forEach(function (input) {
          input.checked = defaultDays.indexOf(Number(input.getAttribute('data-sched-weekday'))) >= 0;
        });
        setTarget(target);
        syncWhen();

        mask.querySelectorAll('[data-sched-target]').forEach(function (btn) {
          btn.addEventListener('click', function () { setTarget(btn.getAttribute('data-sched-target')); });
        });
        scheduleTypeEl.addEventListener('change', syncWhen);
        convSearchEl.addEventListener('input', renderConversations);
        weekEl.addEventListener('change', syncSummary);
        convEl.addEventListener('change', syncSummary);
        modelEl.addEventListener('change', syncSummary);
        [messageEl, nameEl, onceAtEl, timeEl, monthDayEl].forEach(function (el) { el.addEventListener('input', syncSummary); });
        accountEl.addEventListener('change', function () { loadConversations(accountEl.value, ''); });
        saveButton.addEventListener('click', saveScheduledSend);
        mask.querySelector('[data-sched-cancel]').addEventListener('click', hideScheduledSend);
        mask.querySelector('.wbs-auto-modal-close').addEventListener('click', hideScheduledSend);
        mask.addEventListener('click', function (event) { if (event.target === mask) hideScheduledSend(); });
        mask.__wbsKeyHandler = function (event) { if (event.key === 'Escape') hideScheduledSend(); };
        document.addEventListener('keydown', mask.__wbsKeyHandler, true);

        Promise.all([api('/api/accounts'), api('/api/models')]).then(function (results) {
          var accountData = results[0] || {};
          accounts = Array.isArray(accountData.accounts) ? accountData.accounts.slice() : [];
          var order = Array.isArray(accountData.accountOrder) ? accountData.accountOrder : [];
          if (order.length) {
            accounts.sort(function (a, b) {
              var pa = order.indexOf(a.uid); var pb = order.indexOf(b.uid);
              return (pa < 0 ? 9999 : pa) - (pb < 0 ? 9999 : pb);
            });
          }
          accountEl.innerHTML = accounts.length
            ? accounts.map(function (item) {
                return '<option value="' + escAttr(String(item.uid)) + '" data-wbs-i18n-skip="1">' + esc(String(item.nickname || item.uid) + (item.isPrimary ? '（主账号）' : '')) + '</option>';
              }).join('')
            : '<option value="">（无可用账号）</option>';
          var currentUid = String((accountData.current && accountData.current.uid) || '');
          var preferred = draft && draft.accountUid ? String(draft.accountUid) : currentUid;
          if (preferred && accounts.some(function (item) { return String(item.uid) === preferred; })) accountEl.value = preferred;
          else if (accounts.length) accountEl.value = String(accounts[0].uid);

          models = ((results[1] && results[1].official) || []).filter(function (item) { return item && item.id; });
          modelEl.innerHTML = '<option value="">保持当前模型</option>' + models.map(function (item) {
            return '<option value="' + escAttr(String(item.id)) + '" data-wbs-i18n-skip="1">' + esc(String(item.name || item.id)) + '</option>';
          }).join('');
          if (draft && draft.modelId && models.some(function (item) { return String(item.id) === String(draft.modelId); })) modelEl.value = String(draft.modelId);

          applyI18n(mask);
          return loadConversations(accountEl.value, draft ? draft.conversationId : '');
        }).then(function () {
          messageEl.focus();
        }).catch(function (e) {
          applyI18n(mask);
          toast(e.message || '加载账号或模型失败', true, root);
        });
      }

      function mountAutomationModal(mask) {
        var viewport = mask.classList.contains('wbs-usage-modal-mask');
        if (viewport) mask.__wbsFocusBefore = document.activeElement;
        // 令牌作用域：viewport 弹层挂 body 并显式加 data-wbs-panel-overlay；
        // 面板内弹层保留 absolute 定位，但也补属性，避免 (panel||root) 回退到 root 时丢 --wbx-*。
        mask.setAttribute('data-wbs-panel-overlay', '');
        if (viewport) mountPersistentOverlay(mask); else (panel || root).appendChild(mask);
        var close = function () { closePanelModal(mask); };
        mask.querySelector('[data-auto-close]').addEventListener('click', close);
        mask.addEventListener('click', function (e) { if (viewport) e.stopPropagation(); if (e.target === mask) close(); });
        if (viewport) ['pointerdown', 'pointerup', 'keyup', 'keypress'].forEach(function (name) { mask.addEventListener(name, function (e) { e.stopPropagation(); }); });
        mask.__wbsKeyHandler = function (e) {
          var dialogs = root.querySelectorAll('.wbs-auto-dialog-mask');
          if (mask !== dialogs[dialogs.length - 1]) return;
          if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
          if (viewport && e.key === 'Tab') {
            var controls = Array.from(mask.querySelectorAll('button,input')).filter(function (el) { return !el.disabled && el.getClientRects().length; });
            var first = controls[0], last = controls[controls.length - 1];
            if (first && ((e.shiftKey && document.activeElement === first) || (!e.shiftKey && document.activeElement === last))) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
          }
        };
        document.addEventListener('keydown', mask.__wbsKeyHandler, true);
        applyI18n(mask);
        mask.querySelector('[data-auto-close]').focus();
      }
      function showCapabilities() {
        api('/api/automations/capabilities').then(function (result) {
          closePanelModal((panel || root).querySelector('#wbs-auto-protocol-mask'));
          var protocol = WBS_LANGUAGE === 'zh' ? result.protocolZh : result.protocolEn;
          var mask = document.createElement('div'); mask.id = 'wbs-auto-protocol-mask'; mask.className = 'wbs-modal-mask wbs-modal-mask-panel wbs-auto-dialog-mask';
          mask.innerHTML = '<div class="wbs-modal wbs-auto-cap-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-auto-protocol-title"><div class="wbs-modal-title" id="wbs-auto-protocol-title">' + autoProtocolLabel(result.supportedSchemaVersions) + '</div><pre class="wbs-auto-protocol"></pre><div class="wbs-modal-actions"><button class="wbs-modal-btn" data-auto-close type="button">关闭</button></div></div>';
          mask.querySelector('.wbs-auto-protocol').textContent = String(protocol || '');
          mountAutomationModal(mask);
        }).catch(function (e) { toast(e.message || '读取接口失败', true, root); });
      }
      function showExamples() {
        if (automationState.agentCreating) { toast('正在打开新任务…', false, root); return; }
        closePanelModal((panel || root).querySelector('#wbs-auto-examples-mask'));
        var mask = document.createElement('div'); mask.id = 'wbs-auto-examples-mask'; mask.className = 'wbs-modal-mask wbs-modal-mask-panel wbs-auto-dialog-mask';
        mask.innerHTML = '<div class="wbs-modal wbs-auto-agent-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-auto-examples-title"><div class="wbs-modal-title" id="wbs-auto-examples-title">让 WorkBuddy 帮我创建</div><p class="wbs-auto-agent-intro">描述触发时机和需要执行的操作，WorkBuddy 会生成任务并添加到自动化列表。</p><div class="wbs-auto-agent-input-head"><label for="wbs-auto-agent-prompt">自动化需求</label><div id="wbs-auto-examples"></div></div><textarea id="wbs-auto-agent-prompt" class="wbs-auto-agent-prompt" maxlength="6000" placeholder="例如：每次打开面板时，显示一条欢迎提示。"></textarea><div class="wbs-auto-agent-hint">将在新的 WorkBuddy 会话中创建</div><div class="wbs-modal-actions"><button class="wbs-modal-btn" data-auto-close type="button">取消</button><button class="wbs-modal-btn wbs-modal-ok" id="wbs-auto-agent-submit" type="button" disabled>交给 WorkBuddy 创建</button></div></div>';
        mountAutomationModal(mask); renderExamples();
        var input = mask.querySelector('#wbs-auto-agent-prompt');
        var submit = mask.querySelector('#wbs-auto-agent-submit');
        input.value = automationState.agentDraft;
        function syncDraft() { automationState.agentDraft = input.value; submit.disabled = !input.value.trim(); }
        input.addEventListener('input', syncDraft); syncDraft(); input.focus();
        mask.querySelector('#wbs-auto-examples').addEventListener('click', function (e) {
          var button = e.target.closest('[data-auto-example-fill]');
          if (!button) return;
          var example = exampleById(button.getAttribute('data-auto-example-fill'));
          if (!example) return;
          input.value = WBS_LANGUAGE === 'en' ? example.promptEn : example.promptZh;
          syncDraft(); input.focus();
        });
        submit.addEventListener('click', function () { generateAgentTask(mask); });
      }
      function showSelfRepairDialog(opts) {
        opts = opts || {};
        closePanelModal((panel || root).querySelector('#wbs-auto-self-repair-mask'));
        var mask = document.createElement('div'); mask.id = 'wbs-auto-self-repair-mask'; mask.className = 'wbs-modal-mask wbs-modal-mask-panel wbs-auto-dialog-mask';
        mask.innerHTML = '<div class="wbs-modal wbs-auto-agent-modal wbs-auto-self-repair-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-auto-self-repair-title"><div class="wbs-modal-title" id="wbs-auto-self-repair-title">插件自查修复</div><p class="wbs-auto-agent-intro">当插件出现面板打不开、悬浮球消失或功能异常且无法自行恢复时，把排障交给 WorkBuddy Agent，在新的会话里自动检查并修复。</p><div class="wbs-self-repair-points"><div>先只读检查后台状态、CDP 连接和 daemon.log 近期报错</div><div>面板丢失时自动重新注入；后台卡死时只重启后台服务</div><div>涉及重启客户端或修改文件前会先征求你的同意</div><div>不打印令牌、不删除账号与会话数据，结尾附脱敏反馈总结</div></div><p class="wbs-auto-agent-hint">将在新的 WorkBuddy 会话中执行；若调试连接已断开，可点「复制提示词」手动发给 Agent。</p><div class="wbs-auto-import-error" id="wbs-auto-self-repair-error" role="alert" hidden></div><div class="wbs-modal-actions"><button class="wbs-modal-btn" data-auto-close type="button">取消</button><button class="wbs-modal-btn" id="wbs-auto-self-repair-copy" type="button">复制提示词</button><button class="wbs-modal-btn wbs-modal-ok" id="wbs-auto-self-repair-submit" type="button">交给 Agent 自查修复</button></div></div>';
        mountAutomationModal(mask);
        var promptCache = opts.prompt || '';
        var copyBtn = mask.querySelector('#wbs-auto-self-repair-copy');
        var submitBtn = mask.querySelector('#wbs-auto-self-repair-submit');
        var errBox = mask.querySelector('#wbs-auto-self-repair-error');
        if (opts.error) {
          errBox.hidden = false;
          errBox.textContent = String(opts.error) + (WBS_LANGUAGE === 'en' ? ' — you can copy the prompt instead and paste it to the Agent manually.' : ' — 可点击「复制提示词」后手动发给 Agent。');
        }
        api('/api/self-repair/prompt?lang=' + (WBS_LANGUAGE === 'en' ? 'en' : 'zh')).then(function (res) {
          if (res && res.prompt && !opts.prompt) promptCache = res.prompt;
        }).catch(function () {});
        function doCopy(text) {
          function fallback() {
            try {
              var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
              document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
              return true;
            } catch (_) { return false; }
          }
          var showDone = function (ok) {
            copyBtn.textContent = ok ? '已复制' : '复制失败';
            applyI18n(mask);
            setTimeout(function () { if (copyBtn && copyBtn.ownerDocument && copyBtn.isConnected) { copyBtn.textContent = '复制提示词'; applyI18n(mask); } }, 1500);
          };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () { showDone(true); }, function () { showDone(fallback()); });
          } else showDone(fallback());
        }
        copyBtn.addEventListener('click', function () {
          if (promptCache) return doCopy(promptCache);
          api('/api/self-repair/prompt?lang=' + (WBS_LANGUAGE === 'en' ? 'en' : 'zh')).then(function (res) {
            promptCache = (res && res.prompt) || '';
            if (promptCache) doCopy(promptCache);
          }).catch(function (e) { errBox.hidden = false; errBox.textContent = e.message || '获取提示词失败'; });
        });
        submitBtn.addEventListener('click', function () {
          if (automationState.selfRepairStarting) return;
          automationState.selfRepairStarting = true;
          submitBtn.disabled = true;
          closePanelModal(mask);
          setOpen(false);
          api('/api/self-repair/agent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ language: WBS_LANGUAGE }) }).then(function () {
            automationState.selfRepairStarting = false;
            toast('已启动 Agent 自查修复，请在新的排障会话中查看进展', false, root);
          }).catch(function (error) {
            automationState.selfRepairStarting = false;
            setOpen(true, { automation: true }); switchTab('automations');
            var fallbackPrompt = (error && error.payload && error.payload.prompt) || promptCache || '';
            showSelfRepairDialog({ error: (error && error.message) || '启动失败', prompt: fallbackPrompt });
          });
        });
      }
      function exportAutomationTasks() {
        var ids = selectedIds();
        if (!ids.length || automationState.exporting) return;
        automationState.exporting = true; syncBatchControls();
        api('/api/automations/export', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ids: ids }) }).then(function (result) {
          downloadTransfer(result, 'WorkDaddy-tasks.zip');
          toast('任务导出成功', false, root);
        }).catch(function (error) { toast(error.message || '导出失败', true, root); }).finally(function () { automationState.exporting = false; syncBatchControls(); });
      }
      function importIssueLabel(entry) {
        if (entry.existing) return '已存在，将跳过';
        if (entry.compatible) return '可导入';
        var codes = (entry.issues || []).map(function (issue) { return issue.code; });
        if (codes.indexOf('input_required') >= 0) return '缺少必填参数';
        if (codes.indexOf('workdaddy_version') >= 0) return '需要更新 WorkDaddy';
        if (codes.indexOf('profile') >= 0 || codes.indexOf('platform') >= 0) return '不支持当前客户端或系统';
        if (codes.indexOf('invalid_document') >= 0) return '文件不是自动化任务 JSON';
        return '任务格式或能力不受支持';
      }
      function showTaskImport(payload, filename, preview) {
        closePanelModal((panel || root).querySelector('#wbs-auto-import-mask'));
        var mask = document.createElement('div'); mask.id = 'wbs-auto-import-mask'; mask.className = 'wbs-modal-mask wbs-modal-mask-panel wbs-auto-dialog-mask';
        mask.innerHTML = '<div class="wbs-modal wbs-auto-import-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-auto-import-title"><div class="wbs-modal-title" id="wbs-auto-import-title">导入任务</div><div class="wbs-auto-import-file" data-wbs-i18n-skip="1"></div><p class="wbs-auto-agent-intro">导入后保持停用，可在任务列表中启用。相同 ID 的任务会跳过。</p><div class="wbs-auto-import-list"></div><div class="wbs-auto-import-error" role="alert"></div><div class="wbs-modal-actions"><span class="wbs-auto-import-count"></span><button class="wbs-modal-btn" data-auto-close type="button">取消</button><button class="wbs-modal-btn wbs-modal-ok" data-auto-import-confirm type="button">导入</button></div></div>';
        mask.querySelector('.wbs-auto-import-file').textContent = filename;
        var list = mask.querySelector('.wbs-auto-import-list');
        preview.entries.forEach(function (entry) {
          var row = document.createElement('label'); row.className = 'wbs-auto-import-item';
          var available = entry.compatible && !entry.existing;
          row.innerHTML = '<span class="wbs-auto-check"><input type="checkbox" data-import-key="' + escAttr(entry.key) + '"' + (available ? ' checked' : ' disabled') + '></span><span class="wbs-auto-import-info"><span class="wbs-auto-import-name" data-wbs-i18n-skip="1"></span><span class="wbs-auto-import-status"></span></span>';
          row.querySelector('.wbs-auto-import-name').textContent = entry.name;
          row.querySelector('.wbs-auto-import-status').textContent = importIssueLabel(entry);
          list.appendChild(row);
        });
        mountAutomationModal(mask);
        var confirm = mask.querySelector('[data-auto-import-confirm]'), error = mask.querySelector('.wbs-auto-import-error');
        function selected() { return Array.from(list.querySelectorAll('input:checked:not(:disabled)')).map(function (input) { return input.dataset.importKey; }); }
        function syncSelection() { var count = selected().length; confirm.disabled = !count; mask.querySelector('.wbs-auto-import-count').textContent = WBS_LANGUAGE === 'en' ? 'Selected ' + count : '已选 ' + count; }
        list.addEventListener('change', syncSelection); syncSelection();
        confirm.addEventListener('click', function () {
          var keys = selected(); if (!keys.length) return;
          confirm.disabled = true; confirm.textContent = WBS_LANGUAGE === 'en' ? 'Importing…' : '导入中…'; error.textContent = '';
          list.querySelectorAll('input').forEach(function (input) { input.disabled = true; });
          api('/api/automations/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({}, payload, { selected: keys })) }).then(function (result) {
            closePanelModal(mask);
            toast(WBS_LANGUAGE === 'en' ? 'Imported ' + result.imported + ' task(s)' + (result.skipped ? '; skipped ' + result.skipped : '') : '已导入 ' + result.imported + ' 个任务' + (result.skipped ? '，跳过 ' + result.skipped + ' 个' : ''), false, root);
            return reloadAfterChange();
          }).catch(function (err) {
            error.textContent = err.message || '导入失败';
            preview.entries.forEach(function (entry) { list.querySelector('[data-import-key="' + entry.key + '"]').disabled = !entry.compatible || entry.existing; });
            confirm.textContent = WBS_LANGUAGE === 'en' ? 'Import' : '导入'; syncSelection();
          });
        });
      }
      function readAutomationImport(event) {
        var file = event.target.files && event.target.files[0]; event.target.value = '';
        if (!file) return;
        if (file.size > 8 * 1024 * 1024) { toast('任务文件不能超过 8 MiB', true, root); return; }
        var button = automationPane.querySelector('#wbs-auto-import'); button.disabled = true;
        var reader = new FileReader();
        reader.onerror = function () { button.disabled = false; toast('读取文件失败', true, root); };
        reader.onload = function () {
          var payload = { content: String(reader.result || '').split(',')[1] || '', encoding: 'base64' };
          api('/api/automations/import/preview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).then(function (preview) {
            showTaskImport(payload, file.name, preview);
          }).catch(function (err) { toast(err.message || '导入失败', true, root); }).finally(function () { button.disabled = false; });
        };
        reader.readAsDataURL(file);
      }
      function startPicker() {
        if (typeof window.__wbsStartAutomationPicker === 'function') window.__wbsStartAutomationPicker();
        else toast('元素拾取器尚未加载', true, root);
      }
      automationPane.innerHTML = '<div class="wbs-pcard wbs-auto-card"><div class="wbs-auto-toolbar"><div class="wbs-pcard-title">任务列表<span class="wbs-pcard-sub" id="wbs-auto-count"></span></div><button class="wbs-sess-bbtn wbs-auto-new-btn" type="button" id="wbs-auto-new">新建任务</button><details class="wbs-auto-tools"><summary>自动化工具</summary><div class="wbs-auto-tools-panel"><div class="wbs-auto-normal-actions" id="wbs-auto-normal-actions"><button class="wbs-sess-bbtn wbs-auto-pick-btn is-loading" type="button" id="wbs-auto-discover" disabled>' + AUTO_DISCOVER_SVG + '<span>正在发现…</span></button><button class="wbs-sess-bbtn wbs-auto-pick-btn" type="button" id="wbs-auto-pick">' + AUTO_PICK_SVG + '<span>拾取元素</span></button><button class="wbs-sess-bbtn" type="button" id="wbs-auto-create">让 WorkBuddy 帮我创建</button><button class="wbs-sess-bbtn" type="button" id="wbs-auto-self-repair">插件自查修复</button><button class="wbs-sess-bbtn" type="button" id="wbs-auto-sched">定时发送</button><button class="wbs-sess-bbtn" type="button" id="wbs-auto-import" title="选择 JSON 或 ZIP 任务文件">' + IMPORT_ICON + '<span>导入</span></button><input type="file" id="wbs-auto-import-file" accept=".json,.zip,application/json,application/zip" hidden><button class="wbs-sess-bbtn" type="button" id="wbs-auto-batch">批量操作</button><button type="button" class="wbs-auto-textbtn" id="wbs-auto-cap">查看接口说明</button></div><div class="wbs-auto-batch-actions" id="wbs-auto-batch-actions" style="display:none"><span class="wbs-auto-batch-count" id="wbs-auto-batch-count">已选 0</span><button class="wbs-sess-bbtn" type="button" id="wbs-auto-select-all">全选</button><button class="wbs-sess-bbtn" type="button" id="wbs-auto-export" disabled>' + EXPORT_ICON + '<span>导出</span></button><button class="wbs-sess-bbtn wbs-sess-delbtn" type="button" id="wbs-auto-batch-apply">' + TRASH_SVG + '<span>删除选中</span></button><button class="wbs-sess-bbtn" type="button" id="wbs-auto-batch-cancel">取消</button></div></div></details></div><div class="wbs-auto-list" id="wbs-auto-list"></div></div>';
      var taskCard = automationPane.querySelector('.wbs-auto-card');
      var taskToolbar = taskCard.querySelector('.wbs-auto-toolbar');
      var taskList = taskCard.querySelector('#wbs-auto-list');
      taskToolbar.insertAdjacentHTML('afterbegin', '<label class="wd-find wd-list-search">' + shellIcon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6') + '<input type="search" id="wd-task-query" placeholder="搜索任务" aria-label="搜索任务" aria-controls="wbs-auto-list" autocomplete="off" spellcheck="false"></label>');
      taskToolbar.querySelector('.wbs-pcard-title').hidden = true;
      var taskSearch = taskToolbar.querySelector('#wd-task-query');
      taskToolbar.querySelector('#wbs-auto-new').insertAdjacentHTML('afterbegin', shellIcon('M12 5v14M5 12h14', 15));
      var statusBar = document.createElement('div');
      statusBar.className = 'wd-task-status';
      statusBar.setAttribute('role', 'group'); statusBar.setAttribute('aria-label', '任务状态');
      statusBar.innerHTML = [['all','全部'],['running','执行中'],['attention','需关注'],['off','已停用']].map(function (pair) {
        return '<button type="button" data-wd-status="' + pair[0] + '" aria-pressed="' + (pair[0] === 'all') + '"><span>' + pair[1] + '</span><b>0</b></button>';
      }).join('');
      taskCard.insertBefore(statusBar, taskList);
      function filterTasks(key) {
        taskFilter = key;
        taskQuery = taskSearch.value.trim().toLowerCase();
        automationState.selected = {};
        taskList.scrollTop = 0;
        render(true);
      }
      taskSearch.addEventListener('input', function (event) { if (!event.isComposing) filterTasks(taskFilter); });
      taskSearch.addEventListener('compositionend', function () { filterTasks(taskFilter); });
      taskSearch.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape' || !taskSearch.value || event.isComposing) return;
        event.preventDefault(); event.stopPropagation(); taskSearch.value = ''; filterTasks(taskFilter);
      });
      statusBar.addEventListener('click', function (event) {
        var button = event.target.closest('[data-wd-status]');
        if (button && button.dataset.wdStatus !== taskFilter) filterTasks(button.dataset.wdStatus);
      });
      taskList.addEventListener('keydown', function (event) {
        var menu = event.target.closest('.wbs-auto-more[open]');
        if (event.key !== 'Escape' || !menu) return;
        event.stopPropagation(); event.preventDefault(); menu.open = false; menu.querySelector('summary').focus();
      });
      listen(document, 'pointerdown', function (event) {
        if (!wbsTabActive('automations')) return;
        taskList.querySelectorAll('.wbs-auto-more[open]').forEach(function (menu) {
          if (!menu.contains(event.target)) menu.open = false;
        });
      }, true);
      taskList.addEventListener('click', function (event) {
        var menu = event.target.closest('.wbs-auto-more[open]');
        if (menu && event.target.closest('button')) { menu.open = false; menu.querySelector('summary').focus({ preventScroll: true }); }
        if (!event.target.closest('[data-wd-reset-tasks]')) return;
        taskSearch.value = ''; filterTasks('all'); taskSearch.focus();
      });
      mountDailyOverview(taskCard);
      var accountSummary = taskCard.querySelector('.wbs-day-summary');
      if (accountSummary) taskCard.appendChild(accountSummary);
      /* ⭐ 2026-10-01（官方定时任务评估 · 融合动作 2/3/5）：
         官方 WorkBuddy 5.7.3 也做了定时任务（范式与插件不同：官方「定时跑一段 prompt」，
         插件「定时执行自动化步骤」）。两边各配一套的后果是**重复执行**或**抢会话/抢账号**。
         ⇒ 在自动化卡片下方补一块「官方任务 + 该用哪个」的引导。
         · 数据来自 daemon 的 GET /api/official-automations —— **只读**官方表，绝不写。
         · 官方任务列表整块标 data-wbs-i18n-skip（里面全是动态数据，按本仓「文案与数据分元素」的约定）；
           引导语是静态文案，已**整句入典**。 */
      function wbsOfficialEsc(text) {
        return String(text == null ? '' : text)
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      }

      function wbsOfficialCardHTML() {
        // ⚠️ 2026-10-07 改**折叠卡**（默认收起）——
        //    原先平铺展开时，本卡会把上面的「自动化」列表挤到只剩一点：
        //    `.wbs-auto-card{flex:1}` 抢不过「按内容撑开」的卡片（min-height:auto 压缩不动）。
        //    折叠后两卡各占一行，自动化列表拿回主要空间。
        //    交互语言与账号页三卡（限流换号 / 上下文体检）完全一致，折叠状态按卡片 id 持久化。
        return '<div class="wbs-pcard collapsed" id="wbs-official-card">'
          + '<button class="wbs-fold-head" type="button" aria-expanded="false" title="展开 / 折叠">'
          + '<span class="wbs-fold-chevron" aria-hidden="true"></span>'
          + '<span class="wbs-fold-title">官方定时任务</span>'
          + '<span class="wbs-fold-summary" id="wbs-official-count"></span>'
          + '</button>'
          + '<div class="wbs-fold-body">'
          + '<div class="wbs-official-guide">'
          + '<div><b>该用哪个？</b></div>'
          + '<div>· 让 AI 定时干活（查资料 / 领券 / 巡检 / 刷新看板）→ 用官方</div>'
          + '<div>· 要操作界面 / 管多个账号 / 调接口 / 按条件分支 → 用本插件</div>'
          + '<div style="opacity:.75">官方这类任务做得很全，还能推微信；插件这类任务官方做不了</div>'
          + '</div>'
          + '<div id="wbs-official-list" data-wbs-i18n-skip></div>'
          + '</div>'
          + '</div>';
      }

      function wbsOfficialEmpty(message) {
        return '<div style="font-size:11px;opacity:.75;padding:4px 0">' + message + '</div>';
      }

      function wbsLoadOfficial() {
        var host = automationPane.querySelector('#wbs-official-list');
        if (!host) return;
        var render = function (result) {
          var countEl = automationPane.querySelector('#wbs-official-count');
          var off = (result && result.official) || {};
          if (!off.supported) { host.innerHTML = wbsOfficialEmpty('当前客户端没有官方定时任务功能'); return; }
          var items = off.items || [];
          if (countEl) countEl.textContent = items.length ? ('共 ' + items.length + ' 条') : '';
          if (!items.length) { host.innerHTML = wbsOfficialEmpty('官方暂无定时任务'); return; }
          var html = items.map(function (item) {
            var bits = [];
            if (item.nextSlot) bits.push('下次 ' + String(item.nextSlot).replace('T', ' '));
            if (item.modelId) bits.push(String(item.modelId));
            if (item.pushToWechat) bits.push('推送微信');
            if (item.pushToWecomBot) bits.push('企微机器人');
            return '<div style="display:flex;gap:8px;align-items:baseline;padding:3px 0;font-size:11px">'
              + '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'
              + wbsOfficialEsc(item.name || item.id) + '</span>'
              + '<span style="opacity:.7;white-space:nowrap">' + wbsOfficialEsc(bits.join(' · ')) + '</span></div>';
          }).join('');
          if ((result.conflicts || []).length) {
            html += '<div style="margin-top:6px;font-size:11px;color:#b26a00">'
              + '与本插件任务同一分钟触发，注意别重复</div>';
          }
          host.innerHTML = html;
        };
        try {
          fetch(API + '/api/official-automations', { headers: { 'X-WorkDaddy-Token': WBS_API_TOKEN } })
            .then(function (response) { return response.json(); })
            .then(render)
            .catch(function () { host.innerHTML = wbsOfficialEmpty('读取官方任务失败'); });
        } catch (_) {
          host.innerHTML = wbsOfficialEmpty('读取官方任务失败');
        }
      }

      automationPane.insertAdjacentHTML('beforeend', wbsOfficialCardHTML());
      wbsLoadOfficial();
      // [2026-10-07] 单卡接上折叠交互（复用账号页的 setupFoldCard —— 同一 build() 作用域）。
      // 不调这两行的话卡片会**永远处于 collapsed**（默认类在 HTML 里），用户点不开。
      setupFoldCard(automationPane.querySelector('#wbs-official-card'));
      automationPane.querySelector('#wbs-auto-import').addEventListener('click', function () { automationPane.querySelector('#wbs-auto-import-file').click(); });
      automationPane.querySelector('#wbs-auto-import-file').addEventListener('change', readAutomationImport);
      automationPane.querySelector('#wbs-auto-export').addEventListener('click', exportAutomationTasks);
      automationPane.querySelector('#wbs-auto-new').addEventListener('click', function () { showEditor(defaultTask()); });
      automationPane.querySelector('#wbs-auto-sched').addEventListener('click', function () { showScheduledSend(null); });
      automationPane.querySelector('#wbs-auto-pick').addEventListener('click', startPicker);
      automationPane.querySelector('#wbs-auto-cap').addEventListener('click', showCapabilities);
      automationPane.querySelector('#wbs-auto-create').addEventListener('click', showExamples);
      automationPane.querySelector('#wbs-auto-self-repair').addEventListener('click', function () { showSelfRepairDialog(); });
      automationPane.querySelector('#wbs-auto-discover').addEventListener('click', showAutomationDiscovery);
      automationPane.querySelector('#wbs-auto-batch').addEventListener('click', function () { automationState.batchMode = true; automationPane.querySelector('#wbs-auto-normal-actions').style.display = 'none'; automationPane.querySelector('#wbs-auto-batch-actions').style.display = 'flex'; syncBatchControls(); render(); });
      automationPane.querySelector('#wbs-auto-select-all').addEventListener('click', function () { var shouldSelect = !allSelected(); selectableTasks().forEach(function (task) { automationState.selected[task.id] = shouldSelect; }); render(); syncBatchControls(); });
      automationPane.querySelector('#wbs-auto-batch-cancel').addEventListener('click', function () { automationState.batchMode = false; automationState.selected = {}; automationPane.querySelector('#wbs-auto-normal-actions').style.display = 'flex'; automationPane.querySelector('#wbs-auto-batch-actions').style.display = 'none'; var tools = automationPane.querySelector('.wbs-auto-tools'); if (tools) tools.open = false; render(); });
      automationPane.querySelector('#wbs-auto-batch-apply').addEventListener('click', function () { var ids = selectedIds(); if (!ids.length) { toast('请至少选择一项', true, root); return; } showAutomationConfirm('删除选中的自动化任务？', '删除后无法恢复。', function () { api('/api/automations/bulk', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: ids, action: 'delete' }) }).then(function () { automationState.selected = {}; automationState.batchMode = false; automationPane.querySelector('#wbs-auto-normal-actions').style.display = 'flex'; automationPane.querySelector('#wbs-auto-batch-actions').style.display = 'none'; var tools = automationPane.querySelector('.wbs-auto-tools'); if (tools) tools.open = false; return reloadAfterChange(); }).catch(function (e) { toast(e.message || '批量操作失败', true, root); }); }, '删除', ids); });
      automationPane.querySelector('#wbs-auto-list').addEventListener('change', function (e) {
        var id = e.target.getAttribute('data-auto-select');
        if (id) {
          automationState.selected[id] = !!e.target.checked;
          syncBatchControls();
          return;
        }
        var enabledId = e.target.getAttribute('data-auto-enabled');
        if (!enabledId) return;
        e.stopPropagation();
        var next = !!e.target.checked;
        e.target.disabled = true;
        api('/api/automations/bulk', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: [enabledId], action: next ? 'enable' : 'disable' }) })
          .then(function () { toast(next ? '任务已启用' : '任务已停用', false, root); return reloadAfterChange(); })
          .catch(function (err) { e.target.checked = !next; toast(err.message || '设置失败', true, root); })
          .finally(function () { e.target.disabled = false; if (automationState.configCorrupt) syncConfigControls(); });
      });
      automationPane.querySelector('#wbs-auto-list').addEventListener('click', function (e) {
        var button = e.target.closest && e.target.closest('button[data-auto-run],button[data-auto-stop],button[data-auto-logs],button[data-auto-edit],button[data-auto-copy],button[data-auto-delete],button[data-auto-review],button[data-auto-self-repair]');
        if (!button || !automationPane.querySelector('#wbs-auto-list').contains(button)) return;
        e.preventDefault();
        e.stopPropagation();
        if (button.getAttribute('data-auto-self-repair')) { showSelfRepairDialog(); return; }
        var id = button.getAttribute('data-auto-run') || button.getAttribute('data-auto-stop') || button.getAttribute('data-auto-logs') || button.getAttribute('data-auto-edit') || button.getAttribute('data-auto-copy') || button.getAttribute('data-auto-delete') || button.getAttribute('data-auto-review');
        if (!id) return;
        var task = automationState.tasks.filter(function (item) { return item.id === id; })[0];
        if (button.hasAttribute('data-auto-review')) startSafetyReview(task);
        else if (button.hasAttribute('data-auto-stop')) {
          if (button.dataset.autoActionPending) return;
          button.dataset.autoActionPending = '1';
          var stopRunId = String(button.getAttribute('data-auto-stop') || '');
          if (stopRunId) automationState.stopping[stopRunId] = true;
          render(); // 立即进入“正在停止”转圈 + 置灰态
          api('/api/automations/stop', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ runId: id }) })
            .then(function (result) {
              if (result.run) automationState.runs = automationState.runs.map(function (run) { return run.id === id ? result.run : run; });
              toast('任务已停止', false, root);
              return reloadAfterChange();
            })
            .catch(function (err) { toast(err.message || '停止失败', true, root); })
            .finally(function () {
              // 保持转圈至少一小段可感知窗口，再撤掉“停止中”标记，让按钮回到“运行”
              setTimeout(function () { if (stopRunId) delete automationState.stopping[stopRunId]; render(); }, 900);
              delete button.dataset.autoActionPending;
            });
        } else if (button.hasAttribute('data-auto-run')) {
          if (button.dataset.autoActionPending) return;
          button.dataset.autoActionPending = '1';
          api('/api/automations/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: id }) })
            .then(function (result) { if (result && result.run) automationState.runs.unshift(result.run); toast('任务已开始运行', false, root); render(); return reloadAfterChange(); })
            .catch(function (err) { toast(err.message || '运行失败', true, root); })
            .finally(function () { delete button.dataset.autoActionPending; });
        }         else if (button.hasAttribute('data-auto-logs')) showAutomationLogs(task);
        else if (button.hasAttribute('data-auto-edit')) { if (isScheduledSendTaskUI(task)) showScheduledSend(task); else showEditor(task); }
        else if (button.hasAttribute('data-auto-copy')) {
          var copy = JSON.parse(JSON.stringify(task));
          copy.id = 'task_' + Date.now().toString(36);
          copy.name = task.name + '（副本）';
          // 副本按普通任务给出：清掉定时发送标记，避免副本仍被引导到向导、甚至回写原任务。
          if (copy.meta && typeof copy.meta === 'object') { delete copy.meta[SCHED_MARKER]; delete copy.meta.request; }
          showEditor(copy);
        }
        else if (button.hasAttribute('data-auto-delete')) showAutomationConfirm('删除该自动化任务？', '删除后无法恢复。', function () { api('/api/automations/bulk', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: [id], action: 'delete' }) }).then(reloadAfterChange).catch(function (err) { toast(err.message || '删除失败', true, root); }); }, '删除', [id]);
      });
      registerDisposer(function () {
        disposed = true; activeRead = null;
        if (automationState.pollTimer) clearInterval(automationState.pollTimer);
        if (automationState.reviewPollTimer) clearTimeout(automationState.reviewPollTimer);
        hideEditor(); root.querySelectorAll('.wbs-auto-dialog-mask').forEach(closePanelModal);
        closeTaskLayers();
      });
      // 首次进入和再次切回均由 switchTab 触发唯一一次列表加载。
      loadAgentInfo();
      loadAutomationDiscovery();
      // 【性能】面板收起 / 不在自动化页时不要轮询：render() 会重建整个任务列表并读写 scrollTop
      // （强制布局）。2026-09-23 实测：面板全程关闭时它仍以 ~0.7Hz 重绘，独占主线程 42%。
      // 改为「可见才轮询」；切到本页时由 switchTab 主动补一次 load。
      automationPane.__wbsReload = load;
      automationPane.__wbsShowSelfRepairIntro = showSelfRepairIntroBanner;
      function showSelfRepairIntroBanner() {
        if (!automationPane) return;
        var old = automationPane.querySelector('#wbs-self-repair-intro');
        if (old) return;
        var banner = document.createElement('div');
        banner.id = 'wbs-self-repair-intro';
        banner.className = 'wbs-self-repair-intro';
        banner.setAttribute('role', 'region');
        banner.setAttribute('aria-label', '新功能提示');
        banner.innerHTML = '<div class="wbs-self-repair-intro-head"><span class="wbs-self-repair-new-badge" data-wbs-i18n-skip="1">NEW</span><b>新功能：Agent 插件自动修复</b><button type="button" class="wbs-self-repair-intro-x" data-sr-intro-close aria-label="关闭提示">×</button></div>' +
          '<p class="wbs-self-repair-intro-body">插件异常（如面板丢失、后台卡死、功能无响应）时，现在可一键交给 Agent 自动排查并做无损修复。后台也已新增自动巡检与恢复引导，任务默认排在第一位。</p>' +
          '<div class="wbs-self-repair-intro-actions"><button type="button" class="wbs-modal-btn" data-sr-intro-close>知道了</button><button type="button" class="wbs-modal-btn wbs-modal-ok" data-sr-intro-run>立即体验 Agent 自查修复</button></div>';
        function closeBanner() { if (banner.parentNode) banner.parentNode.removeChild(banner); }
        banner.querySelectorAll('[data-sr-intro-close]').forEach(function (btn) { btn.addEventListener('click', closeBanner); });
        banner.querySelector('[data-sr-intro-run]').addEventListener('click', function () { closeBanner(); showSelfRepairDialog(); });
        var listEl = automationPane.querySelector('#wbs-auto-list');
        if (listEl && listEl.parentNode) listEl.parentNode.insertBefore(banner, listEl); else automationPane.appendChild(banner);
        applyI18n(banner);
      }
      automationState.pollTimer = setInterval(function () {
        if (!wbsPanelShown() || !wbsTabActive("automations")) return;
        load();
      }, 2500);
    }
