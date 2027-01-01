    // ===== 调试：暴露内部状态到 window.__wbsDiag（控制台可调） =====
    // Alt+D 切换调试面板可见。诊断期临时功能，确认修复后可移除。
    window.__wbsDiag = {
      findSendButton: findSendButton,
      findComposer: findComposer,
      shouldShowStash: shouldShowStash,
      isSendDisabled: isSendDisabled,
      composerHasContent: composerHasContent,
      syncStash: syncStash,
      insertStash: insertStash,
      removeStash: removeStash,
      get stashCount() { return document.querySelectorAll('.wbs-stash-inline').length; },
      get sendInfo() { var s = findSendButton(); if (!s) return null; var r = s.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), cls: (s.className || '').toString(), dis: !!s.disabled, ariaDis: s.getAttribute('aria-disabled') || '' }; },
      get composerInfo() { var e = findComposer(); if (!e) return null; return { tag: e.tagName, cls: (e.className || '').toString().slice(0, 80), textLen: (e.innerText || e.textContent || '').length }; },
      get sessionHealth() { return { sessionId: sessionHealth.sessionId, observed: sessionHealth.observed, result: sessionHealth.result }; },
    };
    var debugPanel = document.createElement('div');
    debugPanel.id = 'wbs-debug-panel';
    debugPanel.style.cssText = 'display:none;position:fixed;right:8px;top:8px;z-index:2147483647;background:rgba(0,0,0,.86);color:#fff;font:11px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace;padding:9px 12px;border-radius:6px;max-width:420px;white-space:pre-wrap;box-shadow:0 6px 18px rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.1);';
    mountPersistentOverlay(debugPanel);
    function updateDebugPanel() {
      if (!alive || document.hidden) return;
      // 【性能】调试面默认 display:none（Alt+D 才开），却每 500ms 跑一遍 findSendButton /
      // findComposer / shouldShowStash —— 全是强制布局。没人看就一律不测量。
      if (debugPanel.style.display !== "block") return;
      try {
        var sd = window.__wbsDiag.sendInfo, ed = window.__wbsDiag.composerInfo;
        var should = window.__wbsDiag.shouldShowStash();
        var cnt = window.__wbsDiag.stashCount;
        var sendDis = window.__wbsDiag.isSendDisabled(findSendButton());
        debugPanel.textContent =
          '[WBS DEBUG  Alt+D 切换]\n' +
          'shouldShowStash = ' + should + '   stashInDOM = ' + cnt + '\n' +
          'send:    x=' + (sd ? sd.x : '-') + '  dis=' + sd.dis + '  ariaDis=' + sd.ariaDis + '\n' +
          '         cls=' + (sd ? sd.cls.slice(0, 60) : 'null') + '\n' +
          'sendDisabled = ' + sendDis + '\n' +
          'editor:  tag=' + (ed ? ed.tag : '-') + '  textLen=' + (ed ? ed.textLen : '-') + '\n' +
          '         cls=' + (ed ? ed.cls : '-');
      } catch (e) { debugPanel.textContent = 'DEBUG ERR: ' + e.message; }
    }
    function onDebugKey(e) {
      if (e.altKey && (e.key === 'd' || e.key === 'D')) {
        debugPanel.style.display = debugPanel.style.display === 'block' ? 'none' : 'block';
        if (debugPanel.style.display === 'block') updateDebugPanel();
      }
    }
    listen(window, 'keydown', onDebugKey);
    debugTimer = setBuildInterval(updateDebugPanel, 500);
    setBuildTimeout(updateDebugPanel, 250);
    function markHealthGeneration() {
      sessionHealth.observed = true;
      sessionHealth.manualStop = false;
      sessionHealth.generationAt = Date.now();
      sessionHealth.lastBusyAt = Date.now();
      var baseline = readAssistantHealth();
      sessionHealth.baselineAssistantNode = baseline.node;
      sessionHealth.baselineAssistantTextLength = baseline.assistantTextLength;
    }
    function isHealthStopControl(button) {
      if (!button || !button.getAttribute) return false;
      var text = [button.innerText, button.getAttribute('aria-label'), button.getAttribute('title'), button.className].join(' ');
      return /(停止生成|停止|stop|cancel generation)/i.test(text);
    }
    function isHealthSendControl(button) {
      if (!button || !button.getAttribute || (button.closest && button.closest('.wbs-root'))) return false;
      var official = findSendButton();
      if (official && official === button) return true;
      var text = [button.innerText, button.getAttribute('aria-label'), button.getAttribute('title'), button.className].join(' ');
      return /(发送|send|提交)/i.test(text) && !/(重试|retry)/i.test(text);
    }
    listen(document, 'click', function (e) {
      var button = e.target && e.target.closest ? e.target.closest('button,[role="button"]') : null;
      if (!button) return;
      if (isHealthStopControl(button) && sessionHealth.observed) {
        sessionHealth.manualStop = true;
        // 2026-09-30【BUG5 修复】用户主动停止后紧接着往往就要发新指令，而暂存功能的「暂停守护」
        // 可能把当前会话的队列一直按在 paused（实测严重到必须彻底退出客户端才能恢复）。
        // 这里在「停止」这个明确时间点顺手解除一次暂停 —— 守护负责稳态维持，这里负责该时刻立刻放行。
        // 纪律：① 只读 window.__wbsAdapter，拿不到就静默跳过；② **不** preventDefault/stopPropagation，
        //       绝不干扰官方停止逻辑；③ 不引用会话模块内的变量（跨作用域会是 ReferenceError 且被静默吞掉）。
        try {
          var wbsStopAdapter = window.__wbsAdapter;
          if (wbsStopAdapter && typeof wbsStopAdapter.resumeConversationMessageQueue === 'function') {
            var wbsStopSid = wbsStopAdapter.currentActiveSessionId;
            if (wbsStopSid) {
              Promise.resolve(wbsStopAdapter.resumeConversationMessageQueue(wbsStopSid))
                .then(function () { try { if (typeof crumb === 'function') crumb('stop:queue-resume'); } catch (e2) {} })
                .catch(function () {});
            }
          }
        } catch (e) { /* 绝不因为兜底逻辑影响官方点击 */ }
        return;
      }
      if (isHealthSendControl(button)) markHealthGeneration();
    }, true);
    listen(document, 'keydown', function (e) {
      if (!e || e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
      var composer = findComposer();
      if (composer && e.target && (e.target === composer || (e.target.closest && e.target.closest('[contenteditable="true"]') === composer))) {
        markHealthGeneration();
      }
    }, true);
    // The one-second poll is intentional here: observing the whole WorkBuddy body made
    // conversation-heavy pages pay for every React class mutation.
    // —— 会话健康检测已禁用（用户反馈误报「会话疑似异常停止」，见 2026-08-24 记录）：
    //     保留代码与元素，需要时恢复下面两行即可。
    // sessionHealthTimer = setBuildInterval(scanSessionHealth, 1000);
    // setBuildTimeout(scanSessionHealth, 250);
    // 初始同步防休眠状态（悬浮角标）
    syncSleepState();
    // 定期同步（30s）：daemon 重启或外部状态变化后角标保持一致
    sleepSyncTimer = setBuildInterval(syncSleepState, 30000);
    // 免打扰：启动即同步开关状态（若「弹窗自动点允许」已开启则挂上观察者，无需打开增强页）
    setBuildTimeout(syncNoDisturb, 1200);
    // 免打扰周期同步（30s）：开关可能被其它会话/外部改动，周期拉取保证
    // 「弹窗自动点允许」观察者及时启动/停止，避免弹窗出现后不被自动允许。
    if (!ndSyncTimer) ndSyncTimer = setBuildInterval(syncNoDisturb, 30000);
    // 更新顶部红色角标：build 完成、send/editor/stash 状态（200ms 后写，等 syncStash 节流跑完）
    try {
      var badgeTimer = setBuildTimeout(function () {
        try {
          var badge = document.getElementById('wbs-diag-badge');
          if (!badge) return;
          var sd = window.__wbsDiag && window.__wbsDiag.sendInfo ? window.__wbsDiag.sendInfo : null;
          var ed = window.__wbsDiag && window.__wbsDiag.composerInfo ? window.__wbsDiag.composerInfo : null;
          var cnt = document.querySelectorAll('.wbs-stash-inline').length;
          badge.textContent = '[WBS-INJECT ' + new Date().toISOString().slice(11, 19) + '] build OK · stash=' + cnt + ' send=' + (sd ? 'Y' : 'N') + ' editor=' + (ed ? 'Y' : 'N');
        } catch (_) {}
      }, 220);
    } catch (_) {}

    var buildDiag = window.__wbsDiag;
    registerDisposer(function () {
      if (sendObserver) { try { sendObserver.disconnect(); } catch (e) {} sendObserver = null; }
      if (rowObserver) { try { rowObserver.disconnect(); } catch (e) {} rowObserver = null; }
      if (bodyObserver) { try { bodyObserver.disconnect(); } catch (e) {} bodyObserver = null; }
      sessionHealthTimer = null;
    });
    registerDisposer(function () {
      try { if (typeof window.__wbsStopAutomationPicker === 'function') window.__wbsStopAutomationPicker(); } catch (e) {}
      var automationInspector = document.getElementById('wbs-auto-inspector');
      if (automationInspector && automationInspector.__wbsClose) automationInspector.__wbsClose();
      else if (automationInspector) automationInspector.remove();
      var automationPickerStyle = document.getElementById('wbs-automation-picker-style');
      if (automationPickerStyle) automationPickerStyle.remove();
    });
    registerDisposer(function () {
      try { if (typeof window.__wbsStopPicked === 'function') window.__wbsStopPicked(); } catch (e) {}
      var inspector = document.getElementById('wbs-inspector');
      if (inspector && inspector.__wbsClose) inspector.__wbsClose();
      else if (inspector) inspector.remove();
    });
    registerDisposer(function () {
      restoreAvatarDom();
      root.remove();
      stashBtn.remove();
      exploreBtn.remove();
      debugPanel.remove();
      var tags = document.querySelectorAll('.wbs-queue-tag');
      Array.prototype.forEach.call(tags, function (tag) { tag.remove(); });
      document.querySelectorAll('.wbs-fork-button').forEach(function (button) { button.remove(); });
      if (css) css.remove();
      if (window.__wbsDiag === buildDiag) {
        try { delete window.__wbsDiag; } catch (e) { window.__wbsDiag = null; }
      }
    });

    // 注入完成即按开关状态启动/停止监控（不依赖打开增强面板）
    try { ensureAutoContinueMonitor(); } catch (e) {}
    // 注入完成即同步会话模块状态（暂存/快捷短语开关 + 短语列表）并应用到输入框按钮显隐
    try { syncSessionModule(); } catch (e) {}
    // 选区引用按钮默认开启；开关关闭时仅保留监听器，重新开启无需重注入。
    try { setupSelectionQuote(); } catch (e) {}
    // 打开面板时校验指令块是否丢失，丢失则自动关闭开关（不弹 toast）
    try { acCheckPromptOnOpen(); } catch (e) {}
    // 按钮背景和图标始终跟随发送按钮的主题变量
    try { applyThemeButtonColors(); } catch (e) {}
    // 注入完成即探测是否有正在进行的自动复制：切号会走 CDP Page.reload，重新注入
    // 后内存里没有任何 jobId，必须靠这一步把进度条与 FAB 角标恢复回来。
    try { watchAutoCopyProgress(); } catch (e) {}
    // md 快速查看（T30）：拦截产物卡里 .md 的点击，改用内置渲染器。默认开，走 localStorage 开关。
    // 幂等：mdqvInstalled 是 IIFE 级标记，重注入不会叠加监听。
    try { mdqvInstall(); } catch (e) {}

    return { destroy: lifecycle.destroy, alive: lifecycle.alive };
  }

  // ---- md 快速查看器（T30 落地 / T31 改右侧停靠 / T32 加高亮与自动接管，2026-09-23）------
  // 点 md 产物后，官方走 ui-docs-viewer（16.93 MB chunk + KaTeX CDN 降级链 + 未缓存的
  // 全量会话扫描），首开实测 **~30 s**（2026-09-23 复测：127 KB / 1421 行 md = 29 563 ms）。
  // 这里在 window 的**捕获**阶段把点击拦下，用内置零依赖渲染器直接显示：
  // 实测 fetch('file:///…md') 3 ms + 渲染 58 ms。
  //
  // T32 加了两件事：
  //  ① 渲染保真 —— 代码块加「语言标签 + 复制 + 语法高亮」（对齐官方那套带高亮的 sc-block-code），
  //     并放开 <br>/<kbd>/<mark>/<sub>/<sup>/<img http(s)> 白名单（见 mdqvInline）；
  //  ② 自动接管 —— 任务跑完后官方是**程序化**打开 md（不派发 click ⇒ 捕获拦截收不到），
  //     故用低频轮询盯 .artifact-tab--active[title$=".md"]，一出现就换成自己的面板并关掉官方 tab。
  //
  // 两个入口都要拦（T31 补上第二个，用户实测「对话正文里已经秒开、产物面板里还卡」）：
  //  A) 对话正文的产物卡   .artifact-slot-panel__card[data-ext="md"]  —— data-dir 是绝对路径
  //  B) 产物面板里的条目   .cb-overview-artifact-item[data-ext="md"] —— data-dir 是 file:/// URL
  //  ⇒ data-dir 统一经 mdqvNormPath() 归一化。
  //
  // 四条不可省的约束（都是实测踩出来的，别「优化」掉）：
  //  1) 必须挂 window 的**捕获**阶段。React 的事件委托挂在 #root（冒泡）上，捕获阶段
  //     stopPropagation() 才能让事件到 window 就停、传不到 #root，官方 handler 不触发。
  //  2) 「用官方查看器打开」必须配 mdqvBypass 放行标记。否则重派发的合成 click 会被
  //     自己的捕获监听再拦一次。合成 MouseEvent 会被 React 正常处理（它不校验 isTrusted）。
  //  3) 渲染器输出一律经 esc()/escAttr() 转义后拼接，绝不把原始 md 直接塞进 innerHTML。
  //  4) T31：面板改成**右侧停靠**（用户要求「跟官方 md 界面一样，对话自动往左移」）。
  //     位移不复用官方 React 状态（那是它私有的），而是给 .conversation-shell 加
  //     margin-right —— 实测 .conversation-shell 无内联样式、父级 flex:1 1 0%，加 margin
  //     真能压缩（1936 → 1136）且 removeProperty 能精确还原。
  //     官方面板若已开着（入口 B 必然如此，条目就在官方面板里），它已占 360px ⇒
  //     我们只补差 (我的宽度 - 360)，否则会压两次。
  var MDQV_ENABLED_KEY = 'workdaddy.mdQuickViewEnabled';
  var MDQV_WIDTH_KEY = 'workdaddy.mdQuickViewWidth';
  var MDQV_ADOPT_KEY = 'workdaddy.mdAutoAdopt';
  var MDQV_MAX_BYTES = 4 * 1024 * 1024;
  var mdqvInstalled = false;
  var mdqvBypass = false;
  var mdqvDock = null;
  var mdqvEscHandler = null;
  // 停靠面板的布局状态
  var mdqvWidth = 0;           // 面板宽度（用户偏好；拖动/默认值，落 localStorage）
  var mdqvWantShift = 0;
  var mdqvReapplyStreak = 0;   // 自激环检测：连续高频重排次数
  var mdqvReapplyLast = 0;     // 上次重排时刻（ms）
  var mdqvTrigger = null;      // 原始触发元素，逃生口重派发用
  var mdqvShellEl = null;
  var mdqvHolderEl = null;
  var mdqvShellPrevMR = null;
  var mdqvShellMo = null;
  var mdqvApplying = false;
  var mdqvResizeHandler = null;
  var mdqvAdoptTimer = null;      // T32：盯「官方自动打开 md」的低频轮询
  var mdqvAdoptCool = 0;          // 冷却：刚接管完别立刻又被自己触发的状态变化带回
  // 去重不用数组：直接在 tab 元素上打 __wbsAdoptSkip（随元素移除自动回收）

  function mdqvT(s) { return wbsTranslateString(String(s == null ? '' : s), WBS_LANGUAGE); }

  function mdqvReadEnabled() {
    try { return localStorage.getItem(MDQV_ENABLED_KEY) !== '0'; } catch (e) { return true; }
  }
  function mdqvWriteEnabled(on) {
    try { localStorage.setItem(MDQV_ENABLED_KEY, on ? '1' : '0'); } catch (e) {}
  }
  function mdqvReadAdopt() {
    try { return localStorage.getItem(MDQV_ADOPT_KEY) !== '0'; } catch (e) { return true; }
  }
  function mdqvWriteAdopt(on) {
    try { localStorage.setItem(MDQV_ADOPT_KEY, on ? '1' : '0'); } catch (e) {}
  }

  /** 用产物文件名在页面里反查绝对路径（正文产物卡 / 产物面板条目都带 data-dir）。 */
  function mdqvFindPathByName(name) {
    var want = String(name || '').toLowerCase();
    if (!want) return null;
    var els = document.querySelectorAll('[data-dir]');
    for (var i = 0; i < els.length; i++) {
      var d = mdqvNormPath(els[i].getAttribute('data-dir'));
      if (!d) continue;
      if (d.split(/[\\/]/).pop().toLowerCase() === want) return d;
    }
    return null;
  }

  /** 官方「任务跑完自动打开 md」是**程序化**调用 —— 不派发 DOM click，捕获拦截收不到
   *  （2026-09-23 实测确认），所以只能事后接管：低频轮询官方产物标签页，一旦出现 md 的
   *  active tab，就换成我方停靠面板并把官方 tab 关掉（省掉它那 ~30 s 的 chunk 解析）。
   *
   *  ⚠️ 两条必须守住的边界（否则会「自己弹面板」）：
   *   ① **基线豁免** —— 启动时页面里已经开着的 md tab 是用户自己开的，标 __wbsAdoptSkip 永不接管；
   *   ② **每个 tab 只处理一次** —— 标记打在元素上（随元素移除自动回收），同一个 tab 绝不被接管两次。
   *   ③ **冷却期豁免** —— 用户点过「用官方查看器打开」后 10 s 内出现的 tab 一律豁免（见逃生口）。
   *  成本：一次 querySelector 实测 0.02 ms 级，600 ms 一次 ⇒ 可忽略。 */
  function mdqvAdoptTick() {
    if (window.__wbsGeneration !== WBS_GENERATION) {             // 旧副本自毁定时器，不再永久空转
      if (mdqvAdoptTimer) { try { clearInterval(mdqvAdoptTimer); } catch (_) {} mdqvAdoptTimer = null; }
      return;
    }
    if (document.hidden || !mdqvReadEnabled() || !mdqvReadAdopt()) return;
    var tab = null;
    try {
      tab = document.querySelector('.artifact-tab--active[title$=".md"], .artifact-tab--active[title$=".markdown"]');
    } catch (e) { return; }
    if (!tab) return;
    if (tab.__wbsAdoptSkip) return;                             // 已处理过（接管或豁免）
    tab.__wbsAdoptSkip = 1;                                     // 先标记：同一 tab 只处理一次
    if (Date.now() < mdqvAdoptCool) return;                     // 冷却期内 ⇒ 当作「用户要官方」豁免
    if (mdqvDock) return;                                       // 我方面板已开，别抢
    var path = mdqvFindPathByName(tab.getAttribute('title'));
    if (!path) return;                                          // 查不到落盘路径 ⇒ 不接管，让官方正常显示
    mdqvAdoptCool = Date.now() + 1500;
    try { mdqvOpen(path, tab); } catch (e2) { return; }
    var cl = tab.querySelector('.artifact-tab__close');
    if (cl) { try { cl.click(); } catch (e3) {} }
  }

  function mdqvAdoptStart() {
    if (mdqvAdoptTimer) return;
    try { if (window.__wbsMdAdoptTimer) clearInterval(window.__wbsMdAdoptTimer); } catch (e) {}
    try {
      // 基线豁免：注入那一刻已经开着的 md tab，视为用户自己开的
      var cur = document.querySelector('.artifact-tab--active[title$=".md"], .artifact-tab--active[title$=".markdown"]');
      if (cur) cur.__wbsAdoptSkip = 1;
    } catch (e) {}
    mdqvAdoptTimer = setInterval(mdqvAdoptTick, 1000); // 1s 足够接管自动打开的 md，唤醒频率减半
    try { window.__wbsMdAdoptTimer = mdqvAdoptTimer; } catch (e) {}
  }

  // data-dir 是未编码的绝对路径（含中文与空格）⇒ 逐段 encodeURIComponent 后拼 file:// URL。
  // 不编码会因空格/中文导致 fetch 失败；整体 encodeURI 又会把已有的 % 二次编码。
  function mdqvFileUrl(p) {
    var s = String(p || '').replace(/\\/g, '/');
    if (!s) return '';
    var enc = s.split('/').map(function (seg, idx) {
      return idx === 0 ? seg : encodeURIComponent(seg);
    }).join('/');
    return 'file:///' + enc.replace(/^\/+/, '');
  }

  /** T31：两个入口的 data-dir 形态不同 —— 对话产物卡是绝对路径（含中文/空格，未编码），
   *  产物面板条目是 file:/// 开头的 URL（可能带 %XX）。统一归一化成 mdqvFileUrl() 能吃的
   *  「未编码绝对路径」，否则会拼出 file:///file:///… 或中文二次编码。 */
  function mdqvNormPath(dir) {
    var p = String(dir || '').trim();
    if (!p) return '';
    var m = /^file:\/\/\/*(.*)$/i.exec(p);
    if (m) p = m[1];
    if (/%[0-9a-f]{2}/i.test(p)) { try { p = decodeURIComponent(p); } catch (e) {} }
    if (/^\/[A-Za-z]:[\\/]/.test(p)) p = p.slice(1);   // "/C:/x/y.md" → "C:/x/y.md"
    return p;
  }

  /** 路径太长会把停靠面板的头部撑成三四行（实测 658px 宽时高 117px）⇒ 中段省略，
   *  完整路径仍放在 title 里可悬停查看。 */
  function mdqvShortPath(p, max) {
    var s = String(p || '');
    var n = max || 58;
    if (s.length <= n) return s;
    var head = Math.ceil((n - 1) / 2), tail = Math.floor((n - 1) / 2);
    return s.slice(0, head) + '…' + s.slice(s.length - tail);
  }

  // ---------- T31 停靠布局 ----------

  /** 面板要贴住的区域：整个应用的可见区（#root），拿不到就退回 window。 */
  function mdqvRootRect() {
    var r = document.querySelector('#root');
    var b = (r && r.getBoundingClientRect) ? r.getBoundingClientRect() : null;
    if (b && b.height > 120) return { top: Math.round(b.top), height: Math.round(b.height) };
    return { top: 30, height: Math.max(320, window.innerHeight - 30) };
  }

  /** 默认宽度：对齐官方文档视图的观感（约内容区 1/3），并夹到可用范围。 */
  function mdqvDefaultWidth() {
    // 按视口比例给默认宽（对应官方文档视图的观感）。刻意**不**用「对话区宽度 × 比例」：
    // 接管「官方自动打开」时官方面板还开着、对话区被压窄，那样算出来的默认宽会偏小。
    var w = Math.round(window.innerWidth * 0.26);
    var min = 420, max = Math.max(min, Math.round(window.innerWidth * 0.62));
    return Math.min(Math.max(w, min), max);
  }

  function mdqvReadWidth() {
    try {
      var v = parseInt(localStorage.getItem(MDQV_WIDTH_KEY) || '', 10);
      if (isFinite(v) && v >= 320) return v;
    } catch (e) {}
    return 0;
  }
  function mdqvWriteWidth(w) {
    try { localStorage.setItem(MDQV_WIDTH_KEY, String(Math.round(w))); } catch (e) {}
  }

  /* ⚠️ 2026-09-23 事故记录（勿重蹈）：曾实现「官方面板展开时，用它的宽度把我的面板放大到
     完全覆盖它」（`cover` 参数 + `mdqvOfficialOpen()`）。实测在**官方面板同时打开**的场景下
     会把渲染进程打满 CPU 卡死 —— 主线程此后不再响应任何 CDP `Runtime.evaluate`，`Page.reload`
     也进不去，daemon.log 里 20:34:52 那次自动化任务的 CDP 调用同样没有返回（`finish` 行缺失）。
     推断成因：我的面板宽度取自 `.detail-panel-container` 的 rect，而我又写 `.conversation-shell`
     的 margin-right —— 两者互为对方的输入，形成「宽度 ⇒ 让位量 ⇒ 宽度」的自激环。
     ⇒ **结论：不做覆盖。** 本面板恒 `right:0` + 用户宽度；与官方面板并存时允许重叠（罕见场景，
     且接管路径本来就会把官方 md tab 关掉）。若将来非要重做覆盖，必须**一次性测量并缓存**结果，
     绝不能在 MutationObserver 回调里重新测量。 */
  function mdqvPlace(w) {
    if (!mdqvDock) return;
    var rr = mdqvRootRect();
    var ww = Math.round(w);
    mdqvDock.style.top = rr.top + 'px';
    mdqvDock.style.height = rr.height + 'px';
    mdqvDock.style.right = '0px';
    mdqvDock.style.width = ww + 'px';
    mdqvWidth = ww;
  }

  function mdqvDetachShellGuard() {
    if (mdqvShellMo) { try { mdqvShellMo.disconnect(); } catch (e) {} mdqvShellMo = null; }
    mdqvHolderEl = null;
  }

  /** 重算并写回让位量。观察者与窗口 resize 都走这里。 */
  function mdqvReapply() {
    if (!mdqvDock || mdqvApplying || !mdqvWidth) return;
    if (!mdqvShellEl || mdqvShellEl !== document.querySelector('.conversation-shell')) return;
    // ⚠️ 自激环自救闸（2026-09-23 加，防渲染进程卡死）：
    // 本函数由 MutationObserver(style) 触发，而它写回 margin-right 时**又会**触发观察者。
    // 正常情况写一两次就收敛（值不再变 ⇒ 不再写 ⇒ 不再回调）。但一旦出现「写 margin ⇒ 布局变 ⇒
    // 让位量再变」的自激环，观察者会以**微任务**速度无限回调，主线程永不 yield ⇒ 整个渲染进程
    // 卡死（实测：CPU 满、CDP evaluate 与 Page.reload 全部无响应，只能重启页面）。
    // ⇒ 连续高频回调超阈值就摘掉观察者自救：宁可布局停止跟随，也绝不能卡死进程。
    var now = Date.now();
    if (now - mdqvReapplyLast <= 3) mdqvReapplyStreak++; else mdqvReapplyStreak = 0;
    mdqvReapplyLast = now;
    if (mdqvReapplyStreak > 30) {
      mdqvReapplyStreak = 0;
      try { if (mdqvShellMo) mdqvShellMo.disconnect(); } catch (e) {}
      mdqvShellMo = null;
      return;
    }
    mdqvApplyShift(mdqvWidth);
  }

  /** React 重渲染可能把我们的内联 style 冲掉；官方面板开/关又会让**父容器宽度**在
   *  1936 ⇄ 2296 之间跳（连带把对话区右边缘推过我的面板左边缘）。两个节点都守。 */
  function mdqvAttachShellGuard() {
    if (mdqvShellMo || !mdqvShellEl || !window.MutationObserver) return;
    var holder = mdqvShellEl.parentElement;
    mdqvHolderEl = holder || null;
    mdqvShellMo = new MutationObserver(function () { mdqvReapply(); });
    try {
      mdqvShellMo.observe(mdqvShellEl, { attributes: true, attributeFilter: ['style'] });
      if (holder && holder !== mdqvShellEl) {
        mdqvShellMo.observe(holder, { attributes: true, attributeFilter: ['style'] });
      }
    } catch (e) {}
  }

  /** 让位量 = 对话区父容器的右边缘 到 停靠面板左边缘 的距离。
   *  刻意不写成「我的宽度 - 官方面板宽度」：那样在官方面板中途收起时会算少，
   *  对话区会滑到面板底下。用父容器当前宽度反推，两种状态都自洽。 */
  function mdqvApplyShift(width) {
    var shell = document.querySelector('.conversation-shell');
    if (!shell) return;
    if (mdqvShellEl !== shell) {
      mdqvDetachShellGuard();
      mdqvShellEl = shell;
      mdqvShellPrevMR = shell.style.marginRight || '';
      mdqvAttachShellGuard();
    }
    var holder = mdqvShellEl.parentElement || mdqvShellEl;
    var hb = holder.getBoundingClientRect();
    // 用面板**实际**左边缘（不是「视口宽 − 宽度」）：mdqvPlace 可能为了覆盖官方面板而把
    // 面板右移并加宽，只有读真实几何才算得准。
    var layoutW = document.documentElement ? document.documentElement.clientWidth : window.innerWidth;
    var dockLeft = mdqvDock ? Math.round(mdqvDock.getBoundingClientRect().left)
                            : Math.round(layoutW - Math.round(width));
    var shift = Math.round(hb.left + hb.width - dockLeft);
    if (shift < 0) shift = 0;
    if (shift > hb.width) shift = Math.round(hb.width);
    mdqvWantShift = shift;
    var want = shift > 0 ? shift + 'px' : '';
    if ((mdqvShellEl.style.marginRight || '') !== want) {
      mdqvApplying = true;
      if (want) mdqvShellEl.style.marginRight = want;
      else mdqvShellEl.style.removeProperty('margin-right');
      mdqvApplying = false;
    }
  }

  function mdqvRestoreShift() {
    mdqvDetachShellGuard();
    if (mdqvShellEl) {
      mdqvApplying = true;
      // ⚠️ 始终 removeProperty，而不是「恢复 mdqvShellPrevMR」——2026-09-23 实测踩到自锁：
      // 若上一次因为任何原因没清干净（比如旧副本/旧逻辑留下的 298px），下一次 applyShift 会把
      // 那个残留值当成「原值」记下来，关闭时又原样写回 ⇒ 残留永久化。本应用里 .conversation-shell
      // 本来就没有内联 margin-right（实测初始为空），所以直接清掉才是幂等且安全的选择。
      mdqvShellEl.style.removeProperty('margin-right');
      mdqvApplying = false;
    }
    mdqvShellEl = null;
    mdqvShellPrevMR = null;
    mdqvWantShift = 0;
  }

  /* ---- 代码块语法高亮（T32，零依赖）----
     设计取舍：① 只做「够用」的高亮（关键字 / 字符串 / 注释 / 数字 / 内置对象 / 函数名 / 类名）；
     ② **逐 token 输出、每段都过 esc()** —— 绝不把源码原文直接拼进 innerHTML；
     ③ 语言按大类分组，未知语言退化成「只认字符串 / 数字 / 注释」。
     为什么不引 highlight.js：本仓零前端依赖是红线（动了要改 mac 白名单 + 许可 + CDN 风险）。 */
  var WBS_HL_KW = {
    web: 'var|let|const|function|return|if|else|for|while|do|break|continue|new|typeof|instanceof|class|extends|super|this|try|catch|finally|throw|switch|case|default|import|export|from|as|async|await|yield|delete|in|of|void|static|get|set|null|undefined|true|false|NaN|Infinity|public|private|protected|interface|type|enum|implements|abstract|readonly|namespace|declare|satisfies',
    py: 'def|class|return|if|elif|else|for|while|break|continue|import|from|as|pass|raise|try|except|finally|with|lambda|yield|global|nonlocal|assert|del|in|is|not|and|or|None|True|False|async|await|match|case|self',
    sh: 'if|then|else|elif|fi|for|while|do|done|case|esac|function|return|local|export|readonly|declare|set|unset|trap|exit|shift|source|test|echo|cd',
    sql: 'select|from|where|insert|into|values|update|set|delete|create|table|index|drop|alter|join|left|right|inner|outer|on|group|by|order|having|limit|offset|union|all|distinct|as|and|or|not|null|is|in|exists|case|when|then|else|end|primary|key|foreign|references|default|unique|constraint|begin|commit|rollback|sum|count|avg|min|max'
  };
  var WBS_HL_BI = {
    web: 'console|document|window|Math|JSON|Object|Array|String|Number|Boolean|Promise|Set|Map|Date|RegExp|Error|Symbol|Proxy|Reflect|globalThis|process|require|module|exports|fetch|setTimeout|setInterval|setImmediate|queueMicrotask|localStorage|sessionStorage|Uint8Array|Buffer|URL|Blob|FormData|AbortController',
    py: 'print|len|range|str|int|float|list|dict|set|tuple|bool|type|isinstance|enumerate|zip|open|super|format|sorted|reversed|Exception|ValueError|KeyError|TypeError|IndexError|RuntimeError',
    sh: 'grep|sed|awk|cat|ls|cp|mv|rm|mkdir|touch|find|xargs|head|tail|sort|uniq|wc|tee|curl|wget|npm|npx|node|python|pip|git|chmod|chown|kill|ps|env|which|printf|read'
  };
  function wbsHlClass(lang) {
    var l = String(lang || '').toLowerCase();
    if (/^(py|python)$/.test(l)) return 'py';
    if (/^(sh|bash|zsh|shell|ps1|powershell|bat|cmd|console|dockerfile|docker)$/.test(l)) return 'sh';
    if (/^(sql|mysql|pgsql|sqlite|plsql)$/.test(l)) return 'sql';
    if (/^(js|javascript|jsx|ts|typescript|tsx|json|json5|jsonc|css|scss|sass|less|html|htm|xml|svg|vue|svelte|java|c|cpp|cc|h|hpp|cs|csharp|go|golang|rust|rs|kt|kotlin|swift|php|rb|ruby|dart|yaml|yml|toml|ini|conf|graphql|proto)$/.test(l)) return 'web';
    return 'web';
  }
  /** 高亮入口：返回**已转义**的 HTML 片段。 */
  function wbsHighlight(code, lang) {
    var src = String(code == null ? '' : code);
    var L = String(lang || '').toLowerCase();
    var g = wbsHlClass(L);
    var hash = /^(py|python|sh|bash|zsh|shell|ps1|powershell|yaml|yml|toml|ini|conf|ruby|rb|perl|r|dockerfile|docker)$/.test(L);
    var kw = new RegExp('^(?:' + (WBS_HL_KW[g] || WBS_HL_KW.web) + ')$');
    var bi = WBS_HL_BI[g] ? new RegExp('^(?:' + WBS_HL_BI[g] + ')$') : null;
    var re = hash
      ? /(#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?)\b|(\$[A-Za-z_]\w*)|\b([A-Za-z_]\w*)\b/g
      : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(0[xX][0-9a-fA-F]+|\d+(?:\.\d+)?)\b|(\$[A-Za-z_]\w*)|\b([A-Za-z_$][\w$]*)\b/g;
    var out = '', last = 0, m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index));
      var tok = m[0];
      if (m[1] !== undefined) out += '<span class="wbs-hl-cm">' + esc(tok) + '</span>';
      else if (m[2] !== undefined) out += '<span class="wbs-hl-st">' + esc(tok) + '</span>';
      else if (m[3] !== undefined) out += '<span class="wbs-hl-nu">' + esc(tok) + '</span>';
      else if (m[4] !== undefined) out += '<span class="wbs-hl-va">' + esc(tok) + '</span>';
      else {
        var after = src.charAt(m.index + tok.length);
        if (kw.test(tok)) out += '<span class="wbs-hl-kw">' + esc(tok) + '</span>';
        else if (bi && bi.test(tok)) out += '<span class="wbs-hl-bi">' + esc(tok) + '</span>';
        else if (after === '(') out += '<span class="wbs-hl-fn">' + esc(tok) + '</span>';
        else if (/^[A-Z]/.test(tok)) out += '<span class="wbs-hl-cl">' + esc(tok) + '</span>';
        else out += esc(tok);
      }
      last = m.index + tok.length;
    }
    return out + esc(src.slice(last));
  }

  /** 内联 <img> 白名单：只放行 http(s) 的 src（md 里写 <img> 多半是 shields 之类的 badge），
   *  其余属性一律丢弃 —— 防止 md 里塞 onerror 之类的注入面。 */
  function wbsSafeImg(tag) {
    var s = /\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag);
    var u = s ? (s[1] || s[2] || s[3] || '') : '';
    if (!/^https?:\/\//i.test(u)) return '';
    var a = /\salt\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag);
    var alt = a ? (a[1] || a[2] || a[3] || '') : '';
    return '<img src="' + escAttr(u) + '" alt="' + escAttr(alt) + '" loading="lazy">';
  }

  /** 行内语法。先在原文上切 token，再对纯文本片段转义 —— 避免「先整体转义再把
   *  &amp; 当 URL 二次转义」这类双重转义（URL 进属性位一律走 escAttr）。 */
  function mdqvInline(raw) {
    var src = String(raw == null ? '' : raw);
    var re = /(`[^`]+`)|(!?\[[^\]\n]*\]\([^)\s]+\))|(\*\*[^*\n]+\*\*)|(~~[^~\n]+~~)|(\*[^*\n]+\*)|(<br\s*\/?>)|(<(kbd|sub|sup|mark|u|small)>[^<\n]*<\/\3>)|(<img\s[^>]*\/?>)/gi;
    var out = '', last = 0, m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index));
      var tok = m[0];
      if (tok.charAt(0) === '`') {
        out += '<code>' + esc(tok.slice(1, -1)) + '</code>';
      } else if (tok.charAt(0) === '!' || tok.charAt(0) === '[') {
        var parts = /^(!?)\[([^\]]*)\]\(([^)\s]+)\)$/.exec(tok);
        var isImg = parts[1] === '!', label = parts[2], url = parts[3];
        if (/^https?:\/\//i.test(url)) {
          out += isImg
            ? '<img src="' + escAttr(url) + '" alt="' + escAttr(label) + '" loading="lazy">'
            : '<a href="' + escAttr(url) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + '</a>';
        } else {
          // 本地路径的图片/链接不加载（读不到就留白更糟），只把目标路径以弱色附在后面
          out += esc(label) + '<span class="wbs-mdp-local"> ' + esc(url) + '</span>';
        }
      } else if (tok.slice(0, 2) === '**') {
        out += '<strong>' + esc(tok.slice(2, -2)) + '</strong>';
      } else if (tok.slice(0, 2) === '~~') {
        out += '<del>' + esc(tok.slice(2, -2)) + '</del>';
      } else if (m[6] !== undefined) {                 // <br> —— md 表格里常用它换行
        out += '<br>';
      } else if (m[8] !== undefined) {                 // <img ...> 白名单
        out += wbsSafeImg(tok);
      } else if (m[7] !== undefined) {                 // <kbd> / <sub> / <sup> / <mark> / <u> / <small>
        var hm = /^<(kbd|sub|sup|mark|u|small)>([\s\S]*)<\/\1>$/i.exec(tok);
        out += hm ? ('<' + hm[1].toLowerCase() + '>' + esc(hm[2]) + '</' + hm[1].toLowerCase() + '>') : esc(tok);
      } else {
        out += '<em>' + esc(tok.slice(1, -1)) + '</em>';
      }
      last = m.index + tok.length;
    }
    return out + esc(src.slice(last));
  }

  /** 块级渲染。覆盖：标题 / 段落 / 引用 / 有序无序列表 / 任务列表 / 围栏代码 / 表格 /
   * 分隔线 / 行内语法。**刻意不做**数学与 mermaid —— 遇到就给一行提示，不静默丢内容。 */
  function mdqvRender(md) {
    var lines = String(md == null ? '' : md).replace(/\r\n?/g, '\n').split('\n');
    var n = lines.length, out = [], para = [], quote = [], list = null, fence = null, i;

    function flushPara() {
      if (!para.length) return;
      out.push('<p>' + para.map(mdqvInline).join('<br>') + '</p>');
      para = [];
    }
    function flushQuote() {
      if (!quote.length) return;
      out.push('<blockquote>' + quote.map(mdqvInline).join('<br>') + '</blockquote>');
      quote = [];
    }
    function flushList() {
      if (!list) return;
      out.push('<' + list.tag + '>' + list.items.join('') + '</' + list.tag + '>');
      list = null;
    }
    function flushAll() { flushPara(); flushQuote(); flushList(); }
    function warn(text) { out.push('<div class="wbs-mdp-warn">' + esc(mdqvT(text)) + '</div>'); }
    function closeFence() {
      if (!fence) return;
      if (fence.isMermaid) warn('此段 mermaid 图请用官方查看器打开');
      // T32：代码块加「语言标签 + 复制按钮」的顶栏，正文走高亮而不是纯灰底
      var lang = fence.lang || '';
      out.push('<div class="wbs-mdp-code">'
        + '<div class="wbs-mdp-code-bar">'
        + '<span class="wbs-mdp-code-lang" data-wbs-i18n-skip="1">' + esc(lang ? lang.toUpperCase() : mdqvT('代码')) + '</span>'
        + '<button class="wbs-mdp-code-copy" type="button" data-wbs-i18n-skip="1">' + esc(mdqvT('复制')) + '</button>'
        + '</div>'
        + '<pre class="wbs-mdp-pre"><code>' + wbsHighlight(fence.buf.join('\n'), lang) + '</code></pre>'
        + '</div>');
      fence = null;
    }
    function cellsOf(line) {
      var t = String(line).trim();
      if (t.charAt(0) === '|') t = t.slice(1);
      if (t.charAt(t.length - 1) === '|') t = t.slice(0, -1);
      return t.split('|').map(function (c) { return c.trim(); });
    }
    function alignsOf(sep) {
      return cellsOf(sep).map(function (c) {
        if (/^:-+:$/.test(c)) return 'center';
        if (/^-+:$/.test(c)) return 'right';
        return '';
      });
    }

    for (i = 0; i < n; i++) {
      var line = lines[i];

      // 围栏内：只找闭合行，其余原样收进缓冲
      if (fence) {
        if (/^\s*(?:```|~~~)\s*$/.test(line)) { closeFence(); continue; }
        fence.buf.push(line);
        continue;
      }

      var open = /^\s*(?:```|~~~)\s*([A-Za-z0-9_+-]*)\s*$/.exec(line);
      if (open) {
        flushAll();
        fence = { buf: [], lang: (open[1] || '').toLowerCase(), isMermaid: (open[1] || '').toLowerCase() === 'mermaid' };
        continue;
      }

      // $$ 数学块：不渲染，给提示 + 原文（原文比空白有用）
      if (/^\s*\$\$\s*$/.test(line)) {
        flushAll();
        var mathBuf = [];
        i++;
        while (i < n && !/^\s*\$\$\s*$/.test(lines[i])) { mathBuf.push(lines[i]); i++; }
        warn('此段数学公式请用官方查看器打开');
        out.push('<pre class="wbs-mdp-pre"><code>' + esc(mathBuf.join('\n')) + '</code></pre>');
        continue;
      }

      // 表格：本行以 | 开头、且下一行是分隔行
      if (/^\s*\|/.test(line) && i + 1 < n && /^\s*\|?[\s:|-]*-[\s:|-]*\|?\s*$/.test(lines[i + 1])) {
        flushAll();
        var head = cellsOf(line);
        var aligns = alignsOf(lines[i + 1]);
        i += 2;
        var rows = [];
        while (i < n && /^\s*\|/.test(lines[i])) { rows.push(cellsOf(lines[i])); i++; }
        i--;
        var tb = '<div class="wbs-mdp-tablewrap"><table><thead><tr>';
        for (var c1 = 0; c1 < head.length; c1++) {
          tb += '<th' + (aligns[c1] ? ' style="text-align:' + aligns[c1] + '"' : '') + '>' + mdqvInline(head[c1]) + '</th>';
        }
        tb += '</tr></thead><tbody>';
        for (var r1 = 0; r1 < rows.length; r1++) {
          tb += '<tr>';
          for (var c2 = 0; c2 < head.length; c2++) {
            tb += '<td' + (aligns[c2] ? ' style="text-align:' + aligns[c2] + '"' : '') + '>' + mdqvInline(rows[r1][c2] || '') + '</td>';
          }
          tb += '</tr>';
        }
        tb += '</tbody></table></div>';
        out.push(tb);
        continue;
      }

      var h = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
      if (h) {
        flushAll();
        out.push('<h' + h[1].length + '>' + mdqvInline(h[2]) + '</h' + h[1].length + '>');
        continue;
      }

      if (/^\s*([-*_])(?:\s*\1){2,}\s*$/.test(line)) { flushAll(); out.push('<hr>'); continue; }

      var q = /^\s*>\s?(.*)$/.exec(line);
      if (q) { flushPara(); flushList(); quote.push(q[1]); continue; }

      var li = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/.exec(line);
      if (li) {
        flushPara(); flushQuote();
        var tag = /\d/.test(li[2].charAt(0)) ? 'ol' : 'ul';
        if (!list || list.tag !== tag) { flushList(); list = { tag: tag, items: [] }; }
        var task = /^\[([ xX])\]\s*(.*)$/.exec(li[3]);
        list.items.push(task
          ? '<li class="wbs-mdp-task"><input type="checkbox" disabled' + (task[1] === ' ' ? '' : ' checked') + '>' + mdqvInline(task[2]) + '</li>'
          : '<li>' + mdqvInline(li[3]) + '</li>');
        continue;
      }

      if (!line.trim()) { flushAll(); continue; }

      // 其它非空行：结束列表/引用，进段落
      flushList(); flushQuote();
      para.push(line);
    }
    if (fence) closeFence();
    flushAll();
    return out.join('\n') || '<div class="wbs-mdp-empty">' + esc(mdqvT('（空文件）')) + '</div>';
  }

  /** 复制文本（面板内代码块的「复制」用；不依赖 mdqvOpen 内的 flash）。 */
  function mdqvCopyText(text, btn, okMsg, failMsg) {
    var done = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text); done = true; }
    } catch (e) {}
    if (!done) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('data-wbs-i18n-skip', '1');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        done = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e2) { done = false; }
    }
    if (btn) {
      var old = btn.textContent;
      btn.textContent = done ? okMsg : failMsg;
      btn.classList.add('is-done');
      setTimeout(function () { btn.textContent = old; btn.classList.remove('is-done'); }, 1400);
    }
    return done;
  }

  /** 给代码块顶栏的「复制」按钮接线（面板内走真实监听器；导出的离线页走内联脚本）。 */
  function mdqvBindCodeCopy(root) {
    if (!root || !root.querySelectorAll) return;
    Array.prototype.forEach.call(root.querySelectorAll('.wbs-mdp-code-copy'), function (b) {
      if (b.__wbsCopyBound) return;
      b.__wbsCopyBound = true;
      b.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        var wrap = b.parentNode ? b.parentNode.parentNode : null;
        var codeEl = wrap && wrap.querySelector ? wrap.querySelector('code') : null;
        mdqvCopyText(codeEl ? codeEl.textContent : '', b, mdqvT('已复制'), mdqvT('复制失败'));
      });
    });
  }

  function mdqvClose() {
    if (mdqvDock && mdqvDock.parentNode) mdqvDock.parentNode.removeChild(mdqvDock);
    mdqvDock = null;
    mdqvTrigger = null;
    if (mdqvEscHandler) {
      document.removeEventListener('keydown', mdqvEscHandler, true);
      mdqvEscHandler = null;
    }
    if (mdqvResizeHandler) {
      window.removeEventListener('resize', mdqvResizeHandler);
      mdqvResizeHandler = null;
    }
    mdqvRestoreShift();
  }

  function mdqvOpen(path, card) {
    mdqvClose();
    var name = String(path || '').split('/').pop();

    var dock = el('div', 'wbs-mdp-dock');
    dock.id = 'wbs-mdp-modal';
    dock.setAttribute('role', 'dialog');
    dock.setAttribute('aria-modal', 'true');
    dock.setAttribute('aria-label', mdqvT('md 快速查看'));

    // 左边缘拖动条：宽度可调（官方那个 sash 的替代品）
    var grip = el('div', 'wbs-mdp-grip');
    grip.setAttribute('title', mdqvT('拖动调整宽度'));

    var head = el('div', 'wbs-mdp-head');
    var titles = el('div', 'wbs-mdp-titles');
    var fileEl = el('div', 'wbs-mdp-file', name);
    fileEl.setAttribute('title', path);               // 完整路径走悬停，不占版面
    fileEl.setAttribute('data-wbs-i18n-skip', '1');   // 文件名是数据，不进词典
    var metaEl = el('div', 'wbs-mdp-meta', mdqvT('正在读取…'));
    metaEl.setAttribute('data-wbs-i18n-skip', '1');
    titles.appendChild(fileEl);
    titles.appendChild(metaEl);

    var acts = el('div', 'wbs-mdp-acts');
    var btnCopy = el('button', 'wbs-mdp-btn', mdqvT('复制正文'));
    var btnExport = el('button', 'wbs-mdp-btn', mdqvT('导出 HTML'));
    var btnOfficial = el('button', 'wbs-mdp-btn', mdqvT('用官方查看器打开'));
    var btnClose = el('button', 'wbs-mdp-btn is-primary', mdqvT('关闭'));
    [btnCopy, btnExport, btnOfficial, btnClose].forEach(function (b) {
      b.type = 'button';
      acts.appendChild(b);
    });
    head.appendChild(titles);
    head.appendChild(acts);

    var body = el('div', 'wbs-mdp-body');
    var doc = el('div', 'wbs-mdp-doc');
    var note = el('div', 'wbs-mdp-empty', mdqvT('正在读取…'));
    body.appendChild(doc);
    body.appendChild(note);
    dock.appendChild(grip);
    dock.appendChild(head);
    dock.appendChild(body);
    mountPersistentOverlay(dock);

    mdqvDock = dock;
    mdqvTrigger = card || null;

    // 先定位 + 让位，再去读文件 —— 布局不等待 IO
    mdqvWidth = mdqvReadWidth() || mdqvDefaultWidth();
    mdqvPlace(mdqvWidth);
    mdqvApplyShift(mdqvWidth);

    // 窗口尺寸变化：夹回可用范围后重排（用户自定义宽度优先，只做上限保护）
    mdqvResizeHandler = function () {
      var max = Math.max(320, Math.round(window.innerWidth * 0.8));
      if (mdqvWidth > max) { mdqvWidth = max; mdqvWriteWidth(mdqvWidth); }
      mdqvPlace(mdqvWidth);
      mdqvApplyShift(mdqvWidth);
    };
    window.addEventListener('resize', mdqvResizeHandler);

    // 拖动调宽。本环境 setPointerCapture 不生效（gotpointercapture 从不触发）⇒
    // move/up 一律挂 window 的**捕获**阶段，指针拖出细条也照样跟手；cancel 兜底收尾。
    var dragging = false, startX = 0, startW = 0;
    var onGripMove = function (ev) {
      if (!dragging) return;
      // 防「按下态泄漏」：指针已抬起（buttons 不含主键）却还收到 move ⇒ 立即收尾。
      // 实测踩到过：漏掉一次 pointerup 后，后续任何 pointermove 都会继续改宽度。
      if (typeof ev.buttons === 'number' && (ev.buttons & 1) === 0) { onGripUp(); return; }
      mdqvWidth = Math.min(Math.max(Math.round(startW + (startX - ev.clientX)), 320),
                           Math.max(320, Math.round(window.innerWidth * 0.8)));
      mdqvPlace(mdqvWidth);
      mdqvApplyShift(mdqvWidth);
      if (ev.cancelable) ev.preventDefault();
    };
    var onGripUp = function () {
      if (!dragging) return;
      dragging = false;
      grip.classList.remove('is-dragging');
      window.removeEventListener('pointermove', onGripMove, true);
      window.removeEventListener('pointerup', onGripUp, true);
      window.removeEventListener('pointercancel', onGripUp, true);
      window.removeEventListener('blur', onGripUp);
      mdqvWriteWidth(mdqvWidth);
    };
    grip.addEventListener('pointerdown', function (ev) {
      if (ev.button !== undefined && ev.button !== 0) return;
      dragging = true; startX = ev.clientX; startW = mdqvWidth;
      grip.classList.add('is-dragging');
      window.addEventListener('pointermove', onGripMove, true);
      window.addEventListener('pointerup', onGripUp, true);
      window.addEventListener('pointercancel', onGripUp, true);
      window.addEventListener('blur', onGripUp);   // 拖到一半切窗口不会卡在 is-dragging
      ev.preventDefault();
      ev.stopPropagation();
    }, true);
    grip.addEventListener('dblclick', function () {   // 双击复位默认宽度
      mdqvWidth = mdqvDefaultWidth();
      mdqvWriteWidth(mdqvWidth);
      mdqvPlace(mdqvWidth);
      mdqvApplyShift(mdqvWidth);
    });

    var source = '';
    var t0 = Date.now();
    var flash = function (btn, text) {
      var old = btn.textContent;
      btn.textContent = text;
      setTimeout(function () { if (btn.textContent === text) btn.textContent = old; }, 1800);
    };

    btnClose.addEventListener('click', mdqvClose);
    mdqvEscHandler = function (ev) { if (ev && ev.key === 'Escape') mdqvClose(); };
    document.addEventListener('keydown', mdqvEscHandler, true);

    // 逃生口：放行标记 + 把点击重新派发回官方那条链路
    // 注意顺序：mdqvClose() 会清 mdqvTrigger，所以先把触发元素取出来。
    // 两个入口的可点元素不同（产物卡是 .card-main，产物面板条目就是它自己）。
    btnOfficial.addEventListener('click', function () {
      var trigger = mdqvTrigger || card;
      mdqvClose();
      // T32：用户明确要走官方 ⇒ 10 s 内出现的 md tab 一律豁免接管（见 mdqvAdoptTick 的冷却判据）
      mdqvAdoptCool = Date.now() + 10000;
      mdqvBypass = true;
      try {
        var main = trigger && trigger.querySelector ? trigger.querySelector('.artifact-slot-panel__card-main') : null;
        var target = main || trigger;
        if (target && target.dispatchEvent) {
          target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        }
      } catch (e) {}
      setTimeout(function () { mdqvBypass = false; }, 0);
    });

    btnCopy.addEventListener('click', function () {
      if (!source) return;
      var done = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(source);
          done = true;
        }
      } catch (e) {}
      if (!done) {
        try {
          var ta = document.createElement('textarea');
          ta.value = source;
          ta.setAttribute('data-wbs-i18n-skip', '1');
          ta.style.position = 'fixed';
          ta.style.left = '-9999px';
          document.body.appendChild(ta);
          ta.select();
          done = document.execCommand('copy');
          document.body.removeChild(ta);
        } catch (e2) { done = false; }
      }
      flash(btnCopy, done ? mdqvT('已复制 md 正文') : mdqvT('复制失败，请手动选中'));
    });

    btnExport.addEventListener('click', function () {
      if (!source) return;
      btnExport.disabled = true;
      api('/api/md-export-html', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ path: path, html: mdqvStandalone(String(name || '').replace(/\.md$/i, ''), mdqvRender(source)), name: name }),
      }).then(function (d) {
        btnExport.disabled = false;
        flash(btnExport, mdqvT('已导出 HTML'));
        metaEl.textContent = mdqvShortPath((d && d.htmlPath) || path, 58);
        metaEl.setAttribute('title', (d && d.htmlPath) || path);
      }).catch(function (e3) {
        btnExport.disabled = false;
        flash(btnExport, mdqvT('导出失败'));
        metaEl.textContent = mdqvT('导出失败') + ': ' + (e3 && e3.message ? e3.message : e3);
      });
    });

    fetch(mdqvFileUrl(path)).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (text) {
      source = text;
      var bytes = text.length;
      try { bytes = new Blob([text]).size; } catch (e) {}
      var kb = Math.max(1, Math.round(bytes / 1024));
      if (bytes > MDQV_MAX_BYTES) {
        note.textContent = mdqvT('文件太大，未渲染') + '（' + (Math.round(bytes / 104857.6) / 10) + ' MB）';
        btnExport.disabled = true;
        metaEl.textContent = mdqvShortPath(path, 58) + '  ·  ' + kb + ' KB';
        return;
      }
      doc.innerHTML = mdqvRender(text);
      mdqvBindCodeCopy(doc);
      if (note.parentNode) note.parentNode.removeChild(note);
      metaEl.textContent = mdqvShortPath(path, 58) + '  ·  ' + kb + ' KB  ·  ' + text.split('\n').length + ' ' + mdqvT('行')
        + '  ·  ' + mdqvT('渲染耗时') + ' ' + (Date.now() - t0) + ' ms';
    }).catch(function (e4) {
      btnExport.disabled = true;
      note.textContent = mdqvT('读取失败') + ': ' + (e4 && e4.message ? e4.message : mdqvT('读不到文件'));
      metaEl.textContent = mdqvShortPath(path, 58);
    });
  }

  /** 导出的 HTML 要能脱离 WorkBuddy 单独打开（发给别人 / 打印成 PDF）⇒ 自带一份精简样式，
   *  跟随系统深色偏好。样式刻意不复用注入页那份（那份依赖 --wb-* 变量，外部没有）。 */
  function mdqvStandalone(title, bodyHtml) {
    return '<!doctype html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n'
      + '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
      + '<title>' + esc(title) + '</title>\n<style>\n'
      + 'body{margin:0;padding:36px 20px 72px;background:#fff;color:#1f1f1f;'
      + 'font:15px/1.75 -apple-system,BlinkMacSystemFont,"Segoe UI","Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji","PingFang SC","Microsoft YaHei",sans-serif}\n'
      + '#wbs-mdp-doc{max-width:860px;margin:0 auto;word-wrap:break-word;overflow-wrap:anywhere}\n'
      + '#wbs-mdp-doc>*:first-child{margin-top:0}\n'
      + 'h1,h2,h3,h4,h5,h6{font-weight:700;line-height:1.4;margin:1.5em 0 .6em}\n'
      + 'h1{font-size:1.7em;border-bottom:1px solid #e8e8e8;padding-bottom:.32em}\n'
      + 'h2{font-size:1.35em;border-bottom:1px solid #eee;padding-bottom:.28em}\n'
      + 'h3{font-size:1.15em}h4{font-size:1em}h5,h6{font-size:.94em;color:#666}\n'
      + 'p{margin:.75em 0}ul,ol{margin:.6em 0;padding-left:1.7em}li{margin:.28em 0}\n'
      + 'li.wbs-mdp-task{list-style:none;margin-left:-1.35em}li.wbs-mdp-task input{margin-right:.45em}\n'
      + 'blockquote{margin:.85em 0;padding:.3em 0 .3em 1em;border-left:3px solid #ddd;color:#555}\n'
      + 'code{padding:.14em .38em;border-radius:4px;background:#f2f3f5;'
      + 'font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.9em}\n'
      + '.wbs-mdp-pre{margin:.9em 0;padding:12px 14px;border-radius:9px;background:#f6f7f9;'
      + 'border:1px solid #e8e8e8;overflow-x:auto}\n'
      + '.wbs-mdp-pre code{padding:0;background:none;font-size:12.5px;white-space:pre}\n'
      + '.wbs-mdp-code{margin:.9em 0;border:1px solid #e8e8e8;border-radius:9px;background:#f6f7f9;overflow:hidden}'
      + '.wbs-mdp-code-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 10px 5px 12px;border-bottom:1px solid #ececec;background:#eef0f3}'
      + '.wbs-mdp-code-lang{font-size:10.5px;font-weight:700;letter-spacing:.06em;color:#999;text-transform:uppercase}'
      + '.wbs-mdp-code-copy{padding:2px 8px;border:1px solid transparent;border-radius:6px;background:transparent;color:#5f626a;font:inherit;font-size:11px;line-height:1.6;cursor:pointer}'
      + '.wbs-mdp-code-copy:hover{background:#fff;color:#1f1f1f;border-color:#e0e0e0}'
      + '.wbs-mdp-code .wbs-mdp-pre{margin:0;border:0;border-radius:0;background:transparent}'
      + '.wbs-hl-kw{color:#cf222e}.wbs-hl-st{color:#0a3069}.wbs-hl-cm{color:#6e7781;font-style:italic}'
      + '.wbs-hl-nu{color:#0550ae}.wbs-hl-bi{color:#953800}.wbs-hl-fn{color:#8250df}'
      + '.wbs-hl-cl{color:#1f6feb}.wbs-hl-va{color:#953800}'
      + 'ul>li::marker,ol>li::marker{color:#9aa0a6;font-weight:600}'
      + 'blockquote{background:#fafafa;border-radius:0 6px 6px 0}'
      + 'kbd{padding:.1em .4em;border:1px solid #dcdcdc;border-bottom-width:2px;border-radius:4px;background:#fff;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.88em}'
      + 'mark{background:#fff3b0;color:inherit;padding:0 .15em;border-radius:2px}\n'
      + '.wbs-mdp-tablewrap{margin:.9em 0;overflow-x:auto}\n'
      + 'table{border-collapse:collapse;width:100%;font-size:13px}\n'
      + 'th,td{padding:6px 10px;border:1px solid #e2e2e2;text-align:left;vertical-align:top}\n'
      + 'th{background:#f6f7f9;font-weight:600;white-space:nowrap}\n'
      + 'hr{margin:1.5em 0;border:0;border-top:1px solid #e8e8e8}\n'
      + 'a{color:#2f6fdb;text-decoration:none}a:hover{text-decoration:underline}\n'
      + 'img{max-width:100%;height:auto;border-radius:6px}\n'
      + '.wbs-mdp-local{color:#999;font-size:.92em}\n'
      + '.wbs-mdp-warn{margin:.75em 0;padding:8px 12px;border-radius:8px;border:1px dashed #dcdcdc;'
      + 'background:#fdf9ef;font-size:12.5px;color:#666}\n'
      + '@media (prefers-color-scheme:dark){body{background:#1b1c1f;color:#e8e8ea}'
      + 'code{background:#2a2c31}h1,h2{border-color:#333}h5,h6,blockquote{color:#a8a8ad}'
      + '.wbs-mdp-pre{background:#232529;border-color:#333}th{background:#232529}'
      + 'th,td{border-color:#333}a{color:#7aa7f0}hr{border-color:#333}'
      + '.wbs-mdp-warn{background:#2a2718;border-color:#3d3a2a}\n'
      + '.wbs-hl-kw{color:#ff7b72}.wbs-hl-st{color:#a5d6ff}.wbs-hl-cm{color:#8b949e}'
      + '.wbs-hl-nu{color:#79c0ff}.wbs-hl-bi{color:#ffa657}.wbs-hl-fn{color:#d2a8ff}'
      + '.wbs-hl-cl{color:#79c0ff}.wbs-hl-va{color:#ffa657}'
      + '.wbs-mdp-code{background:#1f2125;border-color:#333}'
      + '.wbs-mdp-code-bar{background:#232529;border-color:#2c2e33}'
      + 'mark{background:#5c4b00;color:#ffe98a}}\n'
      + '</style>\n</head>\n<body>\n<div id="wbs-mdp-doc">\n' + bodyHtml + '\n</div>\n'
      + '<script>(function(){var bs=document.querySelectorAll(".wbs-mdp-code-copy");function cp(t,b){var d=false;try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t);d=true;}}catch(e){}if(!d){try{var a=document.createElement("textarea");a.value=t;a.style.position="fixed";a.style.left="-9999px";document.body.appendChild(a);a.select();document.execCommand("copy");document.body.removeChild(a);}catch(e2){}}var o=b.textContent;b.textContent=d?"已复制":"复制失败";setTimeout(function(){b.textContent=o;},1400);}for(var i=0;i<bs.length;i++){(function(b){b.addEventListener("click",function(){var w=b.parentNode&&b.parentNode.parentNode;var c=w&&w.querySelector?w.querySelector("code"):null;cp(c?c.textContent:"",b);});})(bs[i]);}})();</script>\n'
      + '</body>\n</html>\n';
  }

  function mdqvInstall() {
    if (mdqvInstalled) return;
    mdqvInstalled = true;
    mdqvAdoptStart();                       // T32：官方自动打开 md 时接管
    document.addEventListener('click', function (ev) {
      // 代际守卫（2026-09-23 实测踩到）：inject.js 头部的「兜底清理」会移除历史版本的 DOM 节点、
      // 清掉 #wbs-style 与 window.__wbsWidget，**但不会摘掉旧副本挂在 document 上的监听器**。
      // 于是每 POST 一次 /api/inject 就多留一个捕获监听，多份副本各自持有 mdqvDock / mdqvBypass /
      // mdqvClose 等闭包状态互相抢事件 —— 实测症状是「按钮上查得到监听器、点击却不触发」这类鬼问题。
      // ⇒ 每次注入领一个代标记，旧副本的监听器发现自己不是当前代就自动让位。
      if (window.__wbsGeneration !== WBS_GENERATION) return;
      if (mdqvBypass) return;
      if (!ev || ev.defaultPrevented) return;
      if (ev.button !== undefined && ev.button !== 0) return;          // 只认主键
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return; // 组合键保持官方行为
      if (!mdqvReadEnabled()) return;
      var t = ev.target;
      if (!t || !t.closest) return;
      // 两个入口都要拦：① 对话正文的产物卡；② 产物面板（概览/产物）里的条目。
      // 最后一条是通用兜底（同时带 data-ext 与 data-dir 的产物条目），防官方以后换类名。
      var card = t.closest('.artifact-slot-panel__card[data-ext]')
              || t.closest('.cb-overview-artifact-item[data-ext]')
              || t.closest('[data-ext][data-dir]');
      if (!card) return;
      var ext = String(card.getAttribute('data-ext') || '').toLowerCase().replace(/^\./, '');
      if (ext !== 'md' && ext !== 'markdown') return;
      var dir = mdqvNormPath(card.getAttribute('data-dir'));
      if (!dir) return;
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      mdqvOpen(dir, card);
    }, true);
  }

  function registerBuild(instance) {
    if (!instance) return null;
    currentBuild = instance;
    window.__wbsBuilds = window.__wbsBuilds || [];
    window.__wbsBuilds.push(instance);
    return instance;
  }

  var pendingReady = null;
  /* ---------------- 侧栏运营位轮播广告：常驻清理器（2026-10-21） ----------------
     内置任务 close-buddy-popups 只在 pageReady 后约 30 秒内轮询（100 × 300ms），
     而「积分包购买全面开放 / 做任务赢积分好礼」这组运营位是页面就绪很久之后才冒出来的
     ⇒ 那一轮窗口早关了，只能看着它一直挂着。这里改成 inject 层常驻轻量扫描：
     每 1.5 秒查一次（页面隐藏时跳过），命中就按真实指针序列点关闭，
     点不掉再兜底隐藏宿主 slot。只在 WorkBuddy profile 生效。
     ⚠️ 幂等：window.__wbsAdGuard 作代际守卫，重注入时先 stop 旧实例。
     ⚠️ 定位器**绝不能**用 daemon 那套带 visible 的判断：daemon 的 dom.click 对
        visible=true 会 skipMove 而点不掉（见 2026-10-16 排查记录）；这里是页内直点，
        必须发完整 pointerdown → mousedown → pointerup → mouseup → click 序列。 */
  var WBS_AD_GUARD_HOST = '.wb-slot--avatar-top-combo';
  var WBS_AD_GUARD_CLOSE = 'button[data-track-id="pc_fusion_carousel_close"]';
  var WBS_AD_GUARD_EXPOSE = '[data-track-expose-id="pc_fusion_carousel_show"]';
  var WBS_AD_GUARD_TICK_MS = 1500;

  function wbsTapAdClose(btn) {
    try {
      var rect = btn.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var base = { bubbles: true, cancelable: true, composed: true, clientX: cx, clientY: cy, view: window };
      var pointer = Object.assign({}, base, { pointerId: 1, isPrimary: true, pointerType: 'mouse', button: 0 });
      btn.dispatchEvent(new PointerEvent('pointerdown', Object.assign({}, pointer, { buttons: 1 })));
      btn.dispatchEvent(new MouseEvent('mousedown', Object.assign({}, base, { button: 0, buttons: 1 })));
      btn.dispatchEvent(new PointerEvent('pointerup', Object.assign({}, pointer, { buttons: 0 })));
      btn.dispatchEvent(new MouseEvent('mouseup', Object.assign({}, base, { button: 0, buttons: 0 })));
      btn.dispatchEvent(new MouseEvent('click', Object.assign({}, base, { button: 0, buttons: 0 })));
      return true;
    } catch (e) {
      try { btn.click(); return true; } catch (_) { return false; }
    }
  }

  function startSidebarAdGuard() {
    if (PROFILE_ID === 'codebuddy-cn' || PROFILE_ID === 'codebuddy-intl') return null;
    try {
      var prevGuard = window.__wbsAdGuard;
      if (prevGuard && typeof prevGuard.stop === 'function') prevGuard.stop();
    } catch (_) {}
    var stopped = false;
    var timer = null;
    var HIDDEN_ATTR = 'data-wbs-ad-hidden';

    function hideHost(host) {
      try {
        host.setAttribute(HIDDEN_ATTR, '1');
        host.style.setProperty('display', 'none', 'important');
      } catch (_) {}
    }

    function releaseHost(host) {
      try {
        if (!host.getAttribute || host.getAttribute(HIDDEN_ATTR) !== '1') return;
        host.removeAttribute(HIDDEN_ATTR);
        if (host.style.getPropertyValue('display') === 'none') host.style.removeProperty('display');
      } catch (_) {}
    }

    function scan() {
      if (stopped) return;
      var hosts;
      try { hosts = document.querySelectorAll(WBS_AD_GUARD_HOST); } catch (_) { return; }
      for (var i = 0; i < hosts.length; i++) {
        var host = hosts[i];
        var sr = null;
        try { sr = host.shadowRoot; } catch (_) { sr = null; }
        if (!sr) continue;
        var isAd = false;
        try { isAd = !!sr.querySelector(WBS_AD_GUARD_EXPOSE); } catch (_) { isAd = false; }
        if (!isAd) { releaseHost(host); continue; }
        var btn = null;
        try { btn = sr.querySelector(WBS_AD_GUARD_CLOSE); } catch (_) { btn = null; }
        if (!btn) { hideHost(host); continue; }
        if (host.getAttribute && host.getAttribute(HIDDEN_ATTR) === '1') continue;
        if (!wbsTapAdClose(btn)) { hideHost(host); continue; }
        (function (target, fallbackHost) {
          setTimeout(function () {
            if (stopped) return;
            var stillOpen = false;
            try { stillOpen = !!(target.isConnected && fallbackHost.shadowRoot && fallbackHost.shadowRoot.querySelector(WBS_AD_GUARD_CLOSE)); } catch (_) { stillOpen = false; }
            if (stillOpen) hideHost(fallbackHost); else releaseHost(fallbackHost);
          }, 800);
        })(btn, host);
      }
    }

    // 窗口重新可见时立刻扫一次：后台被节流期间冒出来的广告不该再等 1.5 秒。
    function onAdGuardVisible() {
      if (stopped || document.hidden) return;
      scan();
    }
    document.addEventListener('visibilitychange', onAdGuardVisible);
    timer = setInterval(function () {
      if (stopped) return;
      if (document.hidden) return;
      scan();
    }, WBS_AD_GUARD_TICK_MS);
    scan();

    var guardApi = {
      stop: function () {
        stopped = true;
        if (timer !== null) { clearInterval(timer); timer = null; }
        try { document.removeEventListener('visibilitychange', onAdGuardVisible); } catch (_) {}
        if (window.__wbsAdGuard === guardApi) {
          try { delete window.__wbsAdGuard; } catch (_) { window.__wbsAdGuard = null; }
        }
      },
      scan: scan,
    };
    window.__wbsAdGuard = guardApi;
    return guardApi;
  }

  /* ---------------- 模型切换守卫（只读提醒，2026-10-29） ----------------
     客户端在「报错后重新发送」这条路径上不带模型参数（日志里 requestOptions.model=<none>），
     于是回落到会话默认模型 —— 也就是报错时那个旧模型。结果：界面上模型已经换到别家，
     重发却还打到原来那家，拿回一模一样的报错，观感就是「切换无效」。新建会话、或重启
     客户端（CLI 用持久化设置重起）才会真正用上新模型。

     客户端本体不能改（会被官方更新覆盖），所以这里只提醒、不补救：定时问 daemon 的
     /api/model-switch-check（那边从客户端自己的日志取证），命中就弹一次 toast。
     ⚠️ 判据「SET → REQ 模型不一致 → 紧随一次失败」在 4 天真实日志上回放：
        SET=118 / REQ=3567，只命中 5 次且全部带错误码，276 次正常切换零误报。

     ⚠️ 跨注入重建：inject 是全量重建式热更，闭包会重来。已提醒过的键必须挂 window，
        否则每次热更都会把同一条旧命中再弹一遍（DETAIL 附 J 同源坑）。 */
  var MODEL_SWITCH_GUARD_MS = 4000;

  function modelSwitchGuardHost(url) {
    var m = /^https?:\/\/([^/:]+)/i.exec(String(url || ''));
    return m ? m[1] : String(url || '');
  }

  function modelSwitchGuardMessage(hit) {
    var wanted = String(hit.wanted || '').slice(0, 60);
    var used = String(hit.used || '').slice(0, 60);
    var host = modelSwitchGuardHost(hit.url);
    if (WBS_LANGUAGE === 'en') {
      return 'This switch did not take effect: the picker shows ' + wanted + ' but the request still went to ' +
        used + ' (' + host + ') and failed. Start a new conversation and the new model will be used.';
    }
    return '本次切换没生效：界面已切到「' + wanted + '」，但请求还是发往「' + used + '」（' + host +
      '）并报错。新建一个会话再发，就会用上新模型。';
  }

  function modelSwitchGuardNotify(hit) {
    var runtime = window.__wbsToastRuntime;
    if (!runtime || typeof runtime.show !== 'function') return false;
    try {
      runtime.show({
        id: 'wbs-model-switch-guard',
        message: modelSwitchGuardMessage(hit),
        level: 'warning',
        // 12 秒：够把模型名和域名读完，又不至于一直压在屏幕上。
        duration: 12000,
      });
      return true;
    } catch (_) { return false; }
  }

  function pollModelSwitchGuard() {
    api('/api/model-switch-check').then(function (d) {
      if (!d || d.ok !== true || !d.hit) return;
      var hit = d.hit;
      // 去重键＝切换时刻 + 实际用的模型：同一次切换只提醒一次；用户换另一个模型再犯，
      // 那是另一条新命中，应该再提醒。
      var key = String(hit.at || '') + '|' + String(hit.used || '');
      var seen = '';
      try { seen = String(window.__wbsModelSwitchGuardSeen || ''); } catch (_) { seen = ''; }
      if (!key || key === seen) return;
      if (!modelSwitchGuardNotify(hit)) return;
      try { window.__wbsModelSwitchGuardSeen = key; } catch (_) {}
    }).catch(function () { /* daemon 没起来就下一轮再说 */ });
  }

  function startModelSwitchGuard() {
    var existing = window.__wbsModelSwitchGuard;
    if (existing && typeof existing.stop === 'function') existing.stop();
    var stopped = false;
    var timer = null;
    // 5 秒后才开第一轮：注入发生在页面加载期，daemon 可能还没就绪。
    var boot = setTimeout(function () {
      if (stopped) return;
      pollModelSwitchGuard();
      timer = setInterval(function () { if (!stopped) pollModelSwitchGuard(); }, MODEL_SWITCH_GUARD_MS);
    }, 5000);
    var guardApi = {
      stop: function () {
        stopped = true;
        try { clearTimeout(boot); } catch (_) {}
        if (timer !== null) { clearInterval(timer); timer = null; }
        if (window.__wbsModelSwitchGuard === guardApi) {
          try { delete window.__wbsModelSwitchGuard; } catch (_) { window.__wbsModelSwitchGuard = null; }
        }
      },
      poll: pollModelSwitchGuard,
    };
    window.__wbsModelSwitchGuard = guardApi;
  }

  startModelSwitchGuard();
  startSidebarAdGuard();

  function start() {
    if (currentBuild && currentBuild.alive && currentBuild.alive()) return currentBuild;
    if (document.body) return registerBuild(build());
    if (pendingReady) return null;
    pendingReady = function onReady() {
      document.removeEventListener('DOMContentLoaded', onReady);
      pendingReady = null;
      if (!currentBuild) registerBuild(build());
    };
    document.addEventListener('DOMContentLoaded', pendingReady);
    return null;
  }

  function destroyWidget() {
    if (pendingReady) {
      document.removeEventListener('DOMContentLoaded', pendingReady);
      pendingReady = null;
    }
    if (currentBuild) {
      var doomedBuild = currentBuild;
      currentBuild = null;
      doomedBuild.destroy();
      if (window.__wbsBuilds && window.__wbsBuilds.filter) {
        window.__wbsBuilds = window.__wbsBuilds.filter(function (instance) { return instance !== doomedBuild; });
      }
    }
    if (css && css.parentNode) css.remove();
    try { delete window.__wbsWidget; } catch (e) { window.__wbsWidget = null; }
  }

  // ===== 性能：动效降级（面板 → 增强 → 性能）=====
  // 依据（2026-10-14 用 CDP Tracing / Performance.getMetrics 在本机实测）：主线程约 34% 被渲染帧管线吃掉，
  // 其中 ProxyMain::BeginMainFrame 占主线程净忙的 76%（帧率 81~87 帧/秒，远超屏幕刷新率）；
  // 把「纯装饰动画」停掉实测可降 27%~35%（34.4% -> 22.3%）。
  // 旧版机器人在 SVG mask 内眨眼导致主线程重绘。现在玻璃遮罩仅随状态更新，流畅档仍停用装饰动效。
  // 官方 shimmer 动的是
  // background-position，同样无法合成。功能性 spinner（transform，可合成）不在降级范围内，保持旋转。
  // 用 html[data-wbs-motion] 承载：CSS 常驻、只在属性存在时命中 ⇒ 关闭时零副作用、可字节级还原。
  var PERF_MODE_KEY = 'workdaddy.motionMode';
  function readPerfMode() {
    try { var v = localStorage.getItem(PERF_MODE_KEY); return v === 'lite' || v === 'turbo' ? v : 'off'; } catch (e) { return 'off'; }
  }
  function applyPerfMode(mode) {
    var m = mode === 'lite' || mode === 'turbo' ? mode : 'off';
    try { if (m === 'off') localStorage.removeItem(PERF_MODE_KEY); else localStorage.setItem(PERF_MODE_KEY, m); } catch (e) {}
    try {
      var el = document.documentElement;
      if (!el) return m;
      if (m === 'off') el.removeAttribute('data-wbs-motion');
      else el.setAttribute('data-wbs-motion', m);
    } catch (e) {}
    return m;
  }
  // 样式：参考 WorkBuddy 个人中心菜单（@image#1）——纯白卡片、圆润、简洁分区、灰色副文案
