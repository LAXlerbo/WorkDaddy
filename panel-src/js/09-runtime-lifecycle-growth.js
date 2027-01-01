    /* ---------------- 批次 3：会话生命周期 → 脏标记（上游 1.2.6 / 1.2.140-1.2.147） ----------------
     * 只上报「会话 id + 事件名」，**正文永不出 WorkBuddy**（上游明写的隐私边界，原样保留）。
     * 与多会话监控**各自独立订阅**：脏标记是为了「少做无用扫描」，监控是为了「续跑中断任务」，
     * 职责不同；合在一起会让两边的重试/解绑互相牵连。
     * 任何失败（资源拿不到 / 请求失败）都只是**退回「全当脏」**，绝不影响会话本身的运行。
     */
    var sessionDirtyResource = null;
    var sessionDirtyUnsubscribe = null;
    var sessionDirtyRetryTimer = null;
    var sessionDirtyUid = '';
    var sessionDirtyTracker = createSessionDirtyTracker(function (payload) {
      var body = payload && Array.isArray(payload) ? { events: payload } : (payload || {});
      if (sessionDirtyUid) body.uid = sessionDirtyUid;
      api('/api/sessions/dirty', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }).catch(function () {});
    });
    api('/api/current').then(function (current) {
      sessionDirtyUid = String((current && current.uid) || '').trim();
    }).catch(function () {});
    function sessionDirtyResourceRecords(resource) {
      if (!resource || typeof resource.list !== 'function') return null;
      try {
        var result = resource.list();
        return Promise.resolve(result).then(function (value) {
          if (Array.isArray(value)) return value;
          if (!value || typeof value !== 'object') return [];
          return value.agents || value.sessions || value.conversations || value.records || [];
        });
      } catch (_) { return null; }
    }
    function bindSessionDirtyMonitor() {
      if (sessionDirtyResource || !WBS_COMPAT || typeof WBS_COMPAT.findSessionsResource !== 'function') return !!sessionDirtyResource;
      var resource = null;
      try { resource = WBS_COMPAT.findSessionsResource(document); } catch (_) {}
      if (!resource) {
        // 会话资源要等 React 挂载；拿不到就隔 1.5s 再试，绝不阻塞主流程。
        if (!sessionDirtyRetryTimer) sessionDirtyRetryTimer = setTimeout(function () {
          sessionDirtyRetryTimer = null;
          bindSessionDirtyMonitor();
        }, 1500);
        return false;
      }
      sessionDirtyResource = resource;
      sessionDirtyUnsubscribe = subscribeSessionMonitorResource(resource, function (update) {
        sessionDirtyTracker.observe(update);
      });
      // 首次快照当基线：**历史行不上报**，只有此后的真变化才算脏。
      var snapshot = sessionDirtyResourceRecords(resource);
      if (snapshot) snapshot.then(function (records) { sessionDirtyTracker.baseline(records); }).catch(function () {});
      return true;
    }
    bindSessionDirtyMonitor();
    registerDisposer(function () {
      if (sessionDirtyRetryTimer) { clearTimeout(sessionDirtyRetryTimer); sessionDirtyRetryTimer = null; }
      if (typeof sessionDirtyUnsubscribe === 'function') {
        try { sessionDirtyUnsubscribe(); } catch (_) {}
      }
      sessionDirtyUnsubscribe = null;
      sessionDirtyResource = null;
      sessionDirtyTracker.destroy();
    });

    function acMultiBindSessionResource() {
      if (acMulti.sessionResource) return true;
      acMulti.sessionResourceRetryAt = Date.now() + 15000;
      if (!WBS_COMPAT || typeof WBS_COMPAT.findSessionsResource !== 'function') return false;
      var resource = null;
      try { resource = WBS_COMPAT.findSessionsResource(document); } catch (_) {}
      if (!resource) return false;
      acMulti.sessionResource = resource;
      acMulti.sessionResourceUnsubscribe = subscribeSessionMonitorResource(resource, acMultiHandleSessionResourceUpdate);
      acLog('session-resource-bound');
      return true;
    }

    function acMultiUnbindSessionResource() {
      if (typeof acMulti.sessionResourceUnsubscribe === 'function') {
        try { acMulti.sessionResourceUnsubscribe(); } catch (_) {}
      }
      acMulti.sessionResourceUnsubscribe = null;
      acMulti.sessionResource = null;
      acMulti.sessionResourceRetryAt = 0;
    }

    function acMultiSchedule(session, delay) {
      if (!session || !acRunning) return;
      if (session.timer) clearTimeout(session.timer);
      session.timer = setBuildTimeout(function () {
        session.timer = null;
        acMultiCheckSession(session);
      }, Math.max(100, Number(delay || 800)));
    }

    function acMultiSend(session, snapshot) {
      if (!session || !snapshot || session.sending || !acRunning) return;
      var controller = session.controller;
      if (!controller || typeof controller.sendPrompt !== 'function') return;
      var view;
      try { view = controller.getSessionViewState(); } catch (_) { return; }
      if (view && (view.isBusy || view.isRunActive || view.isTurnActive || view.isPending || view.isSending)) {
        acMultiUpdateStatus(session, 'running', { reason: 'send-busy-skip' });
        return;
      }
      // Only the active session has a user-editable composer. A background
      // controller send must never inspect or overwrite that composer.
      if (String(acActiveConversationId() || '') === String(session.id) && !acControllerComposerEmpty()) {
        acMultiUpdateStatus(session, 'input-busy', { reason: 'active-composer-not-empty' });
        acWeak('输入框非空，已放弃会话 ' + session.id + ' 的自动继续');
        return;
      }
      session.sending = true;
      acMultiUpdateStatus(session, 'sending', { assistantId: snapshot.assistantId || '' });
      var promise;
      try {
        promise = controller.sendPrompt({ blocks: [{ type: 'text', text: AC_CONTINUE_TEXT }] }, {
          _meta: { 'codebuddy.ai': { source: 'workdaddy-auto-continue' } },
        });
      } catch (e) {
        session.sending = false;
        acMultiUpdateStatus(session, 'send-error', { error: (e && e.message) || '?' });
        return;
      }
      Promise.resolve(promise).then(function (result) {
        if (!acRunning || session.generation !== acMulti.generation) return;
        session.sending = false;
        session.awaitingNewReply = true;
        session.awaitingSince = Date.now();
        session.baselineAssistantKey = snapshot.assistantId || session.baselineAssistantKey;
        acMultiUpdateStatus(session, 'continue-sent', { assistantId: snapshot.assistantId || '' });
      }).catch(function (e) {
        if (!acRunning || session.generation !== acMulti.generation) return;
        session.sending = false;
        acMultiUpdateStatus(session, 'send-unconfirmed', { error: (e && e.message) || '?' });
      });
    }

    function acMultiCheckSession(session) {
      if (!session || !acRunning || !session.controller) return;
      var selectedId = acActiveConversationId();
      if (selectedId && String(selectedId) !== String(session.id) && session.resourceActive) {
        acMultiUpdateStatus(session,
          session.resourcePendingInputKind ? 'awaiting-approval' : (session.resourceStatus === 'pending' ? 'pending' : 'running'),
          { source: 'session-resource' });
        return;
      }
      var snapshot = acControllerSnapshot(session.controller);
      if (!snapshot || !snapshot.conversationId) return;
      acRecordModelRateLimit(snapshot);
      acNotifyLimit(snapshot);
      session.lastSeen = Date.now();
      session.title = session.title || acSessionTitle(session.controller);
      acMonitorRegistry.ensure(session.id, { title: session.title });
      session.hadActivity = session.hadActivity || isSessionMonitorInProgress(snapshot);
      if (snapshot.hydrating) {
        session.awaitingNewReply = true;
        session.baselineAssistantKey = snapshot.assistantId || session.baselineAssistantKey;
        session.lastVersion = snapshot.version;
        // An unmounted controller can remain frozen in hydration forever. A
        // newer global resource event is authoritative for background state.
        acMultiUpdateStatus(session, session.resourceActive ? 'running' : 'hydrating',
          session.resourceActive ? { source: 'session-resource' } : undefined);
        return;
      }
      if (snapshot.blocked || findBlockingPrompt()) {
        session.lastBusy = true;
        session.idleAt = 0;
        session.lastVersion = snapshot.version;
        acMultiUpdateStatus(session, 'awaiting-approval', { state: snapshot.state || '', source: snapshot.blocked ? 'controller-state' : 'dom' });
        return;
      }
      if (snapshot.busy) {
        session.lastBusy = true;
        session.idleAt = 0;
        session.lastVersion = snapshot.version;
        acMultiUpdateStatus(session, 'running', { phase: snapshot.phase || '', state: snapshot.state || '' });
        return;
      }
      if (session.lastBusy || !session.idleAt) session.idleAt = Date.now();
      session.lastBusy = false;
      session.lastVersion = snapshot.version;
      if (!snapshot.assistantId) {
        acMultiFinishSession(session);
        return;
      }
      if (session.awaitingNewReply) {
        if (snapshot.assistantId === session.baselineAssistantKey) {
          // Hydration can settle on an existing historical reply without ever
          // producing a new turn. It is no longer an in-progress session.
          if (!session.awaitingSince && !snapshot.busy) {
            acMultiFinishSession(session);
            return;
          }
          if (session.awaitingSince && !snapshot.busy && Date.now() - session.awaitingSince >= AC_CONTROLLER_SETTLE_MS) {
            acMultiFinishSession(session);
            return;
          }
          acMultiUpdateStatus(session, 'waiting-new-reply');
          return;
        }
        session.awaitingNewReply = false;
        session.baselineAssistantKey = snapshot.assistantId;
        session.idleAt = Date.now();
        acMultiUpdateStatus(session, 'new-reply', { assistantId: snapshot.assistantId });
      }
      var signature = 'id:' + snapshot.assistantId;
      if (session.judgedMessages.has(signature)) return;
      var idleFor = Date.now() - session.idleAt;
      var completed = autoContinueControllerCompleted(snapshot);
      if (completed && !String(snapshot.text || '').trim()) {
        acMultiSchedule(session, 350);
        return;
      }
      if (!completed && !snapshot.error && idleFor < AC_CONTROLLER_SETTLE_MS) {
        acMultiUpdateStatus(session, 'settling', { idleForMs: idleFor });
        acMultiSchedule(session, Math.max(250, AC_CONTROLLER_SETTLE_MS - idleFor));
        return;
      }
      var decision = controllerAutoContinueDecision(snapshot);
      session.judgedMessages.add(signature);
      if (!decision.trigger) {
        acMultiFinishSession(session);
        if (completed && !session.rotationNotified) {
          session.rotationNotified = true;
          checkCreditRotationAfterSession();
        }
        return;
      }
      if (snapshot.manualStop) {
        acMultiFinishSession(session);
        return;
      }
      acMultiUpdateStatus(session, 'interrupted', { reason: decision.reason, idleForMs: idleFor });
      acMultiSend(session, snapshot);
    }

    function acMultiBindController(controller) {
      if (!controller || !controller.conversationId) return null;
      var id = String(controller.conversationId);
      var existing = acMulti.sessions[id];
      if (existing && existing.controller === controller) {
        existing.lastSeen = Date.now();
        existing.controllerLastDiscoveredAt = Date.now();
        return existing;
      }
      var initialSnapshot = acControllerSnapshot(controller);
      // 已中断（空闲 + 判定层愿意续跑）的会话也必须绑定一次：它不会再产生新回复，
      // 只按 in-progress 过滤会让它永远进不了监控，Auto-Continue 对它完全失效。
      if (!existing && !isSessionMonitorInProgress(initialSnapshot) && !isSessionMonitorInterrupted(initialSnapshot)) return null;
      var session = existing || acMultiCreateSession({
        id: id,
        title: acSessionTitle(controller),
        status: 'running',
        active: true,
        terminal: false,
      }, 'controller');
      if (!session) return null;
      if (session.controller && session.controller !== controller) acMultiDetachController(session);
      session.controller = controller;
      session.lastSeen = Date.now();
      session.controllerLastDiscoveredAt = Date.now();
      session.generation = acMulti.generation;
      session.title = session.title || acSessionTitle(controller);
      session.hadActivity = session.hadActivity || isSessionMonitorInProgress(initialSnapshot);
      // Establish the historical baseline before the first store callback.
      // Otherwise an already-rendered assistant message would look like a new
      // reply and could trigger an immediate false continuation.
      // A busy controller's current assistant is the in-flight reply, not a
      // historical baseline. Leave it empty so completion can be judged.
      if (initialSnapshot && !initialSnapshot.busy && !initialSnapshot.blocked && !initialSnapshot.hydrating) {
        if (isSessionMonitorInterrupted(initialSnapshot)) {
          // 已中断的会话没有「新回复」可等：保留 baseline + awaitingNewReply 会让
          // acMultiCheckSession 的等待分支立刻注销会话（acMultiFinishSession），
          // 一次判定都走不到。改为放行对当前这条被中断回复的判定。
          session.awaitingNewReply = false;
          session.baselineAssistantKey = '';
        } else {
          session.baselineAssistantKey = initialSnapshot.assistantId || '';
        }
      }
      var notify = function () { acCaptureControllerError(controller); acMultiCheckSession(session); };
      try { if (controller.sessionStore && typeof controller.sessionStore.subscribe === 'function') session.unsubs.push(controller.sessionStore.subscribe(notify)); } catch (_) {}
      try { if (controller.messageStore && typeof controller.messageStore.subscribe === 'function') session.unsubs.push(controller.messageStore.subscribe(notify)); } catch (_) {}
      if (initialSnapshot && (isSessionMonitorInProgress(initialSnapshot) || isSessionMonitorInterrupted(initialSnapshot) || !session.resourceActive)) acMultiCheckSession(session);
      return session;
    }

    function acMultiFinishSession(session) {
      if (!session || !acMulti.sessions[session.id]) return;
      acMultiDetachController(session);
      delete acMulti.sessions[session.id];
      acMonitorRegistry.remove(session.id);
      if (acMonitorSelectedId === session.id) acMonitorSelectedId = '';
      acScheduleMonitorLogRender();
    }

    function acMultiDetachController(session) {
      if (!session) return;
      if (session.timer) { clearTimeout(session.timer); session.timer = null; }
      for (var i = 0; i < session.unsubs.length; i++) { try { session.unsubs[i](); } catch (_) {} }
      session.unsubs = [];
      session.controller = null;
      session.sending = false;
    }

    function acMultiProbeSidebarApproval() {
      // 官方侧栏 cb-agent-card 状态标签（如「待确认」）是会话等待决策的权威可见
      // 信号：直接读 DOM 文本并按标题匹配会话，不依赖 fiber 私有字段。命中即标
      // awaiting-approval，配合 _probeApprovalTag 去重避免每心跳刷日志。
      if (!acRunning || acMulti.mode !== 'multi') return;
      var tags;
      try {
        tags = document.querySelectorAll(
          '.cb-agent-card__status-tag, .conversation-item [class*="status-tag"], .conversation-item [class*="statusTag"]'
        );
      } catch (_) { return; }
      for (var i = 0; i < tags.length; i++) {
        var label = (tags[i].textContent || '').replace(/\s+/g, ' ').trim();
        if (!label || !/(待确认|等待确认|等待允许|待处理|待审批|等待批准|待用户确认|待人工确认|awaiting|pending.*approval|waiting.*approval|needs approval|requires approval)/i.test(label)) continue;
        var item = tags[i].closest('.conversation-item');
        if (!item) continue;
        var title = '';
        var titleEl = item.querySelector('[class*="title"],[class*="name"],[class*="agentName"],[class*="agent-name"]');
        if (titleEl) title = (titleEl.textContent || '').replace(/\s+/g, ' ').trim();
        var matched = null;
        Object.keys(acMulti.sessions).forEach(function (id) {
          if (matched) return;
          var s = acMulti.sessions[id];
          var st = String(s.title || '').replace(/\s+/g, ' ').trim();
          if (title && st && (st === title || st.indexOf(title) !== -1 || title.indexOf(st) !== -1)) matched = s;
        });
        if (matched) {
          if (matched._probeApprovalTag !== label) {
            matched._probeApprovalTag = label;
            acMultiUpdateStatus(matched, 'awaiting-approval', { source: 'sidebar-tag', tag: label });
          }
        } else {
          var now2 = Date.now();
          if (!acMulti._probeUnknownAt || now2 - acMulti._probeUnknownAt > 30000) {
            acMulti._probeUnknownAt = now2;
            acMonitorLog('(sidebar)', 'awaiting-approval', { source: 'sidebar-tag', tag: label, title: title.slice(0, 60) });
          }
        }
      }
    }

    // 侧栏待确认会话 → 自动批准链路：仅当「弹窗自动点允许」已开启（ndAutoObserver 激活）
    // 时，检测到待确认会话（官方侧栏 cb-agent-card__status-tag「待确认」等）就切过去让
    // ND 自动点掉弹窗，再切回原来的会话。busy 防重入 + 15s 冷却 + 15s 超时兜底恢复。
    // 切换必须走 daemon /api/cdp-click 真实鼠标点击（官方拒绝 isTrusted=false 的 click()）。
    // 已知边界：已停住且官方不渲染「允许/拒绝」按钮的 pending 会话，激活后无弹窗可点，
    // 3s 内判 approval-no-dialog 立即切回。
    var acAutoApprove = { busy: false, lastRunAt: 0, timer: null, gateLogAt: 0, episodes: {} };
    // 侧栏后台「待确认」会话的自动批准链路（acAutoApprovePendingOnce→真实鼠标切过去看有无弹窗）。
    // 之前曾因每心跳反复切、把指针从当前会话强行挪开导致“鼠标自己动+等待允许刷屏”（2026-09-07）而整体关闭。
    // 现改为**按会话 id 的“待确认 episodes 缓存”**恢复并抑制重复切换（用户方案 2026-09-07）：
    //   每个会话进入一次“待确认”episode，最多切过去 1 次看详情；
    //   若该会话实际无「允许/拒绝」弹窗可点（no-dialog）→ 记为 episodes[sid].noAction，
    //   在其**持续待确认期间不再切换**；直到它离开待确认（状态恢复/被处理）才清掉该标记，
    //   下次它再待确认时允许再切 1 次。前台会话的允许弹窗仍由 ndAutoObserver（弹窗自动点允许开关）照常处理。
    var AC_AUTO_APPROVE_ENABLED = true;
    // 解析侧栏待确认 .conversation-item → 官方会话 id（title 匹配 acMulti.sessions，key 需稳定 id）
    function acPendingItemSessionId(item) {
      if (!item) return '';
      try {
        var own = item.getAttribute && (item.getAttribute('data-conversation-id') || item.getAttribute('data-id') || item.getAttribute('data-root-id'));
        if (own) return own;
      } catch (_) {}
      var title = '';
      try {
        var te = item.querySelector('[class*="title"],[class*="name"],[class*="agentName"],[class*="agent-name"]');
        if (te) title = (te.textContent || '').replace(/\s+/g, ' ').trim();
      } catch (_) {}
      if (title) {
        var hit = null;
        Object.keys(acMulti.sessions).forEach(function (id) {
          if (hit) return;
          var s = acMulti.sessions[id];
          var st = String(s.title || '').replace(/\s+/g, ' ').trim();
          if (st && (st === title || st.indexOf(title) !== -1 || title.indexOf(st) !== -1)) hit = id;
        });
        if (hit) return hit;
      }
      return 'title:' + title; // 无 id 时退化按标题做 episode key（防重复至少能覆盖同会话）
    }
    function acCdpClick(x, y) {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return Promise.resolve(false);
      return api('/api/cdp-click', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ x: Math.round(x), y: Math.round(y) }),
      }).then(function () { return true; }).catch(function () { return false; });
    }
    function acAutoApproveClickItem(item) {
      if (!item) return Promise.resolve(false);
      var rect = item.getBoundingClientRect();
      var vw = (window.innerWidth || 0);
      var vh = (window.innerHeight || 0);
      if (!rect || rect.width <= 0 || rect.height <= 0) return Promise.resolve(false);
      if (rect.left < 0 || rect.top < 0 || rect.right > vw || rect.bottom > vh) {
        // 列表视口外：先滚动到可见再取坐标（daemon 只接受视口内坐标）
        try { item.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (_) { try { item.scrollIntoView(); } catch (_) {} }
        return new Promise(function (resolve) {
          setBuildTimeout(function () {
            var r2 = item.getBoundingClientRect();
            if (!r2 || r2.width <= 0) { resolve(false); return; }
            resolve(acCdpClick(r2.left + r2.width / 2, r2.top + r2.height / 2));
          }, 160);
        });
      }
      return acCdpClick(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }
    function acAutoApproveItemByTitle(title) {
      if (!title) return null;
      var items = document.querySelectorAll('.conversation-item');
      for (var i = 0; i < items.length; i++) {
        var cands = items[i].querySelectorAll('[class*="title"],[class*="name"],[class*="agentName"],[class*="agent-name"]');
        for (var j = 0; j < cands.length; j++) {
          var t = (cands[j].textContent || '').replace(/\s+/g, ' ').trim();
          if (t === title || (t && (t.indexOf(title) !== -1 || title.indexOf(t) !== -1))) return items[i];
        }
      }
      return null;
    }
    function acAutoApprovePendingOnce() {
      if (!AC_AUTO_APPROVE_ENABLED) return;
      // 调试门控（30s 限频）：暴露各前置条件状态，便于定位不触发原因
      if (!acAutoApprove.gateLogAt || Date.now() - acAutoApprove.gateLogAt > 30000) {
        acAutoApprove.gateLogAt = Date.now();
        try {
          window.__wbsAutoApproveGate = {
            nd: !!ndAutoObserver, busy: !!acAutoApprove.busy, running: !!acRunning,
            mode: acMulti.mode, at: new Date().toISOString(),
            episodes: acAutoApprove.episodes ? Object.keys(acAutoApprove.episodes).length : 0,
            tags: (function () { try { return document.querySelectorAll('.cb-agent-card__status-tag, .conversation-item [class*="status-tag"]').length; } catch (_) { return -1; } })(),
          };
        } catch (_) {}
      }
      if (!ndAutoObserver || acAutoApprove.busy || !acRunning || acMulti.mode !== 'multi') return;
      var now = Date.now();
      if (now - acAutoApprove.lastRunAt < 5000) return;
      var tags;
      try {
        tags = document.querySelectorAll('.cb-agent-card__status-tag, .conversation-item [class*="status-tag"], .conversation-item [class*="statusTag"]');
      } catch (_) { return; }
      var target = null;
      var targetTitle = '';
      for (var i = 0; i < tags.length; i++) {
        var label = (tags[i].textContent || '').replace(/\s+/g, ' ').trim();
        if (!/(待确认|等待确认|等待允许|待处理|待审批|等待批准|待用户确认|待人工确认|awaiting.*approval|waiting.*approval|needs approval|requires approval)/i.test(label)) continue;
        var item = tags[i].closest('.conversation-item');
        if (!item) continue;
        if ((item.className || '').indexOf('selected') !== -1) return;
        target = item;
        var titleEl = item.querySelector('[class*="title"],[class*="name"],[class*="agentName"],[class*="agent-name"]');
        targetTitle = titleEl ? (titleEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
        break;
      }
      if (!target) { try { window.__wbsAutoApproveGateTarget = { found: false, at: new Date().toISOString() }; } catch (_) {} return; }
      // —— episodes 缓存去重（用户方案）：同一会话“本次待确认”只切过去 1 次 ——
      var sid = acPendingItemSessionId(target);
      var ep = sid ? (acAutoApprove.episodes[sid] || null) : null;
      // 若该会话在本次待确认 episode 内已被“看过一次”（无论判 noAction 还是 timeout）→ 直接跳过，
      // 严格保证同一待确认 episode 只切过去 1 次。该标记由 acAutoApproveReleaseStale()
      //（每次 discover 时，依据实时待确认信号）在会话离开待确认后清除，下次再待确认可再切。
      if (ep && ep.visited) {
        try { window.__wbsAutoApproveSkip = { sid: sid, reason: 'episode-visited', noAction: !!ep.noAction, at: new Date().toISOString() }; } catch (_) {}
        return;
      }
      // 首次进入该会话的待确认 episode → 标记后切过去看详情
      if (sid) acAutoApprove.episodes[sid] = { seenPending: true, noAction: false, visited: false, since: Date.now(), title: targetTitle.slice(0, 40) };
      // 记录原会话：优先官方激活会话 id → registry title；回退取 selected 侧栏项标题
      var originTitle = '';
      var originItemRef = null;
      try {
        var activeId = acActiveConversationId();
        var activeSession = acMulti.sessions[String(activeId || '')];
        if (activeSession) originTitle = String(activeSession.title || '').replace(/\s+/g, ' ').trim();
      } catch (_) {}
      var items = document.querySelectorAll('.conversation-item');
      for (var j = 0; j < items.length; j++) {
        if ((items[j].className || '').indexOf('selected') !== -1) {
          originItemRef = items[j];
          if (!originTitle) {
            var ot = items[j].querySelector('[class*="title"],[class*="name"],[class*="agentName"],[class*="agent-name"]');
            originTitle = ot ? (ot.textContent || '').replace(/\s+/g, ' ').trim() : '';
          }
          break;
        }
      }
      try { window.__wbsAutoApproveOrigin = { title: originTitle.slice(0, 40), hasRef: !!originItemRef, at: new Date().toISOString() }; } catch (_) {}
      acAutoApprove.lastRunAt = now;
      acAutoApprove.busy = true;
      try { window.__wbsAutoApproveGateTarget = { found: true, title: targetTitle.slice(0, 40), clickedAt: new Date().toISOString() }; } catch (_) {}
      acMonitorLog('(auto-approve)', 'approval-activating', { title: targetTitle.slice(0, 40), source: 'sidebar-tag' });
      // 真实鼠标点击（daemon CDP）：官方拒绝 isTrusted=false 的 click()
      acAutoApproveClickItem(target);
      var waited = 0;
      var tTitle = targetTitle;
      var oTitle = originTitle;
      acAutoApprove.timer = setBuildInterval(function () {
        waited += 1000;
        var still = false;
        var cur;
        try {
          cur = document.querySelectorAll('.cb-agent-card__status-tag, .conversation-item [class*="status-tag"], .conversation-item [class*="statusTag"]');
        } catch (_) { cur = []; }
        for (var k = 0; k < cur.length; k++) {
          var le = (cur[k].textContent || '').trim();
          if (!/(待确认|等待确认|等待允许|待处理|待审批|等待批准|待用户确认|待人工确认|awaiting.*approval|waiting.*approval|needs approval|requires approval)/i.test(le)) continue;
          var ie = cur[k].closest('.conversation-item');
          var te = ie ? ie.querySelector('[class*="title"],[class*="name"],[class*="agentName"],[class*="agent-name"]') : null;
          var tt = te ? (te.textContent || '').replace(/\s+/g, ' ').trim() : '';
          if (!ie || (tt && tTitle && (tt === tTitle || tt.indexOf(tTitle) !== -1 || tTitle.indexOf(tt) !== -1))) { still = true; break; }
        }
        // 官方对后台停留的 pending 会话不渲染可点弹窗：激活后若一直不存在「允许/拒绝」
        // 按钮，继续等待毫无意义 —— 立即判定不可批准并切回原会话。
        var noDialog = false;
        if (still && waited >= 3000) {
          var noBtns = true;
          try {
            var bs = document.querySelectorAll('button');
            for (var b2 = 0; b2 < bs.length; b2++) {
              var bt = (bs[b2].textContent || '').trim().replace(/^\d+\s*/, '');
              if (/^(允许|允许一次|Allow|Yes|同意|批准|确认允许|始终允许|Always allow)$/i.test(bt)) { noBtns = false; break; }
            }
          } catch (_) {}
          noDialog = noBtns;
        }
        if (still && !noDialog && waited < 15000) return;
        if (acAutoApprove.timer) { clearInterval(acAutoApprove.timer); acAutoApprove.timer = null; }
        acMonitorLog('(auto-approve)', still ? (noDialog ? 'approval-no-dialog' : 'approval-timeout') : 'approval-resolved', { title: tTitle.slice(0, 40), waitedMs: waited * 1000 });
        // —— episodes 结果落账：本次 episode 已切过去看过一次，记 visited；no-dialog 额外记 noAction ——
        if (sid) {
          var ecur = acAutoApprove.episodes[sid] || { seenPending: true, since: Date.now() };
          ecur.seenPending = true;
          if (still) {
            ecur.visited = true; // 本次 episode 已切过去看过一次（无论 no-dialog 还是 timeout）→ 之后不再切，直到离开待确认
            if (noDialog) ecur.noAction = true;
          } else {
            delete acAutoApprove.episodes[sid]; ecur = null; // 已离开待确认 → episode 结束并释放
          }
          if (ecur) acAutoApprove.episodes[sid] = ecur;
        }
        // visited 已挡住本 episode 的反复切换，冷却短一些即可
        acAutoApprove.lastRunAt = Date.now() + 3000;
        // 切回原会话：优先复用激活前捕获的 DOM 引用，其次按标题（包含匹配）重查，
        // 全部走真实点击（daemon CDP）。结果写入 window.__wbsAutoApproveRestored 供诊断。
        var originItem = (originItemRef && originItemRef.isConnected) ? originItemRef : null;
        if (!originItem && oTitle) originItem = acAutoApproveItemByTitle(oTitle);
        try {
          window.__wbsAutoApproveRestored = { title: oTitle.slice(0, 40), itemByRef: !!(originItemRef && originItemRef.isConnected), itemByTitle: !!(!((originItemRef && originItemRef.isConnected)) && originItem), at: new Date().toISOString() };
        } catch (_) {}
        if (originItem) acAutoApproveClickItem(originItem);
        acMonitorLog('(auto-approve)', 'approval-restored', { title: oTitle.slice(0, 40), itemFound: !!originItem });
        acAutoApprove.busy = false;
      }, 1000);
    }

    // 每次 discover 心跳调用：释放已“离开待确认”的会话 episode，使下次它再待确认时允许重新切过去。
    // “仍待确认”只认**当拍仍可见的 pending 信号**（侧栏 tag 实时扫 + controller 数据层 resourcePendingInputKind），
    // 不依赖易滞留的 session.status（sidebar 途径可能残留 awaiting-approval）。只有仍待确认的会话才保留 episodes。
    function acAutoApproveReleaseStale() {
      try {
        var stillPending = {};
        // a) 侧栏实时 tag → 匹配到会话 id
        var tags;
        try {
          tags = document.querySelectorAll('.cb-agent-card__status-tag, .conversation-item [class*="status-tag"], .conversation-item [class*="statusTag"]');
        } catch (_) { tags = []; }
        for (var i = 0; i < tags.length; i++) {
          var label = (tags[i].textContent || '').replace(/\s+/g, ' ').trim();
          if (!/(待确认|等待确认|等待允许|待处理|待审批|等待批准|待用户确认|待人工确认|awaiting|pending.*approval|waiting.*approval|needs approval|requires approval)/i.test(label)) continue;
          var item = tags[i].closest('.conversation-item');
          if (!item) continue;
          var sid2 = acPendingItemSessionId(item);
          if (sid2) stillPending[sid2] = true;
        }
        // b) controller 数据层：resourcePendingInputKind 仍置位 → 视为待确认
        Object.keys(acMulti.sessions).forEach(function (id) {
          var s = acMulti.sessions[id];
          if (s && s.resourcePendingInputKind) stillPending[id] = true;
        });
        // c) 清理：不在 stillPending 的 episode 一律释放；title 退化 key 若其标题会话不在 stillPending 也释放
        Object.keys(acAutoApprove.episodes).forEach(function (key) {
          var isId = acMulti.sessions[key];
          if (isId) {
            if (!stillPending[key]) delete acAutoApprove.episodes[key];
            return;
          }
          if (key.indexOf('title:') === 0) {
            var t = key.slice(6);
            var alive = false;
            if (t) {
              Object.keys(acMulti.sessions).forEach(function (id) {
                if (alive || !stillPending[id]) return;
                var st2 = String(acMulti.sessions[id].title || '').replace(/\s+/g, ' ').trim();
                if (st2 && (st2 === t || st2.indexOf(t) !== -1 || t.indexOf(st2) !== -1)) alive = true;
              });
            }
            if (!alive) delete acAutoApprove.episodes[key];
          }
        });
      } catch (_) {}
    }

    var acAutoApproveFastTimer = null;
    function acAutoApproveFastStart() {
      if (acAutoApproveFastTimer) return;
      // 1s 快轮询：只扫侧栏待确认标签（轻量 DOM），出现即尽快进入自动批准，
      // 由 acAutoApprovePendingOnce 的冷却/busy 兜底去重
      acAutoApproveFastTimer = setBuildInterval(function () {
        if (!AC_AUTO_APPROVE_ENABLED || !acRunning || acMulti.mode !== 'multi') return;
        if (!ndAutoObserver) return;
        acAutoApprovePendingOnce();
      }, 1000);
    }
    function acAutoApproveFastStop() {
      if (acAutoApproveFastTimer) { clearInterval(acAutoApproveFastTimer); acAutoApproveFastTimer = null; }
    }

    function acMultiDiscover() {
      if (!acRunning || acMulti.mode !== 'multi') return;
      acMultiProbeSidebarApproval();
      acAutoApproveReleaseStale(); // 释放已离开待确认的会话 episode（在切换决策前）
      acAutoApprovePendingOnce();
      var controllers = [];
      try {
        if (WBS_COMPAT && typeof WBS_COMPAT.findConversationControllers === 'function') {
          controllers = WBS_COMPAT.findConversationControllers(document) || [];
        }
      } catch (_) {}
      var seen = Object.create(null);
      for (var i = 0; i < controllers.length; i++) {
        var session = acMultiBindController(controllers[i]);
        if (session) seen[session.id] = true;
      }
      var now = Date.now();
      if (!acMulti.sessionResource && now >= acMulti.sessionResourceRetryAt) acMultiBindSessionResource();
      if (now >= acMulti.sidebarReconcileAt) {
        acMulti.sidebarReconcileAt = now + 15000;
        acMultiReconcileSidebar();
      }
      Object.keys(acMulti.sessions).forEach(function (id) {
        var current = acMulti.sessions[id];
        if (!current.controller) return;
        // Reuse the existing heartbeat for missed store notifications. Read
        // only controllers with an error; never trigger a continuation here.
        try {
          var live = current.controller.sessionStore.getState();
          if ((live && (live.error || live.warning)) || acErrorSnapshots[id]) {
            acRecordModelRateLimit(acControllerSnapshot(current.controller));
          }
        } catch (_) {}
        if (seen[id]) return;
        // Controller lifetime follows the active view. Detaching it must not
        // delete a background session still reported active by the global list.
        if (now - current.controllerLastDiscoveredAt > 15000) {
          acMultiDetachController(current);
          if (!current.resourceActive) acMultiFinishSession(current);
        }
      });
      if (acRunning) acMulti.discoveryTimer = setBuildTimeout(acMultiDiscover, AC_HEARTBEAT_MS);
      acMultiUpdateStatus(null);
    }

    function acStartMultiMonitor() {
      acMulti.mode = 'multi';
      acStopLegacyMonitor();
      acMulti.generation++;
      var hasResource = acMultiBindSessionResource();
      var hasSidebar = acMultiReconcileSidebar();
      acMulti.sidebarReconcileAt = Date.now() + 15000;
      acMultiDiscover();
      if (!hasResource && !hasSidebar && !Object.keys(acMulti.sessions).length) {
        acMulti.mode = 'none';
        if (acMulti.discoveryTimer) { clearTimeout(acMulti.discoveryTimer); acMulti.discoveryTimer = null; }
        acMultiUnbindSessionResource();
        return false;
      }
      acAutoApproveFastStart();
      acShowStatus();
      return true;
    }

    function acStopMultiMonitor() {
      acMulti.mode = 'none';
      acMulti.generation++;
      acAutoApproveFastStop();
      if (acAutoApprove.timer) { clearInterval(acAutoApprove.timer); acAutoApprove.timer = null; }
      acAutoApprove.busy = false;
      if (acMulti.discoveryTimer) { clearTimeout(acMulti.discoveryTimer); acMulti.discoveryTimer = null; }
      acMultiUnbindSessionResource();
      Object.keys(acMulti.sessions).forEach(function (id) {
        acMultiDetachController(acMulti.sessions[id]);
        acMonitorRegistry.remove(id);
      });
      acMulti.sessions = Object.create(null);
      acMulti.sidebarReconcileAt = 0;
      acMonitorSelectedId = '';
      acScheduleMonitorLogRender();
    }

    function acStartMonitor() {
      if (acStartMultiMonitor()) return;
      acStartLegacyMonitor();
    }

    function acStopMonitor() {
      acStopMultiMonitor();
      acStopLegacyMonitor();
    }

    /** 把已累积日志渲染进开发者工具卡片（buildEnhancePane 重建后恢复显示） */
    function acRenderLog() {
      try {
        var pre = enhancePane && enhancePane.querySelector('#wbs-ac-log');
        if (pre) {
          pre.textContent = acLogLines.length ? acLogLines.join('\n') : '（未开启「会话异常中断」监控时无日志）';
          pre.scrollTop = pre.scrollHeight;
        }
      } catch (e) {}
    }

    var acMonitorSelectedId = '';
    function acMonitorStatusLabel(status) {
      var labels = {
        discovered: '已发现', running: '运行中', pending: '等待中', hydrating: '恢复中', 'awaiting-approval': '等待允许',
        'waiting-new-reply': '等待新回复', settling: '整理中', interrupted: '已中断', sending: '发送中',
        'continue-sent': '已继续', completed: '已完成', stopped: '已停止', idle: '空闲',
        'send-error': '发送失败', 'send-unconfirmed': '未确认', 'input-busy': '输入框占用', unknown: '未知',
      };
      return labels[status] || status || '未知';
    }
    function acMonitorSafeDetail(detail) {
      var src = detail && typeof detail === 'object' ? detail : {};
      var safe = {};
      Object.keys(src).forEach(function (key) {
        if (/text|prompt|content|token|key|path|cookie|account|nickname/i.test(key)) return;
        var value = src[key];
        if (value == null || typeof value === 'function') return;
        safe[key] = typeof value === 'string' ? value.slice(0, 160) : value;
      });
      var out = JSON.stringify(safe);
      return out === '{}' ? '' : out;
    }
    function acRenderMonitorLogModal() {
      var host = aboutPane && aboutPane.querySelector('#wbs-monitor-log-inline');
      if (!host) return;
      var tabs = host.querySelector('.wbs-monitor-log-session-list');
      var list = host.querySelector('.wbs-monitor-log-list');
      if (!tabs || !list) return;
      // 只显示进行中/待处理的真实会话：
    //  - completed/stopped 是终态，不出现在「进行中的会话」；
    //  - id 以 '(' 开头的（(auto-approve)/(sidebar)）是日志通道占位，不作为会话 tab；
    //  - 超过 10 分钟无任何更新的"运行中/已发现"视为已结束（官方背景态回收滞后）。
    var sessions = acMonitorRegistry.list().filter(function (s) {
      if (s.status === 'completed' || s.status === 'stopped') return false;
      if (String(s.id || '').charAt(0) === '(') return false;
      if (!(Number(s.updatedAt) > 0) || Date.now() - Number(s.updatedAt) > 10 * 60 * 1000) return false;
      return true;
    });
      if (!sessions.length) {
        acMonitorSelectedId = '';
        tabs.textContent = '';
        list.textContent = '暂无进行中的会话';
        return;
      }
      if (!sessions.some(function (item) { return item.id === acMonitorSelectedId; })) acMonitorSelectedId = sessions[0].id;
      tabs.textContent = '';
      sessions.forEach(function (session) {
        var tab = document.createElement('button');
        tab.type = 'button';
        tab.className = 'wbs-monitor-log-session-btn' + (session.id === acMonitorSelectedId ? ' active' : '');
        tab.setAttribute('aria-pressed', session.id === acMonitorSelectedId ? 'true' : 'false');
        tab.title = session.id;
        var name = session.title || ('会话 ' + session.id.slice(0, 8));
        tab.textContent = name + ' · ' + acMonitorStatusLabel(session.status);
        tab.addEventListener('click', function () { acMonitorSelectedId = session.id; acRenderMonitorLogModal(); });
        tabs.appendChild(tab);
      });
      var selected = sessions.find(function (item) { return item.id === acMonitorSelectedId; });
      list.textContent = '';
      if (!selected || !selected.logs.length) {
        list.textContent = '该会话暂无操作日志';
        return;
      }
      selected.logs.forEach(function (entry) {
        var row = document.createElement('div');
        row.className = 'wbs-monitor-log-entry';
        var time = new Date(entry.at).toLocaleTimeString();
        var detail = acMonitorSafeDetail(entry.detail);
        row.textContent = '[' + time + '] ' + acMonitorStatusLabel(entry.event) + (detail ? ' · ' + detail : '');
        list.appendChild(row);
      });
      list.scrollTop = list.scrollHeight;
    }

    function wireAutoContinuePane() {
      acRenderLog();
      var logClear = enhancePane && enhancePane.querySelector('#wbs-ac-log-clear');
      if (logClear) {
        logClear.addEventListener('click', function () {
          acLogLines = [];
          acRenderLog();
          acLog('log-cleared');
        });
      }
      var sw = enhancePane && enhancePane.querySelector('#wbs-ac-switch');
      if (sw) {
        sw.addEventListener('change', function () {
          var enabled = this.checked;
          sw.disabled = true;
          api('/api/auto-continue-set', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ enabled: enabled }),
          }).then(function (d) {
            if (!d || !d.ok) throw new Error((d && d.error) || 'daemon 未确认');
            sw.disabled = false;
            applyAutoContinueState(d);
          }).catch(function (e) {
            sw.checked = !enabled;
            toast('设置失败: ' + (e.message || e), true, root);
            syncAutoContinue();
          });
        });
      }
      syncAutoContinue();
    }
    /** 会话模块控件绑定：暂存提示词/消息索引/快捷短语开关 + 快捷短语列表。面板每次打开重建时重绑。 */
    function wireSessionControls() {
      var pane2 = enhancePane;
      if (!pane2) { syncSessionModule(); return; }
      var swS = pane2.querySelector('#wbs-sess-stash');
      if (swS) swS.addEventListener('change', function () { setSessionSwitchWire('stashEnabled', this); });
      var swN = pane2.querySelector('#wbs-sess-message-nav');
      if (swN) swN.checked = !!sessState.messageNav;
      if (swN) swN.addEventListener('change', function () {
        sessState.messageNav = !!this.checked;
        writeMessageNavigationEnabled(sessState.messageNav);
        if (messageNavigation) messageNavigation.setEnabled(sessState.messageNav);
      });
      var swM = pane2.querySelector('#wbs-md-quick-view');
      var swA = pane2.querySelector('#wbs-md-auto-adopt');
      function paintMdOptions() {
        swM.checked = mdqvReadEnabled();
        swA.disabled = !swM.checked;
        swA.checked = swM.checked && mdqvReadAdopt();
        pane2.querySelector('#wbs-md-auto-adopt-hint').textContent = swM.checked
          ? '任务完成后自动打开的 .md 文件也在侧栏预览。' : '需先开启 Markdown 快速查看，原有偏好已保留。';
      }
      if (swM && swA) {
        paintMdOptions();
        swM.addEventListener('change', function () { mdqvWriteEnabled(!!this.checked); paintMdOptions(); });
        swA.addEventListener('change', function () { mdqvWriteAdopt(!!this.checked); paintMdOptions(); });
      }
      var swQ = pane2.querySelector('#wbs-sess-selection-quote');
      if (swQ) swQ.checked = !!sessState.selectionQuote;
      if (swQ) swQ.addEventListener('change', function () {
        sessState.selectionQuote = !!this.checked;
        writeSelectionQuoteEnabled(sessState.selectionQuote);
        if (!sessState.selectionQuote) hideSelectionQuoteButton();
        else scheduleSelectionQuoteButton();
      });
      var swC = pane2.querySelector('#wbs-sess-composer-stats');
      if (swC) {
        swC.checked = !!sessState.composerStats;
        swC.addEventListener('change', function () {
          sessState.composerStats = !!this.checked;
          writeComposerStatsEnabled(sessState.composerStats);
          if (composerStats) composerStats.setEnabled(sessState.composerStats);
        });
      }
      var swF = pane2.querySelector('#wbs-sess-fork');
      if (swF) {
        swF.checked = sessState.fork;
        swF.addEventListener('change', function () {
          sessState.fork = !!this.checked;
          writeForkEnabled(sessState.fork);
          syncForkButtons();
        });
      }
      var swP = pane2.querySelector('#wbs-sess-phrase');
      if (swP) swP.addEventListener('change', function () { setSessionSwitchWire('phraseEnabled', this); });
      // 中文思考：走独立路由（注入的是官方「全局自定义指令」，不存 wbs.session 域）
      var swZ = pane2.querySelector('#wbs-sess-zh-reasoning');
      if (swZ) {
        enhanceRead(swZ, function () { return api('/api/zh-reasoning'); }, function (d) {
          if (typeof d.enabled !== 'boolean') throw new Error('读取失败');
          swZ.checked = d.enabled;
        });
        swZ.addEventListener('change', function () {
          var el = this;
          var enabled = !!el.checked;
          el.disabled = true;
          api('/api/zh-reasoning-set', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ enabled: enabled }),
          }).then(function (d) {
            if (!d || !d.ok) throw new Error((d && d.error) || 'daemon 未确认');
            el.checked = !!d.enabled;
            toast(enabled
              ? '已开启中文思考（写入全局自定义指令，所有会话生效；新会话立即生效）'
              : '已关闭中文思考', false, root);
          }).catch(function (e) {
            toast('设置失败: ' + (e.message || e), true, root);
            el.checked = !enabled;
          }).finally(function () { el.disabled = false; });
        });
      }
      var batchBtn = pane2.querySelector('#wbs-qp-batch');
      if (batchBtn) batchBtn.addEventListener('click', function () { sessState.qpBatch = true; sessState.qpSel = {}; renderQpList(); });
      var doneBtn = pane2.querySelector('#wbs-qp-done');
      if (doneBtn) doneBtn.addEventListener('click', function () { sessState.qpBatch = false; sessState.qpSel = {}; renderQpList(); });
      var allBtn = pane2.querySelector('#wbs-qp-checkall');
      if (allBtn) allBtn.addEventListener('click', function () {
        var allSelected = sessState.phrases.length && Object.keys(sessState.qpSel).length === sessState.phrases.length;
        sessState.qpSel = {};
        if (!allSelected) {
          for (var i = 0; i < sessState.phrases.length; i++) sessState.qpSel[sessState.phrases[i].id] = 1;
        }
        renderQpList();
      });
      var batchCopy = pane2.querySelector('#wbs-qp-copy');
      if (batchCopy) batchCopy.addEventListener('click', function () {
        var selected = sessState.phrases.filter(function (phrase) { return !!sessState.qpSel[phrase.id]; });
        if (!selected.length) { acWeak('请先勾选要复制的短语'); return; }
        copyPlainText(selected.map(function (phrase) { return phrase.text; }).join('\n')).then(function () {
          toast('已复制 ' + selected.length + ' 条快捷短语', false, root);
        }).catch(function (error) { toast(error.message || '复制失败', true, root); });
      });
      var batchExport = pane2.querySelector('#wbs-qp-export');
      if (batchExport) batchExport.addEventListener('click', function () {
        var ids = Object.keys(sessState.qpSel);
        if (!ids.length) { acWeak('请先勾选要导出的短语'); return; }
        openSecureTransferModal({
          title: '导出快捷短语',
          requirePassword: true,
          confirmText: '导出',
          hint: '将加密导出 ' + ids.length + ' 条快捷短语。',
          onConfirm: function (password) { return api('/api/quick-phrases/export', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ ids: ids, password: password }),
          }).then(function (result) {
            downloadTransfer(result, 'WorkDaddy-quick-phrases.json');
            toast('已导出 ' + result.count + ' 条快捷短语（已加密）', false, root);
          }); },
        });
      });
      var batchDel = pane2.querySelector('#wbs-qp-batch-del');
      if (batchDel) batchDel.addEventListener('click', function () {
        var ids = Object.keys(sessState.qpSel);
        if (!ids.length) { acWeak('请先勾选要删除的短语'); return; }
        confirmQpDelete(ids);
      });
      var importBtn = pane2.querySelector('#wbs-qp-import');
      var importFile = pane2.querySelector('#wbs-qp-import-file');
      if (importBtn && importFile) {
        importBtn.addEventListener('click', function () { importFile.click(); });
        importFile.addEventListener('change', function (event) {
          var file = event.target && event.target.files && event.target.files[0];
          event.target.value = '';
          if (!file) return;
          readTransferFile(file).then(function (content) {
            openSecureTransferModal({
              title: '导入快捷短语',
              requirePassword: true,
              confirmText: '导入',
              hint: '输入导出时设置的密码；已有的相同短语会自动跳过。',
              onConfirm: function (password) { return api('/api/quick-phrases/import', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ content: content, password: password }),
              }).then(function (result) {
                applySessionModule(result);
                toast('已导入 ' + result.imported + ' 条快捷短语' + (result.skipped ? '，跳过 ' + result.skipped + ' 条' : ''), false, root);
              }); },
            });
          }).catch(function (error) { toast(error.message || '读取文件失败', true, root); });
        });
      }
      var addBtn = pane2.querySelector('#wbs-qp-add');
      if (addBtn) addBtn.addEventListener('click', function () { openQpEdit(null); });
      syncSessionModule(); // 每次面板打开拉取最新开关与短语（含外部修改）
    }
    function syncAutoContinue() {
      var sw = enhancePane && enhancePane.querySelector('#wbs-ac-switch');
      if (sw) enhanceRead(sw, function () { return api('/api/auto-continue'); }, applyAutoContinueState);
    }
    function applyAutoContinueState(d) {
      // UI 同步（增强页可能未构建，不影响监控运行）
      var card = enhancePane && enhancePane.querySelector('#wbs-ac-card');
      var acRow = enhancePane && enhancePane.querySelector('#wbs-ac-row');
      var sw = enhancePane && enhancePane.querySelector('#wbs-ac-switch');
      if (card && acRow && sw) {
        if (!d.platformSupported || !AC_SUPPORTED) { acRow.style.display = 'none'; }
        else { acRow.style.display = ''; sw.checked = !!d.enabled; }
      }
      // 监控启停（与 UI 解耦：开关开着，监控就必须在跑，无论面板是否打开）
      syncAutoContinueMonitor(d);
    }
    /** 按 daemon 状态启动/停止监控（注入后、增强页构建时、开关切换时都会调用） */
    function syncAutoContinueMonitor(d) {
      if (!d) return;
      if (!d.platformSupported || !AC_SUPPORTED) {
        if (acRunning) { acRunning = false; acLog('monitor-stop-by-state', { reason: 'unsupported' }); acStopMonitor(); }
        return;
      }
      if (d.enabled && !acRunning) { acRunning = true; acLog('monitor-start-by-state'); acStartMonitor(); }
      else if (!d.enabled && acRunning) { acRunning = false; acLog('monitor-stop-by-state'); acStopMonitor(); }
    }
    /** 注入后无条件检查一次开关状态（不依赖打开增强页），根除"开关开着但监控没跑" */
    function ensureAutoContinueMonitor() {
      api('/api/auto-continue').then(function (d) {
        if (d && d.ok) syncAutoContinueMonitor(d);
      }).catch(function () {});
    }
    /** 每次打开面板时校验：开关开着但本地自定义指令块已丢失（外部重写/误删）→ 请求 daemon 补写（不弹 toast） */
    function acCheckPromptOnOpen() {
      api('/api/auto-continue').then(function (d) {
        if (!d || !d.ok) return;
        if (d.enabled && !d.promptBlockPresent) {
          acLog('prompt-block-lost-restore');
          api('/api/auto-continue-set', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ enabled: true }),
          }).then(function (r) {
            if (r && r.ok) applyAutoContinueState(r); // 补写指令块并保持监控开启（无 toast）
          }).catch(function () {});
        }
      }).catch(function () {});
    }

    // reinject/刷新时销毁监控，避免叠加 observer/timer
    registerDisposer(function () {
      closeRotationNotice();
      acRunning = false;
      acStopMonitor();
      stopNoDisturbAutoApprove();
      stopUntilDoneCheck();
      if (acMonitorLogFrame != null) {
        try {
          var cancelFrame = window.cancelAnimationFrame || clearTimeout;
          cancelFrame(acMonitorLogFrame);
        } catch (e) {}
        acMonitorLogFrame = null;
      }
      if (acStatusTimer) { clearTimeout(acStatusTimer); acStatusTimer = null; }
    });

    /* —— 弹窗自动点允许（兜底，默认关）—— */
    function startNoDisturbAutoApprove() {
      if (ndAutoObserver) return;
      var doc = (window && window.document) || document;
      if (!doc || !doc.body) return;
      ndScanRoots = [];
      ndAutoObserver = new MutationObserver(function (records) {
        for (var i = 0; i < records.length; i++) ndQueueScanRoot(records[i].target);
        scheduleNdScan();
      });
      ndAutoObserver.observe(doc.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['aria-disabled', 'disabled', 'class', 'hidden', 'style', 'data-state', 'data-status'],
      });
      ndQueueScanRoot(doc.body);
      scheduleNdScan();
    }
    function stopNoDisturbAutoApprove() {
      if (ndAutoObserver) { ndAutoObserver.disconnect(); ndAutoObserver = null; }
      if (ndScanTimer) { clearTimeout(ndScanTimer); ndScanTimer = null; }
      ndScanRoots = [];
    }
    function scheduleNdScan() {
      if (ndScanTimer) clearTimeout(ndScanTimer);
      ndScanTimer = setTimeout(scanNoDisturbApproval, 120);
    }
    function ndQueueScanRoot(node) {
      if (!node) return;
      var el = node.nodeType === 1 ? node : node.parentElement;
      if (!el) return;
      // Prefer stable semantic dialog/task boundaries; fall back to a shallow
      // ancestor so a background card is scanned without walking the whole body.
      var root = el.closest && el.closest('[role="dialog"],[data-conversation-id],[data-root-id],' +
        '[class*="_dialog_"],[class*="_modal_"],[class*="_permission_"],[class*="_confirm_"],' +
        '[class*="_decision_"],[class*="_approval_"],[class*="_question_"],[class*="_ask_"],' +
        '[class*="permission-dialog"],[class*="confirm-dialog"],[class*="decision-dialog"],' +
        '[class*="approval"],[class*="permission"],[class*="confirm"]');
      if (!root) {
        root = el;
        for (var i = 0; i < 4 && root.parentElement; i++) root = root.parentElement;
      }
      if (ndScanRoots.indexOf(root) < 0) ndScanRoots.push(root);
      if (ndScanRoots.length > 24) ndScanRoots.shift();
    }
    // Kept as a small compatibility helper for older diagnostic harnesses;
    // background cards are intentionally allowed through the structured gate.
    function ndVisible(el) {
      return !!(el && el.getClientRects && el.getClientRects().length && el.offsetParent !== null);
    }
    // 仅在确认类弹窗容器内自动点，宁可漏点也不错点。语境判定两通道：
    //  A. 关键词语境（老客户端 + 沙箱外执行命令兜底文案），向上至多 8 层
    //  B. 结构化语境（WorkBuddy AI 拦截卡）：近层容器（≤3 层）内同时存在
    //     「精确 once 允许选项」（允许/Allow/同意/…）+「拒绝选项」（拒绝/Deny），
    //     且容器不含积分/资费等扣费弹窗文案（图片/视频生成等确认弹窗绝不自动点——
    //     它们只有「确认/始终允许/拒绝」，没有独立「允许」选项，天然不命中）。
    //  注意（1.0.16）：WorkBuddy AI 拦截卡选项按钮文本带序号前缀（如「1允许」「2本次会话内始终允许」），
    //  once 匹配必须先规范化（去序号）；文件拦截文案是「检测到受保护文件修改」等，已补进关键词表。
    //  注意（WorkBuddy 5.5.4）：敏感凭据路径不再走沙箱拦截卡，而走独立的
    //  「敏感凭证保护」卡（interceptType=sensitive-protection），其允许选项文案是
    //  「允许访问」/「允许加密访问（推荐）」，且 ingress-protect-only 场景下只有后者——
    //  旧规则只认精确的「允许」，这类卡会一直挂着不点。文案表已补齐（见 ND_ALLOW_ONCE_LABELS）。
    //  该卡同样是 <button> + 序号 span + 文案 span，结构与沙箱拦截卡一致，无需额外选择器适配。
    // 文案表统一取自顶层常量（ND_*_HINTS / ND_ALLOW_*_LABELS），此处只做局部别名，
    // 避免扫描逻辑与纯函数判定各写一份正则后再次漂移。
    var ND_CONFIRM_PATTERN = ND_CONFIRM_HINTS;
    var ND_CREDIT_PATTERN = ND_CREDIT_HINTS;
    var ND_DENY_WORD = ND_DENY_HINTS;
    var ND_ONCE_LABEL = ND_ALLOW_ONCE_LABELS;
    function ndNormalizeLabel(t) {
      return String(t || '').trim().replace(/^\d+\s*/g, '');
    }
    // 容器是否构成「允许+拒绝」决策组：含 ≥2 个按钮，且其中一个是精确 once 允许选项
    function ndIsDecisionGroup(box) {
      var opts = box.querySelectorAll('button');
      if (!opts || opts.length < 2 || opts.length > ND_MAX_DECISION_BUTTONS) return false;
      for (var i = 0; i < opts.length; i++) {
        if (ND_ONCE_LABEL.test(ndNormalizeLabel(opts[i].textContent || ''))) return true;
      }
      return false;
    }
    function ndClassifyApprovalCandidate(value) {
      if (typeof classifyNoDisturbApprovalCandidate === 'function') return classifyNoDisturbApprovalCandidate(value);
      var input = value || {};
      var label = String(input.label || '').trim().replace(/^\d+\s*/, '');
      var kind = ND_ALLOW_SESSION_LABELS.test(label) ? 'session' :
        (ND_ALLOW_ONCE_LABELS.test(label) || (/^Yes/i.test(label) && label.length < 24) ? 'once' : null);
      if (!kind || input.disabled || input.ariaDisabled) return null;
      var context = String(input.context || '').slice(0, 700);
      if (input.creditSeen || ND_CREDIT_PATTERN.test(context)) return null;
      return ND_CONFIRM_PATTERN.test(context) || (input.hasDeny === true && input.hasOnce === true && input.buttonCount >= 2 && input.buttonCount <= ND_MAX_DECISION_BUTTONS) ? kind : null;
    }
    function ndSessionIdForNode(node) {
      try {
        var owner = node && node.closest && node.closest('[data-conversation-id],[data-root-id]');
        return owner && (owner.getAttribute('data-conversation-id') || owner.getAttribute('data-root-id')) || '';
      } catch (_) { return ''; }
    }
    function ndApprovalContext(button) {
      var box = button;
      var text = '';
      var hasDeny = false;
      var count = 0;
      var creditSeen = false;
      for (var depth = 0; depth < 8 && box; depth++) {
        box = box.parentElement;
        if (!box) break;
        var buttons = box.querySelectorAll('button');
        count = buttons ? buttons.length : 0;
        // 逃出卡片就停：祖先容器（消息列表 / BODY）按钮数量必然远超卡片量级。
        // 必须停，否则：① 祖先文本前 700 字里出现「积分/费用/金额」等词，会把整个候选
        // 误判成扣费弹窗而永不点击（历史故障：弹窗一个都点不动）；② 关键词命中变成
        // 「整段会话开头恰好含关键词」的碰运气。
        if (count > ND_MAX_DECISION_BUTTONS) break;
        var current = String(box.textContent || '');
        if (current.length > 700) current = current.slice(0, 700);
        text = current;
        if (ND_CREDIT_PATTERN.test(current)) creditSeen = true;
        hasDeny = ND_DENY_WORD.test(current);
        var hasOnce = ndIsDecisionGroup(box);
        var kind = ndClassifyApprovalCandidate({
          label: button.textContent || '',
          context: current,
          hasDeny: hasDeny,
          buttonCount: count,
          hasOnce: hasOnce,
          creditSeen: creditSeen,
          disabled: button.disabled,
          ariaDisabled: button.getAttribute('aria-disabled') === 'true',
        });
        if (kind) return { kind: kind, context: current, box: box };
      }
      return { kind: null, context: text, box: box };
    }
    function scanNoDisturbApproval() {
      var doc = (window && window.document) || document;
      if (!doc) return;
      var roots = (typeof ndScanRoots !== 'undefined' && ndScanRoots.length) ? ndScanRoots.splice(0, ndScanRoots.length) : [doc.body];
      var seen = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
      for (var r = 0; r < roots.length; r++) {
        var root = roots[r];
        if (!root || !root.querySelectorAll || (doc.documentElement && !doc.documentElement.contains(root))) continue;
        var btns = root.querySelectorAll('button');
        for (var i = 0; i < btns.length; i++) {
          var b = btns[i];
          if (seen && seen.has(b)) continue;
          if (seen) seen.add(b);
          if (b.getAttribute('data-nd-auto')) continue;
          var t = ndNormalizeLabel(b.textContent || '');
          if (!t) continue;
          var approval = ndApprovalContext(b);
          if (!approval.kind) continue;
          b.setAttribute('data-nd-auto', '1');
          var sessionId = ndSessionIdForNode(b);
          // The viewer represents active Auto-Continue sessions only; do not
          // create a permanent tab for a one-off approval when that monitor is off.
          if (sessionId && acRunning && acMulti.sessions[sessionId]) {
            acMonitorLog(sessionId, 'approval-clicked', { kind: approval.kind, source: 'dom' });
          }
          toNdAudit(approval.kind, t);
          try { if (b.click) b.click(); } catch (e) {}
        }
      }
    }
    function toNdAudit(kind, matched) {
      api('/api/no-disturb-audit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'approve', matched: kind + ':' + matched }), // eslint-disable-line no-unused-vars
      }).catch(function () {});
    }

    // 旧客户端无控制器时的休眠兜底：只检查当前激活会话的 DOM 信号。
    // 正常路径由 isAnySessionBusy() 通过所有已发现 ConversationController 判断，
    // 因此这里只保留兼容旧版 DOM 的最后降级分支。
    function isSessionBusy(lockedId) {
      try {
        var activeId = acActiveConversationId();
        // 无任何激活会话（或锁定的会话已不是当前会话）→ 视为该会话已结束
        if (!activeId) return { busy: false, sessionId: activeId || '' };
        if (lockedId && String(lockedId) !== String(activeId)) return { busy: false, sessionId: activeId };
        // 停止按钮（5.4.4 实测）：发送按钮在生成中变身为 cr-send-button--sending/--stop，aria-label=「停止」，
        // 位于输入区 cr-input-toolbar（全局唯一当前会话输入区）；兜底 cr-btn-stop/cb-stop/_stop_。
        var stops = document.querySelectorAll(
          '.cr-send-button.cr-send-button--sending,' +
          '.cr-send-button[class*="--stop"],' +
          '[aria-label*="停止"],[aria-label*="stop"],' +
          '[class*="cr-btn-stop"],[class*="cb-stop"],[class*="_stop_"]'
        );
        // 只认可见的（生成中场必然可见）
        for (var si = 0; si < stops.length; si++) {
          var rc = stops[si].getBoundingClientRect();
          if (rc.height > 0 && rc.width > 0) return { busy: true, sessionId: activeId };
        }
        // 兜底：当前会话消息区内 reasoning streaming 存在
        var rootEl = document.querySelector('.cr-message-list, .cr-conversation-timeline, .conversation-timeline');
        var container = rootEl || document;
        var secs = container.querySelectorAll ? container.querySelectorAll(
          'section[class*=_assistantReasoning_][class*=_streaming_],' +
          '[class*="_assistantReasoning_"][data-wbs-theme-state="streaming"]'
        ) : [];
        if (secs.length > 0) return { busy: true, sessionId: activeId };
        return { busy: false, sessionId: activeId };
      } catch (e) { return { busy: false, sessionId: acActiveConversationId ? acActiveConversationId() : '' }; }
    }
    // until-done 模式：轮询所有已发现会话；全部结束后自动恢复 allow。
    var sleepUntilDoneSession = null; // 兼容旧字段；全量模式不再锁定单一会话
    function discoverSleepSessionBusy() {
      var controllers = [];
      try {
        if (WBS_COMPAT && typeof WBS_COMPAT.findConversationControllers === 'function') {
          controllers = WBS_COMPAT.findConversationControllers(document) || [];
        }
      } catch (_) {}
      var seen = Object.create(null);
      var busy = false;
      var now = Date.now();
      for (var i = 0; i < controllers.length; i++) {
        var controller = controllers[i];
        var id = controller && controller.conversationId ? String(controller.conversationId) : '';
        if (!id) continue;
        seen[id] = true;
        var cached = sleepSessionCache[id] || (sleepSessionCache[id] = { controller: controller, lastSeen: now, wasBusy: false });
        cached.controller = controller;
        cached.lastSeen = now;
        var snapshot = acControllerSnapshot(controller);
        cached.wasBusy = !!(snapshot && (snapshot.busy || snapshot.blocked || snapshot.hydrating));
        if (cached.wasBusy) busy = true;
      }
      Object.keys(sleepSessionCache).forEach(function (id) {
        var cached = sleepSessionCache[id];
        if (seen[id]) return;
        // Virtualized background conversations may be absent for one scan.
        if (cached.wasBusy && now - cached.lastSeen < 15000) busy = true;
        else if (now - cached.lastSeen >= 15000) delete sleepSessionCache[id];
      });
      return busy;
    }
    function isAnySessionBusy() {
      var ids = Object.keys(acMulti.sessions);
      if (ids.length) {
        for (var i = 0; i < ids.length; i++) {
          var session = acMulti.sessions[ids[i]];
          if (session && session.resourceActive) return true;
          var snapshot = session && session.controller ? acControllerSnapshot(session.controller) : null;
          if (snapshot && (snapshot.busy || snapshot.blocked || snapshot.hydrating)) return true;
        }
        return discoverSleepSessionBusy();
      }
      if (discoverSleepSessionBusy()) return true;
      return !!isSessionBusy(null).busy;
    }
    function startUntilDoneCheck() {
      if (sleepUntilDoneCheck) return;
      sleepUntilDoneSession = null;
      sleepUntilDoneCheck = setBuildInterval(function () {
        if (!alive) { stopUntilDoneCheck(); return; }
        if (sleepMode !== 'until-done') { stopUntilDoneCheck(); return; }
        if (!sleepState.writing && !isAnySessionBusy()) {
          // 自动恢复和面板操作共用写锁，避免覆盖刚选中的持续唤醒。
          stopUntilDoneCheck();
          postSleepMode('allow', false, true);
        }
      }, 3000);
    }
    function stopUntilDoneCheck() {
      if (sleepUntilDoneCheck) { clearInterval(sleepUntilDoneCheck); sleepUntilDoneCheck = null; }
      sleepUntilDoneSession = null;
      sleepSessionCache = Object.create(null);
    }
    // 决策开关绑定迁移到 wireEnhancePane()（元素位于增强 pane）

    // 渲染账号列表
    function fmtDateTime(ts) {
      if (!ts) return '-';
      var d = new Date(ts);
      var p = function (n) { return String(n).padStart(2, '0'); };
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    }

    function fmtDateTimeSeconds(ts) {
      if (!ts) return '-';
      var d = new Date(ts);
      var p = function (n) { return String(n).padStart(2, '0'); };
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
    }

    function fmtCredits(value) {
      if (value === null || value === undefined || value === '') return '-';
      var n = Number(value);
      if (!isFinite(n)) return '-';
      return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function fmtCreditExpiry(ts) {
      if (!ts) return '有效期未知';
      var diff = Number(ts) - Date.now();
      if (diff <= 0) return '已过期';
      var minute = 60 * 1000;
      var hour = 60 * minute;
      var day = 24 * hour;
      if (diff < hour) return '剩余 ' + Math.max(1, Math.ceil(diff / minute)) + ' 分钟';
      if (diff < day) return '剩余 ' + Math.ceil(diff / hour) + ' 小时';
      if (diff < 30 * day) return '剩余 ' + Math.ceil(diff / day) + ' 天';
      return '剩余 ' + Math.ceil(diff / day) + ' 天';
    }

    function creditTip(segment) {
      var amount = fmtCredits(segment.remaining) + ' 积分';
      var source = segment.source === 'meter' ? '基础用量'
        : segment.source === 'package' ? '赠送与加量包'
        : segment.source;
      var expiry = fmtCreditExpiry(segment.expiresAt);
      var expiryLine = segment.expiresAt
        ? '到期时间 ' + fmtDateTime(segment.expiresAt) + '（' + expiry + '）'
        : '到期时间（' + expiry + '）';
      return (source || '积分') + '\n' + amount + '\n' + expiryLine;
    }

    function creditBarHtml(credits, segments) {
      var list = Array.isArray(segments) ? segments.filter(function (s) { return s && Number(s.remaining) > 0; }) : [];
      if (!list.length && Number(credits) > 0) {
        list = [{ remaining: Number(credits), total: Number(credits), expiresAt: null, source: '积分' }];
      }
      if (!list.length) return Number(credits) === 0 ? '' : '<div class="wbs-credit-empty">暂无可用积分</div>';
      var total = list.reduce(function (sum, s) { return sum + Math.max(0, Number(s.remaining) || 0); }, 0) || 1;
      var cells = list.map(function (segment) {
        var amount = Math.max(0, Number(segment.remaining) || 0);
        var weight = Math.max(0.008, amount / total);
        var tip = creditTip(segment);
        var attrTip = esc(tip).replace(/"/g, '&quot;');
        return '<span class="wbs-credit-segment" style="--wbs-credit-alpha:' + creditOpacity(segment.expiresAt ? (Number(segment.expiresAt) - Date.now()) / 86400000 : null).toFixed(5) + ';flex:' + weight.toFixed(4) + ' 1 0" title="' + attrTip + '" data-tip="' + attrTip + '" aria-label="' + attrTip + '"></span>';
      }).join('');
      return '<div class="wbs-credit-bar" role="img" aria-label="积分到期分布">' + cells + '</div>';
    }

    function todayUsageHtml(a) {
      var usage = a && a.todayUsage;
      if (!usage || usage.synced !== true) return '';
      var used = Number(usage.used);
      if (!isFinite(used) || used <= 0) return '';
      return '<span class="wbs-usage-tag"><span data-wbs-i18n-skip>' + panelText('今日已用','Used today') + '</span><b>' + fmtCredits(used).replace(/\.00$/, '') + '</b></span>';
    }

    function accountStatusTagsHtml(a) {
      var tags = todayUsageHtml(a);
      return tags ? '<span class="wbs-account-tags">' + tags + '</span>' : '';
    }

    function checkinBadgeHtml(a) {
      var tag = checkinHtml(a);
      return tag ? '<span class="wbs-checkin-slot">' + tag + '</span>' : '';
    }

    // 账号健康徽标（F2）。只负责「把 4 态翻成人话」，**不做任何判据** ——
    // 判据只有 scripts/account-health.js 一份（daemon 通过 /api/accounts 的 a.health 下发）。
    // 剩余冷却时间放 title 里而不是徽标正文：徽标是 10px 小字，塞进数字会把三行都挤坏；
    // 而 title 不参与 i18n 文本节点走查，不用为它造一个带占位符的词条。
    function healthBadgeHtml(a) {
      var h = a && a.health;
      var state = h && h.state;
      if (!state || state === 'ok') return '';
      var text;
      if (state === 'needs_reauth') text = '需重新登录';
      else if (state === 'disabled') text = h.manualDisabled === true ? '已手动停用' : '已停用';
      else if (h.kind === 'quota_hard') text = '额度已用尽';
      else if (h.kind === 'model_blocked') text = '模型额度已满';
      else text = '限流中';
      var why = String(h.reason || '');
      var minutes = Number(h.remainingMs) > 0 ? Math.max(1, Math.ceil(Number(h.remainingMs) / 60000)) : 0;
      var title = why + (minutes ? (why ? ' · ' : '') + '约 ' + minutes + ' 分钟后可重试' : '');
      return '<span class="wbs-badge wbs-health-' + String(state).replace(/_/g, '-') + '" title="' + escAttr(title) + '">' + esc(text) + '</span>';
    }

    function modelRateLimitTip(record) {
      var name = String(record && (record.modelName || record.modelId) || '未知模型');
      var info = modelRateLimitResetInfo(record);
      return name + '\n' + wbsTranslateString('预计解封：', WBS_LANGUAGE) + info.text + info.remaining;
    }

    // 同一模型可能以「hy4.1-flash」与「hy4.1-flash-paid」两种 modelId 各落一条，
    // 解封时间完全相同却在弹窗重复展示。按基础模型名归并，优先保留信息更完整的一条。
    function dedupeModelRateLimits(records) {
      var list = Array.isArray(records) ? records.filter(function (r) {
        return r && r.modelId;
      }) : [];
      var byKey = {}, order = [];
      list.forEach(function (r) {
        var key = String(r.modelId).replace(/-paid$/i, '').toLowerCase();
        if (!byKey[key]) { byKey[key] = r; order.push(key); return; }
        var prev = byKey[key], prevScore = (prev.resetAt ? 4 : 0) +
          (/-paid$/i.test(String(prev.modelId)) ? 2 : 0) + (Number(prev.observedAt) || 0) / 1e12;
        var nextScore = (r.resetAt ? 4 : 0) +
          (/-paid$/i.test(String(r.modelId)) ? 2 : 0) + (Number(r.observedAt) || 0) / 1e12;
        if (nextScore >= prevScore) byKey[key] = r;
      });
      return order.map(function (k) { return byKey[k]; });
    }
    // 官方未给解封时刻（resetAt 为空）的记录，按与 account-health 相同的 10 分钟窗口展示：
    // 上游 1.2.8 要求库里「时间未知 ⇒ 只记不删」，故过期过滤和解封推算只放展示层，
    // 避免徽标永久残留、弹窗永远显示「时间未知」。
    var WBS_RATE_LIMIT_UNKNOWN_WINDOW_MS = 10 * 60 * 1000;
    function activeModelRateLimits(records) {
      var now = Date.now();
      return dedupeModelRateLimits(records).filter(function (r) {
        if (!r) return false;
        var reset = Number(r.resetAt) || 0;
        if (reset > 0) return reset > now;
        var obs = Number(r.observedAt) || 0;
        return obs > 0 && (now - obs) < WBS_RATE_LIMIT_UNKNOWN_WINDOW_MS;
      });
    }
    function modelRateLimitResetInfo(record) {
      var reset = Number(record && record.resetAt) || 0;
      if (reset > 0) return { text: fmtDateTimeSeconds(reset), remaining: '（' + wbsTranslateString(fmtCreditExpiry(reset), WBS_LANGUAGE) + '）' };
      var obs = Number(record && record.observedAt) || Date.now();
      var estimate = obs + WBS_RATE_LIMIT_UNKNOWN_WINDOW_MS;
      return {
        text: fmtDateTimeSeconds(estimate) + wbsTranslateString('（推算）', WBS_LANGUAGE),
        remaining: '（' + wbsTranslateString(fmtCreditExpiry(estimate), WBS_LANGUAGE) + '）',
      };
    }
    function modelRateLimitBadgeHtml(a) {
      var records = activeModelRateLimits(a && a.modelRateLimits);
      if (!records.length) return '';
      var label = records.length === 1 ? wbsTranslateString('模型限流', WBS_LANGUAGE) : wbsTranslateString('模型限流·', WBS_LANGUAGE) + records.length;
      // 一句摘要即可；多行详情交给富悬浮弹层，窄面板下不会被原生 tooltip 撑乱。
      var attr = esc(label + ' · ' + wbsTranslateString('查看详情', WBS_LANGUAGE)).replace(/"/g, '&quot;');
      var uid = escAttr(a && a.uid || '');
      return '<span class="wbs-model-rate-limit-slot"><button type="button" class="wbs-model-rate-limit wbs-ck wbs-checkin-tag ok" data-uid="' + uid + '" title="' + attr + '" aria-label="' + attr + '" aria-controls="wbs-status-popover" aria-expanded="false">' + esc(label) + '</button></span>';
    }

    function modelRateLimitPopoverHtml(account) {
      var records = activeModelRateLimits(account && account.modelRateLimits);
      var rows = records.map(function (record) {
        var name = String(record.modelName || record.modelId || '未知模型');
        var info = modelRateLimitResetInfo(record);
        return '<div class="wbs-daily-detail wbs-model-rate-limit-detail"><i class="rate-limit"></i>' +
          '<span>' + wbsTranslateString('模型限流', WBS_LANGUAGE) + '</span><b class="wbs-model-rate-limit-model">' + esc(name) + '</b>' +
          '<span>' + wbsTranslateString('预计解封', WBS_LANGUAGE) + '</span><b class="wbs-model-rate-limit-reset">' + esc(info.text + info.remaining) + '</b></div>';
      }).join('');
      return '<div class="wbs-daily-popover-head"><strong>' + wbsTranslateString('模型频率限制', WBS_LANGUAGE) + '</strong><span>' + wbsTranslateString('账号状态', WBS_LANGUAGE) + '</span></div>' +
        (rows || '<div class="wbs-daily-popover-empty">' + wbsTranslateString('当前没有有效的模型限流记录', WBS_LANGUAGE) + '</div>');
    }

    function modelRateLimitSummaryPopoverHtml(accounts) {
      var groups = [];
      (Array.isArray(accounts) ? accounts : []).forEach(function (account) {
        var records = activeModelRateLimits(account && account.modelRateLimits);
        if (!records.length) return;
        var rawAccountName = String(account.nickname || account.phone || account.uin || account.uid || '未命名账号');
        var accountName = state.mask ? maskAccountName(rawAccountName) : rawAccountName;
        var rows = records.map(function (record) {
          var name = String(record.modelName || record.modelId || '未知模型');
          var info = modelRateLimitResetInfo(record);
          return '<div class="wbs-model-rate-limit-summary-row"><b class="wbs-model-rate-limit-model">' + esc(name) + '</b><span class="wbs-model-rate-limit-reset-label">' + wbsTranslateString('预计解封', WBS_LANGUAGE) + '</span><b class="wbs-model-rate-limit-reset">' + esc(info.text + info.remaining) + '</b></div>';
        }).join('');
        groups.push('<section class="wbs-model-rate-limit-account-group"><div class="wbs-model-rate-limit-account-head"><strong>' + esc(accountName) + '</strong><span>' + records.length + wbsTranslateString(' 个模型', WBS_LANGUAGE) + '</span></div>' + rows + '</section>');
      });
      return '<div class="wbs-daily-popover-head"><strong>' + wbsTranslateString('模型频率限制', WBS_LANGUAGE) + '</strong><span>' + wbsTranslateString('{n} 个账号', WBS_LANGUAGE).replace('{n}', groups.length) + '</span></div>' +
        (groups.join('') || '<div class="wbs-daily-popover-empty">' + wbsTranslateString('当前没有有效的模型限流记录', WBS_LANGUAGE) + '</div>');
    }

    function accountActivityDetailHtml(a) {
      var parts = [];
      if (!WBS_PROFILE_IS_AI && CAPS.checkin !== false) {
        var checkin = a && a.checkin;
        var checked = !!(checkin && checkin.ok && !checkin.inactive);
        parts.push('<span>' + (checked ? panelText('今日已签到', 'Checked in today') : panelText('今日未签到', 'Not checked in today')) + '</span>');
      }
      if (!WBS_PROFILE_IS_AI && CAPS.growthDaily) {
        var value = a && a.activityStreak;
        if (!isKnownActivityStreak(value) && a && a.dailyProgress && isKnownActivityStreak(a.dailyProgress.streak)) value = a.dailyProgress.streak;
        var label = isKnownActivityStreak(value)
          ? panelText('连续登录 ' + value.days + ' 天', 'Streak ' + value.days + ' days')
          : (value && value.status === 'unavailable' ? panelText('连续登录读取失败', 'Streak unavailable') : panelText('连续登录读取中', 'Loading streak'));
        parts.push('<span>' + label + '</span>');
      }
      return parts.join('<span class="wbs-activity-sep" aria-hidden="true">·</span>');
    }
    function paintAccountDetailActivity(card, account) {
      if (dashboard) dashboard.schedule();
      var node = card && card.querySelector('.wbs-detail-activity');
      if (node) node.innerHTML = accountActivityDetailHtml(account);
    }
    function creditDetailHtml(credits, segments, account) {
      if (!account || isIdentityExpired(account) || account.creditExpired || account.creditUnlimited || !(credits > 0)) return '';
      return '<span class="wbs-lbl">积分到期分布</span>' + creditBarHtml(credits, segments);
    }
    function creditBlockHtml(credits, segments, account) {
      // 登录身份过期：展示可诊断文案（token 被服务端拒绝时不伪造积分，也不整格隐藏）
      if (isIdentityExpired(account) || (account && account.creditExpired)) {
        return '<div class="wbs-credit-block"><div class="wbs-credit-line"><div class="wbs-credit-left"><span class="wbs-lbl">剩余</span><span class="wbs-credit-na">登录身份过期</span></div></div></div>';
      }
      var usage = accountStatusTagsHtml(account);
      // 企业账号不限量（官方 getEnterpriseUsage 返回 limitNum === -1）
      if (account && account.creditUnlimited) {
        return '<div class="wbs-credit-block">' +
          '<div class="wbs-credit-line"><div class="wbs-credit-left"><span class="wbs-lbl">剩余</span><span class="wbs-credit-total">' + CREDIT_ICON + '<b>不限量</b></span></div>' + usage + '</div>' +
          '<div class="wbs-credit-hint">企业配额</div>' +
          '</div>';
      }
      if (credits === undefined) return '<div class="wbs-credit-block"><div class="wbs-credit-line"><div class="wbs-credit-left"><span class="wbs-lbl">剩余</span><span class="wbs-credit-loading">读取中…</span></div>' + usage + '</div></div>';
      if (credits === null) return '<div class="wbs-credit-block"><div class="wbs-credit-line"><div class="wbs-credit-left"><span class="wbs-lbl">剩余</span><span class="wbs-credit-na">-</span></div>' + usage + '</div></div>';
      return '<div class="wbs-credit-block">' +
        '<div class="wbs-credit-line"><div class="wbs-credit-left"><span class="wbs-lbl">剩余</span><span class="wbs-credit-total">' + CREDIT_ICON + '<b>' + fmtCredits(credits).replace(/\.00$/, '') + '</b></span></div>' + usage + '</div>' +
        creditExpiryHint(segments, Date.now()) +
        '</div>';
    }

    function creditExpiryHint(segments, now) {
      var next = Infinity, amount = 0;
      (Array.isArray(segments) ? segments : []).forEach(function (s) {
        var at = Number(s && s.expiresAt), n = Number(s && s.remaining);
        if (!(at > now && at <= now + 7 * 86400000 && n > 0 && isFinite(n))) return;
        if (at < next) { next = at; amount = 0; }
        if (at === next) amount += n;
      });
      if (!amount) return '';
      var stamp = String(fmtDateTime(next));
      return '<div class="wbs-next-credit" title="' + esc(stamp) + '"><span>' + fmtCredits(amount) + '</span> <span>积分到期</span> <time>' + esc(stamp.replace(/^\d{4}-/, '')) + '</time></div>';
    }

    function nearestCreditExpiry(account) {
      var segments = account && Array.isArray(account.creditSegments) ? account.creditSegments : [];
      var nearest = Infinity;
      segments.forEach(function (segment) {
        if (!segment || Number(segment.remaining) <= 0) return;
        if (segment.expiresAt === null || segment.expiresAt === undefined || segment.expiresAt === '') return;
        var expiresAt = Number(segment.expiresAt);
        if (isFinite(expiresAt) && expiresAt < nearest) nearest = expiresAt;
      });
      return nearest;
    }

    function sortAccountsByCreditExpiry() {
      state.accounts = state.accounts.map(function (account, index) {
        return {
          account: account,
          index: index,
          isCurrent: !!(state.current && account && account.uid === state.current.uid),
          expiresAt: nearestCreditExpiry(account),
        };
      }).sort(function (a, b) {
        if (state.accountOrder && state.accountOrder.mode === 'fixed') {
          var left = Number(a.account.sort) > 0 ? Number(a.account.sort) : Infinity;
          var right = Number(b.account.sort) > 0 ? Number(b.account.sort) : Infinity;
          return left === right ? a.index - b.index : left - right;
        }
        // 按积分到期时间升序，无到期信息排最后
        if (a.expiresAt !== b.expiresAt) return a.expiresAt - b.expiresAt;
        return a.index - b.index;
      }).map(function (item) { return item.account; });
    }

    function reorderAccountCards() {
      var list = accountsPane.querySelector('.wbs-acct-list');
      if (!list) return;
      var cards = {};
      list.querySelectorAll('.wbs-card').forEach(function (card) {
        cards[card.getAttribute('data-uid')] = card;
      });
      state.accounts.forEach(function (account) {
        var card = cards[account.uid];
        if (card) list.appendChild(card);
      });
    }

    function mergeAccountSnapshot(previous, incoming) {
      var byUid = new Map();
      (incoming || []).forEach(function (account) { byUid.set(account.uid, Object.assign({}, account)); });
      var merged = [];
      previous.forEach(function (cached) {
        var account = byUid.get(cached.uid);
        if (!account) return; // 删除的账号不能被缓存复活。
        ['credits', 'creditSegments', 'creditUnlimited', 'creditExpired', 'dailyProgress', 'modelRateLimits'].forEach(function (key) {
          if (account[key] === undefined && cached[key] !== undefined) account[key] = cached[key];
        });
        if (!isKnownActivityStreak(account.activityStreak) && isKnownActivityStreak(cached.activityStreak)) {
          account.activityStreak = cached.activityStreak;
        }
        merged.push(account);
        byUid.delete(cached.uid);
      });
      byUid.forEach(function (account) { merged.push(account); });
      return merged;
    }

    // [2026-10-01 吸纳上游 1.2.10] clampDailyRatio 已删除 —— 成长容器改二值填充后，
    // 不再需要把 growth.ratio 裁剪到 [0,1]。上游同步删除了该函数，此处保持一致
    // （避免留下无引用的孤儿函数，回归套件里也有「无孤儿函数」类断言）。

    var WORKBUDDY_CAT_MARK = '__WBS_BUDDY_MARK__';

    function dailyProgressLabel(progress) {
      if (!progress) return '成长计划读取中';
      if (progress.status !== 'ready') return '成长计划暂不可用';
      var growth = progress.growth || {};
      var cat = progress.cat || {};
      var actions = progress.actions || {};
      var gacha = actions.gacha || {};
      var lottery = actions.lottery || {};
      var catText = cat.state === 'locked' || cat.available === false ? 'Buddy 尚未解锁'
        : cat.state === 'needs_selection' ? 'Buddy 未选择'
        : cat.state === 'arrived' ? 'Buddy 待领取礼物'
        : cat.state === 'traveling' ? 'Buddy 旅行中'
        : cat.dailyLimitReached ? 'Buddy 今日旅行已完成'
        : 'Buddy 未派出';
      return '成长任务 ' + (Number(growth.completed) || 0) + '/' + (Number(growth.total) || 0) +
        '，开启盲盒 ' + (Number(gacha.count) || 0) + ' 次，待抽奖 ' + (Number(lottery.count) || 0) + ' 次，' + catText;
    }

    /**
     * [2026-10-01 吸纳上游 1.2.10] 成长容器（猫咪）的液面。
     *
     * ⚠️ 语义修正：旧实现按 `dailyProgress.growth.ratio` **比例填充**，
     *   但「签到 / 登录」并不构成成长活动 —— 只有官方热力图里有**今天**的记录才作数。
     *   所以液面只有两种状态：完成 100% / 未完成 0%。
     *   ⇒ 判据改为 `isGrowthActiveToday(account)`，因此必须传 `account` 而非 `progress`。
     */
    function dailyRingsSvg(account) {
      var checkedToday = isGrowthActiveToday(account);
      var level = checkedToday ? '100.00%' : '0.00%';
      return '<span class="wbs-daily-vessel' + (checkedToday ? ' is-checked-in' : ' is-empty') + '" aria-hidden="true" style="--wbs-liquid-level:' + level + ';--wbs-workbuddy-cat:url(' + WORKBUDDY_CAT_MARK + ')">' +
        '<span class="wbs-daily-liquid"></span><span class="wbs-daily-cat-mark"></span></span>';
    }

    function dailyRingsHtml(account) {
      if (!CAPS.growthDaily || WBS_PROFILE_IS_AI) return '';
      var progress = account && account.dailyProgress;
      var ready = progress && progress.status === 'ready';
      var label = dailyProgressLabel(progress);
      return '<button type="button" class="wbs-daily-rings' + (ready ? '' : ' is-loading') + '" tabindex="0" aria-label="' + escAttr(label) + '" aria-controls="wbs-status-popover" aria-expanded="false" data-uid="' + escAttr(account.uid) + '">' +
        dailyRingsSvg(account) + activityStreakHtml(account) + '</button>';
    }

    function formatDailyTravelCountdown(arriveAt, now) {
      var remaining = Math.max(0, Math.ceil((Number(arriveAt) - Number(now || Date.now())) / 1000));
      if (!isFinite(remaining) || remaining <= 0) return '';
      var hours = Math.floor(remaining / 3600);
      var minutes = Math.floor((remaining % 3600) / 60);
      var seconds = remaining % 60;
      var pad = function (value) { return String(value).padStart(2, '0'); };
      if (WBS_LANGUAGE === 'en') return (hours > 0 ? hours + ':' : '') + pad(minutes) + ':' + pad(seconds);
      return (hours > 0 ? hours + '小时 ' : '') + pad(minutes) + '分 ' + pad(seconds) + '秒';
    }

    function dailyTravelCountdownText(arriveAt, now) {
      var countdown = formatDailyTravelCountdown(arriveAt, now);
      if (!countdown) return WBS_LANGUAGE === 'en' ? 'Returning soon' : '即将归来';
      return WBS_LANGUAGE === 'en' ? 'Traveling, ' + countdown + ' remaining' : '旅行中，剩余 ' + countdown;
    }

    function dailyCatDetail(cat, now) {
      if (!cat || cat.state === 'unknown') return '状态暂不可用';
      if (cat.state === 'locked' || cat.available === false) return '解锁 Buddy 后可使用';
      if (cat.state === 'needs_selection') return '未选择当前 Buddy';
      if (cat.state === 'arrived') {
        var giftReward = cat.reward || {};
        var giftParts = [];
        if (Number(giftReward.credits) > 0) giftParts.push(Number(giftReward.credits) + ' Credits');
        if (Number(giftReward.energy) > 0) giftParts.push(Number(giftReward.energy) + ' 能量');
        return '待领取礼物' + (giftParts.length ? ' · ' + giftParts.join(' · ') : '');
      }
      if (cat.state === 'traveling') {
        if (cat.arriveAt) return dailyTravelCountdownText(cat.arriveAt, now);
        return '旅行中';
      }
      if (cat.dailyLimitReached) return '今日旅行已完成';
      return '未派出';
    }

    function formatGrowthTaskDeadline(value) {
      if (!value) return '长期有效';
      var date = new Date(value);
      if (isNaN(date.getTime())) return String(value).slice(0, 32);
      var pad = function (part) { return String(part).padStart(2, '0'); };
      return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
    }

    function sortGrowthTasks(tasks) {
      return (Array.isArray(tasks) ? tasks : []).map(function (task, index) {
        var completed = task && (task.state === 'completed' || task.state === 'claimed');
        var deadline = task && task.deadline ? Date.parse(task.deadline) : NaN;
        return { task: task, index: index, completed: completed, deadline: isFinite(deadline) ? deadline : Infinity };
      }).sort(function (left, right) {
        if (left.completed !== right.completed) return left.completed ? 1 : -1;
        if (!left.completed && left.deadline !== right.deadline) return left.deadline - right.deadline;
        return left.index - right.index;
      }).map(function (item) { return item.task; });
    }

    // ===== 成长任务「一键完成」=====
    // 档位语义（与 daemon 侧 growth-tasks.js 一致，改档位前先读那边的 §tier 注释）：
    //   1 = 判据需真实痕迹；2 = 判据是事件但本地有真实功能可先执行 —— 这两档默认执行；
    //   3 = 判据是事件、服务端不校验真实性（纯上报即得分）—— 默认关闭，用户显式勾选才纳入。
    var GROWTH_AUTO_TIER_EVENT = 3;

    function growthTaskActions() {
      return state.growthTaskActions || null;
    }

    // 动作表只取一次（静态、零网络代价；失败时静默降级为「全部走官网」而不是报错打断面板）。
    function ensureGrowthTaskActions() {
      if (state.growthTaskActions) return Promise.resolve(state.growthTaskActions);
      return api('/api/growth/task-actions').then(function (response) {
        var map = {};
        ((response && response.actions) || []).forEach(function (action) {
          if (action && action.code) map[String(action.code)] = action;
        });
        state.growthTaskActions = map;
        return map;
      }).catch(function () { return null; });
    }

    function growthAutoOf(uid) {
      return state.growthAuto[String(uid)] || null;
    }

    function growthAutoActionFor(uid, taskCode) {
      var map = growthTaskActions();
      var action = map && map[String(taskCode || '')];
      if (!action) return null;
      var includeTier3 = !!state.growthTier3[String(uid || '')];
      if (Number(action.tier) === GROWTH_AUTO_TIER_EVENT && !includeTier3) return { action: action, gated: true };
      return { action: action, gated: false };
    }

    function startGrowthAuto(uid, taskCodes) {
      uid = String(uid || '');
      if (!uid) return Promise.resolve(null);
      state.growthAuto[uid] = { phase: 'starting', startedAt: Date.now(), progress: null, summary: null, error: '', codes: taskCodes || null };
      if (refreshDailyProgressPopover) refreshDailyProgressPopover(uid);
      return api('/api/growth/tasks-auto-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: uid,
          includeTier3: !!state.growthTier3[uid],
          taskCodes: taskCodes && taskCodes.length ? taskCodes : undefined,
        }),
      }).then(function () {
        // 立刻进入轮询：本轮真实对话可能跑几分钟，靠轮询回报进度而不是干等一个响应。
        pollGrowthAuto(uid);
        return true;
      }).catch(function (error) {
        state.growthAuto[uid] = {
          phase: 'error', finishedAt: Date.now(), results: [], summary: null,
          error: (error && error.message) || '一键完成失败',
        };
        toast((error && error.message) || '一键完成失败', true, root);
        if (refreshDailyProgressPopover) refreshDailyProgressPopover(uid);
        return false;
      });
    }

    function pollGrowthAuto(uid) {
      uid = String(uid || '');
      if (!uid) return;
      if (state.growthAutoPollUid === uid && state.growthAutoPollTimer) return; // 已在轮询同一账号
      stopGrowthAutoPoll();
      state.growthAutoPollUid = uid;
      var tick = function () {
        if (!alive) { stopGrowthAutoPoll(); return; }
        api('/api/growth/tasks-auto-status?uid=' + encodeURIComponent(uid)).then(function (response) {
          if (!alive) { stopGrowthAutoPoll(); return; }
          var job = response && response.job ? response.job : { phase: 'idle' };
          var previous = state.growthAuto[uid];
          var wasRunning = previous && (previous.phase === 'starting' || String(previous.phase).indexOf('running') === 0);
          state.growthAuto[uid] = job;
          if (refreshDailyProgressPopover) refreshDailyProgressPopover(uid);
          var phase = String(job.phase || '');
          var finished = phase === 'done' || phase === 'error' || phase === 'timeout' || phase === 'idle';
          if (!finished) {
            state.growthAutoPollTimer = setBuildTimeout(tick, 2000);
            return;
          }
          stopGrowthAutoPoll();
          if (wasRunning && phase === 'done') {
            var summary = job.summary || {};
            toast('一键完成已结束：成功 ' + (Number(summary.done) || 0) + ' 项，领取 ' + (Number(summary.claimed) || 0) + ' 项（+' +
              (Number(summary.credit) || 0) + ' 积分 +' + (Number(summary.energy) || 0) + ' 能量）', false, root);
          }
          else if (wasRunning && (phase === 'error' || phase === 'timeout')) {
            toast(job.error || '一键完成失败', true, root);
          }
          // 结束后强制刷新真实进度（服务端计分是异步的，立刻读可能还是旧值）。
          refreshDailyProgressAccount(uid);
        }).catch(function () {
          if (!alive) { stopGrowthAutoPoll(); return; }
          state.growthAutoPollTimer = setBuildTimeout(tick, 3000);
        });
      };
      tick();
    }

    function stopGrowthAutoPoll() {
      if (state.growthAutoPollTimer) clearTimeout(state.growthAutoPollTimer);
      state.growthAutoPollTimer = null;
      state.growthAutoPollUid = '';
    }

    // 面板重开后恢复进度显示（inject 上下文可能已重建，内存里的 job 会丢；
    // daemon 侧保留作业态，所以问一次就能接上）。
    function ensureGrowthAutoStatus(uid) {
      uid = String(uid || '');
      if (!uid || state.growthAuto[uid]) return;
      api('/api/growth/tasks-auto-status?uid=' + encodeURIComponent(uid)).then(function (response) {
        if (!alive) return;
        var job = response && response.job ? response.job : null;
        if (!job || job.phase === 'idle') return;
        state.growthAuto[uid] = job;
        var phase = String(job.phase || '');
        if (phase === 'starting' || phase.indexOf('running') === 0) pollGrowthAuto(uid);
        if (refreshDailyProgressPopover) refreshDailyProgressPopover(uid);
      }).catch(function () { /* 状态读取失败不打断面板 */ });
    }

    function growthTaskRewardHtml(task) {
      var reward = task && task.reward || {};
      var parts = [];
      if (Number(reward.credits) > 0) parts.push(Number(reward.credits) + ' Credits');
      if (Number(reward.energy) > 0) parts.push(Number(reward.energy) + ' 能量');
      if (reward.buddy === true) parts.push('Buddy');
      if (!parts.length) return '<span class="wbs-growth-reward-tag is-empty">无奖励信息</span>';
      return '<span class="wbs-growth-reward-tags">' + parts.map(function (part) {
        return '<span class="wbs-growth-reward-tag">' + esc(part) + '</span>';
      }).join('') + '</span>';
    }

    function dailyProgressPopoverHtml(account) {
      var progress = account && account.dailyProgress;
      var uid = account && String(account.uid);
      var refreshing = !!(uid && state.dailyProgressRefreshing[uid]);
      var refreshFailed = !!(uid && state.dailyProgressRefreshErrors[uid]);
      var time = progress && progress.fetchedAt ? new Date(progress.fetchedAt) : null;
      var pad = function (value) { return String(value).padStart(2, '0'); };
      var refreshedAt = time && !isNaN(time.getTime()) ? pad(time.getHours()) + ':' + pad(time.getMinutes()) + ':' + pad(time.getSeconds()) : '尚未刷新';
      var spinner = refreshing ? '<i class="wbs-daily-refresh-spinner" aria-hidden="true"></i>' : '';
      var head = '<div class="wbs-daily-popover-head"><strong>成长计划</strong><span class="wbs-daily-refresh-time">' + spinner + (time ? '刷新于 ' : '') + refreshedAt + '</span></div>';
      if (!progress) return head + '<div class="wbs-daily-popover-empty">正在刷新成长计划与 Buddy 旅行状态…</div>';
      if (progress.status !== 'ready') return head + '<div class="wbs-daily-popover-empty">刷新失败，移开后再次悬浮即可重试</div>';
      var growth = progress.growth || {};
      var cat = progress.cat || {};
      var actions = progress.actions || {};
      var gacha = actions.gacha || {};
      var lottery = actions.lottery || {};
      var streak = progress.streak || {};
      var refreshError = refreshFailed ? '<div class="wbs-daily-refresh-error">本次刷新失败，当前展示上次结果</div>' : '';
      var actionCount = function (action) {
        return action && action.available !== false && Number.isFinite(Number(action.count)) ? Math.max(0, Number(action.count)) + ' 次' : '读取失败';
      };
      var growthTasks = sortGrowthTasks(growth.tasks);
      var claimedExpanded = !!state.dailyClaimedExpanded[uid];
      var claimedTasks = growthTasks.filter(function (task) { return task && task.state === 'claimed'; });
      var visibleTasks = growthTasks.filter(function (task) { return !task || task.state !== 'claimed'; });
      var growthTaskState = function (task) {
        return task.state === 'claimed' ? '已领取'
          : task.state === 'completed' ? '已完成'
          : task.state === 'not_accepted' ? '未接取'
          : '进行中';
      };
      var autoJob = growthAutoOf(uid);
      var autoPhase = autoJob ? String(autoJob.phase || '') : '';
      var autoRunning = autoPhase === 'starting' || autoPhase.indexOf('running') === 0;
      var autoItemResult = function (taskCode) {
        var list = autoJob && Array.isArray(autoJob.results) ? autoJob.results : [];
        for (var i = list.length - 1; i >= 0; i--) {
          if (list[i] && String(list[i].taskCode || '') === taskCode) return list[i];
        }
        return null;
      };
      var renderGrowthTask = function (task) {
        var current = Math.max(0, Number(task.current) || 0);
        var target = Math.max(1, Number(task.target) || 1);
        var stateName = growthTaskState(task);
        var taskCode = String(task.taskCode || '');
        var autoInfo = taskCode ? growthAutoActionFor(uid, taskCode) : null;
        var rowResult = taskCode ? autoItemResult(taskCode) : null;
        var stateControl;
        if (task.state === 'claimed') stateControl = '<b>' + esc(stateName) + '</b>';
        else if (autoInfo && !autoInfo.gated) {
          stateControl = '<button type="button" class="wbs-growth-task-action is-auto" data-wbs-growth-auto="' + escAttr(taskCode) + '"' +
            (autoRunning ? ' disabled' : '') + '>' + (autoRunning ? '完成中…' : '一键完成') + '</button>';
        }
        else if (autoInfo && autoInfo.gated) {
          // 档 3：服务端不校验真实性的纯上报任务。默认关，点按钮只提示开开关，不直接跑。
          stateControl = '<button type="button" class="wbs-growth-task-action is-gated" data-wbs-growth-tier-hint="' + escAttr(taskCode) + '">一键完成</button>';
        }
        else {
          // 线上有、动作表没有：只能人工在官方客户端完成（如需真实捐款的那一项）。
          // 保持原有版式：未接取时给「去完成」（打开官方成长中心），其余显示状态。
          stateControl = task.state === 'not_accepted' && taskCode
            ? '<button type="button" class="wbs-growth-task-action" data-wbs-growth-official>去完成</button>'
            : '<b>' + esc(stateName) + '</b>';
        }
        var taskTag = task.tag ? '<span class="wbs-growth-task-tag">' + esc(task.tag) + '</span>' : '';
        var guide = task.guide ? '<div class="wbs-growth-task-guide">' + esc(task.guide) + '</div>' : '';
        var resultLine = rowResult && rowResult.message
          ? '<div class="wbs-growth-task-result is-' + escAttr(rowResult.status || '') + '">' + esc(String(rowResult.message).slice(0, 160)) + '</div>'
          : '';
        return '<div class="wbs-growth-task-row is-' + escAttr(task.state || 'in_progress') + '">' +
          '<div class="wbs-growth-task-title"><i aria-hidden="true"></i><span>' + esc(task.title || '未识别任务') + '</span>' +
          taskTag + '<div class="wbs-growth-task-state">' + stateControl + '</div></div>' + guide +
          '<div class="wbs-growth-task-meta"><span class="wbs-growth-task-progress"><label>进度</label>' + current + ' / ' + target + '</span>' +
          '<span><label>截止</label>' + esc(formatGrowthTaskDeadline(task.deadline)) + '</span>' +
          '<span class="wbs-growth-task-reward"><label>奖励</label>' + growthTaskRewardHtml(task) + '</span></div>' + resultLine + '</div>';
      };
      var claimedToggle = claimedTasks.length ? '<button type="button" class="wbs-growth-claimed-toggle" data-wbs-claimed-toggle aria-expanded="' + claimedExpanded + '"><span>' +
        (claimedExpanded ? '收起已领取' : '展开已领取') + '</span><em> · ' + claimedTasks.length + '</em></button>' : '';
      var autoEligible = visibleTasks.filter(function (task) {
        var info = task && task.taskCode ? growthAutoActionFor(uid, String(task.taskCode)) : null;
        return !!info && !info.gated;
      }).length;
      var autoStatusText = autoRunning
        ? '<em class="wbs-growth-auto-status">' + esc(String(autoPhase).replace(/^running\s*/, '正在执行 ')) + '</em>'
        : (autoEligible ? '<em class="wbs-growth-auto-status">可自动项数 · ' + autoEligible + '</em>' : '');
      var autoBar = '<div class="wbs-growth-auto-bar">' +
        '<button type="button" class="wbs-growth-task-action wbs-growth-auto-all" data-wbs-growth-auto-all' +
        (autoRunning || !autoEligible ? ' disabled' : '') + '>' + (autoRunning ? '一键完成中' : '一键完成全部') + '</button>' +
        autoStatusText + '</div>';
      var tier3Row = '<label class="wbs-growth-tier3"><input type="checkbox" data-wbs-growth-tier3' +
        (state.growthTier3[uid] ? ' checked' : '') + '><span>包含纯上报任务（服务端不校验真实性）</span></label>' +
        (state.growthTier3[uid] ? '<div class="wbs-growth-tier3-note">纯上报任务会直接向官方声明「已完成」，属于风险自担范围，默认关闭</div>' : '');
      var taskListHtml = '<div class="wbs-growth-task-section">' +
        '<div class="wbs-growth-task-head"><span><i class="growth" aria-hidden="true"></i>成长任务</span><em>' + (Number(growth.completed) || 0) + ' / ' + (Number(growth.total) || growthTasks.length) + '</em></div>' +
        autoBar + tier3Row +
        '<div class="wbs-growth-task-list">' + visibleTasks.map(renderGrowthTask).join('') + claimedToggle +
        (claimedExpanded ? claimedTasks.map(renderGrowthTask).join('') : '') + '</div></div>';
      var gachaButton = Number(gacha.count) > 0
        ? '<button type="button" class="wbs-growth-task-action wbs-daily-action-button" data-wbs-growth-official>去官网开启</button>' : '';
      var lotteryButton = Number(lottery.count) > 0
        ? '<button type="button" class="wbs-growth-task-action wbs-daily-action-button" data-wbs-growth-official>去官网抽奖</button>' : '';
      var actionHtml = '<div class="wbs-daily-actions">' +
        '<div class="wbs-daily-action"><span>开启盲盒</span><b>' + esc(actionCount(gacha)) + '</b>' + gachaButton + '</div>' +
        '<div class="wbs-daily-action"><span>待抽奖</span><b>' + esc(actionCount(lottery)) + '</b>' + lotteryButton + '</div>' +
        '</div>';
      var tierNames = { '7d': '入门档', '14d': '进阶档', '28d': '巅峰档' };
      var tierDefaults = [{ key: '7d', days: 7 }, { key: '14d', days: 14 }, { key: '28d', days: 28 }];
      var tiers = Array.isArray(streak.tiers) && streak.tiers.length ? streak.tiers : tierDefaults;
      var progressDays = Number.isFinite(Number(streak.progressDays)) ? Math.max(0, Number(streak.progressDays)) : Math.max(0, Number(streak.days) || 0);
      var tierHtml = tiers.map(function (tier, index) {
        var key = String(tier.key || tier.tier || tierDefaults[index] && tierDefaults[index].key || '');
        var days = Math.max(1, Number(tier.days) || Number(key.replace(/\D/g, '')) || 0);
        var status = String(tier.status || 'locked');
        var result = status === 'claimed' ? '已领取'
          : ['available', 'claimable', 'completed', 'unlocked'].indexOf(status) >= 0 ? '可领取'
          : '还差 ' + Math.max(0, days - progressDays) + ' 天';
        return '<div class="wbs-growth-tier' + (status === 'claimed' ? ' is-claimed' : '') + '"><span>' + esc(tierNames[key] || key) + '</span><em>' + days + ' 天</em><b>' + esc(result) + '</b></div>';
      }).join('');
      var streakDays = Number.isSafeInteger(streak.days) && streak.days >= 0 ? streak.days : null;
      var makeupCards = Number.isFinite(Number(streak.makeupCards)) ? Math.max(0, Number(streak.makeupCards)) : null;
      var loginRewards = '<div class="wbs-growth-rewards"><div class="wbs-growth-rewards-head"><span>连续登录 ' + (streakDays === null ? '读取失败' : streakDays + ' 天') + '</span>' +
        (makeupCards === null ? '' : '<em>补登卡 ' + makeupCards + ' 张</em>') + '</div>' + tierHtml + '</div>';
      var countdownAt = cat.state === 'traveling' && Number(cat.arriveAt) > 0 ? Number(cat.arriveAt) : null;
      var countdownAttr = countdownAt ? ' data-wbs-travel-countdown="' + countdownAt + '"' : '';
      var buddyUnlockButton = cat.state === 'locked'
        ? '<button type="button" class="wbs-growth-task-action" data-wbs-growth-official>去官网解锁 Buddy</button>'
        : '';
      var travelClaimButton = cat.state === 'arrived'
        ? '<button type="button" class="wbs-growth-task-action wbs-travel-claim" data-wbs-growth-official>去官网领取</button>'
        : '';
      var travelDepartButton = cat.state === 'idle' && cat.activeBuddy === true && !cat.dailyLimitReached && cat.available !== false
        ? '<button type="button" class="wbs-growth-task-action wbs-travel-depart" data-wbs-growth-official>去官网派出</button>'
        : '';
      var buddyPicker = cat.state === 'needs_selection'
        ? '<div class="wbs-buddy-picker"><button type="button" class="wbs-growth-task-action" data-wbs-growth-official>去官网选择 Buddy</button></div>'
        : '';
      return head +
        taskListHtml +
        '<div class="wbs-daily-detail cat-row"><i class="cat"></i><span>Buddy 旅行</span><div class="wbs-daily-cat-value"><b' + countdownAttr + '>' + esc(dailyCatDetail(cat)) + '</b>' + buddyUnlockButton + travelClaimButton + travelDepartButton + '</div></div>' + buddyPicker +
        actionHtml + loginRewards + refreshError;
    }

    function updateDailyProgressCells() {
      if (!accountsPane || !CAPS.growthDaily || WBS_PROFILE_IS_AI) return;
      var cards = accountsPane.querySelectorAll('.wbs-card');
      for (var i = 0; i < cards.length; i++) {
        var uid = cards[i].getAttribute('data-uid');
        var account = state.accounts.filter(function (item) { return String(item.uid) === String(uid); })[0];
        if (!account) continue;
        var existing = cards[i].querySelector('.wbs-daily-rings');
        if (existing) {
          var ready = account.dailyProgress && account.dailyProgress.status === 'ready';
          existing.classList.toggle('is-loading', !ready);
          existing.setAttribute('aria-label', dailyProgressLabel(account.dailyProgress));
          existing.innerHTML = dailyRingsSvg(account) + activityStreakHtml(account);
        }
        else {
          var nameGroup = cards[i].querySelector('.wbs-name-group');
          var checkinSlot = nameGroup && nameGroup.querySelector('.wbs-checkin-slot');
          if (checkinSlot) checkinSlot.insertAdjacentHTML('beforebegin', dailyRingsHtml(account));
          else if (nameGroup) nameGroup.insertAdjacentHTML('beforeend', dailyRingsHtml(account));
        }
        paintAccountDetailActivity(cards[i], account);
      }
    }

    function refreshDailyProgressAccount(uid) {
      uid = String(uid || '');
      if (!uid || dailyProgressRefreshPromises[uid]) return dailyProgressRefreshPromises[uid];
      state.dailyProgressRefreshing[uid] = true;
      delete state.dailyProgressRefreshErrors[uid];
      if (refreshDailyProgressPopover) refreshDailyProgressPopover(uid);
      var request = api('/api/growth/daily-progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uids: [uid], force: true }),
      }).then(function (response) {
        var result = response && Array.isArray(response.results) && response.results[0];
        if (!result || result.status !== 'ready') throw new Error('growth refresh unavailable');
        var account = state.accounts.filter(function (item) { return String(item.uid) === uid; })[0];
        if (account && (!account.dailyProgress || Number(result.fetchedAt) >= Number(account.dailyProgress.fetchedAt || 0))) account.dailyProgress = result;
      }).catch(function () {
        state.dailyProgressRefreshErrors[uid] = true;
      }).finally(function () {
        delete state.dailyProgressRefreshing[uid];
        delete dailyProgressRefreshPromises[uid];
        if (!alive) return;
        updateDailyProgressCells();
        if (refreshDailyProgressPopover) refreshDailyProgressPopover(uid);
      });
      dailyProgressRefreshPromises[uid] = request;
      return request;
    }

    function fetchDailyProgressForAccounts(force) {
      if (!alive || !state.open || !CAPS.accounts || !CAPS.growthDaily || WBS_PROFILE_IS_AI || !state.accounts.length) return;
      var runId = ++state.dailyProgressRunId;
      var uids = state.accounts.map(function (account) { return account.uid; });
      return api('/api/growth/daily-progress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uids: uids, force: force === true }),
      }).then(function (response) {
        if (!alive || !state.open || runId !== state.dailyProgressRunId) return;
        var byUid = {};
        (response && Array.isArray(response.results) ? response.results : []).forEach(function (result) { byUid[result.uid] = result; });
        state.accounts.forEach(function (account) {
          var incoming = byUid[account.uid];
          var canReplace = incoming && (incoming.status === 'ready' || !account.dailyProgress || account.dailyProgress.status !== 'ready');
          if (canReplace && (!account.dailyProgress || Number(incoming.fetchedAt) >= Number(account.dailyProgress.fetchedAt || 0))) account.dailyProgress = incoming;
        });
        updateDailyProgressCells();
      }).catch(function () {
        if (!alive || !state.open || runId !== state.dailyProgressRunId) return;
        state.accounts.forEach(function (account) {
          if (!account.dailyProgress) account.dailyProgress = { status: 'unavailable', fetchedAt: Date.now() };
        });
        updateDailyProgressCells();
      });
    }

    function accountCardLayoutKey() {
      // 积分/签到刷新不应重建切换按钮，保留焦点和两击确认状态。
      // F2：健康 state/kind 要进 key —— 否则「限流中 → 需重新登录」这种转换不会重建卡片，
      // 徽标与隐藏切换按钮的改动都显不出来。**不放 remainingMs**：它每秒都在变，放进来等于
      // 每秒重建一次整列表（切换按钮的两击确认状态会被清掉，正是本函数要避免的事）。
      var rows = state.accounts.map(function (a) {
        var h = a.health || null;
        return [a.uid, a.nickname, a.phone, a.uin, a.type, a.enterpriseName, a.tokenExpiresAt, a.authValid, isIdentityExpired(a),
          h ? h.state : '', h ? String(h.kind || '') : '', h && h.manualDisabled === true ? 1 : 0];
      }).sort(function (a, b) { return String(a[0]).localeCompare(String(b[0])); });
      return JSON.stringify([state.current && state.current.uid, rows]);
    }

    // ===== 自动复制进度 =====
    // 旧实现在 120×700ms ≈ 84 秒后静默 return，而真实任务要十几分钟；而且切号走
    // CDP Page.reload，注入上下文重建、内存里的 jobId 直接丢失 —— 于是界面表现成
    // 「切了号但什么都没发生」。这里改为不依赖 jobId：统一向
    // GET /api/sessions/auto-copy/active 取当前活跃任务，进面板时自动恢复。
    var autoCopyWatch = { timer: null, deadline: 0, job: null, accountName: '', hideTimer: null };

    function fmtBytes(value) {
      var bytes = Math.max(0, Number(value) || 0);
      if (bytes < 1024) return bytes + ' B';
      var units = ['KB', 'MB', 'GB', 'TB'];
      var size = bytes / 1024;
      var index = 0;
      while (size >= 1024 && index < units.length - 1) { size = size / 1024; index++; }
      return (size >= 10 ? size.toFixed(0) : size.toFixed(1)) + ' ' + units[index];
    }

    function fmtDuration(ms) {
      var total = Math.max(0, Math.round((Number(ms) || 0) / 1000));
      if (total < 60) return total + ' 秒';
      var minutes = Math.floor(total / 60);
      var seconds = total % 60;
      if (minutes < 60) return seconds ? (minutes + ' 分 ' + seconds + ' 秒') : (minutes + ' 分钟');
      return Math.floor(minutes / 60) + ' 小时 ' + (minutes % 60) + ' 分';
    }

    function autoCopyTotalFailed(job) {
      return (Number(job && job.failed) || 0) + (Number(job && job.payloadFailed) || 0)
        + (Number(job && job.payloadFailedFiles) || 0);
    }

    // 分叉冲突的两段文案。抽成函数是为了让**两处**说同一句话：
    //   ① 切号后的进度条 renderAutoCopyProgress（原先没有 conflict 分支，落到 else 显示「自动复制失败」）
    //   ② 会话页常驻的同步面板 renderSessionCopyProgress（早就分开了，但标题字符串写错了一个词）
    // 两处各写一份的下场是：同一件事，一个说「冲突」、另一个说「失败」。
    // 「两边各自分叉（双方都有独有内容，需人工裁决）」与「两边都改过、不知谁全（只是没敢覆盖）」
    // 是两回事，标题必须分开，否则用户看不出「要不要自己动手」这个关键差别。
    function autoCopyConflictCounts(job) {
      return {
        divergences: Math.max(0, Number(job && job.divergences) || 0),
        conflicts: Math.max(0, Number(job && job.conflicts) || 0),
      };
    }
    function autoCopyConflictTitle(job) {
      var c = autoCopyConflictCounts(job);
      return (c.divergences > 0 && c.divergences >= c.conflicts)
        ? '会话同步完成，有会话两边分叉'
        : '会话同步完成，发现冲突';
    }
    function autoCopyConflictDetail(job) {
      var c = autoCopyConflictCounts(job);
      return c.divergences > 0
        ? c.divergences + ' 个会话两边各自分叉，已保留双方，未覆盖任何一边'
        : (c.conflicts || 1) + ' 个会话两边都修改过，未覆盖任何一边';
    }

    // A7：数据量 / 速率 / 建议三段的拼接串。daemon 只在实际写过、且分母完整时才给数，
    // 所以这里**每段独立判空**——拿 0 硬凑出「已同步 0 B / 0 B」比不显示更糟（假数据）。
    // 片段各自是独立词条（值带尾随空格），拼进整句时不会被短词条撕成中英混合。
    function autoCopyMetricText(job) {
      if (!job) return '';
      var parts = [];
      // 强制覆盖是**破坏性动作**：必须在结果里标明这次确实走了这条路，否则「已复制 N」
      // 与自动同步长得一模一样，事后分不清有没有覆盖过别人。
      if (job.force) parts.push('强制覆盖：以源账号为准');
      var copied = Number(job.copiedBytes);
      if (job.copiedBytes != null && isFinite(copied) && copied > 0) {
        var text = '已同步 ' + fmtBytes(copied);
        var total = Number(job.totalBytes);
        if (job.totalBytes != null && isFinite(total) && total > 0) text += ' / ' + fmtBytes(total);
        parts.push(text);
      }
      var rate = Number(job.averageBytesPerSecond);
      if (job.averageBytesPerSecond != null && isFinite(rate) && rate > 0) parts.push('平均复制速率 ' + fmtBytes(rate) + '/秒');
      if (job.warning) parts.push(String(job.warning));
      return parts.length ? ' · ' + parts.join(' · ') : '';
    }

    // 已完成的任务只在结束后 2 分钟内保留展示，避免每次打开面板都弹旧结果。
    // 「已暂停」是用户主动留下的待续状态，不受 2 分钟窗口限制：只要任务还在（服务端
    // 30 分钟后回收），面板就应当显示它并提供「继续同步」。
    function shouldShowAutoCopy(job) {
      if (!job) return false;
      if (job.status === 'queued' || job.status === 'running' || job.status === 'paused') return true;
      return !!(job.finishedAt && (Date.now() - job.finishedAt) < 120000);
    }

    function autoCopyProgressEls() {
      if (!sessionsPane) return null;
      return {
        box: sessionsPane.querySelector('#wbs-sess-progress'),
        icon: sessionsPane.querySelector('#wbs-sess-progress-icon'),
        label: sessionsPane.querySelector('#wbs-sess-progress-label'),
        count: sessionsPane.querySelector('#wbs-sess-progress-count'),
        fill: sessionsPane.querySelector('#wbs-sess-progress-fill'),
        sub: sessionsPane.querySelector('#wbs-sess-progress-sub'),
        btn: sessionsPane.querySelector('#wbs-sess-progress-btn'),
      };
    }

    function hideAutoCopyProgress() {
      var els = autoCopyProgressEls();
      if (els && els.box) els.box.className = 'wbs-sess-progress';
    }

    // 渲染进度：计数器固定为「已复制 / 全部」；正文阶段与产物阶段切换分子分母来源，
    // 保证 15/22 这样的比例在任何时刻含义都一致。
    function renderAutoCopyProgress(job) {
      var running = job.status === 'queued' || job.status === 'running';
      var paused = job.status === 'paused';
      var payloadPhase = job.phase === 'payload';
      var total = Number(job.total) || 0;
      var processed = Number(job.processed) || 0;
      var payloadTotal = Number(job.payloadTotal) || 0;
      var payloadProcessed = Number(job.payloadProcessed) || 0;
      var numerator = payloadPhase ? payloadProcessed : processed;
      var denominator = payloadPhase ? payloadTotal : total;
      // 已暂停保留真实进度（不能像「已完成」那样强行拉到 100%）。
      if (!running && !paused) { numerator = total; denominator = total; if (payloadPhase) { numerator = payloadTotal; denominator = payloadTotal; } }
      var percent = denominator ? Math.round(numerator / denominator * 100) : (running ? 0 : 100);
      var headLabel = '';
      var sub = '';
      // A7：五条分支共用同一段指标后缀，统一在 els.sub 赋值处拼接（见下方）。
      var metric = autoCopyMetricText(job);
      if (running) {
        if (payloadPhase) {
          var fileTotal = Number(job.payloadFileTotal) || 0;
          var fileDone = Number(job.payloadFileProcessed) || 0;
          var savedBytes = Number(job.payloadLinkedBytes) || 0;
          headLabel = '正在搬运产物「' + (job.currentLabel || '会话') + '」';
          sub = '正文已完成 ' + processed + '/' + total + ' · 产物 ' + payloadProcessed + '/' + payloadTotal
            + (fileTotal ? ' · 文件 ' + fileDone + '/' + fileTotal : '')
            + (job.currentBytes ? ' · ' + fmtBytes(job.currentBytes) : '')
            + (savedBytes ? ' · 硬链接已省 ' + fmtBytes(savedBytes) : '')
            + ' · 已用 ' + fmtDuration(Date.now() - (job.startedAt || Date.now()));
        } else {
          headLabel = job.currentLabel ? ('正在复制会话「' + job.currentLabel + '」') : '正在准备复制计划…';
          sub = '第 ' + (job.currentIndex || 0) + '/' + total + ' 个 · 共 ' + fmtBytes(job.planBytes)
            + ' · 已复制 ' + job.copied + ' · 跳过 ' + job.skipped + ' · 失败 ' + job.failed
            + ' · 已用 ' + fmtDuration(Date.now() - (job.startedAt || Date.now()));
        }
      } else if (paused) {
        headLabel = '同步已暂停';
        sub = '正文 ' + processed + '/' + total
          + (payloadTotal ? ' · 产物 ' + payloadProcessed + '/' + payloadTotal : '')
          + ' · 已复制 ' + job.copied + ' · 跳过 ' + job.skipped
          + ' · 点「继续同步」只搬剩下的';
      } else if (job.status === 'done') {
        headLabel = '会话复制完成';
        sub = '共 ' + total + ' 个 · 已复制 ' + job.copied + ' · 跳过 ' + job.skipped
          + (payloadTotal ? ' · 产物 ' + job.payloadCopied + '/' + payloadTotal : '')
          + (Number(job.payloadLinkedBytes) ? ' · 硬链接省 ' + fmtBytes(job.payloadLinkedBytes) : '')
          + ' · 用时 ' + fmtDuration(job.elapsedMs);
      } else if (job.status === 'partial') {
        headLabel = '复制完成（有失败项）';
        sub = '共 ' + total + ' 个 · 已复制 ' + job.copied + ' · 失败 ' + autoCopyTotalFailed(job)
          + (payloadTotal ? ' · 产物 ' + job.payloadCopied + '/' + payloadTotal : '')
          + (Number(job.payloadLinkedBytes) ? ' · 硬链接省 ' + fmtBytes(job.payloadLinkedBytes) : '')
          + ' · 用时 ' + fmtDuration(job.elapsedMs);
      } else if (job.status === 'conflict') {
        // 2026-09-21 修：'conflict' 原先落进下面的 else，显示成「自动复制失败 / 任务异常终止」，
        // 但 conflict 根本不是失败 —— 那是 daemon **主动拒绝覆盖**（两边都有独有内容，
        // 覆盖谁都等于丢数据）。真正的错误态只有 error 一种，必须让用户分得清。
        headLabel = autoCopyConflictTitle(job);
        sub = '共 ' + total + ' 个 · 已复制 ' + job.copied + ' · 跳过 ' + job.skipped
          + ' · ' + autoCopyConflictDetail(job)
          + ' · 用时 ' + fmtDuration(job.elapsedMs);
      } else {
        headLabel = '自动复制失败';
        sub = String(job.error || '任务异常终止');
      }

      var els = autoCopyProgressEls();
      if (els && els.box) {
        // conflict 用 warn（琥珀）而不是 err（红）：它不是错误，是「需要你拍板」。
        // 全站唯一的 err 态留给 error，红色才不会被稀释。
        var state = running ? ''
          : (paused ? ' paused settled'
            : (job.status === 'done' ? ' ok settled'
              : (job.status === 'conflict' ? ' warn settled' : ' err settled')));
        els.box.className = 'wbs-sess-progress on' + state;
        if (els.icon) els.icon.innerHTML = running ? '' : (paused ? '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>' : (job.status === 'done' ? '✓' : '!'));
        if (els.label) els.label.textContent = headLabel;
        if (els.count) els.count.textContent = numerator + ' / ' + denominator;
        if (els.fill) els.fill.style.width = Math.max(0, Math.min(100, percent)) + '%';
        if (els.sub) els.sub.textContent = sub + metric;
        // 按钮只在「跑动中」和「已暂停」两态出现；queued 也算跑动中（点暂停=整条流水线停）。
        if (els.btn) {
          if (running) {
            els.btn.hidden = false;
            els.btn.textContent = '暂停';
            els.btn.dataset.acAction = 'pause';
            els.btn.title = '暂停同步：停下正在搬运的会话，之后可以「继续同步」接着搬';
          } else if (paused) {
            els.btn.hidden = false;
            els.btn.textContent = '继续同步';
            els.btn.dataset.acAction = 'resume';
            els.btn.title = '继续同步：只搬运尚未完成的部分（已复制的会话会被跳过）';
          } else if (job.status === 'conflict') {
            // 冲突必须给出口：判冲突分支不推进水位线 ⇒ 不给出口就是每次切号都重复报同一条。
            els.btn.hidden = false;
            els.btn.textContent = '处理冲突';
            els.btn.dataset.acAction = 'conflict';
            els.btn.title = '两个账号各自继续了同一段对话，WorkDaddy 已保留双方、未覆盖任何一边。点这里决定怎么处理';
          } else {
            els.btn.hidden = true;
            els.btn.dataset.acAction = '';
          }
        }
      }
    }

    function scheduleAutoCopyHide(delay) {
      if (autoCopyWatch.hideTimer) clearTimeout(autoCopyWatch.hideTimer);
      autoCopyWatch.hideTimer = setBuildTimeout(function () {
        autoCopyWatch.hideTimer = null;
        var current = autoCopyWatch.job;
        // 隐藏前再确认一次：期间可能已经开始下一个任务，或用户把任务暂停了。
        if (current && (current.status === 'queued' || current.status === 'running' || current.status === 'paused')) return;
        autoCopyWatch.job = null;
        hideAutoCopyProgress();
      }, delay || 15000);
    }

    // 观察当前活跃的复制任务。可在任何时刻重复调用（切号、打开面板、注入完成）。
    function watchAutoCopyProgress(options) {
      if (!alive || !autoCopyWatch) return;
      if (options && options.accountName) autoCopyWatch.accountName = options.accountName;
      if (autoCopyWatch.timer) { clearTimeout(autoCopyWatch.timer); autoCopyWatch.timer = null; }
      // 产物目录单条可达数百 MB（本机实测 710MB/5708 文件、512MB/321362 文件），
      // 给足 6 小时上限，仅作为「永不停摆」的兜底。
      autoCopyWatch.deadline = Date.now() + 6 * 60 * 60 * 1000;
      // 【BUG2 修复】启动窗口：切号时 daemon 是「先 reload 页面、**再**建同步任务」，而本观察器
      // 在注入完成的那一刻就查一次。若这一拍正好落在「页面已重载、任务还没建」的窗口里，
      // 旧实现会直接停机 ⇒ 任务随后跑完也没人刷新列表，用户看到的仍是切号那一刻的旧列表
      // ⇒ 表现成「切号后没同步，得再切一次」。窗口内改为慢轮询兜底。
      autoCopyWatch.bootUntil = Date.now() + 60000;
      var tick = function () {
        autoCopyWatch.timer = null;
        api('/api/sessions/auto-copy/active').then(function (d) {
          var job = d && d.job;
          if (!shouldShowAutoCopy(job)) {
            if (autoCopyWatch.job) scheduleAutoCopyHide();
            autoCopyWatch.job = null;
            autoCopyWatch.accountName = '';
            // 【BUG2 修复】启动窗口内不认「没有任务」为终态，慢轮询等任务出现（见上方 bootUntil 注释）。
            if (autoCopyWatch.bootUntil && Date.now() < autoCopyWatch.bootUntil) {
              autoCopyWatch.timer = setBuildTimeout(tick, 2000);
            }
            return;
          }
          var previous = autoCopyWatch.job;
          var wasRunning = !!(previous && (previous.status === 'queued' || previous.status === 'running'));
          var stillRunning = job.status === 'queued' || job.status === 'running';
          autoCopyWatch.job = job;
          renderAutoCopyProgress(job);
          if (stillRunning) {
            if (Date.now() < autoCopyWatch.deadline) autoCopyWatch.timer = setBuildTimeout(tick, 1500);
            return;
          }
          // 已暂停：不弹结果提示、不刷新列表、不自动隐藏 —— 保持轮询（放慢到 5s）。
          // 用户点「继续同步」起了新任务后，下一轮就会切回 1.5s 快轮询。
          if (job.status === 'paused') {
            if (Date.now() < autoCopyWatch.deadline) autoCopyWatch.timer = setBuildTimeout(tick, 5000);
            return;
          }
          // 任务刚结束：刷新列表并提示结果（保留旧 pollAutoCopyJob 的 toast 行为）。
          if (wasRunning) {
            var name = autoCopyWatch.accountName;
            var prefix = name ? ('已切换到「' + name + '」，') : '';
            if (job.status === 'done') {
              toast(prefix + '已复制 ' + job.total + ' 个会话' + (job.payloadTotal ? '（含产物 ' + job.payloadCopied + ' 个）' : ''), false, root);
            } else if (job.status === 'partial') {
              toast(prefix + '复制完成，' + autoCopyTotalFailed(job) + ' 项失败', true, root);
            } else if (job.status === 'conflict') {
              // 不是失败：daemon 主动保留了两边的分叉。用普通提示色（false），别再吓人。
              toast(prefix + autoCopyConflictDetail(job), false, root);
            } else {
              toast(prefix + '自动复制失败', true, root);
            }
            autoCopyWatch.accountName = '';
          }
          // 自动复制收尾用静默刷新：用户可能正在勾选下一条，不能整块重置。
          setBuildTimeout(function () { refreshSessionsSilently(); }, 800);
          scheduleAutoCopyHide(15000);
        }).catch(function () {
          if (Date.now() < autoCopyWatch.deadline) autoCopyWatch.timer = setBuildTimeout(tick, 3000);
        });
      };
      tick();
    }

    function pollAutoCopyJob(jobId, accountName) {
      // 保留旧调用点签名：不再按 jobId 轮询（整页 reload 后 jobId 必丢），
      // 统一交给活跃任务观察器。
      watchAutoCopyProgress({ accountName: accountName });
    }

    // token 过期状态：< 7 天 / 已过期 -> 红字高亮
    function tokenState(expiresAt, account) {
      if (isIdentityExpired(account) && expiresAt) return { warn: true, expired: true, label: '已过期 ' + fmtDateTime(expiresAt) };
      if (!expiresAt) return { warn: false, label: '-' };
      var diff = expiresAt - Date.now();
      if (diff < 0) return { warn: true, expired: true, label: '已过期 ' + fmtDateTime(expiresAt) };
      if (diff < 24 * 3600 * 1000) return { warn: true, label: '即将过期 ' + fmtDateTime(expiresAt) };
      if (diff < 7 * 24 * 3600 * 1000) return { warn: true, label: fmtDateTime(expiresAt) };
      return { warn: false, label: fmtDateTime(expiresAt) };
    }

    // 账号行会跨模式与刷新复用。只保留一次确认，离开操作现场时立即撤销。
    var pendingAccountAction = null;
    function cancelAccountAction(closeMenus) {
      var pending = pendingAccountAction;
      if (pending) {
        pendingAccountAction = null;
        clearTimeout(pending.timer);
        removeTimer(buildTimeouts, pending.timer);
        pending.btn.classList.remove('armed');
        pending.btn.title = pending.title;
      }
      if (closeMenus && panelShell) panelShell.dismiss();
      if (closeMenus && accountsPane) {
        accountsPane.querySelectorAll('.wbs-row-more[open],.wbs-account-detail[open]').forEach(function (menu) { menu.open = false; });
      }
    }
    function confirmAccountAction(btn, promptTitle) {
      var confirmed = pendingAccountAction && pendingAccountAction.btn === btn && Date.now() < pendingAccountAction.until;
      cancelAccountAction(false);
      if (confirmed) return true;
      pendingAccountAction = { btn: btn, title: btn.title, until: Date.now() + 3000,
        timer: setBuildTimeout(function () { cancelAccountAction(false); }, 3000) };
      btn.classList.add('armed');
      btn.title = promptTitle;
      return false;
    }

    function render(data) {
      var previous = state.accounts;
      var currentChanged = previous.length > 0 && (state.current && state.current.uid) !== (data.current && data.current.uid);
      state.current = data.current;
      if (currentChanged) {
        // 弹窗是全局常驻浮层，不随账号卡片重绘消失；切号必须 force close。
        if (typeof closeModelRateLimitPopover === 'function') closeModelRateLimitPopover();
        // acCurrentUidPromise 只缓存一次：不清会在切号后把新账号的限流记到旧 uid。
        acCurrentUidPromise = null;
        acRateLimitRecorded = Object.create(null);
        acErrorSnapshots = Object.create(null);
      }
      state.accounts = mergeAccountSnapshot(previous, data.accounts || []);
      // 账号列表到手后再刷一次「账号自动切换」卡片：主账号下拉要拿账号清单来渲染
      try { refreshIdleCard(); } catch (e) {}
      // F5：手动换号续跑卡片也在账号页，跟 idle 卡一起刷（换号后限流窗口变了要跟着变）
      try { refreshFailoverCard(); } catch (e) {}
      state.accountOrder = data.accountOrder || state.accountOrder || { mode: 'expiry' };
      accountsPane.classList.toggle('wbs-fixed-order', state.accountOrder.mode === 'fixed');
      // 页面重载后还没有积分缓存，或刚切换账号：等本轮积分齐备后校正一次顺序。
      if (currentChanged || (!previous.length && state.accounts.some(function (account) { return !Array.isArray(account.creditSegments); }))) {
        state.accountSortPending = true;
      }
      if (!previous.length || !state.open || currentChanged) sortAccountsByCreditExpiry();
      state.creditRemaining = state.accounts.length;
      updateAccountSummary();
      var list = accountsPane.querySelector('.wbs-acct-list');
      var layoutKey = accountCardLayoutKey();
      if (list && state.accountLayoutKey === layoutKey) {
        if (!state.open) reorderAccountCards();
        updateCheckinCells(state.accounts);
        updateDailyProgressCells();
        state.accounts.forEach(function (account) { updateCreditCell(account.uid, account.credits, account.creditSegments); });
        return;
      }
      state.accountLayoutKey = layoutKey;
      if (!list) { list = el('div', 'wbs-acct-list'); accountsPane.insertBefore(list, accountsPane.firstChild); }
      if (typeof closeAccountNotePopover === 'function') closeAccountNotePopover();
      list.innerHTML = '';
      if (!state.accounts.length) {
        list.appendChild(el('div', 'wbs-empty', '还没有备份账号。打开/登录一次 WorkBuddy 后会自动备份，稍后再来查看。'));
        return;
      }
      state.accounts.forEach(function (a) {
        var isCur = state.current && a.uid === state.current.uid;
        var ts = tokenState(a.tokenExpiresAt, a);
        var credits = a.credits;
        var card = el('div', 'wbs-card' + (isCur ? ' cur' : ''));
        card.setAttribute('data-uid', a.uid);
        // 版本标签：个人账号显示「个人版」；企业账号显示企业名称（enterpriseName），缺省回退「企业」。
        var editionBadge = a.type === 'personal' ? '个人版' : (a.enterpriseName ? a.enterpriseName : (a.type ? '企业' : ''));
        var badge = editionBadge ? '<span class="wbs-badge">' + esc(editionBadge) + '</span>' : '';
        // 状态跟随账号名称，右侧只留给操作。确定当前项时由头像角标承担视觉提示。
        var currentBadge = isCur ? '<span class="wbs-cur-badge" role="status" aria-atomic="true" data-wbs-i18n-skip></span>' : '';
        var checkinBadge = checkinBadgeHtml(a);
        var modelRateLimitBadge = typeof modelRateLimitBadgeHtml === 'function' ? modelRateLimitBadgeHtml(a) : '';
        var invalidAuthBadge = a.authValid === false ? '<span class="wbs-badge wbs-auth-invalid">认证数据无效</span>' : '';
        var healthBadge = healthBadgeHtml(a);
        // 当前登录账号隐藏操作；认证已过期的账号保留删除，但隐藏切换，避免进入登录页。
        // F2 把这条扩到「需重新登录 / 已停用」：这两态切过去只会撞登录页或白等，不如挡在前面。
        var healthLocked = accountHealthLocked(a);
        var expired = isIdentityExpired(a);
        var switchButton = isCur || expired || a.authValid === false || healthLocked ? '' :
          '<button class="wbs-icon-btn wbs-acc-switch" type="button" title="切换" aria-label="切换到 ' + escAttr(a.nickname || '未命名') + '" data-uid="' + escAttr(a.uid) + '" data-name="' + escAttr(a.nickname || '未命名') + '">' + SWITCH_SVG + '<span class="wbs-switch-label">切换</span><span class="wbs-confirm-label">确认切换</span></button>';
        var ops = isCur ? '' : '<div class="wbs-ops">' + switchButton + '</div>';
        var more = isCur ? '' : '<details class="wbs-row-more"><summary title="更多操作" aria-label="更多操作"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="5" cy="12" r="1.65"/><circle cx="12" cy="12" r="1.65"/><circle cx="19" cy="12" r="1.65"/></svg></summary>' +
          '<button class="wbs-icon-btn wbs-del" type="button" title="删除" data-uid="' + escAttr(a.uid) + '" data-name="' + escAttr(a.nickname || '未命名') + '">' + TRASH_SVG + '<span>删除本地备份</span></button></details>';
        // 国际版没有手机号：用 UIN（账号唯一数字标识）替代展示；国内版仍显示手机。
        // UIN 与手机号共用同一标签和值间距，确保与“剩余”额度列对齐。
        var isUinMode = !a.phone;
        var idLbl = a.phone ? '手机' : (a.uin ? 'UIN' : '账号');
        var rawName = a.nickname || '(未命名)';
        var rawId = a.phone ? a.phone : (a.uin ? a.uin : '-');
        var nameVal = state.mask ? maskAccountName(rawName) : rawName;
        var idVal = state.mask ? maskAccountId(rawId) : rawId;
        card.innerHTML =
          '<div class="wbs-info">' +
          '<div class="wbs-row1"><div class="wbs-identity"><button type="button" class="wbs-account-name" data-uid="' + escAttr(a.uid) + '" aria-label="查看或编辑账号备注" aria-haspopup="dialog" aria-controls="wbs-account-note-popover" aria-expanded="false"><span class="wbs-name">' + esc(nameVal) + '</span><span class="wbs-account-name-edit" aria-hidden="true">' + MODEL_EDIT_SVG + '</span></button>' + currentBadge + '</div>' +
          '<div class="wbs-name-group">' + invalidAuthBadge + '<span class="wbs-health-cell">' + healthBadge + '</span>' + modelRateLimitBadge + dailyRingsHtml(a) + checkinBadge + '</div></div>' +
          '<div class="wbs-credit-cell">' + creditBlockHtml(credits, a.creditSegments, a) + '</div>' + ops +
          '<details class="wbs-account-detail"><summary data-wbs-i18n-skip>' + shellIcon('m6 9 6 6 6-6',16) + '</summary><div class="wd-detail-body"><div class="wbs-meta wbs-secondary-row">' + badge +
          '<div class="wbs-mi wbs-phone-cell' + (isUinMode ? ' wbs-uin-cell' : '') + '"><span class="wbs-lbl">' + idLbl + '</span><span class="wbs-val">' + esc(idVal) + '</span></div>' +
          '<div class="wbs-mi wbs-token-cell"><span class="wbs-lbl">有效期至</span><span class="wbs-val' + (ts.warn ? ' wbs-warn' : '') + '">' + esc(ts.label) + '</span></div>' +
          '</div><div class="wbs-detail-activity">' + accountActivityDetailHtml(a) + '</div><div class="wbs-credit-detail">' + creditDetailHtml(credits, a.creditSegments, a) + '</div>' + more + '</div></details></div>';
        list.appendChild(card);
      });
      applyAccountMask();
      list.querySelectorAll('.wbs-account-detail').forEach(function (detail) {
        detail.querySelector('summary').addEventListener('click', function () {
          cancelAccountAction(false);
          var menu = detail.querySelector('.wbs-row-more');
          if (menu) menu.open = false;
        });
      });
      // 切换按钮：两击确认（第一次点击进入确认态，3s 内再点才真正切换，防止误触）
      list.querySelectorAll('.wbs-acc-switch').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (btn.disabled || state.accountStale) return;
          if (!confirmAccountAction(btn, '再次点击确认切换')) {
            toast('再次点击确认切换为「' + switchFlowAccountLabel(btn.dataset.uid, btn.dataset.name) + '」', false, root);
            return;
          }
          btn.disabled = true;
          var prevTitle = btn.title;
          btn.setAttribute('title', '切换中…');
          api('/api/switch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid: btn.dataset.uid, reload: true, currentConversationId: acSwitchConversationId() }),
          })
            .then(function (r) {
              var autoCopy = r && r.autoCopy;
              var targetLabel = switchFlowAccountLabel(r.uid, r.nickname);
              toast(r.reloaded ? panelText('正在核对 WorkBuddy 账号…', 'Checking the WorkBuddy account…') :
                panelText('登录记录已更新，请重启 WorkBuddy 后核对账号。', 'Login updated. Restart WorkBuddy to check the account.'), false, root);
              if (autoCopy && autoCopy.jobId) pollAutoCopyJob(autoCopy.jobId, targetLabel);
              setBuildTimeout(refresh, 1500);
            })
            .catch(function (e) { toast('切换失败: ' + e.message, true, root); })
            .finally(function () { btn.disabled = false; btn.setAttribute('title', prevTitle || '切换'); });
        });
      });
      // 删除按钮：二次确认（永久删除本地备份）
      list.querySelectorAll('.wbs-del').forEach(function (btn) {
        var menu = btn.closest('.wbs-row-more');
        menu.querySelector('summary').addEventListener('click', function () { cancelAccountAction(false); });
        btn.addEventListener('click', function () {
          if (btn.disabled || state.accountStale || !menu.open || !menu.closest('.wbs-account-detail[open]') || panel.classList.contains('wbs-quick')) return;
          if (!confirmAccountAction(btn, '确认永久删除')) {
            toast('将永久删除「' + switchFlowAccountLabel(btn.dataset.uid, btn.dataset.name) + '」的本地备份，不可恢复', true, root);
            return;
          }
          btn.disabled = true;
          api('/api/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid: btn.dataset.uid }),
          })
            .then(function () {
              toast('已永久删除「' + switchFlowAccountLabel(btn.dataset.uid, btn.dataset.name) + '」的备份', false, root);
              refresh();
            })
            .catch(function (e) { toast('删除失败: ' + e.message, true, root); })
            .finally(function () { btn.disabled = false; });
        });
      });
    }

    function maskAccountName(name) {
      var s = String(name == null ? '' : name);
      if (!s.length) return s;
      if (s.length === 1) return '**';
      if (s.length === 2) return '**';
      return s.charAt(0) + new Array(s.length - 1).join('*') + s.charAt(s.length - 1);
    }

    function maskAccountId(v) {
      var s = String(v == null ? '' : v).trim();
      if (!s || s === '-') return s;
      if (/^\d+$/.test(s)) {
        if (s.length >= 7) return s.slice(0, 3) + '****' + s.slice(s.length - 4);
        return s.replace(/\d/g, '*');
      }
      return maskAccountName(s);
    }

    // 眼睛按钮 + 卡片文本联动：恢复上次选择，点击切换脱敏/明文
    function applyAccountMask() {
      if (dashboard) dashboard.paint();
      var nativePreview = root.querySelector('[data-avatar-image="workbuddy"]');
      if (nativePreview) updateAvatarPreview(nativePreview, nativeAvatarSource());
      // The same toolbar control now serves both account views and the ledger.
      var cards = accountsPane.querySelectorAll('.wbs-card');
      for (var c = 0; c < cards.length; c++) {
        var uid = cards[c].getAttribute('data-uid');
        var account = null;
        for (var i = 0; i < state.accounts.length; i++) {
          if (String(state.accounts[i].uid) === String(uid)) { account = state.accounts[i]; break; }
        }
        if (!account) continue;
        var nameEl = cards[c].querySelector('.wbs-name');
        if (nameEl) nameEl.textContent = state.mask ? maskAccountName(account.nickname || '(未命名)') : (account.nickname || '(未命名)');
        var switchEl = cards[c].querySelector('.wbs-acc-switch');
        if (switchEl && nameEl) switchEl.setAttribute('aria-label', panelText('切换到 ', 'Switch to ') + nameEl.textContent);
        var edition = cards[c].querySelector('.wbs-secondary-row .wbs-badge');
        if (edition) edition.hidden = !!(state.mask && account.enterpriseName);
        var valEl = cards[c].querySelector('.wbs-phone-cell .wbs-val');
        if (valEl) {
          var raw = account.phone ? account.phone : (account.uin ? account.uin : '-');
          valEl.textContent = state.mask ? maskAccountId(raw) : raw;
        }
      }
    }

    function toggleAccountMask() {
      cancelAccountAction(true);
      if (dashboard) dashboard.reset();
      state.mask = !state.mask;
      try { localStorage.setItem(WBS_ACCOUNT_MASK_KEY, state.mask ? '1' : '0'); } catch (_) {}
      applyAccountMask();
    }

    // 汇总只读已加载的账号状态；缺失/跨日的热力图不能计作已完成或未完成。
    function dailyOverview(accounts, day) {
      var checked = 0, active = 0, unknown = 0;
      accounts.forEach(function (account) {
        var c = account.checkin, a = account.growthTodayActive;
        if (c && c.ok && !c.inactive && (!c.date || c.date === day)) checked++;
        if (!a || a.ok !== true || a.date !== day || typeof a.is_active !== 'boolean') unknown++;
        else if (a.is_active) active++;
      });
      return { count: accounts.length, checked: checked, active: active, unknown: unknown };
    }
    function paintDailyOverview() {
      if (dashboard) dashboard.schedule();
      if (!accountsPane || WBS_PROFILE_IS_AI || CAPS.checkin === false) return;
      var d = dailyOverview(state.accounts, new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10));
      var stale = state.accountStale, last = panelText('上次记录', 'Last snapshot');
      var check = panelText('签到 ', 'Check-ins '), active = panelText('活跃 ', 'Active ');
      var checkedCount = d.checked + '/' + d.count, activeCount = d.active + '/' + d.count;
      var pending = d.unknown ? d.unknown + panelText(' 待确认', ' pending') : '';
      var text = (stale ? last : panelText('今日', 'Today')) + '   ' + check + checkedCount + '  ·  ' + active + activeCount + (pending ? '  ·  ' + pending : '');
      panel.querySelectorAll('.wbs-day-summary').forEach(function (node) {
        node.hidden = !d.count;
        if (node.dataset.dayKey === text) return;
        node.dataset.dayKey = text;
        if (!accountsPane.contains(node)) { node.textContent = text; return; }
        var heading = stale ? last : panelText('今日账号统计', 'Accounts today');
        var activityPending = d.unknown ? panelText(d.unknown + ' 个账号的活跃状态待确认', 'Activity pending for ' + d.unknown + (d.unknown === 1 ? ' account' : ' accounts')) : '';
        node.innerHTML = '<strong>' + heading + '</strong><span class="wd-day-metrics">' +
          '<span>' + panelText('已签到 ', 'Checked in ') + '<b>' + checkedCount + '</b></span>' +
          '<span>' + panelText('会话活跃 ', 'Active in chat ') + '<b>' + activeCount + '</b></span></span>' +
          (activityPending ? '<span class="wd-day-pending">' + activityPending + '</span>' : '');
      });
    }
    function mountDailyOverview(host) {
      if (!host || !CAPS.accounts || WBS_PROFILE_IS_AI || CAPS.checkin === false) return;
      var summary = document.createElement('div');
      summary.className = 'wbs-day-summary';
      summary.setAttribute('data-wbs-i18n-skip', '');
      host.insertBefore(summary, host.firstChild);
      paintDailyOverview();
    }
    // A successful request is not proof that the desktop client changed user.
    // Page verification can arrive later without changing the row layout key.
    // Full snapshots own the rows. Follow-up checks only update identity, never balances or focus.
    var identityDelays = [1000, 3000], identityTimer = null, identityRun = 0;
    var identityAttempt = 0, identityBusy = false, snapshotLoading = false;
    function stopIdentityCheck() {
      identityRun++;
      if (identityTimer !== null) {
        clearTimeout(identityTimer);
        removeTimer(buildTimeouts, identityTimer);
        identityTimer = null;
      }
      identityBusy = snapshotLoading = false;
    }
    function identityView() {
      var kind = state.accountMismatch ? 'mismatch' : state.accountStale ? 'offline' :
        state.identityChecking ? 'checking' : state.current && state.current.pageVerified === true ? 'verified' :
        state.current && state.current.identitySource === 'local' ? 'local' : 'unknown';
      var labels = {
        mismatch: panelText('账号不一致', 'Account mismatch'), offline: panelText('上次记录', 'Last snapshot'),
        checking: panelText('正在核实', 'Checking'), verified: panelText('当前使用中', 'In use'),
        local: panelText('当前', 'Current'), unknown: panelText('暂未确认', 'Unverified')
      };
      var reason = state.current && state.current.identityReason;
      var hint = '';
      if (kind === 'unknown') {
        if (reason === 'timeout') hint = panelText('客户端响应超时', 'Client timed out');
        else if (reason === 'disconnected') hint = panelText('客户端尚未连接', 'Client disconnected');
        else if (reason === 'service_unavailable' || reason === 'not_ready') hint = panelText('客户端账号信息尚未就绪', 'Account information is not ready');
        else if (reason === 'invalid_identity' || reason === 'empty_identity' || reason === 'getter_unavailable') hint = panelText('客户端未提供可核对的账号标识', 'No comparable account identifier');
        else if (reason === 'client_changed' || reason === 'local_changed') hint = panelText('核实期间账号或页面已变化', 'Account or page changed during verification');
        else if (reason) hint = panelText('暂时无法核实客户端账号', 'Unable to verify the client account');
      }
      var retry = panelText('重新核实', 'Check again');
      var sourceTitle = kind === 'local' ? panelText('根据本地登录配置判定', 'Based on local sign-in settings') :
        kind === 'verified' ? panelText('已与客户端账号核对', 'Verified by the client') : '';
      return {kind:kind, label:labels[kind], retry:hint ? hint + ' · ' + retry : retry,
        confirmed:!!sourceTitle, sourceTitle:sourceTitle};
    }
    function identityMarkup(view) {
      if (view.confirmed) return '<span title="' + escAttr(view.sourceTitle) + '" data-wbs-i18n-skip>' + esc(view.label) + '</span>';
      if (view.kind !== 'unknown') return esc(view.label);
      return '<button type="button" data-hub="verify" title="' + escAttr(view.retry) + '" aria-label="' +
        escAttr(view.label + ' · ' + view.retry) + '">' + esc(view.label) +
        shellIcon('M20 11a8 8 0 1 0-2 6M20 4v7h-7',13) + '</button>';
    }
    function paintAccountIdentity() {
      if (!accountsPane) return;
      var badge = accountsPane.querySelector('.wbs-cur-badge');
      var view = identityView();
      accountsPane.dataset.identity = view.kind;
      if (!badge) return;
      badge.hidden = !!state.accountStale;
      badge.classList.toggle('is-pending', !view.confirmed);
      var card = badge.closest('.wbs-card');
      if (view.confirmed) card.setAttribute('aria-current','true');
      else card.removeAttribute('aria-current');
      var key = view.kind + ':' + WBS_LANGUAGE + ':' + view.retry;
      if (badge.dataset.identityKey !== key) {
        badge.dataset.identityKey = key;
        badge.innerHTML = identityMarkup(view);
        badge.title = view.sourceTitle || (view.kind === 'unknown' ? view.retry : view.label);
      }
    }
    function applyIdentity(data) {
      var current = data.current;
      var mismatch = !!(data.current && (data.current.pendingSwitch || data.current.identityReason === 'mismatch'));
      var same = !!(current && current.uid && state.current && current.uid === state.current.uid);
      // The rendered list merges duplicate UIDs. Only a fresh, complete list can prove uniqueness.
      if (Array.isArray(data.accounts)) {
        state.identityUnique = same && data.accounts.filter(function (a) { return a.uid === current.uid; }).length === 1;
      }
      var unique = same && state.identityUnique && state.accounts.some(function (a) { return a.uid === current.uid; });
      var verified = unique && current.pageVerified === true && (!current.identitySource || current.identitySource === 'page') &&
        (!current.identityReason || current.identityReason === 'matched') && !mismatch;
      // An unambiguous local selection is sufficient for display, never for clearing a known conflict.
      mismatch = mismatch || (state.accountMismatch && !verified);
      var local = unique && current.identitySource === 'local' && current.pageVerified === false && !mismatch &&
        ['switching','client_changed','local_changed','matched','disconnected'].indexOf(current.identityReason) === -1;
      if (verified || local) identityAttempt = 0;
      stopIdentityCheck();
      if (current && state.current) {
        state.current = Object.assign({}, state.current, {pageVerified:verified, pendingSwitch:!!mismatch,
          identitySource:verified ? 'page' : local ? 'local' : 'none', identityReason:current.identityReason || ''});
      }
      state.identityChecking = !!(state.open && unique && !verified && !local && !mismatch && identityAttempt < identityDelays.length);
      showAccountStatus(!!mismatch, false, mismatch);
      if (!state.identityChecking) return;
      identityTimer = setBuildTimeout(function () {
        identityTimer = null;
        checkIdentity(false);
      }, identityDelays[identityAttempt++]);
    }
    function checkIdentity(manual) {
      if (!alive || !state.open || snapshotLoading || identityBusy) return;
      if (state.accountStale || !state.current || !state.current.uid || !state.identityUnique) return refresh();
      stopIdentityCheck();
      if (manual) identityAttempt = 0;
      var run = identityRun, uid = state.current.uid, timer;
      identityBusy = state.identityChecking = true;
      paintAccountIdentity();
      if (dashboard) dashboard.schedule();
      var deadline = new Promise(function (_, reject) {
        timer = setBuildTimeout(function () { reject(new Error('Identity check timed out')); }, 5500);
      });
      Promise.race([api('/api/accounts?identity=1'), deadline]).then(function (data) {
        if (!alive || !state.open || run !== identityRun) return;
        if (!data || !Object.prototype.hasOwnProperty.call(data,'current')) throw new Error('Invalid identity response');
        if (!data.current || data.current.uid !== uid) return refresh();
        applyIdentity(data);
      }).catch(function () {
        if (!alive || !state.open || run !== identityRun) return;
        stopIdentityCheck();
        state.identityChecking = false;
        showAccountStatus(true, false, state.accountMismatch);
      }).finally(function () { clearTimeout(timer); removeTimer(buildTimeouts,timer); });
    }
    function showAccountStatus(stale, loading, mismatch) {
      if (stale) cancelAccountAction(true);
      state.accountStale = stale;
      state.accountLoading = !!loading;
      state.accountMismatch = !!mismatch;
      if (robot) robot.paint();
      paintAccountIdentity();
      var banner = accountsPane.querySelector('.wbs-account-status');
      var list = accountsPane.querySelector('.wbs-acct-list');
      if (!banner || !list) return;
      banner.hidden = !stale && !loading;
      banner.querySelector('span').textContent = loading ? panelText('正在核实账号…', 'Checking account…') :
        mismatch ? panelText('账号不一致，已暂停切换。', 'Account mismatch. Switching paused.') :
        state.accounts.length ? panelText('刷新失败，显示上次记录。切换已暂停。', 'Refresh failed. Showing previous data. Switching paused.') :
        panelText('账号列表暂不可用，请检查本地服务。', 'Cannot load accounts. Check the local service.');
      banner.querySelector('button').hidden = !!loading;
      banner.querySelector('button').textContent = mismatch ? panelText('重新核实', 'Check again') : panelText('重试', 'Retry');
      accountsPane.classList.toggle('wbs-snapshot-stale', stale);
      list.setAttribute('aria-busy', String(!!loading));
      // 禁止操作旧快照，恢复时不覆盖原有的健康状态与请求禁用标记。
      accountsPane.querySelectorAll('.wbs-ops,.wbs-row-more,.wbs-login-btn').forEach(function (node) { node.inert = stale; });
      if (dashboard) dashboard.preferences.lock(stale || mismatch);
      if (accountTools) accountTools.inert = stale;
      paintDailyOverview();
    }
    if (accountsPane && CAPS.accounts) {
      accountsPane.insertAdjacentHTML('afterbegin', '<div class="wbs-account-status" role="status" data-wbs-i18n-skip hidden><span></span><button class="wbs-view-toggle" type="button"></button></div>');
      accountsPane.querySelector('.wbs-account-status button').addEventListener('click', refresh);
      function resumeIdentityCheck() {
        if (!state.open || snapshotLoading || identityBusy || identityTimer !== null || document.hidden) return;
        if (state.accountStale || identityView().kind === 'unknown') checkIdentity(true);
      }
      listen(window, 'online', resumeIdentityCheck);
      listen(window, 'focus', resumeIdentityCheck);
      listen(document, 'visibilitychange', resumeIdentityCheck);
      state._refresh = refresh;
      registerDisposer(function () { if (state._refresh === refresh) state._refresh = null; });
      mountDailyOverview(accountsPane);
      dashboard = mountAccountDashboard();
    }
    function refresh() {
      if (!CAPS.accounts) {
        if (sessionsPane && !sessionsPane.dataset.built) buildSessionsPane();
        return;
      }
      var forceDailyProgress = state.dailyProgressForceNext === true;
      state.dailyProgressForceNext = false;
      state.creditRunId++;
      state.activityRunId++;
      var requestId = state.accountRefreshId = (state.accountRefreshId || 0) + 1;
      stopIdentityCheck();
      snapshotLoading = state.identityChecking = true;
      identityAttempt = 0;
      showAccountStatus(!!state.accountStale, !!state.accountStale || !state.accounts.length, state.accountMismatch);
      var timeoutId;
      var deadline = new Promise(function (_, reject) {
        timeoutId = setBuildTimeout(function () { reject(new Error('Account list timed out')); }, 15000);
      });
      return Promise.race([api('/api/accounts'), deadline])
        .then(function (data) {
          if (!alive || requestId !== state.accountRefreshId) return;
          if (!data || !Array.isArray(data.accounts)) throw new Error('Invalid account list');
          render(data);
          // Lock the new DOM, not the rows that render() may have just replaced.
          applyIdentity(data);
          fetchCreditsForAccounts();
          fetchActivityForAccounts();
          fetchDailyProgressForAccounts(forceDailyProgress);
        })
        .catch(function (e) {
          if (!alive || requestId !== state.accountRefreshId) return;
          stopIdentityCheck();
          state.identityChecking = false;
          showAccountStatus(true, false, state.accountMismatch);
          if (!state.accounts.length) {
            accountsPane.querySelector('.wbs-acct-list').textContent = '';
            state.accountLayoutKey = null;
          }
        }).finally(function () { clearTimeout(timeoutId); removeTimer(buildTimeouts, timeoutId); });
    }

    function updateAccountSummary() {
      var count = accountsPane.querySelector('#wbs-acct-count');
      var total = accountsPane.querySelector('#wbs-acct-total');
      if (!count || !total) return;
      count.textContent = String(state.accounts.length);
      if (!state.accounts.length) {
        state.creditSummaryValue = 0;
        total.textContent = fmtCredits(0);
        return;
      }
      // 初次打开时如果接口带有缓存积分，先把它作为已知值；后续刷新期间始终保留上一次完整结果。
      if (state.creditSummaryValue === null) {
        var cachedSum = 0;
        var cachedCount = 0;
        state.accounts.forEach(function (a) {
          if (typeof a.credits === 'number' && isFinite(a.credits)) {
            cachedSum += a.credits;
            cachedCount++;
          }
        });
        if (cachedCount) state.creditSummaryValue = cachedSum;
      }
      total.textContent = state.creditSummaryValue === null ? '查询中…' : fmtCredits(state.creditSummaryValue).replace(/\.00$/, '');
    }

    function rotationToday() {
      var d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function closeRotationNotice() {
      var notice = state.rotationNotice;
      if (!notice) return;
      if (notice.timer) clearInterval(notice.timer);
      if (notice.place) window.removeEventListener('resize', notice.place);
      if (notice.node && notice.node.parentNode) notice.node.remove();
      fab.classList.remove('wbs-fab-credit-alert');
      robot.paint();
      state.rotationNotice = null;
    }

    function showRotationNotice(candidate) {
      if (!rotationReminderEnabled() || !candidate || !candidate.uid || state.open || state.rotationNotice || state.accountStale || (state.current && state.current.pendingSwitch)) return;
      var today = rotationToday();
      var dismissed = '';
      try { dismissed = localStorage.getItem('wbs-credit-rotation-dismiss-' + PROFILE_ID) || ''; } catch (_) {}
      if (dismissed === today) return;
      var shown = 0;
      try {
        var raw = JSON.parse(localStorage.getItem('wbs-credit-rotation-shown-' + PROFILE_ID) || '{}');
        shown = raw && raw.day === today ? Number(raw.count) || 0 : 0;
        localStorage.setItem('wbs-credit-rotation-shown-' + PROFILE_ID, JSON.stringify({ day: today, count: shown + 1 }));
      } catch (_) {}
      var node = document.createElement('div');
      node.className = 'wbs-credit-rotation-notice';
      node.setAttribute('role', 'status');
      var title = '要切换账号吗？';
      var expiryCopy = Number.isFinite(Number(candidate.expiresAt))
        ? ('，有 <b>' + esc(fmtCredits(candidate.remaining)) + '</b> 积分将在 <b>' + esc(formatRotationDuration(candidate.expiresAt)) + '</b> 内过期')
        : '，当前有可用积分';
      var copy = '检测到积分到期时间最临近的账号「' + esc(switchFlowAccountLabel(candidate.uid, candidate.nickname || '未命名账号')) + '」' + expiryCopy;
      node.innerHTML = '<div class="wbs-credit-rotation-title">' + title + '</div>' +
        '<div class="wbs-credit-rotation-copy">' + copy + '</div>' +
        '<div class="wbs-credit-rotation-actions"><button type="button" class="wbs-credit-rotation-switch">切换到此账号</button>' +
        (shown >= 1 ? '<button type="button" class="wbs-credit-rotation-today">今天不再提醒</button>' : '') +
        '<button type="button" class="wbs-credit-rotation-close" aria-label="关闭">关闭（30）</button></div>';
      mountPersistentOverlay(node);
      function place() {
        var width = Math.min(330, Math.max(260, window.innerWidth - 24));
        node.style.width = width + 'px';
        // Use the untransformed fixed position. Auto-dock moves/rotates the
        // robot with CSS, so its transformed bounding box can sit outside the
        // viewport and make an anchored notice appear to be missing.
        var right = parseFloat(fab.style.right);
        var bottom = parseFloat(fab.style.bottom);
        if (!Number.isFinite(right)) right = 22;
        if (!Number.isFinite(bottom)) bottom = 22;
        var fabWidth = (fab.offsetWidth || 82) * 0.5;
        var fabHeight = (fab.offsetHeight || 64) * 0.5;
        var anchorRight = window.innerWidth - right;
        var anchorTop = window.innerHeight - bottom - fabHeight;
        var left = Math.max(12, Math.min(window.innerWidth - width - 12, anchorRight - width));
        node.style.left = left + 'px';
        node.style.top = Math.max(12, Math.min(window.innerHeight - node.offsetHeight - 12, anchorTop - node.offsetHeight - 12)) + 'px';
      }
      place();
      var remaining = 30;
      var timer = setInterval(function () {
        remaining -= 1;
        var closeButton = node.querySelector('.wbs-credit-rotation-close');
        if (closeButton) closeButton.textContent = '关闭（' + Math.max(0, remaining) + '）';
        if (remaining <= 0) closeRotationNotice();
      }, 1000);
      state.rotationNotice = { node: node, timer: timer, uid: candidate.uid };
      fab.classList.add('wbs-fab-credit-alert');
      robot.paint();
      node.querySelector('.wbs-credit-rotation-close').addEventListener('click', closeRotationNotice);
      var todayBtn = node.querySelector('.wbs-credit-rotation-today');
      if (todayBtn) todayBtn.addEventListener('click', function () {
        try { localStorage.setItem('wbs-credit-rotation-dismiss-' + PROFILE_ID, today); } catch (_) {}
        closeRotationNotice();
      });
      node.querySelector('.wbs-credit-rotation-switch').addEventListener('click', function (event) {
        var button = event.currentTarget;
        if (button.disabled) return;
        button.disabled = true;
        button.textContent = '切换中…';
        api('/api/switch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uid: candidate.uid, reload: true, currentConversationId: acSwitchConversationId() }) })
          .then(function (result) {
            closeRotationNotice();
            toast(panelText('正在核对 WorkBuddy 账号…', 'Checking the WorkBuddy account…'), false, root);
            setBuildTimeout(refresh, 1200);
          })
          .catch(function (error) {
            button.disabled = false;
            button.textContent = '切换到此账号';
            toast('切换失败：' + (error.message || error), true, root);
          });
      });
      window.addEventListener('resize', place);
      state.rotationNotice.place = place;
    }

    function formatRotationEta(expiresAt) {
      var ts = Number(expiresAt);
      if (!Number.isFinite(ts)) return '未设置时间';
      var diff = Math.max(0, ts - Date.now());
      if (diff < 3600000) return Math.max(1, Math.ceil(diff / 60000)) + ' 分钟后';
      if (diff < 86400000) return Math.ceil(diff / 3600000) + ' 小时后';
      return Math.ceil(diff / 86400000) + ' 天后';
    }

    function formatRotationDuration(expiresAt) {
      var ts = Number(expiresAt);
      if (!Number.isFinite(ts)) return '较长时间';
      var diff = Math.max(0, ts - Date.now());
      if (diff <= 3 * 86400000) {
        var minutes = Math.max(1, Math.ceil(diff / 60000));
        return Math.floor(minutes / 60) + ' 小时 ' + minutes % 60 + ' 分';
      }
      return Math.max(1, Math.ceil(diff / 86400000)) + ' 天';
    }

    function checkCreditRotationAfterSession() {
      if (!CAPS.accounts || !rotationReminderEnabled() || state.open || state.rotationNotice) return;
      function run() {
        if (!rotationReminderEnabled() || !state.current || !state.current.uid || state.rotationNotice) return;
        var current = state.accounts.filter(function (account) { return String(account.uid) === String(state.current.uid); })[0] || { uid: state.current.uid, creditSegments: [] };
        api('/api/credit-rotation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uid: current.uid, previousSegments: current.creditSegments }),
        }).then(function (result) {
          current.creditSegments = Array.isArray(result && result.current && result.current.segments) ? result.current.segments : current.creditSegments;
          if (!result || !result.shouldSuggest || !result.candidate) return;
          showRotationNotice(result.candidate);
        }).catch(function () {});
      }
      if (state.current) { run(); return; }
      api('/api/accounts').then(function (data) {
        if (!alive || state.open || !data) return;
        state.current = data.current || null;
        state.accounts = mergeAccountSnapshot(state.accounts, data.accounts || []);
        run();
      }).catch(function () {});
    }

    function updateCheckinCells(accounts) {
      var cards = accountsPane.querySelectorAll('.wbs-card');
      var byUid = {};
      (accounts || []).forEach(function (a) {
        for (var j = 0; j < state.accounts.length; j++) {
          if (state.accounts[j].uid === a.uid) {
            state.accounts[j].checkin = a.checkin;
            // daemon 解除了 needs_reauth / auto disabled 后，这条刷新路径原先只同步签到与用量，
            // 徽标却拿 state 里的旧 health 重绘 ⇒ 「后台恢复了、标签还在」。必须与主 render 同一口径。
            if (Object.prototype.hasOwnProperty.call(a, 'health')) state.accounts[j].health = a.health;
            if (Object.prototype.hasOwnProperty.call(a, 'activityStreak') &&
                (isKnownActivityStreak(a.activityStreak) || !isKnownActivityStreak(state.accounts[j].activityStreak))) {
              state.accounts[j].activityStreak = a.activityStreak;
            }
            if (Object.prototype.hasOwnProperty.call(a, 'todayUsage')) state.accounts[j].todayUsage = a.todayUsage;
            state.accounts[j].modelRateLimits = Array.isArray(a.modelRateLimits) ? a.modelRateLimits : [];
            byUid[a.uid] = state.accounts[j];
            break;
          }
        }
      });
      for (var i = 0; i < cards.length; i++) {
        var uid = cards[i].getAttribute('data-uid');
        var account = byUid[uid];
        if (!account) continue;
        var cell = cards[i].querySelector('.wbs-credit-cell');
        var status = cell && cell.querySelector('.wbs-account-tags');
        if (status) status.outerHTML = accountStatusTagsHtml(account);
        var nameGroup = cards[i].querySelector('.wbs-name-group');
        var checkinSlot = nameGroup && nameGroup.querySelector('.wbs-checkin-slot');
        var checkinBadge = checkinBadgeHtml(account);
        if (checkinSlot) {
          if (checkinBadge) checkinSlot.outerHTML = checkinBadge;
          else checkinSlot.remove();
        } else if (checkinBadge && nameGroup) {
          nameGroup.insertAdjacentHTML('beforeend', checkinBadge);
        }
        var modelLimitSlot = nameGroup && nameGroup.querySelector('.wbs-model-rate-limit-slot');
        var modelLimitBadge = typeof modelRateLimitBadgeHtml === 'function' ? modelRateLimitBadgeHtml(account) : '';
        if (modelLimitSlot) {
          if (modelLimitBadge) modelLimitSlot.outerHTML = modelLimitBadge;
          else modelLimitSlot.remove();
        } else if (modelLimitBadge && nameGroup) {
          nameGroup.insertAdjacentHTML('beforeend', modelLimitBadge);
        }
        if (cell) {
          var hidden = isIdentityExpired(account);
          // 不再整格隐藏/清空：过期时由 creditBlockHtml 展示「登录身份过期」诊断文案
          cell.classList.remove('wbs-credit-hidden');
          cell.innerHTML = creditBlockHtml(account.credits, account.creditSegments, account);
          var breakdown = cards[i].querySelector('.wbs-credit-detail');
          if (breakdown) breakdown.innerHTML = creditDetailHtml(account.credits, account.creditSegments, account);
          // F2：健康徽标一并重绘（与上面 updateCreditCell 同一理由）。
          var healthCell = cards[i].querySelector('.wbs-health-cell');
          if (healthCell) healthCell.innerHTML = healthBadgeHtml(account);
          var switchBtn = cards[i].querySelector('.wbs-acc-switch');
          if (switchBtn) switchBtn.style.display = hidden || account.creditExpired || account.authValid === false || accountHealthLocked(account) ? 'none' : '';
        }
        paintAccountDetailActivity(cards[i], account);
      }
      updateDailyProgressCells();
      paintDailyOverview();
    }

    // Completion events update existing rows without replacing the account list or scroll position.
    var accountRefreshPending = false;
    listen(window, 'workdaddy:accounts-updated', function () {
      if (!alive || !state.open || accountRefreshPending) return;
      accountRefreshPending = true;
      setBuildTimeout(function () {
        accountRefreshPending = false;
        if (!state.open) return;
        var snapshotId = state.accountRefreshId, run = identityRun;
        api('/api/accounts').then(function (data) {
          if (!alive || !state.open || snapshotId !== state.accountRefreshId || !data || !Array.isArray(data.accounts)) return;
          if (run === identityRun && !snapshotLoading && Object.prototype.hasOwnProperty.call(data,'current')) {
            if (state.accountStale || (data.current && data.current.uid) !== (state.current && state.current.uid)) return refresh();
            applyIdentity(data);
          }
          if (state.accountStale) return;
          updateCheckinCells(data.accounts || []);
          if (!activityBatchPromise) fetchActivityForAccounts();
          else activityBatchPending = true;
        }).catch(function () {});
      }, 150);
    });

    var activityBatchPromise = null;
    var activityBatchPending = false;
    var activityRetryTimer = null;
    function fetchActivityForAccounts() {
      if (!alive || WBS_PROFILE_IS_AI || !state.open || !CAPS.accounts) return;
      clearTimeout(activityRetryTimer);
      var runId = ++state.activityRunId;
      // 快速重开时先让上一批在途请求结束，跨批次也最多两个并发。
      if (activityBatchPromise) { activityBatchPending = true; return; }
      var accounts = state.accounts.slice();
      var next = 0;
      var retryAt = 0;
      function worker() {
        if (!alive || !state.open || runId !== state.activityRunId || next >= accounts.length) return Promise.resolve();
        var account = accounts[next++];
        // [2026-10-01 吸纳上游 1.2.10] 同一 worker 内**串行**再取一次「今日是否真的活跃」。
        // 该接口只读后端记录，**不会发送提示词、也不会触发签到**（上游注释原文）。
        return api('/api/growth/streak', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uid: account.uid }) })
          .then(function (result) { return result.activityStreak; })
          .catch(function () { return { days: null, status: 'unavailable' }; })
          .then(function (value) {
            if (!alive || !state.open || runId !== state.activityRunId) return;
            return api('/api/growth/today-active', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ uid: account.uid }) })
              .catch(function () { return null; })
              .then(function (today) { return { streak: value, today: today }; });
          })
          .then(function (result) {
            if (!alive || !state.open || runId !== state.activityRunId) return;
            var value = result.streak;
            var current = state.accounts.filter(function (a) { return a.uid === account.uid; })[0];
            if (!current) return;
            current.growthTodayActive = result.today;
            paintDailyOverview();
            // 取不到就当未知：容器保持未完成，并安排一次退避重试
            if (!result.today || result.today.ok !== true) retryAt = Math.max(retryAt, Date.now() + 30100);
            if (!isKnownActivityStreak(value)) {
              // daemon 对失败退避 30 秒：到期后再重试，避免重开面板时反复命中失败缓存。
              retryAt = Math.max(retryAt, (Number(value && value.fetchedAt) || Date.now()) + 30100);
            }
            if (isKnownActivityStreak(value) || !isKnownActivityStreak(current.activityStreak)) current.activityStreak = value;
            accountsPane.querySelectorAll('.wbs-card').forEach(function (card) {
              if (card.getAttribute('data-uid') !== current.uid) return;
              var slot = card.querySelector('.wbs-checkin-slot');
              if (slot) slot.outerHTML = checkinBadgeHtml(current);
              var growthControl = card.querySelector('.wbs-daily-rings');
              if (growthControl) growthControl.innerHTML = dailyRingsSvg(current) + activityStreakHtml(current);
              paintAccountDetailActivity(card, current);
            });
          }).then(worker);
      }
      activityBatchPromise = Promise.all([worker(), worker()]).finally(function () {
        activityBatchPromise = null;
        if (activityBatchPending) {
          activityBatchPending = false;
          fetchActivityForAccounts();
          return;
        }
        if (!alive || !state.open || runId !== state.activityRunId || !retryAt || state.activityRetryUsed) return;
        state.activityRetryUsed = true;
        activityRetryTimer = setBuildTimeout(function () {
          if (alive && state.open && runId === state.activityRunId) fetchActivityForAccounts();
        }, Math.max(0, retryAt - Date.now()));
      });
    }

    function requestCredit(uid) {
      return new Promise(function (resolve, reject) {
        var settled = false;
        var timer = setTimeout(function () {
          if (settled) return;
          settled = true;
          reject(new Error('积分查询超时'));
        }, 20000);
        api('/api/credits', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ uid: uid }),
        }).then(function (r) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(r);
        }).catch(function (e) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(e);
        });
      });
    }

    function updateCreditSummaryFromAccounts() {
      var sum = 0;
      state.accounts.forEach(function (account) {
        if (typeof account.credits === 'number' && isFinite(account.credits)) sum += account.credits;
      });
      state.creditSummaryValue = sum;
      updateAccountSummary();
    }

    function refreshCreditForAccount(uid) {
      uid = String(uid || '').trim();
      if (!uid || !alive || !state.accounts.some(function (account) { return account.uid === uid; })) return Promise.resolve();
      var generation = (state.creditRefreshGeneration[uid] || 0) + 1;
      state.creditRefreshGeneration[uid] = generation;
      return requestCredit(uid).then(function (result) {
        if (!alive || generation !== state.creditRefreshGeneration[uid]) return;
        var account = state.accounts.find(function (item) { return item.uid === uid; });
        if (!account) return;
        state.creditRefreshGeneration[uid] = generation + 1;
        account.credits = typeof result.credits === 'number' && isFinite(result.credits) ? result.credits : null;
        account.creditSegments = Array.isArray(result.segments) ? result.segments : [];
        account.creditUnlimited = !!result.unlimited;
        account.creditExpired = false;
        if (Object.prototype.hasOwnProperty.call(result, 'todayUsage')) account.todayUsage = result.todayUsage;
        updateCreditCell(uid, account.credits, account.creditSegments);
        updateCreditSummaryFromAccounts();
      }).catch(function (error) {
        if (!alive || generation !== state.creditRefreshGeneration[uid]) return;
        var account = state.accounts.find(function (item) { return item.uid === uid; });
        if (!account || !(error && error.payload && error.payload.expired)) return;
        state.creditRefreshGeneration[uid] = generation + 1;
        account.credits = null;
        account.creditSegments = [];
        account.creditUnlimited = false;
        account.creditExpired = true;
        updateCreditCell(uid, null, []);
        updateCreditSummaryFromAccounts();
      });
    }

    // 积分查询按 200ms 节奏发起，允许请求重叠，避免前一个账号的慢接口阻塞后续账号。
    function fetchCreditsForAccounts() {
      if (!state.open || !state.accounts || !state.accounts.length) return;
      var runId = ++state.creditRunId;
      var accounts = state.accounts.slice();
      state.creditRemaining = accounts.length;
      function settleBatch() {
        if (runId !== state.creditRunId || state.creditRemaining !== 0) return;
        if (state.accountSortPending) {
          state.accountSortPending = false;
          sortAccountsByCreditExpiry();
          reorderAccountCards();
        }
        // 后续后台批次只更新缓存，下次打开前再排序，避免逐条响应导致账号反复移动。
        updateCreditSummaryFromAccounts();
      }
      function queryAccount(a) {
        if (runId !== state.creditRunId || !state.open) return;
        var generation = state.creditRefreshGeneration[a.uid] || 0;
        // 无论成功、HTTP 错误、身份过期还是超时，都必须进入 finally。
        Promise.resolve().then(function () { return requestCredit(a.uid); })
          .then(function (r) {
            if (runId !== state.creditRunId || generation !== (state.creditRefreshGeneration[a.uid] || 0)) return;
            var credits = r && typeof r.credits === 'number' && isFinite(r.credits) ? r.credits : null;
            var segments = r && Array.isArray(r.segments) ? r.segments : [];
            var unlimited = !!(r && r.unlimited);
            var hasTodayUsage = !!(r && Object.prototype.hasOwnProperty.call(r, 'todayUsage'));
            for (var i = 0; i < state.accounts.length; i++) {
              if (state.accounts[i].uid === a.uid) {
                state.accounts[i].credits = credits;
                state.accounts[i].creditSegments = segments;
                state.accounts[i].creditUnlimited = unlimited;
                state.accounts[i].creditExpired = false;
                if (hasTodayUsage) state.accounts[i].todayUsage = r.todayUsage;
                // daemon 在 credits 成功时已解除 needs_reauth 并回显最新健康视图；
                // 就地同步，否则徽标与切号按钮要等下次打开面板才刷新。
                if (r && r.health) state.accounts[i].health = r.health;
                break;
              }
            }
            updateCreditCell(a.uid, credits, segments);
          })
          .catch(function (e) {
            if (runId !== state.creditRunId || generation !== (state.creditRefreshGeneration[a.uid] || 0)) return;
            // daemon 对 token 失效返回结构化 401 {expired:true}：标记为登录身份过期，
            // 卡片上展示可诊断文案而不是空白或「-」（同样不弹 toast，避免面板抖动）。
            var accountExpired = !!(e && e.payload && e.payload.expired);
            for (var i = 0; i < state.accounts.length; i++) {
              if (state.accounts[i].uid === a.uid) {
                if (!accountExpired && state.accounts[i].credits !== undefined) return;
                state.accounts[i].credits = null;
                state.accounts[i].creditSegments = [];
                state.accounts[i].creditUnlimited = false;
                state.accounts[i].creditExpired = accountExpired;
                break;
              }
            }
            updateCreditCell(a.uid, null);
          })
          .finally(function () {
            if (runId !== state.creditRunId) return;
            state.creditRemaining = Math.max(0, state.creditRemaining - 1);
            settleBatch();
          });
      }
      accounts.forEach(function (a, idx) {
        setBuildTimeout(function () { queryAccount(a); }, idx * 200);
      });
    }

    function updateCreditCell(uid, credits, segments) {
      if (dashboard) dashboard.schedule();
      var cards = accountsPane.querySelectorAll('.wbs-card');
      var card = null;
      for (var i = 0; i < cards.length; i++) {
        if (cards[i].getAttribute('data-uid') === uid) { card = cards[i]; break; }
      }
      if (!card) return;
      var elCredit = card.querySelector('.wbs-credit-cell');
      if (!elCredit) return;
      var account = null;
      for (var j = 0; j < state.accounts.length; j++) {
        if (state.accounts[j].uid === uid) { account = state.accounts[j]; break; }
      }
      var hidden = isIdentityExpired(account);
      elCredit.classList.remove('wbs-credit-hidden');
      elCredit.innerHTML = creditBlockHtml(credits, segments || [], account);
      var breakdown = card.querySelector('.wbs-credit-detail');
      if (breakdown) breakdown.innerHTML = creditDetailHtml(credits, segments, account);
      // F2：健康徽标随积分刷新一起就地重绘 —— 不然它要等到 layout key 变化（账号增删/改名）才更新，
      // 冷却到期或状态转换会一直显示旧值。
      var healthCell = card.querySelector('.wbs-health-cell');
      if (healthCell) healthCell.innerHTML = healthBadgeHtml(account);
      var cellSwitch = card.querySelector('.wbs-acc-switch');
      if (cellSwitch) cellSwitch.style.display = hidden || (account && (account.creditExpired || account.authValid === false)) || accountHealthLocked(account) ? 'none' : '';
    }
