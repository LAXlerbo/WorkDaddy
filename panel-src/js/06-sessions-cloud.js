    // ===== 会话 pane（构建：账号/时间筛选 + 按空间分组[默认2条/展开10条] + 刷新 + 批量操作[迁移/删除]）=====
    var sessionsState = { uid: undefined, currentUid: '', range: 'all', minBytes: 0, all: [], totalBytes: null, list: [], syncOnly: false, selected: {}, wsExpanded: {}, accounts: [], batchMode: false, autoCopy: null, autoCopyAll: false, autoCopyJob: null, autoCopyPollTimer: null };
    function isTaskSessionRecordUI(s) {
      // 任务（未选择项目/一次性）会话：以官方 is_playground=1 为准。
      // 普通工作区也用 WorkBuddy\\YYYY-MM-DD-HH-MM-SS 命名，仅凭 cwd 无法区分。
      return !!(s && Number(s.is_playground) === 1);
    }
    function canonicalWorkspaceUI(cwd) {
      var value = String(cwd || '').trim().replace(/\\/g, '/');
      if (!value) return '';
      value = value.replace(/\/+/g, '/');
      var parts = value.split('/');
      var out = [];
      parts.forEach(function (part) {
        if (!part || part === '.') return;
        if (part === '..') { if (out.length && out[out.length - 1] !== '..') out.pop(); return; }
        out.push(part);
      });
      value = (value.charAt(0) === '/' ? '/' : '') + out.join('/');
      if (value.length > 1) value = value.replace(/\/+$/, '');
      return value;
    }
    var SESS_WS_INIT = 2;    // 每个空间默认显示条数
    var SESS_WS_STEP = 10;   // 展开一次追加条数
    function sessionCopyAccountLabel(uid, fallbackName) {
      var key = String(uid || '');
      var account = sessionsState.accounts.find(function (item) { return String(item.uid || '') === key; });
      if (account) return account.nickname || account.uid;
      return fallbackName || (key ? '账号 ' + key.slice(0, 6) : '账号');
    }
    function renderSessionCopyProgress(job) {
      sessionsState.autoCopyJob = job || null;
      var box = sessionsPane && sessionsPane.querySelector('#wbs-sess-copy-progress');
      if (!box) return;
      if (!job) { box.hidden = true; return; }
      var active = job.status === 'queued' || job.status === 'running';
      var total = Math.max(0, Number(job.total) || 0);
      var processed = Math.min(total, Math.max(0, Number(job.processed) || 0));
      var percent = total ? Math.round(processed / total * 100) : (active ? 0 : 100);
      // 方案 D/D1：分叉（两边各自分支、双方都留着等你裁决）与旧的「两边都修改过、不知谁全」
      // 是两回事，文案必须分开 —— 否则用户看不出「要不要自己动手」这个关键差别。
      // 2026-09-21：标题/明细改走共用 helper，与切号进度条（renderAutoCopyProgress）同源。
      var conflictTitle = autoCopyConflictTitle(job);
      var title = job.status === 'queued' ? '会话同步等待中' : job.status === 'running' ? '正在同步会话' : job.status === 'done' ? '会话同步完成' : job.status === 'conflict' ? conflictTitle : job.status === 'partial' ? '会话同步完成，部分项目失败' : '会话同步失败';
      var route = sessionCopyAccountLabel(job.sourceUid, job.sourceName) + ' → ' + sessionCopyAccountLabel(job.targetUid, job.targetName);
      var detail = route;
      if (active && job.currentLabel) detail += ' · ' + job.currentLabel;
      else if (job.status === 'done') detail += ' · 新同步 ' + (Number(job.copied) || 0) + '，已存在 ' + (Number(job.skipped) || 0);
      else if (job.status === 'conflict') detail += ' · ' + autoCopyConflictDetail(job);
      else if (job.status === 'partial') detail += ' · 有 ' + ((Number(job.failed) || 0) + (Number(job.partial) || 0)) + ' 项需要留意';
      else if (job.status === 'error') detail += ' · 请稍后重试';
      box.className = 'wbs-sess-copy-progress is-' + String(job.status || 'running');
      box.querySelector('.wbs-sess-copy-title').textContent = title;
      box.querySelector('.wbs-sess-copy-detail').textContent = detail;
      box.querySelector('.wbs-sess-copy-count').textContent = processed + ' / ' + total;
      var progress = box.querySelector('.wbs-sess-copy-track');
      progress.setAttribute('aria-valuenow', String(percent));
      progress.setAttribute('aria-valuetext', title + '，' + processed + '/' + total);
      box.querySelector('.wbs-sess-copy-fill').style.width = percent + '%';
      box.hidden = false;
    }
    function scheduleSessionCopyProgressPoll(delay) {
      if (sessionsState.autoCopyPollTimer) clearTimeout(sessionsState.autoCopyPollTimer);
      sessionsState.autoCopyPollTimer = setBuildTimeout(pollActiveSessionCopyJob, delay);
    }
    function pollActiveSessionCopyJob() {
      sessionsState.autoCopyPollTimer = null;
      api('/api/sessions/auto-copy/active').then(function (result) {
        var job = result && result.job;
        renderSessionCopyProgress(job);
        scheduleSessionCopyProgressPoll(job && (job.status === 'queued' || job.status === 'running') ? 700 : 2500);
      }).catch(function () { scheduleSessionCopyProgressPoll(3000); });
    }
    // ---- 单会话成本卡（T21，2026-09-23）----
    // 数据层在 daemon 的 scripts/session-cost.js（口径与踩坑都记在那个文件头部）。
    // 三条设计取舍是照抄 wb-credits 的，别顺手「优化」掉：
    //   ① 边际成本用**最近 N 轮已结算均值**，不用全程均值 —— 全程会被早期冷缓存轮拉高，
    //      用户会以为「以后每轮都这么贵」；
    //   ② 没有已结算轮次时显示「待首轮结算」，**绝不显示 0** —— 0 会被读成「免费」；
    //   ③ 缓存命中率**单独一行**，并写清「钱花在每轮重复的上下文上」这个因果，
    //      否则用户的第一反应是「让模型少说话」，方向是错的。
    var SESSION_COST_ROUNDS = 10;
    var sessionCostState = { timer: null, fetching: false, lastSessionId: '' };

    function fmtCostInt(n) { return (Number(n) || 0).toLocaleString('en-US'); }

    function renderSessionCostCard(data) {
      var body = sessionsPane && sessionsPane.querySelector('#wbs-cost-body');
      var badge = sessionsPane && sessionsPane.querySelector('#wbs-cost-badge');
      if (!body) return;
      var state = (data && data.state) || 'no-session';
      var note = (data && data.notes && data.notes.length) ? data.notes.join('；') : '';
      if (state !== 'ok' && state !== 'pending-first-settlement') {
        if (badge) { badge.textContent = '不可用'; badge.className = 'wbs-cost-badge is-off'; }
        body.innerHTML = '<div class="wbs-cost-empty">' + esc(note || '未识别到当前会话') + '</div>';
        return;
      }
      var c = data.credit || {}, ctx = data.context || null, cache = data.cache || {};
      var settled = Number(c.settledRounds) || 0;
      var winN = Number(c.windowCount) || 0;
      var pending = settled <= 0;
      if (badge) {
        badge.textContent = pending ? '待首轮结算' : ('已结算 ' + settled + ' 轮');
        badge.className = 'wbs-cost-badge' + (pending ? ' is-pending' : '');
      }
      var total = pending ? '—' : (Number(c.total) || 0).toFixed(2);
      var marginal = c.marginal != null ? (Number(c.marginal) || 0).toFixed(2) : '—';
      var nextCost = c.nextRoundsCost != null ? (Number(c.nextRoundsCost) || 0).toFixed(1) : '—';
      var ctxPct = (ctx && ctx.ratio != null) ? (ctx.ratio * 100).toFixed(1) + '%' : '—';
      var ctxTxt = ctx ? (fmtCostInt(ctx.used) + ' / ' + fmtCostInt(ctx.size) + ' tokens') : '—';
      var hit = cache.replyHitRate != null ? (cache.replyHitRate * 100).toFixed(1) + '%' : '—';
      var allHit = cache.hitRate != null ? (cache.hitRate * 100).toFixed(1) + '%' : '—';
      var explanation = body.querySelector('.wbs-cost-explain');
      var focused = explanation && explanation.contains(document.activeElement);
      var html = '<div class="wbs-cost-grid">';
      function metric(label, value, main) {
        return '<div class="wbs-cost-cell' + (main ? ' wbs-cost-main' : '') + '"><span class="wbs-cost-k">' + label + '</span><span class="wbs-cost-v">' + esc(value) + '</span></div>';
      }
      html += metric('累计积分', total, true) + metric('边际成本', marginal) +
        metric('再聊 ' + SESSION_COST_ROUNDS + ' 轮约', nextCost) + metric('上下文占用', ctxPct) + '</div>';
      html += '<div class="wbs-cost-hitrow"><span class="wbs-cost-k">缓存命中率</span><span class="wbs-cost-hit">' + hit + '</span>' +
        (data.model ? '<span class="wd-cost-model" data-wbs-i18n-skip title="' + escAttr(data.model) + '">' + esc(data.model) + '</span>' : '') + '</div>';
      html += '<details class="wbs-cost-explain"' + (explanation && explanation.open ? ' open' : '') + '><summary>口径说明</summary><div class="wbs-cost-note">' +
        (pending ? '等首轮结算后开始统计' : ('本会话 ' + settled + ' 轮合计（官方已结算值）')) + '<br>' +
        (winN ? ('按最近 ' + winN + ' 个已结算轮算') : '尾部窗口内无已结算轮') + '<br>' +
        '未来 ' + SESSION_COST_ROUNDS + ' 轮估算使用近期每轮成本<br>' +
        (winN ? '缓存命中率仅统计最近 ' + winN + ' 轮中的正文回复轮（不含工具调用）<br>' : '') +
        (cache.replyCalls ? ('正文回复样本 ' + cache.replyCalls + ' 次<br>') : '') +
        (cache.hitRate != null ? ('含工具调用的全部调用缓存：' + allHit + '<br>') : '') + '<span>上下文占用</span> ' + esc(ctxTxt) + '</div></details>';
      if (note) html += '<div class="wbs-cost-warn">' + esc(note) + '</div>';
      body.innerHTML = html;
      if (focused) body.querySelector('summary').focus({ preventScroll: true });
    }

    // 复制当前会话为 Markdown：走官方消息 store（不是 DOM —— 列表会虚拟化）。
    // 取会话控制器复用本地既有 acFindConversationController（与成本卡同一个「当前会话」口径）。
    function copyCurrentConversation() {
      var btn = sessionsPane && sessionsPane.querySelector('#wbs-cost-copy');
      var controller = null;
      try { controller = acFindConversationController(); } catch (_) { controller = null; }
      if (!controller || !controller.messageStore) {
        toast('没找到当前会话（先随意发一条消息再试）', true, sessionsPane);
        return;
      }
      var markdown = "";
      try { markdown = conversationMessagesToMarkdown(controller.messageStore.getState().messages); }
      catch (_) { markdown = ""; }
      if (!markdown) {
        toast('这个会话还没有可复制的内容', true, sessionsPane);
        return;
      }
      var finish = function () { if (btn) { btn.disabled = false; btn.classList.remove("is-loading"); } };
      if (btn) { btn.disabled = true; btn.classList.add("is-loading"); }
      copyPlainText(markdown).then(function () {
        toast('会话已复制到剪贴板', false, null, 'success');
        finish();
      }, function (e) {
        toast('复制失败: ' + ((e && e.message) || e), true, sessionsPane);
        finish();
      });
    }

    function refreshSessionCost() {
      if (!sessionsPane || !sessionsPane.dataset.built) return;
      var btn = sessionsPane.querySelector('#wbs-cost-refresh');
      if (btn && !btn.__wbsBound) {
        btn.__wbsBound = 1;
        btn.addEventListener('click', function () { refreshSessionCost(); });
      }
      var copyBtn = sessionsPane.querySelector('#wbs-cost-copy');
      if (copyBtn && !copyBtn.__wbsBound) {
        copyBtn.__wbsBound = 1;
        copyBtn.addEventListener('click', function () { copyCurrentConversation(); });
      }
      // 成本卡折叠：复用账号页 setupFoldCard（按 profile + 卡片 id 记忆）。
      // HTML 初始没有 collapsed 类 ⇒ 默认展开；只有用户点过才落盘。
      var toggleBtn = sessionsPane.querySelector('#wbs-cost-toggle');
      var costCard = sessionsPane.querySelector('#wbs-cost-card');
      if (costCard && !costCard.__wbsFoldBound) {
        costCard.__wbsFoldBound = 1;
        setupFoldCard(costCard, function (collapsed) {
          if (!toggleBtn) return;
          toggleBtn.innerHTML = shellIcon(collapsed ? 'M6 9l6 6 6-6' : 'M6 15l6-6 6 6', 16);
          // aria-label 必须跟折叠态相反：收起后读屏应提示「展开」，不能仍播报「折叠」。
          toggleBtn.setAttribute('aria-label', collapsed ? '展开成本详情' : '折叠成本详情');
          applyI18n(toggleBtn);
        });
      }
      if (sessionCostState.fetching) return;
      var sid = '';
      try { sid = String(getConversationId() || ''); } catch (e) { sid = ''; }
      // getConversationId 在拿不到 id 时会退化成 title:xxx 或 unknown —— 那不是会话 id，别拿去查。
      if (!sid || sid === 'unknown' || sid.indexOf('title:') === 0) {
        renderSessionCostCard({ state: 'no-session', notes: ['未识别到当前会话（标题兜底值不是会话 id，先随意发一条消息再回来看）'] });
        return;
      }
      sessionCostState.lastSessionId = sid;
      sessionCostState.fetching = true;
      if (btn) { btn.disabled = true; btn.classList.add('is-loading'); }
      function settleCostFetch() {
        sessionCostState.fetching = false;
        if (btn) { btn.disabled = false; btn.classList.remove('is-loading'); }
      }
      api('/api/session-cost?sessionId=' + encodeURIComponent(sid) + '&rounds=' + SESSION_COST_ROUNDS)
        .then(function (r) { settleCostFetch(); renderSessionCostCard(r && r.data); })
        .catch(function () {
          settleCostFetch();
          renderSessionCostCard({ state: 'error', notes: ['读取失败（daemon 可能没在运行）'] });
        });
    }

    function startSessionCostPolling() {
      if (sessionCostState.timer) return;
      sessionCostState.timer = setInterval(function () {
        if (!sessionsPane || !wbsTabActive('sessions') || document.hidden) { stopSessionCostPolling(); return; }
        refreshSessionCost();
      }, 20000);
      buildIntervals.push(sessionCostState.timer);
    }

    function stopSessionCostPolling() {
      if (!sessionCostState.timer) return;
      clearInterval(sessionCostState.timer);
      removeTimer(buildIntervals, sessionCostState.timer);
      sessionCostState.timer = null;
    }

    function buildSessionsPane() {
      if (!sessionsPane) return;
      sessionsPane.dataset.built = '1';
      sessionsPane.innerHTML =
        '<div class="wbs-pcard" id="wbs-sess-main-card">' +
        '<div class="wbs-sess-toolbar">' +
        '<div class="wd-transfer wbs-sess-toolbar-actions">' +
        '<svg class="wd-transfer-art" viewBox="0 0 202 108" aria-hidden="true" focusable="false" fill="currentColor">' +
        '<circle cx="154" cy="42" r="24" opacity=".1"/><path opacity=".08" d="M0 108Q44 95 71 71T116 61L143 70Q155 73 176 50T211 37V108Z"/>' +
        '<path opacity=".12" d="M16 108Q56 93 89 76T147 72Q176 66 206 47V108Z"/><path opacity=".18" d="M60 108Q95 84 127 85T203 66V108Z"/>' +
        '<path opacity=".28" d="M99 108Q138 96 162 95T207 83V108Z"/><path d="M9 85C15 51 84 70 84 42C84 23 54 38 71 46S108 45 131 30" stroke="currentColor" stroke-width="1.35" stroke-dasharray="3 4" fill="none" opacity=".6" stroke-linecap="round"/>' +
        '<g stroke="currentColor" stroke-linejoin="round" stroke-width="1.6"><path d="M126 22L172 9L153 45L143 30Z" fill="var(--wbx-surface)"/><path d="M143 30L172 9L136 27L137 38Z"/><path d="M137 38L143 30L146 35Z" opacity=".6"/></g></svg>' +
        '<details class="wbs-sess-autocopy-guide" id="wbs-sess-autocopy-guide">' +
        '<summary><span class="wbs-sess-guide-mode" id="wbs-sess-guide-mode">读取中…</span><span class="wbs-sess-guide-help">同步说明' + shellIcon('M6 9l6 6 6-6', 13) + '</span><span class="wbs-sess-guide-brief" id="wbs-sess-guide-brief"></span></summary>' +
        '<div class="wbs-sess-guide-body" id="wbs-sess-guide-body"></div>' +
        '</details>' +
        '<div class="wd-transfer-controls">' +
        // 立即同步：以当前账号为源，把已开启自动复制的会话同步到指定账号。不切号、不刷新页面。
        '<button class="wbs-sess-bbtn" type="button" id="wbs-sess-sync-now" title="立即同步：不切换账号，把当前账号已开启自动复制的会话同步到指定账号"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 22v-6h6"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/></svg><span>立即同步</span></button>' +
        '<button class="wbs-sess-auto-all" type="button" id="wbs-sess-auto-all" role="checkbox" aria-checked="false" aria-label="切号同步全部会话" title="总开关：开启后每次切号前会把当前账号所有会话同步到目标账号（含之后新增）再完成切号，会话多会较慢。开启时下方空间和单条开关由它统一接管">' +
        '<span class="wbs-sess-auto-all-box" aria-hidden="true"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="12" height="12" rx="2"/><path class="wbs-sess-auto-all-check" d="m4.5 8 2.2 2.2L11.5 5.5"/></svg></span>' +
        '<span class="wbs-sess-auto-all-label">切号同步全部会话</span>' +
        '</button>' +
        '</div></div>' +
        '<div class="wd-sess-cost" id="wbs-cost-card">' +
        '<div class="wbs-cost-head">' +
        '<span class="wbs-cost-title">当前会话成本</span>' +
        '<span class="wbs-cost-badge" id="wbs-cost-badge">读取中…</span>' +
        '<div class="wbs-cost-head-actions">' +
        '<button class="wbs-cost-toggle" type="button" id="wbs-cost-toggle" title="折叠/展开成本详情" aria-expanded="true" aria-label="折叠成本详情" aria-controls="wbs-cost-body">\u2303</button>' +
        '<button class="wbs-cost-copy" type="button" id="wbs-cost-copy" title="复制整个会话为 Markdown" aria-label="复制会话为 Markdown">' + shellIcon('M9 9h11v12H9zM15 6V3H4v12h2', 16) + '</button>' +
        '<button class="wbs-cost-refresh" type="button" id="wbs-cost-refresh" title="重新读取" aria-label="重新读取成本">' + shellIcon('M20 5v6h-6M20 11a8 8 0 1 0-2 7', 16) + '</button>' +
        '</div>' +
        '</div>' +
        '<div class="wbs-cost-body" id="wbs-cost-body"></div>' +
        '</div>' +
        '<div class="wd-sess-findbar">' +
        '<label class="wd-find wd-list-search">' + shellIcon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6') + '<input type="search" id="wd-session-query" placeholder="搜索会话或空间" aria-label="搜索会话或空间" autocomplete="off" spellcheck="false" aria-controls="wbs-sess-list"></label>' +
        '<div class="wbs-sess-filter-row wbs-sess-account-row"><select class="wbs-sess-select" id="wbs-sess-account-select" aria-label="选择要查看的账号" title="选择要查看的账号"><option value="">加载中…</option></select></div>' +
        '<details class="wbs-sess-tools"><summary>' + shellIcon('M4 5h16M4 12h16M4 19h16M8 3v4M16 10v4M10 17v4', 15) + '会话工具</summary><div class="wbs-sess-tools-panel">' +
        '<button class="wbs-sess-bbtn" type="button" id="wbs-sess-batch">批量操作</button>' +
        '<button class="wbs-sess-bbtn" type="button" id="wbs-sess-import" title="从加密文件导入会话">' + IMPORT_ICON + '<span>导入</span></button>' +
        // 云端残留：桌面删除只删本机，手机端/其它电脑读的是云端那份（删除不会通知云端）。
        // 这里做「检测 + 清理」；跨账号的残留必须切到那个账号才删得掉（云侧按当前登录账号鉴权）。
        '<div class="wbs-cloud-card collapsed" id="wbs-cloud-card">' +
        '<div class="wbs-cloud-head" id="wbs-cloud-head" role="button" tabindex="0" aria-expanded="false">' +
        '<span class="wbs-cloud-caret" aria-hidden="true"></span>' +
        '<span class="wbs-cloud-title">云端残留</span>' +
        '<span class="wbs-cloud-summary" id="wbs-cloud-summary"></span>' +
        '</div>' +
        '<div class="wbs-cloud-body wbs-fold-body" id="wbs-cloud-body">' +
        '<div class="wbs-cloud-note">删除会话只删本机；手机端、其它电脑看到的是云端那份，不会跟着消失。</div>' +
        '<div class="wbs-cloud-bar">' +
        '<button class="wbs-sess-bbtn" type="button" id="wbs-cloud-check">检测</button>' +
        '<span class="wbs-cloud-status" id="wbs-cloud-status"></span>' +
        '</div>' +
        '<div class="wbs-cloud-result" id="wbs-cloud-result"></div>' +
        '</div>' +
        '</div>' +
        '</div></details>' +
        '</div>' +
        '<span class="wbs-sess-count" id="wbs-sess-count" role="status" aria-atomic="true"></span>' +
        '<div class="wbs-sess-batchbar" id="wbs-sess-batchbar" style="display:none">' +
        '<button class="wbs-sess-bbtn wbs-sess-check-all" type="button" id="wbs-sess-check-all">全选</button>' +
        '<span class="wbs-sess-batch-count" id="wbs-sess-batch-count">已选 0</span>' +
        '<button class="wbs-sess-bbtn" type="button" id="wbs-sess-copy" title="同步选中到其他账号"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>同步</span></button>' +
        '<button class="wbs-sess-bbtn" type="button" id="wbs-sess-export" title="使用密码导出选中会话">' + EXPORT_ICON + '<span>导出</span></button>' +
        '<button class="wbs-sess-bbtn wbs-sess-delbtn" type="button" id="wbs-sess-delete" title="删除选中：在主账号中操作会级联删除其它账号的同一会话；在非主账号中操作只删本账号这一份"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg><span>删除</span></button>' +
        '<button class="wbs-sess-bbtn wbs-sess-delbtn" type="button" id="wbs-sess-delete-all" style="display:none" title="强制跨账号级联：删除选中会话及所有账号里的同源副本（不区分主从）">' + TRASH_SVG + '<span>删除所有账号副本</span></button>' +
        '<button class="wbs-sess-bbtn wbs-sess-done" type="button" id="wbs-sess-done">取消</button>' +
        '</div>' +
        '<details class="wbs-sess-filter-panel">' +
        '<summary><span class="wbs-sess-filter-label">' + shellIcon('M3 5h18M6 12h12M10 19h4', 15) + '筛选</span><span class="wbs-sess-filter-summary" id="wbs-sess-filter-summary" data-wbs-i18n-skip></span></summary>' +
        '<div class="wbs-sess-filters">' +
        '<div class="wbs-sess-filter-row"><span class="wbs-sess-flabel">时间</span><div class="wbs-sess-seg" id="wbs-sess-range-seg">' +
        '<button class="wbs-sess-seg-btn" type="button" data-range="today">今天</button>' +
        '<button class="wbs-sess-seg-btn" type="button" data-range="7d">近 7 天</button>' +
        '<button class="wbs-sess-seg-btn" type="button" data-range="30d">近 30 天</button>' +
        '<button class="wbs-sess-seg-btn active" type="button" data-range="all">全部</button>' +
        '</div></div>' +
        '<div class="wbs-sess-filter-row"><span class="wbs-sess-flabel">体积</span><div class="wbs-sess-seg" id="wbs-sess-size-seg">' +
        '<button class="wbs-sess-seg-btn active" type="button" data-size="0">全部</button>' +
        '<button class="wbs-sess-seg-btn" type="button" data-size="10485760">≥10 MB</button>' +
        '<button class="wbs-sess-seg-btn" type="button" data-size="104857600">≥100 MB</button>' +
        '<button class="wbs-sess-seg-btn" type="button" data-size="1073741824">≥1 GB</button>' +
        '</div></div>' +
        '</div>' +
        '</details>' +
        '</div>' +
        // 自动复制进度条：常驻在筛选行之下；切号会整页 reload，状态由
        // /api/sessions/auto-copy/active 恢复（见 watchAutoCopyProgress）。
        '<div class="wbs-sess-progress" id="wbs-sess-progress" role="status" aria-live="polite">' +
        '<div class="wbs-sess-progress-head">' +
        '<span class="wbs-sess-progress-spin" aria-hidden="true"></span>' +
        '<span class="wbs-sess-progress-icon" id="wbs-sess-progress-icon" aria-hidden="true"></span>' +
        '<span class="wbs-sess-progress-label" id="wbs-sess-progress-label">准备复制会话…</span>' +
        '<span class="wbs-sess-progress-count" id="wbs-sess-progress-count">0 / 0</span>' +
        // 暂停/继续：跑动中显示「暂停」（停整条流水线）；已暂停显示「继续」（按同样的
        // source/target 起一个新任务，已复制的行会被判 skipped，重跑等于只搬剩下的）。
        '<button class="wbs-sess-progress-btn" type="button" id="wbs-sess-progress-btn" hidden></button>' +
        '</div>' +
        '<div class="wbs-sess-progress-track"><div class="wbs-sess-progress-fill" id="wbs-sess-progress-fill"></div></div>' +
        '<div class="wbs-sess-progress-sub" id="wbs-sess-progress-sub"></div>' +
        '</div>' +
        '<div class="wbs-sess-export-progress" id="wbs-sess-export-progress" role="status" aria-live="polite" hidden>' +
        '<div class="wbs-sess-export-head"><strong data-export-title></strong><button type="button" class="wbs-sess-bbtn" data-export-cancel>取消导出</button><button type="button" class="wbs-sess-bbtn" data-export-retry hidden>重试</button><button type="button" class="wbs-sess-bbtn" data-export-abandon hidden>放弃</button><button type="button" class="wbs-sess-bbtn" data-export-open hidden>打开导出目录</button></div>' +
        '<progress data-export-progress max="100" aria-label="导出进度"></progress><div data-export-detail></div></div>' +
        '<div class="wbs-sess-copy-progress" id="wbs-sess-copy-progress" role="status" aria-live="polite" hidden>' +
        '<div class="wbs-sess-copy-head"><span class="wbs-sess-copy-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></span><strong class="wbs-sess-copy-title">正在同步会话</strong><span class="wbs-sess-copy-count">0 / 0</span></div>' +
        '<div class="wbs-sess-copy-detail"></div><div class="wbs-sess-copy-track" role="progressbar" aria-label="会话同步进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span class="wbs-sess-copy-fill"></span></div>' +
        '</div>' +
        '<input type="file" id="wbs-sess-import-file" accept=".wds,.json,application/json,application/octet-stream" style="display:none">' +
        '<div class="wbs-sess-list" id="wbs-sess-list"></div>' +
        '</div>' +
        '<div class="wbs-modal-mask" id="wbs-sess-modal" style="display:none">' +
        '<div class="wbs-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-sess-modal-title" aria-describedby="wbs-sess-modal-body">' +
        '<div class="wbs-modal-title" id="wbs-sess-modal-title">操作会话</div>' +
        '<div class="wbs-modal-body" id="wbs-sess-modal-body"></div>' +
        '<div class="wbs-modal-actions">' +
        '<button class="wbs-modal-btn" type="button" id="wbs-sess-modal-cancel">取消</button>' +
        '<button class="wbs-modal-btn wbs-modal-ok" type="button" id="wbs-sess-modal-ok">确定</button>' +
        '</div>' +
        '</div>' +
        '</div>';
      wireSessionsPane();
      wireCloudCard();
      loadSessionAccounts();
      loadSessions();
      pollActiveSessionCopyJob();
      pollSessionExport();
      registerDisposer(function () { if (sessionsState.autoCopyPollTimer) clearTimeout(sessionsState.autoCopyPollTimer); });
      registerDisposer(function () { if (sessionsState.exportPollTimer) clearTimeout(sessionsState.exportPollTimer); });
    }

    function renderSessionExport(job) {
      var card = sessionsPane && sessionsPane.querySelector('#wbs-sess-export-progress');
      if (!card) return;
      sessionsState.exportJob = job;
      card.hidden = !job;
      var button = sessionsPane.querySelector('#wbs-sess-export');
      if (button) button.disabled = !!(job && job.running);
      if (!job) return;
      card.querySelector('[data-export-title]').textContent = ({ preparing: '正在准备导出…', writing: '正在导出会话…', cancelling: '正在取消导出…', cancelled: '会话导出已取消', completed: '会话导出完成', failed: '会话导出失败' })[job.status] || '正在准备导出…';
      var progress = card.querySelector('[data-export-progress]');
      progress.hidden = !job.running;
      if (job.status === 'preparing') progress.removeAttribute('value'); else progress.value = job.percent || 0;
      card.querySelector('[data-export-detail]').textContent = job.file || job.error ||
        (job.totalBytes ? sessionCopySizeText(job.processedBytes) + ' / ' + sessionCopySizeText(job.totalBytes) + ' · ' + job.percent + '%' : '');
      card.querySelector('[data-export-cancel]').hidden = !job.running;
      card.querySelector('[data-export-cancel]').disabled = job.status === 'cancelling';
      card.querySelector('[data-export-open]').hidden = job.status !== 'completed';
      card.querySelector('[data-export-retry]').hidden = true;
      card.querySelector('[data-export-abandon]').hidden = true;
    }

    // 有限重试后给出明确出口：重试（重新轮询）/ 放弃（清空进度卡，恢复导出按钮）。
    function renderExportReadFailure(id) {
      var card = sessionsPane && sessionsPane.querySelector('#wbs-sess-export-progress');
      if (!card) return;
      card.hidden = false;
      card.querySelector('[data-export-title]').textContent = '导出进度读取失败';
      var progress = card.querySelector('[data-export-progress]');
      if (progress) progress.hidden = true;
      card.querySelector('[data-export-detail]').textContent = '已重试 3 次仍无法读取（daemon 可能没在运行）';
      card.querySelector('[data-export-cancel]').hidden = true;
      card.querySelector('[data-export-retry]').hidden = false;
      card.querySelector('[data-export-abandon]').hidden = false;
      card.querySelector('[data-export-open]').hidden = true;
      sessionsState.exportRetryId = id || sessionsState.exportRetryId || '';
    }

    function pollSessionExport(id, retries) {
      if (sessionsState.exportPollTimer) clearTimeout(sessionsState.exportPollTimer);
      sessionsState.exportPollTimer = null;
      var tries = Math.max(0, Number(retries) || 0);
      if (id) sessionsState.exportRetryId = id;
      var serial = sessionsState.exportReadSerial = (sessionsState.exportReadSerial || 0) + 1;
      return api('/api/sessions/export' + (id ? '?id=' + encodeURIComponent(id) : '')).then(function (result) {
        if (!alive || serial !== sessionsState.exportReadSerial) return;
        renderSessionExport(result.job);
        if (result.job && result.job.running) sessionsState.exportPollTimer = setBuildTimeout(function () { pollSessionExport(result.job.id); }, 800);
      }).catch(function (error) {
        if (!alive || serial !== sessionsState.exportReadSerial) return;
        if (error.payload && error.payload.code === 'EXPORT_JOB_NOT_FOUND') {
          if (tries < 2) return pollSessionExport(undefined, tries + 1);
          return renderExportReadFailure(id);
        }
        var next = tries + 1;
        var detail = sessionsPane && sessionsPane.querySelector('[data-export-detail]');
        if (detail && sessionsState.exportJob) detail.textContent = '导出进度暂时无法读取，正在重试（' + next + '/3）…';
        if (next >= 3) return renderExportReadFailure(id);
        sessionsState.exportPollTimer = setBuildTimeout(function () { pollSessionExport(id, next); }, 2500);
      });
    }

    // ===== 云端残留卡片：检测 + 清理 =====
    // 桌面删除只删本机（手机端/其它电脑读的是云端那份），而云侧按「当前登录账号」鉴权：
    // 本账号的能直接删；别账号的必须切过去清，清完自动切回。
    var cloudState = { report: null, busy: false, armed: '' };

    function cloudEls() {
      var card = sessionsPane && sessionsPane.querySelector('#wbs-cloud-card');
      if (!card) return null;
      return {
        card: card,
        summary: card.querySelector('#wbs-cloud-summary'),
        status: card.querySelector('#wbs-cloud-status'),
        result: card.querySelector('#wbs-cloud-result'),
        check: card.querySelector('#wbs-cloud-check'),
      };
    }

    function cloudAccountName(uid) {
      var list = (cloudState.report && cloudState.report.accounts) || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].uid === uid) return list[i].nickname || uid.slice(0, 8);
      }
      return uid ? uid.slice(0, 8) : '未知账号';
    }

    function renderCloudCard() {
      var els = cloudEls();
      if (!els) return;
      var r = cloudState.report;
      if (!r) { els.summary.textContent = ''; els.result.innerHTML = ''; return; }
      var s = r.summary || {};
      var pending = (s.deletable || 0) + (s.needsSwitch || 0);
      els.summary.textContent = pending ? (pending + ' 条本机已删、云端仍在') : '没有发现云端残留';
      var groups = {};
      var collect = function (items, mine) {
        (items || []).forEach(function (it) {
          var uid = it.uid || '';
          if (!groups[uid]) groups[uid] = { count: 0, mine: false };
          groups[uid].count += 1;
          if (mine) groups[uid].mine = true;
        });
      };
      collect(r.plan && r.plan.current, true);
      collect(r.plan && r.plan.other, false);
      var rows = Object.keys(groups).map(function (uid) {
        var mine = uid === r.currentUid;
        return '<div class="wbs-cloud-row">'
          + '<span class="wbs-cloud-who">' + esc(cloudAccountName(uid)) + (mine ? '' : '<span class="wbs-cloud-hint">其它账号</span>') + '</span>'
          + '<span class="wbs-cloud-num">' + groups[uid].count + ' 条</span>'
          + '<button class="wbs-cloud-btn" type="button" data-cloud-uid="' + escAttr(uid) + '" data-cloud-switch="' + (mine ? '0' : '1') + '">'
          + (mine ? '立即清理' : '切到该账号清理') + '</button>'
          + '</div>';
      }).join('');
      var tail = [];
      if (s.alreadyGone) tail.push(s.alreadyGone + ' 条云端已无');
      if (s.unknown) tail.push(s.unknown + ' 条没探到（云端限流或页面未就绪）');
      els.result.innerHTML = (rows ? '<div class="wbs-cloud-list">' + rows + '</div>' : '<div class="wbs-cloud-empty">没有发现云端残留</div>')
        + (tail.length ? '<div class="wbs-cloud-tail">' + tail.join('；') + '</div>' : '');
      // 跨账号按钮走两段式确认：切号会整页刷新，必须先让用户看清楚再点。
      var btns = els.result.querySelectorAll('[data-cloud-uid]');
      for (var i = 0; i < btns.length; i++) {
        btns[i].addEventListener('click', function () {
          var uid = this.getAttribute('data-cloud-uid');
          var isSwitch = this.getAttribute('data-cloud-switch') === '1';
          if (isSwitch && cloudState.armed !== uid) {
            cloudState.armed = uid;
            this.textContent = '确认清理（会整页刷新一次，清完自动切回当前账号）';
            this.classList.add('wbs-cloud-btn-armed');
            return;
          }
          cloudState.armed = '';
          runCloudPurge({ uid: uid, all: true, switchAccount: isSwitch });
        });
      }
    }

    function checkCloudGhosts() {
      var els = cloudEls();
      if (!els || cloudState.busy) return;
      cloudState.busy = true;
      cloudState.armed = '';
      if (els.check) els.check.disabled = true;
      if (els.status) els.status.textContent = '正在检测云端…';
      api('/api/cloud/ghosts').then(function (d) {
        cloudState.busy = false;
        if (els.check) els.check.disabled = false;
        if (els.status) els.status.textContent = '';
        cloudState.report = d || null;
        renderCloudCard();
      }).catch(function (e) {
        cloudState.busy = false;
        if (els.check) els.check.disabled = false;
        var msg = (e && e.message) || String(e);
        if (els.status) els.status.textContent = '检测失败：' + msg;
        toast('检测云端残留失败: ' + msg, true, root);
      });
    }

    function runCloudPurge(payload) {
      var els = cloudEls();
      if (!els || cloudState.busy) return;
      cloudState.busy = true;
      if (els.check) els.check.disabled = true;
      if (els.status) els.status.textContent = (payload && payload.switchAccount) ? '正在切号并清理，页面会刷新一次…' : '正在清理…';
      api('/api/cloud/ghosts/purge', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload || {}),
      }).then(function (d) {
        cloudState.busy = false;
        if (els.check) els.check.disabled = false;
        if (els.status) els.status.textContent = '';
        var n = (d && d.deleted) || 0;
        var failed = ((d && d.failed) || []).length;
        var parts = ['清理完成，删除 ' + n + ' 条'];
        if (failed) parts.push(failed + ' 条没能清理');
        if (d && d.note && !n) parts.push(String(d.note));
        toast(parts.join('，'), failed > 0, root);
        checkCloudGhosts();
      }).catch(function (e) {
        cloudState.busy = false;
        if (els.check) els.check.disabled = false;
        if (els.status) els.status.textContent = '';
        toast('清理失败: ' + ((e && e.message) || e), true, root);
      });
    }

    function wireCloudCard() {
      var els = cloudEls();
      if (!els) return;
      var head = els.card.querySelector('#wbs-cloud-head');
      // 折叠 / 持久化 / aria 全走通用 setupFoldCard；显隐交给 .collapsed + .wbs-fold-body。
      setupFoldCard(els.card, function (collapsed) {
        els.card.classList.toggle('open', !collapsed); // 保留原有箭头旋转样式
        if (!collapsed && !cloudState.report && !cloudState.busy) checkCloudGhosts();
      });
      if (head) {
        // role=button 的 div 不会把 Enter/Space 转成 click，补一次键盘激活。
        head.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); head.click(); }
        });
      }
      if (els.check) els.check.addEventListener('click', checkCloudGhosts);
      renderCloudCard();
    }

    // 加载账号下拉（当前账号 + 全部备份账号 + 全部账号）
    function loadSessionAccounts() {
      var sel = sessionsPane.querySelector('#wbs-sess-account-select');
      if (!sel) return;
      api('/api/accounts').then(function (d) {
        var accts = (d && d.accounts) || [];
        sessionsState.accounts = accts;
        var curUid = (d && d.current && d.current.uid) || '';
        sessionsState.currentUid = curUid;
        var curName = '当前账号';
        for (var i = 0; i < accts.length; i++) if (accts[i].uid === curUid) curName = accts[i].nickname || curName;
        var html = '<option value="" data-wbs-i18n-skip>' + esc(curName) + '</option>';
        accts.forEach(function (a) {
          if (a.uid === curUid) return;
          html += '<option data-wbs-i18n-skip value="' + escAttr(a.uid) + '">' + esc(a.nickname || '账号' + a.uid.slice(0, 4)) + '</option>';
        });
        html += '<option value="*">全部账号</option>';
        sel.innerHTML = html;
        // 恢复当前筛选：uid=undefined(当前账号,value="") / ''(全部,value="*") / 具体 uid
        sel.value = sessionsState.uid === '' ? '*' : (sessionsState.uid || '');
        updateSessFilterSummary();
        sel.addEventListener('change', function () {
          var v = sel.value;
          // 约定：空字符串=当前账号(不传 uid)，星号→传空串=全部账号
          sessionsState.uid = (v === '') ? undefined : (v === '*' ? '' : v);
          sessionsState.selected = {};
          updateSessFilterSummary();
          loadSessions();
        });
      }).catch(function () {});
    }

    // A10：体积筛选纯前端派生。daemon 一次给全量（含 totalBytes），换阈值时不再打接口 ——
    // 账号总量是**全量口径**，跟筛选无关，所以它只认 sessionsState.totalBytes。
    function sessSizeFiltered() {
      var min = Number(sessionsState.minBytes) || 0;
      var all = sessionsState.all || [];
      var query = sessionsState.query || '';
      if (!min && !query && !sessionsState.syncOnly) return all.slice();
      return all.filter(function (s) {
        if (sessionsState.syncOnly && !sessionsState.autoCopyAll && !s.autoCopySession && !s.autoCopyWorkspace) return false;
        if (min && !(typeof s.totalBytes === 'number' && s.totalBytes >= min)) return false;
        return !query || [s.custom_title || s.title || '', s.cwd || ''].some(function (text) {
          return String(text).toLowerCase().includes(query);
        });
      });
    }

    // A10：每行「时间 · 体积」。体积读不出来的行**不显示**（不写成 0 B 冒充）。
    function sessMetaText(s) {
      var text = fmtHumanTime(s.last_activity_at || s.updated_at || s.created_at);
      if (typeof s.totalBytes === 'number' && isFinite(s.totalBytes) && s.totalBytes >= 0) text += ' · ' + fmtBytes(s.totalBytes);
      return text;
    }

    // 上游 1.2.18：后台刷新（自动复制收尾 / 延迟重载）不能把用户正在勾选的列表冲掉 ——
    // 有勾选、在批量模式、有弹窗打开、或页面不可见时，一律不做静默刷新。
    function canRefreshSessions() {
      return alive && sessionsPane && sessionsPane.classList.contains('active') && !document.hidden &&
        !sessionsState.batchMode &&
        !Object.keys(sessionsState.selected || {}).some(function (id) { return sessionsState.selected[id]; }) &&
        !(sessionsState.autoCopyJob && /^(queued|running)$/.test(sessionsState.autoCopyJob.status)) &&
        !Array.from(sessionsPane.querySelectorAll('.wbs-modal-mask, .wbs-panel-modal-mask')).some(function (mask) {
          return !mask.hidden && mask.getClientRects().length > 0;
        });
    }
    function refreshSessionsSilently() {
      if (!canRefreshSessions()) return;
      return loadSessions({ silent: true });
    }
    // 搜索和体积筛选只能从当前账号、当前时间范围派生。切换范围时立即撤下旧行。
    function clearSessionResults() {
      sessionsState.all = [];
      sessionsState.list = [];
      sessionsState.totalBytes = null;
      sessionsState.selected = {};
      if (sessionsState.batchMode) {
        sessionsState.batchMode = false;
        setSessBatchBar(false);
      }
      updateSessCount();
    }
    function loadSessions(options) {
      if (!sessionsPane) return;
      var listEl = sessionsPane.querySelector('#wbs-sess-list');
      if (!listEl) return;
      var silent = !!(options && options.silent);
      if (silent && !canRefreshSessions()) return;
      // 同范围刷新保留已有行，切换范围、首次读取或重试才显示加载态。
      var url = '/api/sessions?range=' + (sessionsState.range || '7d');
      if (sessionsState.uid !== undefined) url += '&uid=' + encodeURIComponent(sessionsState.uid);
      if (silent && sessionsState.loadedScope !== url) return;
      if (sessionsState.loadedScope !== url) {
        sessionsState.loadedScope = null;
        listEl.setAttribute('aria-busy', 'true');
        listEl.innerHTML = '<div class="wbs-empty">加载中…</div>';
        clearSessionResults();
      }
      // 竞态防护：自动刷新与用户操作可能并发，旧响应不许覆盖新数据。
      var serial = sessionsState.readSerial = (sessionsState.readSerial || 0) + 1;
      // 静默刷新前记快照：数据没变就跳过重渲染，避免面板无意义地闪一下。
      var snapshot = silent ? JSON.stringify([sessionsState.all, sessionsState.totalBytes, sessionsState.autoCopy, sessionsState.autoCopyAll]) : null;
      var scroller = sessionsPane.querySelector('#wbs-sess-main-card') || listEl;
      var listScroll = silent ? scroller.scrollTop : 0;
      api(url).then(function (d) {
        if (!alive || serial !== sessionsState.readSerial) return;
        if (silent && !canRefreshSessions()) return;
        sessionsState.loadedScope = url;
        listEl.setAttribute('aria-busy', 'false');
        // 任务会话（is_playground=1）保留在列表中，由渲染层归入「任务」分组展示与操作。
        // A10：all 保留全量结果（体积筛选从它派生），totalBytes 是全量账号总量。
        var nextAll = ((d && d.sessions) || []);
        var nextTotal = (d && typeof d.totalBytes === 'number') ? d.totalBytes : null;
        var nextAutoCopy = (d && d.autoCopy) || null;
        var nextAutoCopyAll = !!(d && d.autoCopyAll);
        if (silent && snapshot === JSON.stringify([nextAll, nextTotal, nextAutoCopy, nextAutoCopyAll])) return;
        sessionsState.all = nextAll;
        sessionsState.totalBytes = nextTotal;
        sessionsState.autoCopy = nextAutoCopy;
        sessionsState.autoCopyAll = nextAutoCopyAll;
        sessionsState.list = sessSizeFiltered();
        // 静默刷新保留勾选：自动收尾重载不该把用户选中的会话清掉。
        if (!silent) sessionsState.selected = {};
        // 【BUG5 修复】不再清空 wsExpanded。切号后台同步收尾时 watchAutoCopyProgress 会自动调
        //   loadSessions()，而旧实现每次都把「任务 / 空间」分组的展开条数重置回默认 2 条 ⇒ 用户看到
        //   「一直收起又展开、连续多次」。wsExpanded 的 key 是 workspace 路径 / __TASKS__，与账号无关，
        //   保留它对任何一次刷新都更符合预期。
        // 先切换批量模式，再渲染，避免普通列表残留勾选框。
        if (!silent && sessionsState.batchMode) {
          sessionsState.batchMode = false;
          setSessBatchBar(false);
        }
        renderSessions();
        if (silent) scroller.scrollTop = listScroll;
        updateSessCount();
      }).catch(function (e) {
        if (!silent && alive && serial === sessionsState.readSerial) {
          sessionsState.loadedScope = null;
          clearSessionResults();
          listEl.setAttribute('aria-busy', 'false');
          listEl.innerHTML = '<div class="wbs-empty" role="alert"><span>会话加载失败</span>: <span data-wbs-i18n-skip>' + esc(e.message || e) + '</span><button type="button" class="wbs-sess-bbtn wbs-empty-action" data-wd-retry-sessions>重试</button></div>';
        }
      });
    }

    // 按空间分组渲染：每个空间最多显示 INIT 条 + 展开按钮（每次 +STEP）。
    function renderSessions() {
      var listEl = sessionsPane.querySelector('#wbs-sess-list');
      var countEl = sessionsPane.querySelector('#wbs-sess-count');
      if (!listEl || sessionsState.loadedScope === null) return;
      updateAutoCopyAllButton();
      if (!sessionsState.list.length) {
        if (sessionsState.syncOnly) {
          listEl.innerHTML = '<div class="wbs-empty">没有符合条件的自动同步会话<button class="wbs-sess-bbtn primary wbs-empty-action" type="button" data-wd-show-unsynced>取消只看同步</button></div>';
        } else if (sessionsState.query) {
          listEl.innerHTML = '<div class="wbs-empty">没有匹配的会话<button class="wbs-sess-bbtn primary wbs-empty-action" type="button" data-wd-clear-search>清空搜索</button></div>';
        } else if (sessionsState.uid !== undefined || sessionsState.range !== 'all' || sessionsState.minBytes > 0) {
          listEl.innerHTML = '<div class="wbs-empty">当前筛选下没有会话<button class="wbs-sess-bbtn primary wbs-empty-action" type="button" data-sess-reset-filters>清除筛选</button></div>';
        } else {
          listEl.innerHTML = '<div class="wbs-empty">还没有会话<div>在 WorkBuddy 中开始对话后会出现在这里。</div></div>';
        }
        updateSessionSummary(countEl);
        return;
      }
      function canEditAutoCopy(uid) { return sessionsState.uid !== '' && !!uid; }
      // [2026-10-02 吸纳上游 1.2.11] 行内单条同步按钮：不必进批量模式，点一下直接开目标账号弹窗。
      // ⚠️ SVG 必须内联保持自包含 —— 上游注释说明：测试 VM 会按 renderSessions 源码切片执行，
      //    闭包外的变量在切片里不可见，用外部常量会挂。
      function sessSyncButton(s) {
        return '<button class="wbs-sess-sync" type="button" data-id="' + escAttr(s.id) + '" title="同步到其他账号" aria-label="同步到其他账号">' +
          '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M16 3l4 4-4 4"/><path d="M20 7H8"/><path d="M8 21l-4-4 4-4"/><path d="M4 17h12"/></svg></button>';
      }
      function autoCopyButton(kind, key, uid, enabled, inherited) {
        if (sessionsState.autoCopyAll || !canEditAutoCopy(uid)) return '';
        var isWs = kind === 'workspace';
        var label = isWs ? '整空间自动同步' : (inherited ? '随空间同步' : '本条自动同步');
        var title;
        if (isWs) title = enabled ? '已开启整空间自动同步：本空间所有会话（含以后新增）切号前都会同步。点击关闭空间规则（不影响单独勾选的会话）' : '整空间自动同步未开启：开启后本空间所有会话（含以后新增）切号时都同步；空间内会话多会明显拖慢切号';
        else if (inherited) title = '此会话跟随所在空间的「整空间自动同步」，所以这里不能单独关闭。要按单条挑选：请先关闭空间标题右侧的「整空间自动同步」，再单独勾选需要的会话';
        else title = enabled ? '已开启本条自动同步：切号前会把这条会话同步到目标账号。点击取消' : '本条自动同步未开启：开启后仅这条会话在切号前同步到目标账号（不影响同空间其他会话）';
        return '<button class="wbs-sess-auto' + (enabled ? ' active' : '') + (inherited ? ' inherited' : '') + '" type="button" data-auto-kind="' + kind + '" data-auto-key="' + escAttr(key) + '" data-auto-uid="' + escAttr(uid) + '" aria-label="' + escAttr(title) + '" title="' + escAttr(title) + '" aria-pressed="' + (enabled ? 'true' : 'false') + '"><span class="wbs-sess-auto-label">' + label + '</span><svg class="wd-sess-link" width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none" aria-hidden="true"><path d="M10 14l4-4M7 11l-2 2a4.25 4.25 0 0 0 6 6l2-2M11 7l2-2a4.25 4.25 0 0 1 6 6l-2 2"/></svg><span class="wbs-sess-auto-switch' + (enabled ? ' on' : '') + '" aria-hidden="true"><span></span></span></button>';
      }
      var tasks = [];
      var groups = {};
      var wsOrder = [];
      sessionsState.list.forEach(function (s) {
        if (isTaskSessionRecordUI(s)) { tasks.push(s); return; }
        var cwd = s.cwd || '(未指定空间)';
        var owner = String(s.user_id || sessionsState.uid || '');
        var groupKey = owner + '::' + cwd;
        if (!groups[groupKey]) { groups[groupKey] = { cwd: cwd, uid: owner, items: [] }; wsOrder.push(groupKey); }
        groups[groupKey].items.push(s);
      });
      var total = sessionsState.list.length;
      var html = '';
      var batch = sessionsState.batchMode;
      if (tasks.length) {
        var taskKey = '__TASKS__';
        var taskShown = (sessionsState.wsExpanded[taskKey] || SESS_WS_INIT);
        var taskVis = tasks.slice(0, taskShown);
        var taskMore = tasks.length - taskVis.length;
        var taskAllChecked = tasks.every(function (s) { return sessionsState.selected[s.id]; });
        html += '<div class="wbs-sess-group wbs-sess-tasks">' +
          '<div class="wbs-sess-group-head">' +
          (batch ? '<input type="checkbox" class="wbs-ws-check" aria-label="全选任务" data-ws="__TASKS__"' + (taskAllChecked ? ' checked' : '') + '>' : '') +
          '<span class="wbs-sess-group-name" title="未选择项目的一次性任务/临时会话"><span class="wbs-sess-group-type"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 4h16v16H4zM8 12l3 3 6-6"/></svg>任务</span></span>' +
          '<span class="wbs-sess-group-count">' + tasks.length + '</span>' +
          '</div>';
        taskVis.forEach(function (s) {
          var title = s.custom_title || s.title || '(无标题)';
          var sel = sessionsState.selected[s.id] ? ' checked' : '';
          var inherited = !!s.autoCopyWorkspace;
          var marked = !!s.autoCopySession || inherited;
          html += '<div class="wbs-sess-row">' +
            (batch ? '<input type="checkbox" class="wbs-sess-check" aria-label="' + escAttr(title) + '" data-id="' + escAttr(s.id) + '"' + sel + '>' : '') +
            '<span class="wbs-sess-main"><span class="wbs-sess-title" data-wbs-i18n-skip title="' + escAttr(title) + '">' + esc(title) + '</span>' +
            '<span class="wbs-sess-meta">' + esc(sessMetaText(s)) + '</span></span>' +
            (batch ? '' : sessSyncButton(s) + autoCopyButton('session', s.id, s.user_id, marked, inherited)) +
            '</div>';
        });
        if (taskMore > 0) html += '<button class="wbs-sess-more" type="button" data-ws="__TASKS__">展开 ' + Math.min(taskMore, SESS_WS_STEP) + ' 条（剩余 ' + taskMore + '）</button>';
        html += '</div>';
      }
      wsOrder.forEach(function (groupKey) {
        var group = groups[groupKey];
        var arr = group.items;
        var shown = (sessionsState.wsExpanded[groupKey] || SESS_WS_INIT);
        var vis = arr.slice(0, shown);
        var more = arr.length - vis.length;
        var checkedAll = arr.every(function (s) { return sessionsState.selected[s.id]; });
        var workspaceMarked = arr.some(function (s) { return !!s.autoCopyWorkspace; });
        var autoWorkspace = group.cwd === '(未指定空间)' ? '' : autoCopyButton('workspace', group.cwd, group.uid, workspaceMarked, false);
        html += '<div class="wbs-sess-group">' +
          '<div class="wbs-sess-group-head">' +
          (batch ? '<input type="checkbox" class="wbs-ws-check" aria-label="' + escAttr(group.cwd) + '" data-ws="' + escAttr(groupKey) + '"' + (checkedAll ? ' checked' : '') + '>' : '') +
          '<span class="wbs-sess-group-name" title="工作目录（空间）：' + escAttr(group.cwd) + ' —— 会话记录保存在这个目录标识下"><span class="wbs-sess-group-type"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 6a2 2 0 0 1 2-2h6l2.5 3H20a2 2 0 0 1 2 2v1H2z" opacity=".55"/><path d="M2 11h20v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z"/></svg>空间</span><span data-wbs-i18n-skip>' + esc(shortWs(group.cwd)) + '</span></span>' +
          '<span class="wbs-sess-group-count">' + arr.length + '</span>' +
          (batch ? '' : autoWorkspace) +
          '</div>';
        vis.forEach(function (s) {
          var title = s.custom_title || s.title || '(无标题)';
          var sel = sessionsState.selected[s.id] ? ' checked' : '';
          var inherited = !!s.autoCopyWorkspace;
          var marked = !!s.autoCopySession || inherited;
          html += '<div class="wbs-sess-row">' +
            (batch ? '<input type="checkbox" class="wbs-sess-check" aria-label="' + escAttr(title) + '" data-id="' + escAttr(s.id) + '"' + sel + '>' : '') +
            '<span class="wbs-sess-main"><span class="wbs-sess-title" data-wbs-i18n-skip title="' + escAttr(title) + '">' + esc(title) + '</span>' +
            '<span class="wbs-sess-meta">' + esc(sessMetaText(s)) + '</span></span>' +
            (batch ? '' : sessSyncButton(s) + autoCopyButton('session', s.id, s.user_id, marked, inherited)) +
            '</div>';
        });
        if (more > 0) html += '<button class="wbs-sess-more" type="button" data-ws="' + escAttr(groupKey) + '">展开 ' + Math.min(more, SESS_WS_STEP) + ' 条（剩余 ' + more + '）</button>';
        html += '</div>';
      });
      listEl.innerHTML = html;
      updateSessionSummary(countEl);
      bindSessEvents(listEl);
    }
    function activeAutoCopyCount() {
      if (sessionsState.autoCopyAll) return sessionsState.list.length;
      return sessionsState.list.filter(function (s) {
        return !!s.autoCopySession || !!s.autoCopyWorkspace;
      }).length;
    }
    function updateSessFilterSummary() {
      var el = sessionsPane && sessionsPane.querySelector('#wbs-sess-filter-summary');
      if (!el) return;
      var sel = sessionsPane.querySelector('#wbs-sess-account-select');
      var current = '';
      if (sessionsState.uid === '') {
        current = panelText('全部账号', 'All accounts');
      } else if (sessionsState.uid) {
        var accts = sessionsState.accounts || [];
        for (var i = 0; i < accts.length; i++) {
          if (accts[i].uid === sessionsState.uid) { current = accts[i].nickname || accts[i].uid; break; }
        }
        if (!current) current = panelText('指定账号', 'Selected account');
      } else if (sel && sel.options && sel.selectedIndex >= 0 && sel.value === '') {
        var label = sel.options[sel.selectedIndex].textContent || '';
        if (label && label !== '加载中…') current = label;
      }
      if (!current) current = panelText('当前账号', 'Current account');
      var ranges = {
        today: panelText('今天', 'Today'),
        '7d': panelText('近 7 天', 'Last 7 days'),
        '30d': panelText('近 30 天', 'Last 30 days'),
        all: panelText('全部时间', 'All time')
      };
      var parts = [current, ranges[sessionsState.range || 'all'] || ranges.all];
      if (Number(sessionsState.minBytes) > 0) parts.push('≥ ' + fmtBytes(sessionsState.minBytes));
      el.textContent = parts.join(' · ');
      el.parentNode.title = el.textContent;
      el.parentNode.classList.toggle('is-filtered', sessionsState.range !== 'all' || sessionsState.minBytes > 0);
      sessionsPane.querySelectorAll('.wbs-sess-seg-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.classList.contains('active'))); });
    }
    function updateSessionSummary(countEl) {
      updateSessFilterSummary();
      if (!countEl) return;
      var transfer = sessionsPane.querySelector('.wd-transfer');
      if (transfer) transfer.hidden = sessionsState.batchMode || sessionsState.loadedScope === null;
      if (sessionsState.loadedScope === null) { countEl.textContent = ''; return; }
      // A10：账号总量是**全量口径**（含被时间/体积筛选挡掉的会话）⇒ 单独一段并显式标注，
      // 免得用户在筛选视图里把它误读成「当前列表的体积」。读不出来就不显示（不拿 0 冒充）。
      var sessTotalBytes = sessionsState.totalBytes;
      var countMarkup = '<span class="wbs-sess-summary-tag">共 ' + sessionsState.list.length + ' 个会话</span>' +
        ((typeof sessTotalBytes === 'number' && isFinite(sessTotalBytes) && sessTotalBytes > 0)
          ? '<span class="wbs-sess-summary-tag" title="账号全部会话的总体积（不受筛选影响）">账号总量 ' + fmtBytes(sessTotalBytes) + '</span>' : '') +
        '<button type="button" class="wbs-sess-summary-tag wbs-sess-summary-auto" aria-pressed="' + !!sessionsState.syncOnly + '" title="只看当前列表中切号时自动同步的会话"><span>只看同步</span> ' + activeAutoCopyCount() + '</button>';
      if (countEl.__markup !== countMarkup || !countEl.firstChild) {
        countEl.__markup = countMarkup;
        countEl.innerHTML = countMarkup;
      }
      updateSessionGuideBar();
    }
    function updateAutoCopyAllButton() {
      if (!sessionsPane) return;
      var button = sessionsPane.querySelector('#wbs-sess-auto-all');
      if (!button) return;
      var enabled = !!sessionsState.autoCopyAll;
      button.classList.toggle('active', enabled);
      button.setAttribute('aria-checked', enabled ? 'true' : 'false');
      button.setAttribute('aria-label', enabled ? '切号同步全部会话已开启，点击关闭' : '切号同步全部会话已关闭，点击开启');
    }
    function toggleAutoCopyAll(enabled) {
      var button = sessionsPane && sessionsPane.querySelector('#wbs-sess-auto-all');
      if (!button || button.disabled) return;
      var previous = !!sessionsState.autoCopyAll;
      sessionsState.autoCopyAll = !!enabled;
      button.disabled = true;
      if (sessionsState.syncOnly) sessionsState.list = sessSizeFiltered();
      renderSessions();
      api('/api/sessions/auto-copy-all', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ enabled: !!enabled }),
      }).then(function (response) {
        sessionsState.autoCopyAll = !!(response && response.autoCopyAll);
        button.disabled = false;
        if (sessionsState.syncOnly) sessionsState.list = sessSizeFiltered();
        renderSessions();
        toast(sessionsState.autoCopyAll ? '已开启切号同步全部会话：每次切号前会先同步全部会话，会话多会较慢' : '已关闭全部同步：切号时按下方空间或单条开关执行', false, root);
      }).catch(function (e) {
        sessionsState.autoCopyAll = previous;
        button.disabled = false;
        if (sessionsState.syncOnly) sessionsState.list = sessSizeFiltered();
        renderSessions();
        toast('切号同步全部会话设置失败: ' + (e.message || e), true, root);
      });
    }
    function autoCopyRuleCounts() {
      var ac = sessionsState.autoCopy || {};
      return {
        workspaces: Array.isArray(ac.workspaces) ? ac.workspaces.slice() : [],
        sessionIds: Array.isArray(ac.sessionIds) ? ac.sessionIds.slice() : [],
      };
    }
    function updateSessionGuideBar() {
      if (!sessionsPane) return;
      var box = sessionsPane.querySelector('#wbs-sess-autocopy-guide');
      var modeEl = sessionsPane.querySelector('#wbs-sess-guide-mode');
      var briefEl = sessionsPane.querySelector('#wbs-sess-guide-brief');
      var bodyEl = sessionsPane.querySelector('#wbs-sess-guide-body');
      if (!box || !modeEl || !briefEl || !bodyEl) return;
      var counts = autoCopyRuleCounts();
      var wsN = counts.workspaces.length, sN = counts.sessionIds.length;
      var modeOut, briefOut, modeKey;
      if (sessionsState.autoCopyAll) {
        modeKey = 'all';
        modeOut = panelText('切号时同步全部会话', 'Sync all on switch');
        briefOut = panelText('总开关已接管空间和单条规则，新增会话也会复制。', 'Includes new sessions. Individual rules are paused.');
      } else if (sessionsState.uid === '') {
        modeKey = 'combined';
        modeOut = panelText('查看全部账号', 'All accounts');
        briefOut = panelText('选择一个账号，即可查看和调整它的同步规则。', 'Choose one account to review its sync rules.');
      } else if (wsN) {
        modeKey = 'workspace';
        modeOut = panelText(sN ? '按空间和单条同步' : '按空间同步', sN ? 'Spaces & sessions' : 'Whole spaces');
        briefOut = panelText(wsN + ' 个空间' + (sN ? ' · ' + sN + ' 条指定会话' : '') + '，空间内新会话也会同步。', wsN + (wsN === 1 ? ' space' : ' spaces') + (sN ? ' · ' + sN + (sN === 1 ? ' selected session' : ' selected sessions') : '') + '. Includes new sessions in these spaces.');
      } else if (sN) {
        modeKey = 'session';
        modeOut = panelText('仅单条同步', 'Selected sessions only');
        briefOut = panelText('切号时只复制 ' + sN + ' 条指定会话及其产物。', 'Copies ' + sN + (sN === 1 ? ' selected session and its files.' : ' selected sessions and their files.'));
      } else {
        modeKey = 'manual';
        modeOut = panelText('未开启自动同步', 'Auto-sync off');
        briefOut = panelText('切号时不复制文件，需要时可手动同步。', 'No files copied on switch. Sync manually when needed.');
      }
      sessionsPane.dataset.guideLang = WBS_LANGUAGE;
      if (modeEl.textContent !== modeOut) modeEl.textContent = modeOut;
      if (briefEl.textContent !== briefOut) briefEl.textContent = briefOut;
      if (box.getAttribute('data-mode') !== modeKey) box.setAttribute('data-mode', modeKey);
      var canDropWs = sessionsState.uid !== '' && wsN > 0;
      var canClearAll = sessionsState.uid !== '' && (!!sessionsState.autoCopyAll || wsN > 0 || sN > 0);
      var sig = [WBS_LANGUAGE, modeKey, wsN, sN, canDropWs, canClearAll, sessionsState.uid || ''].join('|');
      if (bodyEl.getAttribute('data-sig') === sig) return;
      var openTopics = Array.from(bodyEl.querySelectorAll('.wbs-sess-guide-sec'), function (topic) { return topic.open; });
      bodyEl.setAttribute('data-sig', sig);
      bodyEl.innerHTML = '<details class="wbs-sess-guide-sec"><summary class="wbs-sess-guide-h">1. 会复制哪些文件到目标账号</summary>' +
        '<p>每条命中的会话会复制：聊天正文（projects/…/&lt;会话id&gt;.jsonl 及同名目录）、任务数据、文件历史、变更记录与产物索引，以及最占地方的「会话产物目录」（workspace/sessions/&lt;id&gt;/ 下的图片、附件、修改备份等，单会话可达数百 MB、数万文件）。</p>' +
        '<p>副本以新会话 id 落到目标账号名下，并归在同一个空间（cwd 目录标签）下显示。不会把你的项目源码文件夹整个复制过去，但对话产生的改动文件和产物会复制；切号前只等这些会话的正文阶段复制完，产物目录在切号后继续后台搬运。</p></details>' +
        '<details class="wbs-sess-guide-sec"><summary class="wbs-sess-guide-h">2. 多账号臃肿与磁盘占用（不只是变慢）</summary>' +
        '<p>自动同步是让同一份会话在多个账号下各存一份副本，源账号那份仍在。默认开启的硬链接去重能让「冻结超 5 分钟且不在修改备份目录里的产物文件」共用同一份物理字节（同卷支持时），所以磁盘不会简单按账号数翻倍。</p>' +
        '<p>但消息正文、任务/文件历史记录、刚写入未满 5 分钟的新产物、修改备份目录都会实打实多写一份。账号和规则越多，独立文件数、副本行数就越多，磁盘膨胀、列表变长、扫描变重会一起来；后台产物还没搬完时再切号，还可能被「已有会话同步在进行」挡住。</p></details>' +
        '<details class="wbs-sess-guide-sec"><summary class="wbs-sess-guide-h">3. 最容易踩的两个坑：分叉覆盖、删除范围</summary>' +
        '<p>两边各自聊会分叉：切到 B 号把副本继续聊了，A 号原会话也在更新。冲突弹窗里若勾「以源账号为准强制覆盖」，会丢掉目标账号那一侧新聊的内容，不要随手勾。</p>' +
        '<p>删除有主从之分：在主账号删会级联删除其它账号的同源副本；在非主账号删只删这一份，且会先登记「本地删除抑制」，自动同步不会再把它复制回来（手动重开该会话的单条规则会清除抑制）。</p></details>' +
        '<details class="wbs-sess-guide-sec"><summary class="wbs-sess-guide-h">4. 按场景怎么选（直接建议）</summary>' +
        '<p>临时去另一个号接着干手上的事（多数情况推荐）：只给正在推进的几条会话开「本条自动同步」（1–5 条最划算），或直接切号后用行内「同步」手动带这一条，别为了省事开整空间。</p>' +
        '<p>固定双号长期共用一个干净项目：只有确实需要该项目下所有新旧会话都双号可见，才开「整空间自动同步」；旧会话多的空间改用单条勾选更可控。</p>' +
        '<p>只想换号跑别的任务、不需要旧会话：全部关闭自动同步（不预复制、不产副本，切号最快）。已经觉得臃肿或正在分叉：先关冗余空间规则，去「空间」页看各账号真实占用、选定主副本保留；分叉冲突先备份再定方向，别强覆盖。</p></details>' +
        '<p class="wbs-sess-guide-note">规则取并集：命中顶部总开关、空间规则或单条规则任一即同步；归档会话不参与。以上开关只控制切号时自动带哪些，本身不删源会话。</p>' +
        '<div class="wbs-sess-guide-actions">' +
          '<button type="button" class="wbs-sess-bbtn" data-guide-act="dedupe-links">' + (WBS_LANGUAGE === 'en' ? 'Reclaim duplicate file space' : '回收已复制产物的重复空间') + '</button>' +
          (canDropWs ? '<button type="button" class="wbs-sess-bbtn" data-guide-act="drop-workspaces">' + (WBS_LANGUAGE === 'en' ? 'Close ' + wsN + ' space rule(s) (keep selected)' : '关闭 ' + wsN + ' 个空间规则（保留单条勾选）') + '</button>' : '') +
          (canClearAll ? '<button type="button" class="wbs-sess-bbtn" data-guide-act="clear-all">关闭全部自动同步（切号最快）</button>' : '') +
          '<button type="button" class="wbs-sess-bbtn" data-guide-act="open-spaces">去「空间」页看各账号占用</button>' +
        '</div>';
      bodyEl.querySelectorAll('.wbs-sess-guide-sec').forEach(function (topic, i) { topic.open = !!openTopics[i]; });
      applyI18n(bodyEl);
    }
    function runAutoCopySeq(list, worker) {
      return list.reduce(function (p, item) { return p.then(function () { return worker(item); }); }, Promise.resolve());
    }
    function openAutoCopyGuideConfirm(title, bodyHtml, okText, onOk) {
      var titleEl = sessionsPane.querySelector('#wbs-sess-modal-title');
      var body = sessionsPane.querySelector('#wbs-sess-modal-body');
      var okBtn = sessionsPane.querySelector('#wbs-sess-modal-ok');
      var cancelBtn = sessionsPane.querySelector('#wbs-sess-modal-cancel');
      if (!titleEl || !body || !okBtn || !cancelBtn) return;
      var current = showSessModal(true);
      if (!current) return;
      titleEl.textContent = title;
      body.innerHTML = bodyHtml;
      okBtn.textContent = okText;
      okBtn.disabled = false;
      cancelBtn.disabled = false;
      setDecisionTone(body.closest('.wbs-modal-mask'), false);
      applyI18n(body.parentElement);
      var busy = false;
      okBtn.onclick = function () {
        if (busy || !current()) return;
        busy = true;
        okBtn.disabled = true;
        cancelBtn.disabled = true;
        Promise.resolve().then(onOk).then(function () {
          if (current()) showSessModal(false);
        }).catch(function (err) {
          busy = false;
          okBtn.disabled = false;
          cancelBtn.disabled = false;
          toast('操作未完成：' + ((err && err.message) || err), true, root);
        });
      };
    }
    function bindSessionAutoCopyGuide() {
      var box = sessionsPane && sessionsPane.querySelector('#wbs-sess-autocopy-guide');
      if (!box || box.__bound) return;
      box.__bound = true;
      box.addEventListener('click', function (e) {
        var btn = e.target.closest && e.target.closest('button[data-guide-act]');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        var act = btn.getAttribute('data-guide-act');
        if (act === 'open-spaces') { if (typeof switchTab === 'function') switchTab('spaces'); return; }
        if (act === 'dedupe-links') {
          api('/api/sessions/dedupe-workspace-links', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ dryRun: true, includeList: true }) })
            .then(function (r) {
              if (!r || !r.ok) throw new Error((r && r.error) || '读取预览失败');
              var mb = (r.linkedBytes / 1048576).toFixed(1);
              var listHtml = '';
              var allRows = Array.isArray(r.list) ? r.list : [];
              var shownRows = allRows.slice(0, 120);
              if (shownRows.length) {
                var items = shownRows.map(function (row) {
                  return '<li><span>' + esc(row.rel) + '</span><em>' + esc(fmtBytes(row.size)) + '</em></li>';
                }).join('');
                listHtml = '<details class="wbs-sess-guide-sec wbs-dedupe-files"><summary><span>待处理清单</span>（' +
                  allRows.length + ' 个' + (r.listTruncated ? '，仅返回前 ' + allRows.length + ' 个' : '') + '）</summary>' +
                  '<ul class="wbs-dedupe-list">' + items + '</ul>' +
                  '<div class="wbs-dedupe-foot">' +
                  (allRows.length > shownRows.length ? '<span><span>仅展示前</span> ' + shownRows.length + ' 条</span>' : '<span></span>') +
                  '<button type="button" class="wbs-sess-bbtn" data-wd-dedupe-export>导出完整清单 CSV</button></div></details>';
              }
              openAutoCopyGuideConfirm(
                '回收已复制产物的重复空间？',
                '<p>已找到 <b>' + r.matched + '</b> 个历史重复产物文件，可节省约 <b>' + mb + ' MB</b>。</p>' +
                (r.truncated ? '<p>本次扫描已达单次上限，可再次点击继续回收后续文件。</p>' : '') +
                '<p>只处理冻结超过 5 分钟、同卷且内容完全一致的文件；<strong>不删除任何会话或正文，不改动数据库</strong>。这些文件会改为共用同一份物理数据，之后请勿单独改写某一侧的旧产物。</p>' +
                listHtml,
                '开始回收',
                function () {
                  return api('/api/sessions/dedupe-workspace-links', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ dryRun: false }) })
                    .then(function (done) {
                      if (!done || !done.ok) throw new Error((done && done.error) || '回收失败');
                      toast('已回收 ' + done.linked + ' 个重复文件，节省约 ' + (done.linkedBytes / 1048576).toFixed(1) + ' MB' +
                        (done.truncated ? '；可再次点击继续回收' : ''), false, root);
                    });
                }
              );
              var exportBtn = sessionsPane.querySelector('#wbs-sess-modal-body [data-wd-dedupe-export]');
              if (exportBtn && allRows.length) {
                exportBtn.addEventListener('click', function () {
                  var lines = ['序号,相对路径,大小(B),保留源文件,替换为硬链接的目标文件'];
                  allRows.forEach(function (row, i) {
                    lines.push([i + 1, row.rel, row.size, row.srcPath, row.dstPath].map(function (v) {
                      return '"' + String(v).replace(/"/g, '""') + '"';
                    }).join(','));
                  });
                  var blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
                  var a = document.createElement('a');
                  a.href = URL.createObjectURL(blob);
                  a.download = 'workdaddy-dedupe-list.csv';
                  a.click();
                  setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
                });
              }
            })
            .catch(function (e) { toast('回收预览失败：' + (e && e.message || e), true, root); });
          return;
        }
        var counts = autoCopyRuleCounts();
        if (act === 'drop-workspaces') {
          if (!counts.workspaces.length) return;
          openAutoCopyGuideConfirm(
            '关闭全部空间级规则？',
            '<p>将关闭当前的 <b>' + counts.workspaces.length + '</b> 个「整空间自动同步」规则，保留你单独勾选的单条会话规则。</p><p>这<strong>不会删除任何会话</strong>，也不会取消单独勾选的会话。关闭后，空间里没被单独勾选的会话切号时不再自动带过去，切号等待会明显缩短。</p>',
            '关闭空间规则',
            function () {
              var lastRules = null;
              return runAutoCopySeq(counts.workspaces, function (cwd) {
                return api('/api/sessions/auto-copy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: sessionsState.uid, kind: 'workspace', key: cwd, enabled: false }) }).then(function (r) { if (r && r.rules) lastRules = r.rules; });
              }).then(function () {
                if (lastRules) sessionsState.autoCopy = lastRules;
                loadSessions(true);
                toast('已关闭全部空间规则，仅保留单独勾选的会话（切号更快）', false, root);
              });
            }
          );
          return;
        }
        if (act === 'clear-all') {
          openAutoCopyGuideConfirm(
            '关闭全部自动同步？',
            '<p>将关闭顶部「切号同步全部会话」以及所有空间和单条自动同步规则，切换账号变为<strong>直接切换、不预先复制会话</strong>（最快）。</p><p><strong>不会删除任何已有会话</strong>。切到目标账号后如需要某条旧会话，可点会话行右侧的「同步」按钮手动复制过去。</p>',
            '关闭全部自动同步',
            function () {
              var seqP = sessionsState.autoCopyAll
                ? api('/api/sessions/auto-copy-all', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ enabled: false }) }).then(function (r) { sessionsState.autoCopyAll = !!(r && r.autoCopyAll); updateAutoCopyAllButton(); })
                : Promise.resolve();
              return seqP.then(function () {
                return runAutoCopySeq(counts.workspaces, function (cwd) {
                  return api('/api/sessions/auto-copy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: sessionsState.uid, kind: 'workspace', key: cwd, enabled: false }) });
                });
              }).then(function () {
                return runAutoCopySeq(counts.sessionIds, function (sid) {
                  return api('/api/sessions/auto-copy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: sessionsState.uid, kind: 'session', key: sid, enabled: false }) });
                });
              }).then(function () {
                sessionsState.autoCopy = { sessionIds: [], workspaces: [] };
                loadSessions(true);
                toast('已关闭全部自动同步：切号将直接进行，需要旧会话可手动同步', false, root);
              });
            }
          );
        }
      });
    }
    function shortWs(w) {
      var parts = String(w || '').replace(/\\/g, '/').split('/').filter(Boolean);
      return parts.length >= 2 ? parts.slice(-2).join('/') : w;
    }
    // 会话列表内事件委托
    function bindSessEvents(listEl) {
      listEl.onclick = function (e) {
        var t = e.target;
        // [2026-10-02 吸纳上游 1.2.11] 行内同步按钮：优先级**高于**自动同步开关
        // （两者在 DOM 里相邻，不先拦会把点同步当成点开关）
        var syncBtn = t.closest ? t.closest('.wbs-sess-sync') : null;
        if (syncBtn) {
          e.preventDefault();
          e.stopPropagation();
          openCopyModal([syncBtn.getAttribute('data-id')]);
          return;
        }
        var autoBtn = t.closest ? t.closest('.wbs-sess-auto') : null;
        if (autoBtn) {
          e.preventDefault();
          e.stopPropagation();
          if (autoBtn.classList.contains('inherited')) {
            toast('这条会话随所在空间整批同步，需先关闭空间标题右侧的「整空间自动同步」才能单独挑选', false, root, 'info');
            return;
          }
          if (autoBtn.disabled) return;
          toggleAutoCopyRule(autoBtn.getAttribute('data-auto-kind'), autoBtn.getAttribute('data-auto-key'), autoBtn.getAttribute('data-auto-uid'), autoBtn.getAttribute('aria-pressed') !== 'true');
          return;
        }
        // 空间/任务勾选
        var wsCheck = t.closest ? t.closest('.wbs-ws-check') : null;
        if (wsCheck) {
          var w = wsCheck.getAttribute('data-ws');
          var arr = sessionsState.list.filter(function (s) {
            if (w === '__TASKS__') return isTaskSessionRecordUI(s);
            return String(s.user_id || sessionsState.uid || '') + '::' + (s.cwd || '(未指定空间)') === w;
          });
          var on = wsCheck.checked;
          arr.forEach(function (s) { sessionsState.selected[s.id] = on; });
          renderSessions();
          updateSessCount(); // 组头全选后同步刷新计数与「复制/删除」按钮显隐
          return;
        }
        // 展开按钮
        var more = t.closest ? t.closest('.wbs-sess-more') : null;
        if (more) {
          var w2 = more.getAttribute('data-ws');
          sessionsState.wsExpanded[w2] = (sessionsState.wsExpanded[w2] || SESS_WS_INIT) + SESS_WS_STEP;
          renderSessions();
          return;
        }
        // 单条勾选
        var check = t.closest ? t.closest('.wbs-sess-check') : null;
        if (check) {
          sessionsState.selected[check.getAttribute('data-id')] = check.checked;
          updateSessCount();
        }
      };
      listEl.querySelectorAll('.wbs-sess-check').forEach(function (c) {
        c.addEventListener('change', function () {
          sessionsState.selected[this.getAttribute('data-id')] = this.checked;
          updateSessCount();
        });
      });
    }
    function toggleAutoCopyRule(kind, key, uid, enabled) {
      if (!kind || !key || !uid) return;
      var listEl = sessionsPane.querySelector('#wbs-sess-list');
      // 空间规则同时覆盖被关键词、体积或同步筛选暂时隐藏的行。只回滚本次修改的字段。
      var scopeRows = sessionsState.all;
      var changes = [];
      var field = kind === 'workspace' ? 'autoCopyWorkspace' : 'autoCopySession';
      var changedKey = kind === 'workspace' ? canonicalWorkspaceUI(key) : String(key);
      sessionsState.all.forEach(function (s) {
        if (kind === 'session' ? String(s.id) !== changedKey || String(s.user_id || '') !== String(uid) : canonicalWorkspaceUI(s.cwd) !== changedKey) return;
        changes.push({ row: s, before: s[field] });
        s[field] = enabled;
      });
      updateAutoCopyButtons(listEl);
      api('/api/sessions/auto-copy', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ uid: uid, kind: kind, key: key, enabled: enabled }),
      }).then(function (response) {
        if (sessionsState.all !== scopeRows) return;
        if (response && response.rules) sessionsState.autoCopy = response.rules;
        toast(kind === 'workspace'
          ? (enabled ? '已开启整空间自动同步：切号前会同步该空间全部会话' : '已关闭该空间的整空间自动同步（单独勾选的会话不受影响）')
          : (enabled ? '已开启本条自动同步：切号时带上这条会话' : '已关闭本条自动同步'), false, root);
        if (sessionsState.syncOnly) {
          sessionsState.list = sessSizeFiltered();
          renderSessions();
        }
        updateSessCount();
      }).catch(function (e) {
        if (sessionsState.all !== scopeRows) return;
        changes.forEach(function (change) { change.row[field] = change.before; });
        if (sessionsState.syncOnly) {
          sessionsState.list = sessSizeFiltered();
          renderSessions();
        } else updateAutoCopyButtons(listEl);
        updateSessCount();
        toast('自动同步规则保存失败: ' + (e.message || e), true, root);
      });
    }
    function updateAutoCopyButtons(listEl) {
      if (!listEl) return;
      listEl.querySelectorAll('.wbs-sess-auto').forEach(function (button) {
        var kind = button.getAttribute('data-auto-kind');
        var key = button.getAttribute('data-auto-key') || '';
        var uid = button.getAttribute('data-auto-uid') || '';
        var state = false;
        var inherited = false;
        if (kind === 'workspace') {
          state = sessionsState.list.some(function (s) { return canonicalWorkspaceUI(s.cwd) === canonicalWorkspaceUI(key) && !!s.autoCopyWorkspace; });
        } else {
          var session = sessionsState.list.find(function (s) { return String(s.id) === String(key) && String(s.user_id || '') === String(uid); });
          if (session) {
            inherited = !!session.autoCopyWorkspace;
            state = !!session.autoCopySession || inherited;
          }
        }
        var isWs = kind === 'workspace';
        var label = isWs ? '整空间自动同步' : (inherited ? '随空间同步' : '本条自动同步');
        var title;
        if (isWs) title = state ? '已开启整空间自动同步：本空间所有会话（含以后新增）切号前都会同步。点击关闭空间规则（不影响单独勾选的会话）' : '整空间自动同步未开启：开启后本空间所有会话（含以后新增）切号时都同步；空间内会话多会明显拖慢切号';
        else if (inherited) title = '此会话跟随所在空间的「整空间自动同步」，所以这里不能单独关闭。要按单条挑选：请先关闭空间标题右侧的「整空间自动同步」，再单独勾选需要的会话';
        else title = state ? '已开启本条自动同步：切号前会把这条会话同步到目标账号。点击取消' : '本条自动同步未开启：开启后仅这条会话在切号前同步到目标账号（不影响同空间其他会话）';
        button.classList.toggle('active', state);
        button.classList.toggle('inherited', inherited);
        button.disabled = false;
        button.setAttribute('aria-pressed', state ? 'true' : 'false');
        button.setAttribute('aria-label', title);
        button.setAttribute('aria-nkega', title);
        button.setAttribute('title', title);
        var labelEl = button.querySelector('.wbs-sess-auto-label');
        if (labelEl && labelEl.textContent !== label) labelEl.textContent = label;
        var knob = button.querySelector('.wbs-sess-auto-switch');
        if (knob) knob.classList.toggle('on', state);
      });
    }
    function updateSessCount() {
      var n = sessionsState.list.filter(function (s) { return sessionsState.selected[s.id]; }).length;
      var countEl = sessionsPane.querySelector('#wbs-sess-count');
      updateSessionSummary(countEl);
      // 批量模式下「已选 N」显示在批量操作行内（模型页同款排版）
      var bc = sessionsPane.querySelector('#wbs-sess-batch-count');
      if (bc) bc.textContent = '已选 ' + n;
      // 未选中会话时隐藏「复制/删除」按钮（仅批量模式可见）
      var cp = sessionsPane.querySelector('#wbs-sess-copy');
      var ex = sessionsPane.querySelector('#wbs-sess-export');
      var dl = sessionsPane.querySelector('#wbs-sess-delete');
      var da = sessionsPane.querySelector('#wbs-sess-delete-all');
      if (cp) cp.style.display = n ? '' : 'none';
      if (ex) ex.style.display = n ? '' : 'none';
      if (dl) dl.style.display = n ? '' : 'none';
      if (da) da.style.display = n ? '' : 'none';
      syncCheckAllBtn();
    }
    // 全选按钮：根据当前是否全选切换图标（勾选框 空/勾选 两种状态）与文案
    function syncCheckAllBtn() {
      if (!sessionsPane) return;
      var btn = sessionsPane.querySelector('#wbs-sess-check-all');
      if (!btn) return;
      var selectable = sessionsState.list.slice();
      var allSel = selectable.length > 0 && selectable.every(function (s) { return sessionsState.selected[s.id]; });
      btn.textContent = allSel ? '取消全选' : '全选';
    }
    // 人性化时间：刚刚 / x 分钟前 / x 小时前 / 昨天 / x 天前 / 日期
    function fmtHumanTime(ts) {
      if (!ts) return '-';
      var n = Number(ts);
      if (isNaN(n)) return String(ts);
      var ms = n < 1e12 ? n * 1000 : n;
      var diff = Date.now() - ms;
      var min = 60 * 1000, hour = 60 * min, day = 24 * hour;
      if (diff < min) return '刚刚';
      if (diff < hour) return Math.floor(diff / min) + ' 分钟前';
      if (diff < day) return Math.floor(diff / hour) + ' 小时前';
      if (diff < 2 * day) return '昨天';
      if (diff < 30 * day) return Math.floor(diff / day) + ' 天前';
      var d = new Date(ms);
      var p = function (x) { return String(x).padStart(2, '0'); };
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
    }

    // 事件绑定（元素在 buildSessionsPane 之后才存在）
    // 批量模式工具栏切换：开启时隐藏「批量操作/count/刷新」并在同一行显示批量操作按钮；
    // 关闭时恢复。批量按钮行与筛选行共用 toolbar，不再另起一行。
    function setSessBatchBar(on) {
      var bar = sessionsPane.querySelector('#wbs-sess-batchbar');
      var bb = sessionsPane.querySelector('#wbs-sess-batch');
      var importBtn = sessionsPane.querySelector('#wbs-sess-import');
      var autoCopyAllBtn = sessionsPane.querySelector('#wbs-sess-auto-all');
      var cnt = sessionsPane.querySelector('#wbs-sess-count');
      var tools = sessionsPane.querySelector('.wbs-sess-tools');
      if (bb) { bb.style.display = on ? 'none' : ''; bb.classList.toggle('active', on); }
      if (importBtn) importBtn.style.display = on ? 'none' : '';
      if (tools) tools.style.display = on ? 'none' : '';
      var actions = sessionsPane.querySelector('.wbs-sess-toolbar-actions');
      if (actions) actions.hidden = on;
      var syncNowBtn = sessionsPane.querySelector('#wbs-sess-sync-now');
      if (syncNowBtn) syncNowBtn.style.display = on ? 'none' : '';
      if (autoCopyAllBtn) autoCopyAllBtn.style.display = on ? 'none' : '';
      if (cnt) cnt.style.display = on ? 'none' : '';
      if (bar) bar.style.display = on ? 'flex' : 'none';
    }

    function wireSessionsPane() {
      var query = sessionsPane.querySelector('#wd-session-query');
      var count = sessionsPane.querySelector('#wbs-sess-count');
      function setSyncFilter(on) {
        sessionsState.syncOnly = on;
        sessionsState.selected = {};
        sessionsState.list = sessSizeFiltered();
        renderSessions();
        var button = count.querySelector('.wbs-sess-summary-auto');
        if (button) button.focus({ preventScroll: true });
      }
      count.addEventListener('click', function (e) {
        if (e.target.closest('.wbs-sess-summary-auto')) setSyncFilter(!sessionsState.syncOnly);
      });
      function filterSessions() {
        var value = query.value.trim().toLowerCase();
        if (value === (sessionsState.query || '')) return;
        sessionsState.query = value;
        sessionsState.selected = {};
        sessionsState.list = sessSizeFiltered();
        renderSessions();
        updateSessCount();
      }
      query.addEventListener('input', function (event) { if (!event.isComposing) filterSessions(); });
      query.addEventListener('compositionend', filterSessions);
      query.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && query.value && !event.isComposing) {
          event.preventDefault(); event.stopPropagation(); query.value = ''; filterSessions();
        }
      });
      var exportCard = sessionsPane.querySelector('#wbs-sess-export-progress');
      if (exportCard) {
        exportCard.querySelector('[data-export-cancel]').addEventListener('click', function () {
          var job = sessionsState.exportJob;
          if (!job || !job.running) return;
          api('/api/sessions/export/cancel', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: job.id }) })
            .then(function (result) { renderSessionExport(result.job); pollSessionExport(job.id); })
            .catch(function (error) { toast(error.message, true, root); });
        });
        exportCard.querySelector('[data-export-open]').addEventListener('click', function () {
          var job = sessionsState.exportJob;
          if (!job || job.status !== 'completed') return;
          api('/api/sessions/export/open', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: job.id }) })
            .catch(function (error) { toast(error.message, true, root); });
        });
        exportCard.querySelector('[data-export-retry]').addEventListener('click', function () {
          exportCard.hidden = true;
          pollSessionExport(sessionsState.exportRetryId || undefined);
        });
        exportCard.querySelector('[data-export-abandon]').addEventListener('click', function () {
          if (sessionsState.exportPollTimer) {
            clearTimeout(sessionsState.exportPollTimer);
            sessionsState.exportPollTimer = null;
          }
          sessionsState.exportJob = null;
          exportCard.hidden = true;
          var button = sessionsPane.querySelector('#wbs-sess-export');
          if (button) button.disabled = false;
        });
      }
      var autoCopyAllBtn = sessionsPane.querySelector('#wbs-sess-auto-all');
      if (autoCopyAllBtn) {
        autoCopyAllBtn.addEventListener('click', function () {
          toggleAutoCopyAll(autoCopyAllBtn.getAttribute('aria-checked') !== 'true');
        });
      }
      // 立即同步：不切号，把当前账号已开启自动复制的会话同步到指定账号。
      var syncNowBtn = sessionsPane.querySelector('#wbs-sess-sync-now');
      if (syncNowBtn) {
        syncNowBtn.addEventListener('click', function () { openSyncNowModal(); });
      }
      bindSessionAutoCopyGuide();
      updateSessionGuideBar();
      // 暂停 / 继续同步：按钮在进度条内。动作由 renderAutoCopyProgress 写进 data-ac-action，
      // 跑动中=暂停、已暂停=继续。stopPropagation 防止冒泡到面板其它点击处理。
      var acProgBtn = sessionsPane.querySelector('#wbs-sess-progress-btn');
      if (acProgBtn) {
        acProgBtn.addEventListener('click', function (e) {
          if (e && e.stopPropagation) e.stopPropagation();
          var action = acProgBtn.dataset.acAction;
          if (action === 'pause') pauseAutoCopy();
          else if (action === 'resume') resumeAutoCopy();
          else if (action === 'conflict') openAutoCopyConflictModal();
        });
      }
      // 时间 Segment 组件
      var rangeSeg = sessionsPane.querySelector('#wbs-sess-range-seg');
      if (rangeSeg) {
        rangeSeg.addEventListener('click', function (e) {
          var b = e.target.closest ? e.target.closest('.wbs-sess-seg-btn') : null;
          if (!b) return;
          rangeSeg.querySelectorAll('.wbs-sess-seg-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
          sessionsState.range = b.getAttribute('data-range');
          sessionsState.selected = {};
          sessionsState.wsExpanded = {};
          updateSessFilterSummary();
          loadSessions();
        });
      }
      // 体积 Segment 组件（A10）：纯前端重新派生，不重新取数。
      var sizeSeg = sessionsPane.querySelector('#wbs-sess-size-seg');
      if (sizeSeg) {
        sizeSeg.addEventListener('click', function (e) {
          var b = e.target.closest ? e.target.closest('.wbs-sess-seg-btn') : null;
          if (!b) return;
          sizeSeg.querySelectorAll('.wbs-sess-seg-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
          sessionsState.minBytes = Number(b.getAttribute('data-size')) || 0;
          sessionsState.selected = {};
          sessionsState.wsExpanded = {};
          sessionsState.list = sessSizeFiltered();
          updateSessFilterSummary();
          renderSessions();
          updateSessCount();
        });
      }
      // 空态「清除筛选」：复位全部筛选并把焦点移到账号下拉（loadSessions 会重建列表、销毁按钮）
      var sessListEl = sessionsPane.querySelector('#wbs-sess-list');
      if (sessListEl) {
        sessListEl.addEventListener('click', function (e) {
          if (e.target.closest && e.target.closest('[data-wd-retry-sessions]')) {
            query.focus(); loadSessions(); return;
          }
          if (e.target.closest && e.target.closest('[data-wd-show-unsynced]')) { setSyncFilter(false); return; }
          if (e.target.closest && e.target.closest('[data-wd-clear-search]')) {
            query.value = ''; filterSessions(); query.focus(); return;
          }
          var resetBtn = e.target && e.target.closest ? e.target.closest('[data-sess-reset-filters]') : null;
          if (!resetBtn) return;
          sessionsState.uid = undefined;
          sessionsState.range = 'all';
          sessionsState.minBytes = 0;
          sessionsState.syncOnly = false;
          sessionsState.selected = {};
          sessionsState.wsExpanded = {};
          var accountSel = sessionsPane.querySelector('#wbs-sess-account-select');
          if (accountSel) accountSel.value = '';
          var rangeSegEl = sessionsPane.querySelector('#wbs-sess-range-seg');
          if (rangeSegEl) rangeSegEl.querySelectorAll('.wbs-sess-seg-btn').forEach(function (b) {
            b.classList.toggle('active', b.getAttribute('data-range') === 'all');
          });
          var sizeSegEl = sessionsPane.querySelector('#wbs-sess-size-seg');
          if (sizeSegEl) sizeSegEl.querySelectorAll('.wbs-sess-seg-btn').forEach(function (b) {
            b.classList.toggle('active', b.getAttribute('data-size') === '0');
          });
          updateSessFilterSummary();
          if (accountSel) accountSel.focus();
          loadSessions();
        });
      }
      // 批量操作：进入批量模式（工具栏右侧按钮隐藏，批量按钮在同一行原位显示）。退出通过「取消」按钮
      var batchBtn = sessionsPane.querySelector('#wbs-sess-batch');
      if (batchBtn) {
        batchBtn.addEventListener('click', function () {
          if (sessionsState.batchMode) return; // 已在批量模式：仅「取消」可退出
          sessionsState.batchMode = true;
          sessionsState.selected = {};
          var tools = sessionsPane.querySelector('.wbs-sess-tools');
          if (tools) tools.open = false;
          setSessBatchBar(true);
          renderSessions();
          updateSessCount();
        });
      }
      // 全部勾选/清空 toggle（多选框图标按钮）
      var checkAll = sessionsPane.querySelector('#wbs-sess-check-all');
      if (checkAll) {
        checkAll.addEventListener('click', function () {
          var selectable = sessionsState.list.slice();
          var allSel = selectable.length > 0 && selectable.every(function (s) { return sessionsState.selected[s.id]; });
          sessionsState.selected = {};
          if (!allSel) selectable.forEach(function (s) { sessionsState.selected[s.id] = true; });
          renderSessions();
          updateSessCount();
        });
      }
      // 复制选中到目标账号（复制，非迁移：原会话保留）
      var copyBtn = sessionsPane.querySelector('#wbs-sess-copy');
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          var ids = selectedSessIds();
          if (!ids.length) { toast('请先勾选要同步的会话', true, root); return; }
          openCopyModal(ids);
        });
      }
      var exportBtn = sessionsPane.querySelector('#wbs-sess-export');
      if (exportBtn) exportBtn.addEventListener('click', function () {
        var ids = selectedSessIds();
        if (!ids.length) { toast('请先勾选要导出的会话', true, root); return; }
        openSecureTransferModal({
          title: '导出会话',
          requirePassword: true,
          confirmText: '导出',
          hint: '导出会话会在后台完成，文件保存到下载目录。',
          onConfirm: function (password) { return api('/api/sessions/export', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ ids: ids, password: password, background: true }),
          }).then(function (result) {
            sessionsState.exportReadSerial = (sessionsState.exportReadSerial || 0) + 1;
            renderSessionExport(result.job);
            pollSessionExport(result.job.id);
          }); },
        });
      });
      var importBtn = sessionsPane.querySelector('#wbs-sess-import');
      var importFile = sessionsPane.querySelector('#wbs-sess-import-file');
      if (importBtn && importFile) {
        importBtn.addEventListener('click', function () { importFile.click(); });
        importFile.addEventListener('change', function (event) {
          var file = event.target && event.target.files && event.target.files[0];
          event.target.value = '';
          if (!file) return;
          file.slice(0, 8).text().then(function (magic) {
            return magic === 'WDS4\r\n\x1a\n' ? file : readTransferFile(file);
          }).then(function (content) {
            var targetUid = sessionsState.uid === '' ? '' : (sessionsState.uid || sessionsState.currentUid || '');
            var target = sessionsState.accounts.find(function (account) { return account.uid === targetUid; });
            openSecureTransferModal({
              title: '导入会话',
              requirePassword: true,
              confirmText: '导入',
              keepOpenOnSuccess: true,
              hint: targetUid ? '会话将导入到「' + ((target && target.nickname) || '当前账号') + '」。' : '会话将保留导出时的账号归属。',
              onConfirm: function (password) {
                var binary = content === file;
                var body;
                if (binary) {
                  var metadata = new TextEncoder().encode(JSON.stringify({ password: password, targetUid: targetUid }));
                  var prefix = new Uint8Array(4);
                  new DataView(prefix.buffer).setUint32(0, metadata.length);
                  body = new Blob([prefix, metadata, file], { type: 'application/octet-stream' });
                } else body = JSON.stringify({ content: content, password: password, targetUid: targetUid });
                return api('/api/sessions/import', {
                  method: 'POST',
                  headers: { 'content-type': binary ? 'application/octet-stream' : 'application/json' },
                  body: body,
                }).then(function (result) {
                var count = Number(result.count || (result.imported && result.imported.length) || 0);
                var lines = ['导入完成：成功 ' + count + ' 个会话'];
                if (result.failed) lines.push('失败：' + result.failed + ' 个');
                var importErrors = Array.isArray(result.errors) ? result.errors : [];
                if (importErrors.length) {
                  lines.push('失败原因：');
                  for (var ei = 0; ei < importErrors.length; ei++) lines.push('· ' + importErrors[ei]);
                }
                var summary = lines.join('\n');
                toast(summary, !!result.failed, root);
                loadSessions();
                return result;
              }); },
              successMessage: function (result) {
                var count = Number(result && (result.count || (result.imported && result.imported.length)) || 0);
                var lines = ['导入完成：成功 ' + count + ' 个会话'];
                if (result && result.failed) lines.push('失败：' + result.failed + ' 个');
                var importErrors = result && Array.isArray(result.errors) ? result.errors : [];
                if (importErrors.length) {
                  lines.push('失败原因：');
                  for (var ei = 0; ei < importErrors.length; ei++) lines.push('· ' + importErrors[ei]);
                }
                return lines.join('\n');
              },
              closeOnError: true,
              successDoneLabel: '关闭',
              errorDoneLabel: '关闭',
            });
          }).catch(function (error) { toast(error.message || '读取文件失败', true, root); });
        });
      }
      // 删除选中（批量栏按钮）：直接弹删除确认框（真实删除，弹窗内已警示不可恢复）
      var delBtn = sessionsPane.querySelector('#wbs-sess-delete');
      if (delBtn) {
        delBtn.addEventListener('click', function () {
          var ids = selectedSessIds();
          if (!ids.length) { toast('请先勾选要删除的会话', true, root); return; }
          openDeleteModal(ids);
        });
      }
      var delAllBtn = sessionsPane.querySelector('#wbs-sess-delete-all');
      if (delAllBtn) {
        delAllBtn.addEventListener('click', function () {
          var ids = selectedSessIds();
          if (!ids.length) { toast('请先勾选要删除的会话', true, root); return; }
          openDeleteModal(ids, true);
        });
      }
      // 取消（退出批量模式，恢复工具栏右侧按钮）
      var doneBtn = sessionsPane.querySelector('#wbs-sess-done');
      if (doneBtn) {
        doneBtn.addEventListener('click', function () {
          sessionsState.batchMode = false;
          sessionsState.selected = {};
          setSessBatchBar(false);
          renderSessions();
          updateSessCount();
        });
      }
      // 弹窗取消
      var cancelBtn = sessionsPane.querySelector('#wbs-sess-modal-cancel');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', function () { showSessModal(false); });
      }
      var mask = sessionsPane.querySelector('#wbs-sess-modal');
      if (mask) {
        mask.addEventListener('click', function (e) { if (e.target === mask) showSessModal(false); });
        mask.addEventListener('keydown', function (e) { e.stopPropagation(); });
      }
    }
    // 迁移弹窗：选目标账号
    // 复制弹窗：选目标账号（复制，非迁移——原会话保留）
    function openCopyModal(ids) {
      var titleEl = sessionsPane.querySelector('#wbs-sess-modal-title');
      var body = sessionsPane.querySelector('#wbs-sess-modal-body');
      var okBtn = sessionsPane.querySelector('#wbs-sess-modal-ok');
      okBtn.textContent = panelText('同步', 'Sync');
      okBtn.disabled = true;
      titleEl.textContent = panelText('同步 ' + ids.length + ' 个会话到…', 'Sync sessions (' + ids.length + ') to…');
      body.textContent = panelText('加载账号…', 'Loading accounts…');
      var current = showSessModal(true);
      api('/api/accounts').then(function (d) {
        if (!current()) return;
        var accts = (d && d.accounts) || [];
        var curUid = (d && d.current && d.current.uid) || '';
        // 选中会话当前所属账号（复制到原账号无意义，排除）
        var ownerUids = {};
        sessionsState.list.forEach(function (s) {
          if (ids.indexOf(s.id) !== -1 && s.user_id) ownerUids[s.user_id] = true;
        });
        if (!Object.keys(ownerUids).length && curUid) ownerUids[curUid] = true; // 兜底：无归属信息时排除当前账号
        var targets = accts.filter(function (a) { return !ownerUids[a.uid]; });
        if (!targets.length) {
          body.innerHTML = '<div class="wbs-empty">无可同步的目标账号（已排除会话所属账号）</div>';
        } else {
          body.innerHTML = '<select class="wbs-sess-select wbs-sess-target" id="wbs-sess-target" title="选择目标账号">' +
            '<option value="">选择目标账号…</option>' +
            targets.map(function (a) {
              return '<option data-wbs-i18n-skip value="' + escAttr(a.uid) + '">' + esc(sessionAccountLabel(a)) + '</option>';
            }).join('') +
            '</select>';
        }
        var sel = body.querySelector('#wbs-sess-target');
        if (!sel) return;
        sel.setAttribute('aria-label', panelText('目标账号', 'Target account'));
        sel.onchange = function () { okBtn.disabled = !sel.value; };
        okBtn.onclick = function () {
          if (!current() || !sel.value || okBtn.disabled) return;
          sel.disabled = okBtn.disabled = true;
          api('/api/sessions/copy', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ ids: ids, targetUid: sel.value }),
          }).then(function (result) {
            toast('已同步 ' + result.copied + ' 个会话', false, root);
            if (current()) showSessModal(false);
            loadSessions();
          }).catch(function (e) {
            if (current()) {
              sel.disabled = okBtn.disabled = false;
              decisionError(body.parentElement, e.payload && e.payload.code === 'SESSION_COPY_INCOMPLETE'
                ? panelText(e.message, 'Synced ' + e.payload.copied + '. Incomplete: ' + e.payload.partial + '. Unavailable: ' + e.payload.missing + '. Check file permissions and source sessions, then retry.')
                : panelText('同步失败，请重试。', 'Sync failed. Try again.'));
            } else toast('同步失败: ' + (e.message || e), true, root);
          });
        };
      }).catch(function () {
        if (current()) sessionReadFailed(panelText('加载账号失败。', 'Could not load accounts.'), function () { openCopyModal(ids); });
      });
    }
    // 分叉冲突的人工裁决（2026-09-21）。两种处理方式代价差别很大，必须让用户看清：
    //   ① 不再提醒、之后以最新为准 —— 只把 daemon 的「共同快照」水位线推到当前最新，
    //      **一个字节的会话内容都不改**，此后不再重复报这条冲突。（默认，安全）
    //   ② 以本账号为准覆盖其余 —— 用本账号这份覆盖其他账号上的同源副本，
    //      另一边新聊的内容会**永久丢失**，所以必须用户手动勾选。
    // 真分叉的**内容合并不做**：会话 jsonl 是带父子链的多分支结构，线性合并没有安全实现，
    // 硬合会产出重复/错序的 tool_call 配对 —— 宁可让用户选一份，也不自动产出坏会话。
    function openAutoCopyConflictModal() {
      var titleEl = sessionsPane.querySelector('#wbs-sess-modal-title');
      var body = sessionsPane.querySelector('#wbs-sess-modal-body');
      var okBtn = sessionsPane.querySelector('#wbs-sess-modal-ok');
      var cancelBtn = sessionsPane.querySelector('#wbs-sess-modal-cancel');
      if (!titleEl || !body || !okBtn) return;
      titleEl.textContent = '处理会话分叉';
      body.innerHTML = '<div class="wbs-empty">正在检查分叉…</div>';
      okBtn.textContent = '确定';
      okBtn.disabled = true;
      var current = showSessModal(true);
      api('/api/sessions/auto-copy/conflicts').then(function (d) {
        if (!current()) return;
        var conflicts = (d && d.conflicts) || [];
        api('/api/accounts').then(function (a) {
          if (!current()) return;
          var accounts = (a && a.accounts) || [];
          var cur = (a && a.current) || {};
          var nameOf = function (uid) {
            var hit = accounts.filter(function (x) { return String(x.uid) === String(uid); })[0];
            if (state.mask) return sessionAccountLabel(hit || { uid: uid });
            return (hit && (hit.nickname || hit.phone)) || String(uid || '').slice(0, 6) || '未知账号';
          };
          var rows = conflicts.map(function (c) {
            var names = (c.members || []).map(function (m) { return nameOf(m.uid); });
            return '<div class="wbs-conflict-row">'
              + '<div class="wbs-conflict-name">' + esc(names.join(' / ')) + '</div>'
              + '<div class="wbs-conflict-meta">' + (c.members || []).length + ' 份副本</div>'
              + '</div>';
          }).join('');
          if (!conflicts.length) {
            body.innerHTML = '<div class="wbs-empty">当前没有需要处理的会话分叉</div>';
            okBtn.textContent = '无需处理';
            okBtn.disabled = true;
            return;
          }
          body.innerHTML =
            '<div class="wbs-modal-warn">检测到有会话在两个账号上各自被继续聊过、内容已经分叉。'
            + 'WorkDaddy 已保留双方、未覆盖任何一边 —— 这不是失败，只需你决定怎么处理。</div>'
            + '<div class="wbs-conflict-list">' + rows + '</div>'
            + '<label class="wbs-conflict-opt"><input type="radio" name="wbs-conflict-action" value="dismiss" checked>'
            + '<span>不再提醒，之后以最新的一份为准<em>不修改任何内容；下次哪边有更新就以哪边为准，另一边届时会被覆盖</em></span></label>'
            + '<label class="wbs-conflict-opt"><input type="radio" name="wbs-conflict-action" value="prefer">'
            + '<span>以本账号为准，立即覆盖其余副本<em>马上用本账号的内容覆盖其他账号上的副本，另一边的新内容永久丢失</em></span></label>';
          okBtn.disabled = false;
          body.querySelectorAll('input[name="wbs-conflict-action"]').forEach(function (choice) {
            choice.onchange = function () {
              var overwrite = choice.value === 'prefer';
              var mask = body.closest('.wbs-modal-mask');
              mask.dataset.overwrite = overwrite ? '1' : '';
              setDecisionTone(mask, overwrite);
              okBtn.textContent = overwrite ? panelText('覆盖其余副本', 'Overwrite other copies') : panelText('不再提醒', 'Dismiss');
            };
            if (choice.checked) choice.onchange();
          });
          okBtn.onclick = function () {
            var picked = body.querySelector('input[name="wbs-conflict-action"]:checked');
            var action = picked ? picked.value : 'dismiss';
            cancelBtn.focus();
            function lockConflict(locked) {
              if (!current()) return;
              okBtn.disabled = locked;
              body.querySelectorAll('input[name="wbs-conflict-action"]').forEach(function (choice) { choice.disabled = locked; });
            }
            lockConflict(true);
            var post = function (payload) {
              return api('/api/sessions/auto-copy/conflict-resolve', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify(payload),
              });
            };
            var fail = function (e) {
              lockConflict(false);
              toast('处理失败: ' + (e && e.message || e), true, root);
            };
            if (action !== 'prefer') {
              post({ action: 'dismiss-all' }).then(function (res) {
                if (current()) showSessModal(false);
                toast('已忽略 ' + ((res && res.count) || 0) + ' 条会话分叉；下次哪边有更新就以哪边为准', false, root);
              }).catch(fail);
              return;
            }
            // 「以本账号为准」逐条做：每条都要按以当前账号为源，一条失败了不能把后面的也吞掉。
            var i = 0;
            var done = 0;
            var next = function () {
              if (i >= conflicts.length) {
                if (current()) showSessModal(false);
                toast('已以本账号为准覆盖 ' + done + ' 条会话的其余副本', false, root);
                return;
              }
              var lineageId = conflicts[i].lineageId;
              i++;
              post({ action: 'prefer', lineageId: lineageId, targetUid: String(cur.uid || '') }).then(function () {
                done++;
                next();
              }).catch(function (e) {
                lockConflict(false);
                toast('第 ' + i + ' 条处理失败: ' + (e && e.message || e), true, root);
              });
            };
            next();
          };
        }).catch(function (e) {
          if (current()) sessionReadFailed(panelText('读取账号失败。', 'Could not load accounts.'), openAutoCopyConflictModal);
        });
      }).catch(function () {
        if (current()) sessionReadFailed(panelText('检查会话分叉失败。', 'Could not check for conflicts.'), openAutoCopyConflictModal);
      });
    }

    // 「立即同步」：以当前账号为源，把已开启自动复制的会话（含产物目录）同步到目标账号。
    // 不切号、不刷新页面；复用后端同一个任务队列，因此进度条 / 暂停 / 继续 三个能力天然连通。
    function openSyncNowModal() {
      var titleEl = sessionsPane.querySelector('#wbs-sess-modal-title');
      var body = sessionsPane.querySelector('#wbs-sess-modal-body');
      var okBtn = sessionsPane.querySelector('#wbs-sess-modal-ok');
      var cancelBtn = sessionsPane.querySelector('#wbs-sess-modal-cancel');
      okBtn.textContent = '开始同步';
      okBtn.disabled = true;
      titleEl.textContent = '立即同步';
      body.innerHTML = '<div class="wbs-empty">加载账号…</div>';
      var current = showSessModal(true);
      api('/api/accounts').then(function (d) {
        if (!current()) return;
        var accts = (d && d.accounts) || [];
        var curUid = (d && d.current && d.current.uid) || '';
        if (!accts.length) {
          body.innerHTML = '<div class="wbs-empty">没有可用账号</div>';
          return;
        }
        var accountOptions = accts.map(function (a) {
          return '<option data-wbs-i18n-skip value="' + escAttr(a.uid) + '">' + esc(sessionAccountLabel(a)) + '</option>';
        }).join('');
        body.innerHTML =
          '<div class="wbs-sync-row"><span class="wbs-sync-label">源账号</span>' +
          '<select class="wbs-sess-select wbs-sync-select" id="wbs-sess-sync-source" title="选择同步源账号（留空 = 除目标外的所有账号）">' +
          '<option value="">留空 = 除目标外的所有账号</option>' + accountOptions + '</select></div>' +
          '<div class="wbs-sync-row"><span class="wbs-sync-label">目标账号</span>' +
          '<select class="wbs-sess-select wbs-sync-select" id="wbs-sess-sync-target" title="选择同步目标账号">' + accountOptions + '</select></div>' +
          '<div class="wbs-sync-row"><span class="wbs-sync-label">分叉处理</span>' +
          '<label class="wbs-sync-check" title="默认：两边各自改过就保留双方、一份都不覆盖。勾上后改为「以源账号为准」强行覆盖过去">' +
          '<input type="checkbox" id="wbs-sess-sync-force"><span>强制覆盖（以源账号为准）</span></label></div>' +
          '<div class="wbs-sync-force-warn" id="wbs-sess-sync-force-warn" hidden>勾上后，两边各自分叉的会话会以源账号为准覆盖过去，目标账号里那一边的新内容会被丢掉，且不可撤销。只在自动同步反复提示「两边分叉」、且你确认要以源账号为准时才勾；勾上后必须点名一个源账号。</div>' +
          '<div class="wbs-modal-warn">只同步<b>已开启「自动复制」</b>的会话及其产物目录；已完成的部分会被自动跳过，可反复点。</div>' +
          '<div class="wbs-sync-note"><b>源账号留空</b> = 除目标账号以外的每个账号各同步一次；源与目标相同时不会执行。</div>';
        var sourceSel = body.querySelector('#wbs-sess-sync-source');
        var targetSel = body.querySelector('#wbs-sess-sync-target');
        // 目标账号默认 = 当前账号（默认场景：把别的账号里开了自动复制的会话收拢到自己这边）
        if (curUid) targetSel.value = curUid;
        var forceBox = body.querySelector('#wbs-sess-sync-force');
        var forceWarn = body.querySelector('#wbs-sess-sync-force-warn');
        // 强制覆盖必须**点名源账号**：勾上后把源下拉的「留空」项禁用，并自动落到第一个具体账号。
        // 前端先拦一次，与服务端 resolveSyncNowSources 的拦截同源 —— 别等 400 回来才说。
        function syncForceUi() {
          var on = !!(forceBox && forceBox.checked);
          if (forceWarn) forceWarn.hidden = !on;
          var blank = (sourceSel && sourceSel.options) ? sourceSel.options[0] : null;
          if (blank) blank.disabled = on;
          if (on && sourceSel && !sourceSel.value && sourceSel.options.length > 1) sourceSel.selectedIndex = 1;
          var mask = body.closest('.wbs-modal-mask');
          mask.dataset.overwrite = on ? '1' : '';
          setDecisionTone(mask, on);
          okBtn.textContent = on ? '强制覆盖同步' : '开始同步';
        }
        if (forceBox) forceBox.onchange = syncForceUi;
        syncForceUi();
        okBtn.disabled = false;
        okBtn.onclick = function () {
          var sourceUid = String((sourceSel && sourceSel.value) || '');
          var targetUid = String((targetSel && targetSel.value) || '');
          var forceNow = !!(forceBox && forceBox.checked);
          if (!targetUid) { toast('请选择目标账号', true, root); return; }
          if (sourceUid && sourceUid === targetUid) { toast('源账号与目标账号不能相同', true, root); return; }
          if (forceNow && !sourceUid) { toast('强制覆盖必须选择源账号', true, root); return; }
          cancelBtn.focus();
          sourceSel.disabled = targetSel.disabled = forceBox.disabled = okBtn.disabled = true;
          api('/api/sessions/sync-now', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ targetUid: targetUid, sourceUid: sourceUid, force: forceNow }),
          }).then(function (res) {
            if (current()) showSessModal(false);
            var j = res && res.job;
            if (j) { autoCopyWatch.job = j; renderAutoCopyProgress(j); }
            var jobCount = (res && res.jobs && res.jobs.length) || 1;
            toast(res && res.reused
              ? '已有同向同步任务在跑，已接入进度'
              : (forceNow
                ? '开始强制覆盖：以源账号为准覆盖其余副本'
                : (res && res.allSources ? '已开始同步：' + jobCount + ' 个源账号 → 目标账号' : '已开始同步')), false, root);
            watchAutoCopyProgress();
          }).catch(function (e) {
            if (current()) sourceSel.disabled = targetSel.disabled = forceBox.disabled = okBtn.disabled = false;
            toast('同步失败: ' + (e && e.message || e), true, root);
          });
        };
      }).catch(function () {
        if (current()) sessionReadFailed(panelText('加载账号失败。', 'Could not load accounts.'), openSyncNowModal);
      });
    }
    // 暂停同步：停下正在跑的（以及队列里排着的）复制任务。后端只置标记，实际收尾由 worker
    // 在下一个检查点完成（单个产物目录可能 32 万文件，文件级回调里也埋了检查点），
    // 所以这里先提示，下一轮轮询就会拿到 paused 状态。
    function pauseAutoCopy() {
      var job = autoCopyWatch.job;
      var body = (job && job.id && (job.status === 'running' || job.status === 'queued')) ? { jobId: job.id } : {};
      api('/api/sessions/auto-copy/cancel', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }).then(function (d) {
        var j = d && d.job;
        if (j) { autoCopyWatch.job = j; renderAutoCopyProgress(j); }
        toast('已请求暂停，正在收尾当前文件…', false, root);
        watchAutoCopyProgress();
      }).catch(function (e) {
        toast('暂停失败: ' + (e && e.message || e), true, root);
      });
    }
    // 继续同步：不是「恢复」同一个任务，而是按同样的 source/target 起一个新任务。
    // 复制本身幂等（已完成的行按 mapping 判 skipped），重跑等于只搬剩下的。
    function resumeAutoCopy() {
      var job = autoCopyWatch.job;
      var targetUid = job && job.targetUid;
      if (!targetUid) { toast('找不到可继续的目标账号，请用「立即同步」重选', true, root); return; }
      api('/api/sessions/sync-now', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ targetUid: targetUid, sourceUid: job.sourceUid || '' }),
      }).then(function (d) {
        var j = d && d.job;
        if (j) { autoCopyWatch.job = j; renderAutoCopyProgress(j); }
        toast('已继续同步', false, root);
        watchAutoCopyProgress();
      }).catch(function (e) {
        toast('继续同步失败: ' + (e && e.message || e), true, root);
      });
    }
    // 删除弹窗：确认框（真实删除，弹窗内警示不可恢复）
    //
    // 单向级联删除的方向规则（与后端 lib.js resolveSessionDeletePlan 一致）：
    //   · 删的是**主账号**里的会话 → 向下级联，把其它账号里的同一会话一并删除（两段确认）；
    //   · 删的是**非主账号**里的会话 → 只删本账号这一份，主账号与其它账号一律不动（一段确认）。
    // 弹窗文案取自 /api/sessions/delete-plan 的实际计算结果，不在前端猜范围 ——
    // 否则界面说的和后端删的可能不是一回事。
    function openDeleteModal(ids, allAccounts) {
      ids = ids.slice();
      var titleEl = sessionsPane.querySelector('#wbs-sess-modal-title');
      var body = sessionsPane.querySelector('#wbs-sess-modal-body');
      var okBtn = sessionsPane.querySelector('#wbs-sess-modal-ok');
      var cancelBtn = sessionsPane.querySelector('#wbs-sess-modal-cancel');
      var pending = false;
      var plan = null;
      var confirmed = false;
      var requestMode = allAccounts ? 'cascade' : 'auto';
      var render = function () {
        var cascade = plan.mode === 'cascade';
        titleEl.textContent = cascade ? (confirmed ? panelText('再次确认：跨账号删除', 'Confirm deletion across accounts') : '删除所有账号的同源会话？') : panelText('删除所选会话？', 'Delete selected sessions?');
        var rows = plan.accounts.map(function (a) {
          var name = sessionAccountLabel(a) || panelText('未知账号', 'Unknown account');
          var primary = a.isPrimary ? panelText('（主账号）', ' (primary)') : '';
          return '<div class="wd-scope-row"><span data-wbs-i18n-skip>' + esc(name + primary) + '</span><span>' + a.count + panelText(' 份', a.count === 1 ? ' copy' : ' copies') + '</span></div>';
        }).join('');
        var summary = panelText('已选 ' + ids.length + ' 个会话，将删除本机上的 ' + plan.total + ' 份记录。', 'Sessions selected: ' + ids.length + '. Local copies to delete: ' + plan.total + '.');
        var effect = cascade ? panelText('其他账号中的同源副本也会删除。此操作不可恢复。', 'Linked copies in other accounts will also be deleted. This cannot be undone.') : panelText('只删除所选副本，其他账号不受影响。此操作不可恢复。', 'Only the selected copies will be deleted. Other accounts are unaffected. This cannot be undone.');
        if (!cascade && plan.suppressionCount > 0) effect += panelText('自动复制不会再恢复这些副本。', ' Automatic copying will not restore these copies.');
        body.innerHTML = '<p>' + summary + '</p><div class="wd-decision-target">' + rows + '</div><p class="wbs-modal-warn">' + effect + '</p><div class="wbs-modal-note">' + panelText('删除不会同步到手机或其他电脑。', 'This does not delete copies on your other devices.') + '</div>';
        body.scrollTop = 0;
        okBtn.textContent = cascade ? (confirmed ? '永久删除' : '继续确认') : '删除';
        okBtn.disabled = false;
        setDecisionTone(body.closest('.wbs-modal-mask'), true);
        applyI18n(body.parentElement);
      };
      var submit = function () {
        if (!current() || !plan || pending) return;
        if (!confirmed) {
          confirmed = true;
          render();
          cancelBtn.focus();
          return;
        }
        pending = true;
        okBtn.disabled = true;
        var pendingLabel = okBtn.textContent;
        okBtn.textContent = '删除中…';
        okBtn.classList.add('is-loading');
        okBtn.setAttribute('aria-busy', 'true');
        api('/api/sessions/delete', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ids: ids, mode: requestMode }),
        }).then(function (d) {
          var extra = (d && d.cascaded) ? '，含其它账号副本 ' + d.cascaded + ' 个' : '';
          var scope = (d && d.mode === 'local') ? '（仅本账号，主账号未受影响）' : (d && d.mode === 'cascade' ? '（含跨账号级联）' : '');
          toast('已删除 ' + ((d && typeof d.deleted === 'number') ? d.deleted : ids.length) + ' 个会话' + extra + scope, false, root);
          if (okBtn.onclick === submit) showSessModal(false);
          loadSessions();
        }).catch(function (e) {
          toast('删除失败: ' + (e.message || e), true, root);
        }).finally(function () {
          pending = false;
          if (okBtn.onclick === submit) {
            okBtn.disabled = false;
            okBtn.textContent = pendingLabel;
            okBtn.classList.remove('is-loading');
            okBtn.removeAttribute('aria-busy');
          }
        });
      };
      titleEl.textContent = '正在检查删除范围…';
      body.innerHTML = '<p>已选 ' + ids.length + ' 个会话</p>';
      okBtn.textContent = '确定';
      okBtn.disabled = true;
      var current = showSessModal(true);
      api('/api/sessions/delete-plan', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ids: ids, mode: requestMode }),
      }).then(function (d) {
        if (!current()) return;
        if (!d || d.ok !== true || !['local','cascade'].includes(d.mode) || (allAccounts && d.mode !== 'cascade') ||
          d.requested !== ids.length || !Array.isArray(d.accounts) || !d.accounts.length ||
          !d.accounts.every(function (a) { return a && Number.isSafeInteger(a.count) && a.count > 0; }) ||
          d.accounts.reduce(function (n, a) { return n + a.count; }, 0) !== d.total) throw new Error('Invalid deletion scope');
        plan = d;
        confirmed = d.mode !== 'cascade';
        render(); okBtn.onclick = submit;
      }).catch(function () {
        if (!current()) return;
        titleEl.textContent = panelText('无法确认删除范围', 'Deletion scope unavailable');
        sessionReadFailed(panelText('没有删除任何会话。请重新检查涉及的账号和副本。', 'Nothing was deleted. Retry to verify affected accounts and copies.'), function () { openDeleteModal(ids, allAccounts); });
      });
    }
    function selectedSessIds() {
      return sessionsState.list.filter(function (s) { return sessionsState.selected[s.id]; }).map(function (s) { return s.id; });
    }
    function showSessModal(show, restore) {
      var mask = sessionsPane.querySelector('#wbs-sess-modal');
      if (!mask) return;
      var okBtn = mask.querySelector('#wbs-sess-modal-ok');
      okBtn.onclick = null;
      okBtn.classList.remove('is-loading');
      okBtn.removeAttribute('aria-busy');
      mask.style.display = show ? '' : 'none';
      mask.toggleAttribute('data-open', show);
      if (!show) {
        if (mask.__wdRelease) mask.__wdRelease(restore);
        mask.__wdRelease = null; mask.__wdRequest = null;
        return;
      }
      delete mask.dataset.overwrite;
      setDecisionTone(mask, false);
      mask.querySelector('.wbs-modal-body').scrollTop = 0;
      var cancel = mask.querySelector('#wbs-sess-modal-cancel');
      if (!mask.__wdRelease) mask.__wdRelease = bindPanelLayer(mask, cancel, function () { showSessModal(false); });
      else cancel.focus();
      var request = {};
      mask.__wdRequest = request;
      return function () { return alive && mask.isConnected && mask.__wdRequest === request; };
    }
    function sessionReadFailed(message, retry) {
      var mask = sessionsPane.querySelector('#wbs-sess-modal');
      var ok = mask.querySelector('#wbs-sess-modal-ok');
      mask.querySelector('.wbs-modal-body').textContent = '';
      setDecisionTone(mask, false);
      decisionError(mask, message);
      ok.textContent = panelText('重试', 'Retry'); ok.disabled = false; ok.onclick = retry;
    }
    function sessionAccountLabel(a) {
      if (state.mask) return a.nickname ? maskAccountName(a.nickname) : maskAccountId(a.uid || a.phone || '');
      return (a.nickname || a.uid || '') + (a.phone ? '（' + a.phone + '）' : '');
    }
