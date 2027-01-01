    /* ---- 面板可拖拽缩放（2026-09-22）----
       面板尺寸是硬约束（默认 720×650）。账号多、或体检结果长时，怎么排都挤 —— 给用户一个
       自己调的出口。抓手在左上角（面板锚在右下角 ⇒ 往左上拖 = 变大）；尺寸存 localStorage，
       跨会话保留；上界跟着视口走（只钳制显示，不改写用户存的尺寸）。只用户调过之后才接管，
       否则会把英文界面 880px 的默认宽度用内联样式压掉。*/
    (function setupPanelResize() {
      if (!panel) return;
      var handle = panel.querySelector('#wbs-panel-resize');
      if (!handle) return;
      var MIN_W = 380, MIN_H = 340, KEY = 'workdaddy.ui.panelSize';
      var userSized = false;
      function maxW() { return Math.max(MIN_W, Math.round(window.innerWidth * 0.96)); }
      function maxH() { return Math.max(MIN_H, Math.round(window.innerHeight * 0.94)); }
      function apply(w, h) {
        if (!w || !h) return;
        var body = panel.querySelector('.wbs-body');
        panel.style.width = Math.round(w) + 'px';
        panel.style.height = Math.round(h) + 'px';
        panel.style.maxWidth = maxW() + 'px';
        panel.style.maxHeight = maxH() + 'px';
        // 面板可拖窄到 380px，但视口媒体查询不会触发；用面板自身宽度写断点属性
        panel.dataset.wbsWidth = w < 521 ? 'narrow' : 'wide';
        // 650px 时代给 .wbs-body 留了 max-height 兜底；用户自己调过之后就该由面板高度说了算
        if (body) body.style.maxHeight = 'none';
      }
      try {
        var saved = String(localStorage.getItem(KEY) || '').split('x');
        var sw = parseInt(saved[0], 10), sh = parseInt(saved[1], 10);
        if (sw > 0 && sh > 0) {
          userSized = true;
          apply(Math.min(Math.max(sw, MIN_W), maxW()), Math.min(Math.max(sh, MIN_H), maxH()));
        }
      } catch (_) { /* localStorage 不可用就当没存过 */ }
      var drag = null;
      handle.addEventListener('pointerdown', function (event) {
        if (event.button !== 0) return;
        event.preventDefault();
        drag = { x: event.clientX, y: event.clientY, w: panel.offsetWidth, h: panel.offsetHeight };
        try { handle.setPointerCapture(event.pointerId); } catch (_) {}
        panel.classList.add('wbs-panel-resizing');
      });
      handle.addEventListener('pointermove', function (event) {
        if (!drag) return;
        apply(
          Math.min(Math.max(drag.w - (event.clientX - drag.x), MIN_W), maxW()),
          Math.min(Math.max(drag.h - (event.clientY - drag.y), MIN_H), maxH())
        );
      });
      function endDrag() {
        if (!drag) return;
        drag = null;
        userSized = true;
        panel.classList.remove('wbs-panel-resizing');
        try { localStorage.setItem(KEY, panel.offsetWidth + 'x' + panel.offsetHeight); } catch (_) {}
      }
      handle.addEventListener('pointerup', endDrag);
      handle.addEventListener('pointercancel', endDrag);
      listen(window, 'resize', function () {
        if (!userSized) return;
        if (!panel.classList.contains('show') || panel.classList.contains('wbs-quick')) return;
        apply(Math.min(panel.offsetWidth, maxW()), Math.min(panel.offsetHeight, maxH()));
      });
    }());
    var body = root.querySelector('.wbs-body');
    var accountsPane = root.querySelector('[data-pane="account"]');
    var themePane = root.querySelector('[data-pane="theme"]');
    var sessionsPane = root.querySelector('[data-pane="sessions"]');
    var spacesPane = root.querySelector('[data-pane="spaces"]');
    var modelsPane = root.querySelector('[data-pane="models"]');
    var enhancePane = root.querySelector('[data-pane="enhance"]');
    var tokenPane = root.querySelector('[data-pane="token"]');
    var automationPane = root.querySelector('[data-pane="automations"]');
    var pcPane = root.querySelector('[data-pane="pc"]');
    var aboutPane = root.querySelector('[data-pane="about"]');
    var hiddenToolsUnlocked = false;
    var logoutBtn = root.querySelector('[data-act="logout"]');
    var statusPopover = null;
    var statusPopoverOwner = null;
    var closeDailyProgressPopover = null;
    // 账号切换/自动接管成功后必须强制收起限流弹窗（含 pinned/hover 态）。
    var closeModelRateLimitPopover = null;
    var closeAccountNotePopover = null;
    var refreshDailyProgressPopover = null;
    var dailyProgressRefreshPromises = {};
    var creditTooltipSegment = null;
    var automationDiscoveryPromise = null;
    function preloadAutomationDiscovery() {
      if (automationDiscoveryPromise) return automationDiscoveryPromise;
      automationDiscoveryPromise = api('/api/automations/discovery').finally(function () { automationDiscoveryPromise = null; });
      return automationDiscoveryPromise;
    }

    function findCreditSegment(target) {
      var node = target;
      while (node && node !== accountsPane) {
        if (node.nodeType === 1 && node.classList && node.classList.contains('wbs-credit-segment')) return node;
        node = node.parentNode;
      }
      return null;
    }

    function ensureStatusPopover() {
      if (statusPopover) return statusPopover;
      statusPopover = document.createElement('div');
      statusPopover.id = 'wbs-status-popover';
      statusPopover.className = 'wbs-status-popover wbs-daily-popover';
      statusPopover.setAttribute('role', 'tooltip');
      statusPopover.hidden = true;
      mountPersistentOverlay(statusPopover);
      return statusPopover;
    }

    function hideStatusPopover(owner) {
      if (owner && statusPopoverOwner && owner !== statusPopoverOwner) return;
      var target = statusPopoverOwner || owner;
      if (target && target.removeAttribute) target.removeAttribute('aria-describedby');
      statusPopoverOwner = null;
      if (statusPopover) statusPopover.hidden = true;
    }

    function positionStatusPopover(anchor, placement) {
      if (!statusPopover || !anchor) return;
      var rect = anchor.getBoundingClientRect();
      var tipRect = statusPopover.getBoundingClientRect();
      var gap = 8;
      var left;
      var top;
      if (placement === 'side') {
        var sideLeft = rect.left - tipRect.width - gap;
        var panelWidth = panel && panel.getBoundingClientRect ? panel.getBoundingClientRect().width : window.innerWidth;
        // 面板窄到放不下侧边弹层时优先 below，避免翻到右侧压住账号列表。
        if (sideLeft < 8 && panelWidth < tipRect.width + rect.width + gap * 2) placement = 'below';
      }
      if (placement === 'side') {
        left = rect.left - tipRect.width - gap;
        if (left < 8) left = rect.right + gap;
        top = rect.top - 8;
      } else if (placement === 'below') {
        left = rect.left + rect.width / 2 - tipRect.width / 2;
        top = rect.bottom + gap;
      } else {
        top = rect.top - tipRect.height - gap;
        if (top < 8) top = rect.bottom + gap;
        left = rect.left + rect.width / 2 - tipRect.width / 2;
      }
      left = Math.max(8, Math.min(left, window.innerWidth - tipRect.width - 8));
      top = Math.max(8, Math.min(top, window.innerHeight - tipRect.height - 8));
      statusPopover.style.left = Math.round(left) + 'px';
      statusPopover.style.top = Math.round(top) + 'px';
    }

    function showStatusPopover(anchor, html, kind, placement) {
      var popup = ensureStatusPopover();
      if (statusPopoverOwner && statusPopoverOwner !== anchor && statusPopoverOwner.removeAttribute) statusPopoverOwner.removeAttribute('aria-describedby');
      statusPopoverOwner = anchor;
      if (anchor && anchor.setAttribute) anchor.setAttribute('aria-describedby', 'wbs-status-popover');
      popup.className = 'wbs-status-popover wbs-daily-popover is-' + kind + (kind === 'credit' ? ' is-passive' : '');
      popup.innerHTML = html;
      revealPanelPopover(popup);
      positionStatusPopover(anchor, placement);
      applyI18n(popup);
      return popup;
    }

    function creditOwnersPopoverHtml(label, sources) {
      var list = Array.isArray(sources) ? sources : [];
      var rows = list.map(function (source) {
        return '<div class="wbs-daily-detail wbs-credit-owner-detail"><i class="credit"></i>' +
          '<span>' + esc(source.name) + '</span><b>' + esc(fmtCredits(source.credits)) + '</b></div>';
      }).join('');
      return '<div class="wbs-daily-popover-head"><strong>' + wbsTranslateString('积分归属', WBS_LANGUAGE) + ' · ' + esc(label) + '</strong><span>' +
        list.length + wbsTranslateString(' 个账号', WBS_LANGUAGE) + '</span></div>' +
        (rows || '<div class="wbs-daily-popover-empty">' + wbsTranslateString('暂无归属明细', WBS_LANGUAGE) + '</div>');
    }

    function hideCreditTooltip() {
      var previous = creditTooltipSegment;
      creditTooltipSegment = null;
      hideStatusPopover(previous);
    }


    if (accountsPane) {
      var accountImportMode = 'encrypted';
      // 积分分段提示改用原生 title（渲染时已写入 title 属性），不再在 mouseover 时创建自定义浮层。
      registerDisposer(function () {
        hideCreditTooltip();
        if (statusPopover) { statusPopover.remove(); statusPopover = null; }
      });
    }

    var rotationReminderKey = 'workdaddy.account.rotationReminder.' + PROFILE_ID;
    function rotationReminderEnabled() {
      try { return localStorage.getItem(rotationReminderKey) !== '0'; } catch (_) { return true; }
    }
    // 账号 pane 初始化：顶部 导出/导入 工具栏 + 列表容器 + 底部退出登录按钮（原 foot 的 logout 迁移到账号 tab）
    if (accountsPane) {
      accountsPane.innerHTML =
        '<div class="wbs-acct-toolbar">' +
        '<div class="wbs-acct-summary" aria-label="账号汇总">' +
        '<div class="wbs-acct-stat"><span>账号数</span><strong id="wbs-acct-count">-</strong></div>' +
        '<button class="wbs-acct-eye" type="button" title="隐藏敏感信息" aria-label="隐藏敏感信息">' + EYE_SVG + '</button>' +
        '<span class="wbs-acct-stat-divider"></span>' +
        '<div class="wbs-acct-stat"><span>总积分</span><strong id="wbs-acct-total">-</strong></div>' +
        '<button class="wbs-acct-eye wbs-acct-summary-tool" type="button" data-act="credit-summary" title="积分分布" aria-label="积分分布" aria-expanded="false">' + CREDIT_SUMMARY_ICON + '<span class="wbs-tool-label">积分分布</span></button>' +
        '<button class="wbs-acct-eye wbs-acct-summary-tool" type="button" data-act="model-rate-limit-summary" title="模型限流" aria-label="模型限流" aria-expanded="false">' + MODEL_RATE_LIMIT_ICON + '<span class="wbs-tool-label">模型限流</span></button>' +
        '</div>' +
        '<div class="wbs-acct-actions">' +
        '<button class="wbs-acct-io wbs-acct-icon" type="button" data-act="usage-board" title="用量看板（统一版：按账号/模型/日期统计 token 与积分）" aria-label="用量看板">' + USAGE_BOARD_ICON + '</button>' +
        '<button class="wbs-acct-io wbs-acct-icon" type="button" data-act="thinking-perf" title="模型效率（思考秒数 × tok/s × 每次积分）" aria-label="模型效率（思考秒数 × tok/s × 每次积分）">' + THINKING_PERF_ICON + '</button>' +
        '<button class="wbs-acct-io wbs-acct-icon" type="button" data-act="export" title="选择账号并输入密码后导出备份" aria-label="导出账号">' + EXPORT_ICON + '</button>' +
        '<button class="wbs-acct-io wbs-acct-icon" type="button" data-act="import" title="从加密导出文件导入账号备份" aria-label="导入账号">' + IMPORT_ICON + '</button>' +
        '<button class="wbs-acct-io wbs-acct-icon" type="button" data-act="account-more" title="账号设置" aria-label="账号设置"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.75a2 2 0 0 1 2 1.4l.4 1.1 1.15.47 1.06-.48a2 2 0 0 1 2.4.45l.8.8a2 2 0 0 1 .45 2.4l-.48 1.06.47 1.15 1.1.4a2 2 0 0 1 0 3.8l-1.1.4-.47 1.15.48 1.06a2 2 0 0 1-.45 2.4l-.8.8a2 2 0 0 1-2.4.45l-1.06-.48-1.15.47-.4 1.1a2 2 0 0 1-3.8 0l-.4-1.1-1.15-.47-1.06.48a2 2 0 0 1-2.4-.45l-.8-.8a2 2 0 0 1-.45-2.4l.48-1.06-.47-1.15-1.1-.4a2 2 0 0 1 0-3.8l1.1-.4.47-1.15-.48-1.06a2 2 0 0 1 .45-2.4l.8-.8a2 2 0 0 1 2.4-.45l1.06.48 1.15-.47.4-1.1A2 2 0 0 1 12 2.75Z"/><circle cx="12" cy="12.5" r="3"/></svg></button>' +
        // 「运维」：入口现在只剩「上下文体检」（切号相关的两张卡已移到账号列表上方常驻）。
        '<button class="wbs-acct-io wbs-acct-icon wbs-acct-ops" type="button" data-act="ops" title="账号策略与运维" aria-label="账号策略与运维" aria-expanded="false">' + '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h6M14 7h6M4 17h10M18 17h2"/><circle cx="12" cy="7" r="2"/><circle cx="16" cy="17" r="2"/></svg>' + '<span class="wbs-ops-dot" id="wbs-ops-dot" hidden></span></button>' +
        '</div>' +
        '</div>' +
        '<div class="wbs-pcard wbs-idle-card" id="wbs-idle-card">' +
        // 折叠头：收起时也要能一眼看出「主账号是谁、多久切回、现在闲置多久」，否则收起来等于藏了功能
        '<button class="wbs-idle-head" type="button" id="wbs-idle-toggle" aria-expanded="false" title="展开 / 折叠">' +
        '<span class="wbs-idle-chevron" aria-hidden="true"></span>' +
        '<span class="wbs-idle-title">账号自动切换</span>' +
        '<span class="wbs-idle-summary" id="wbs-idle-summary"></span>' +
        '</button>' +
        '<div class="wbs-idle-body" id="wbs-idle-body">' +
        '<div class="wbs-idle-row"><span class="wbs-idle-label">主账号</span>' +
        '<select class="wbs-idle-select" id="wbs-idle-primary" aria-label="主账号"></select></div>' +
        '<div class="wbs-idle-row"><span class="wbs-idle-label">闲置后自动切回主账号</span>' +
        '<label class="wbs-switch wbs-idle-enabled" title="开启后：不在主账号上、且连续闲置超过阈值时自动切回主账号"><input type="checkbox" id="wbs-idle-enabled" aria-label="闲置后自动切回主账号"><span class="wbs-switch-slider"></span></label></div>' +
        '<div class="wbs-idle-row"><span class="wbs-idle-label">闲置多久算不用了</span>' +
        '<input class="wbs-idle-input" id="wbs-idle-minutes" type="number" min="5" max="1440" step="5" aria-label="闲置阈值（分钟）">' +
        '<span class="wbs-idle-unit">分钟</span></div>' +
        '<div class="wbs-idle-note" id="wbs-idle-note"></div>' +
        '</div>' +
        '</div>' +
        '<div class="wbs-pcard wbs-failover-card collapsed" id="wbs-failover-card">' +
        '<button class="wbs-fold-head" type="button" id="wbs-failover-toggle" aria-expanded="false" title="展开 / 折叠">' +
        '<span class="wbs-fold-chevron" aria-hidden="true"></span>' +
        '<span class="wbs-fold-title">限流时换号并续跑</span>' +
        '<span class="wbs-fold-summary" id="wbs-failover-summary"></span>' +
        '</button>' +
        '<div class="wbs-fold-body">' +
        '<div class="wbs-idle-row"><span class="wbs-idle-label">被限流时自动切号续跑</span>' +
        '<label class="wbs-switch" title="开启后：检测到限流横幅自动换号并接着做。这是「限流换号」唯一的开关入口（自动化页不再重复列出该任务；任务本体仍由后台按 1 分钟兜底运行）"><input type="checkbox" id="wbs-failover-auto"><span class="wbs-switch-slider"></span></label></div>' +
        '<div class="wbs-failover-note" id="wbs-failover-note"></div>' +
        '<div class="wbs-failover-bar">' +
        '<span class="wbs-failover-status" id="wbs-failover-status"></span>' +
        '<button class="wbs-failover-go" type="button" id="wbs-failover-go">换号并续跑</button>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div class="wbs-acct-list"></div>' +
        '<button class="wbs-logout-btn wbs-login-btn" type="button" data-act="logout">' + LOGOUT_SVG + '<span>登录新账号</span></button>' +
        '<input type="file" id="wbs-import-file" accept=".json,application/json" style="display:none">';
    // 通用折叠：卡片头部点击切 collapsed；状态按 PROFILE_ID + 卡片 id 持久化，
    // 各账号互不影响。默认折叠态取卡片初始 class（成本卡初始展开，其余卡初始收起）。
    // onChange(collapsed) 供调用方同步图标 / aria-label / 浮层；返回 setCollapsed 供程序化开合。
    function setupFoldCard(card, onChange) {
      if (!card) return null;
      var head = card.querySelector('.wbs-fold-head, .wbs-cost-toggle, .wbs-cloud-head');
      if (!head) return null;
      var key = 'workdaddy.ui.fold.' + PROFILE_ID + '.' + card.id;
      var collapsed = card.classList.contains('collapsed');
      try {
        var v = localStorage.getItem(key);
        if (v === '1') collapsed = true;
        else if (v === '0') collapsed = false;
      } catch (_) {}
      function apply(next, persist) {
        collapsed = !!next;
        card.classList.toggle('collapsed', collapsed);
        head.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        if (persist) {
          try { localStorage.setItem(key, collapsed ? '1' : '0'); } catch (_) {}
        }
        if (typeof onChange === 'function') onChange(collapsed);
      }
      apply(collapsed, false);
      head.addEventListener('click', function () { apply(!collapsed, true); });
      return { setCollapsed: function (next) { apply(next, true); } };
    }
      setupFoldCard(root.querySelector('#wbs-failover-card'));
      setupFoldCard(root.querySelector('#wbs-ca-card'));
      // Keep the original buttons as popover anchors. An inline disclosure lets the
      // user read their labels without opening a second floating menu.
      var accountTools = document.createElement('details');
      accountTools.className = 'wbs-account-tools';
      accountTools.innerHTML = '<summary>账号工具</summary>';
      var toolRow = accountsPane.querySelector('.wbs-acct-actions');
      toolRow.parentNode.appendChild(accountTools);
      accountTools.appendChild(toolRow);
      var toolNames = { 'usage-board': '用量看板', 'thinking-perf': '模型效率', 'export': '导出账号',
        'import': '导入账号', 'account-more': '账号设置', 'ops': '上下文体检' };
      Object.keys(toolNames).forEach(function (action) {
        var control = accountsPane.querySelector('[data-act="' + action + '"]');
        if (!control) return;
        var label = toolNames[action];
        control.appendChild(el('span', 'wbs-tool-label', label));
        control.setAttribute('aria-label', label);
        toolRow.appendChild(control);
      });
      accountTools.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || !accountTools.open || accountTools.querySelector('[aria-expanded="true"]')) return;
        e.stopPropagation(); accountTools.open = false; accountTools.querySelector('summary').focus();
      });
      root.querySelector('[data-act="account-more"]').addEventListener('click', openAccountOrderModal);
      setupCreditSummary();
      setupDailyProgressPopover();
      setupAccountNotePopover();
      setupModelRateLimitPopover();
      logoutBtn = root.querySelector('[data-act="logout"]');
      var eyeBtn = root.querySelector('.wbs-acct-eye');
      if (eyeBtn) eyeBtn.addEventListener('click', toggleAccountMask);
      root.querySelector('[data-act="export"]').addEventListener('click', onExportAccounts);
      root.querySelector('[data-act="usage-board"]').addEventListener('click', onUsageBoard);
      root.querySelector('[data-act="thinking-perf"]').addEventListener('click', onThinkingPerf);
      root.querySelector('[data-act="import"]').addEventListener('click', function () {
        openAccountImportChoice();
      });
      root.querySelector('#wbs-import-file').addEventListener('change', onImportFile);
    }

    /* ---- 「运维」弹出层（2026-09-22）----
       三张卡（账号自动切换 / 限流换号并续跑 / 上下文体检）原先常驻在账号列表下方，
       共占 ~135px、展开时 ~245px，把 650px 面板里的账号列表压到只剩几行。现在收进
       面板内的下来层：账号页常驻占位归零、列表拿回全部高度；按钮上的红点承担
       「有限流窗口在进行 / 体检有严重项」这个时间敏感信号（详情点开看）。*/
    var opsPopover = root.querySelector('#wbs-ops-popover');
    var opsBtn = root.querySelector('[data-act="ops"]');
    var opsDot = root.querySelector('#wbs-ops-dot');
    var opsFlags = { failover: false, audit: false };

    function syncOpsDot() {
      if (!opsDot) return;
      opsDot.hidden = !(opsFlags.failover || opsFlags.audit);
    }

    // 供 renderFailoverCard / renderContextAuditCard 回填（函数声明会提升，可以先用后定义）
    function setOpsFlag(name, on) {
      opsFlags[name] = !!on;
      syncOpsDot();
    }

    // 下拉层挂在 .wbs-panel 里、absolute 定位：靠面板矩形换算，右边缘对齐按钮。
    // 不用 fixed —— .wbs-panel 的 backdrop-filter 会把它降格成「相对面板」的绝对定位。
    function placeOpsPopover() {
      if (!opsPopover || opsPopover.hidden || !panel || !opsBtn) return;
      var panelBox = panel.getBoundingClientRect();
      var btnBox = opsBtn.getBoundingClientRect();
      var width = opsPopover.offsetWidth || 344;
      var left = btnBox.right - panelBox.left - width;
      left = Math.max(10, Math.min(left, Math.max(10, panelBox.width - width - 10)));
      var top = btnBox.bottom - panelBox.top + 6;
      var height = opsPopover.offsetHeight || 0;
      if (height) top = Math.min(top, Math.max(10, panelBox.height - height - 10));
      opsPopover.style.left = Math.round(left) + 'px';
      opsPopover.style.top = Math.round(top) + 'px';
    }

    function setOpsPopover(open) {
      if (!opsPopover) return;
      var hadFocus = opsPopover.contains(document.activeElement);
      opsPopover.hidden = !open;
      if (opsBtn) opsBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open) {
        if (hadFocus && opsBtn && opsBtn.focus) opsBtn.focus();
        return;
      }
      placeOpsPopover();
      // 三卡里的数字都是实时量（闲置多久 / 限流窗口 / 体检摘要），打开时拉一次最新值
      refreshIdleCard();
      refreshFailoverCard();
    }

    if (opsPopover && opsBtn) {
      applyI18n(opsPopover);
      opsBtn.addEventListener('click', function (event) {
        event.stopPropagation();
        setOpsPopover(opsPopover.hidden);
      });
      var opsCloseBtn = opsPopover.querySelector('#wbs-ops-close');
      if (opsCloseBtn) opsCloseBtn.addEventListener('click', function () { setOpsPopover(false); });
      var panelCloseBtn = root.querySelector('[data-act="close"]');
      if (panelCloseBtn) listen(panelCloseBtn, 'click', function () { setOpsPopover(false); });
      listen(document, 'pointerdown', function (event) {
        if (opsPopover.hidden) return;
        if (opsPopover.contains(event.target) || opsBtn.contains(event.target)) return;
        setOpsPopover(false);
      });
      listen(document, 'keydown', function (event) {
        if (!opsPopover.hidden && event.key === 'Escape') setOpsPopover(false);
      });
      listen(window, 'resize', placeOpsPopover);
      listen(panel, 'scroll', placeOpsPopover, true);
      registerDisposer(function () { setOpsPopover(false); });
      syncOpsDot();
    }

    /* ---- 账号自动切换卡片：主账号 + 闲置超阈值自动切回 ----
       判定与切号都在 daemon 的后台拍子里（见 §19），面板这里只做「设置 + 状态显示」：
       · 主账号走已有的 POST /api/accounts/primary（此前前端没有任何入口，顺手补上）
       · 开关/阈值走 GET|POST /api/idle-switchback
       · 状态行直接读后端算好的 idleMs，前端不自己计时（避免两个时钟对不上）*/
    var idleCard = root.querySelector('#wbs-idle-card');

    function idleMinutesText(ms) {
      var total = Math.max(0, Math.round((Number(ms) || 0) / 60000));
      if (total < 60) return total + ' 分钟';
      var hours = Math.floor(total / 60);
      return hours + ' 小时 ' + (total % 60) + ' 分钟';
    }

    // 收起状态下的单行摘要：把「主账号是谁 / 多久切回 / 现在闲置多久」压成一行。
    // ⚠️ 必须**分元素**建，不能拼成一整串 textContent：面板的 i18n 是逐位置最长匹配扫描，
    //    单节点拼串时 '主账号 面瘫君 · 已关闭' 会输出 "Primary面瘫君 · Disabled"
    //    （命中词条后还会吞掉紧随的空格）。标签走整句词条，账号名/数字放 skip 子树。
    function fillIdleSummary(summary, info) {
      if (!summary) return;
      summary.textContent = '';
      function label(text) {
        var node = document.createElement('span');
        node.textContent = text;
        summary.appendChild(node);
      }
      function data(text) {
        var node = document.createElement('span');
        node.setAttribute('data-wbs-i18n-skip', '1');
        node.textContent = text;
        summary.appendChild(node);
      }
      function sep() { summary.appendChild(document.createTextNode(' · ')); }
      function gap() { summary.appendChild(document.createTextNode(' ')); }
      var primaryLabel = info.primary ? (info.primary.nickname || info.primary.uid) : '';
      if (primaryLabel) { label('主账号'); gap(); data(primaryLabel); }
      else label('未指定主账号');
      sep();
      if (info.enabled === false) { label('已关闭'); return; }
      if (!(Number(info.minutes) > 0)) { label('未设置'); return; }
      label('闲置'); gap(); data(String(info.minutes)); gap(); label('分钟切回');
      if (info.onOtherAccount) { sep(); label('已闲置'); gap(); data(idleMinutesText(info.idleMs)); }
    }

    function renderIdleCard(data) {
      if (!idleCard) return;
      var info = data && typeof data === 'object' ? data : {};
      var primarySelect = idleCard.querySelector('#wbs-idle-primary');
      var enabledBox = idleCard.querySelector('#wbs-idle-enabled');
      var minutesInput = idleCard.querySelector('#wbs-idle-minutes');
      var note = idleCard.querySelector('#wbs-idle-note');
      var toggle = idleCard.querySelector('#wbs-idle-toggle');
      var summary = idleCard.querySelector('#wbs-idle-summary');
      var accounts = state.accounts || [];
      var primaryUid = info.primary ? String(info.primary.uid || '') : '';
      var options = ['<option value="">未指定</option>'];
      for (var i = 0; i < accounts.length; i++) {
        var account = accounts[i];
        options.push('<option value="' + escAttr(account.uid) + '"' + (String(account.uid) === primaryUid ? ' selected' : '') + '>' +
          esc(account.nickname || account.uid) + '</option>');
      }
      primarySelect.innerHTML = options.join('');
      // 折叠状态：默认收起（把版面还给账号列表），状态存在后端配置里，切号刷新页面也不会丢
      var collapsed = info.collapsed !== false;
      idleCard.classList.toggle('collapsed', collapsed);
      if (toggle) toggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      fillIdleSummary(summary, info);
      enabledBox.checked = info.enabled !== false;
      minutesInput.disabled = info.enabled === false;
      if (document.activeElement !== minutesInput) {
        minutesInput.value = String(info.minutes || (info.range && info.range.default) || 30);
      }
      var lines = [];
      var currentLabel = info.current ? (info.current.nickname || info.current.uid) : '';
      if (!primaryUid) {
        lines.push('还没指定主账号 —— 指定之后才会自动切回。');
      } else if (info.enabled === false) {
        lines.push('已关闭：不会自动切回主账号。');
      } else if (!info.onOtherAccount) {
        lines.push('当前就在主账号上，不需要切回。');
      } else {
        lines.push('当前账号：' + (currentLabel || '读不到') + '（非主账号）');
        lines.push('已闲置 ' + idleMinutesText(info.idleMs) + '，阈值 ' + info.minutes + ' 分钟');
      }
      if (info.onOtherAccount && info.busy) lines.push('有任务在跑或有切号流程在进行，先让位。');
      if (info.onOtherAccount && Number(info.blockedUntil || 0) > Date.now()) lines.push('主账号还在限流窗口内，等窗口过去再切。');
      if (primaryUid && info.primaryUsable === false) lines.push('⚠️ 主账号的备份不在账号列表里（可能已被删除）。');
      note.innerHTML = lines.join('<br>');
    }

    function refreshIdleCard() {
      if (!idleCard) return Promise.resolve(null);
      return api('/api/idle-switchback').then(function (data) {
        if (idleCard && idleCard.isConnected) renderIdleCard(data);
        return data;
      }).catch(function () { return null; });
    }

    function saveIdleCard(patch) {
      return api('/api/idle-switchback', { method: 'POST', body: JSON.stringify(patch) }).then(function (data) {
        if (data && data.ok === false) {
          if (typeof toast === 'function') toast(data.error || '保存失败', true);
          return refreshIdleCard();
        }
        renderIdleCard(data);
        return data;
      }).catch(function (error) {
        if (typeof toast === 'function') toast((error && error.message) || '保存失败', true);
        return refreshIdleCard();
      });
    }

    if (idleCard) {
      var idleToggleBtn = idleCard.querySelector('#wbs-idle-toggle');
      if (idleToggleBtn) idleToggleBtn.addEventListener('click', function () {
        var next = !idleCard.classList.contains('collapsed');
        // 先动 UI 再落盘：点开/收起要跟手；后端返回后 renderIdleCard 会以服务端状态为准再校一次
        idleCard.classList.toggle('collapsed', next);
        idleToggleBtn.setAttribute('aria-expanded', next ? 'false' : 'true');
        saveIdleCard({ collapsed: next });
      });
      idleCard.querySelector('#wbs-idle-primary').addEventListener('change', function () {
        var uid = String(this.value || '');
        api('/api/accounts/primary', { method: 'POST', body: JSON.stringify({ uid: uid }) })
          .then(function (data) {
            if (typeof toast === 'function') toast(uid ? '已设为主账号，自动化任务可据此识别主账号' : '已清除主账号设置', false);
            return refreshIdleCard();
          })
          .catch(function (error) {
            if (typeof toast === 'function') toast((error && error.message) || '设置主账号失败', true);
            return refreshIdleCard();
          });
      });
      idleCard.querySelector('#wbs-idle-enabled').addEventListener('change', function () {
        saveIdleCard({ enabled: !!this.checked });
      });
      idleCard.querySelector('#wbs-idle-minutes').addEventListener('change', function () {
        var value = Number(this.value);
        if (!isFinite(value) || value < 5 || value > 1440) {
          if (typeof toast === 'function') toast('闲置阈值需要在 5 ~ 1440 分钟之间', true);
          return refreshIdleCard();
        }
        return saveIdleCard({ minutes: Math.round(value) });
      });
    }


    /* ---- 限流时换号并续跑（F5）：把「人按的出口」摆到面板上 ----
       以前只有自动化任务里的 account.failoverContinue 步骤能触发换号续跑，没配那个任务的
       用户在限流时完全无路可走。后端 POST /api/limit-failover/manual 复用同一条核心
       （选号 / 切号 / 同步副本 / 续跑指令），这里只负责「问一句、转述结果」。
       ⚠️ 后端**立刻回 202**：切号会整页 reload，面板里这个 fetch 必被掐断，
          所以结果只能靠轮询 /api/limit-failover/status 的 manual 字段读回来。
       ⚠️ 文案一律**整句登记**、且**每行一个文本节点**：applyI18n 是「最长优先匹配」
          扫描，把短句长句拼进同一个文本节点，短词会被就地替换成中英混合。 */
    var failoverCard = root.querySelector('#wbs-failover-card');
    var failoverPollTimer = null;

    function failoverClock(ms) {
      var date = new Date(Number(ms) || 0);
      return ('0' + date.getHours()).slice(-2) + ':' + ('0' + date.getMinutes()).slice(-2);
    }

    function failoverAccountLabel(uid) {
      var list = state.accounts || [];
      for (var i = 0; i < list.length; i += 1) {
        if (String(list[i].uid) === String(uid)) return String(list[i].nickname || list[i].uid || '');
      }
      return String(uid || '');
    }

    // 后端 reason（英文码）→ 一句整句中文词条。半句不命中词典，会被短词撕开。
    function failoverReasonText(reason) {
      var key = String(reason || '');
      if (key === 'no-task-text') return '会话里没有可续跑的消息';
      if (key === 'all-blocked') return '其他账号都在限流窗口内';
      if (key === 'no-others') return '没有别的账号可以接管';
      if (key === 'all-unhealthy') return '其他账号需要先重新登录';
      if (key === 'no-usable-target') return '其他账号都无法接管';
      return '换号续跑没有成功';
    }

    // 一行「标签 + 数据」：标签是整句登记的词典词条，数据（账号名 / 时刻）放进
    // data-wbs-i18n-skip 子树。**必须分两个元素** —— applyI18n 逐个扫描文本节点，
    // 拼在一起的账号名会被词典就地替换（「账号B」→「AccountB」，数据被当文案翻了）。
    function failoverDataRow(label, data) {
      var row = document.createElement('div');
      var tag = document.createElement('span');
      tag.textContent = label;
      var value = document.createElement('span');
      value.setAttribute('data-wbs-i18n-skip', '1');
      value.textContent = data;
      row.appendChild(tag);
      row.appendChild(value);
      return row;
    }

    // 限流窗口里都有谁 / 最早什么时候能重试。状态来自后端 limit-failover-state.json，
    // 前端不自己算窗口（两个时钟会对不上）—— 只挑出还没到期的那些。
    function failoverWindowRows(status) {
      var map = (status && status.state) || {};
      var names = [];
      var earliest = 0;
      Object.keys(map).forEach(function (uid) {
        var until = Number((map[uid] || {}).blockedUntil || 0) || 0;
        if (!until || until <= Date.now()) return;
        names.push(failoverAccountLabel(uid));
        if (!earliest || until < earliest) earliest = until;
      });
      var out = [];
      if (names.length) out.push({ label: '限流窗口内：', data: names.join('、') });
      if (earliest) out.push({ label: '最早可重试：', data: failoverClock(earliest) });
      return out;
    }

    function renderFailoverCard(status) {
      if (!failoverCard) return;
      var info = status && typeof status === 'object' ? status : {};
      var manual = info.manual && typeof info.manual === 'object' ? info.manual : null;
      var autoOn = !!(info.task && info.task.enabled);
      var running = !!(info.inFlight || (manual && manual.running));
      var summary = failoverCard.querySelector('#wbs-failover-summary');
      var note = failoverCard.querySelector('#wbs-failover-note');
      var statusNode = failoverCard.querySelector('#wbs-failover-status');
      var goBtn = failoverCard.querySelector('#wbs-failover-go');
      if (summary) summary.textContent = autoOn ? '自动接管' : '仅手动';
      var rows = [autoOn
        ? '检测到限流横幅会自动换号并接着做。'
        : '没有启用中的限流续跑任务：只能手动点按钮换号。'];
      var dataRows = failoverWindowRows(info);
      setOpsFlag('failover', running || dataRows.length > 0);
      var statusText = '';
      if (running) statusText = '正在换号续跑…';
      else if (manual) {
        statusText = manual.ok ? '上次换号续跑成功' : '上次换号续跑失败';
        if (manual.ok !== true) rows.push(failoverReasonText(manual.reason));
      }
      if (note) {
        note.innerHTML = '';
        var i;
        for (i = 0; i < rows.length; i += 1) {
          var row = document.createElement('div');
          row.textContent = rows[i];
          note.appendChild(row);
        }
        // 数据行单独建：标签走词典，账号名 / 时刻走 i18n-skip
        for (i = 0; i < dataRows.length; i += 1) {
          note.appendChild(failoverDataRow(dataRows[i].label, dataRows[i].data));
        }
      }
      if (statusNode) statusNode.textContent = statusText;
      var autoSw = failoverCard.querySelector('#wbs-failover-auto');
      if (autoSw) autoSw.checked = autoOn;
      if (goBtn) {
        goBtn.disabled = running;
        goBtn.setAttribute('aria-busy', running ? 'true' : 'false');
      }
      // 统一补一次翻译：卡片里的文案（说明 / 状态 / 数据行标签）都是整句词条，
      // 账号名与时刻所在的 span 带 data-wbs-i18n-skip（词典不碰）。每次重绘后都要补，
      // 否则换语言前建的卡片会一直是中文。
      applyI18n(failoverCard);
    }

    function refreshFailoverCard() {
      if (!failoverCard) return Promise.resolve(null);
      return api('/api/limit-failover/status').then(function (data) {
        if (failoverCard && failoverCard.isConnected) renderFailoverCard(data);
        // 换号在飞时要一直盯着。切号会整页 reload / 面板重建，所以轮询只在
        // 「卡片还在 DOM 里」时接着排；重建后由 refreshIdleCard 那条路重新拉起来。
        if (failoverPollTimer) clearTimeout(failoverPollTimer);
        if (failoverCard && failoverCard.isConnected && data && (data.inFlight || (data.manual && data.manual.running))) {
          failoverPollTimer = setTimeout(function () { refreshFailoverCard(); }, 3000);
        }
        return data;
      }).catch(function () { return null; });
    }

    if (failoverCard) {
      // 先翻一次：说明行要等 /api/limit-failover/status 回来才有内容，但标题与按钮是静态的。
      applyI18n(failoverCard);
      var failoverAutoSw = failoverCard.querySelector('#wbs-failover-auto');
      if (failoverAutoSw) failoverAutoSw.addEventListener('change', function () {
        var sw = this, next = !!sw.checked;
        sw.disabled = true;
        api('/api/automations/bulk', { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ids: ['mu0mg334-rate-limit-auto-switch'], action: next ? 'enable' : 'disable' }) })
          .then(function () {
            toast(next ? '已开启：被限流时自动切号续跑' : '已关闭：被限流时自动切号续跑', false, root);
            return refreshFailoverCard();
          })
          .catch(function (e) { sw.checked = !next; toast((e && e.message) || '设置失败', true, root); })
          .finally(function () { sw.disabled = false; });
      });
      var failoverGoBtn = failoverCard.querySelector('#wbs-failover-go');
      if (failoverGoBtn) failoverGoBtn.addEventListener('click', function () {
        failoverGoBtn.disabled = true;
        api('/api/limit-failover/manual', { method: 'POST', body: JSON.stringify({}) })
          .then(function (data) {
            if (typeof toast === 'function') {
              toast(data && data.skipped
                ? String((data && data.reason) || '已有一次换号续跑正在进行')
                : '已开始换号并续跑，结果会写进桌面日志', false);
            }
            return refreshFailoverCard();
          })
          .catch(function (error) {
            if (typeof toast === 'function') toast((error && error.message) || '发起换号续跑失败', true);
            return refreshFailoverCard();
          });
      });
    }


    /* ---------------- 上下文体检（省 token 吸纳） ----------------
       为什么要这张卡：/api/token-stats 只回答「花了多少」，这张卡回答「花在哪、怎么省」。
       ⚠️ 后端的 finding 文案是**数据**（中文，随机器状态变），一律塞进 data-wbs-i18n-skip
          子树 —— 否则会被词典的短词条就地撕成中英混合。
       ⚠️ 卡片**不自动拉取**：体检要扫全部会话文件，面板一打开就跑纯属浪费，由用户点按钮触发。 */
    var caCard = root.querySelector('#wbs-ca-card');
    var caData = null;
    var caExpanded = false;

    // 后端生成的 findings 是**数据**（中文、随机器状态变）⇒ 文本整块标 skip；
    // 但**按钮文案是前端固定词**，必须留在 skip 子树之外，否则英文模式下翻不了。
    // fix.kind 三态：auto=一键执行 / paste=复制指令粘给 AI / manual=只有建议文本。
    function caFindingRows(findings, limit) {
      var box = document.createElement('div');
      findings.slice(0, limit).forEach(function (f) {
        var item = document.createElement('div');
        item.className = 'wbs-ca-item';

        var head = document.createElement('div');
        head.className = 'wbs-ca-item-head';
        var dot = document.createElement('span');
        dot.className = 'wbs-ca-dot ' + (f.severity === 'crit' ? 'wbs-ca-dot-crit' : 'wbs-ca-dot-warn');
        var title = document.createElement('span');
        title.className = 'wbs-ca-item-title';
        title.setAttribute('data-wbs-i18n-skip', '1');
        title.textContent = String(f.title || '');
        head.appendChild(dot);
        head.appendChild(title);
        item.appendChild(head);

        if (f.detail) {
          var detail = document.createElement('div');
          detail.className = 'wbs-ca-item-detail';
          detail.setAttribute('data-wbs-i18n-skip', '1');
          detail.textContent = String(f.detail);
          item.appendChild(detail);
        }
        if (f.action) {
          // 标签走词典、正文是数据 —— 必须分成两个元素（扫描器会把整串撕成中英混合）
          var act = document.createElement('div');
          act.className = 'wbs-ca-item-action';
          var actLabel = document.createElement('span');
          actLabel.textContent = '处理建议：';
          var actText = document.createElement('span');
          actText.setAttribute('data-wbs-i18n-skip', '1');
          actText.textContent = String(f.action);
          act.appendChild(actLabel);
          act.appendChild(actText);
          item.appendChild(act);
        }

        var fix = f.fix;
        if (fix && (fix.kind === 'auto' || fix.kind === 'paste')) {
          var bar = document.createElement('div');
          bar.className = 'wbs-ca-item-fix';
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'wbs-ca-fix ' + (fix.kind === 'auto' ? 'wbs-ca-fix-auto' : 'wbs-ca-fix-paste');
          btn.textContent = fix.kind === 'auto' ? '一键清理' : '复制指令';
          if (fix.kind === 'auto') btn.addEventListener('click', function () { runContextFix(f, btn); });
          else btn.addEventListener('click', function () { copyFixPrompt(f.fix, btn); });
          bar.appendChild(btn);
          item.appendChild(bar);
        }
        box.appendChild(item);
      });
      return box;
    }

    // auto 类：直接调路由落地。前端**只传 fixId**，路径由后端算（避免面板成为任意路径移动的入口）。
    function runContextFix(finding, btn) {
      var fix = (finding && finding.fix) || {};
      if (!fix.fixId || btn.disabled) return;
      btn.disabled = true;
      btn.textContent = '处理中…';
      applyI18n(caCard);
      api('/api/context-audit/fix', { method: 'POST', body: JSON.stringify({ fixId: fix.fixId, dryRun: false }) })
        .then(function (result) {
          btn.disabled = false;
          btn.textContent = '已清理';
          if (typeof toast === 'function') {
            toast('已清理 ' + Number((result && result.moved) || 0) + ' 个旧版本目录（移到备份目录，可随时移回）', false);
          }
          return loadContextAuditCard();
        })
        .catch(function (error) {
          btn.disabled = false;
          btn.textContent = '一键清理';
          if (typeof toast === 'function') toast((error && error.message) || '清理失败', true);
        });
    }

    // paste 类：把 prompt 复制走 —— 老叶拿到直接粘给我就能执行，不用自己组织语言。
    function copyFixPrompt(fix, btn) {
      var text = String((fix && fix.prompt) || '');
      if (!text) return;
      function done() {
        btn.textContent = '已复制';
        applyI18n(caCard);
        setTimeout(function () { btn.textContent = '复制指令'; applyI18n(caCard); }, 1600);
      }
      function fallback() {
        // 剪贴板 API 在非安全上下文 / 无权限时不可用，退化成 textarea + execCommand
        try {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
          done();
        } catch (_) {
          if (typeof toast === 'function') toast('复制失败，请手动选中文本', true);
        }
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(done).catch(fallback);
        } else fallback();
      } catch (_) { fallback(); }
    }

    function renderContextAuditCard(data) {
      if (!caCard) return;
      caData = data || null;
      var summary = caCard.querySelector('#wbs-ca-summary');
      var note = caCard.querySelector('#wbs-ca-note');
      var status = caCard.querySelector('#wbs-ca-status');
      var moreBtn = caCard.querySelector('#wbs-ca-more');
      var goBtn = caCard.querySelector('#wbs-ca-go');
      var findings = (caData && caData.findings) || [];
      var counts = (caData && caData.counts) || { crit: 0, warn: 0 };
      setOpsFlag('audit', Number(counts.crit || 0) > 0);
      if (summary) {
        summary.textContent = '';
        if (caData) {
          // 标签走整句词条，数字是数据 —— 必须分元素（applyI18n 是逐位置最长匹配扫描）
          var label = document.createElement('span');
          label.textContent = '严重 / 警告：';
          var value = document.createElement('span');
          value.setAttribute('data-wbs-i18n-skip', '1');
          value.textContent = Number(counts.crit || 0) + ' / ' + Number(counts.warn || 0);
          summary.appendChild(label);
          summary.appendChild(value);
        } else {
          // 空态：折叠头是这一行唯一可见的信息，留空等于把「这里还没跑过」藏起来
          var empty = document.createElement('span');
          empty.textContent = '未体检';
          summary.appendChild(empty);
        }
      }
      if (note) {
        note.innerHTML = '';
        var row = document.createElement('div');
        if (!caData) row.textContent = '检查记忆、技能与会话的 token 占用';
        else {
          var scope = caData.memory && caData.memory.scope;
          row.textContent = scope ? scope.note : '';
          if (!findings.length) row.textContent += scope && scope.partial ? '已检查范围内未发现问题。' : '没有发现问题';
        }
        if (row.textContent) note.appendChild(row);
        if (findings.length) note.appendChild(caFindingRows(findings, caExpanded ? findings.length : 3));
      }
      if (moreBtn) {
        moreBtn.hidden = findings.length <= 3;
        moreBtn.textContent = caExpanded ? '收起详情' : '查看详情';
      }
      if (status) status.textContent = '';
      if (goBtn) goBtn.disabled = false;
      applyI18n(caCard);
    }

    function loadContextAuditCard() {
      if (!caCard) return Promise.resolve(null);
      var status = caCard.querySelector('#wbs-ca-status');
      var goBtn = caCard.querySelector('#wbs-ca-go');
      if (status) status.textContent = '体检中…';
      if (goBtn) goBtn.disabled = true;
      applyI18n(caCard);
      return api('/api/context-audit?days=7').then(function (data) {
        if (caCard && caCard.isConnected) renderContextAuditCard(data);
        return data;
      }).catch(function () {
        if (goBtn) goBtn.disabled = false;
        if (status) status.textContent = '';
        return null;
      });
    }

    if (caCard) {
      applyI18n(caCard);
      renderContextAuditCard(null);
      var caMoreBtn = caCard.querySelector('#wbs-ca-more');
      if (caMoreBtn) caMoreBtn.addEventListener('click', function () {
        caExpanded = !caExpanded;
        renderContextAuditCard(caData);
      });
      // 先选择来源，确认草稿后才写剪贴板。切换来源需要重新打开，避免覆盖编辑中的草稿。
      async function openHandoff() {
        if (!panel || panel.querySelector('#wbs-handoff-preview')) return;
        var mask = document.createElement('div');
        mask.id = 'wbs-handoff-preview';
        mask.className = 'wbs-panel-modal-mask';
        mask.innerHTML = '<div class="wbs-login-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-handoff-title">' +
          '<div class="wbs-login-modal-title" id="wbs-handoff-title">AI 工作交接</div>' +
          '<div class="wbs-login-body"><label for="wbs-handoff-source">来源会话</label>' +
          '<select id="wbs-handoff-source" disabled data-wbs-i18n-skip="1"></select>' +
          '<div data-model-row hidden><label for="wbs-handoff-model">交接模型</label>' +
          '<select id="wbs-handoff-model" data-model-select disabled data-wbs-i18n-skip="1"></select></div>' +
          '<div class="wbs-handoff-guide" data-model-guide hidden><span>尚未配置自定义模型。请先在「词元」中添加模型，再回来生成交接草稿。</span>' +
          '<button class="wbs-modal-btn" type="button" data-goto-token>前往「词元」</button></div>' +
          '<label data-scope><input type="checkbox"> 附带共享项目记忆与日档摘录（可能包含其他任务）</label>' +
          '<div role="status" id="wbs-handoff-status">正在读取当前账号的会话与模型…</div>' +
          '<div data-sources data-wbs-i18n-skip="1" hidden></div>' +
          '<textarea data-wbs-i18n-skip="1" hidden spellcheck="false" aria-labelledby="wbs-handoff-title" aria-describedby="wbs-handoff-status" rows="15"></textarea></div>' +
          '<div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" data-close>关闭</button>' +
          '<button class="wbs-modal-btn" type="button" hidden data-select>全选</button>' +
          '<button class="wbs-modal-btn wbs-modal-ok" type="button" disabled data-generate>预览材料</button><button class="wbs-modal-btn" type="button" hidden data-back>重新选择</button><button class="wbs-modal-btn wbs-modal-ok" type="button" hidden data-send>确认发送给 AI</button>' +
          '<button class="wbs-modal-btn wbs-modal-ok" type="button" hidden data-copy>复制全文</button></div></div>';
        var source = mask.querySelector('select');
        var model = mask.querySelector('[data-model-select]');
        var modelRow = mask.querySelector('[data-model-row]');
        var modelGuide = mask.querySelector('[data-model-guide]');
        var scope = mask.querySelector('[data-scope]');
        var project = mask.querySelector('input');
        var field = mask.querySelector('textarea');
        var generate = mask.querySelector('[data-generate]');
        var copy = mask.querySelector('[data-copy]');
        var select = mask.querySelector('[data-select]');
        var status = mask.querySelector('[role=status]');
        var closeBtn = mask.querySelector('[data-close]');
        function note(message) { status.textContent = message; applyI18n(status); }
        function selectAll() { field.focus(); field.select(); }
        function close() {
          release(false);
          mask.remove();
          var entry = document.querySelector('[data-mem-handoff]');
          if (entry && entry.focus) entry.focus({ preventScroll: true });
        }
        closeBtn.addEventListener('click', close);
        select.addEventListener('click', selectAll);
        mask.querySelector('[data-goto-token]').addEventListener('click', function () {
          close();
          if (typeof switchTab === 'function') switchTab('token');
          var tokenTab = panel.querySelector('.wbs-tab[data-tab="token"]');
          if (tokenTab && tokenTab.focus) tokenTab.focus({ preventScroll: true });
        });
        var send = mask.querySelector('[data-send]');
        var back = mask.querySelector('[data-back]');
        var sources = mask.querySelector('[data-sources]');
        var preview = null;
        function resetPreview() {
          preview = null;
          field.value = '';
          field.hidden = send.hidden = back.hidden = sources.hidden = modelRow.hidden = true;
          generate.hidden = source.disabled = model.disabled = project.disabled = false;
          generate.disabled = !(source.value && model.value);
          note('请选择来源与模型。预览不发送，确认后仅将材料发送给所选自定义模型。');
        }
        back.addEventListener('click', function () { resetPreview(); source.focus(); });
        source.addEventListener('change', function () { generate.disabled = !(source.value && model.value); });
        model.addEventListener('change', function () { generate.disabled = !(source.value && model.value); });
        generate.addEventListener('click', async function () {
          if (!source.value || !model.value || generate.disabled || preview) return;
          source.disabled = model.disabled = project.disabled = generate.disabled = true;
          note('正在读取本地材料…');
          try {
            var data = await api('/api/handoff?sid=' + encodeURIComponent(source.value)
              + '&model=' + encodeURIComponent(model.value)
              + (project.checked ? '&project=1' : ''));
            if (!mask.isConnected) return;
            if (!data.previewId || !data.material || !data.model || !data.origin || !data.sources) throw new Error('无法预览，请检查后台版本。');
            preview = {previewId:data.previewId, sid:source.value, model:model.value, confirm:true};
            var counts = data.sources;
            sources.textContent = data.model + ' · ' + data.origin + ' · 消息摘录 ' + counts.messages + ' · 有效事实 ' + counts.facts + ' · 项目参考 ' + counts.project;
            field.value = data.material;
            field.readOnly = generate.hidden = true;
            send.disabled = back.disabled = send.hidden = back.hidden = sources.hidden = field.hidden = false;
            note('以下抽样材料将发送给上方模型，可能经过网关转发至外部服务并产生费用。请核对敏感信息，预览 5 分钟内有效。');
            field.focus(); field.setSelectionRange(0, 0);
          } catch (error) {
            if (!mask.isConnected) return;
            resetPreview(); note((error && error.message) || '预览失败，请重试。');
          }
        });
        send.addEventListener('click', async function () {
          if (!preview || send.disabled || source.value !== preview.sid || model.value !== preview.model) return;
          send.disabled = back.disabled = true;
          note('AI 正在生成交接草稿，关闭窗口不会撤回已发送的材料。');
          try {
            var result = await api('/api/handoff/generate', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(preview)});
            if (!mask.isConnected) return;
            if (!result || typeof result.markdown !== 'string' || !result.markdown.trim()) throw new Error('没有拿到交接摘要');
            preview = null;
            send.hidden = back.hidden = true;
            field.readOnly = false;
            field.value = result.markdown;
            generate.hidden = scope.hidden = modelRow.hidden = true;
            field.hidden = copy.hidden = select.hidden = false;
            note('AI 草稿可编辑。复制前请核实内容及敏感信息。');
            applyI18n(sources);
            field.focus();
            field.setSelectionRange(0, 0);
          } catch (error) {
            if (!mask.isConnected) return;
            resetPreview();
            note((error && error.message) || '生成交接摘要失败');
          }
        });
        field.addEventListener('input', function () {
          copy.disabled = !field.value.trim();
          note('已编辑，复制后可粘贴到新会话。');
        });
        copy.addEventListener('click', async function () {
          if (copy.disabled || !field.value.trim()) return;
          copy.disabled = field.readOnly = true;
          try {
            await copyPlainText(field.value);
            if (mask.isConnected) note('交接摘要已复制，粘到新会话开头即可');
          } catch (_) {
            if (mask.isConnected) {
              note('复制失败。请按 ⌘C 或 Ctrl+C 手动复制。');
              selectAll();
            }
          } finally { copy.disabled = field.readOnly = false; }
        });
        panel.appendChild(mask);
        var release = bindPanelLayer(mask, closeBtn, close);
        try {
          var data = await api('/api/handoff');
          if (!mask.isConnected) return;
          if (!data || !Array.isArray(data.sessions) || !data.sessions.length) {
            note('当前账号没有可交接的会话。'); return;
          }
          data.sessions.forEach(function (row) {
            var option = document.createElement('option');
            option.value = row.id;
            option.textContent = [row.title, row.workspace, row.at ? new Date(Number(row.at)).toLocaleString() : '', row.id.slice(0, 8)].filter(Boolean).join(' · ');
            source.appendChild(option);
          });
          source.disabled = false;
          source.selectedIndex = -1;
          if (!Array.isArray(data.models) || !data.models.length) {
            modelGuide.hidden = false;
            generate.disabled = true;
            note('尚未配置自定义模型，请先在「词元」添加。');
          } else {
            data.models.forEach(function (row) {
              var option = document.createElement('option');
              option.value = row.id;
              option.textContent = [row.label, row.origin].filter(Boolean).join(' · ');
              model.appendChild(option);
            });
            modelRow.hidden = false;
            model.disabled = false;
            model.value = data.models[0].id;
            note('请选择来源与模型。预览不发送，确认后仅将材料发送给所选自定义模型。');
          }
          source.focus();
        } catch (error) {
          if (mask.isConnected) note((error && error.message) || '读取会话失败，请重新打开。');
        }
      }
      try { window.__wbsOpenHandoff = openHandoff; } catch (_) {}
      async function openInheritance() {
        if (!panel || panel.querySelector('#wbs-inherit-modal')) return;
        var mask = document.createElement('div');
        mask.id = 'wbs-inherit-modal';
        mask.className = 'wbs-panel-modal-mask';
        mask.innerHTML = '<div class="wbs-login-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-inherit-title">' +
          '<div class="wbs-login-modal-title" id="wbs-inherit-title">记忆继承与跨账号互通</div>' +
          '<div class="wbs-login-body">' +
          '<div class="wbs-inherit-note">默认开启全局互通：所有账号共用同一份记忆检索范围。可随时关闭恢复按账号隔离，或只在关闭后按源账号单独授权。</div>' +
          '<section class="wbs-inherit-card">' +
          '<div class="wbs-inherit-card-head"><div><div class="wbs-inherit-card-title">全局互通（懒人模式）</div>' +
          '<div class="wbs-inherit-card-sub" data-global></div></div>' +
          '<button class="wbs-modal-btn" type="button" data-global-toggle>关闭全局互通</button></div>' +
          '<div class="wbs-inherit-inline"><label for="wbs-inherit-global-ttl">开启后有效期</label>' +
          '<select id="wbs-inherit-global-ttl"><option value="0">长期有效</option><option value="604800000">7 天</option><option value="2592000000">30 天</option></select></div>' +
          '</section>' +
          '<section class="wbs-inherit-card">' +
          '<div class="wbs-inherit-card-head"><div><div class="wbs-inherit-card-title">按源账号授权</div>' +
          '<div class="wbs-inherit-card-sub" data-grants-hint>全局互通关闭时生效，只继承列出的源账号会话记忆。</div></div></div>' +
          '<div class="wbs-inherit-list" data-grants data-wbs-i18n-skip="1"></div>' +
          '<div class="wbs-inherit-inline"><label for="wbs-inherit-source">源账号</label>' +
          '<select id="wbs-inherit-source" disabled data-wbs-i18n-skip="1"></select>' +
          '<label for="wbs-inherit-ttl">授权期限</label>' +
          '<select id="wbs-inherit-ttl" data-wbs-i18n-skip="1"><option value="604800000">7 天</option><option value="2592000000">30 天</option><option value="0">长期有效</option></select>' +
          '<button class="wbs-modal-btn wbs-modal-ok" type="button" disabled data-add>添加授权</button></div>' +
          '</section>' +
          '<div class="wbs-inherit-status" role="status" id="wbs-inherit-status"></div></div>' +
          '<div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" data-close>关闭</button></div></div>';
        var source = mask.querySelector('#wbs-inherit-source');
        var ttl = mask.querySelector('#wbs-inherit-ttl');
        var globalTtl = mask.querySelector('#wbs-inherit-global-ttl');
        var globalState = mask.querySelector('[data-global]');
        var globalToggle = mask.querySelector('[data-global-toggle]');
        var grantsHint = mask.querySelector('[data-grants-hint]');
        var grants = mask.querySelector('[data-grants]');
        var add = mask.querySelector('[data-add]');
        var status = mask.querySelector('[role=status]');
        var closeBtn = mask.querySelector('[data-close]');
        var globalOn = false;
        var accountNames = {};
        function note(msg) { status.textContent = msg; applyI18n(status); }
        function close() {
          release(false); mask.remove();
          var entry = document.querySelector('[data-mem-inherit]');
          if (entry && entry.focus) entry.focus({ preventScroll: true });
        }
        closeBtn.addEventListener('click', close);
        function fmtDate(ms) {
          try { return new Date(Number(ms)).toLocaleDateString(); } catch (_) { return ''; }
        }
        function paintGlobal(g) {
          globalOn = !!(g && g.enabled);
          globalState.textContent = globalOn
            ? (g.expiresAt ? '已开启 · 至 ' + fmtDate(g.expiresAt) : '已开启 · 长期有效')
            : '已关闭 · 当前按账号隔离';
          applyI18n(globalState);
          globalToggle.textContent = globalOn ? '关闭全局互通' : '开启全局互通';
          applyI18n(globalToggle);
          globalToggle.disabled = false;
          globalTtl.disabled = globalOn;
          grantsHint.textContent = globalOn
            ? '全局互通已开启，以下单独授权暂不生效；关闭全局互通后按此列表生效。'
            : '当前按源账号单独授权，只继承列出的源账号会话记忆。';
          applyI18n(grantsHint);
        }
        globalToggle.addEventListener('click', async function () {
          globalToggle.disabled = true;
          try {
            var body = globalOn
              ? { action: 'global', enabled: false }
              : { action: 'global', enabled: true, ttlMs: Number(globalTtl.value) };
            var r = await api('/api/memory-inheritance', {
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
            });
            if (globalOn) note('已关闭全局互通，恢复按账号隔离。');
            else note(Number(globalTtl.value) === 0 ? '已开启全局互通（长期有效）。' : '已开启全局互通，到期后自动恢复隔离。');
            if (r && r.global !== undefined) paintGlobal(r.global);
            else await refresh();
          } catch (e) { globalToggle.disabled = false; note((e && e.message) || '操作失败。'); }
        });
        function accountLabel(uid) {
          var name = accountNames[String(uid || '')];
          return name || String(uid || '').slice(0, 8);
        }
        async function refresh() {
          var data = await api('/api/memory-inheritance');
          var acc = await api('/api/accounts');
          if (!mask.isConnected) return;
          accountNames = {};
          var accounts = Array.isArray(acc.accounts) ? acc.accounts : (Array.isArray(acc) ? acc : []);
          accounts.forEach(function (a) {
            if (a && a.uid) accountNames[String(a.uid)] = String(a.nickname || a.name || '');
          });
          paintGlobal(data.global);
          grants.innerHTML = '';
          var list = data.grants || [];
          if (!list.length) {
            var empty = document.createElement('div');
            empty.className = 'wbs-inherit-empty';
            empty.textContent = '暂无按源账号授权。';
            applyI18n(empty);
            grants.appendChild(empty);
          } else {
            list.forEach(function (g) {
              var rowEl = document.createElement('div');
              rowEl.className = 'wbs-inherit-row';
              var label = document.createElement('span');
              label.textContent = accountLabel(g.sourceUid) + ' · ' + (g.sourceSids || []).length + ' 个会话 · ' +
                (g.expiresAt ? fmtDate(g.expiresAt) + ' 到期' : '长期有效');
              var btn = document.createElement('button');
              btn.type = 'button'; btn.className = 'wbs-modal-btn'; btn.textContent = '撤销';
              applyI18n(btn);
              btn.addEventListener('click', async function () {
                btn.disabled = true;
                try {
                  await api('/api/memory-inheritance', { method:'POST', headers:{'Content-Type':'application/json'},
                    body: JSON.stringify({ action:'revoke', id:g.id }) });
                  note('已撤销授权。'); await refresh();
                } catch (e) { btn.disabled = false; note((e && e.message) || '撤销失败。'); }
              });
              rowEl.appendChild(label); rowEl.appendChild(btn); grants.appendChild(rowEl);
            });
          }
          source.innerHTML = '';
          accounts.forEach(function (a) {
            if (String(a.uid || '') === data.currentUid) return;
            var opt = document.createElement('option');
            opt.value = a.uid;
            opt.textContent = [a.nickname || a.name || '', String(a.uid || '').slice(0, 8)].filter(Boolean).join(' · ');
            source.appendChild(opt);
          });
          source.disabled = !source.children.length;
          add.disabled = !source.value;
        }
        source.addEventListener('change', function () { add.disabled = !source.value; });
        add.addEventListener('click', async function () {
          if (!source.value || add.disabled) return;
          add.disabled = true;
          try {
            await api('/api/memory-inheritance', { method:'POST', headers:{'Content-Type':'application/json'},
              body: JSON.stringify({ sourceUid: source.value, ttlMs: Number(ttl.value) }) });
            note('已添加授权。'); await refresh();
          } catch (e) { note((e && e.message) || '添加失败。'); add.disabled = false; }
        });
        panel.appendChild(mask);
        var release = bindPanelLayer(mask, closeBtn, close);
        try { await refresh(); } catch (e) { if (mask.isConnected) note((e && e.message) || '读取授权失败。'); }
      }
      try { window.__wbsOpenMemoryInheritance = openInheritance; } catch (_) {}
      var caGoBtn = caCard.querySelector('#wbs-ca-go');
      if (caGoBtn) caGoBtn.addEventListener('click', function () { loadContextAuditCard(); });
    }

    function openAccountOrderModal() {
      var existing = root.querySelector('#wbs-account-order-mask');
      if (existing) return;
      var previousFocus = document.activeElement;
      var mask = el('div', 'wbs-modal-mask wbs-modal-mask-panel');
      mask.id = 'wbs-account-order-mask';
      var mode = state.accountOrder && state.accountOrder.mode === 'fixed' ? 'fixed' : 'expiry';
      var ordered = state.accounts.slice().sort(function (a, b) {
        var left = Number(a.sort) > 0 ? Number(a.sort) : Infinity;
        var right = Number(b.sort) > 0 ? Number(b.sort) : Infinity;
        return left === right ? 0 : left - right;
      });
      mask.innerHTML = '<div class="wbs-modal wbs-account-order-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-account-order-title">' +
        '<div class="wbs-modal-title" id="wbs-account-order-title">账号设置</div>' +
        '<div class="wbs-account-settings-section">排序方式</div>' +
        '<div class="wbs-account-order-modes"><label><input type="radio" name="wbs-account-order" value="expiry">按积分临近时间</label>' +
        '<label><input type="radio" name="wbs-account-order" value="fixed">固定顺序</label></div>' +
        '<div data-fixed-order>' +
        '<div class="wbs-account-order-list" role="list" aria-label="固定账号顺序"></div></div>' +
        '<label class="wbs-account-settings-toggle"><span>积分不足时的账号切换建议</span><span class="wbs-switch"><input type="checkbox" data-rotation-reminder><span class="wbs-switch-slider"></span></span></label>' +
        '<div class="wbs-password-error" role="alert"></div><div class="wbs-modal-actions">' +
        '<button class="wbs-modal-btn" type="button" data-order-cancel>取消</button>' +
        '<button class="wbs-modal-btn wbs-modal-ok" type="button" data-order-save>保存</button></div></div>';
      panel.appendChild(mask);
      var list = mask.querySelector('.wbs-account-order-list');
      mask.querySelector('[data-rotation-reminder]').checked = rotationReminderEnabled();
      var busy = false, dragged = null;
      function close() {
        if (busy) return;
        mask.remove();
        if (previousFocus && previousFocus.isConnected) previousFocus.focus();
      }
      function drawRows() {
        list.innerHTML = ordered.map(function (a, index) {
          var name = a.nickname || '未命名';
          return '<div class="wbs-account-order-row" draggable="true" role="listitem" data-order-index="' + index + '">' +
            '<button type="button" class="wbs-acct-eye" data-order-handle title="拖拽排序，或按上下方向键调整" aria-label="调整账号顺序">' +
            '<svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor" aria-hidden="true"><path d="M3 2h2v2H3zm6 0h2v2H9zM3 7h2v2H3zm6 0h2v2H9zM3 12h2v2H3zm6 0h2v2H9z"/></svg></button>' +
            '<span data-wbs-i18n-skip>' + esc(name) + '</span></div>';
        }).join('') || '<div class="wbs-empty">暂无账号</div>';
      }
      function move(from, to) {
        if (busy || from === to || from < 0 || to < 0 || to >= ordered.length) return;
        ordered.splice(to, 0, ordered.splice(from, 1)[0]);
        drawRows();
        list.querySelector('[data-order-index="' + to + '"] button').focus();
      }
      function syncMode() {
        mask.querySelectorAll('input[name="wbs-account-order"]').forEach(function (radio) { radio.checked = radio.value === mode; });
        mask.querySelector('[data-fixed-order]').hidden = mode !== 'fixed';
      }
      mask.addEventListener('change', function (event) {
        if (!busy && event.target.name === 'wbs-account-order') { mode = event.target.value; syncMode(); }
      });
      list.addEventListener('dragstart', function (event) {
        var row = event.target.closest('[data-order-index]');
        if (busy || !row) { event.preventDefault(); return; }
        dragged = Number(row.dataset.orderIndex);
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', String(dragged));
        row.classList.add('dragging');
      });
      list.addEventListener('dragover', function (event) {
        if (dragged === null || busy) return;
        event.preventDefault(); event.dataTransfer.dropEffect = 'move';
        list.querySelectorAll('.drop-target').forEach(function (row) { row.classList.remove('drop-target'); });
        var row = event.target.closest('[data-order-index]');
        if (row) row.classList.add('drop-target');
      });
      list.addEventListener('drop', function (event) {
        event.preventDefault();
        var row = event.target.closest('[data-order-index]');
        if (row && dragged !== null) move(dragged, Number(row.dataset.orderIndex));
        dragged = null;
      });
      list.addEventListener('dragend', function () {
        dragged = null;
        list.querySelectorAll('.dragging,.drop-target').forEach(function (row) { row.classList.remove('dragging', 'drop-target'); });
      });
      mask.addEventListener('keydown', function (event) {
        event.stopPropagation();
        if (event.key === 'Escape') { event.preventDefault(); close(); }
        var row = event.target.closest('[data-order-index]');
        if (row && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
          event.preventDefault();
          var from = Number(row.dataset.orderIndex);
          move(from, from + (event.key === 'ArrowUp' ? -1 : 1));
        }
        if (event.key === 'Tab') {
          var focusable = Array.from(mask.querySelectorAll('button,input')).filter(function (node) { return !node.disabled && node.getClientRects().length; });
          var first = focusable[0], last = focusable[focusable.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      });
      ['click','dblclick','pointerdown','pointerup','mousedown','mouseup','keyup','keypress','wheel','touchstart','touchmove'].forEach(function (type) {
        mask.addEventListener(type, function (event) { event.stopPropagation(); });
      });
      mask.addEventListener('click', function (event) { if (event.target === mask) close(); });
      mask.querySelector('[data-order-cancel]').addEventListener('click', close);
      mask.querySelector('[data-order-save]').addEventListener('click', function () {
        if (busy) return;
        var reminder = mask.querySelector('[data-rotation-reminder]').checked;
        busy = true;
        mask.querySelectorAll('button,input').forEach(function (node) { node.disabled = true; });
        mask.querySelector('[data-order-save]').textContent = '保存中…';
        api('/api/accounts/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: mode, uids: ordered.map(function (a) { return a.uid; }) }) })
          .then(function (result) {
            state.accountOrder = result.accountOrder;
            var ranks = new Map(); ordered.forEach(function (a, index) { ranks.set(a.uid, index + 1); });
            state.accounts.forEach(function (a) { a.sort = ranks.get(a.uid) || 0; });
            try { localStorage.setItem(rotationReminderKey, reminder ? '1' : '0'); } catch (_) {}
            if (!reminder) closeRotationNotice();
            sortAccountsByCreditExpiry(); reorderAccountCards();
            busy = false; close();
          }).catch(function (error) {
            busy = false;
            mask.querySelectorAll('button,input').forEach(function (node) { node.disabled = false; });
            mask.querySelector('[data-order-save]').textContent = '保存';
            mask.querySelector('[role="alert"]').textContent = error.message || '保存排序失败';
          });
      });
      drawRows(); syncMode();
      mask.querySelector('input:checked').focus();
    }

    function setupCreditSummary() {
      var button = accountsPane.querySelector('[data-act="credit-summary"]');
      var popup = el('div', 'wbs-credit-summary-popover');
      popup.id = 'wbs-credit-summary-popover';
      popup.setAttribute('role', 'region'); popup.setAttribute('aria-label', '按剩余天数汇总积分');
      popup.hidden = true;
      button.setAttribute('aria-controls', popup.id);
      mountPersistentOverlay(popup);
      var hideTimer;
      var creditOwnerAnchor = null;
      function hide() {
        clearTimeout(hideTimer);
        if (creditOwnerAnchor) { hideStatusPopover(creditOwnerAnchor); creditOwnerAnchor = null; }
        popup.hidden = true; button.setAttribute('aria-expanded', 'false');
      }
      function deferHide() { clearTimeout(hideTimer); hideTimer = setBuildTimeout(hide, 160); }
      function show() {
        clearTimeout(hideTimer);
        var summary = summarizeCreditDays(state.accounts, Date.now());
        var max = Math.max.apply(null, summary.rows.map(function (row) { return row.credits; }).concat([1]));
        popup.innerHTML = '<div class="wbs-credit-summary-head"><strong>积分到期分布</strong><span>剩余天数 · 积分</span></div>' +
          '<div class="wbs-credit-summary-chart">' + (summary.rows.map(function (row) {
            var label = row.days === 0 ? '已到期' : row.days + ' 天';
            // 同一天桶可能是多个账号凑出来的；title 里逐账号列出金额，昵称按面板的脱敏开关处理。
            var owners = (row.sources || []).map(function (source) {
              var name = state.mask ? maskAccountName(source.name) : source.name;
              return { name: name, credits: source.credits };
            });
            var ownerText = owners.map(function (source) { return source.name + ' · ' + fmtCredits(source.credits); }).join('\n');
            // title 保留作无 JS 兜底；主通道走下面的富悬浮。昵称仍按面板脱敏开关处理。
            var tip = escAttr('剩余 ' + label + ' · 合计 ' + fmtCredits(row.credits) + (ownerText ? '\n' + ownerText : '')).replace(/\n/g, '&#10;');
            return '<div class="wbs-credit-summary-row" title="' + tip + '" data-credit-label="' + escAttr(label) + '" data-credit-owners="' + escAttr(JSON.stringify(owners)) + '"><span>' + esc(label) + '</span><div class="wbs-credit-summary-track"><i class="wbs-credit-summary-fill" style="--wbs-credit-alpha:' + creditOpacity(row.days).toFixed(5) + ';width:' + Math.max(1, row.credits / max * 100).toFixed(2) + '%"></i></div><b>' + esc(fmtCredits(row.credits)) + '</b></div>';
          }).join('') || '<div class="wbs-empty">暂无可汇总积分</div>') + '</div>' +
          '<div class="wbs-credit-summary-foot">' + summary.accountCount + ' 个账号' +
          (summary.unavailable ? ' · ' + summary.unavailable + ' 个未获取余额' : '') +
          (summary.unlimited ? ' · ' + summary.unlimited + ' 个不限量' : '') + '</div>';
        revealPanelPopover(popup); button.setAttribute('aria-expanded', 'true');
        var rect = button.getBoundingClientRect();
        popup.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - popup.offsetWidth - 8)) + 'px';
        popup.style.top = (rect.bottom + 6) + 'px';
        popup.style.maxHeight = Math.max(80, window.innerHeight - rect.bottom - 14) + 'px';
        applyI18n(popup);
      }
      listen(button, 'mouseenter', show); listen(button, 'mouseleave', deferHide);
      listen(button, 'focus', show); listen(button, 'blur', deferHide);
      listen(button, 'click', show);
      listen(button, 'keydown', function (event) { if (event.key === 'Escape') { event.stopPropagation(); hide(); } });
      listen(popup, 'mouseenter', function () { clearTimeout(hideTimer); });
      listen(popup, 'mouseleave', deferHide);
      listen(popup, 'wheel', function (event) { event.stopPropagation(); });
      listen(popup, 'pointerdown', function (event) { event.stopPropagation(); });
      // 每行归属走面板已有的富悬浮组件，不再只靠原生 title（样式/延迟/触屏都不可控）。
      listen(popup, 'mouseover', function (event) {
        var row = event.target && event.target.closest ? event.target.closest('.wbs-credit-summary-row') : null;
        if (!row || row === creditOwnerAnchor) return;
        var owners = [];
        try { owners = JSON.parse(row.getAttribute('data-credit-owners') || '[]'); } catch (_) { owners = []; }
        creditOwnerAnchor = row;
        showStatusPopover(row, creditOwnersPopoverHtml(row.getAttribute('data-credit-label') || '', owners), 'credit-owners', 'above');
      });
      listen(popup, 'mouseout', function (event) {
        var row = event.target && event.target.closest ? event.target.closest('.wbs-credit-summary-row') : null;
        var to = event.relatedTarget && event.relatedTarget.closest ? event.relatedTarget.closest('.wbs-credit-summary-row') : null;
        if (row && row !== to && row === creditOwnerAnchor) {
          hideStatusPopover(row);
          creditOwnerAnchor = null;
        }
      });
      listen(window, 'resize', hide);
      listen(accountsPane, 'scroll', hide, true);
      listen(document, 'keydown', function (event) { if (event.key === 'Escape') hide(); });
      listen(root, 'click', function (event) { if (event.target !== button && !button.contains(event.target)) hide(); });
      registerDisposer(function () { hide(); popup.remove(); });
    }

    function openOfficialGrowthCenter() {
      api('/api/open-url', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: 'https://www.workbuddy.cn/profile/growth-center' })
      }).catch(function (error) { toast(error.message || '无法打开官方成长中心', true, root); });
    }

    function confirmCurrentGrowthAccount(uid) {
      return api('/api/accounts').then(function (data) {
        if (data && data.current && String(data.current.uid) === String(uid)) return true;
        toast('请先切换到该账号再操作', true, root);
        return false;
      }).catch(function () {
        toast('无法确认当前登录账号', true, root);
        return false;
      });
    }

    function setupAccountNotePopover() {
      if (!accountsPane) return;
      var popup = el('div', 'wbs-account-note-popover');
      popup.id = 'wbs-account-note-popover';
      popup.hidden = true;
      popup.setAttribute('role', 'dialog');
      popup.setAttribute('aria-label', '账号备注');
      popup.innerHTML = '<div class="wbs-account-note-head"><label for="wbs-account-note-input">账号备注</label><button type="button" class="wbs-icon-btn" data-note-close title="关闭" aria-label="关闭"><svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m4 4 8 8m0-8-8 8"/></svg></button></div>' +
        '<textarea id="wbs-account-note-input" maxlength="2000" placeholder="暂无备注，点击添加…" rows="4"></textarea>' +
        '<div class="wbs-account-note-footer"><span role="status" aria-live="polite"></span><button type="button" class="wbs-modal-btn" data-note-cancel>取消</button><button type="button" class="wbs-modal-btn primary" data-note-save>保存</button></div>';
      mountPersistentOverlay(popup);
      var input = popup.querySelector('textarea');
      var save = popup.querySelector('[data-note-save]');
      var cancel = popup.querySelector('[data-note-cancel]');
      var status = popup.querySelector('[role="status"]');
      var owner = null, uid = '', saved = '', saving = false, hideTimer = null, restoringFocus = false;
      var drafts = Object.create(null);
      function trigger(target) { return target && target.closest ? target.closest('.wbs-account-name') : null; }
      function dirty() { return input.value !== saved; }
      function update() {
        save.disabled = saving || !dirty();
        cancel.disabled = saving;
        input.readOnly = saving;
        save.textContent = saving ? '保存中…' : '保存';
        status.textContent = saving ? '正在保存' : dirty() ? '未保存 · ' + input.value.length + '/2000' : '';
      }
      function hide(returnFocus) {
        clearTimeout(hideTimer);
        if (!owner) return;
        if (dirty()) drafts[uid] = input.value;
        else delete drafts[uid];
        var previous = owner;
        previous.setAttribute('aria-expanded', 'false');
        owner = null;
        popup.hidden = true;
        if (returnFocus && previous.isConnected) {
          restoringFocus = true;
          previous.focus();
          restoringFocus = false;
        }
      }
      function position() {
        if (!owner) return;
        var rect = owner.getBoundingClientRect();
        var bounds = accountsPane.getBoundingClientRect();
        if (!owner.isConnected || !rect.width || rect.bottom < bounds.top || rect.top > bounds.bottom) { hide(false); return; }
        var box = popup.getBoundingClientRect();
        var left = Math.max(8, Math.min(rect.left - 5, window.innerWidth - box.width - 8));
        var top = rect.bottom + 8;
        if (top + box.height > window.innerHeight - 8) top = rect.top - box.height - 8;
        popup.style.left = Math.round(left) + 'px';
        popup.style.top = Math.round(Math.max(8, top)) + 'px';
      }
      function show(button, edit) {
        clearTimeout(hideTimer);
        if (restoringFocus) return;
        if (owner !== button) {
          // Hovering a different name must not replace an in-progress edit.
          if (owner && (saving || dirty() || popup.contains(document.activeElement)) && !edit) return;
          if (saving) return;
          hide(false);
          uid = button.getAttribute('data-uid');
          var account = state.accounts.filter(function (a) { return String(a.uid) === uid; })[0];
          if (!account) return;
          saved = account.note || '';
          input.value = Object.prototype.hasOwnProperty.call(drafts, uid) ? drafts[uid] : saved;
          owner = button;
          owner.setAttribute('aria-expanded', 'true');
          popup.hidden = false;
          update();
          position();
        }
        if (edit && owner) input.focus();
      }
      function deferHide() {
        clearTimeout(hideTimer);
        hideTimer = setBuildTimeout(function () {
          if (saving || dirty() || popup.matches(':hover') || popup.contains(document.activeElement) ||
              (owner && (owner.matches(':hover') || owner === document.activeElement))) return;
          hide(false);
        }, 220);
      }
      function submit() {
        if (!owner || saving || !dirty()) return;
        var savingUid = uid, value = input.value;
        saving = true;
        update();
        api('/api/accounts/note', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uid: savingUid, note: value }) })
          .then(function () {
            if (!alive) return;
            state.accounts.forEach(function (a) { if (String(a.uid) === savingUid) a.note = value; });
            delete drafts[savingUid];
            saved = value;
            saving = false;
            update();
            status.textContent = '已保存';
          }).catch(function () {
            if (!alive) return;
            saving = false;
            update();
            status.textContent = '保存失败，请重试';
          });
      }
      listen(accountsPane, 'mouseover', function (event) {
        var button = trigger(event.target);
        if (button && !button.contains(event.relatedTarget)) show(button, false);
      });
      listen(accountsPane, 'mouseout', function (event) {
        var button = trigger(event.target);
        if (button && !button.contains(event.relatedTarget)) deferHide();
      });
      listen(accountsPane, 'focusin', function (event) { var button = trigger(event.target); if (button) show(button, false); });
      listen(accountsPane, 'focusout', deferHide);
      listen(accountsPane, 'click', function (event) {
        var button = trigger(event.target);
        if (!button) return;
        event.stopPropagation();
        show(button, true);
      });
      listen(accountsPane, 'keydown', function (event) {
        var button = trigger(event.target);
        if (!button) return;
        if (event.key === 'ArrowDown' || (event.key === 'Tab' && !event.shiftKey && owner === button)) {
          event.preventDefault(); event.stopPropagation(); show(button, true);
        }
      });
      listen(popup, 'mouseenter', function () { clearTimeout(hideTimer); });
      listen(popup, 'mouseleave', deferHide);
      listen(popup, 'focusout', deferHide);
      ['pointerdown', 'mousedown', 'mouseup', 'dblclick', 'keyup', 'keypress', 'wheel'].forEach(function (type) {
        listen(popup, type, function (event) { event.stopPropagation(); });
      });
      listen(popup, 'input', function (event) { event.stopPropagation(); update(); });
      listen(popup, 'keydown', function (event) {
        event.stopPropagation();
        if (event.key === 'Escape') { event.preventDefault(); hide(true); }
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); submit(); }
      });
      listen(popup, 'click', function (event) {
        event.stopPropagation();
        if (event.target.closest('[data-note-save]')) submit();
        if (event.target.closest('[data-note-cancel]') && !saving) { input.value = saved; hide(true); }
        if (event.target.closest('[data-note-close]')) hide(true);
      });
      listen(document, 'pointerdown', function (event) {
        if (owner && !popup.contains(event.target) && !owner.contains(event.target)) hide(false);
      }, true);
      listen(document, 'keydown', function (event) { if (owner && event.key === 'Escape') { event.stopPropagation(); hide(true); } });
      listen(panel, 'scroll', position, true);
      listen(window, 'resize', position);
      closeAccountNotePopover = function () { hide(false); };
      registerDisposer(function () { hide(false); popup.remove(); closeAccountNotePopover = null; });
    }

    function setupDailyProgressPopover() {
      if (!accountsPane || !CAPS.growthDaily || WBS_PROFILE_IS_AI) return;
      var popup = ensureStatusPopover();
      var activeRing = null;
      var pinned = false;
      var dailyPopoverHovered = false;
      var hideTimer = null;
      function findRing(target) {
        var node = target;
        while (node && node !== accountsPane) {
          if (node.nodeType === 1 && node.classList && node.classList.contains('wbs-daily-rings')) return node;
          node = node.parentNode;
        }
        return null;
      }
      function hide(force) {
        clearTimeout(hideTimer);
        if ((pinned || dailyPopoverHovered) && !force) return;
        var previous = activeRing;
        if (previous) previous.setAttribute('aria-expanded', 'false');
        activeRing = null;
        pinned = false;
        dailyPopoverHovered = false;
        hideStatusPopover(previous);
      }
      function deferHide() {
        clearTimeout(hideTimer);
        hideTimer = setBuildTimeout(function () {
          if (popup && popup.matches && popup.matches(':hover')) {
            dailyPopoverHovered = true;
            return;
          }
          hide(false);
        }, 220);
      }
      function show(ring, shouldPin) {
        clearTimeout(hideTimer);
        if (!ring) return;
        if (activeRing && activeRing !== ring) activeRing.setAttribute('aria-expanded', 'false');
        activeRing = ring;
        pinned = !!shouldPin;
        ring.setAttribute('aria-expanded', 'true');
        var uid = ring.getAttribute('data-uid');
        var account = state.accounts.filter(function (item) { return String(item.uid) === String(uid); })[0];
        popup = showStatusPopover(ring, dailyProgressPopoverHtml(account), 'daily', 'side');
        refreshDailyProgressAccount(uid);
        ensureGrowthAutoStatus(uid);
      }
      refreshDailyProgressPopover = function (uid) {
        if (!activeRing || String(activeRing.getAttribute('data-uid')) !== String(uid)) return;
        var account = state.accounts.filter(function (item) { return String(item.uid) === String(uid); })[0];
        popup = showStatusPopover(activeRing, dailyProgressPopoverHtml(account), 'daily', 'side');
      };
      function updateDailyTravelCountdowns() {
        if (!activeRing || !popup || popup.hidden) return;
        var nodes = popup.querySelectorAll('[data-wbs-travel-countdown]');
        for (var i = 0; i < nodes.length; i++) {
          nodes[i].textContent = dailyTravelCountdownText(Number(nodes[i].getAttribute('data-wbs-travel-countdown')));
        }
      }
      setBuildInterval(updateDailyTravelCountdowns, 1000);
      listen(accountsPane, 'mouseover', function (event) {
        var ring = findRing(event.target);
        if (!ring || ring === activeRing) return;
        show(ring, false);
      });
      listen(accountsPane, 'mouseout', function (event) {
        var from = findRing(event.target);
        var to = findRing(event.relatedTarget);
        if (from && from !== to) deferHide();
      });
      listen(accountsPane, 'focusin', function (event) {
        var ring = findRing(event.target);
        if (ring) show(ring, false);
      });
      listen(accountsPane, 'focusout', function (event) {
        if (findRing(event.target)) deferHide();
      });
      listen(accountsPane, 'click', function (event) {
        var ring = findRing(event.target);
        if (!ring) return;
        event.preventDefault();
        event.stopPropagation();
        if (activeRing === ring && pinned) hide(true);
        else show(ring, true);
      });
      listen(accountsPane, 'keydown', function (event) {
        var ring = findRing(event.target);
        if (ring && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          if (activeRing === ring && pinned) hide(true);
          else show(ring, true);
        }
        if (event.key === 'Escape') hide(true);
      });
      listen(popup, 'mouseenter', function () { dailyPopoverHovered = true; clearTimeout(hideTimer); });
      listen(popup, 'mouseleave', function () { dailyPopoverHovered = false; deferHide(); });
      listen(popup, 'pointerdown', function (event) { event.stopPropagation(); });
      listen(popup, 'click', function (event) {
        var button = event.target && event.target.closest ? event.target.closest('[data-wbs-growth-official],[data-wbs-claimed-toggle],[data-wbs-growth-auto],[data-wbs-growth-auto-all],[data-wbs-growth-tier-hint]') : null;
        if (!button || !popup.contains(button)) return;
        event.preventDefault();
        event.stopPropagation();
        if (!activeRing || button.disabled) return;
        var uid = activeRing.getAttribute('data-uid');
        // ⚠️ 「一键完成」走**备份 token 直连官方接口**，不需要当前登录账号就是该账号
        // （与 /api/growth/activate 同一隔离口径），所以这里**不能**套
        // confirmCurrentGrowthAccount —— 套了就会出现「明明能跑却提示请先切换账号」。
        // 「去官网」类按钮必须要求当前账号，因为官网页面用的是当前登录态。
        if (button.hasAttribute('data-wbs-growth-auto') || button.hasAttribute('data-wbs-growth-auto-all')) {
          var codes = button.hasAttribute('data-wbs-growth-auto')
            ? [String(button.getAttribute('data-wbs-growth-auto') || '')].filter(Boolean)
            : null;
          button.disabled = true;
          startGrowthAuto(uid, codes);
          return;
        }
        if (button.hasAttribute('data-wbs-growth-tier-hint')) {
          toast('该任务属于「纯上报」类：勾选下方开关后才会执行', false, root);
          return;
        }
        confirmCurrentGrowthAccount(uid).then(function (isCurrent) {
          if (!isCurrent) return;
          if (button.hasAttribute('data-wbs-claimed-toggle')) {
            if (!activeRing || activeRing.getAttribute('data-uid') !== uid) return;
            var popupScrollTop = popup.scrollTop;
            var listScrollTop = popup.querySelector('.wbs-growth-task-list') && popup.querySelector('.wbs-growth-task-list').scrollTop;
            state.dailyClaimedExpanded[uid] = !state.dailyClaimedExpanded[uid];
            refreshDailyProgressPopover(uid);
            var nextList = popup.querySelector('.wbs-growth-task-list');
            if (nextList) nextList.scrollTop = listScrollTop || 0;
            popup.scrollTop = popupScrollTop;
          }
          else if (button.hasAttribute('data-wbs-growth-official')) openOfficialGrowthCenter();
        });
      });
      listen(popup, 'change', function (event) {
        var input = event.target;
        if (!input || typeof input.hasAttribute !== 'function' || !input.hasAttribute('data-wbs-growth-tier3')) return;
        if (!activeRing) return;
        var uid = activeRing.getAttribute('data-uid');
        state.growthTier3[String(uid)] = input.checked === true;
        if (refreshDailyProgressPopover) refreshDailyProgressPopover(uid);
      });
      listen(window, 'resize', function () { hide(true); });
      listen(accountsPane, 'scroll', function () { hide(true); }, true);
      listen(document, 'keydown', function (event) { if (event.key === 'Escape') hide(true); });
      closeDailyProgressPopover = function () { hide(true); };
      // 动作表只取一次（静态）：拿到后重渲染一次，让「一键完成」按钮就位；
      // 拿不到就静默降级为全部走「去官网」，不打断面板。
      ensureGrowthTaskActions().then(function (map) {
        if (!alive || !map || !activeRing) return;
        if (refreshDailyProgressPopover) refreshDailyProgressPopover(activeRing.getAttribute('data-uid'));
      });
      registerDisposer(function () {
        hide(true);
        stopGrowthAutoPoll();
        closeDailyProgressPopover = null;
        refreshDailyProgressPopover = null;
      });
    }

    function setupModelRateLimitPopover() {
      if (!accountsPane) return;
      var popup = ensureStatusPopover();
      var activeBadge = null;
      var pinned = false;
      var popoverHovered = false;
      var hideTimer = null;
      function findBadge(target) {
        var node = target;
        while (node && node !== accountsPane) {
          if (node.nodeType === 1 && node.classList && node.classList.contains('wbs-model-rate-limit')) return node;
          node = node.parentNode;
        }
        return null;
      }
      function hide(force) {
        clearTimeout(hideTimer);
        if ((pinned || popoverHovered) && !force) return;
        var previous = activeBadge;
        if (previous) previous.setAttribute('aria-expanded', 'false');
        activeBadge = null;
        pinned = false;
        popoverHovered = false;
        hideStatusPopover(previous);
      }
      // render() 在 currentChanged 时调用：pinned/hover 态也必须真关，
      // 否则旧账号的限流浮层会被带到新账号上（用户实测的假限流状态）。
      closeModelRateLimitPopover = function () { hide(true); };
      function deferHide() {
        clearTimeout(hideTimer);
        hideTimer = setBuildTimeout(function () {
          if (popup && popup.matches && popup.matches(':hover')) {
            popoverHovered = true;
            return;
          }
          hide(false);
        }, 220);
      }
      function show(badge, shouldPin) {
        clearTimeout(hideTimer);
        if (!badge) return;
        if (activeBadge && activeBadge !== badge) activeBadge.setAttribute('aria-expanded', 'false');
        activeBadge = badge;
        pinned = !!shouldPin;
        badge.setAttribute('aria-expanded', 'true');
        var uid = badge.getAttribute('data-uid');
        var account = state.accounts.filter(function (item) { return String(item.uid) === String(uid); })[0];
        popup = showStatusPopover(badge, modelRateLimitPopoverHtml(account), 'rate-limit', 'side');
      }
      var summaryButton = accountsPane.querySelector('[data-act="model-rate-limit-summary"]');
      function showSummary(shouldPin) {
        if (!summaryButton) return;
        clearTimeout(hideTimer);
        if (activeBadge && activeBadge !== summaryButton) activeBadge.setAttribute('aria-expanded', 'false');
        activeBadge = summaryButton;
        pinned = !!shouldPin;
        summaryButton.setAttribute('aria-expanded', 'true');
        popup = showStatusPopover(summaryButton, modelRateLimitSummaryPopoverHtml(state.accounts), 'rate-limit-summary', 'below');
      }
      // pin 后继续 Tab 会把焦点移到浮层背后（浮层 z-index 最高、完全遮挡），
      // 焦点一旦离开浮层与触发徽标就强制收起，符合「Focus Not Obscured」。
      listen(document, 'focusin', function (event) {
        if (!pinned || !activeBadge || !popup) return;
        var target = event.target;
        if (!target || target.nodeType !== 1) return;
        if (activeBadge.contains(target) || popup.contains(target)) return;
        hide(true);
      });
      listen(accountsPane, 'mouseover', function (event) {
        var badge = findBadge(event.target);
        if (!badge || badge === activeBadge) return;
        show(badge, false);
      });
      listen(accountsPane, 'mouseout', function (event) {
        var from = findBadge(event.target);
        var to = findBadge(event.relatedTarget);
        if (from && from !== to) deferHide();
      });
      listen(accountsPane, 'focusin', function (event) {
        var badge = findBadge(event.target);
        if (badge) show(badge, false);
      });
      listen(accountsPane, 'focusout', function (event) {
        if (findBadge(event.target)) deferHide();
      });
      listen(accountsPane, 'click', function (event) {
        var badge = findBadge(event.target);
        if (!badge) return;
        event.preventDefault();
        event.stopPropagation();
        if (activeBadge === badge && pinned) hide(true);
        else show(badge, true);
      });
      listen(accountsPane, 'keydown', function (event) {
        var badge = findBadge(event.target);
        if (badge && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          if (activeBadge === badge && pinned) hide(true);
          else show(badge, true);
        }
        if (event.key === 'Escape') hide(true);
      });
      if (summaryButton) {
        listen(summaryButton, 'mouseenter', function () { showSummary(false); });
        listen(summaryButton, 'mouseleave', deferHide);
        listen(summaryButton, 'focus', function () { showSummary(false); });
        listen(summaryButton, 'blur', deferHide);
        listen(summaryButton, 'click', function (event) {
          event.preventDefault();
          event.stopPropagation();
          if (activeBadge === summaryButton && pinned) hide(true);
          else showSummary(true);
        });
        listen(summaryButton, 'keydown', function (event) {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (activeBadge === summaryButton && pinned) hide(true);
            else showSummary(true);
          }
        });
      }
      listen(popup, 'mouseenter', function () { popoverHovered = true; clearTimeout(hideTimer); });
      listen(popup, 'mouseleave', function () { popoverHovered = false; deferHide(); });
      listen(popup, 'pointerdown', function (event) { event.stopPropagation(); });
      listen(window, 'resize', function () { hide(true); });
      listen(accountsPane, 'scroll', function () { hide(true); }, true);
      listen(document, 'keydown', function (event) { if (event.key === 'Escape') hide(true); });
      registerDisposer(function () {
        hide(true);
        closeModelRateLimitPopover = null;
      });
    }

    function closeSecureTransferModal(mask) {
      if (mask && mask.parentNode) mask.parentNode.removeChild(mask);
    }

    function openSecureTransferModal(options) {
      options = options || {};
      closeSecureTransferModal(panel && panel.querySelector('#wbs-secure-transfer-modal'));
      var items = Array.isArray(options.items) ? options.items : [];
      var requirePassword = options.requirePassword !== false;
      var selected = {};
      var itemHtml = '';
      for (var i = 0; i < items.length; i++) {
        selected[String(items[i].id)] = true;
        itemHtml += '<label class="wbs-transfer-option selected">' +
          '<input type="checkbox" data-transfer-id="' + escAttr(items[i].id) + '" checked>' +
          '<span class="wbs-transfer-copy"><span class="wbs-transfer-title">' + esc(items[i].title || '') + '</span>' +
          (items[i].sub ? '<span class="wbs-transfer-sub">' + esc(items[i].sub) + '</span>' : '') + '</span></label>';
      }
      var mask = document.createElement('div');
      mask.className = 'wbs-modal-mask wbs-modal-mask-panel';
      mask.id = 'wbs-secure-transfer-modal';
      mask.innerHTML =
        '<div class="wbs-password-modal wbs-transfer-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-transfer-title">' +
        '<div class="wbs-login-modal-title" id="wbs-transfer-title">' + esc(options.title || '安全传输') + '</div>' +
        (items.length ? '<div class="wbs-transfer-select-head"><span>' + esc(options.selectionLabel || '选择内容') + '</span>' +
          '<button class="wbs-transfer-toggle" type="button" id="wbs-transfer-toggle">取消全选</button></div>' +
          '<div class="wbs-transfer-list">' + itemHtml + '</div>' : '') +
        '<label class="wbs-password-field"><span>密码' + (requirePassword ? '' : '（旧版文件可留空）') + '</span>' +
        '<input id="wbs-transfer-password" type="password" autocomplete="new-password" placeholder="' + esc(options.passwordPlaceholder || '请输入密码') + '"></label>' +
        '<div class="wbs-password-hint">' + esc(options.hint || (requirePassword ? '密码不能为空，请妥善保管。' : '新版文件请输入密码。')) + '</div>' +
        '<div class="wbs-password-error" id="wbs-transfer-error" role="alert"></div>' +
        '<div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" id="wbs-transfer-cancel">取消</button>' +
        '<button class="wbs-modal-btn wbs-modal-ok" type="button" id="wbs-transfer-confirm">' + esc(options.confirmText || '确定') + '</button></div>' +
        '</div>';
      (panel || root).appendChild(mask);
      var input = mask.querySelector('#wbs-transfer-password');
      var error = mask.querySelector('#wbs-transfer-error');
      var confirm = mask.querySelector('#wbs-transfer-confirm');
      var cancelButton = mask.querySelector('#wbs-transfer-cancel');
      var close = function () { closeSecureTransferModal(mask); };
      var completed = false;
      var completeAction = null;
      var successText = '';
      function selectedIds() { return Object.keys(selected).filter(function (id) { return selected[id]; }); }
      function syncSelection() {
        var checks = mask.querySelectorAll('[data-transfer-id]');
        for (var c = 0; c < checks.length; c++) {
          var id = checks[c].getAttribute('data-transfer-id');
          checks[c].checked = !!selected[id];
          checks[c].closest('.wbs-transfer-option').classList.toggle('selected', !!selected[id]);
        }
        var toggle = mask.querySelector('#wbs-transfer-toggle');
        if (toggle) toggle.textContent = selectedIds().length === items.length ? '取消全选' : '全选';
      }
      var optionChecks = mask.querySelectorAll('[data-transfer-id]');
      for (var oi = 0; oi < optionChecks.length; oi++) {
        optionChecks[oi].addEventListener('change', function () {
          selected[this.getAttribute('data-transfer-id')] = !!this.checked;
          syncSelection();
        });
      }
      var toggle = mask.querySelector('#wbs-transfer-toggle');
      if (toggle) toggle.addEventListener('click', function () {
        var selectAll = selectedIds().length !== items.length;
        for (var t = 0; t < items.length; t++) selected[String(items[t].id)] = selectAll;
        syncSelection();
      });
      mask.querySelector('#wbs-transfer-cancel').addEventListener('click', close);
      mask.addEventListener('click', function (ev) { if (ev.target === mask) close(); });
      confirm.addEventListener('click', function () {
        if (completed) {
          if (!completeAction) {
            close();
            return;
          }
          if (completeAction.running) return;
          completeAction.running = true;
          confirm.disabled = true;
          confirm.textContent = completeAction.busyLabel || '处理中…';
          Promise.resolve().then(function () { return completeAction.callback(); }).then(function () {
            completeAction = null;
            confirm.disabled = false;
            confirm.textContent = options.successDoneLabel || '关闭';
            error.className = 'wbs-password-error wbs-password-success';
            error.textContent = successText + '\n页面刷新成功。';
          }).catch(function (err) {
            completeAction.running = false;
            confirm.disabled = false;
            confirm.textContent = completeAction.label || '刷新页面';
            error.className = 'wbs-password-error';
            error.textContent = successText + '\n页面刷新失败：' + ((err && err.message) || String(err || '未知原因'));
          });
          return;
        }
        var value = input.value;
        if (items.length && !selectedIds().length) {
          error.textContent = '请至少选择一项';
          return;
        }
        if (requirePassword && !value.trim()) {
          error.textContent = '密码不能为空';
          input.focus();
          return;
        }
        error.textContent = '';
        confirm.disabled = true;
        confirm.textContent = '处理中…';
        Promise.resolve().then(function () {
          return options.onConfirm(value, selectedIds());
        }).then(function (result) {
          if (!options.keepOpenOnSuccess) {
            close();
            return;
          }
          completed = true;
          successText = typeof options.successMessage === 'function'
            ? options.successMessage(result)
            : (options.successMessage || '操作成功');
          input.disabled = true;
          if (cancelButton) cancelButton.style.display = 'none';
          error.className = 'wbs-password-error wbs-password-success';
          error.textContent = successText;
          var configuredAction = typeof options.successAction === 'function'
            ? options.successAction(result)
            : options.successAction;
          if (configuredAction && typeof configuredAction.callback === 'function') {
            completeAction = {
              callback: configuredAction.callback,
              label: configuredAction.label || '刷新页面',
              busyLabel: configuredAction.busyLabel || '处理中…',
              running: false,
            };
            confirm.textContent = completeAction.label;
          } else {
            confirm.textContent = options.successDoneLabel || '关闭';
          }
          confirm.disabled = false;
        }).catch(function (err) {
          if (options.closeOnError) {
            completed = true;
            input.disabled = true;
            if (cancelButton) cancelButton.style.display = 'none';
            completeAction = null;
            error.className = 'wbs-password-error';
            error.textContent = (err && err.message) || String(err || '操作失败');
            confirm.disabled = false;
            confirm.textContent = options.errorDoneLabel || '关闭';
            return;
          }
          error.className = 'wbs-password-error';
          error.textContent = (err && err.message) || String(err || '操作失败');
          confirm.disabled = false;
          confirm.textContent = options.confirmText || '确定';
          input.disabled = false;
          input.focus();
        });
      });
      input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') confirm.click();
        if (ev.key === 'Escape') close();
      });
      setBuildTimeout(function () { input.focus(); }, 0);
    }

    function downloadTransfer(result, fallbackName) {
      var content = result.content;
      if (result.encoding === 'base64') {
        var binary = atob(content);
        content = new Uint8Array(binary.length);
        for (var i = 0; i < binary.length; i++) content[i] = binary.charCodeAt(i);
      }
      var blob = new Blob([content], { type: result.mimeType || 'application/json' });
      var url = URL.createObjectURL(blob);
      var anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = result.filename || fallbackName;
      document.body.appendChild(anchor);
      anchor.click();
      setTimeout(function () { document.body.removeChild(anchor); URL.revokeObjectURL(url); }, 300);
    }

    function readTransferFile(file) {
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function () { resolve(String(reader.result || '')); };
        reader.onerror = function () { reject(new Error('读取文件失败')); };
        reader.readAsText(file);
      });
    }

    function copyPlainText(text) {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        return navigator.clipboard.writeText(String(text));
      }
      return new Promise(function (resolve, reject) {
        var textarea = document.createElement('textarea');
        textarea.value = String(text);
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        var copied = false;
        try { copied = document.execCommand('copy'); } catch (_) {}
        document.body.removeChild(textarea);
        if (copied) resolve(); else reject(new Error('复制失败'));
      });
    }

    // 导出账号：密码必填，daemon 使用随机 salt 加密后触发浏览器下载。
    function onExportAccounts() {
      var items = state.accounts.map(function (account) {
        return {
          id: account.uid,
          title: account.nickname || '未命名账号',
          sub: account.phone || account.uin || '',
        };
      });
      if (!items.length) { toast('没有可导出的账号备份', true, root); return; }
      openSecureTransferModal({
        title: '导出账号',
        selectionLabel: '选择账号',
        items: items,
        requirePassword: true,
        confirmText: '导出',
        hint: '所选账号将加密保存，密码不能为空，请妥善保管。',
        onConfirm: function (password, uids) { return api('/api/accounts/export', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password: password, uids: uids }),
        }).then(function (r) {
            downloadTransfer(r, 'WorkDaddy-accounts.json');
            toast('已导出 ' + r.count + ' 个账号（已加密）', false, root);
          });
        },
      });
    }

    // 导入账号：读文件后输入密码；空密码仅对历史 workdaddy 格式有效。
    function onImportFile(ev) {
      var file = ev.target && ev.target.files && ev.target.files[0];
      ev.target.value = '';
      if (!file) return;
      readTransferFile(file).then(function (content) {
        openSecureTransferModal({
          title: '导入账号',
          requirePassword: false,
          passwordPlaceholder: '新版文件请输入密码',
          hint: '新版文件必须输入密码；旧版导出文件可留空。',
          confirmText: '导入',
          onConfirm: function (password) { return api('/api/accounts/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: content, password: password, format: accountImportMode }),
          }).then(function (r) {
              toast('成功导入 ' + r.count + ' 个账号', false, root);
              refresh();
            });
          },
        });
      }).catch(function (e) { toast(e.message || '读取文件失败', true, root); });
    }

    function openAccountImportChoice() {
      var existing = root.querySelector('#wbs-account-import-choice');
      if (existing) existing.remove();
      var mask = document.createElement('div');
      mask.className = 'wbs-panel-modal-mask';
      mask.id = 'wbs-account-import-choice';
      mask.innerHTML = '<div class="wbs-login-modal wbs-import-choice-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-account-import-choice-title">' +
        '<div class="wbs-login-modal-title" id="wbs-account-import-choice-title">导入账号</div>' +
        '<div class="wbs-login-body" role="radiogroup" aria-label="导入方式">' +
        '<label class="wbs-login-option selected" data-import-way="encrypted"><input type="radio" name="wbs-import-way" value="encrypted" checked><span class="wbs-login-option-copy"><span class="wbs-login-option-title">导入 WorkDaddy 加密文件</span><span class="wbs-login-option-desc">导入 WorkDaddy 导出的账号备份，选择文件后输入导出密码。</span></span></label>' +
        '<label class="wbs-login-option" data-import-way="plain-json"><input type="radio" name="wbs-import-way" value="plain-json"><span class="wbs-login-option-copy"><span class="wbs-login-option-title">导入 JSON 文件</span><span class="wbs-login-option-desc">可以导入其他工具导出的明文账号。请先让 WorkBuddy 按指定格式整理，再选择生成的 JSON 文件。</span></span></label>' +
        '</div>' +
        '<div class="wbs-import-json-hint" hidden>把其他工具导出的账号文本发给 WorkBuddy，让它只输出符合 WorkDaddy 格式的 JSON，然后复制保存为文件。</div>' +
        '<div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" data-import-copy>复制提示词</button><button class="wbs-modal-btn" type="button" data-import-cancel>取消</button><button class="wbs-modal-btn wbs-modal-ok" type="button" data-import-confirm>选择文件</button></div>' +
        '</div>';
      (panel || root).appendChild(mask);
      var options = mask.querySelectorAll('.wbs-login-option');
      var hint = mask.querySelector('.wbs-import-json-hint');
      var copyBtn = mask.querySelector('[data-import-copy]');
      var prompt = '\u8bf7\u628a\u6211\u63d0\u4f9b\u7684\u5176\u4ed6\u5de5\u5177\u8d26\u53f7\u6587\u672c\u6574\u7406\u6210 WorkDaddy \u53ef\u5bfc\u5165\u7684 JSON\u3002\u53ea\u8f93\u51fa JSON\uff0c\u4e0d\u8981 Markdown\uff0c\u4e0d\u8981\u89e3\u91ca\u3002\u683c\u5f0f\u5fc5\u987b\u662f\u5bf9\u8c61\u6570\u7ec4\uff0c\u6bcf\u9879\u5305\u542b account \u5bf9\u8c61\u548c auth \u5bf9\u8c61\uff1baccount.uid \u4e3a\u5b57\u6bcd\u3001\u6570\u5b57\u3001\u4e0b\u5212\u7ebf\u6216\u77ed\u6a2a\u7ebf\uff0cauth.accessToken \u4e3a\u5b57\u7b26\u4e32\uff0c\u5176\u4ed6\u5b57\u6bb5\u6309\u539f\u6587\u4fdd\u7559\u3002\u793a\u4f8b\uff1a[{"account":{"uid":"...","nickname":"..."},"auth":{"accessToken":"...","refreshToken":"..."}}]';
      function sync() {
        var selected = mask.querySelector('input[name="wbs-import-way"]:checked');
        accountImportMode = selected ? selected.value : 'encrypted';
        for (var i = 0; i < options.length; i++) options[i].classList.toggle('selected', options[i].querySelector('input').checked);
        hint.hidden = accountImportMode !== 'plain-json';
        copyBtn.hidden = accountImportMode !== 'plain-json';
      }
      for (var i = 0; i < options.length; i++) {
        options[i].addEventListener('click', sync);
        options[i].querySelector('input').addEventListener('change', sync);
      }
      copyBtn.addEventListener('click', function () { copyPlainText(prompt).then(function () { toast('提示词已复制', false, root); }).catch(function () { toast('复制失败', true, root); }); });
      mask.querySelector('[data-import-cancel]').addEventListener('click', function () { mask.remove(); });
      mask.addEventListener('click', function (ev) { if (ev.target === mask) mask.remove(); });
      mask.querySelector('[data-import-confirm]').addEventListener('click', function () {
        accountImportMode = (mask.querySelector('input[name="wbs-import-way"]:checked') || {}).value || 'encrypted';
        mask.remove();
        root.querySelector('#wbs-import-file').click();
      });
      sync();
    }

    function formatTokenCount(value) {
      var number = Number(value) || 0;
      var units = [[1000000000000, 'T'], [1000000000, 'B'], [1000000, 'M'], [1000, 'K']];
      for (var i = 0; i < units.length; i++) {
        if (number >= units[i][0]) return (number / units[i][0]).toFixed(2).replace(/\.?0+$/, '') + units[i][1];
      }
      return String(Math.round(number));
    }

    function usageTrendChartHtml(label, hasModels) {
      return '<div class="wbs-trend-panel"><div class="wbs-trend-controls"><div class="wbs-usage-segment wbs-trend-modes" role="group" aria-label="趋势分组">' +
        '<button type="button" data-trend-mode="total" aria-pressed="true">总览</button><button type="button" data-trend-mode="account" aria-pressed="false">按账号</button>' +
        (hasModels ? '<button type="button" data-trend-mode="model" aria-pressed="false">按模型</button>' : '') +
        '</div><div class="wbs-trend-legend" role="group" aria-label="筛选折线"></div></div>' +
        '<div class="wbs-credit-chart wbs-token-stats-chart wbs-usage-trend"><canvas class="wbs-usage-trend-canvas" role="img" tabindex="0" aria-label="' + escAttr(label || '每日趋势') + '"></canvas><div class="wbs-status-popover wbs-usage-trend-tooltip" role="tooltip" hidden><span></span><div data-trend-values></div></div></div></div>';
    }

    function usageTrendColors() {
      return ['var(--wbs-trend-series-1)', 'var(--wbs-trend-series-2)', 'var(--wbs-trend-series-3)',
        'var(--wbs-trend-series-4)', 'var(--wbs-trend-series-5)', 'var(--wbs-trend-series-6)',
        'var(--wbs-trend-series-7)', 'var(--wbs-trend-series-8)', 'var(--wbs-trend-series-9)',
        'var(--wbs-trend-series-10)', 'var(--wbs-trend-series-11)', 'var(--wbs-trend-series-12)'];
    }

    function resolveUsageColor(value, owner) {
      if (!value) return '';
      var probe = document.createElement('span');
      probe.style.position = 'absolute';
      probe.style.width = '0';
      probe.style.height = '0';
      probe.style.color = value;
      (owner || document.body).appendChild(probe);
      var resolved = getComputedStyle(probe).color;
      probe.remove();
      return resolved;
    }

    function usagePieData(rows) {
      var sorted = (rows || []).map(function (row) {
        return { label: String(row.label || '未知'), value: Number(row.value), calls: Math.max(0, Number(row.calls) || 0) };
      }).filter(function (row) { return Number.isFinite(row.value) && row.value > 0; })
        .sort(function (a, b) { return b.value - a.value || a.label.localeCompare(b.label); });
      var total = sorted.reduce(function (sum, row) { return sum + row.value; }, 0);
      var segments = sorted.slice(0, 7);
      if (sorted.length > 8) {
        var rest = sorted.slice(7);
        segments.push({ label: '其他', value: rest.reduce(function (sum, row) { return sum + row.value; }, 0),
          calls: rest.reduce(function (sum, row) { return sum + row.calls; }, 0), children: rest });
      } else segments = sorted;
      return { total: total, segments: segments };
    }

    function usagePieHtml(rows, title, unit, formatValue, emptyText) {
      var data = usagePieData(rows);
      var heading = '<div class="wbs-token-stats-section wbs-usage-pie-section"><div class="wbs-token-stats-section-title">' + esc(title) + '</div>';
      if (!data.total) return heading + '<div class="wbs-token-stats-empty">' + esc(emptyText) + '</div></div>';
      var colors = usageTrendColors(), offset = -Math.PI / 2;
      function percent(value) { var p = value / data.total * 100; return p < 0.1 ? '<0.1%' : p.toFixed(1) + '%'; }
      function description(row) { return row.label + ' · ' + formatValue(row.value) + ' ' + unit + ' · ' + percent(row.value); }
      function legendRow(row, color, index) {
        return '<div class="wbs-pie-row" data-pie-index="' + index + '" title="' + escAttr(description(row)) + '"><i style="background:' + color + '" aria-hidden="true"></i>' +
          '<span class="wbs-pie-name">' + esc(row.label) + '<small>' + esc(formatTokenCount(row.calls)) + ' 次</small></span>' +
          '<b>' + esc(formatValue(row.value)) + '</b><span class="wbs-pie-percent">' + esc(percent(row.value)) + '</span></div>';
      }
      var arcs = data.segments.map(function (row, index) {
        var angle = row.value / data.total * Math.PI * 2;
        var end = offset + angle;
        var startX = 64 + 58 * Math.cos(offset), startY = 64 + 58 * Math.sin(offset);
        var endX = 64 + 58 * Math.cos(end), endY = 64 + 58 * Math.sin(end);
        var shape = data.segments.length === 1 ? '<circle cx="64" cy="64" r="58"' :
          '<path d="M64 64 L' + startX + ' ' + startY + ' A58 58 0 ' + (angle > Math.PI ? 1 : 0) + ' 1 ' + endX + ' ' + endY + ' Z"';
        offset = end;
        return shape + ' class="wbs-pie-slice" data-pie-index="' + index + '" tabindex="0" role="img" aria-label="' + escAttr(description(row)) + '"' +
          ' data-pie-label="' + escAttr(row.label) + '" data-pie-value="' + escAttr(formatValue(row.value) + ' ' + unit) + '" data-pie-percent="' + escAttr(percent(row.value)) + '" data-pie-calls="' + escAttr(formatTokenCount(row.calls)) + '"' +
          ' style="--wbs-pie-color:' + colors[index] + '"></' + (data.segments.length === 1 ? 'circle' : 'path') + '>';
      }).join('');
      var legend = data.segments.map(function (row, index) {
        var line = legendRow(row, colors[index], index);
        return row.children ? '<details class="wbs-pie-other"><summary>' + line + '</summary><div class="wbs-pie-details">' + row.children.map(function (child) { return legendRow(child, colors[index], index); }).join('') + '</div></details>' : line;
      }).join('');
      return heading + '<div class="wbs-pie-subtitle"><strong>' + esc(formatValue(data.total)) + '</strong><span>' + esc(unit) + '</span></div>' +
        '<div class="wbs-usage-pie"><div class="wbs-pie-plot"><svg viewBox="0 0 128 128" aria-label="' + escAttr(title) + '">' + arcs + '</svg></div>' +
        '<div class="wbs-pie-legend">' + legend + '</div></div>' +
        '<div class="wbs-pie-tooltip" role="tooltip" hidden><strong></strong><div data-pie-tip-value></div><div data-pie-tip-detail></div></div></div>';
    }

    function wireUsagePies(container) {
      container.querySelectorAll('.wbs-usage-pie-section').forEach(function (section) {
        var tooltip = section.querySelector('.wbs-pie-tooltip');
        if (!tooltip) return;
        function clear() {
          section.classList.remove('has-pie-preview');
          section.querySelectorAll('[data-pie-index]').forEach(function (el) { el.classList.remove('is-preview'); });
          tooltip.hidden = true;
        }
        function preview(target, event) {
          var item = target && target.closest && target.closest('[data-pie-index]');
          if (!item) { clear(); return; }
          var index = item.getAttribute('data-pie-index');
          var slice = section.querySelector('.wbs-pie-slice[data-pie-index="' + index + '"]');
          if (!slice) return;
          section.classList.add('has-pie-preview');
          section.querySelectorAll('[data-pie-index]').forEach(function (el) { el.classList.toggle('is-preview', el.getAttribute('data-pie-index') === index); });
          tooltip.querySelector('strong').textContent = slice.getAttribute('data-pie-label');
          tooltip.querySelector('[data-pie-tip-value]').textContent = slice.getAttribute('data-pie-value');
          tooltip.querySelector('[data-pie-tip-detail]').textContent = slice.getAttribute('data-pie-percent') + ' · ' + slice.getAttribute('data-pie-calls') + ' 次';
          tooltip.hidden = false;
          var bounds = item.getBoundingClientRect();
          var x = event && Number.isFinite(event.clientX) ? event.clientX : bounds.left + bounds.width / 2;
          var y = event && Number.isFinite(event.clientY) ? event.clientY : bounds.bottom;
          var tip = tooltip.getBoundingClientRect();
          tooltip.style.left = Math.max(8, Math.min(window.innerWidth - tip.width - 8, x + 12)) + 'px';
          tooltip.style.top = Math.max(8, y + tip.height + 20 > window.innerHeight ? y - tip.height - 12 : y + 12) + 'px';
        }
        section.addEventListener('pointermove', function (event) { preview(event.target, event); });
        section.addEventListener('pointerleave', clear);
        section.addEventListener('focusin', function (event) { preview(event.target); });
        section.addEventListener('focusout', clear);
        section.addEventListener('keydown', function (event) { if (event.key === 'Escape' && !tooltip.hidden) { clear(); event.stopPropagation(); } });
        section.addEventListener('scroll', clear, true);
      });
    }


    function usageTrendGroups(days, records, dimension, names) {
      var groups = new Map();
      (records || []).forEach(function (row) {
        // 积分趋势里「账号合计」与「模型明细」共享同一份记录数组；不含当前维度的行
        // 属于另一个视图，不能变成一个凭空的「未识别模型」/「未关联账号」分组。
        if (!Object.prototype.hasOwnProperty.call(row, dimension)) return;
        var key = String(row[dimension] || '');
        var group = groups.get(key);
        if (!group) {
          group = { key: key, label: (names && names[key]) || key || (dimension === 'model' ? '未识别模型' : '未关联账号'), values: Object.create(null), total: 0 };
          groups.set(key, group);
        }
        var amount = Math.max(0, Number(row.value) || 0);
        group.values[row.day] = (group.values[row.day] || 0) + amount;
        group.total += amount;
      });
      return Array.from(groups.values()).filter(function (group) { return group.total > 0; }).sort(function (a, b) { return b.total - a.total || a.label.localeCompare(b.label); }).map(function (group) {
        group.values = days.map(function (day) { return group.values[day.title] || 0; });
        return group;
      });
    }

    function renderUsageBreakdown(panel, days, records, modes, state, formatValue) {
      if (!panel) return;
      var colors = usageTrendColors();
      var mode = state.mode;
      var groups = mode === 'total' ? [] : usageTrendGroups(days, records, mode, modes[mode]);
      if (mode !== 'total' && !state.selected[mode]) state.selected[mode] = new Set(groups.map(function (group) { return group.key; }));
      var selected = state.selected[mode];
      if (!state.colorSlots) state.colorSlots = {};
      var slots = state.colorSlots[mode] || (state.colorSlots[mode] = new Map());
      if (mode !== 'total') {
        var available = new Set(groups.map(function (group) { return group.key; }));
        var previousCount = selected.size;
        selected.forEach(function (key) { if (!available.has(key)) selected.delete(key); });
        if (previousCount && !selected.size) groups.forEach(function (group) { selected.add(group.key); });
        slots.forEach(function (_, key) { if (!selected.has(key)) slots.delete(key); });
        groups.forEach(function (group) {
          if (!selected.has(group.key) || slots.has(group.key)) return;
          var used = new Set(slots.values());
          var slot = 0;
          while (used.has(slot)) slot++;
          slots.set(group.key, slot);
        });
      }
      panel.querySelectorAll('[data-trend-mode]').forEach(function (button) {
        var active = button.dataset.trendMode === mode;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', String(active));
        button.onclick = function () { state.mode = button.dataset.trendMode; renderUsageBreakdown(panel, days, records, modes, state, formatValue); };
      });
      var legend = panel.querySelector('.wbs-trend-legend');
      legend.innerHTML = mode === 'total' ? '' : groups.map(function (group) {
        var active = selected.has(group.key);
        return '<button type="button" data-trend-series="' + escAttr(group.key) + '" aria-pressed="' + active + '" class="' + (active ? 'active' : '') + '" title="' + escAttr(group.label) + '"><i style="--wbs-series-color:' + (active ? colors[slots.get(group.key) % colors.length] : 'var(--wb-icon-tertiary)') + '"></i><span>' + esc(group.label) + '</span></button>';
      }).join('') || '<span class="wbs-trend-no-series">暂无分组数据</span>';
      legend.querySelectorAll('[data-trend-series]').forEach(function (button) {
        button.onclick = function () {
          var key = button.dataset.trendSeries;
          if (selected.has(key)) selected.delete(key);
          else selected.add(key);
          renderUsageBreakdown(panel, days, records, modes, state, formatValue);
        };
      });
      var series = mode === 'total' ? [{ label: '总量', values: days.map(function (day) { return day.value; }), color: getComputedStyle(panel).getPropertyValue('--wbs-trend-series-1').trim() || colors[0] }] :
        groups.filter(function (group) { return selected.has(group.key); }).map(function (group, index) {
          var dot = Array.from(legend.querySelectorAll('[data-trend-series]')).find(function (button) { return button.dataset.trendSeries === group.key; }).querySelector('i');
          return { label: group.label, values: group.values, color: getComputedStyle(dot).color, dash: index % 3 };
        });
      renderUsageTrendChart(panel.querySelector('.wbs-usage-trend'), days, formatValue, series);
    }

    function renderUsageTrendChart(container, points, formatValue, series) {
      if (!container) return;
      var canvas = container.querySelector('.wbs-usage-trend-canvas');
      if (!canvas || !canvas.getContext) return;
      if (canvas.__wbsTrendListeners) canvas.__wbsTrendListeners.abort();
      var trendListeners = new AbortController();
      canvas.__wbsTrendListeners = trendListeners;
      canvas.removeAttribute('title');
      var tooltip = container.querySelector('.wbs-usage-trend-tooltip');
      var values = (Array.isArray(points) ? points : []).map(function (point) {
        return { label: String(point && point.label || ''), value: Math.max(0, Number(point && point.value) || 0), title: String(point && point.title || '') };
      });
      series = Array.isArray(series) ? series : [{ label: '总量', values: values.map(function (point) { return point.value; }), color: '' }];
      var cssWidth = Math.max(container.clientWidth - 24, values.length * 42, 320);
      var cssHeight = 166;
      var ratio = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
      canvas.style.width = cssWidth + 'px';
      canvas.style.height = cssHeight + 'px';
      canvas.width = Math.round(cssWidth * ratio);
      canvas.height = Math.round(cssHeight * ratio);
      var context = canvas.getContext('2d');
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, cssWidth, cssHeight);
      var styles = getComputedStyle(container);
      var primaryRgb = styles.getPropertyValue('--wbs-primary-rgb').trim() || '34,197,94';
      var muted = styles.getPropertyValue('--wb-icon-tertiary').trim() || '#8a8f98';
      var border = styles.getPropertyValue('--wb-border-subtle').trim() || 'rgba(20,24,32,.1)';
      var chartLeft = 18, chartRight = cssWidth - 18, chartTop = 28, chartBottom = 132;
      var max = Math.max.apply(null, series.flatMap(function (line) { return line.values; }).concat([1]));
      var x = function (index) { return values.length <= 1 ? (chartLeft + chartRight) / 2 : chartLeft + (chartRight - chartLeft) * index / (values.length - 1); };
      var y = function (value) { return chartBottom - (chartBottom - chartTop) * value / max; };

      context.strokeStyle = border;
      context.lineWidth = 1;
      [0, .5, 1].forEach(function (part) {
        var gy = chartTop + (chartBottom - chartTop) * part;
        context.beginPath(); context.moveTo(chartLeft, gy); context.lineTo(chartRight, gy); context.stroke();
      });
      if (values.length && series.length === 1) {
        var area = context.createLinearGradient(0, chartTop, 0, chartBottom);
        area.addColorStop(0, series[0].color || primary);
        area.addColorStop(1, 'transparent');
        context.beginPath();
        series[0].values.forEach(function (value, index) { var px = x(index), py = y(value); if (!index) context.moveTo(px, py); else context.lineTo(px, py); });
        context.lineTo(x(values.length - 1), chartBottom); context.lineTo(x(0), chartBottom); context.closePath();
        context.save(); context.globalAlpha = .28; context.fillStyle = area; context.fill(); context.restore();
      }
      series.forEach(function (line) {
        context.beginPath();
        line.values.forEach(function (value, index) { var px = x(index), py = y(value); if (!index) context.moveTo(px, py); else context.lineTo(px, py); });
        context.strokeStyle = line.color || primary;
        context.lineWidth = 2; context.lineJoin = 'round'; context.lineCap = 'round';
        context.setLineDash(line.dash === 1 ? [6, 3] : line.dash === 2 ? [2, 3] : []); context.stroke(); context.setLineDash([]);
        line.values.forEach(function (value, index) {
          context.beginPath(); context.arc(x(index), y(value), 2.5, 0, Math.PI * 2); context.fillStyle = context.strokeStyle; context.fill();
        });
      });
      context.fillStyle = muted;
      context.font = '11px -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'top';
      var labelStep = Math.max(1, Math.ceil(values.length / 12));
      values.forEach(function (point, index) {
        if (index % labelStep && index !== values.length - 1) return;
        context.fillText(point.label, x(index), chartBottom + 10);
      });
      if (values.length && values.length <= 14 && series.length === 1) {
        context.textBaseline = 'bottom';
        context.font = '600 11px -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';
        series[0].values.forEach(function (value, index) { context.fillText(formatValue(value), x(index), Math.max(12, y(value) - 6)); });
      }
      var selectedIndex = values.length - 1;
      function hideTooltip() { if (tooltip) tooltip.hidden = true; }
      function showTooltip(index) {
        if (!tooltip || !values.length) return;
        selectedIndex = Math.max(0, Math.min(values.length - 1, index));
        var point = values[selectedIndex];
        tooltip.querySelector('span').textContent = point.title || point.label;
        var tooltipValues = tooltip.querySelector('[data-trend-values]');
        tooltipValues.replaceChildren();
        series.forEach(function (line) {
          var row = document.createElement('div');
          var label = document.createElement('span'); label.textContent = line.label;
          var amount = document.createElement('strong'); amount.textContent = formatValue(line.values[selectedIndex]);
          row.append(label, amount); tooltipValues.appendChild(row);
        });
        tooltip.hidden = false;
        var rect = canvas.getBoundingClientRect();
        var desiredLeft = rect.left + x(selectedIndex) - tooltip.offsetWidth / 2;
        tooltip.style.left = Math.round(Math.max(8, Math.min(desiredLeft, window.innerWidth - tooltip.offsetWidth - 8))) + 'px';
        tooltip.style.top = Math.round(Math.max(8, rect.top + chartTop - tooltip.offsetHeight - 12)) + 'px';
      }
      canvas.addEventListener('pointermove', function (event) {
        var rect = canvas.getBoundingClientRect();
        var distance = Math.max(1, chartRight - chartLeft);
        var relativeX = Math.max(chartLeft, Math.min(chartRight, event.clientX - rect.left));
        showTooltip(Math.round((relativeX - chartLeft) / distance * (values.length - 1)));
      }, { signal: trendListeners.signal });
      canvas.addEventListener('pointerleave', hideTooltip, { signal: trendListeners.signal });
      canvas.addEventListener('focus', function () { showTooltip(selectedIndex); }, { signal: trendListeners.signal });
      canvas.addEventListener('blur', hideTooltip, { signal: trendListeners.signal });
      canvas.addEventListener('keydown', function (event) {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          showTooltip(selectedIndex + (event.key === 'ArrowRight' ? 1 : -1));
        } else if (event.key === 'Escape') hideTooltip();
      }, { signal: trendListeners.signal });
      container.addEventListener('scroll', hideTooltip, { signal: trendListeners.signal });
      var scrollPane = container.closest('.wbs-usage-scroll');
      if (scrollPane) scrollPane.addEventListener('scroll', hideTooltip, { signal: trendListeners.signal });
      window.addEventListener('resize', hideTooltip, { signal: trendListeners.signal });
      container.scrollLeft = container.scrollWidth;
    }

    function usageTimeSegmentHtml(kind) {
      return '<div class="wbs-usage-period"><span>时间</span><div class="wbs-usage-segment" role="group" aria-label="统计时间">' +
        [1, 7, 30, 90].map(function (days) {
          return '<button type="button" data-' + kind + '-days="' + days + '" aria-pressed="' + (days === 7) + '"' + (days === 7 ? ' class="active"' : '') + '>' +
            ({ 1: '今天', 7: '近 7 天', 30: '近 30 天', 90: '近 90 天' })[days] + '</button>';
        }).join('') + '</div></div>';
    }

    function onTokenStats() {
      if (typeof hideCreditTooltip === 'function') hideCreditTooltip();
      if (typeof closeDailyProgressPopover === 'function') closeDailyProgressPopover();
      var existing = document.getElementById('wbs-token-stats-modal');
      if (existing) { if (existing.__wbsClose) existing.__wbsClose(); else existing.remove(); }
      var mask = document.createElement('div');
      mask.id = 'wbs-token-stats-modal';
      mask.className = 'wbs-modal-mask wbs-usage-modal-mask';
      mask.innerHTML = '<div class="wbs-modal wbs-token-stats-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-token-stats-title">' +
        '<div class="wbs-usage-header"><div class="wbs-token-stats-head"><div class="wbs-modal-title" id="wbs-token-stats-title">用量统计</div></div>' +
        '<div class="wbs-usage-tabs"><button type="button" class="active" data-usage-tab="token">Token</button><button type="button" data-usage-tab="credit">积分</button></div></div><div class="wbs-usage-scroll wbs-usage-dashboard">' +
        '<div data-usage-pane="token">' + usageTimeSegmentHtml('token') +
        '<div class="wbs-token-source-note">Token 用量仅统计本机记录，在不同电脑上查看的数据可能不一致。</div>' +
        '<div class="wbs-token-stats-content"><div class="wbs-token-stats-body"></div><div class="wbs-token-stats-overlay" role="status" aria-label="正在读取统计…"><div class="wbs-token-stats-spinner"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle></svg><span hidden>首次加载时间较长，请等候</span></div></div></div></div>' +
        '<div data-usage-pane="credit" hidden>' + usageTimeSegmentHtml('credit') +
        '<div data-credit-result role="status" class="wbs-credit-stats-note" hidden></div>' +
        '<div class="wbs-credit-query-content"><div class="wbs-credit-stats-body wbs-token-stats-body"></div><div class="wbs-credit-sync-overlay" hidden><div class="wbs-credit-sync-progress" role="status" aria-live="polite"><strong>正在查询积分用量…</strong><span data-credit-progress-copy>正在连接…</span><progress data-credit-progress max="100" value="0" aria-label="积分查询进度"></progress><span data-credit-progress-detail></span></div></div></div></div></div>' +
        '<div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" data-token-close>关闭</button></div></div>';
      mountPersistentOverlay(mask);
      var body = mask.querySelector('.wbs-token-stats-body');
      var creditPollTimer = null;
      var focusBefore = document.activeElement;
      function closeStats() {
        if (!mask.isConnected) return;
        if (creditPollTimer) clearTimeout(creditPollTimer);
        if (firstLoadTimer) clearTimeout(firstLoadTimer);
        tokenReadSerial++;
        mask.remove();
        if (focusBefore && focusBefore.isConnected) focusBefore.focus();
      }
      mask.__wbsClose = closeStats;
      mask.addEventListener('scroll', function () {
        mask.querySelectorAll('.wbs-pie-tooltip').forEach(function (tooltip) { tooltip.hidden = true; });
        mask.querySelectorAll('.has-pie-preview').forEach(function (section) { section.classList.remove('has-pie-preview'); });
        mask.querySelectorAll('.is-preview[data-pie-index]').forEach(function (item) { item.classList.remove('is-preview'); });
      }, true);
      registerDisposer(closeStats);
      mask.querySelector('[data-token-close]').addEventListener('click', closeStats);
      mask.addEventListener('click', function (event) { event.stopPropagation(); if (event.target === mask) closeStats(); });
      ['pointerdown', 'pointerup', 'keyup', 'keypress'].forEach(function (name) { mask.addEventListener(name, function (event) { event.stopPropagation(); }); });
      mask.addEventListener('keydown', function (event) {
        event.stopPropagation();
        if (event.key === 'Escape') { event.preventDefault(); closeStats(); }
        if (event.key === 'Tab') {
          var controls = Array.from(mask.querySelectorAll('button,select,input,summary,[tabindex="0"]')).filter(function (el) { return !el.disabled && el.getClientRects().length; });
          var first = controls[0], last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      });
      mask.querySelector('[data-token-close]').focus();
      function usageDays(kind) { return Number(mask.querySelector('[data-' + kind + '-days][aria-pressed="true"]').dataset[kind + 'Days']); }
      var overlay = mask.querySelector('.wbs-token-stats-overlay');
      var hasStats = false;
      var tokenBusy = false;
      var firstLoadTimer = null;
      var tokenReadSerial = 0;
      var tokenTrendState = { mode: 'total', selected: {} };
      var creditTrendState = { mode: 'total', selected: {} };
      var creditLoaded = false;
      var creditBody = mask.querySelector('.wbs-credit-stats-body');
      var creditSyncOverlay = mask.querySelector('.wbs-credit-sync-overlay');
      var creditResult = mask.querySelector('[data-credit-result]');
      var creditData = null;
      var creditReadSerial = 0;
      var creditAccounts = [];
      var creditBusy = false;
      var creditJobId = '';
      function renderCredits() {
        if (!creditData) return;
        var selected = creditAccounts;
        var ids = selected.map(function (a) { return a.uid; });
        var byDay = Object.create(null), byAccount = Object.create(null), accountCalls = Object.create(null), total = 0, calls = 0;
        (creditData.daily || []).forEach(function (item) {
          if (ids.indexOf(item.uid) < 0) return;
          var value = Number(item.used) || 0;
          var day = byDay[item.date] || (byDay[item.date] = { used: 0, complete: 0 });
          day.used += value; if (item.complete) day.complete++;
          byAccount[item.uid] = (byAccount[item.uid] || 0) + value;
          accountCalls[item.uid] = (accountCalls[item.uid] || 0) + (Number(item.count) || 0);
          total += value; calls += Number(item.count) || 0;
        });
        var days = [], parts = creditData.from.split('-');
        var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        for (var i = 0; i < usageDays('credit'); i++) {
          var key = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
          days.push({ title: key, label: key.slice(5), value: byDay[key] ? byDay[key].used : 0 });
          date.setDate(date.getDate() + 1);
        }
        creditBody.innerHTML = '<div class="wbs-token-stats-grid wbs-credit-stats-grid"><div><span>积分消耗</span><strong>' + (creditData.daily.length ? esc(fmtCredits(total)) : '—') + '</strong></div><div><span>调用</span><strong>' + (creditData.daily.length ? esc(formatTokenCount(calls)) : '—') + '</strong></div></div>' +
          '<div class="wbs-token-stats-section"><div class="wbs-token-stats-section-title">每日趋势</div>' + usageTrendChartHtml('每日积分趋势', false) + ((creditData.failures || []).length ? '<div class="wbs-credit-stats-note">* 表示部分账号查询失败；— 表示查询失败，暂无数据。</div>' : '') + '</div>' +
          '<div class="wbs-usage-columns">' +
          usagePieHtml(selected.map(function (a) { return { label: a.nickname || a.uid, value: byAccount[a.uid] || 0, calls: accountCalls[a.uid] || 0 }; }), '账号用量', '积分', fmtCredits, '暂无账号数据') +
          usagePieHtml(Object.keys(byModel).map(function (model) { return { label: model, value: byModel[model].used, calls: byModel[model].count }; }), '模型用量', '积分', fmtCredits, '暂无模型数据') + '</div>';
        wireUsagePies(creditBody);
        var creditNames = Object.create(null);
        creditAccounts.forEach(function (account) { creditNames[account.uid] = account.nickname || account.uid; });
        renderUsageBreakdown(creditBody.querySelector('.wbs-trend-panel'), days, (creditData.daily || []).map(function (row) {
          return { day: row.date, account: row.uid, value: Number(row.used) || 0 };
        }).concat(modelRecords), { account: creditNames, model: Object.keys(byModel).reduce(function (out, model) { out[model] = model; return out; }, {}) }, creditTrendState, fmtCredits);

      }
      function setCreditBusy(busy, showOverlay) {
        creditBusy = busy;
        if (!busy) creditBody.style.visibility = '';
        creditSyncOverlay.hidden = !busy || !showOverlay;
        mask.querySelectorAll('[data-credit-days]').forEach(function (button) { button.disabled = busy; });
        mask.querySelector('.wbs-credit-query-content').setAttribute('aria-busy', String(busy));
      }
      function creditQueryFailed(message) {
        setCreditBusy(false);
        creditData = null;
        creditResult.hidden = false;
        creditResult.textContent = message;
        creditBody.innerHTML = '<div class="wbs-token-stats-empty">查询失败，请重新选择时间重试</div>';
      }
      function showCreditJob(job) {
        mask.querySelector('[data-credit-progress]').value = job.percent || 0;
        mask.querySelector('[data-credit-progress-copy]').textContent = '已查询 ' + job.completed + '/' + job.total + ' 个账号 · ' + (job.percent || 0) + '%';
        mask.querySelector('[data-credit-progress-detail]').textContent = job.current ? job.current + (job.pages ? ' · 第 ' + job.page + '/' + job.pages + ' 页 · 已读取 ' + job.records + ' 条记录' : ' · 正在连接…') : '';
        setCreditBusy(job.running, !job.hasCachedData && !job.cacheHit);
        creditData = job;
        creditBody.style.visibility = '';
        if (!job.hasCachedData && job.running) creditBody.innerHTML = '';
        if (job.running) {
          creditResult.hidden = true;
          if (job.hasCachedData) renderCredits();
        } else {
          var failures = job.failures || [];
          creditResult.hidden = !failures.length;
          creditResult.textContent = failures.length
            ? '查询成功 ' + job.synced + '/' + job.total + ' 个账号；结果不完整。' + failures.map(function (a) { return a.nickname + '：' + a.error; }).join('；') : '';
          renderCredits();
        }
      }

      function pollCreditJob(serial) {
        creditPollTimer = null;
        api('/api/credit-stats/sync').then(function (result) {
          if (!mask.isConnected || serial !== creditReadSerial) return;
          var job = result.job || {};
          if (job.id !== creditJobId) { creditQueryFailed('查询已中断，请重新选择时间重试'); return; }
          showCreditJob(job);
          if (job.running) creditPollTimer = setTimeout(function () { pollCreditJob(serial); }, 400);
        }).catch(function () {
          if (!mask.isConnected || serial !== creditReadSerial) return;
          creditQueryFailed('无法读取查询进度，请重新选择时间重试');
        });
      }
      function loadCredits() {
        if (creditBusy) return;
        if (creditPollTimer) clearTimeout(creditPollTimer);
        var serial = ++creditReadSerial;
        creditLoaded = true; creditResult.textContent = ''; creditResult.hidden = true;
        creditBody.style.visibility = 'hidden';
        setCreditBusy(true, false);
        mask.querySelector('[data-credit-progress]').removeAttribute('value');
        mask.querySelector('[data-credit-progress-copy]').textContent = '正在连接…';
        mask.querySelector('[data-credit-progress-detail]').textContent = '';
        mask.querySelector('.wbs-usage-scroll').scrollTop = 0;
        var request = { days: usageDays('credit') };
        api('/api/credit-stats', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request) }).then(function (result) {
          if (!mask.isConnected || serial !== creditReadSerial) return;
          creditAccounts = result.accounts || [];
          creditJobId = result.job.id;
          showCreditJob(result.job);
          if (result.job.running) pollCreditJob(serial);
        }).catch(function (error) {
          if (!mask.isConnected || serial !== creditReadSerial) return;
          creditQueryFailed(error.message || '查询失败，请重新选择时间重试');
        });
      }
      mask.querySelectorAll('[data-usage-tab]').forEach(function (button) {
        button.addEventListener('click', function () {
          var tab = button.getAttribute('data-usage-tab');
          var changed = !button.classList.contains('active');
          mask.querySelectorAll('[data-usage-tab]').forEach(function (b) { b.classList.toggle('active', b === button); });
          mask.querySelectorAll('[data-usage-pane]').forEach(function (pane) { pane.hidden = pane.getAttribute('data-usage-pane') !== tab; });
          mask.querySelector('.wbs-usage-scroll').scrollTop = 0;
          if (tab === 'credit' && (changed || !creditLoaded)) loadCredits();
          if (tab === 'token' && !hasStats && !tokenBusy) load();
        });
      });
      ['token', 'credit'].forEach(function (kind) {
        mask.querySelectorAll('[data-' + kind + '-days]').forEach(function (button) {
          button.addEventListener('click', function () {
            if (button.getAttribute('aria-pressed') === 'true') return;
            mask.querySelectorAll('[data-' + kind + '-days]').forEach(function (option) {
              var active = option === button;
              option.classList.toggle('active', active);
              option.setAttribute('aria-pressed', String(active));
            });
            if (kind === 'credit') loadCredits(); else load();
          });
        });
      });
      // 思考效率与模型性价比（T20）的表已搬到同作用域的 onThinkingPerf（独立入口「模型效率」）。
      // 这里原来挂了一份渲染副本，但本函数（onTokenStats）在 2026-09-23 融合进「用量看板」时
      // 就失去了入口 ⇒ 死代码里的副本永远看不到，只会与真实现漂移，故摘掉。
      function load() {
        if (tokenBusy) return;
        tokenBusy = true;
        var serial = ++tokenReadSerial;
        mask.querySelectorAll('[data-token-days]').forEach(function (button) { button.disabled = true; });
        overlay.hidden = false;
        body.innerHTML = '<div class="wbs-token-stats-loading" role="status">正在读取 Token 用量…</div>';
        if (firstLoadTimer) { clearTimeout(firstLoadTimer); firstLoadTimer = null; }
        var loadingLabel = overlay.querySelector('span');
        loadingLabel.hidden = true;
        var query = '/api/token-stats?days=' + encodeURIComponent(usageDays('token'));
        api('/api/token-stats?cacheStatus=1').then(function (metadata) {
          if (!mask.isConnected || serial !== tokenReadSerial) return null;
          if (!metadata.cacheReady) {
            overlay.hidden = false;
            firstLoadTimer = setTimeout(function () { if (!overlay.hidden) loadingLabel.hidden = false; }, 350);
          }
          return api(query);
        }).then(function (result) {
          if (!result || !mask.isConnected || serial !== tokenReadSerial) return;
          var stats = result && result.stats || {};
          loadingLabel.hidden = true;
          var totals = stats.totals || {};
          var dailyByDate = Object.create(null);
          (stats.daily || []).forEach(function (item) { dailyByDate[item.day] = item; });
          var tokenDays = [], tokenDate = new Date(); tokenDate.setHours(0, 0, 0, 0); tokenDate.setDate(tokenDate.getDate() - (usageDays('token') - 1));
          for (var dayIndex = 0; dayIndex < usageDays('token'); dayIndex++) {
            var dayKey = tokenDate.getFullYear() + '-' + String(tokenDate.getMonth() + 1).padStart(2, '0') + '-' + String(tokenDate.getDate()).padStart(2, '0');
            var dayRow = dailyByDate[dayKey] || { input: 0, output: 0 };
            tokenDays.push({ title: dayKey, label: dayKey.slice(5), value: (dayRow.input || 0) + (dayRow.output || 0) });
            tokenDate.setDate(tokenDate.getDate() + 1);
          }
          var accountRows = (stats.accounts || []).filter(function (item) { return (item.input || 0) + (item.output || 0) + (item.cacheRead || 0) + (item.cacheWrite || 0) > 0; });
          body.innerHTML = '<div class="wbs-token-stats-grid">' +
            '<div><span>调用</span><strong>' + esc(formatTokenCount(totals.calls)) + '</strong></div>' +
            '<div><span>输入</span><strong>' + esc(formatTokenCount(totals.input)) + '</strong></div>' +
            '<div><span>输出</span><strong>' + esc(formatTokenCount(totals.output)) + '</strong></div>' +
            '<div><span>缓存读取</span><strong>' + esc(formatTokenCount(totals.cacheRead)) + '</strong></div>' +
            '<div><span>缓存写入</span><strong>' + esc(formatTokenCount(totals.cacheWrite)) + '</strong></div>' +
            '</div><div class="wbs-token-stats-section"><div class="wbs-token-stats-section-title">每日趋势</div>' + usageTrendChartHtml('每日 Token 趋势', true) + '</div>' +
            '<div class="wbs-usage-columns">' +
            usagePieHtml((stats.models || []).map(function (item) { return { label: item.model, value: (item.input || 0) + (item.output || 0), calls: item.calls }; }), '模型用量', 'Token（输入 + 输出）', formatTokenCount, '暂无模型数据') +
            usagePieHtml(accountRows.map(function (item) { return { label: item.nickname || item.account, value: (item.input || 0) + (item.output || 0), calls: item.calls }; }), '账号用量', 'Token（输入 + 输出）', formatTokenCount, '暂无账号数据') + '</div>';
          wireUsagePies(body);
          var tokenNames = Object.create(null);
          ((result && result.accounts) || []).forEach(function (item) { tokenNames[item.uid] = item.nickname || item.uid; });
          renderUsageBreakdown(body.querySelector('.wbs-trend-panel'), tokenDays, (stats.dailyBreakdown || []).map(function (row) {
            return { day: row.day, account: row.account, model: row.model, value: (row.input || 0) + (row.output || 0) };
          }), { account: tokenNames, model: Object.create(null) }, tokenTrendState, formatTokenCount);

          hasStats = true;
        }).catch(function (error) { if (!mask.isConnected || serial !== tokenReadSerial) return; if (hasStats) toast('读取失败：' + (error.message || error), true, root); else body.innerHTML = '<div class="wbs-token-stats-empty">读取失败：' + esc(error.message || error) + '</div>'; }).finally(function () { if (!mask.isConnected || serial !== tokenReadSerial) return; tokenBusy = false; if (firstLoadTimer) { clearTimeout(firstLoadTimer); firstLoadTimer = null; } mask.querySelectorAll('[data-token-days]').forEach(function (button) { button.disabled = false; }); overlay.hidden = true; });
      }
      load();
    }
