    // ===== 暂存提示词：内联到「发送按钮」左侧，尺寸与发送按钮一致 =====
    // 显隐策略：直接监听 WorkBuddy 自己的「发送按钮」禁用态——输入框为空时发送按钮被禁用，
    // 此时隐藏暂存按钮；有内容（文字/图片/附件）时发送按钮可用，暂存按钮出现。
    // 这样无需自己去扫描 Slate 编辑器，和官方发送按钮行为完全一致。
    if (CAPS.enhance === false) {
      // 增强页整页不可用（CodeBuddy）⇒ 标签与面板都摘掉，别留一个点进去全空的壳。
      var enhanceTab = root.querySelector('[data-tab="enhance"]');
      var enhancePane = root.querySelector('[data-pane="enhance"]');
      if (enhanceTab) enhanceTab.remove();
      if (enhancePane) enhancePane.remove();
    }
    // ===== 轻量版（lite profile）：只摘页签按钮，**pane 容器一律保留在 DOM 里**。
    // 原因：6203 之后的初始化会 querySelector 这些 pane 并直接操作（themePane 等），
    // 提前 remove 会让后续拿到 null 而中断整段初始化。页签摘掉后用户再也切不过去，
    // 非 active 的 pane 本来就是 display:none，等于功能关闭但零回归风险。
    if (CAPS.lite) {
      var liteTabs = ['theme', 'automations', 'pc'];
      for (var lt = 0; lt < liteTabs.length; lt++) {
        var liteBtn = root.querySelector('.wbs-tab[data-tab="' + liteTabs[lt] + '"]');
        if (liteBtn) liteBtn.remove();
      }
    }

    var stashBtn = document.createElement('div');
    stashBtn.className = 'wbs-stash-inline' + (CAPS.nativeComposer ? ' wbs-composer-native' : '');
    stashBtn.style.display = 'none';
    stashBtn.setAttribute('role', 'button');
    stashBtn.setAttribute('tabindex', '0');
    stashBtn.title = '暂存提示词';
    stashBtn.innerHTML = '<span class="wbs-stash-ico">' + (CAPS.nativeComposer ? NATIVE_STASH_SVG : STASH_SVG) + '</span><span class="wbs-stash-txt">暂存提示词</span>';
    // 原生按钮宽度写死会截断「暂存提示词」四字，展开前先量一次真实文本宽度。
    listen(stashBtn, 'mouseenter', syncNativeStashLabelWidth);
    applyI18n(stashBtn);
    // 防输入框失焦：点击按钮时不把焦点从输入框抢走（退格/打字持续有效）
    stashBtn.addEventListener('mousedown', function (e) { e.preventDefault(); });
    if (!CAPS.stashPrompt) stashBtn.style.display = 'none';

    // 探索菜单按钮：复用暂存提示词按钮的样式类（同款圆钮），hover 不变宽；悬浮弹出菜单
    var exploreBtn = document.createElement('div');
    exploreBtn.className = 'wbs-stash-inline wbs-explore-inline' + (CAPS.nativeComposer ? ' wbs-composer-native' : '');
    exploreBtn.setAttribute('role', 'button');
    exploreBtn.setAttribute('tabindex', '0');
    exploreBtn.addEventListener('mousedown', function (e) { e.preventDefault(); }); // 防输入框失焦
    exploreBtn.innerHTML =
      '<span class="wbs-explore-ico">' + (CAPS.nativeComposer ? NATIVE_EXPLORE_SVG : EXPLORE_SVG) + '</span>' +
      '<div class="wbs-explore-pop" role="tooltip">' +
      '<div class="wbs-explore-card">' +
      '<div class="wbs-explore-list" id="wbs-explore-list"></div>' +
      '<div class="wbs-explore-foot">' +
      '<span class="wbs-explore-send-txt">点击后发送</span>' +
      '<a class="wbs-explore-edit" href="#" onclick="return false">编辑 →</a>' +
      '</div>' +
      '</div>' +
      '</div>';
    applyI18n(exploreBtn);
    var explorePopover = exploreBtn.querySelector('.wbs-explore-pop');
    var exploreMenu = mountExplorePopover(exploreBtn, explorePopover);
    registerDisposer(exploreMenu.destroy);
    var exploreSendTxt = explorePopover.querySelector('.wbs-explore-send-txt');
    if (exploreSendTxt) {
      exploreSendTxt.addEventListener('click', function (e) {
        e.stopPropagation();
        acMenuClose();
        api('/api/auto-continue-send-current', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: '{}',
        }).then(function (d) {
          if (!d || !d.ok) toast('发送失败: ' + ((d && d.error) || 'daemon 未确认'), true, root);
        }).catch(function (e2) { toast('发送失败: ' + (e2.message || e2), true, root); });
      });
    }
    var exploreEditBtn = explorePopover.querySelector('.wbs-explore-edit');
    if (exploreEditBtn) {
      exploreEditBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        acMenuClose();
        // 唤起 WorkDaddy 面板并聚焦「增强」页（快捷短语管理区）
        try {
          if (!state.open) setOpen(true);
          setTimeout(function () {
            var t = root && root.querySelector('.wbs-tab[data-tab="enhance"]');
            if (t) { t.click(); showEnhanceGroup('phrases'); }
            setTimeout(function () {
              var area = enhancePane && enhancePane.querySelector('#wbs-qp-area');
              if (area && area.scrollIntoView) { try { area.scrollIntoView({ block: 'nearest' }); } catch (_) {} }
            }, 200);
          }, 80);
        } catch (e2) {
          toast('打开面板失败: ' + (e2.message || e2), true, root);
        }
      });
    }
    // 面板关闭/重开：点击选项（发送/编辑/任意项）后关闭面板；重新进入按钮区恢复 hover 可展示
    function qpDiag(event, extra) {
      if (!WBS_DIAGNOSTICS_ENABLED) return;
      try {
        var a = document.activeElement;
        var r = a && a.getBoundingClientRect ? a.getBoundingClientRect() : null;
        var payload = { event: event, href: location.href, title: document.title, active: a ? { tag: a.tagName, id: a.id || '', cls: typeof a.className === 'string' ? a.className.slice(0, 160) : '', text: (a.innerText || a.textContent || '').trim().slice(0, 100), rect: r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null } : null };
        if (extra) payload.extra = extra;
        console.log('[quick-phrase-diagnostics]', JSON.stringify(payload));
        fetch(API + '/api/breadcrumb', { method: 'POST', headers: { 'content-type': 'application/json', 'X-WorkDaddy-Token': WBS_API_TOKEN }, body: JSON.stringify({ msg: '[quick-phrase-diagnostics] ' + JSON.stringify(payload) }) }).catch(function () {});
      } catch (_) {}
    }
    // Only the popup leaves the official toolbar. Its body-level stacking context
    // keeps it above the usage summary even when the composer creates its own layer.
    function mountExplorePopover(button, popup) {
      // 增强整体关闭（CodeBuddy）：弹层不挂载，但保持返回契约，调用方不必到处判空。
      if (CAPS.enhance === false) return { close: function () {}, open: function () {}, destroy: function () {} };
      mountPersistentOverlay(popup);
      var timer = null;
      var listeners = [];
      function listen(target, name, handler, options) {
        target.addEventListener(name, handler, options);
        listeners.push(function () { target.removeEventListener(name, handler, options); });
      }
      function cancelClose() { if (timer) { clearTimeout(timer); timer = null; } }
      function close() { cancelClose(); popup.classList.remove('is-open'); button.setAttribute('aria-expanded', 'false'); }
      function open() {
        cancelClose();
        var rect = button.getBoundingClientRect();
        if (!button.isConnected || !rect.width || !rect.height) return close();
        var width = popup.getBoundingClientRect().width;
        popup.style.left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2)) + 'px';
        popup.style.bottom = Math.max(8, window.innerHeight - rect.top + 10) + 'px';
        popup.classList.add('is-open');
        button.setAttribute('aria-expanded', 'true');
      }
      function delayedClose() { cancelClose(); timer = setTimeout(close, 120); }
      button.setAttribute('aria-expanded', 'false');
      listen(button, 'mouseenter', open);
      listen(button, 'mouseleave', delayedClose);
      listen(button, 'keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault(); event.stopPropagation();
          if (popup.classList.contains('is-open')) close(); else open();
        }
        if (event.key === 'Escape') { event.stopPropagation(); close(); }
      });
      listen(popup, 'mouseenter', cancelClose);
      listen(popup, 'mouseleave', delayedClose);
      listen(popup, 'mousedown', function (event) { event.preventDefault(); event.stopPropagation(); });
      ['click', 'pointerdown', 'pointerup', 'keyup', 'keypress'].forEach(function (name) {
        listen(popup, name, function (event) { event.stopPropagation(); });
      });
      listen(popup, 'keydown', function (event) { event.stopPropagation(); if (event.key === 'Escape') { close(); button.focus(); } });
      listen(window, 'resize', close);
      listen(document, 'scroll', function (event) { if (!popup.contains(event.target)) close(); }, true);
      listen(document, 'pointerdown', function (event) { if (!button.contains(event.target) && !popup.contains(event.target)) close(); }, true);
      return { close: close, open: open, destroy: function () { close(); listeners.forEach(function (remove) { remove(); }); popup.remove(); } };
    }
    function acMenuClose() {
      qpDiag('menu:close:before', { menuClass: exploreBtn.className });
      exploreMenu.close();
      qpDiag('menu:close:after', { menuClass: exploreBtn.className });
    }
    exploreBtn.style.display = 'none'; // 找到可见会话输入区并完成定位后才显示，避免登录页出现悬空按钮。

    /* ———— 会话模块（session）：暂存提示词、会话消息索引、选中文字引用 & 快捷短语 ————
     * 暂存提示词/快捷短语由 daemon 持久化；消息索引开关保存在渲染器 localStorage。
     * stash 按钮显隐受「暂存提示词」开关影响；explore 按钮与面板选项受「快捷短语」开关/列表影响。 */
    var MESSAGE_NAV_ENABLED_KEY = 'workdaddy.session.messageNavigationEnabled';
    var SELECTION_QUOTE_ENABLED_KEY = 'workdaddy.session.selectionQuoteEnabled';
    var FORK_ENABLED_KEY = 'workdaddy.session.forkEnabled';
    var COMPOSER_STATS_ENABLED_KEY = 'workdaddy.session.composerStatsEnabled';
    var FORK_OPEN_KEY = 'workdaddy.session.pendingForkOpen.' + PROFILE_ID;
    function readMessageNavigationEnabled() {
      try { return localStorage.getItem(MESSAGE_NAV_ENABLED_KEY) !== '0'; } catch (_) { return true; }
    }
    function writeMessageNavigationEnabled(enabled) {
      try { localStorage.setItem(MESSAGE_NAV_ENABLED_KEY, enabled ? '1' : '0'); } catch (_) {}
    }
    function readSelectionQuoteEnabled() {
      try { return localStorage.getItem(SELECTION_QUOTE_ENABLED_KEY) !== '0'; } catch (_) { return true; }
    }
    function writeSelectionQuoteEnabled(enabled) {
      try { localStorage.setItem(SELECTION_QUOTE_ENABLED_KEY, enabled ? '1' : '0'); } catch (_) {}
    }
    function readForkEnabled() {
      try { return localStorage.getItem(FORK_ENABLED_KEY) !== '0'; } catch (_) { return true; }
    }
    function writeForkEnabled(enabled) {
      try { localStorage.setItem(FORK_ENABLED_KEY, enabled ? '1' : '0'); } catch (_) {}
    }
    function readComposerStatsEnabled() {
      try { return localStorage.getItem(COMPOSER_STATS_ENABLED_KEY) !== '0'; } catch (_) { return true; }
    }
    function writeComposerStatsEnabled(enabled) {
      try { localStorage.setItem(COMPOSER_STATS_ENABLED_KEY, enabled ? '1' : '0'); } catch (_) {}
    }
    var sessState = {
      stash: true,
      messageNav: readMessageNavigationEnabled(),
      selectionQuote: readSelectionQuoteEnabled(),
      fork: readForkEnabled(),
      composerStats: readComposerStatsEnabled(),
      phrase: true,
      themeTakeover: false,
      phrases: [],
      qpBatch: false,
      qpSel: {},
    };
    var sessLastExploreSig = ''; // 面板选项渲染签名（内容未变不重建保留 tooltip 状态）
    var sessLastQpSig = ''; // 增强页列表渲染签名（内容/批量模式/选中集未变不重建）
    // 上游 1.2.19：拖动排序器的清理句柄（每次重建列表先拆旧的，避免事件处理器跨版本堆积/泄漏）。
    var qpSortCleanup = null;
    var sessReadSerial = 0, sessWriting = false;
    function sessionControlsState(locked, failed) {
      if (themePane && themePane.dataset.built && CAPS.themeTakeover !== false) {
        syncAppearanceRead(locked, failed);
      }
      if (!enhancePane || !enhancePane.dataset.built) return;
      enhancePane.querySelectorAll('#wbs-sess-stash,#wbs-sess-phrase').forEach(function (sw) { sw.disabled = locked; });
      var feedback = enhancePane.querySelector('.wd-enh-feedback');
      feedback.hidden = !failed;
      enhancePane.querySelector('#wbs-qp-area').inert = locked;
    }
    function applySessionModule(d) {
      if (!d || !d.ok) return;
      sessReadSerial++;
      sessionControlsState(sessWriting, false);
      sessState.stash = !!d.stashEnabled;
      sessState.phrase = !!d.phraseEnabled;
      sessState.themeTakeover = CAPS.themeTakeover !== false && d.themeTakeoverEnabled === true;
      sessState.phrases = Array.isArray(d.phrases) ? d.phrases : [];
      // 同步 UI：会话开关 + 快捷短语列表区显隐
      var pane0 = enhancePane;
      var swS = pane0 && pane0.querySelector('#wbs-sess-stash');
      var swN = pane0 && pane0.querySelector('#wbs-sess-message-nav');
      var swQ = pane0 && pane0.querySelector('#wbs-sess-selection-quote');
      var swF = pane0 && pane0.querySelector('#wbs-sess-fork');
      var swC = pane0 && pane0.querySelector('#wbs-sess-composer-stats');
      var swP = pane0 && pane0.querySelector('#wbs-sess-phrase');
      var area = pane0 && pane0.querySelector('#wbs-qp-area');
      if (swS) swS.checked = !!sessState.stash;
      if (swN) swN.checked = !!sessState.messageNav;
      if (swQ) swQ.checked = !!sessState.selectionQuote;
      if (swF) swF.checked = !!sessState.fork;
      if (swC) swC.checked = !!sessState.composerStats;
      composerStats.setEnabled(!!sessState.composerStats);
      if (swP) swP.checked = !!sessState.phrase;
      var themeSwitch = themePane && themePane.querySelector('#wbs-theme-takeover');
      if (themeSwitch) themeSwitch.checked = sessState.themeTakeover;
      syncThemeTakeoverVisibility(sessState.themeTakeover);
      // 开关确认和异步设置回填也要启动图库加载，不能只在切换主题页时加载。
      syncWallpaperCardVisibility('nebula');
      // The switch controls the composer entry, not access to the saved library.
      if (area) area.style.display = '';
      Object.keys(sessState.qpSel).forEach(function (id) {
        if (!sessState.phrases.some(function (ph) { return ph.id === id; })) delete sessState.qpSel[id];
      });
      if (!sessState.phrases.length) sessState.qpBatch = false;
      renderQpList();
      renderExploreOptions();
      syncStash(); // 刷新输入框两个按钮的显隐（受开关影响）
    }
    function syncSessionModule() {
      if (sessWriting) { sessionControlsState(true, false); return; }
      var serial = ++sessReadSerial;
      sessionControlsState(true, false);
      return api('/api/session-module').then(function (d) {
        if (serial !== sessReadSerial) return;
        if (!d || !d.ok || typeof d.stashEnabled !== 'boolean' || typeof d.phraseEnabled !== 'boolean' || !Array.isArray(d.phrases)) throw new Error('读取失败');
        applySessionModule(d);
      }).catch(function () {
        if (serial === sessReadSerial) sessionControlsState(true, true);
      });
    }
    /** 开关切换：写 daemon 并回应用户界（设置失败回滚 UI 状态） */
    function setSessionSwitchWire(name, el) {
      var v = !!el.checked;
      if (sessWriting) { el.checked = !v; return; }
      sessWriting = true;
      sessReadSerial++;
      sessionControlsState(true, false);
      el.disabled = true;
      return api('/api/session-module-set', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: name, enabled: v }),
      }).then(function (d) {
        if (!d || !d.ok || d[name] !== v) throw new Error((d && d.error) || 'daemon 未确认');
        sessWriting = false;
        el.disabled = false;
        applySessionModule(d);
      }).catch(function (e) {
        sessWriting = false;
        el.checked = !v;
        el.disabled = false;
        toast('设置失败: ' + (e.message || e), true, root);
        return syncSessionModule();
      });
    }

    // 轻量选区引用：只保存当前选中的文字，通过 WorkBuddy 官方 content-block 请求插入输入框。
    // 不复制 Codex 的 locator/回复标注协议，避免依赖脆弱的内部状态。
    var selectionQuoteButton = null;
    var selectionQuotePending = null;
    var selectionQuoteFrame = null;
    var SELECTION_QUOTE_MAX_LENGTH = 12000;
    /* WorkBuddy 的 selection-quote renderer 会通过 InputContextTag 自己渲染消息图标。 */

    function selectionQuoteElement(range) {
      if (!range || !range.commonAncestorContainer) return null;
      var node = range.commonAncestorContainer;
      var element = node.nodeType === 1 ? node : node.parentElement;
      if (!element || !element.closest) return null;
      if (element.closest('.wbs-root,.wbs-selection-quote-btn,textarea,input')) return null;
      var editable = element.closest('[contenteditable="true"]');
      var composer = findComposer();
      if (editable && composer && editable === composer) return null;
      return element.closest(
        '[data-message-id],[data-message-request-id],.cb-message,.cr-message,.cr-message-content,' +
        '[class*="message-content"],[class*="messageContent"],[class*="message-bubble"],[class*="messageBubble"]'
      ) || element.closest('.cr-document[data-root-id]');
    }

    function selectionQuoteBlock(text) {
      return {
        type: 'resource_link',
        name: '引用文本',
        uri: 'selection://document-selection',
        _meta: {
          displayAsPhrase: true,
          displayAsContext: false,
          displayText: '引用文本',
          selectionQuote: true,
          mentionType: 'selection',
          selectedText: text,
          title: '引用文本',
        },
      };
    }

    function hideSelectionQuoteButton() {
      if (selectionQuoteButton) selectionQuoteButton.style.display = 'none';
      selectionQuotePending = null;
    }

    function updateSelectionQuoteButton() {
      selectionQuoteFrame = null;
      if (!alive || !sessState.selectionQuote || !selectionQuoteButton) return;
      var sel = window.getSelection && window.getSelection();
      if (!sel || sel.rangeCount < 1 || sel.isCollapsed) return hideSelectionQuoteButton();
      var range = sel.getRangeAt(0);
      var message = selectionQuoteElement(range);
      var text = String(sel.toString() || '').trim();
      if (!message || !text || text.length > SELECTION_QUOTE_MAX_LENGTH) return hideSelectionQuoteButton();
      var rect = range.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0 || rect.bottom < 0 || rect.top > window.innerHeight) {
        return hideSelectionQuoteButton();
      }
      selectionQuotePending = { text: text, rect: rect };
      selectionQuoteButton.style.display = 'inline-flex';
      var buttonRect = selectionQuoteButton.getBoundingClientRect();
      var left = Math.max(8, Math.min(window.innerWidth - buttonRect.width - 8, rect.right - buttonRect.width));
      var top = rect.top - buttonRect.height - 8;
      if (top < 8) top = Math.min(window.innerHeight - buttonRect.height - 8, rect.bottom + 8);
      selectionQuoteButton.style.left = Math.round(left) + 'px';
      selectionQuoteButton.style.top = Math.round(Math.max(8, top)) + 'px';
    }

    function scheduleSelectionQuoteButton() {
      if (selectionQuoteFrame !== null) return;
      var request = window.requestAnimationFrame || function (callback) { return setTimeout(callback, 40); };
      selectionQuoteFrame = request(updateSelectionQuoteButton);
    }

    function insertSelectionQuote() {
      var pending = selectionQuotePending;
      if (!pending || !pending.text) return;
      hideSelectionQuoteButton();
      var adapter = null;
      try { adapter = window.__wbsAdapter || findWbsAdapter(); } catch (_) {}
      if (!adapter || typeof adapter.requestInsertContentBlocks !== 'function') {
        toast('当前输入框暂不支持引用插入', true, root);
        return;
      }
      var request = { contentBlocks: [selectionQuoteBlock(pending.text)] };
      try {
        Promise.resolve(adapter.requestInsertContentBlocks(request)).catch(function () {
          toast('引用插入失败，请重试', true, root);
        });
      } catch (_) {
        toast('引用插入失败，请重试', true, root);
      }
    }

    function setupSelectionQuote() {
      if (!document.body) return;
      if (!sessState.selectionQuote) hideSelectionQuoteButton();
      if (!selectionQuoteButton) {
        selectionQuoteButton = el('button', 'wbs-selection-quote-btn');
        selectionQuoteButton.type = 'button';
        selectionQuoteButton.setAttribute('aria-label', '引用文本');
        selectionQuoteButton.textContent = '引用文本';
        document.body.appendChild(selectionQuoteButton);
        applyI18n(selectionQuoteButton);
        listen(selectionQuoteButton, 'pointerdown', function (event) {
          if (event.preventDefault) event.preventDefault();
          if (event.stopPropagation) event.stopPropagation();
        });
        listen(selectionQuoteButton, 'click', function (event) {
          if (event.preventDefault) event.preventDefault();
          if (event.stopPropagation) event.stopPropagation();
          insertSelectionQuote();
        });
      }
      listen(document, 'selectionchange', scheduleSelectionQuoteButton);
      listen(document, 'mouseup', scheduleSelectionQuoteButton);
      listen(window, 'scroll', scheduleSelectionQuoteButton, true);
      listen(window, 'resize', scheduleSelectionQuoteButton);
      listen(document, 'keydown', function (event) {
        if (event.key === 'Escape') hideSelectionQuoteButton();
      });
      registerDisposer(function () {
        if (selectionQuoteFrame !== null) {
          var cancel = window.cancelAnimationFrame || clearTimeout;
          try { cancel(selectionQuoteFrame); } catch (_) {}
          selectionQuoteFrame = null;
        }
        if (selectionQuoteButton) { selectionQuoteButton.remove(); selectionQuoteButton = null; }
        selectionQuotePending = null;
      });
    }
    /* 上游 1.2.19：增强页快捷短语拖动排序器（FLIP 动画 + 自动滚动 + Esc 取消 + 提交失败回滚）。
     * 本地为自研列表结构（.wbs-qp-row[data-id] + [data-qp-drag] 手柄），故按本地 DOM 约定重写，
     * 不改上游原文（上游 hunk 依赖其自身的 renderQpList 结构，照抄会错位）。
     * 返回一个 cleanup 函数：重建列表前调用，摘掉 document/window 级监听，防止处理器堆积。 */
    function createQuickPhraseSorter(list, commit, reportError) {
      var dragging = null, original = [], saving = false, disposed = false;
      var listeners = [], animations = new Map(), scrollFrame = null, pointerY = 0;
      function listen(target, name, handler, options) {
        target.addEventListener(name, handler, options);
        listeners.push(function () { target.removeEventListener(name, handler, options); });
      }
      function rows() { return Array.prototype.slice.call(list.querySelectorAll('.wbs-qp-row')); }
      function cancelAnimations() { animations.forEach(function (a) { a.cancel(); }); animations.clear(); }
      function move(change) {
        var items = rows();
        var tops = items.map(function (row) { return row.getBoundingClientRect().top; });
        cancelAnimations();
        var scrollTop = list.scrollTop;
        change();
        list.scrollTop = scrollTop;
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        items.forEach(function (row, index) {
          var delta = tops[index] - row.getBoundingClientRect().top;
          if (row === dragging || !delta || !row.animate) return;
          var animation = row.animate(
            [{ transform: 'translateY(' + delta + 'px)' }, { transform: 'translateY(0)' }],
            { duration: 160, easing: 'cubic-bezier(.2,.8,.2,1)' }
          );
          animations.set(row, animation);
          animation.onfinish = function () { if (animations.get(row) === animation) animations.delete(row); };
        });
      }
      function preview(y) {
        if (!dragging) return;
        var localY = y - list.getBoundingClientRect().top - list.clientTop + list.scrollTop;
        var before = null;
        var items = rows();
        for (var i = 0; i < items.length; i++) {
          if (items[i] === dragging) continue;
          if (localY < items[i].offsetTop + items[i].offsetHeight / 2) { before = items[i]; break; }
        }
        if (dragging.nextElementSibling === before) return;
        move(function () { list.insertBefore(dragging, before); });
      }
      function stopScroll() { if (scrollFrame !== null) cancelAnimationFrame(scrollFrame); scrollFrame = null; }
      function scrollStep() {
        scrollFrame = null;
        if (!dragging) return;
        var rect = list.getBoundingClientRect(), edge = Math.min(28, rect.height / 4);
        var speed = pointerY < rect.top + edge ? -6 : pointerY > rect.bottom - edge ? 6 : 0;
        if (!speed || pointerY < rect.top || pointerY > rect.bottom) return;
        var previous = list.scrollTop;
        list.scrollTop = Math.max(0, Math.min(list.scrollHeight - list.clientHeight, previous + speed));
        if (list.scrollTop !== previous) { preview(pointerY); scrollFrame = requestAnimationFrame(scrollStep); }
      }
      function finish() {
        stopScroll();
        if (dragging) dragging.classList.remove('wbs-qp-dragging');
        dragging = null;
      }
      function restore(order) { move(function () { order.forEach(function (row) { list.appendChild(row); }); }); }
      function cancel() { if (!dragging) return; finish(); restore(original); }
      rows().forEach(function (row) {
        var handle = row.querySelector('[data-qp-drag]');
        if (!handle) return;
        listen(handle, 'dragstart', function (event) {
          event.stopPropagation();
          if (saving || disposed) { event.preventDefault(); return; }
          cancelAnimations();
          original = rows();
          dragging = row;
          if (event.dataTransfer) {
            event.dataTransfer.setData('text/plain', row.getAttribute('data-id'));
            event.dataTransfer.effectAllowed = 'move';
            var rect = row.getBoundingClientRect();
            if (event.dataTransfer.setDragImage) event.dataTransfer.setDragImage(row, event.clientX - rect.left, event.clientY - rect.top);
          }
          row.classList.add('wbs-qp-dragging');
        });
        listen(handle, 'dragend', function (event) { event.stopPropagation(); cancel(); });
      });
      listen(list, 'dragover', function (event) {
        if (!dragging) return;
        event.preventDefault(); event.stopPropagation();
        if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
        pointerY = event.clientY;
        preview(pointerY);
        if (scrollFrame === null) scrollFrame = requestAnimationFrame(scrollStep);
      });
      listen(list, 'dragleave', function (event) { if (!list.contains(event.relatedTarget)) stopScroll(); });
      listen(list, 'drop', function (event) {
        if (!dragging) return;
        event.preventDefault(); event.stopPropagation();
        preview(event.clientY);
        var ordered = rows(), previous = original.slice();
        finish();
        if (ordered.every(function (row, i) { return row === previous[i]; })) return;
        saving = true;
        list.setAttribute('aria-busy', 'true');
        Promise.resolve()
          .then(function () { return commit(ordered.map(function (row) { return row.getAttribute('data-id'); })); })
          .catch(function (error) { if (!disposed) { restore(previous); reportError(error); } })
          .finally(function () { saving = false; if (!disposed) list.removeAttribute('aria-busy'); });
      });
      listen(document, 'keydown', function (event) {
        if (dragging && event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); cancel(); }
      }, true);
      listen(window, 'blur', cancel);
      return function () {
        disposed = true; finish(); cancelAnimations(); list.removeAttribute('aria-busy');
        listeners.forEach(function (remove) { remove(); });
      };
    }
    /** 增强页快捷短语列表渲染（含批量模式） */
    function renderQpList() {
      var pane1 = enhancePane;
      var listEl = pane1 && pane1.querySelector('#wbs-qp-list');
      if (!listEl) return;
      var phrases = sessState.phrases || [];
      // 签名去重：内容/批量模式/选中集无变化则不重建 DOM（防 hover 闪烁与 checkbox 抖动）
      var sig = (sessState.qpBatch ? 'B' : 'b') + '|' +
        Object.keys(sessState.qpSel).sort().join(',') + '|' +
        (phrases.length ? phrases.map(function (p) { return p.id + ':' + p.text; }).join('|') : 'empty');
      if (sig === sessLastQpSig) return;
      sessLastQpSig = sig;
      var barEl = pane1.querySelector('#wbs-qp-batchbar');
      var countEl = pane1.querySelector('#wbs-qp-batch-count');
      var batchBtn = pane1.querySelector('#wbs-qp-batch');
      var importBtn = pane1.querySelector('#wbs-qp-import');
      var addBtn = pane1.querySelector('#wbs-qp-add');
      var allBtn = pane1.querySelector('#wbs-qp-checkall');
      var selectedCount = Object.keys(sessState.qpSel).length;
      pane1.querySelector('#wd-qp-total').textContent = String(phrases.length);
      pane1.querySelector('.wd-qp-summary').hidden = sessState.qpBatch;
      listEl.classList.toggle('wd-qp-selecting', sessState.qpBatch);
      if (qpSortCleanup) { try { qpSortCleanup(); } catch (_) {} qpSortCleanup = null; }
      if (barEl) barEl.style.display = sessState.qpBatch ? 'inline-flex' : 'none';
      if (batchBtn) batchBtn.style.display = (sessState.qpBatch || !phrases.length) ? 'none' : '';
      if (importBtn) importBtn.style.display = sessState.qpBatch ? 'none' : '';
      if (addBtn) addBtn.style.display = sessState.qpBatch ? 'none' : '';
      if (countEl) countEl.textContent = '已选 ' + selectedCount;
      if (allBtn) allBtn.textContent = (sessState.qpBatch && phrases.length && selectedCount === phrases.length) ? '取消全选' : '全选';
      ['#wbs-qp-copy', '#wbs-qp-export', '#wbs-qp-batch-del'].forEach(function (selector) {
        var action = pane1.querySelector(selector);
        if (action) action.style.display = selectedCount ? '' : 'none';
      });
      if (!phrases.length) {
        listEl.innerHTML = '<div class="wbs-qp-empty">暂无快捷短语，点击「+ 新增」添加</div>';
        return;
      }
      var html = '';
      for (var i = 0; i < phrases.length; i++) {
        var ph = phrases[i];
        var checked = sessState.qpSel[ph.id] ? ' checked' : '';
        var cb = sessState.qpBatch ? '<input type="checkbox" class="wbs-qp-check" aria-labelledby="wd-qp-text-' + i + '" data-id="' + escAttr(ph.id) + '"' + checked + '>' : '';
        // 上游 1.2.19：非批量模式下提供拖动手柄（批量模式下拖动会与勾选/全选交互打架 ⇒ 不渲染）。
        var handle = sessState.qpBatch ? '' : '<span class="wbs-qp-drag" data-qp-drag draggable="true" title="拖动排序">' + QP_DRAG_SVG + '</span>';
        html +=
          '<div class="wbs-qp-row" data-id="' + escAttr(ph.id) + '">' +
          handle +
          cb +
          '<span class="wbs-qp-text" id="wd-qp-text-' + i + '" data-wbs-i18n-skip title="' + escAttr(ph.text) + '">' + esc(ph.text) + '</span>' +
          '<span class="wbs-qp-actions">' +
          '<button type="button" class="wbs-qp-icon-btn" data-qp-edit="' + escAttr(ph.id) + '" title="编辑">' + MODEL_EDIT_SVG + '</button>' +
          '<button type="button" class="wbs-qp-icon-btn wbs-qp-del" data-qp-del="' + escAttr(ph.id) + '" title="删除">' + TRASH_SVG + '</button>' +
          '</span>' +
          '</div>';
      }
      // 上游 1.2.19：重建列表会丢滚动位置 ⇒ 先存后还。
      var listScrollTop = listEl.scrollTop;
      listEl.innerHTML = html;
      listEl.scrollTop = listScrollTop;
      if (!sessState.qpBatch) {
        qpSortCleanup = createQuickPhraseSorter(listEl, function (ordered) {
          return api('/api/quick-phrase-reorder', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ ids: ordered }),
          }).then(function (d) {
            if (!d || !d.ok) throw new Error((d && d.error) || 'daemon 未确认');
            applySessionModule(d);
          });
        }, function (error) {
          toast('排序失败: ' + (error.message || error), true, root);
          syncSessionModule();
        });
      }
      var checks = listEl.querySelectorAll('.wbs-qp-check');
      for (var c = 0; c < checks.length; c++) {
        checks[c].addEventListener('change', function () {
          var qid = this.getAttribute('data-id');
          if (this.checked) sessState.qpSel[qid] = 1;
          else delete sessState.qpSel[qid];
          var index = Array.prototype.indexOf.call(checks, this);
          renderQpList();
          var next = listEl.querySelectorAll('.wbs-qp-check')[index];
          if (next) next.focus({ preventScroll: true });
        });
      }
      var edits = listEl.querySelectorAll('[data-qp-edit]');
      for (var e2 = 0; e2 < edits.length; e2++) {
        edits[e2].addEventListener('click', function (ev) { ev.stopPropagation(); openQpEdit(this.getAttribute('data-qp-edit')); });
      }
      var dels = listEl.querySelectorAll('[data-qp-del]');
      for (var d2 = 0; d2 < dels.length; d2++) {
        dels[d2].addEventListener('click', function (ev) { ev.stopPropagation(); confirmQpDelete([this.getAttribute('data-qp-del')]); });
      }
    }
    /** 发送按钮面板选项 = 快捷短语列表；点击项经 CDP 发送该短语（替换式，发完默认关面板） */
    function renderExploreOptions() {
      var listHost = explorePopover && explorePopover.querySelector('#wbs-explore-list');
      if (!listHost) return;
      var phrases = sessState.phrases || [];
      // 渲染签名去重：短语内容无变化则不重建 DOM（syncStash 高频调用会摧毁 tooltip 的显示状态/绑定 → 闪烁）
      var sig = phrases.length ? phrases.map(function (p) { return p.id + ':' + p.text; }).join('|') : 'empty';
      if (sig === sessLastExploreSig) return;
      sessLastExploreSig = sig;
      if (!phrases.length) {
        listHost.innerHTML = '<div class="wbs-qp-empty wbs-qp-empty-menu">暂无快捷短语</div>';
        return;
      }
      var html = '';
      for (var i = 0; i < phrases.length; i++) {
        var ph = phrases[i];
        html += '<div class="wbs-explore-item" data-qp-send="' + escAttr(ph.id) + '">' +
          '<span class="wbs-explore-it" data-wbs-i18n-skip>' + esc(ph.text) + '</span>' +
          // 上游 1.2.19「仅插入」：与整行点击（替换并发送）并列，插到光标处不发送，避免误发。
          '<span class="wbs-explore-ins" data-qp-insert="' + escAttr(ph.id) + '" title="仅插入（不发送）">' + QP_INSERT_SVG + '</span>' +
          '<span class="wbs-explore-tip"><span class="wbs-explore-tip-body" data-wbs-i18n-skip>' + esc(ph.text) + '</span></span>' +
          '</div>';
      }
      listHost.innerHTML = html;
      var items = listHost.querySelectorAll('[data-qp-send]');
      for (var k = 0; k < items.length; k++) {
        (function (itemK) {
          // tooltip 显隐由 JS 管理（mouseenter/mouseleave + 延迟隐藏），保证 选项→气泡 hover 连续，无闪烁
          var tipK = itemK.querySelector('.wbs-explore-tip');
          var hideTimer = null;
          function showTip() {
            if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
            tipK.style.opacity = '1';
            tipK.style.visibility = 'visible';
            tipK.style.pointerEvents = 'auto';
          }
          function hideTip() {
            tipK.style.opacity = '0';
            tipK.style.visibility = 'hidden';
            tipK.style.pointerEvents = 'none';
          }
          function hideTipDelayed() {
            if (hideTimer) clearTimeout(hideTimer);
            hideTimer = setTimeout(hideTip, 120);
          }
          if (tipK) {
            itemK.addEventListener('mouseenter', showTip);
            itemK.addEventListener('mouseleave', hideTipDelayed);
            tipK.addEventListener('mouseenter', function () { if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; } });
            tipK.addEventListener('mouseleave', hideTipDelayed);
          }
          // 上游 1.2.19「仅插入」：插到当前光标处不发送（与本行点击的「替换并发送」区分）。
          // ⚠️ 本地 findComposer 已存在；无输入框时只提示不发请求，避免 daemon 侧白失败。
          var insertK = itemK.querySelector('[data-qp-insert]');
          if (insertK) insertK.addEventListener('click', function (ev) {
            ev.preventDefault(); ev.stopPropagation();
            var iid = this.getAttribute('data-qp-insert');
            var insertPhrase = null;
            for (var m3 = 0; m3 < sessState.phrases.length; m3++) {
              if (sessState.phrases[m3].id === iid) { insertPhrase = sessState.phrases[m3]; break; }
            }
            if (!insertPhrase) return;
            var editor = findComposer();
            if (!editor) { toast('未找到输入框', true, root); return; }
            try { editor.focus(); } catch (_) {}
            api('/api/quick-phrase-insert', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ text: insertPhrase.text }),
            }).then(function (result) {
              if (!result || !result.ok) throw new Error((result && result.error) || 'daemon 未确认');
              acMenuClose();
            }).catch(function (e4) { toast('插入失败: ' + (e4.message || e4), true, root); });
          });
          itemK.addEventListener('click', function (eve) {
            qpDiag('click:start', { phraseId: itemK.getAttribute('data-qp-send'), target: eve.target && eve.target.className || '' });
            eve.stopPropagation();
            var pid = itemK.getAttribute('data-qp-send');
            var ph2 = null;
            for (var m2 = 0; m2 < sessState.phrases.length; m2++) {
              if (sessState.phrases[m2].id === pid) { ph2 = sessState.phrases[m2]; break; }
            }
            if (!ph2) return;
            acMenuClose();
            qpDiag('api:send', { phraseId: pid });
            api('/api/quick-phrase-send', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ text: ph2.text }),
            }).then(function (d) {
              if (!d || !d.ok) toast('发送失败: ' + ((d && d.error) || 'daemon 未确认'), true, root);
            }).catch(function (e3) { toast('发送失败: ' + (e3.message || e3), true, root); });
          });
        })(items[k]);
      }
    }
    // 面板内小型模态的统一焦点管理：aria-labelledby / 初始焦点 / Tab 环绕 / Escape / 焦点还原。
    var qpDialogSeq = 0;
    function closePhraseDialogs() {
      if (!panel) return;
      panel.querySelectorAll('#wbs-qp-edit-modal,#wbs-qp-del-modal').forEach(function (mask) {
        if (mask.__wbsQpClose) mask.__wbsQpClose(false);
      });
    }
    function setupQpDialogFocus(mask, dialog, initialFocus) {
      var focusBefore = document.activeElement;
      var title = dialog && (dialog.querySelector('.wbs-login-modal-title') || dialog.querySelector('.wbs-modal-title'));
      if (title) {
        if (!title.id) title.id = 'wbs-qp-dialog-title-' + (++qpDialogSeq);
        dialog.setAttribute('aria-labelledby', title.id);
      }
      function close(restore) {
        document.removeEventListener('keydown', keyHandler, true);
        if (!mask.parentNode) return;
        mask.remove();
        if (restore !== false && focusBefore && focusBefore.isConnected) focusBefore.focus();
      }
      mask.__wbsQpClose = close;
      var keyHandler = function (event) {
        if (event.key === 'Escape') { event.preventDefault(); close(); return; }
        if (event.key !== 'Tab') return;
        var nodes = mask.querySelectorAll('button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])');
        if (!nodes.length) return;
        var first = nodes[0], last = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      };
      document.addEventListener('keydown', keyHandler, true);
      mask.__wbsKeyHandler = keyHandler;
      if (initialFocus) initialFocus.focus();
      return close;
    }

    /** 新增/编辑快捷短语弹窗（参考账号导出弹窗；textarea 最多 5 行 / 500 字） */
    function openQpEdit(id) {
      var editing = null;
      if (id) {
        for (var i4 = 0; i4 < sessState.phrases.length; i4++) {
          if (sessState.phrases[i4].id === id) { editing = sessState.phrases[i4]; break; }
        }
      }
      var mask = document.createElement('div');
      mask.className = 'wbs-panel-modal-mask';
      mask.id = 'wbs-qp-edit-modal';
      mask.innerHTML =
        '<div class="wbs-password-modal" role="dialog" aria-modal="true">' +
        '<div class="wbs-login-modal-title">' + (editing ? '编辑快捷短语' : '新增快捷短语') + '</div>' +
        '<label class="wbs-password-field"><textarea class="wbs-qp-textarea" id="wbs-qp-textarea" rows="5" placeholder="请输入快捷短语"></textarea></label>' +
        '<div class="wbs-password-error" id="wbs-qp-error" role="alert"></div>' +
        '<div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" id="wbs-qp-edit-cancel">取消</button>' +
        '<button class="wbs-modal-btn wbs-modal-ok" type="button" id="wbs-qp-edit-save">保存</button></div>' +
        '</div>';
      (panel || root).appendChild(mask);
      var ta = mask.querySelector('#wbs-qp-textarea');
      var err = mask.querySelector('#wbs-qp-error');
      if (editing) ta.value = editing.text;
      var closeQpEdit = setupQpDialogFocus(mask, mask.querySelector('[role="dialog"]'), ta);
      mask.querySelector('#wbs-qp-edit-cancel').addEventListener('click', closeQpEdit);
      mask.addEventListener('click', function (ev) { if (ev.target === mask) closeQpEdit(); });
      mask.querySelector('#wbs-qp-edit-save').addEventListener('click', function () {
        var text = ta.value;
        if (!text.trim()) { err.textContent = '短语不能为空'; return; }
        var save = this;
        save.disabled = true;
        ta.readOnly = true;
        var body = editing
          ? JSON.stringify({ id: editing.id, text: text })
          : JSON.stringify({ text: text });
        api(editing ? '/api/quick-phrase-update' : '/api/quick-phrase-add', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: body,
        }).then(function (d) {
          if (!d || !d.ok) throw new Error((d && d.error) || 'daemon 未确认');
          closeQpEdit();
          applySessionModule(d);
        }).catch(function (e5) { save.disabled = false; ta.readOnly = false; err.textContent = (e5.message || e5); });
      });
    }
    /** 删除二次确认弹窗（支持单选/批量） */
    function confirmQpDelete(ids) {
      var list = Array.isArray(ids) ? ids : [ids];
      if (!list.length) return;
      var mask = document.createElement('div');
      mask.className = 'wbs-modal-mask';
      mask.id = 'wbs-qp-del-modal';
      mask.innerHTML =
        '<div class="wbs-modal" role="dialog" aria-modal="true" aria-labelledby="wd-qp-heading" aria-describedby="wd-qp-body">' +
        '<div class="wbs-modal-title" id="wd-qp-heading">删除快捷短语</div>' +
        '<div class="wbs-modal-body" id="wd-qp-body"><div id="wd-qp-preview" data-wbs-i18n-skip>' + sessState.phrases.filter(function (ph) { return list.indexOf(ph.id) >= 0; }).map(function (ph) { return '<div>' + esc(ph.text) + '</div>'; }).join('') + '</div>' +
        '<p>' + panelText('将删除 ' + list.length + ' 条快捷短语，删除后无法恢复。', 'Permanently delete ' + list.length + (list.length === 1 ? ' phrase?' : ' phrases?')) + '</p></div>' +
        '<div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" id="wbs-qp-del-cancel">取消</button>' +
        '<button class="wbs-modal-btn wbs-modal-ok" type="button" id="wbs-qp-del-ok">删除</button></div>' +
        '</div>';
      (panel || root).appendChild(mask);
      setDecisionTone(mask, true);
      var ok = mask.querySelector('#wbs-qp-del-ok');
      var release = bindPanelLayer(mask, mask.querySelector('#wbs-qp-del-cancel'), closeQpDel);
      function closeQpDel(restore) { mask.remove(); release(restore); }
      mask.__wbsQpClose = closeQpDel;
      mask.querySelector('#wbs-qp-del-cancel').addEventListener('click', closeQpDel);
      mask.addEventListener('click', function (ev) { if (ev.target === mask) closeQpDel(); });
      ok.addEventListener('click', function () {
        if (!mask.isConnected || ok.disabled) return;
        var error = mask.querySelector('.wd-decision-error'); if (error) error.remove();
        mask.querySelector('#wbs-qp-del-cancel').focus();
        ok.disabled = true;
        api('/api/quick-phrase-delete', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ids: list }),
        }).then(function (d) {
          if (!d || !d.ok) throw new Error((d && d.error) || 'daemon 未确认');
          closeQpDel();
          if (sessState.qpBatch) { sessState.qpBatch = false; sessState.qpSel = {}; }
          applySessionModule(d);
        }).catch(function (e6) {
          if (!mask.isConnected) { toast('删除失败: ' + (e6.message || e6), true, root); return; }
          ok.disabled = false;
          decisionError(mask, panelText('删除失败，请重试。', 'Could not delete. Try again.'));
          mask.querySelector('#wbs-qp-del-cancel').focus();
        });
      });
    }

    // 定位输入框操作栏（含 voice-mic-wrap 的父容器）
    function findActionRow() {
      var mic = document.querySelector('.voice-mic-wrap');
      if (mic) return mic.parentElement;
      // 新版布局（无 voice-mic-wrap）：从输入框向上找最近的含按钮容器（操作栏），
      // 仅用于发送按钮状态监听，找不到不影响暂存按钮本身。
      var ed = findComposer();
      if (!ed) return null;
      var n = ed;
      for (var up = 0; up < 5 && n && n.parentElement; up++) {
        n = n.parentElement;
        if (!n.children || n.children.length < 2) continue;
        var hasBtn = false;
        for (var i = 0; i < n.children.length; i++) {
          var k0 = n.children[i];
          if (k0.tagName === 'BUTTON' || (k0.getAttribute && k0.getAttribute('role') === 'button')) { hasBtn = true; break; }
        }
        if (hasBtn) return n;
      }
      return null;
    }
    // 新版输入框右下角按钮组路径：
    // ... > div.conversation-input > div.cr-theme > div.cr-theme.cr-input-box >
    //   div.cr-input-box__main > div.cr-input-container-wrapper > div.cr-input-container >
    //   div.cr-input-toolbar > div.cr-input-toolbar__right
    // cr-input-toolbar__right 即输入框右下角按钮组的父容器（上下文用量/增强/模型/发送）。
    // 新版布局：两个插件按钮（暂存提示词、快捷短语）内联插到该容器最左侧（其他按钮左边）。
    // 老布局兜底：..._input-area-container_ > ... > div._spaceBetween_._inputBottom_ > div._item_._gapLarge_
    //（_inputBottom_ 下有两个按钮组：左侧工具组 class 含 _selector_、右侧发送按钮组 class 含 _gapLarge_，
    //  必须命中右侧 _gapLarge_ 组，排除 _selector_ 组）
    // 操作栏最右侧的「圆形可点击」元素才是发送按钮（左侧还可能有增强提示词/停止等圆形按钮）
    function findSendButton() {
      // Keep the localized label out of the selector literal for internationalized source checks.
      var sendLabel = '\u53d1\u9001';
      var official = document.querySelector('button.cr-send-button[aria-label="' + sendLabel + '"],button.cr-send-button:not(.cr-send-button--stop),button[aria-label="' + sendLabel + '"],[role="button"][aria-label="' + sendLabel + '"]');
      if (official && official.getBoundingClientRect) {
        var or = official.getBoundingClientRect(), os = getComputedStyle(official);
        if (or.width >= 16 && or.height >= 16 && or.bottom > 0 && os.display !== 'none' && os.visibility !== 'hidden') return official;
      }
      var row = findActionRow();
      if (!row || !row.children) return null;
      var kids = row.children;
      var matches = [];
      for (var i = 0; i < kids.length; i++) {
        var k = kids[i];
        if (k === stashBtn) continue; // 跳过自身（暂存按钮也是圆角可点击）
        var cs = getComputedStyle(k);
        var isClick = k.getAttribute && (k.getAttribute('role') === 'button' || k.tagName === 'BUTTON');
        var r = k.getBoundingClientRect();
        var w = r.width, h = r.height;
        if (!isClick || w < 16 || h < 16) continue;
        var circular = /%/.test(cs.borderRadius) || parseFloat(cs.borderRadius || '0') >= Math.min(w, h) / 2 - 3;
        if (circular) matches.push(k);
      }
      // 发送按钮始终在操作栏最右边（ microphone 右边、最末尾）
      if (matches.length) return matches[matches.length - 1];
      return kids[kids.length - 1] || null; // 兜底：最后一个子元素
    }
    // 发送按钮是否处于「禁用」态（输入框为空时官方会禁用它）
    function isSendDisabled(send) {
      if (!send) return false;
      if (send.disabled === true) return true;
      if (send.hasAttribute && send.hasAttribute('disabled')) return true;
      var ad = send.getAttribute && send.getAttribute('aria-disabled');
      if (ad === 'true' || ad === true) return true;
      var cls = (send.className || '').toString().toLowerCase();
      if (/(^|[\s_])disabled($|[\s_])/.test(cls) || cls.indexOf('is-disabled') >= 0 || cls.indexOf('ant-btn-disabled') >= 0) return true;
      return false;
    }
    // 新版或旧版内联工具栏存在时放进工具栏；带 voice-mic-wrap 的旧布局保持固定定位。
    function insertStash() {
      // 重新注入脚本时先移除旧版按钮（避免旧 SVG 图标/样式残留）
      var oldBtn = document.querySelector('.wbs-stash-inline');
      if (oldBtn && oldBtn !== stashBtn) oldBtn.remove();
      var oldExp = document.querySelector('.wbs-explore-inline');
      if (oldExp && oldExp !== exploreBtn) oldExp.remove();
      var mic0 = document.querySelector('.voice-mic-wrap');
      if (!mic0) {
        var toolbarMatch = WBS_COMPAT.findComposerToolbar(document);
        var row0 = toolbarMatch && toolbarMatch.element;
        if (isComposerAnchorVisible(row0)) {
          stashBtn.classList.add('wbs-stash-inline-inline');
          exploreBtn.classList.add('wbs-stash-inline-inline');
          exploreBtn.style.right = 'auto';
          exploreBtn.style.top = 'auto';
          if (stashBtn.parentElement !== row0) row0.insertBefore(stashBtn, row0.firstChild);
          // 探索按钮贴暂存按钮右侧
          if (exploreBtn.parentElement !== row0) row0.insertBefore(exploreBtn, stashBtn.nextSibling);
          return true;
        }
      }
      // 固定定位只在可见会话锚点存在时启用；页面切换后不能沿用旧工具栏。
      if (!positionStash()) return false;
      stashBtn.classList.remove('wbs-stash-inline-inline');
      exploreBtn.classList.remove('wbs-stash-inline-inline');
      if (stashBtn.parentElement !== document.body) document.body.appendChild(stashBtn);
      if (exploreBtn.parentElement !== document.body) document.body.appendChild(exploreBtn);
      return true;
    }
    function isComposerAnchorVisible(element) {
      if (!element || !element.isConnected) return false;
      var rect = element.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return false;
      if (element.checkVisibility && !element.checkVisibility({ checkVisibilityCSS: true })) return false;
      var css = getComputedStyle(element);
      return css.display !== 'none' && css.visibility !== 'hidden' && css.visibility !== 'collapse';
    }
    // 探索菜单按钮：位于暂存提示词按钮右侧（与暂存同款圆钮、发送图标，hover 悬浮菜单弹窗）
    function positionExplore() {
      var wr = parseFloat(stashBtn.style.right || '');
      if (!isFinite(wr)) return;
      exploreBtn.style.right = (wr - 38) + 'px'; // 32=按钮宽，6=gutter（贴暂存按钮右侧）
      exploreBtn.style.top = stashBtn.style.top || '0px';
    }
    // 使用实时主题变量，颜色变化由 CSS 继承处理，无需监听深浅色属性。
    // CodeBuddy 原生按钮宽 24px、文字放大后会溢出：把量到的宽度写进自定义属性，CSS 用它做展开宽度。
    function syncNativeStashLabelWidth() {
      if (!CAPS.nativeComposer) return;
      var label = stashBtn.querySelector('.wbs-stash-txt');
      var width = label && Math.ceil(label.scrollWidth);
      if (width > 0 && stashBtn.style.getPropertyValue('--wbs-stash-text-width') !== width + 'px') {
        stashBtn.style.setProperty('--wbs-stash-text-width', width + 'px');
      }
    }
    function applyThemeButtonColors() {
      // CodeBuddy 的 --wb-* 全不存在 ⇒ 走它自己的主按钮色变量，否则按钮会变透明。
      var bg = CAPS.nativeComposer ? 'var(--cb-button-primary)' : 'var(--wb-button-primary-bg)';
      var fg = CAPS.nativeComposer ? 'var(--cb-button-primary-foreground)' : 'var(--wb-button-primary-fg)';
      stashBtn.style.background = exploreBtn.style.background = bg;
      stashBtn.style.color = exploreBtn.style.color = fg;
    }
    function positionStash() {
      // 新版布局没有 voice-mic-wrap：操作栏按钮行位于输入框正下方（与输入框同祖先容器）。
      // 取该行最左按钮的左边为锚，top 与按钮行对齐——与 CN 端「操作栏最左」语义一致。
      var mic = document.querySelector('.voice-mic-wrap');
      if (!mic) {
        var ed0 = findComposer();
        // 通用 composer 查找有宽松兜底；插件显隐必须限定在会话输入区内。
        if (!isComposerAnchorVisible(ed0) || !ed0.closest('.conversation-input, .cr-input-box, [class*="_input-area-container_"]')) return false;
        var er0 = ed0.getBoundingClientRect();
        if (er0.width <= 0 || er0.height <= 0) { stashBtn.style.display = 'none'; return false; }
        var rowLeft = Infinity, rowTop = Infinity, rowH = 0, found = false;
        var n0 = ed0, depth = 0;
        while (n0 && n0 !== document.body && depth++ < 6) {
          n0 = n0.parentElement;
          if (!n0 || !n0.querySelectorAll || !n0.children) continue;
          var btns = n0.querySelectorAll('button,[role="button"],[class*="_ringClickable_"],[class*="_iconButton_"]');
          var row = [];
          for (var i = 0; i < btns.length; i++) {
            var k0 = btns[i];
            if (k0.classList && (k0.classList.contains('wbs-fab') || k0.classList.contains('wbs-stash-inline'))) continue;
            var r0 = k0.getBoundingClientRect();
            if (r0.width < 16 || r0.height < 16) continue;
            var cs0 = getComputedStyle(k0);
            if (cs0.visibility === 'hidden' || cs0.display === 'none') continue;
            var circ = /%/.test(cs0.borderRadius) || parseFloat(cs0.borderRadius || '0') >= Math.min(r0.width, r0.height) / 2 - 3;
            if (!circ) continue;
            // 只要「输入框同高区域下方、紧贴输入框底部」的操作栏按钮行，排除消息区/侧栏按钮
            if (r0.top < er0.top - 8 || r0.bottom > er0.bottom + 120) continue;
            row.push(r0);
          }
          if (row.length >= 2) {
            for (var j = 0; j < row.length; j++) {
              if (row[j].left < rowLeft) rowLeft = row[j].left;
              if (row[j].top < rowTop) rowTop = row[j].top;
              if (row[j].height > rowH) rowH = row[j].height;
            }
            found = true;
            break;
          }
        }
        var gap0 = 6;
        if (found) {
          stashBtn.style.right = (window.innerWidth - (rowLeft - gap0)) + 'px';
          stashBtn.style.top = (rowTop + Math.max(0, (rowH - 32) / 2)) + 'px';
        } else {
          // 回落：以输入框左边界为锚
          stashBtn.style.right = (window.innerWidth - (er0.left - gap0)) + 'px';
          stashBtn.style.top = (er0.top - 1) + 'px';
        }
        positionExplore();
        return true;
      }
      // 锚点：操作栏最左元素（row.children[0]），定位到它的左边——整个操作栏最左。
      // 用 right 锚定（CSS left:auto）：hover 时 width 增大 → 左边向左展开（参考 wbs-fab）。
      if (!isComposerAnchorVisible(mic)) return false;
      var row = mic.parentElement;
      if (!row || !row.children || !row.children.length) { stashBtn.style.display = 'none'; return false; }
      var firstChild = row.children[0]; // 操作栏最左元素（"上下文用量"按钮）
      var fr = firstChild.getBoundingClientRect();
      if (fr.width <= 0 || fr.height <= 0) { stashBtn.style.display = 'none'; return false; }
      var gap = 6;
      // 右边缘固定在 firstChild.left - gap，width 增大时左边向左伸出
      stashBtn.style.right = (window.innerWidth - (fr.left - gap)) + 'px';
      stashBtn.style.top = fr.top + 'px';
      positionExplore();
      return true;
    }
    function removeStash() {
      stashBtn.style.display = 'none';
    }
    // 是否在欢迎页（wb-home-page 或 main-content--welcome 存在即欢迎页）：
    // 用户要求欢迎页不展示暂存提示词按钮（欢迎页输入框只是快速提问入口，不需要暂存）。
    function isWelcomePage() {
      try {
        return !!(document.querySelector('.wb-home-page') || document.querySelector('.main-content--welcome'));
      } catch (_) { return false; }
    }
    // 是否该显示暂存按钮：直接看真正输入框是否有内容（修后 findComposer 不再误命中消息历史）。
    // WorkBuddy v5.3.8：空输入框下官方发送按钮 DOM 上不显式设置 disabled / is-disabled，
    // 显隐完全由「输入框是否有内容」决定，isSendDisabled 在空状态下检测不到。
    // 欢迎页一律不显示。
    function shouldShowStash() {
      if (isWelcomePage()) return false;
      var ed = findComposer();
      return composerHasContent(ed);
    }
    var composerStats = (function () {
      // 代际自清理：热重注入或 daemon 重启重挂产生多份实例时，只有最新代允许保留状态条与定时器，
      // 旧实例在下一次检查中发现代际过期即自停并移除 DOM（防止私有 el 被删后下一轮又 append 复活）。
      window.__wbsComposerStatsGen = (Number(window.__wbsComposerStatsGen) || 0) + 1;
      var gen = window.__wbsComposerStatsGen;
      function isLatestGen() { return window.__wbsComposerStatsGen === gen; }
      var registry = window.__wbsComposerStatsRegistry || (window.__wbsComposerStatsRegistry = []);
      var el = null, timer = null, enabled = false, sid = '', epoch = 0, busy = false;
      var lastCost = null, lastRead = 0, observed = 0, due = 0;
      var MODE_KEY = 'workdaddy.session.composerStatsMode', mode = 'stream';
      try {
        var saved = localStorage.getItem(MODE_KEY);
        if (saved === 'avg' || saved === 'e2e') mode = saved;
      } catch (_) {}
      function sessionId() {
        var id = (window.__wbsAdapter && window.__wbsAdapter.currentActiveSessionId) || getConversationId();
        return id && id !== 'unknown' && !/^title:/.test(id) ? id : '';
      }
      function currentStream() {
        if (typeof streamRate === 'undefined' || !streamRate) return null;
        var st = streamRate.status();
        return st.available && st.convId === sid ? st : null;
      }
      function draw() {
        if (!el || !enabled) return;
        var en = /^en/i.test(document.documentElement.lang || '');
        var sp = lastCost && lastCost.speed;
        // 半升级守卫：旧版 daemon 的 /api/session-cost 没有 speed 字段，不能静默显示 —。
        var backendOutdated = !!lastCost && !sp;
        var wall = mode === 'e2e', count = mode === 'avg' ? 30 : 5;
        var sample = sp && (wall ? sp.e2e : count === 5 ? sp.recent : sp);
        var rate = sample && typeof sample.overallTokPerSec === 'number' ? sample.overallTokPerSec : sample && sample.tokPerSec;
        var valid = typeof rate === 'number' && isFinite(rate);
        var st = currentStream(), live = !!(st && st.streaming);
        var hit = sample && sample.replyHitRate;
        var allHit = sample && sample.hitRate;
        var hitValid = typeof hit === 'number' && isFinite(hit) && hit >= 0 && hit <= 1;
        var allHitValid = typeof allHit === 'number' && isFinite(allHit) && allHit >= 0 && allHit <= 1;
        var pct = function (v) { return (v > 0 && v < 1 ? (Math.floor(v * 1000) / 10) : v * 100) + '%'; };
        // 口径不变：主读数仍是「仅正文回复轮」命中率；工具轮密集的窗口没有正文轮样本时，
        // 不冒充正文轮数据，而是把同源的「全部调用」命中率显式标注后给出，避免一律显示 — 被当成坏掉。
        var cache = !sample ? '—'
          : hitValid ? pct(hit)
          : allHitValid ? pct(allHit) + (en ? ' (incl. tools)' : '（含工具轮）')
          : (en ? 'No samples' : '无正文轮样本');
        var tag = wall ? '120s' : (en ? 'Last ' : '近') + count;
        // 结算后的真实数据：悬停随时可查，生成结束后主位展示；生成期间不冒充实时 tok/s。
        var tip = wall
          ? (en ? 'Completed output tokens in the last 120 seconds / 120 s (throughput including waiting).' : '近 120 秒完成的调用输出 ÷ 120 秒（产出吞吐，含等待时间）。')
          : (en ? 'Last ' + count + ' successful calls: output tokens / total call time including first-token wait, reasoning and tool arguments, excluding external tools.'
                : '最近 ' + count + ' 次成功调用：总输出 token ÷ 调用总耗时（含首字等待、推理与工具参数，不含外部工具执行）。');
        if (sample && sample.calls) {
          tip += valid ? (en ? ' Samples: ' : ' 样本：') + sample.calls + ' · ' + sample.output + ' tok / ' + (sample.genMs / 1000).toFixed(2) + ' s.'
            : (en ? ' No eligible samples.' : ' 暂无有效样本。');
          if (sample.tokPerSec !== null && sample.tokPerSec !== rate) {
            tip += (en ? ' Post-first-token generation ' : ' 首字后纯生成 ') + sample.tokPerSec.toFixed(1) + ' tok/s.';
          }
          if (sample.genMs && sample.genMs > sample.decodeMs) {
            tip += (en ? ' Avg first-token wait ' : ' 首字等待平均 ') + (sample.ttftMs / sample.calls / 1000).toFixed(2) + ' s'
              + (en ? ', share ' : '，占 ') + Math.round((sample.genMs - sample.decodeMs) / sample.genMs * 100) + '%'
              + (en ? '; overall throughput incl. wait ' : '；含等待整体吞吐 ') + (sample.overallTokPerSec ?? '—') + ' tok/s.';
          }
        }
        if (sp && sp.model) tip += ' ' + sp.model + (en ? '.' : '。');
        tip += en ? ' Cache: reply calls (message) only, reported reads / input in this window; tool-call rounds are excluded. Click to switch.'
          : ' 缓存：仅统计正文回复轮已上报的命中 token ÷ 输入 token，不含工具调用轮。点击切换统计范围。';
        if (hitValid && allHitValid && hit !== allHit) {
          tip += (en ? ' All-call cache (incl. tools): ' : ' 含工具调用的全部调用缓存：') + (allHit * 100).toFixed(1) + '%.';
        }
        if (sample && !hitValid) {
          tip += allHitValid
            ? (en ? ' No reply-round sample in this window; the displayed cache is all-call (incl. tools) and is labeled separately. '
                  : ' 本窗口没有正文回复轮样本，显示的是含工具调用轮的全部调用命中率（已单独标注，不与正文轮口径混用）。 ')
            : (en ? ' No cache samples in this window; cache rate is not guessed. '
                  : ' 本窗口没有任何缓存命中样本，缓存率不猜测。 ');
        }
        var text;
        if (live) {
          var flow = st.phase === 'text' && st.tokPerSec !== null
            ? (en ? '≈ ' : '≈ ') + st.tokPerSec.toFixed(1) + ' tok/s'
            : (en ? (st.phase === 'tool' ? 'Running tool' : 'Waiting for first token') : (st.phase === 'tool' ? '工具执行中' : '首字等待中'));
          // 实时阶段不显示缓存率：ACP usage 只给局部命中字段且无法区分工具调用与正文轮。
          text = (en ? 'Live ' : '实时 ') + flow;
          tip = (en ? 'Live visible-text tok/s, refreshed every second: streamed characters x a token/character ratio calibrated from pure-text server usage. Tool-call payloads are not streamed as text and are excluded; cache hit rate is withheld until settlement because ACP usage cannot separate reply rounds from tool rounds.'
                    : '实时可见文本流 tok/s（每秒刷新）：可见文本字符数 × 纯文本轮服务端 usage 校准的 token/字符系数；工具调用输出不推文本帧，不纳入实时统计。实时阶段不显示缓存率，因 ACP usage 无法区分正文回复轮与工具调用轮，结算后仅按正文回复轮统计。')
            + (en ? ' Settled stats: ' : ' 已结算真实统计：') + tip;
        } else if (backendOutdated) {
          text = tag + '  — · ' + (en ? 'Backend outdated' : '后端待更新');
          tip = (en
            ? 'The WorkDaddy backend did not return settled speed statistics (session-cost is missing the speed field). Update or restart WorkDaddy to enable last-5 / last-30 / 120s stats. '
            : '当前 WorkDaddy 后端未提供结算速率统计（session-cost 缺少 speed 字段），近5/近30/120s 无法显示。请更新或重启 WorkDaddy 后再查看。 ') + tip;
        } else {
          text = tag + '  ' + (valid ? rate.toFixed(1) + ' tok/s' : '—') + ' · ' + (en ? 'Cache ' : '缓存 ') + cache;
        }
        if (el.textContent !== text || el.title !== tip) {
          if (el.textContent !== text) el.textContent = text;
          el.title = tip;
          el.setAttribute('aria-label', text + '。' + tip);
        }
        el.classList.toggle('live', live);
      }
      function toggle() {
        mode = mode === 'stream' ? 'avg' : (mode === 'avg' ? 'e2e' : 'stream');
        try { localStorage.setItem(MODE_KEY, mode); } catch (_) {}
        draw();
      }
      function reset(id) {
        sid = id; epoch++; busy = false; lastCost = null; observed = 0; lastRead = 0; due = 0;
      }
      function place() {
        if (!isLatestGen()) { setEnabled(false); return false; }
        if (!enabled) return false;
        var match = WBS_COMPAT.findComposerToolbar(document), anchor = match && match.element;
        var area = anchor && anchor.closest('.conversation-input-area');
        var footer = area && area.querySelector(':scope > .conversation-input-area__disclaimer');
        // 找不到同一输入区的页脚时不回插工具栏，也不悬浮到别的会话上。
        if (!footer || !isComposerAnchorVisible(anchor) || !footer.querySelector('.wb-homepage-disclaimer')) {
          if (el && el.isConnected) el.remove();
          if (sid) reset('');
          return false;
        }
        var id = sessionId(), changed = id !== sid;
        if (changed) reset(id);
        // 每次挂载前都清扫非本实例持有的同 id 节点：两个按钮同处 grid-area 1/1 右对齐会完全重叠。
        var stale = document.querySelectorAll('#wbs-composer-stats');
        for (var i = 0; i < stale.length; i++) { if (stale[i] !== el) stale[i].remove(); }
        if (!el) {
          el = document.createElement('button');
          el.type = 'button'; el.id = 'wbs-composer-stats'; el.className = 'wbs-composer-stats';
          el.setAttribute('data-wbs-i18n-skip', '1');
          el.addEventListener('click', toggle);
        }
        if (el.parentNode !== footer) { footer.appendChild(el); changed = true; }
        if (changed) draw();
        return !!sid;
      }
      function readCost() {
        if (busy || !sid) return Promise.resolve();
        var request = epoch, id = sid;
        busy = true; lastRead = Date.now(); due = 0;
        return api('/api/session-cost?sessionId=' + encodeURIComponent(id) + '&rounds=10')
          .catch(function () { return null; }).then(function (r) {
            if (request !== epoch) return;
            busy = false;
            if (!enabled || id !== sessionId()) return;
            lastCost = r && r.ok && r.data && (!r.data.sessionId || r.data.sessionId === id) ? r.data : null;
            draw();
          });
      }
      function refresh() { return !document.hidden && place() ? readCost() : Promise.resolve(); }
      function tick() {
        if (!isLatestGen()) { setEnabled(false); return; }
        if (document.hidden || !place()) return;
        var st = currentStream(), now = Date.now();
        // 每秒只检查状态；结算后合并刷新，避开服务端 5 秒缓存，不逐帧扫描日志。
        if (st && st.turns !== observed) {
          observed = st.turns;
          if (!due) due = Math.max(lastRead + 5500, now + 500);
        }
        if (!lastRead || now - lastRead >= 30000 || (due && now >= due)) readCost();
        draw();
      }
      function setEnabled(v) {
        var next = !!v && isLatestGen();
        if (!next) {
          enabled = false;
          if (timer) { clearInterval(timer); timer = null; }
          if (el) { el.remove(); el = null; }
          reset(''); return;
        }
        if (enabled) return;
        enabled = true;
        refresh(); timer = setInterval(tick, 1000);
      }
      var ctrl = { setEnabled: setEnabled, sync: place, refresh: refresh, toggle: toggle };
      registry.push(ctrl);
      // 新实例启动时停掉注册表里所有历史代实例（不止 window.__wbsComposerStats 最后一个引用，杜绝漏网）。
      for (var ri = 0; ri < registry.length - 1; ri++) {
        try { if (registry[ri] && typeof registry[ri].setEnabled === 'function') registry[ri].setEnabled(false); } catch (e) {}
      }
      if (registry.length > 20) registry.splice(0, registry.length - 20);
      return ctrl;
    })();
    try { window.__wbsComposerStats = composerStats; } catch (_) {}
    composerStats.setEnabled(!!sessState.composerStats);
    registerDisposer(function () { composerStats.setEnabled(false); });
    var stashSyncThrottle;
    function syncStash() {
      if (!alive) return;
      if (CAPS.enhance === false) {
        // 增强能力整体关闭（CodeBuddy）：按钮不参与定位，直接摘掉，免得停在旧坐标上。
        stashBtn.remove();
        exploreBtn.remove();
        exploreMenu.close();
        return;
      }
      clearTimeout(stashSyncThrottle);
      // 节流 30ms：比 120ms 响应更快（接近原生 React 按钮的体感），仍能合并快速连续触发
      stashSyncThrottle = setBuildTimeout(function () {
        if (!alive) return;
        composerStats.sync();
        // 登录、设置等页面没有会话锚点时隐藏两个按钮；不保留上个页面的固定坐标。
        if (isWelcomePage() || !insertStash()) {
          stashBtn.style.display = 'none';
          exploreBtn.style.display = 'none';
          exploreMenu.close();
          exploreBtn.classList.add('wbs-menu-closed');
          return;
        }
        // 探索按钮常驻（若「快捷短语」开关开着）：不等输入框有内容，只要定位到操作栏就常显
        exploreBtn.style.display = sessState.phrase ? 'flex' : 'none';
        if (!sessState.phrase) exploreMenu.close();
        applyThemeButtonColors(); // 与发送按钮共享主题色
        renderExploreOptions(); // 面板选项 = 快捷短语列表（增删改后同步刷新）
        // 暂存按钮：仍按输入框是否有内容显隐，且「暂存提示词」开关需开着
        if (shouldShowStash() && sessState.stash) {
          stashBtn.style.display = 'flex';
        } else {
          stashBtn.style.display = 'none';
        }
      }, 30);
    }
    // 监听发送按钮自身的属性变化（class/disabled/aria-disabled 任一改变都重算显隐）
    var sendObserver = null, watchedSend = null;
    function watchSend() {
      if (!alive || CAPS.enhance === false) return;
      var send = findSendButton();
      if (send === watchedSend) return;
      if (sendObserver) { sendObserver.disconnect(); sendObserver = null; }
      watchedSend = send;
      if (send && typeof MutationObserver !== 'undefined') {
        sendObserver = new MutationObserver(syncStash);
        sendObserver.observe(send, { attributes: true, attributeFilter: ['class', 'disabled', 'aria-disabled'] });
      }
      syncStash();
    }
    // 操作栏出现 / 子元素被替换时，重新定位发送按钮并绑定监听
    var rowObserver = null, watchedRow = null, bodyObserver = null;
    function watchRow() {
      if (!alive || CAPS.enhance === false) return;
      var row = findActionRow();
      if (!row || typeof MutationObserver === 'undefined') {
        if (rowObserver) { rowObserver.disconnect(); rowObserver = null; }
        watchedRow = null;
        if (sendObserver) { sendObserver.disconnect(); sendObserver = null; }
        watchedSend = null;
        return;
      }
      if (row === watchedRow) return;
      if (rowObserver) rowObserver.disconnect();
      watchedRow = row;
      rowObserver = new MutationObserver(function () { watchSend(); syncStash(); });
      rowObserver.observe(row, { childList: true, attributes: true, attributeFilter: ['class'], subtree: false });
    }
    var lastStashSessionId = null;
    // 切会话安全：暂存签名按会话独立存储(stashedBySession)，切换不丢失；
    // 标签同步只对当前会话生效（syncQueueTags 内按 sessionId 过滤），旧会话的标签由面板重渲染自然清除。
    function guardSessionChange() {
      try {
        var a = window.__wbsAdapter;
        var sid = a && a.currentActiveSessionId;
        if (sid) lastStashSessionId = sid;
      } catch (e) {}
    }

    // 会话消息导航：完整索引来自 controller.messageStore，DOM 仅用于判断当前可见位置。
    function createMessageNavigation() {
      var surface = null;
      var adapter = null;
      var messageStore = null;
      var unsubscribeStore = null;
      var root = null;
      var rail = null;
      var tooltip = null;
      var turns = [];
      var buttons = Object.create(null);
      var activeId = null;
      var resizeObserver = null;
      var scrollElement = null;
      var syncTimer = null;
      var tooltipTimer = null;
      var activeFrame = null;
      // 【2026-09-23 性能】滚动期降载：小圆点高亮上限 ~12.5Hz（带尾沿补偿，保证停下后一定落到正确那条）；
      //   虚拟项列表缓存 1s（querySelectorAll 每次都要遍历整棵会话子树，滚动时 60Hz 调用很亏）。
      var WBS_ACTIVE_MIN_GAP = 80;
      var activeLastAt = 0, activeTrail = null, virtualCache = null, virtualCacheAt = 0;
      var dragPointerId = null;
      var dragLastIndex = -1;
      var suppressPointerClick = false;
      var suppressClickTimer = null;
      var renderedSignature = '';
      var lastMessages = null;
      var lastVersion = null;
      var hidden = true;
      var disposed = false;

      // [2026-10-01 吸纳上游 1.2.10] 新增 preserveMarkdown：
      //   默认 false ⇒ 折叠空白（列表/搜索场景要单行）；
      //   true ⇒ **只 trim 首尾、不折叠内部空白** —— 折叠会毁掉 Markdown 语义
      //   （换行、缩进、列表、代码块全靠空白表达），导致详情浮层里全挤成一坨。
      function messageText(message, limit, preserveMarkdown) {
        var content = message && message.content;
        var blocks = Array.isArray(content) ? content : [];
        var parts = [];
        for (var i = 0; i < blocks.length; i++) {
          var block = blocks[i];
          var type = String(block && block.type || '').toLowerCase();
          if (type !== 'text' && type !== 'markdown') continue;
          var text = block && (block.text != null ? block.text : block.content);
          if (typeof text === 'string' && text) parts.push(text);
        }
        var value = parts.join('\n');
        var messageType = String(message && (message.messageType || message.role) || '').toLowerCase();
        if (messageType === 'assistant') {
          value = value.replace(/(?:^|\n)\s*\[wbs-reply-done\]:[^\n]*(?:\n\s*)*$/i, '');
        }
        value = preserveMarkdown ? value.trim() : value.replace(/\s+/g, ' ').trim();
        if (limit && value.length > limit) return value.slice(0, limit - 1) + '…';
        return value;
      }

      function ensureRoot() {
        if (root && root.isConnected) {
          // 挂载点必须是无 transform 祖先链的 document.body：
          // WorkBuddy 网格容器（如 _gridViewItem_*）带 transform: matrix(...)，
          // 会把 position:fixed 的 containing block 从视口改到该容器，
          // 导致视口坐标系（position() 计算的 left/top）被整体平移错位。
          if (root.parentNode !== document.body && typeof document.body.appendChild === 'function') {
            document.body.appendChild(root);
          }
          return;
        }
        root = document.createElement('div');
        root.className = 'wbs-message-nav-root';
        renderedSignature = '';
        root.setAttribute('aria-label', '会话消息导航');
        rail = el('div', 'wbs-message-nav-rail');
        rail.setAttribute('role', 'navigation');
        rail.setAttribute('aria-label', '会话消息索引');
        tooltip = document.createElement('div');
        tooltip.className = 'wbs-message-nav-tooltip';
        tooltip.id = 'wbs-message-nav-tooltip';
        tooltip.setAttribute('role', 'tooltip');
        tooltip.hidden = true;
        root.appendChild(rail);
        root.appendChild(tooltip);
        // 挂 document.body：view 容器祖先里的 transform（_gridViewItem_* 恒等矩阵）
        // 会劫持 position:fixed 的 containing block，使视口坐标偏移。
        var mount = document.body;
        if (!mount || typeof mount.appendChild !== 'function') mount = surface && surface.viewportElement;
        if (!mount || typeof mount.appendChild !== 'function') mount = null;
        mount.appendChild(root);
        listen(root, 'pointerover', onPointerOver);
        listen(root, 'pointerout', onPointerOut);
        listen(root, 'focusin', onFocusIn);
        listen(root, 'focusout', onFocusOut);
        listen(root, 'click', onClick);
        listen(root, 'keydown', onKeyDown);
        listen(root, 'pointerdown', onNavPointerDown);
        listen(root, 'pointermove', onNavPointerMove);
        listen(root, 'pointerup', onNavPointerUp);
        listen(root, 'pointercancel', onNavPointerCancel);
        listen(root, 'lostpointercapture', onNavPointerCancel);
      }

      function position() {
        if (!root || !surface || !surface.viewportElement || hidden) return;
        var rect = surface.viewportElement.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) {
          root.style.display = 'none';
          return;
        }
        root.style.display = 'block';
        var railChrome = 14;
        var desiredRailHeight = Math.max(36, turns.length * 12 + railChrome);
        var railHeight = Math.min(desiredRailHeight, rect.height);
        var markerHeight = Math.max(1, Math.min(12,
          (railHeight - Math.min(railChrome, railHeight)) / Math.max(1, turns.length)));
        root.style.height = railHeight + 'px';
        root.style.top = (rect.top + (rect.height - railHeight) / 2) + 'px';
        var left = rect.left + 12;
        root.style.left = Math.max(8, Math.min(window.innerWidth - 28, left)) + 'px';
        root.style.setProperty('--wbs-message-nav-marker-height', markerHeight + 'px');
        root.style.setProperty('--wbs-message-nav-tooltip-max', Math.max(160, Math.min(320, window.innerWidth * 0.32)) + 'px');
      }

      function setActive(id) {
        activeId = id || null;
        Object.keys(buttons).forEach(function (key) {
          var button = buttons[key];
          if (!button) return;
          if (key === activeId) button.setAttribute('aria-current', 'true');
          else button.removeAttribute('aria-current');
          button.classList.toggle('is-active', key === activeId);
        });
      }

      function hideTooltip(immediate) {
        if (tooltipTimer) { clearTimeout(tooltipTimer); tooltipTimer = null; }
        var close = function () {
          if (!tooltip) return;
          tooltip.hidden = true;
          tooltip.classList.remove('is-visible');
        };
        if (immediate) close();
        else tooltipTimer = setBuildTimeout(close, 90);
      }

      function showTooltip(turn, button) {
        if (!tooltip || !turn || !button) return;
        if (tooltipTimer) { clearTimeout(tooltipTimer); tooltipTimer = null; }
        tooltip.textContent = '';
        var prompt = el('div', 'wbs-message-nav-prompt', messageText(turn.userMessage, 240) || '用户消息');
        tooltip.appendChild(prompt);
        // [2026-10-01 吸纳上游 1.2.10] 回复预览：320 字纯文本 → 20000 字 Markdown。
        // ⚠️ 渲染器 **可能缺席**（daemon 注入顺序异常 / 旧版 daemon）⇒ 必须 try/catch 回落，
        //    绝不因为渲染器不在就让整个消息导航失效。
        var response = messageText(turn.assistantMessage, 20000, true);
        if (response) {
          var responseNode = el('div', 'wbs-message-nav-response');
          var preview = window.__wbsMarkdownPreview;
          if (preview && typeof preview.render === 'function') {
            try { responseNode.appendChild(preview.render(response)); }
            catch (_) { responseNode.textContent = response; }
          } else {
            responseNode.textContent = response;
          }
          tooltip.appendChild(responseNode);
        }
        tooltip.hidden = false;
        tooltip.classList.add('is-visible');
        var buttonRect = button.getBoundingClientRect();
        var rootRect = root.getBoundingClientRect();
        var leftSpace = Math.max(0, rootRect.left - 12);
        var rightSpace = Math.max(0, window.innerWidth - rootRect.right - 12);
        var side = rightSpace >= leftSpace ? 'right' : 'left';
        var available = side === 'right' ? rightSpace : leftSpace;
        var preferred = Math.max(160, Math.min(320, window.innerWidth * 0.32));
        tooltip.style.width = Math.max(120, Math.min(preferred, available)) + 'px';
        var top = buttonRect.top - rootRect.top + buttonRect.height / 2;
        var tooltipHeight = tooltip.getBoundingClientRect().height || 80;
        tooltip.style.top = Math.max(tooltipHeight / 2, Math.min(rootRect.height - tooltipHeight / 2, top)) + 'px';
        tooltip.classList.toggle('is-left', side === 'left');
        tooltip.classList.toggle('is-right', side === 'right');
      }

      function render() {
        if (!rail) return;
        rail.textContent = '';
        buttons = Object.create(null);
        for (var i = 0; i < turns.length; i++) {
          var turn = turns[i];
          var button = el('button', 'wbs-message-nav-marker');
          button.type = 'button';
          button.setAttribute('data-wbs-message-nav-id', turn.id);
          button.setAttribute('aria-label', '定位到第 ' + (i + 1) + ' 条用户消息');
          button.setAttribute('aria-describedby', tooltip.id);
          button.appendChild(el('span', 'wbs-message-nav-dot'));
          rail.appendChild(button);
          buttons[turn.id] = button;
        }
        setActive(activeId || (turns[0] && turns[0].id));
      }

      function updateActive() {
        if (!surface || !turns.length || hidden) return;   // 索引条不可见 ⇒ 无需更新高亮
        // 末条消息较短时无法顶齐视口；到底后直接对应最后一轮，避免顶部位置推断选回上一轮。
        var scroll = surface.scrollElement;
        if (scroll && scroll.scrollHeight > scroll.clientHeight &&
            scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight <= 2) {
          setActive(turns[turns.length - 1].id);
          return;
        }
        var viewport = surface.viewportElement.getBoundingClientRect();
        var framesAt = Date.now();
        if (!virtualCache || framesAt - virtualCacheAt > 1000) {
          virtualCache = surface.conversationElement.querySelectorAll('.cr-document__virtual-item[data-index]');
          virtualCacheAt = framesAt;
        }
        var frames = virtualCache;
        var visibleMessageIndex = -1;
        var bestDistance = Infinity;
        for (var i = 0; i < frames.length; i++) {
          var rect = frames[i].getBoundingClientRect();
          if (!rect) continue;
          var distance = Math.abs(rect.top - viewport.top - 28);
          if (rect.top <= viewport.bottom + 20 && distance < bestDistance) {
            visibleMessageIndex = Number(frames[i].getAttribute('data-index'));
            bestDistance = distance;
          }
        }
        var best = turns[0];
        for (var ti = 0; ti < turns.length; ti++) {
          if (turns[ti].messageIndex <= visibleMessageIndex) best = turns[ti];
          else break;
        }
        setActive(best && best.id);
      }

      function scheduleActive() {
        if (activeFrame != null) return;
        var nowMs = Date.now();
        if (nowMs - activeLastAt < WBS_ACTIVE_MIN_GAP) {
          // 节流命中：补一个尾沿定时器，保证滚动停下后高亮一定会再落一次到正确位置
          if (activeTrail == null) {
            activeTrail = setBuildTimeout(function () { activeTrail = null; scheduleActive(); }, WBS_ACTIVE_MIN_GAP);
          }
          return;
        }
        activeFrame = requestAnimationFrame(function () {
          activeFrame = null;
          activeLastAt = Date.now();
          updateActive();
        });
      }

      function refreshFromStore(state) {
        if (!sessState.messageNav || !messageStore || disposed) return;
        var messageState = state && Array.isArray(state.messages) ? state : messageStore.getState();
        if (!messageState || !Array.isArray(messageState.messages)) return;
        if (messageState.messages === lastMessages && messageState.version === lastVersion) return;
        lastMessages = messageState.messages;
        lastVersion = messageState.version;
        turns = WBS_COMPAT.collectMessageNavigationTurnsFromMessages(messageState.messages);
        virtualCache = null;   // 消息列表变了 ⇒ 虚拟项缓存作废
        hidden = turns.length <= 1;
        ensureRoot();
        if (hidden) {
          root.style.display = 'none';
          hideTooltip(true);
          return;
        }
        var signature = turns.map(function (turn) { return turn.id; }).join('\u001f');
        if (signature !== renderedSignature) {
          renderedSignature = signature;
          render();
        }
        position();
        scheduleActive();
      }

      function unbindStore() {
        if (unsubscribeStore) {
          try { unsubscribeStore(); } catch (_) {}
        }
        unsubscribeStore = null;
        messageStore = null;
        adapter = null;
        lastMessages = null;
        lastVersion = null;
        turns = [];
        renderedSignature = '';
      }

      function bindAdapter(nextAdapter) {
        var nextStore = nextAdapter && nextAdapter.messageStore;
        if (adapter && nextAdapter && messageStore === nextStore &&
            adapter.controller === nextAdapter.controller &&
            adapter.navigationHandle === nextAdapter.navigationHandle) return;
        unbindStore();
        adapter = nextAdapter;
        messageStore = nextStore || null;
        if (!messageStore) return;
        unsubscribeStore = messageStore.subscribe(function (state, previousState) {
          if (previousState && state && state.messages === previousState.messages &&
              state.version === previousState.version) return;
          refreshFromStore(state);
        });
        refreshFromStore(messageStore.getState());
      }

      function sync() {
        if (disposed || !sessState.messageNav) return;
        if (syncTimer) return;
        syncTimer = setBuildTimeout(function () {
          syncTimer = null;
          if (!sessState.messageNav) return;
          var nextSurface = WBS_COMPAT.findMessageNavigationSurface(document);
          if (!nextSurface) {
            hidden = true;
            surface = null;
            if (root) root.style.display = 'none';
            if (resizeObserver) { resizeObserver.disconnect(); resizeObserver = null; }
            if (scrollElement) { scrollElement.removeEventListener('scroll', scheduleActive); scrollElement = null; }
            unbindStore();
            return;
          }
          var conversationChanged = nextSurface.conversationElement !== (surface && surface.conversationElement);
          var scrollChanged = nextSurface.scrollElement !== (surface && surface.scrollElement);
          surface = nextSurface;
          var currentConversationId = surface.conversationElement.getAttribute &&
            surface.conversationElement.getAttribute('data-root-id');
          var boundConversationId = adapter && adapter.controller && adapter.controller.conversationId;
          if (conversationChanged || scrollChanged || !adapter ||
              (currentConversationId && String(currentConversationId) !== String(boundConversationId || ''))) {
            bindAdapter(WBS_COMPAT.findMessageNavigationAdapter(document, surface));
          }
          if (!adapter) {
            hidden = true;
            if (root) root.style.display = 'none';
            return;
          }
          position();
          scheduleActive();
          if ((conversationChanged || scrollChanged) && resizeObserver) {
            resizeObserver.disconnect();
            resizeObserver = null;
          }
          if (typeof ResizeObserver !== 'undefined' && !resizeObserver) {
            resizeObserver = new ResizeObserver(position);
            resizeObserver.observe(surface.viewportElement);
          }
          if (root && root.parentNode !== document.body) ensureRoot();
          if (scrollElement !== surface.scrollElement) {
            if (scrollElement) scrollElement.removeEventListener('scroll', scheduleActive);
            scrollElement = surface.scrollElement;
            if (scrollElement) scrollElement.addEventListener('scroll', scheduleActive, { passive: true });
          }
        }, 40);
      }

      function setEnabled(enabled) {
        if (enabled) {
          sync();
          return;
        }
        if (syncTimer) { clearTimeout(syncTimer); syncTimer = null; }
        if (dragPointerId != null) finishNavDrag({ pointerId: dragPointerId }, true);
        hidden = true;
        hideTooltip(true);
        if (root) root.style.display = 'none';
        if (resizeObserver) { resizeObserver.disconnect(); resizeObserver = null; }
        if (scrollElement) { scrollElement.removeEventListener('scroll', scheduleActive); scrollElement = null; }
        unbindStore();
      }

      function turnForButton(button) {
        var id = button && button.getAttribute('data-wbs-message-nav-id');
        for (var i = 0; i < turns.length; i++) if (turns[i].id === id) return turns[i];
        return null;
      }
      function navigateToTurn(turn, preview) {
        if (!turn || !adapter || !adapter.navigationHandle) return false;
        try {
          adapter.navigationHandle.scrollToMessage(turn.messageId, { behavior: 'auto', block: 'start' });
        } catch (_) { return false; }
        setActive(turn.id);
        var button = buttons[turn.id];
        if (preview && button) showTooltip(turn, button);
        else hideTooltip(true);
        return true;
      }
      function dragIndexAt(clientY) {
        if (!rail || !turns.length || !rail.firstElementChild || !rail.lastElementChild) return -1;
        var firstRect = rail.firstElementChild.getBoundingClientRect();
        var lastRect = rail.lastElementChild.getBoundingClientRect();
        var firstCenter = firstRect.top + firstRect.height / 2;
        var lastCenter = lastRect.top + lastRect.height / 2;
        if (lastCenter <= firstCenter) return 0;
        var ratio = (clientY - firstCenter) / (lastCenter - firstCenter);
        ratio = Math.max(0, Math.min(1, ratio));
        return Math.round(ratio * (turns.length - 1));
      }
      function onNavPointerDown(event) {
        if (dragPointerId != null || event.button !== 0) return;
        var button = event.target && event.target.closest ? event.target.closest('.wbs-message-nav-marker') : null;
        var turn = turnForButton(button);
        if (!button || !turn) return;
        dragPointerId = event.pointerId;
        dragLastIndex = Array.prototype.indexOf.call(rail.children, button);
        root.classList.add('is-dragging');
        try { rail.setPointerCapture(event.pointerId); } catch (_) {}
        navigateToTurn(turn, true);
        event.preventDefault();
      }
      function onNavPointerMove(event) {
        if (dragPointerId == null || event.pointerId !== dragPointerId) return;
        var nextIndex = dragIndexAt(event.clientY);
        if (nextIndex < 0 || nextIndex === dragLastIndex) return;
        dragLastIndex = nextIndex;
        navigateToTurn(turns[nextIndex], true);
        event.preventDefault();
      }
      function finishNavDrag(event, cancelled) {
        if (dragPointerId == null || (event.pointerId != null && event.pointerId !== dragPointerId)) return;
        var pointerId = dragPointerId;
        dragPointerId = null;
        dragLastIndex = -1;
        if (root) root.classList.remove('is-dragging');
        try {
          if (rail && rail.hasPointerCapture(pointerId)) rail.releasePointerCapture(pointerId);
        } catch (_) {}
        if (cancelled) {
          suppressPointerClick = false;
          hideTooltip(true);
          return;
        }
        suppressPointerClick = true;
        if (suppressClickTimer) clearTimeout(suppressClickTimer);
        suppressClickTimer = setBuildTimeout(function () {
          suppressPointerClick = false;
          suppressClickTimer = null;
        }, 400);
        hideTooltip(false);
      }
      function onNavPointerUp(event) { finishNavDrag(event, false); }
      function onNavPointerCancel(event) { finishNavDrag(event, true); }
      function onPointerOver(event) {
        if (dragPointerId != null) return;
        var button = event.target && event.target.closest ? event.target.closest('.wbs-message-nav-marker') : null;
        if (button) showTooltip(turnForButton(button), button);
      }
      function onPointerOut(event) {
        if (dragPointerId != null) return;
        var from = event.target && event.target.closest ? event.target.closest('.wbs-message-nav-marker') : null;
        var to = event.relatedTarget && event.relatedTarget.closest ? event.relatedTarget.closest('.wbs-message-nav-marker') : null;
        if (from && from !== to) hideTooltip(false);
      }
      function onFocusIn(event) {
        var button = event.target && event.target.closest ? event.target.closest('.wbs-message-nav-marker') : null;
        if (button) showTooltip(turnForButton(button), button);
      }
      function onFocusOut(event) {
        if (dragPointerId != null) return;
        if (!event.relatedTarget || !root.contains(event.relatedTarget)) hideTooltip(false);
      }
      function onClick(event) {
        if (suppressPointerClick && event.detail !== 0) {
          suppressPointerClick = false;
          if (suppressClickTimer) { clearTimeout(suppressClickTimer); suppressClickTimer = null; }
          event.preventDefault();
          return;
        }
        var button = event.target && event.target.closest ? event.target.closest('.wbs-message-nav-marker') : null;
        var turn = turnForButton(button);
        if (!button || !turn) return;
        navigateToTurn(turn, false);
      }
      function onKeyDown(event) {
        if (event.key === 'Escape') { hideTooltip(true); return; }
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        var current = event.target && event.target.closest ? event.target.closest('.wbs-message-nav-marker') : null;
        if (!current) return;
        var index = Array.prototype.indexOf.call(rail.children, current);
        var next = event.key === 'ArrowDown' ? index + 1 : index - 1;
        if (next >= 0 && next < rail.children.length) { event.preventDefault(); rail.children[next].focus(); }
      }
      function onWindowChange() {
        // window 捕获阶段的 scroll 事件非常密集（页面上任何可滚容器都会走到这里），
        // position() 内含 getBoundingClientRect，故与高亮共用同一个 ~12.5Hz 闸门。
        if (Date.now() - activeLastAt >= WBS_ACTIVE_MIN_GAP) position();
        scheduleActive();
      }

      listen(window, 'resize', onWindowChange);
      listen(window, 'scroll', onWindowChange, true);
      sync();
      registerDisposer(function () {
        disposed = true;
        if (syncTimer) clearTimeout(syncTimer);
        if (tooltipTimer) clearTimeout(tooltipTimer);
        if (suppressClickTimer) clearTimeout(suppressClickTimer);
        if (activeFrame != null) cancelAnimationFrame(activeFrame);
        if (activeTrail) { clearTimeout(activeTrail); activeTrail = null; }
        if (resizeObserver) resizeObserver.disconnect();
        if (scrollElement) scrollElement.removeEventListener('scroll', scheduleActive);
        unbindStore();
        if (root) root.remove();
      });
      return { sync: sync, setEnabled: setEnabled };
    }
    var messageNavigation = createMessageNavigation();
    var forkBusy = false;
    var forkSyncTimer = null;
    var forkTooltip = el('span', 'wbs-telemetry-tooltip wbs-fork-tooltip');
    forkTooltip.id = 'wbs-fork-tooltip';
    forkTooltip.setAttribute('role', 'tooltip');
    forkTooltip.appendChild(el('span', 'wbs-fork-tooltip-title', '分支到新会话'));
    forkTooltip.appendChild(el('span', 'wbs-fork-tooltip-description', '复制到这条回复为止的聊天内容，在当前工作区继续聊；原会话不变。'));
    mountPersistentOverlay(forkTooltip);
    applyI18n(forkTooltip);
    function hideForkTooltip() { forkTooltip.classList.remove('is-visible'); }
    function showForkTooltip(button) {
      if (!sessState.fork) return;
      var rect = button.getBoundingClientRect();
      forkTooltip.classList.add('is-visible');
      var width = forkTooltip.offsetWidth;
      var height = forkTooltip.offsetHeight;
      forkTooltip.style.left = Math.round(Math.max(8, Math.min(window.innerWidth - width - 8, rect.left + rect.width / 2 - width / 2))) + 'px';
      forkTooltip.style.top = Math.round(rect.bottom + height + 10 < window.innerHeight ? rect.bottom + 7 : rect.top - height - 7) + 'px';
    }
    listen(document, 'pointerover', function (event) { var button = event.target.closest && event.target.closest('.wbs-fork-button'); if (button) showForkTooltip(button); });
    listen(document, 'pointerout', function (event) {
      var button = event.target.closest && event.target.closest('.wbs-fork-button');
      if (button && (!event.relatedTarget || !button.contains(event.relatedTarget))) hideForkTooltip();
    });
    listen(document, 'focusin', function (event) { var button = event.target.closest && event.target.closest('.wbs-fork-button'); if (button) showForkTooltip(button); });
    listen(document, 'focusout', function (event) { if (event.target.closest && event.target.closest('.wbs-fork-button')) hideForkTooltip(); });
    listen(window, 'scroll', hideForkTooltip, true);
    registerDisposer(function () { forkTooltip.remove(); });
    function syncForkButtons() {
      if (!sessState.fork) {
        hideForkTooltip();
        document.querySelectorAll('.wbs-fork-button').forEach(function (button) { button.remove(); });
        return;
      }
      var footers = document.querySelectorAll('.cr-document[data-root-id] .conversation-finished-footer');
      for (var i = 0; i < footers.length; i++) {
        var footer = footers[i];
        var feedback = footer.querySelector('[class*="assistantFeedback"]');
        if (!feedback || feedback.querySelector('.wbs-fork-button')) continue;
        var frame = footer.closest('.cr-frame[data-cr-frame-id]');
        if (!frame) continue;
        var button = el('button', 'wbs-fork-button');
        button.type = 'button';
        button.setAttribute('aria-label', '从这里开始新会话');
        button.setAttribute('aria-describedby', forkTooltip.id);
        button.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="20" r="2"/><path d="M6 8v1a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V8M12 12v6"/></svg>';
        feedback.insertBefore(button, feedback.firstChild);
        applyI18n(button);
      }
    }
    function scheduleForkButtons() {
      if (forkSyncTimer) return;
      forkSyncTimer = setBuildTimeout(function () {
        forkSyncTimer = null;
        syncForkButtons();
      }, 120);
    }
    listen(document, 'click', function (event) {
      var button = event.target && event.target.closest && event.target.closest('.wbs-fork-button');
      if (!button) return;
      event.preventDefault();
      event.stopPropagation();
      hideForkTooltip();
      if (!sessState.fork || forkBusy) return;
      var frame = button.closest('.cr-frame[data-cr-frame-id]');
      var conversation = frame && frame.closest('.cr-document[data-root-id]');
      var messageList = conversation && conversation.closest('.cr-message-list');
      var adapter = messageList && WBS_COMPAT.findMessageNavigationAdapter(document, {
        conversationElement: conversation,
        scrollElement: messageList,
        viewportElement: messageList.parentElement,
        contentElement: messageList,
      });
      var id = conversation && conversation.getAttribute('data-root-id');
      var selection = adapter && WBS_COMPAT.findSessionForkSelection(frame, adapter.messageStore);
      if (!id || !adapter || String(adapter.controller.conversationId) !== id || !selection) {
        toast('无法确认所选消息的分支位置，请稍后重试', true, root);
        return;
      }
      forkBusy = true;
      button.disabled = true;
      toast('正在创建分支会话…', false, root);
      api('/api/sessions/fork', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify(Object.assign({ id: id }, selection)),
      }).then(function (result) {
        try {
          sessionStorage.setItem(FORK_OPEN_KEY, JSON.stringify({ id: result.id, at: Date.now() }));
        } catch (_) {
          toast('分支会话已创建，但无法自动打开，请在会话列表中查找。', true, root);
          forkBusy = false;
          button.disabled = false;
          return;
        }
        toast('分支会话已创建，正在打开…', false, root);
        setBuildTimeout(function () { location.reload(); }, 250);
      }).catch(function (error) {
        toast('分支失败: ' + (error.message || error), true, root);
        forkBusy = false;
        button.disabled = false;
      });
    }, true);
    var pendingFork = null;
    try {
      pendingFork = JSON.parse(sessionStorage.getItem(FORK_OPEN_KEY) || 'null');
      if (!pendingFork || !/^[0-9a-f-]{36}$/i.test(pendingFork.id) || !Number.isSafeInteger(pendingFork.at) ||
          Date.now() - pendingFork.at > 45000 || pendingFork.at > Date.now()) pendingFork = null;
      if (!pendingFork) sessionStorage.removeItem(FORK_OPEN_KEY);
    } catch (_) { pendingFork = null; }
    if (pendingFork) {
      var forkOpenStarted = Date.now();
      var forkOpenTimer = setBuildInterval(function () {
        if (!pendingFork) { clearInterval(forkOpenTimer); return; }
        var items = document.querySelectorAll('.conversation-item[data-conversation-id]');
        for (var i = 0; i < items.length; i++) {
          if (items[i].getAttribute('data-conversation-id') !== pendingFork.id) continue;
          var card = items[i].querySelector('.conversation-agent-card') || items[i];
          try { sessionStorage.removeItem(FORK_OPEN_KEY); } catch (_) {}
          pendingFork = null;
          clearInterval(forkOpenTimer);
          card.click();
          return;
        }
        if (Date.now() - forkOpenStarted > 15000) {
          try { sessionStorage.removeItem(FORK_OPEN_KEY); } catch (_) {}
          pendingFork = null;
          clearInterval(forkOpenTimer);
          toast('新会话未出现在列表中，请在会话列表中查找。', true, root);
        }
      }, 500);
    }
    // ===== 【性能】可见性与 mutation 过滤（2026-09-23 修「打开 md 报告卡顿」）=====
    // 背景：把一份大 markdown 报告渲染进详情/预览区后，DOM 从 ~2.9k 涨到 ~10.2k 元素（含 33 张表），
    // 且内容会**常驻**在文档里。此时我们那些「无条件周期性 DOM 工作」每次都要付出全量样式/布局代价：
    // 实测打开报告后主线程被吃到 ~100%，其中 inject.js 占 99.6%（官方 markdown 渲染器只占 ~6ms）。
    // 因此：① 只在可见时做面板内的工作；② 只对「与注入功能相关」的 mutation 反应。
    function wbsPanelShown() {
      try {
        var p = root.querySelector(".wbs-panel");
        return !!(p && p.classList && p.classList.contains("show"));
      } catch (_) { return false; }
    }
    function wbsTabActive(name) {
      try { var t = root.querySelector(".wbs-tab[data-tab=\"" + name + "\"]"); return !!(t && t.classList.contains("active")); } catch (_) { return false; }
    }
    // 详情面板 / 文档预览 / 成品卡（present_files 卡片）这些区域与注入功能无关。
    // 大文档渲染会灌进来上万条 mutation，整批都不相关时直接丢弃，别进 onDomChange。
    var WBS_IRRELEVANT_SEL = ".detail-panel-container,.detail-layout,.detail-main,.detail-sidebar,.cb-overview-panel,[class*=\"preview-slot\"],[class*=\"docs-viewer\"],[class*=\"artifact-view\"]";
    function wbsMutationsRelevant(records) {
      if (!records || !records.length) return false;
      for (var i = 0; i < records.length; i++) {
        var t = records[i] && records[i].target;
        if (!t) continue;
        if (t.nodeType !== 1) t = t.parentElement;
        if (!t || !t.closest) return true;
        if (t.closest(".wbs-root")) continue;            // 自家面板：我们主动重绘，不需要 observer 驱动
        if (t.closest(WBS_IRRELEVANT_SEL)) continue;     // 详情/预览/文档查看器：与注入功能无关
        return true;
      }
      return false;
    }

    // 官方新版 teams 工具条会把背景直接写在 tooltip 触发器的元素样式上，
    // 主题 CSS 即使带 !important 也可能被 React 重渲染后的内联值盖回去。
    // 毛玻璃主题下按实际节点写入内联透明背景，并在节点重建时重新应用。
    function syncGlassComposerTriggerBackgrounds() {
      var html = document.documentElement;
      var glass = html && html.getAttribute('data-wbs-theme-id') === 'nebula';
      var selector = '.teams-container .cr-input-toolbar__right > span.cr-voice-trigger-tooltip,' +
        '.teams-container .cr-input-toolbar__right > span.cr-context-usage-tooltip-trigger,' +
        '.teams-container .cr-input-toolbar__right > span.cr-enhance-button-tooltip';
      document.querySelectorAll(selector).forEach(function (node) {
        if (glass) {
          node.style.setProperty('background', 'transparent', 'important');
          node.style.setProperty('background-color', 'transparent', 'important');
          node.style.setProperty('box-shadow', 'none', 'important');
          node.setAttribute('data-wbs-glass-trigger-patched', '1');
        }
        else if (node.getAttribute('data-wbs-glass-trigger-patched') === '1') {
          node.style.removeProperty('background');
          node.style.removeProperty('background-color');
          node.style.removeProperty('box-shadow');
          node.removeAttribute('data-wbs-glass-trigger-patched');
        }
      });
    }
    function onDomChange() {
      if (!alive) return;
      if (robot) robot.schedule();
      acLimitWatchTick(); // 限流横幅监听：内部有 1.5s 时间闸，不会每帧都查 DOM
      guardSessionChange();
      if (messageNavigation) messageNavigation.sync();
      scheduleForkButtons();
      scheduleFabPos();
      if (typeof syncGlassComposerTriggerBackgrounds === 'function') syncGlassComposerTriggerBackgrounds();
      watchRow();
      syncStash(); // 页面切换（欢迎页↔聊天页）后立即重算暂存按钮显隐
      if (!findActionRow()) return;
      watchSend();
      syncQueueTags();
      wrapQueueReorder();
    }
    function onInputSync() { if (!alive) return; guardSessionChange(); scheduleFabPos(); syncStash(); syncQueueTags(); wrapQueueReorder(); }
    syncThemeAuditRoot();
    if (themeAudit) setBuildInterval(syncThemeAuditRoot, 1200);
    // 暂存项暂停守护：600ms 周期轮询，保证暂存提示词绝不被自动发送（见 guardStashedPause 注释）
    if (CAPS.enhance !== false) setBuildInterval(guardStashedPause, 600);
    watchRow();
    watchSend();
    // 输入框输入/粘贴/中文合成结束也直接触发，覆盖 React 仅改内部状态、不动属性的情况
    if (CAPS.enhance !== false) {
      // 暂存按钮的显隐依赖输入内容变化；增强关闭时没有这个按钮，监听纯属浪费。
      listen(document, 'input', onInputSync);
      listen(document, 'compositionend', onInputSync);
      listen(document, 'keyup', onInputSync);
    }
    // Scroll changes geometry only. Do not query composer or queue state.
    listen(window, 'scroll', function (event) {
      if (!alive || document.hidden || state.open) return;
      var target = event.target;
      if (target && target.closest && target.closest('.wbs-root,[data-wbs-panel-overlay]')) return;
      scheduleFabPos();
    }, { capture: true, passive: true });
    listen(window, 'resize', onInputSync);
    // 暂存项禁拖：捕获阶段拦截 dragstart（只 preventDefault/stopPropagation，不改 React 管理的 draggable 属性，
    // 不触发 mutation；普通项拖拽不受影响，官方 onDragStart 照常执行）
    listen(document, 'dragstart', function (e) {
      var t = e.target;
      var it = t && t.closest ? t.closest('.cb-message-queue-item') : null;
      if (it && it.getAttribute('data-wbs-stash') === '1') {
        if (e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
      }
    }, true);
    // 首屏操作栏可能尚未渲染：整体 DOM 变化时尝试定位操作栏并绑定
    // 【稳定性】body 级 observer 只监听子节点增删（不再监听 class 属性变化），且处理 rAF 节流到每帧最多一次。
    // 切会话/长消息列表重渲染会产生海量 mutation，若每批都同步跑 watchSend(getComputedStyle)/syncQueueTags，
    // 会形成强制样式重算 + 全量扫描风暴占满主线程（切会话卡死的主因）。
    var domChangePending = false;
    function scheduleDomChange() {
      if (domChangePending) return;
      domChangePending = true;
      requestBuildFrame(function () {
        domChangePending = false;
        if (alive) onDomChange();
      });
    }
    if (typeof MutationObserver !== 'undefined') {
      bodyObserver = new MutationObserver(function (records) {
        if (!wbsMutationsRelevant(records)) return;
        scheduleDomChange();
      });
      bodyObserver.observe(document.body, { childList: true, subtree: true });
      var glassThemeObserver = new MutationObserver(syncGlassComposerTriggerBackgrounds);
      glassThemeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-wbs-theme-id'] });
      registerDisposer(function () { glassThemeObserver.disconnect(); });
    }

    // ===== 限流横幅监听（快路入口：供 daemon 的「切账号 + 同一模型续跑」）=====
    // 官方限流提示只出现在 composer 上方的 banner 里，不在消息流中（见 limit-failover.js 的真机取证）。
    // 这里只做**粗匹配**（元素存在即可），精确判定交给 daemon：它收到通知后会用带文案正则的探针复核，
    // 复核不过就返回 skipped。这样选择器清单和文案正则只有 daemon 一份，不会两边漂移。
    var acLimitWatchOn = false, acLimitWatchFiredAt = 0, acLimitWatchTickAt = 0;
    var AC_LIMIT_WATCH_MIN_GAP = 1500;    // DOM 变化极其频繁，内部按 1.5s 限频
    var AC_LIMIT_WATCH_COOLDOWN = 20000;  // 同一次限流 20s 内只上报一次
    var AC_LIMIT_BANNER_SELECTORS = [
      '[data-testid="rate-limit-info-banner"]',
      '.rate-limit-info-banner',
      '.cb-input-banner--error',
      '.cb-input-banner--warning',
      '.cb-queue-banner--full',
      '.cb-queue-banner--user_limit',
    ];
    function acLimitBannerPresent() {
      try {
        for (var i = 0; i < AC_LIMIT_BANNER_SELECTORS.length; i++) {
          var el = document.querySelector(AC_LIMIT_BANNER_SELECTORS[i]);
          if (!el) continue;
          if (el.closest && (el.closest('.wbs-root') || el.closest('.wbs-toast'))) continue;
          var r = el.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) return true;
        }
      } catch (_) {}
      return false;
    }
    function acLimitWatchTick() {
      var now = Date.now();
      if (now - acLimitWatchTickAt < AC_LIMIT_WATCH_MIN_GAP) return;
      acLimitWatchTickAt = now;
      if (!acLimitBannerPresent()) { acLimitWatchOn = false; return; }
      if (acLimitWatchOn) return;                                  // 同一次限流只上报一次
      if (now - acLimitWatchFiredAt < AC_LIMIT_WATCH_COOLDOWN) return;
      acLimitWatchOn = true;
      acLimitWatchFiredAt = now;
      try {
        fetch(API + '/api/limit-failover/trigger', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'X-WorkDaddy-Token': WBS_API_TOKEN },
          body: JSON.stringify({ source: 'renderer-watch' }),
        }).then(function (r) { return r.json(); }).then(function (j) {
          // daemon 复核判定不是限流（粗匹配误报）或无可用任务 → 解除闩锁，允许下次重新上报
          if (!j || j.ok !== true || j.skipped) acLimitWatchOn = false;
        }).catch(function () { acLimitWatchOn = false; });
      } catch (_) { acLimitWatchOn = false; }
    }
    setBuildTimeout(acLimitWatchTick, 4000); // 首屏兜底：注入时页面可能已经有横幅

    syncGlassComposerTriggerBackgrounds();
    syncStash(); // 初始检查
    scheduleForkButtons();
    setBuildTimeout(wrapQueueReorder, 800);

    // ===== 悬浮按钮位置：拖动时可在窗口内移动，释放后水平吸附右边 =====
    var fabPosPending = false;
    var fabDrag = null;
    var fabDragMoved = false;
    var fabDragSuppressClick = false;
    var fabSnapTimer = null;
    var FAB_DRAG_THRESHOLD = 6;
    var FAB_EDGE_GAP = 22;
    var FAB_POSITION_KEY = 'wbs-fab-bottom-' + PROFILE_ID;

    function readFabBottom() {
      try {
        var value = Number(localStorage.getItem(FAB_POSITION_KEY));
        return isFinite(value) ? value : null;
      } catch (_) { return null; }
    }

    function clampFabBottom(bottom, height) {
      var max = Math.max(FAB_EDGE_GAP, window.innerHeight - height - FAB_EDGE_GAP);
      return Math.max(FAB_EDGE_GAP, Math.min(max, Number(bottom) || FAB_EDGE_GAP));
    }

    function clampFabRight(right, width) {
      var max = Math.max(FAB_EDGE_GAP, window.innerWidth - width - FAB_EDGE_GAP);
      return Math.max(FAB_EDGE_GAP, Math.min(max, Number(right) || FAB_EDGE_GAP));
    }

    function applyFabPosition(fab, right, bottom) {
      if (!fab) return;
      var rect = fab.getBoundingClientRect();
      var nextRight = clampFabRight(right, rect.width || 52);
      var nextBottom = clampFabBottom(bottom, rect.height || 32);
      fab.style.position = 'fixed';
      fab.style.left = 'auto';
      fab.style.top = 'auto';
      fab.style.right = nextRight + 'px';
      fab.style.bottom = nextBottom + 'px';
      return { right: nextRight, bottom: nextBottom };
    }

    function scheduleFabPos() {
      if (fabPosPending) return;
      fabPosPending = true;
      requestBuildFrame(function () {
        fabPosPending = false;
        positionFab();
      });
    }
    function positionFab() {
      var fab = root.querySelector('.wbs-fab');
      if (!fab) return;
      if (fab.classList.contains('hidden')) return; // 面板打开时保持隐藏
      if (fabDrag) return;
      var saved = readFabBottom();
      applyFabPosition(fab, FAB_EDGE_GAP, saved == null ? FAB_EDGE_GAP : saved);
    }
    setBuildTimeout(scheduleFabPos, 600); // 首屏定位

    // ===== chat widget 预览 iframe 背景透明（用户要求）=====
    // 场景：AI 生成的 widget（_widgetRendererWrapper/_widgetContainer 内的 iframe）在深色主题下
    // 自带黑底，与毛玻璃主题不协调；且元素拾取器无法进入 iframe 内部定位样式来源。
    // 两层兜底：
    //  1) iframe 元素级背景透明 —— 由 theme-patches.js 的 CSS 补丁处理（html[data-theme="dark"]）；
    //  2) 本 JS 对同源 iframe（srcdoc/blob，contentDocument 可访问）注入 html,body 透明样式，
    //     覆盖 iframe 内部文档自带的黑底（跨域 iframe 无法注入内部，仅靠元素级 CSS）。
    var WIDGET_IFRAME_STYLE_ID = 'wbs-iframe-transparent';
    function fixWidgetIframeBg() {
      if (!alive) return;
      try {
        var h = document.documentElement;
        var dark = h && (h.getAttribute('data-theme') === 'dark' || h.classList.contains('cb-dark'));
        if (!dark) return; // 仅深色主题需要处理（浅色下 widget 保持自身渲染）
        var frames = document.querySelectorAll('[class*="_widgetRendererWrapper_"] iframe,[class*="_widgetContainer_"] iframe');
        for (var i = 0; i < frames.length; i++) {
          try {
            var doc = frames[i].contentDocument;
            if (!doc || !doc.documentElement) continue;
            if (doc.getElementById(WIDGET_IFRAME_STYLE_ID)) continue;
            var st = doc.createElement('style');
            st.id = WIDGET_IFRAME_STYLE_ID;
            st.textContent = 'html,body{background:transparent !important;background-color:transparent !important;}';
            (doc.head || doc.documentElement).appendChild(st);
          } catch (_) {}
        }
      } catch (_) {}
    }
    setBuildInterval(fixWidgetIframeBg, 1500);
    setBuildTimeout(fixWidgetIframeBg, 800);

    // ===== 暂存提示词：优先入队到 WorkBuddy 的 message queue（完整富文本 + 暂停自动发送）=====
    // 通过 React fiber 提取 adapter（含 enqueueConversationMessageQueueItem / pauseConversationMessageQueue）。
    // 布局代际差异：
    //  - 旧版布局：队列方法直接挂在 props 的 adapter 对象上，
    //    从 voice-mic-wrap/_cbChat_/chat-container 等旧根向上走 fiber。
    //  - 新版布局：官方队列包装方法位于 props.adapter 的原型链，
    //    内部负责 _notifyQueueUpdate 刷新官方队列面板；adapter.sessionsResource 只是底层透传，不能使用。
    //    新布局已无 voice-mic-wrap/_cbChat_/chat-container 旧根 → 用 DFS 全树找 adapter，
    //    包一层与旧接口同名的适配层；会话 id 优先 adapter 字段，再按新版/旧版 DOM 查找。
    var modernOptimisticQueueIds = {};
    function syncModernQueueSnapshot(sessionId, snapshot) {
      if (!WBS_COMPAT.isModernQueueAdapter(window.__wbsAdapter) || !sessionId || !snapshot ||
          (!Array.isArray(snapshot.items) && !snapshot.__wbsOptimistic)) return false;
      try {
        // 新版队列组件订阅 ConversationController.promptQueue store，
        // 不直接订阅 adapter._notifyQueueUpdate。把官方 RPC 返回的真实快照同步给当前会话 store。
        var roots = [
          document.querySelector('.cr-document[data-root-id="' + String(sessionId).replace(/"/g, '\\"') + '"]'),
          document.querySelector('.conversation-shell'),
          document.querySelector('#root > div'),
        ];
        for (var ri = 0; ri < roots.length; ri++) {
          var el = roots[ri];
          if (!el) continue;
          for (var key in el) {
            if (key.indexOf('__reactFiber$') !== 0 && key.indexOf('__reactInternalInstance') !== 0) continue;
            var cur = el[key], seen = 0;
            while (cur && seen++ < 500) {
              var props = cur.memoizedProps;
              var controller = props && props.value;
              if (controller && controller.conversationId === sessionId && controller.promptQueue &&
                  controller.promptQueue.interactionStore &&
                  typeof controller.promptQueue.interactionStore.getState === 'function' &&
                  typeof controller.promptQueue.emitQueueUpdate === 'function') {
                var manager = controller.lifecycle && controller.lifecycle.conv && controller.lifecycle.conv.queueManager;
                var store = controller.promptQueue.interactionStore.getState();
                var currentItems = store && (store.promptQueue || store.items);
                var queueItems = Array.isArray(snapshot.items) ? snapshot.items : null;
                if (snapshot.__wbsOptimistic && Array.isArray(currentItems)) {
                  var optimistic = {
                    id: 'wbs-pending-' + Date.now() + '-' + Math.random().toString(16).slice(2),
                    conversationId: sessionId,
                    contentBlocks: snapshot.__wbsOptimistic.slice(),
                    status: 'pending',
                    order: currentItems.length ? Math.max.apply(null, currentItems.map(function (item) { return Number(item && item.order) || 0; })) + 1 : 0,
                    previewText: normalizeQueueText(snapshot.__wbsOptimistic),
                    __wbsOptimistic: true,
                  };
                  modernOptimisticQueueIds[sessionId] = String(optimistic.id);
                  queueItems = currentItems.concat([optimistic]);
                }
                if (!Array.isArray(queueItems)) return false;
                // 新版 5.4 在 RPC 尚未完成/重连时可能返回不带 runtime/version 的空快照。
                // 这不是“队列已清空”的确认，必须在更新 store 或 manager 镜像前直接丢弃。
                if (queueItems.length === 0 && Array.isArray(currentItems) && currentItems.length > 0 &&
                    snapshot.runtime == null && snapshot.version == null && snapshot.updatedAt == null) {
                  return false;
                }
                if (manager && typeof manager.items === 'function') {
                  // 新版按钮操作走 queueManager.delete/sendNow/move，完成后再由 syncFromConversation()
                  // 读取 manager.items()。只写 promptQueue store 会导致按钮操作后被空的 manager 缓存冲回去，
                  // 因此为当前会话维护与官方 RPC snapshot 一致的镜像，并保留原生 RPC 操作。
                  if (manager.__wbsQueueMirrorInstalled !== 2) {
                    // ConversationController 会跨脚本重注入存活；用版本号而不是布尔标记，
                    // 发现旧桥接时强制覆盖，避免继续执行上一版失效的 queueManager 方法。
                    Object.defineProperty(manager, '__wbsQueueMirrorInstalled', { value: 2, configurable: true });
                    Object.defineProperty(manager, '__wbsQueueMirrorItems', { value: [], writable: true, configurable: true });
                    Object.defineProperty(manager, '__wbsQueueOriginalItems', { value: manager.items, configurable: true });
                    manager.items = function () { return manager.__wbsQueueMirrorItems.slice(); };
                    manager.delete = function (itemId) {
                      var adapter = window.__wbsAdapter;
                      if (!adapter || typeof adapter.removeConversationMessageQueueItem !== 'function') {
                        return Promise.reject(new Error('WorkBuddy 队列删除接口不可用'));
                      }
                      return Promise.resolve(adapter.removeConversationMessageQueueItem(sessionId, itemId));
                    };
                    manager.sendNow = function (itemId) {
                      var adapter = window.__wbsAdapter;
                      if (!adapter || typeof adapter.sendConversationMessageQueueItemNow !== 'function') {
                        return Promise.reject(new Error('WorkBuddy 队列立即发送接口不可用'));
                      }
                      return Promise.resolve(adapter.sendConversationMessageQueueItemNow(sessionId, itemId));
                    };
                    manager.move = function (itemId, index) {
                      var adapter = window.__wbsAdapter;
                      var items = manager.__wbsQueueMirrorItems.slice();
                      var from = items.findIndex(function (item) { return item && String(item.id) === String(itemId); });
                      if (from < 0) return Promise.resolve();
                      var targetIndex = Math.max(0, Math.min(Number(index) || 0, items.length - 1));
                      var moved = items.splice(from, 1)[0];
                      items.splice(targetIndex, 0, moved);
                      var orderedIds = items.map(function (item) { return item && item.id; }).filter(Boolean);
                      if (!adapter || typeof adapter.reorderConversationMessageQueueItems !== 'function') {
                        return Promise.reject(new Error('WorkBuddy 队列排序接口不可用'));
                      }
                      return Promise.resolve(adapter.reorderConversationMessageQueueItems(sessionId, orderedIds));
                    };
                  }
                  manager.__wbsQueueMirrorItems = queueItems.slice();
                }
                if (store && typeof store.setPromptQueue === 'function') {
                  store.setPromptQueue(queueItems);
                  controller.promptQueue.emitQueueUpdate();
                  if (!snapshot.__wbsOptimistic) delete modernOptimisticQueueIds[sessionId];
                  return true;
                }
              }
              cur = cur.return;
            }
            break;
          }
        }
      } catch (e) {}
      return false;
    }

    function dropModernOptimisticItem(sessionId) {
      if (!sessionId || !modernOptimisticQueueIds[sessionId]) return Promise.resolve();
      var adapter = window.__wbsAdapter;
      if (!adapter || typeof adapter.getConversationMessageQueue !== 'function') return Promise.resolve();
      var id = modernOptimisticQueueIds[sessionId];
      return Promise.resolve(adapter.getConversationMessageQueue(sessionId)).then(function (snapshot) {
        if (snapshot && Array.isArray(snapshot.items)) {
          snapshot.items = snapshot.items.filter(function (item) { return String(item && item.id) !== String(id); });
          syncModernQueueSnapshot(sessionId, snapshot);
        }
        delete modernOptimisticQueueIds[sessionId];
      }).catch(function () { delete modernOptimisticQueueIds[sessionId]; });
    }

    function getModernQueueSnapshot(adapter, sessionId, preferred) {
      if (preferred && Array.isArray(preferred.items) &&
          (preferred.items.length > 0 || preferred.runtime != null || preferred.version != null || preferred.updatedAt != null)) {
        return Promise.resolve(preferred);
      }
      if (!adapter || typeof adapter.getConversationMessageQueue !== 'function') return Promise.resolve(preferred || null);
      try {
        return Promise.resolve(adapter.getConversationMessageQueue(sessionId)).then(function (fresh) {
          return fresh || preferred || null;
        });
      } catch (e) {
        return Promise.resolve(preferred || null);
      }
    }

    function findWbsAdapter() {
      // 缓存校验：adapter 的官方包装方法必须仍在（切账号/重挂载后旧实例可能失效，需重新查找）
      if (window.__wbsAdapter && typeof window.__wbsAdapter.enqueueConversationMessageQueueItem === 'function' &&
          typeof window.__wbsAdapter.pauseConversationMessageQueue === 'function') return window.__wbsAdapter;
      var found = WBS_COMPAT.findQueueAdapter(document);
      if (!found || !found.adapter) return null;
      if (found.kind !== 'modern') {
        window.__wbsAdapter = WBS_COMPAT.markQueueAdapter(found.adapter, found.kind);
        return window.__wbsAdapter;
      }

      // 新版顶层 adapter 的方法位于原型链，并负责通知官方队列面板。兼容层只负责发现，
      // 此处包装返回值，把真实 snapshot 同步到当前 ConversationController store。
      var target = found.adapter;
      var shim = {};
      ['enqueueConversationMessageQueueItem', 'pauseConversationMessageQueue', 'resumeConversationMessageQueue',
       'sendConversationMessageQueueItemNow', 'getConversationMessageQueue', 'getQueueState',
       'activateConversationMessageQueue', 'removeConversationMessageQueueItem',
       'reorderConversationMessageQueueItems'].forEach(function (m) {
        if (typeof target[m] === 'function') {
          shim[m] = function () {
            var args = Array.prototype.slice.call(arguments);
            var sessionId = args[0];
            var result = target[m].apply(target, args);
            return Promise.resolve(result).then(function (snapshot) {
              syncModernQueueSnapshot(sessionId, snapshot);
              return snapshot;
            });
          };
        }
      });
      // Composer content-block requests are handled by WorkBuddy's Slate owner.
      // Keep the original receiver so prototype methods retain their context.
      ['requestInsertContentBlocks', 'requestSendPrompt', 'onInsertContentBlocksRequest'].forEach(function (m) {
        if (typeof target[m] === 'function') {
          shim[m] = function () {
            return target[m].apply(target, arguments);
          };
        }
      });
      Object.defineProperty(shim, 'currentActiveSessionId', {
        enumerable: true,
        configurable: true,
        get: function () {
          try {
            return target.currentActiveSessionId || WBS_COMPAT.getSelectedConversationId(document) || null;
          } catch (e) {
            return null;
          }
        },
      });
      window.__wbsAdapter = WBS_COMPAT.markQueueAdapter(shim, 'modern');
      return window.__wbsAdapter;
    }
    function bootstrapModernQueueBridge() {
      try {
        var adapter = findWbsAdapter();
        if (!WBS_COMPAT.isModernQueueAdapter(adapter)) return;
        var sessionId = adapter && adapter.currentActiveSessionId;
        if (!sessionId || typeof adapter.getConversationMessageQueue !== 'function') return;
        if (CAPS.enhance === false) return;
        // 官方队列块里带着我们写的 _meta.workdaddyStash 标记 ⇒ 内存注册表被重建后靠它把暂存项认回来。
        Promise.resolve(adapter.getConversationMessageQueue(sessionId)).then(function (snapshot) {
          var items = snapshot && Array.isArray(snapshot.items) ? snapshot.items : [];
          var ids = stashIds(sessionId);
          items.forEach(function (item) {
            var blocks = item && (item.contentBlocks || item.blocks || item.content);
            if (item && item.id != null && Array.isArray(blocks) && blocks.some(function (b) {
              return b && b._meta && b._meta.workdaddyStash === true;
            }) && ids.indexOf(String(item.id)) < 0) ids.push(String(item.id));
          });
          if (ids.length) { syncQueueDomIds(sessionId, snapshot); syncQueueTags(); }
        }).catch(function () {});
      } catch (e) {}
    }

    // 新版布局冷启动时 React adapter/当前会话可能还在挂载。首次点击不能把
    // 这类“暂不可用”误判成队列故障并写入旧版本地 stash，否则官方队列准备好后
    // 第二次点击会得到两条。这里异步等待官方 adapter + 当前会话，不阻塞渲染主线程。
    function waitForModernQueueAdapter(maxMs) {
      var startedAt = Date.now();
      var limit = Number(maxMs) > 0 ? Number(maxMs) : 10000;
      return new Promise(function (resolve, reject) {
        function probe() {
          if (!alive) return reject(new Error('注入组件已销毁'));
          try {
            var adapter = window.__wbsAdapter || findWbsAdapter();
            var sessionId = adapter && adapter.currentActiveSessionId;
            if (WBS_COMPAT.isModernQueueAdapter(adapter) && sessionId &&
                typeof adapter.enqueueConversationMessageQueueItem === 'function' &&
                typeof adapter.pauseConversationMessageQueue === 'function') {
              return resolve({ adapter: adapter, sessionId: sessionId });
            }
          } catch (_) {}
          if (Date.now() - startedAt >= limit) {
            var e = new Error('WorkBuddy 队列尚未准备完成');
            e.code = 'WBS_QUEUE_NOT_READY';
            return reject(e);
          }
          setBuildTimeout(probe, 100);
        }
        probe();
      });
    }

    // 后台预热只做只读查找，不触碰用户操作；点击路径随后直接复用缓存。
    function warmModernQueueAdapter() {
      if (!alive || CAPS.enhance === false || window.__wbsAdapter) return;
      try { findWbsAdapter(); } catch (e) {}
    }
    setBuildTimeout(warmModernQueueAdapter, 0);
    setBuildTimeout(warmModernQueueAdapter, 120);
    setBuildTimeout(warmModernQueueAdapter, 500);
    setBuildTimeout(warmModernQueueAdapter, 1500);
    // ConversationController/queueManager 会跨重注入存活；注入后主动只读拉一次当前队列，
    // 立即安装或升级按钮桥接，不要求用户先再次点击“暂存提示词”。
    setBuildTimeout(bootstrapModernQueueBridge, 300);
    setBuildTimeout(bootstrapModernQueueBridge, 1200);
    function handleModernQueueActionClick(event) {
      if (!event || event.button > 0) return;
      var button = event.target && event.target.closest && event.target.closest('.cb-message-queue-item-actions button.icon-btn');
      if (!button) return;
      var cell = button.closest('.cb-message-queue-item');
      if (!cell) return;
      var itemId = cell.getAttribute('data-queue-item-id');
      // Real rows must stay owned by WorkBuddy's React callbacks: they use
      // inputApi.setBlocks() for edit and promptQueue.sendNow() for guided send.
      if (!itemId || itemId.indexOf('wbs-pending-') !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      if (typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation();
    }
    listen(document, 'click', handleModernQueueActionClick, true);

    // 输入框内容在顶层 contentToBlocks 中转为可克隆的官方队列 blocks。
    // 入队/暂停全部走 adapter 的官方包装方法（enqueueConversationMessageQueueItem / pauseConversationMessageQueue）：
    // 包装方法内部会调用 client RPC + _notifyQueueUpdate(snapshot)（sanitize + 存快照 + 同步运行时 + 通知面板回调），
    // 官方面板正是靠这一条链路刷新的。手动直调 client.sessions.* 或手动喂 _queueCallbacks 都会绕过/复刻这条
    // 链路——前者导致面板不刷新，后者（外部驱动宿主队列回调）经实测在渲染进程级崩溃，绝不可用。
    // 本地兜底仅在官方包装不可用（adapter 缺失/接口不全）时触发。

    // ===== 队列消息「暂存提示词」标签 =====
    // 通过「暂存提示词」按钮入队的消息，在 queue cell 的操作区最左边插入小标签「暂存提示词」。
    // 【稳定性】只做幂等的标签插入/移除，绝不动 class/draggable 等 React 管理的属性——
    // 面板重渲染时我们的属性变更会与 React 的 draggable 属性互相覆盖触发 mutation 风暴（切会话卡死）。
    // 排序保持由 WorkBuddy 自身调度器决定（暂存=暂停态，不会被自动发送插队），不再做任何 reorder。
    // 通过官方 queue item id 记录；旧版无 id 时才保留完整文本精确匹配。
    var stashedBySession = {};
    var stashedIdsBySession = {};
    function stashSigs(sessionId) {
      if (!sessionId) return [];
      var arr = stashedBySession[sessionId];
      if (!arr) { arr = []; stashedBySession[sessionId] = arr; }
      return arr;
    }
    function stashIds(sessionId) {
      if (!sessionId) return [];
      var arr = stashedIdsBySession[sessionId];
      if (!arr) { arr = []; stashedIdsBySession[sessionId] = arr; }
      return arr;
    }
    function recordStashQueueItem(sessionId, blocks, snapshot) {
      // Ensure the session is included in the guard loop even when the queue
      // snapshot gives us an id and no legacy text signature is needed.
      stashSigs(sessionId);
      var ids = stashIds(sessionId);
      var wanted = normalizeQueueText(blocks);
      var items = snapshot && Array.isArray(snapshot.items) ? snapshot.items : [];
      var candidate = null;
      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        if (!item || item.id == null || ids.indexOf(String(item.id)) >= 0) continue;
        if (wanted && normalizeQueueText(item.contentBlocks || item.blocks || item.content) === wanted) {
          if (!candidate || (Number(item.order || 0) > Number(candidate.order || 0))) candidate = item;
        }
      }
      if (candidate) {
        ids.push(String(candidate.id));
        return;
      }
      // Only use text fallback when the returned queue has no stable ids at all.
      // Recording a signature before RPC success would make a failed stash look
      // like a real stash and misclassify the user's next ordinary prompt.
      if (items.length && items.some(function (item) { return item && item.id != null; })) return;
      if (wanted) {
        var arr = stashSigs(sessionId);
        if (arr.indexOf(wanted) < 0) arr.push(wanted);
      }
    }
    // 判断一个 queue item 是否为「暂存提示词」消息（按文本签名匹配，仅当前会话）
    function isStashItem(sessionId, it) {
      var arr = stashSigs(sessionId), ids = stashIds(sessionId);
      if (!arr.length && !ids.length) return false;
      var domId = '';
      try {
        domId = it.getAttribute('data-queue-item-id') || it.getAttribute('data-item-id') || '';
      } catch (_) {}
      if (domId) return ids.indexOf(String(domId)) >= 0;
      var contentEl = it.querySelector('.content');
      var txt = (contentEl && (contentEl.getAttribute('title') || contentEl.textContent) || '').replace(/\s+/g, ' ').trim();
      if (!txt || ids.length) return false;
      return arr.some(function (s) { return normalizeQueueText(s) === txt; });
    }
    function syncQueueDomIds(sessionId, snapshot) {
      if (!snapshot || !Array.isArray(snapshot.items)) return;
      var domItems = document.querySelectorAll('.cb-message-queue-item');
      var byText = {};
      snapshot.items.forEach(function (item) {
        if (!item || item.id == null) return;
        var text = normalizeQueueText(item.contentBlocks || item.blocks || item.content);
        if (!text) return;
        if (!byText[text]) byText[text] = [];
        byText[text].push(item);
      });
      Object.keys(byText).forEach(function (text) {
        byText[text].sort(function (a, b) { return Number(a.order || 0) - Number(b.order || 0); });
      });
      var seen = {};
      Array.prototype.forEach.call(domItems, function (domItem) {
        var contentEl = domItem.querySelector('.content');
        var text = normalizeQueueText(contentEl && (contentEl.getAttribute('title') || contentEl.textContent) || '');
        var candidates = byText[text] || [];
        var index = seen[text] || 0;
        seen[text] = index + 1;
        var match = candidates[index];
        if (match && match.id != null) domItem.setAttribute('data-queue-item-id', String(match.id));
        else domItem.removeAttribute('data-queue-item-id');
      });
    }
    // 同步标签（仅当前会话的暂存签名）。只做幂等 DOM 插入/移除，不改 React 属性。
    function syncQueueTags() {
      var sessionId = (window.__wbsAdapter && window.__wbsAdapter.currentActiveSessionId);
      var arr = stashSigs(sessionId), ids = stashIds(sessionId);
      if (!alive || (!arr.length && !ids.length)) return;
      var items = document.querySelectorAll('.cb-message-queue-item');
      Array.prototype.forEach.call(items, function (it) {
        var actions = it.querySelector('.cb-message-queue-item-actions');
        if (!actions) return;
        var hasTag = !!it.querySelector('.wbs-queue-tag');
        var matched = isStashItem(sessionId, it);
        if (matched) {
          if (!hasTag) {
            var tag = el('span', 'wbs-queue-tag');
            tag.innerHTML =
              '<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">' +
              '<path d="M2.53 2.53A2.25 2.25 0 0 1 4.12 2h6.13c.6 0 1.17.24 1.59.66l9.5 9.5a2.25 2.25 0 0 1 0 3.18l-5.4 5.4a2.25 2.25 0 0 1-3.18 0l-9.5-9.5a2.25 2.25 0 0 1-.66-1.59V4.12c0-.6.24-1.17.66-1.59zM7.06 8.56a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/></svg>' +
              '<span>暂存提示词</span>';
            actions.insertBefore(tag, actions.firstChild);
            applyI18n(tag);
          }
          // data-wbs-stash 标记：禁拖（dragstart 捕获拦截）+ 隐藏拖拽图标（CSS）。data 属性 React 不管理，幂等设置安全
          it.setAttribute('data-wbs-stash', '1');
        } else {
          if (hasTag) {
            var t = it.querySelector('.wbs-queue-tag');
            if (t) t.remove();
          }
          it.removeAttribute('data-wbs-stash');
        }
      });
    }
    function watchQueueOrder() { /* no-op：不做 reorder（私有 RPC 在切会话时会使渲染进程崩溃，日志证实） */ }
    // ===== 暂存项暂停守护 =====
    // 官方 pause 状态不稳定：backend 重启(normalizeQueueForRestart 只保留 error reason)或新 prompt 时会丢失 paused，
    // 回复完成后 dispatcher 会把队列 pending 项自动激活发送（daemon 日志实锤 [queue.dispatcher] prompt completed; activating）。
    // 守护 = 动态暂停策略，保证「普通项自动发送、暂存项只手动发送」：
    //   · 队列有普通 pending 项 → 保持未暂停（官方自动发送最上面的普通项，普通在前由排序守护保证）；
    //   · 只剩暂存 pending 项 → paused=true 挡住自动发送；
    //   · 用户点暂存项发送（sending）→ 放行该条（resume + 重放官方 sendQueueItemNow）；
    //   · 无暂存项 → 解除暂停、停止守护。
    // 识别复用 stashedBySession/stashedIdsBySession；按会话独立守护，切换会话不影响其他会话的暂存项。
    var stashSendingSince = {}; // sid -> ts：该会话 sending 暂存项出现时间（判断是否空闲卡住）
    // 2026-09-30【BUG5 修复】该会话「连续处于 paused」的起始时刻，以及卡死自救阈值。
    // 只用于「有普通 pending 在等发送」时超时强制放行；纯暂存项**永不**因超时被发出去。
    var stashPauseSince = {};   // sid -> ts
    var STASH_PAUSE_STUCK_MS = 30000; // 30s：普通项被暂停挡住超过这个时长就放弃等排序守护
    // 顺序合规判定：按 order 排序的 pending 项中，第一个不是暂存项（即普通项在最前）
    function stashOrderValid(items, sessionId) {
      var arr = stashSigs(sessionId), ids = stashIds(sessionId);
      if (!items || (!arr.length && !ids.length)) return true;
      var pendings = [];
      for (var i = 0; i < items.length; i++) {
        if (items[i].status === 'pending') pendings.push(items[i]);
      }
      if (!pendings.length) return true;
      pendings.sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      return !isStashQueueItem(pendings[0], ids, arr);
    }
    function guardStashedPause() {
      if (!alive || CAPS.enhance === false) return;
      var adapter = window.__wbsAdapter;
      if (!adapter || typeof adapter.getConversationMessageQueue !== 'function' ||
          typeof adapter.pauseConversationMessageQueue !== 'function' ||
          typeof adapter.resumeConversationMessageQueue !== 'function' ||
          typeof adapter.sendConversationMessageQueueItemNow !== 'function') return;
      var sids = Object.keys(stashedBySession);
      if (!sids.length) return;
      for (var gi = 0; gi < sids.length; gi++) {
        (function (sid) {
          var arr = stashSigs(sid), ids = stashIds(sid);
          if (!arr.length && !ids.length) { delete stashedBySession[sid]; delete stashedIdsBySession[sid]; return; }
          var p;
          try { p = adapter.getConversationMessageQueue(sid); } catch (e) { return; }
          Promise.resolve(p).then(function (q) {
            if (!q || !q.items || !q.runtime) return;
            // The DOM belongs to the currently visible conversation. A guard
            // pass for a background session must never stamp its ids onto the
            // active session while the user is switching conversations.
            if (adapter.currentActiveSessionId === sid) {
              syncQueueDomIds(sid, q);
              syncQueueTags();
            }
            var hasStashPending = false;
            var hasStashSending = false;
            var hasNormalPending = false;
            var sendingItemId = null;
            for (var k = 0; k < q.items.length; k++) {
              var it = q.items[k];
              if (it.status === 'sending') {
                if (isStashQueueItem(it, ids, arr)) { hasStashSending = true; if (!sendingItemId) sendingItemId = it.id; }
                continue;
              }
              if (it.status !== 'pending') continue;
              if (isStashQueueItem(it, ids, arr)) hasStashPending = true;
              else hasNormalPending = true;
            }
            // 【BUG1 修复】只要队列里存在「发送中」的项，就必须解除暂停 —— 不看顺序、不看它是不是暂存项。
            // 官方「引导会话（消息将被发出但模型不会中断）」的实现是：把该项标为 sending + immediateItemId，
            // 然后走 sendNow→continueAfterPrompt→activate。而 paused=true 会**拦停**这条链 ⇒ 引导消息发不出去。
            // ⚠️ 不能把 stashOrderValid（顺序合规）当条件：排序守护 watchQueueOrder 是 no-op
            //    （reorder 私有 RPC 在切会话时会让渲染进程崩溃，见其上注释），顺序一旦不合规就永远修不好
            //    ⇒ 旧实现在这种情况下**永不 resume**，队列被永久暂停 = 引导会话稳定失效。
            if (sendingItemId && q.runtime && q.runtime.paused) {
              try { adapter.resumeConversationMessageQueue(sid); crumb('guard:sending-resume'); } catch (e) {}
            }
            if (hasStashSending) {
              // 用户点了发送按钮（官方 sendQueueItemNow 把该条标为 sending + immediateItemId）：
              // 官方真正发送走 sendNow→continueAfterPrompt→activate 链路，若 paused=true 会拦停 → 卡 loading。
              // 若 2s 后该条仍未被 agent 自动消费（空闲场景）→ resume（清 paused）后重走官方
              // sendConversationMessageQueueItemNow：其内部会再调 continueAfterPrompt，paused=false 时官方自然
              // activate 并 dispatch 发送这一条（immediateItemId 指向它，不会误发其他项）。
              // 发送完成后动态暂停策略会在下一轮接管（有普通 pending 保持放行、只剩暂存则暂停）。
              if (!stashSendingSince[sid]) stashSendingSince[sid] = Date.now();
              if (Date.now() - stashSendingSince[sid] > 2000) {
                delete stashSendingSince[sid];
                var retrySend = function () {
                  try {
                    Promise.resolve(adapter.sendConversationMessageQueueItemNow(sid, sendingItemId))
                      .then(function () { crumb('guard:manual-send-ok'); })
                      .catch(function () { crumb('guard:manual-send-fail'); });
                  } catch (e) {}
                };
                if (q.runtime.paused) {
                  Promise.resolve(adapter.resumeConversationMessageQueue(sid)).then(retrySend).catch(retrySend);
                } else {
                  retrySend();
                }
              }
              return; // 发送处理分支：跳过暂停/排序干预，等下轮结果
            }
            delete stashSendingSince[sid];
            // ===== 动态暂停策略 =====
            // 普通（会自动发送）项与暂存项共存的正确行为：
            //   · 队列里有普通 pending 项 → 保持未暂停，回复完成后官方自动发送最上面的普通项
            //     （普通在前、暂存在后由排序守护 enforceStashOrder 保证，activate 永远先取普通项）；
            //   · 只剩暂存 pending 项 → 暂停，挡住暂存项被自动发送；
            //   · 已无本插件暂存项 → 解除暂停、停止守护。
            // 2026-09-30【BUG5 修复】`paused` 是**渲染进程内存态**，一旦无人解除，用户就只能
            // 彻底退出 WorkBuddy。实测（daemon.log 的 breadcrumb）：`pause:ok` 出现 6 次、
            // `guard:sending-resume` 6 次，而主恢复路径 `guard:auto-send-resume` **0 次**
            // ⇒ 恢复条件太窄（卡在 stashOrderValid）就会永久卡死。三条加固：
            //   ① 有普通项在等发送 ⇒ 顺序不合规也允许「超时强制放行」；
            //   ② resume 是**异步**的 ⇒ 没确认恢复正常之前**不撤守护**（原来删了登记就再没人补一次）；
            //   ③ 只有纯暂存项 ⇒ 永远保持暂停（超时也不放行，否则等于把暂存内容自动发出去）。
            var pauseStuckMs = Date.now() - (Number(stashPauseSince[sid]) || 0);
            if (q.runtime.paused) {
              if (!stashPauseSince[sid]) stashPauseSince[sid] = Date.now();
            } else {
              delete stashPauseSince[sid];
            }
            var resumeQueue = function (tag) {
              try {
                Promise.resolve(adapter.resumeConversationMessageQueue(sid))
                  .then(function () { crumb(tag); })
                  .catch(function () { crumb(tag + '-fail'); });
              } catch (e) { crumb(tag + '-throw'); }
            };
            if (hasNormalPending) {
              // 有「会自动发送」的普通项在等 ⇒ 必须让路（这是用户真实的发送意图）。
              if (q.runtime.paused && stashOrderValid(q.items, sid)) {
                // 防御：仅当「第一个 pending 项是普通项」时放行——顺序违规时先等 enforceStashOrder 修正，
                // 避免 resume 后官方 activate 误取到排在前面的暂存项
                resumeQueue('guard:auto-send-resume');
              } else if (q.runtime.paused && pauseStuckMs > STASH_PAUSE_STUCK_MS) {
                // 顺序一直修不动（reorder RPC 会让渲染进程崩溃，见 enforceStashOrder 注释）⇒ 放弃等待、强制放行。
                // 代价：排在前面的暂存项可能被官方先取走；但「发不出话、必须重启客户端」严重得多。
                crumb('guard:pause-stuck[' + Math.round(pauseStuckMs / 1000) + 's]');
                resumeQueue('guard:pause-stuck-resume');
              }
              if (hasStashPending) {
                enforceStashOrder(sid, q.items, arr);
              } else if (!q.runtime.paused) {
                // 普通项还在、但已无本插件暂存项、且**确认**队列没在暂停 ⇒ 交给官方正常调度，停止守护。
                // ⚠️ 必须带 `!q.runtime.paused` 这个前提：resume 是异步的，立刻撤会让失败的那次无人重试。
                delete stashedBySession[sid];
                delete stashedIdsBySession[sid];
                delete stashPauseSince[sid];
              }
            } else if (hasStashPending) {
              // 只剩暂存项：保持暂停（这是暂存语义本身要求的，**不做超时放行**）
              if (!q.runtime.paused) {
                try {
                  adapter.pauseConversationMessageQueue(sid, 'manual');
                  crumb('guard:repause');
                } catch (e) {}
              }
            } else {
              // 队列中已无本插件暂存项（用户已手动发送/移除）：解除暂停，恢复正常队列行为
              if (q.runtime.paused) resumeQueue('guard:resume');
              if (!q.runtime.paused) {
                delete stashedBySession[sid];
                delete stashedIdsBySession[sid];
                delete stashPauseSince[sid];
              }
            }
          }).catch(function () {});
        })(sids[gi]);
      }
    }
    // ===== 队列排序守护：普通项在前、暂存项在后 =====
    // 用户在队列中拖拽排序时，不允许把「会自动发送」的普通项拖到带「暂存提示词」标签的项之后。
    // 这里在守护轮询里检测顺序：只要存在普通项排在任一暂存项之后 → 用官方 reorderConversationMessageQueueItems
    // （官方包装方法：client RPC + _notifyQueueUpdate 刷新面板）重排为「普通项保持原相对顺序在前 + 暂存项保持原相对顺序在后」。
    // 【稳定性】受历史教训约束（reorder RPC 在切会话窗口可能使渲染进程崩溃，日志证实）：
    // 仅当真实违规时触发 + 在途互斥 + 4s 冷却 + 会话切换保护 + 全程 try/catch 静默，失败只记录 crumb 不抛错。
    var stashReorderBusy = false;
    var stashReorderAt = 0;
    function enforceStashOrder(sessionId, items, arr) {
      var ids = stashIds(sessionId);
      if (!alive || !items || (!arr || !arr.length) && !ids.length) return;
      if (stashReorderBusy) return;
      var now = Date.now();
      if (now - stashReorderAt < 4000) return; // 冷却：低频修正，避免 reorder RPC 风暴
      var adapter = window.__wbsAdapter;
      if (!adapter || typeof adapter.reorderConversationMessageQueueItems !== 'function') return;
      // 按 order 升序排序（排除 sending 项：用户正在手动发送，不参与排序修正/不移动它），记录每个 item 是否暂存
      var sorted = items.filter(function (it) { return it.status !== 'sending'; })
        .slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
      if (sorted.length < 2) return;
      var stashMap = {};
      var firstStashIdx = -1, lastNormalIdx = -1;
      for (var i = 0; i < sorted.length; i++) {
        if (isStashQueueItem(sorted[i], ids, arr)) {
          stashMap[sorted[i].id] = true;
          if (firstStashIdx < 0) firstStashIdx = i;
        } else {
          lastNormalIdx = i;
        }
      }
      // 违规条件：存在普通项排在任一暂存项之后（即最后一个普通项的位置 > 第一个暂存项的位置）
      if (firstStashIdx < 0 || lastNormalIdx <= firstStashIdx) return;
      // 期望顺序：普通项（保持原相对顺序）+ 暂存项（保持原相对顺序）
      var orderedIds = [];
      for (var j = 0; j < sorted.length; j++) if (!stashMap[sorted[j].id]) orderedIds.push(sorted[j].id);
      for (var k = 0; k < sorted.length; k++) if (stashMap[sorted[k].id]) orderedIds.push(sorted[k].id);
      // 会话切换保护：reorder 前确认会话 id 仍可用，且避免跨会话竞态
      var curSid = adapter.currentActiveSessionId;
      if (!curSid) return;
      stashReorderBusy = true;
      crumb('order:reorder');
      Promise.resolve(adapter.reorderConversationMessageQueueItems(sessionId, orderedIds))
        .then(function () { crumb('order:ok'); })
        .catch(function (e) { crumb('order:fail'); })
        .finally(function () {
          stashReorderBusy = false;
          stashReorderAt = Date.now();
        });
    }
    // 兼容旧调用点（onDomChange/onInputSync/setTimeout 仍调用旧函数名，改为内部转发）
    function wrapQueueReorder() { /* no-op：见 watchQueueOrder */ }
    // 新版输入组件将每个会话的草稿保存在 composer store，并持久化到
    // localStorage 的 cb-draft:<conversationId>。只清 Slate/DOM 会导致切回会话时旧草稿重新水合。
    // 这里沿当前 composer 的 fiber 向上找官方 store.api.clear()，仅接受 activeSessionId 与
    // 暂存会话完全一致的 store；持久化键删除是官方 store 更新未同步落盘时的窄兜底。
    function clearModernComposerDraft(ed, sessionId) {
      if (!WBS_COMPAT.hasModernQueueSurface(document) || !ed || !sessionId || !document.contains(ed)) return false;
      var node = ed;
      for (var up = 0; up < 20 && node; up++) {
        var fk = Object.keys(node).find(function (k) {
          return k.indexOf('__reactFiber$') === 0 || k.indexOf('__reactInternalInstance') === 0;
        });
        if (fk) {
          var cur = node[fk], seen = 0;
          while (cur && seen < 120) {
            var p = cur.memoizedProps;
            // CodeBuddy：ChatInput 的 ref 上是活的 Slate 句柄，clear() 会连模型一起清；
            // 用 execCommand 删只会清 DOM，Slate 里还留着内容 ⇒ 下次输入会"复活"。
            var nativeRef = cur.ref && cur.ref.current;
            if (CAPS.nativeComposer && nativeRef && typeof nativeRef.clear === 'function' &&
                typeof nativeRef.prepareBeforeSubmit === 'function') {
              try { nativeRef.clear(); } catch (_) { return false; }
              return true;
            }
            var store = p && p.store;
            if (WBS_COMPAT.isComposerStore(store, sessionId)) {
              try { store.api.clear(); } catch (_) { return false; }
              try {
                var draftKey = WBS_COMPAT.draftStorageKey(sessionId);
                if (draftKey) localStorage.removeItem(draftKey);
              } catch (_) {}
              return true;
            }
            cur = cur.return; seen++;
          }
        }
        node = node.parentElement;
      }
      return false;
    }
    // 清空输入框：新版布局先清官方 composer store；旧版布局仍通过 React fiber
    // 找 Slate onChange。两端最后都用 DOM 编辑命令做显示同步兜底。
    // 【切会话守卫】入队 await 期间可能发生会话切换：此时 fiber 链可能已失效/指向旧会话，
    // 直接清 store/onChange 有渲染进程风险——一律跳过（输入框留着内容，用户可见可清）。
    function clearComposerViaOnChange(expectedContent) {
      try {
        var wbsA = window.__wbsAdapter;
        if (stashSessionAtClick && wbsA && wbsA.currentActiveSessionId &&
            wbsA.currentActiveSessionId !== stashSessionAtClick) return; // 会话已切换：跳过清空
        // The queue RPC is asynchronous. Never clear text that the user typed
        // after clicking stash while that RPC was in flight.
        if (expectedContent) {
          var currentContent = getComposerContent();
          if (!stashContentMatches(expectedContent, currentContent)) return;
        }
        var mic = document.querySelector('.voice-mic-wrap');
        var ed = null;
        if (mic) {
          var p0 = mic.parentElement;
          for (var up = 0; up < 6 && p0; up++) {
            var e = p0.querySelector('[contenteditable="true"]');
            if (e) { ed = e; break; }
            p0 = p0.parentElement;
          }
        } else {
          // 新版布局（无 voice-mic-wrap）：复用通用输入框定位（视口下半部可见的 contenteditable）
          ed = findComposer();
        }
        var modernDraftCleared = clearModernComposerDraft(ed, stashSessionAtClick);
        if (modernDraftCleared) return;
        var cleared = false;
        var node = ed;
        for (var up = 0; up < 20 && node; up++) {
          var fk = Object.keys(node).find(function (k) { return k.indexOf('__reactFiber') === 0; });
          if (fk) {
            var cur = node[fk], seen = 0;
            while (cur && seen < 120) {
              var p = cur.memoizedProps;
              if (p && typeof p === 'object' && typeof p.onChange === 'function' && Array.isArray(p.value) &&
                  p.value[0] && typeof p.value[0] === 'object' && Array.isArray(p.value[0].children)) {
                // 只清空有内容的（避免空输入也触发重渲染）；仅命中 Slate 文档结构（paragraph+children），
                // 防止误调其它组件的 onChange 造成渲染死循环/卡死
                var hasText = false;
                try {
                  hasText = (ed.innerText || '').replace(/[\uFEFF\u200B]/g, '').trim().length > 0 || !!ed.querySelector('[data-contentblock]');
                } catch (_) {}
                // 二次守卫：fiber 必须仍挂在活 DOM 上（React 重渲染期间节点可能已 detach）
                if (hasText && document.contains(ed)) {
                  p.onChange([{ type: 'paragraph', children: [{ text: '' }] }]);
                  cleared = true;
                  // DOM 兜底硬清：新版 Slate 输入框存在 value 与 DOM 脱节的场景
                  // （中文输入法 composition 未走通受控链 / 外部改 DOM），此时 React 认为
                  // value 已是空文档 → onChange 不产生 re-render → 文字残留输入框。
                  // execCommand('delete') 直接清 DOM 并触发 beforeinput，Slate 感知后同步，
                  // 与 onChange 在同一同步 tick 内执行，不会误删用户新输入。
                  try {
                    ed.focus();
                    var selC = window.getSelection();
                    var rangeC = document.createRange();
                    rangeC.selectNodeContents(ed);
                    selC.removeAllRanges(); selC.addRange(rangeC);
                    document.execCommand('delete');
                  } catch (eC) {}
                }
                return;
              }
              cur = cur.return; seen++;
            }
          }
          node = node.parentElement;
        }
        // 新版布局（无 mic）fiber 未命中回退：execCommand 全选删除（占位符一并清除，React/Slate 由 input 事件驱动更新），
        // 有内容才清（避免空输入也触发编辑命令），仍受 hadText 判断约束
        if (!cleared && !mic) {
          try {
            var hasTxt2 = (ed.innerText || '').replace(/[\uFEFF\u200B]/g, '').trim().length > 0;
            if (hasTxt2) {
              ed.focus();
              var sel2 = window.getSelection();
              var range2 = document.createRange();
              range2.selectNodeContents(ed);
              sel2.removeAllRanges();
              sel2.addRange(range2);
              document.execCommand('delete');
            }
          } catch (e2) {}
        }
      } catch (e) {}
    }
    // Preserve an occupied New Task draft locally before Agent creation. Keep
    // rich blocks in the existing stash format; only status crosses CDP.
    async function saveAutomationDraft() {
      var editor = findComposer();
      var newTask = Array.from(document.querySelectorAll('button.conversation-list-tab-button')).some(function (b) { return b.getAttribute('aria-selected') === 'true' && /^(新建任务|New Task)$/i.test((b.innerText || '').trim()); });
      if (!alive || !editor || (!editor.closest('.wb-home-composer') && !newTask)) return { saved: false };
      var content = getComposerContent();
      if (!content) return { saved: false };
      var uid = (state.current && state.current.uid) || null;
      if (content.textLen || content.items.length) {
        await api('/api/stash', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: uid, conversationId: 'automation-home-draft', content: content }) });
        if (!alive || editor !== findComposer() || !document.contains(editor) ||
            uid !== ((state.current && state.current.uid) || null) || !stashContentMatches(content, getComposerContent())) return { saved: false };
        toast('原输入框草稿已保存到暂存', false, root);
      }
      return { saved: true };
    }
    window.__wbsSaveAutomationDraft = saveAutomationDraft;
    registerDisposer(function () { if (window.__wbsSaveAutomationDraft === saveAutomationDraft) delete window.__wbsSaveAutomationDraft; });
    // 队列操作超时包装：WorkBuddy 内部 Promise 可能永不 settle，超时后走本地暂存兜底，避免"卡死"
    function withQueueTimeout(promise, ms) {
      return new Promise(function (resolve, reject) {
        var done = false;
        var t = setBuildTimeout(function () {
          if (!done) {
            done = true;
            var timeoutError = new Error('WorkBuddy 队列响应超时（' + Math.round(ms / 1000) + 's）');
            timeoutError.code = 'WBS_QUEUE_TIMEOUT';
            reject(timeoutError);
          }
        }, ms);
        promise.then(function (r) { if (!done) { done = true; clearTimeout(t); resolve(r); } },
          function (e) { if (!done) { done = true; clearTimeout(t); reject(e); } });
      });
    }
    function enqueueToWorkBuddyQueue(content) {
      try {
        var blocks = contentToBlocks(content);
        if (!blocks.length) return Promise.reject(new Error('输入框内容为空'));
        // 在官方 block 的 _meta 里留一个不可见标记：重注入 / 会话重建后靠它认回暂存项，
        // 不用去匹配用户文本，也不会把普通队列项误判成暂存项。
        blocks = blocks.map(function (block) {
          var copy = Object.assign({}, block);
          copy._meta = Object.assign({}, (block && block._meta) || {}, { workdaddyStash: true });
          return copy;
        });
        var cachedAdapter = window.__wbsAdapter || findWbsAdapter();
        var modernQueue = WBS_COMPAT.isModernQueueAdapter(cachedAdapter) || WBS_COMPAT.hasModernQueueSurface(document);
        var ready = modernQueue
          ? waitForModernQueueAdapter(10000)
          : Promise.resolve({ adapter: cachedAdapter, sessionId: null });
        return ready.then(function (readyState) {
          var adapter = readyState && readyState.adapter;
          // 官方包装方法必须齐全：enqueueConversationMessageQueueItem（入队+刷新面板）/ pauseConversationMessageQueue（暂停自动发送+刷新面板）
          if (!adapter || typeof adapter.enqueueConversationMessageQueueItem !== 'function' ||
              typeof adapter.pauseConversationMessageQueue !== 'function') {
            throw new Error('未找到 WorkBuddy 队列接口');
          }
          var sessionId = readyState.sessionId || adapter.currentActiveSessionId;
          if (!sessionId) throw new Error('未获取到当前会话');
          // 记录本次实际入队使用的会话 id。等待冷启动就绪期间也不允许换会话后误清空输入。
          stashSessionAtClick = sessionId;
          var modernAdapter = WBS_COMPAT.isModernQueueAdapter(adapter);
          var enqueueSnapshot = null;
          // 关键事务顺序：先暂停，再入队。新版 5.4 的 dispatcher 会在 enqueue RPC
          // 返回前继续 activate()，旧的“先入队后暂停”会把已有普通项全部发送掉。
          var pauseWait = modernAdapter
            ? withQueueTimeout(adapter.pauseConversationMessageQueue(sessionId, 'manual'), 5000)
            : Promise.resolve(null);
          return pauseWait
            .then(function () { crumb('pause:ok'); })
            .catch(function () { crumb('pause:fail'); return null; })
            .then(function () {
              // 立即把暂存项镜像到新版官方队列 store，避免 RPC 冷启动时 UI 空等数秒。
              // 真实快照返回后会整体替换该临时项；临时项不参与任何官方操作。
              if (modernAdapter) {
                try { syncModernQueueSnapshot(sessionId, { __wbsOptimistic: blocks }); } catch (e) {}
              }
              var rawEnqueue = adapter.enqueueConversationMessageQueueItem(sessionId, blocks);
              return Promise.resolve(rawEnqueue).then(function (snapshot) {
                // 某些 5.4 时机返回 null/{items:[]}，立即重新读取当前会话，避免
                // 暂存 ID 丢失或旧空快照覆盖 UI。
                return getModernQueueSnapshot(adapter, sessionId, snapshot);
              });
            })
            .then(function (snapshot) {
              enqueueSnapshot = snapshot;
              recordStashQueueItem(sessionId, blocks, snapshot);
              crumb('enqueue:done');
              // 入队后立即执行一轮守护，保持暂存项暂停。
              try { guardStashedPause(); } catch (e) {}
              return { ok: true, blocks: blocks.length, sessionId: sessionId, snapshot: enqueueSnapshot };
            });
        });
      } catch (e) {
        // 同步异常防护：adapter/队列 API 任何同步抛错都不中断点击链，转 reject 走本地暂存兜底
        return Promise.reject(e instanceof Error ? e : new Error(String(e)));
      }
    }

    var stashBusy = false;
    var stashBusyTimer = null;
    // 新版官方入队 Promise 可能晚于 UI 超时才 settle。保留同一内容的
    // in-flight 事务，后续重复点击只复用原事务，绝不再次调用 enqueue。
    var stashInFlight = null;
    var stashSessionAtClick = null; // 点击暂存时的会话 id：清空输入框的切会话守卫用
    function crumb(msg) {
      try { console.log('[wbscrum]', msg); } catch (e) {}
      try {
        fetch(API + '/api/breadcrumb', { method: 'POST', headers: { 'content-type': 'application/json', 'X-WorkDaddy-Token': WBS_API_TOKEN }, body: JSON.stringify({ msg: msg }) }).catch(function () {});
      } catch (e) {}
    }
    listen(stashBtn, 'click', function () {
      // 官方入队仍在处理中时，无论看门狗是否已恢复按钮外观，都不允许
      // 再发起第二次 enqueue；否则冷启动慢响应会把同一提示词写入两次。
      if (stashBusy || stashInFlight) return;
      crumb('click:start');
      var content = getComposerContent();
      if (!content) { return; }
      stashBusy = true;
      stashBtn.style.opacity = '0.6';
      // 看门狗：15s 内未完成强制解锁——WorkBuddy 队列 Promise 可能永不 settle，避免按钮永久"卡死"
      clearTimeout(stashBusyTimer);
      stashBusyTimer = setBuildTimeout(function () {
        stashBusy = false;
        stashBtn.style.opacity = '';
      }, 15000);
      // 任意时刻都能暂存：走官方包装入队 + 暂停（不自动发送）；面板刷新由 adapter 内部 _notifyQueueUpdate 完成。
      crumb('click:enqueue');
      stashSessionAtClick = (window.__wbsAdapter && window.__wbsAdapter.currentActiveSessionId) || null;
      var stashWork = enqueueToWorkBuddyQueue(content);
      stashInFlight = stashWork;
      stashWork
        .then(function (r) {
          clearComposerViaOnChange(content);
          syncStash(); // 输入框清空后隐藏暂存按钮
        })
        .catch(function (e) {
          var modernQueue = WBS_COMPAT.isModernQueueAdapter(window.__wbsAdapter) || WBS_COMPAT.hasModernQueueSurface(document);
          var optimisticCleanup = modernQueue ? dropModernOptimisticItem(stashSessionAtClick) : Promise.resolve();
          // A timeout is still retained for the legacy layout only. The modern layout does
          // not fall back after timeout: a late successful RPC must not be paired
          // with a local fallback item, which would create duplicate queue entries.
          if (e && e.code === 'WBS_QUEUE_TIMEOUT') {
            crumb('enqueue:timeout-no-fallback');
            return optimisticCleanup;
          }
          if (e && e.code === 'WBS_QUEUE_NOT_READY' && modernQueue) {
            crumb('enqueue:not-ready-no-fallback');
            return optimisticCleanup;
          }
          // 兜底：WorkBuddy 队列不可用时退回本地暂存
          var uidPromise = (state.current && state.current.uid)
            ? Promise.resolve(state.current.uid)
            : api('/api/current').then(function (c) { return (c && c.uid) || null; }).catch(function () { return null; });
          return optimisticCleanup.then(function () { return uidPromise; }).then(function (uid) {
            var convId = getConversationId();
            return api('/api/stash', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ uid: uid || null, conversationId: convId, content: content }),
            }).then(function () {
              // 已暂存到本地面板（WorkBuddy 队列不可用时兜底）：成功后同样清空输入框并刷新按钮显隐
              clearComposerViaOnChange(content);
              syncStash();
            });
          });
        })
        .catch(function (e) {
          // 暂存失败：静默（功能内部错误不影响输入框）
        })
        .finally(function () {
          clearTimeout(stashBusyTimer);
          stashBusy = false;
          stashInFlight = null;
          stashBtn.style.opacity = '';
          stashSessionAtClick = null;
        });
    });

    // One drawing per expression, shared by the live face, glass cutout and theme samples.
    // 82 × 64 design units render at 41 × 32. Keep even the thinnest lines legible at that size.
    var robotFaces = {
      idle:    ['待机','Ready', 'M27 24v10M55 24v10',10,'M36 40q5 5 10 0'],
      hello:   ['微笑','Hello', 'M19 31q7-15 14 0M49 31q7-15 14 0',6,'M32 39q9 12 18 0'],
      drag:    ['拖动中','Moving', 'M19 21l12 8-12 7M63 21l-12 8 12 7',6,'M37 44a4 4 0 1 0 8 0a4 4 0 1 0-8 0'],
      wink:    ['眨眼','Wink', 'M26 23v10M49 31l12-5',8,'M34 40q9 9 17-1'],
      rest:    ['休息','Resting', 'M18 29q8 10 16 0M48 29q8 10 16 0',6,'M37 42h8'],
      busy:    ['回复中','Replying', 'M27 22v5M55 22v5',10,'M31 41v.2M41 41v.2M51 41v.2',6],
      credit:  ['积分提醒','Credits', 'M25 17l2.5 8 7.5 3-7.5 3-2.5 8-2.5-8-7.5-3 7.5-3zM57 17l2.5 8 7.5 3-7.5 3-2.5 8-2.5-8-7.5-3 7.5-3z',4,'M35 42q6 7 12 0'],
      stale:   ['账号刷新失败','Refresh failed', 'M18 29l13-6M51 23l13 6',6,'M33 44q8-8 16 0'],
      conflict:['账号不一致','Mismatch', 'M20 21l12 12m0-12L20 33M50 21l12 12m0-12L50 33',6,'M33 44l5-3 6 3 5-3']
    };
    function robotDrawing(key) {
      var face = robotFaces[key];
      return '<path class="wd-bot-eyes" stroke-width="' + face[3] + '" d="' + face[2] + '"/>' +
        '<path class="wd-bot-mouth" stroke-width="' + (face[5] || 4.5) + '" d="' + face[4] + '"/>';
    }
    function robotSamples() {
      return ['idle','hello','busy','rest','credit'].map(function (key) {
        var face = robotFaces[key];
        return '<span><svg width="37" height="38" viewBox="0 -20 82 84" aria-hidden="true"><path d="M41-13V2" stroke="currentColor" stroke-width="6"/><circle cx="41" cy="-13" r="5"/><rect width="82" height="64" rx="22"/><g fill="none" stroke="var(--wbs-robot-eye)" stroke-linecap="round" stroke-linejoin="round">' + robotDrawing(key) + '</g></svg>' +
          '<span>' + panelText(face[0],face[1]) + '</span></span>';
      }).join('');
    }
    var fab = root.querySelector('.wbs-fab');
    var fabAppearance = createFabAppearance({
      fab: fab, storage: localStorage, key: 'wbs-fab-style-' + PROFILE_ID,
      // CodeBuddy 用原生细线图标，--wb-* 不存在 ⇒ 只保留黑白两档，默认黑。
      defaultStyle: CAPS.nativeComposer ? 'black' : CAPS.robotStyle,
      allowedStyles: CAPS.nativeComposer ? ['white', 'black'] : undefined,
    });
    // Only observe the visible composer control. A stop button disappearing is not a success signal.
    function mountRobotFace() {
      var button = fab.querySelector('.button.up'), drawing = button.querySelector('.wd-bot-face');
      var cutout = fab.querySelector('.wbs-robot-cutout');
      var pointed = false, focused = false, busy = false, resting = false;
      var restTimer = null, syncTimer = null, control = null, observer = null;
      var composerSelector = 'button.cr-send-button,.cr-input-toolbar button[class*="cr-btn-stop"],.cr-input-toolbar button[class*="cb-stop"]';
      var busySelector = '.cr-send-button--sending,.cr-send-button--stop,[class*="cr-btn-stop"],[class*="cb-stop"]';
      function isReplying(node) {
        return node.matches(busySelector) || /^(停止|停止生成|停止回复|stop|stop generating|stop generation)$/i.test((node.getAttribute('aria-label') || '').trim());
      }
      function paint() {
        var hidden = fab.classList.contains('hidden');
        if (hidden) pointed = focused = false;
        var key = fab.classList.contains('is-dragging') ? 'drag' :
          state.accountMismatch ? 'conflict' : state.accountStale ? 'stale' :
          fab.classList.contains('wbs-fab-credit-alert') ? 'credit' : busy ? 'busy' :
          fab.classList.contains('is-snapping') ? 'wink' : pointed || focused ? 'hello' : resting ? 'rest' : 'idle';
        if (hidden) key = 'idle';
        if (key !== 'idle' || hidden) {
          if (restTimer !== null) { clearTimeout(restTimer); restTimer = null; }
          if (key !== 'rest' || hidden) resting = false;
        } else if (restTimer === null) {
          restTimer = setTimeout(function () { restTimer = null; resting = true; paint(); }, 32000);
        }
        if (fab.dataset.wbsFace !== key) {
          fab.dataset.wbsFace = key;
          drawing.innerHTML = cutout.innerHTML = robotDrawing(key);
        }
        var face = robotFaces[key], label = panelText(face[0],face[1]);
        var title = 'WorkDaddy · ' + label;
        if (button.title !== title) {
          button.title = title;
          button.setAttribute('aria-label',title + panelText('，点击打开面板，可拖动', '. Open panel. Drag to move.'));
        }
      }
      function readControl() {
        var nextBusy = !!(control && control.isConnected && isReplying(control) &&
          !control.closest('[hidden],[aria-hidden="true"]') && isVisibleHealthNode(control));
        if (busy === nextBusy && fab.dataset.wbsFace) return;
        busy = nextBusy;
        paint();
      }
      function sync() {
        var next = null;
        var candidates = document.querySelectorAll(composerSelector);
        for (var i = 0; i < candidates.length; i++) {
          var node = candidates[i];
          if (node.closest('[hidden],[aria-hidden="true"]') || !isVisibleHealthNode(node)) continue;
          if (!next) next = node;
          if (isReplying(node)) { next = node; break; }
        }
        if (next !== control) {
          if (observer) observer.disconnect();
          control = next;
          if (control && typeof MutationObserver !== 'undefined') {
            if (!observer) observer = new MutationObserver(readControl);
            observer.observe(control,{attributes:true,attributeFilter:['class','aria-label','aria-hidden','hidden','style']});
          }
        }
        readControl();
      }
      function schedule() {
        if (syncTimer !== null || document.hidden) return;
        syncTimer = setTimeout(function () { syncTimer = null; sync(); }, 240);
      }
      listen(fab,'pointerenter',function (e) { pointed = e.pointerType !== 'touch'; paint(); });
      listen(fab,'pointerleave',function () { pointed = false; paint(); });
      listen(button,'focus',function () { focused = true; paint(); });
      listen(button,'blur',function () { focused = false; paint(); });
      listen(document,'visibilitychange',schedule);
      listen(window,'resize',schedule);
      registerDisposer(function () {
        if (observer) observer.disconnect();
        clearTimeout(syncTimer); clearTimeout(restTimer);
      });
      sync();
      return {paint:paint,schedule:schedule};
    }
    var robot = mountRobotFace();
    var panel = root.querySelector('.wbs-panel');
    if (panel) {
      panel.dataset.wbsWidth = 'wide';
      // 主 tab / pane 的 ARIA 语义：读屏需要知道当前在哪一页，不能只靠 .active 类名。
      var tabBar = panel.querySelector('.wbs-tabs');
      if (tabBar) tabBar.setAttribute('role', 'tablist');
      var mainTabs = panel.querySelectorAll('.wbs-tab');
      var mainPanes = panel.querySelectorAll('.wbs-pane');
      for (var ti = 0; ti < mainTabs.length; ti++) {
        var tname = mainTabs[ti].getAttribute('data-tab') || ('tab' + ti);
        mainTabs[ti].setAttribute('role', 'tab');
        mainTabs[ti].id = 'wbs-tab-' + tname;
        mainTabs[ti].setAttribute('aria-controls', 'wbs-pane-' + tname);
        mainTabs[ti].setAttribute('aria-selected', mainTabs[ti].classList.contains('active') ? 'true' : 'false');
      }
      for (var pi = 0; pi < mainPanes.length; pi++) {
        var pname = mainPanes[pi].getAttribute('data-pane') || ('pane' + pi);
        mainPanes[pi].id = 'wbs-pane-' + pname;
        mainPanes[pi].setAttribute('role', 'tabpanel');
        mainPanes[pi].setAttribute('aria-labelledby', 'wbs-tab-' + pname);
      }
    }
