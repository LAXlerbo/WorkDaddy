  // ACP 实时体验：每秒刷新的可见文本流 tok/s 与阶段状态。
  // 用纯文本轮的服务端 usage 校准 token/字符系数，仅换算可见文本流；
  // 工具调用输出不推文本帧，不纳入实时统计。完整已结算统计延后到悬停与回复结束后（session-cost）。

  var streamRate = (function () {
    // 代际自清理：热重注入时先销毁旧实例并标记新代际，旧订阅即使漏解绑也会自行退订。
    var GEN = 'sr' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    try {
      if (window.__wbsStreamRate && typeof window.__wbsStreamRate.destroy === 'function') window.__wbsStreamRate.destroy();
      window.__wbsStreamRateGen = GEN;
    } catch (_) {}
    var TEXT_UPDATES = { 'agent_message_chunk': 1, 'agent_thought_chunk': 1 };
    var CAL_KEY = 'workdaddy.session.streamRateCalib';
    var calib = 0.43; // token/字符，仅由无工具调用的纯文本轮服务端 usage 校准
    try {
      var savedCalib = Number(localStorage.getItem(CAL_KEY));
      if (savedCalib >= 0.3 && savedCalib <= 0.9) calib = savedCalib;
    } catch (_) {}
    var now = function () { return performance.now(); };
    var S = { convId: '', streaming: false, lastDeltaAt: 0, lastToolAt: 0, chars: 0, win: [], hadTool: false, prompt: 0, completion: 0, hit: 0, miss: 0, turns: 0, fn: '', hasCache: false };
    var D = { bridge: false, bridgeEvents: 0, acpFrames: 0, textFrames: 0, usageFrames: 0, updates: {}, lastUsage: '' };
    var unsub = null, retry = null, destroyed = false;

    function bind(id) {
      if (!id || typeof id !== 'string' || S.convId === id) return;
      S.convId = id;
      S.streaming = false; S.lastDeltaAt = 0; S.lastToolAt = 0; S.chars = 0; S.win = []; S.hadTool = false; S.prompt = 0; S.completion = 0;
      S.hit = 0; S.miss = 0; S.turns = 0;
      S.fn = ''; S.hasCache = false; D.lastUsage = '';
    }
    function visitUpdates(o, d) {
      if (!o || typeof o !== 'object' || d > 6) return;
      if (typeof o.sessionUpdate === 'string') {
        var name = o.sessionUpdate;
        D.acpFrames++;
        D.updates[name] = (D.updates[name] || 0) + 1;
        if (TEXT_UPDATES[name]) {
          var len = blockText(o.content).length;
          if (len) {
            S.streaming = true; S.lastDeltaAt = now(); S.chars += len; D.textFrames++;
          }
        } else if (name === 'tool_call_update') {
          S.lastToolAt = now(); S.hadTool = true; S.streaming = true; D.toolFrames = (D.toolFrames || 0) + 1;
        }
        return;
      }
      for (var k in o) if (o[k] && typeof o[k] === 'object') visitUpdates(o[k], d + 1);
    }
    function findUsage(o, d) {
      if (!o || typeof o !== 'object' || d > 6) return null;
      var u = o.usage;
      if (u && typeof u === 'object' && !Array.isArray(u)) {
        var keys = ['inputTokens', 'outputTokens', 'prompt_tokens', 'completion_tokens',
          'input_tokens', 'output_tokens', 'cachedReadTokens', 'totalTokens',
          'prompt_cache_hit_tokens', 'prompt_cache_miss_tokens', 'cache_read_input_tokens'];
        for (var i = 0; i < keys.length; i++) if (typeof u[keys[i]] === 'number') return u;
        var det = u.details;
        if (det && typeof det === 'object' &&
            (typeof det.promptCacheHitTokens === 'number' || typeof det.promptCacheMissTokens === 'number')) return u;
      }
      for (var k2 in o) if (k2 !== 'usage' && o[k2] && typeof o[k2] === 'object') {
        var r2 = findUsage(o[k2], d + 1);
        if (r2) return r2;
      }
      return null;
    }
    function blockText(c) {
      if (!c) return '';
      if (typeof c === 'string') return c;
      if (Array.isArray(c)) {
        var s = '';
        for (var i = 0; i < c.length; i++) s += blockText(c[i]);
        return s;
      }
      return typeof c.text === 'string' ? c.text : (typeof c.content === 'string' ? c.content : '');
    }
    function maxOf(usage, det, names) {
      var best = null;
      for (var i = 0; i < names.length; i++) {
        var n = names[i];
        if (typeof usage[n] === 'number' && (best === null || usage[n] > best)) best = usage[n];
        if (det && typeof det[n] === 'number' && (best === null || det[n] > best)) best = det[n];
      }
      return best;
    }
    function consume(payload) {
      visitUpdates(payload, 0);
      var u = findUsage(payload, 0);
      if (u) {
        D.acpFrames++; D.usageFrames++;
        var det = (u.details && typeof u.details === 'object') ? u.details : null;
        var g = function () {
          for (var i = 0; i < arguments.length; i++) if (typeof u[arguments[i]] === 'number') return u[arguments[i]];
          return undefined;
        };
        var p = g('inputTokens', 'prompt_tokens', 'input_tokens');
        var c = g('outputTokens', 'completion_tokens', 'output_tokens');
        var hit = maxOf(u, det, ['prompt_cache_hit_tokens', 'cachedReadTokens', 'cache_read_input_tokens', 'promptCacheHitTokens']);
        var miss = maxOf(u, det, ['prompt_cache_miss_tokens', 'cache_miss_input_tokens', 'promptCacheMissTokens']);
        if (c === undefined) return; // 上下文用量更新不代表一次调用结束
        S.prompt = p || 0; S.completion = c;
        var fp = [p, c, hit, miss].join(':');
        if (fp === S.fn && !S.streaming) return;
        // 仅无工具调用的纯文本轮校准 token/字符；工具轮的 completion 含未推送参数，禁止校准。
        if (!S.hadTool && S.chars > 60 && c > 0) {
          var ratio = c / S.chars;
          if (ratio >= 0.3 && ratio <= 0.9) {
            calib = Math.max(0.3, Math.min(0.9, calib * 0.7 + ratio * 0.3));
            try { localStorage.setItem(CAL_KEY, String(calib)); } catch (_) {}
          }
        }
        S.streaming = false; S.win = []; S.chars = 0; S.hadTool = false;
        S.fn = fp; S.turns++;
        // 诊断仅保留最近一次，缺失与明确零命中要区分，不把旧轮次数据混入。
        S.hit = hit || 0;
        S.miss = miss === null ? Math.max(0, (p || 0) - S.hit) : miss;
        S.hasCache = hit !== null && S.hit >= 0 && S.miss >= 0 && (miss !== null || p >= hit);
        D.lastUsage = 'outputTokens=' + c;
      }
    }
    function handleConversation(channel, payload) {
      if (typeof channel !== 'string' || channel.indexOf('wb:conversation:') !== 0) return;
      if (!payload || typeof payload !== 'object') return;
      D.bridgeEvents++;
      if (channel === 'wb:conversation:promptDispatched' || !payload.conversationId) return;
      if (S.convId !== payload.conversationId && typeof getConversationId === 'function' &&
          payload.conversationId !== ((window.__wbsAdapter && window.__wbsAdapter.currentActiveSessionId) || getConversationId())) return;
      bind(payload.conversationId);
      consume(payload);
    }
    function subscribe() {
      if (destroyed || D.bridge || typeof window.__wbEventBridge !== 'function') return false;
      try {
        var f = window.__wbEventBridge(function (channel, payload) {
          if (window.__wbsStreamRateGen !== GEN) { if (typeof f === 'function') f(); return; }
          // WorkBuddy 5.14.2+ 不再逐条推送 wb:conversation:requestUpdate，
          // 而是把 ACP 帧打包进 wb:internal:stream-frame.updates[]，逐条解包后走原判据。
          if (channel === 'wb:internal:stream-frame') {
            var list = payload && Array.isArray(payload.updates) ? payload.updates : [];
            var streamCid = typeof payload.stream === 'string' && payload.stream.indexOf('conversation:') === 0
              ? payload.stream.slice('conversation:'.length) : '';
            for (var i = 0; i < list.length; i++) {
              var u = list[i];
              if (!u || typeof u !== 'object') continue;
              var p = u.payload && typeof u.payload === 'object' ? u.payload : u;
              if (streamCid && !p.conversationId) {
                try { p = Object.assign({}, p, { conversationId: streamCid }); } catch (_) {}
              }
              handleConversation(u.event, p);
            }
            return;
          }
          handleConversation(channel, payload);
        });
        if (typeof f === 'function') unsub = f;
        D.bridge = true;
        return true;
      } catch (_) { return false; }
    }
    function status() {
      if (!destroyed && !D.bridge) subscribe();
      var t = now();
      S.win.push({ t: t, chars: S.chars });
      while (S.win.length > 2 && t - S.win[0].t > 3000) S.win.shift();
      var textActive = S.lastDeltaAt > 0 && t - S.lastDeltaAt <= 2500;
      var toolActive = S.lastToolAt > 0 && t - S.lastToolAt <= 8000;
      if (S.streaming && !textActive && !toolActive) S.streaming = false;
      var phase = 'idle', charPerSec = null;
      if (S.streaming) {
        if (textActive) {
          phase = 'text';
          var base = S.win[0];
          var span = t - base.t;
          if (span >= 400 && S.chars > base.chars) charPerSec = (S.chars - base.chars) * 1000 / span;
        } else phase = toolActive ? 'tool' : 'waiting';
      }
      return {
        available: D.bridge,
        streaming: S.streaming,
        phase: phase,
        charPerSec: charPerSec,
        calib: calib,
        tokPerSec: charPerSec !== null ? charPerSec * calib : null,
        convId: S.convId,
        turns: S.turns,
        hitRate: S.hasCache && S.hit + S.miss > 0 ? S.hit / (S.hit + S.miss) : null,
        diag: {
          bridge: D.bridge, bridgeEvents: D.bridgeEvents, acpFrames: D.acpFrames,
          textFrames: D.textFrames, usageFrames: D.usageFrames, toolFrames: D.toolFrames || 0,
          updates: Object.keys(D.updates), lastUsage: D.lastUsage, chars: S.chars, calib: Math.round(calib * 1000) / 1000, hadTool: S.hadTool,
        },
      };
    }
    function destroy() {
      if (destroyed) return;
      destroyed = true;
      if (window.__wbsStreamRateGen === GEN) window.__wbsStreamRateGen = null;
      if (unsub) { try { unsub(); } catch (_) {} unsub = null; }
      if (retry) { clearInterval(retry); retry = null; }
      D.bridge = false;
      S.streaming = false;
    }
    subscribe();
    if (!D.bridge) {
      retry = setInterval(function () {
        if (subscribe() && retry) { clearInterval(retry); retry = null; }
      }, 2000);
    }
    return { status: status, destroy: destroy, feed: consume, bind: bind };
  })();
  try { window.__wbsStreamRate = streamRate; } catch (_) {}
