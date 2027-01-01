/**
 * 右下角悬浮组件（注入到 WorkBuddy 渲染进程，由 daemon.js 通过 CDP 注入执行）
 *
 * 功能：
 *  1. 右下角官网同款机器人按钮，支持拖动与自动停靠
 *  2. 点击按钮弹出账号面板（白色主题）：面板右下角与按钮右下角重叠；面板打开时按钮隐藏，关闭后恢复
 *  3. 账号列表展示 昵称 / 手机（明文） / Token 过期时间（<7 天红字）；不展示 uid/uin/上次登录
 *  4. 每账号右侧为「发起会话」「切换」「删除」纯图标按钮；发起会话使用备份 token，不切换当前账号
 *  5. 登录新账号：无感添加
 *  6. 每日签到由自动化任务管理，账号页只显示当天已确认的签到状态
 *  6. 备份由守护进程自动完成，面板不提供备份按钮
 *
 * 与后端通信：fetch 本地 daemon（__WBS_API__ 占位符在注入时替换为实际地址）
 * 幂等：window.__wbsWidget 防重复注入；document.body 未就绪时等待 DOMContentLoaded。
 */
// Activity signals contain no key, text, target or pointer coordinates.
function createUsageActivity(options) {
  var doc = options.document, win = options.window;
  var alive = true, last = null, lastDay = '';
  function notify(event) {
    if (!alive || doc.visibilityState !== 'visible' || !doc.hasFocus()) return;
    if (event && event.isTrusted !== true) return;
    var time = options.now();
    var day = new Date(time + 8 * 3600000).toISOString().slice(0, 10);
    if (last !== null && lastDay === day && time - last < 3600000) return;
    last = time; lastDay = day;
    try { Promise.resolve(options.send()).catch(function () {}); } catch (_) {}
  }
  doc.addEventListener('pointerdown', notify, true);
  doc.addEventListener('keydown', notify, true);
  doc.addEventListener('visibilitychange', notify, true);
  win.addEventListener('focus', notify, true);
  notify();
  return {
    notify: notify,
    destroy: function () {
      alive = false;
      doc.removeEventListener('pointerdown', notify, true);
      doc.removeEventListener('keydown', notify, true);
      doc.removeEventListener('visibilitychange', notify, true);
      win.removeEventListener('focus', notify, true);
    },
  };
}

function createBuildLifecycle() {
  var active = true;
  var disposers = [];

  function registerDisposer(fn) {
    if (typeof fn !== 'function') return fn;
    if (!active) {
      try { fn(); } catch (e) {}
      return fn;
    }
    disposers.push(fn);
    return fn;
  }

  function destroy() {
    if (!active) return;
    active = false;
    var pending = disposers;
    disposers = [];
    for (var i = 0; i < pending.length; i++) {
      try { pending[i](); } catch (e) {}
    }
  }

  return {
    registerDisposer: registerDisposer,
    destroy: destroy,
    alive: function () { return active; },
  };
}

// 单击与五连击共享一个等待窗口，避免打开官网打断调试手势。
function createBrandClickAction(options) {
  var count = 0, timer = null, alive = true;
  return {
    click: function () {
      if (!alive) return;
      count++;
      if (timer !== null) options.clearTimeout(timer);
      timer = options.setTimeout(function () {
        timer = null;
        var open = count > 0 && count < 5;
        count = 0;
        if (alive && open) options.openWebsite();
      }, 1200);
      if (count === 5) options.unlockDebug();
    },
    destroy: function () {
      alive = false;
      if (timer !== null) options.clearTimeout(timer);
      timer = null;
      count = 0;
    },
  };
}

// CodeBuddy 加载后会替换 bootstrap body 的内容。只观察直接子节点：
// 会话区的变更不应触发整篇文档扫描。
function preserveNativePanelMount(doc, root, Observer) {
  var stopped = false;
  var body = null;
  var mounts = [root];
  var bodyObserver = new Observer(restore);
  var documentObserver = new Observer(restore);
  function restore() {
    if (stopped) return;
    if (body !== doc.body) {
      bodyObserver.disconnect();
      body = doc.body;
      if (body) bodyObserver.observe(body, { childList: true });
    }
    if (!body) return;
    // All portals share the maximum z-index. Restore missing siblings in
    // registration order without moving an already focused overlay.
    var next = null;
    for (var i = mounts.length - 1; i >= 0; i--) {
      var node = mounts[i];
      if (!node.isConnected || (next && (node.compareDocumentPosition(next) & 2))) {
        if (next) body.insertBefore(node, next); else body.appendChild(node);
      }
      if (node.parentNode === body) next = node;
    }
  }
  documentObserver.observe(doc.documentElement, { childList: true });
  restore();
  function dispose() {
    stopped = true;
    bodyObserver.disconnect();
    documentObserver.disconnect();
    mounts = [];
  }
  // 浮层（popover/tooltip）是被 portal 到 body 的，同样要一起保活，否则官方重渲染后它们会消失。
  dispose.keep = function (node) {
    if (stopped) return;
    if (mounts.indexOf(node) < 0) mounts.push(node);
    restore();
  };
  return dispose;
}

function createFabAppearance(options) {
  var styles = options.allowedStyles || ['theme', 'white', 'black', 'glass'];
  var current = options.defaultStyle || 'theme';
  // 存档里的样式可能已被当前客户端禁用（如 CodeBuddy 不提供主题色/毛玻璃）⇒ 回落到首个可用档。
  if (styles.indexOf(current) < 0) current = styles[0] || 'black';
  try {
    var saved = options.storage.getItem(options.key);
    if (styles.indexOf(saved) >= 0) current = saved;
  } catch (_) {}
  function apply() { options.fab.setAttribute('data-wbs-robot-style', current); }
  apply();
  return {
    get: function () { return current; },
    set: function (value) {
      if (styles.indexOf(value) < 0) return;
      current = value;
      try { options.storage.setItem(options.key, current); } catch (_) {}
      apply();
    },
  };
}

// 机器人闲置吸边：只监听指针位置，不拦截 WorkBuddy 事件；由 build lifecycle 清理。
function createFabQuietMode(options) {
  var fab = options.fab;
  var win = options.window;
  var doc = options.document;
  var timer = null;
  var near = false;
  var alive = true;
  var IDLE_MS = 5000;
  var enabled = false;
  try { enabled = options.storage.getItem(options.settingKey) === '1'; } catch (_) {}

  // 用未变换的尺寸计算，避免旋转/过渡中的包围盒让靠近区域来回跳动。
  function geometry() {
    var width = fab.offsetWidth * 0.5;
    var height = fab.offsetHeight * 0.5;
    var right = parseFloat(fab.style.right) || 22;
    var bottom = parseFloat(fab.style.bottom) || 22;
    return { width: width, height: height, right: right,
      left: win.innerWidth - right - width, centerY: win.innerHeight - bottom - height / 2 };
  }
  function cancel() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  }
  function wake() {
    if (!alive) return;
    cancel();
    fab.classList.remove('is-quiet');
    if (fab.classList.contains('hidden')) near = false;
    if (!enabled || near || fab.classList.contains('hidden') || options.isDragging()) return;
    timer = setTimeout(function () {
      timer = null;
      if (!alive || near || fab.classList.contains('hidden') || options.isDragging() || fab.contains(doc.activeElement)) return;
      var box = geometry();
      // 左转后头顶朝左：头部只露 4px；停靠时 CSS 隐藏天线。
      fab.style.setProperty('--wbs-fab-quiet-shift', (box.right + box.width / 2 + box.height / 2 - 4) + 'px');
      fab.classList.add('is-quiet');
    }, IDLE_MS);
  }
  options.listen(win, 'pointermove', function (event) {
    if (!enabled || event.pointerType === 'touch' || fab.classList.contains('hidden') || options.isDragging()) return;
    var box = geometry();
    var docked = fab.classList.contains('is-quiet');
    // 停靠时只响应露出的头部附近；恢复后扩大保活范围，方便移向按钮点击。
    var next = event.clientX >= (docked ? win.innerWidth - 18 : box.left - 24) &&
      Math.abs(event.clientY - box.centerY) <= box.width / 2 + (docked ? 12 : 24);
    if (next !== near) { near = next; wake(); }
  }, { capture: true, passive: true });
  options.listen(win, 'pointerout', function (event) {
    if (!event.relatedTarget && near) { near = false; wake(); }
  }, { passive: true });
  options.listen(win, 'resize', function () { near = false; wake(); });
  options.listen(fab, 'pointerenter', function (event) {
    if (event.pointerType !== 'touch') near = true;
    wake();
  });
  options.listen(fab, 'focusin', wake);
  options.listen(fab, 'focusout', wake);
  wake();
  return {
    wake: wake,
    isEnabled: function () { return enabled; },
    setEnabled: function (value) {
      enabled = !!value;
      try { options.storage.setItem(options.settingKey, enabled ? '1' : '0'); } catch (_) {}
      wake();
    },
    destroy: function () { alive = false; cancel(); fab.classList.remove('is-quiet'); },
  };
}

// Keep the decision logic independent from DOM selectors so it can be regression-tested.
// `suspected` is intentionally conservative: it asks for human review instead of sending
// another prompt automatically when a provider stops without an explicit error.
function classifySessionHealth(snapshot) {
  var s = snapshot || {};
  if (s.blocked) return { status: 'blocked', confidence: 'high', reason: 'decision-prompt' };
  if (s.error || s.networkFailure) return { status: 'error', confidence: 'high', reason: s.networkFailure ? 'network-failure' : 'error-ui' };
  if (!s.observed) return { status: 'idle', confidence: 'none', reason: 'not-observed' };
  if (s.busy) return { status: 'running', confidence: 'high', reason: 'generation-active' };
  if (s.manualStop) return { status: 'stopped', confidence: 'high', reason: 'manual-stop' };
  if (Number(s.idleForMs || 0) < 2500) return { status: 'settling', confidence: 'low', reason: 'settling' };
  if (s.completionMarker) return { status: 'completed', confidence: 'high', reason: 'completion-marker' };
  if (s.hasAssistant && s.assistantChanged !== false && s.hasCompletionActions && Number(s.assistantTextLength || 0) > 0) {
    return { status: 'completed', confidence: 'medium', reason: 'assistant-actions' };
  }
  if ((!s.hasAssistant || Number(s.assistantTextLength || 0) === 0) && Number(s.idleForMs || 0) >= 8000) {
    return { status: 'suspected', confidence: 'medium', reason: 'empty-assistant' };
  }
  if (s.looksTruncated || Number(s.idleForMs || 0) >= 8000) {
    return { status: 'suspected', confidence: 'low', reason: s.looksTruncated ? 'truncated-assistant' : 'idle-without-completion' };
  }
  return { status: 'settling', confidence: 'low', reason: 'no-completion-evidence' };
}

// Auto-Continue must not treat a renderer/provider-lost marker as proof of failure.
// WorkBuddy's normal assistant action row is positive completion evidence; only an
// explicit error or visibly truncated reply should cause an automatic follow-up.
function classifyAutoContinueReply(snapshot) {
  var s = snapshot || {};
  if (!s.observed || s.busy || s.manualStop) {
    return { trigger: false, reason: s.manualStop ? 'manual-stop' : 'not-idle' };
  }
  // WorkBuddy reports a terminal assistant message together with a renderer
  // error/fallback marker for quota and provider failures. Terminal evidence
  // wins so a finished request can never cause another automatic send.
  if (s.completionMarker || s.hasCompletionActions || s.terminal || s.complete) {
    return { trigger: false, reason: s.completionMarker ? 'completion-marker' : 'completion-actions' };
  }
  if (s.serviceErrorFallback) {
    return { trigger: false, reason: 'service-error-fallback' };
  }
  if (s.nonRetryableError || s.quotaExhausted || s.rateLimited || s.authFailure) {
    return { trigger: false, reason: s.rateLimited ? 'model-rate-limited' : (s.quotaExhausted ? 'quota-exhausted' : 'non-retryable-error') };
  }
  if (s.error || s.networkFailure) {
    return { trigger: true, reason: s.networkFailure ? 'network-failure' : 'error-ui' };
  }
  if (s.looksTruncated) return { trigger: true, reason: 'truncated-reply' };
  return { trigger: false, reason: 'no-incomplete-evidence' };
}

// 额度/限额业务码。上游 1.2.20 加 6000（官方「模型用量限制」），6004 为「频率限制」。
var AUTO_CONTINUE_QUOTA_CODES = { 14012: true, 14014: true, 14018: true, 14019: true, 6000: true, 6004: true };

function normalizeAutoContinueError(error) {
  if (!error || typeof error !== 'object') return null;
  var terminal = error.terminal && typeof error.terminal === 'object' ? error.terminal : {};
  var details = terminal.details && typeof terminal.details === 'object' ? terminal.details : {};
  function numberValue() {
    for (var i = 0; i < arguments.length; i++) {
      var n = Number(arguments[i]);
      if (Number.isSafeInteger(n)) return n;
    }
    return null;
  }
  var code = numberValue(error.code, error.bizCode, terminal.bizCode, details.code);
  var statusCode = numberValue(error.statusCode, error.status, error.httpStatus);
  var requestModelId = String(error.requestModelId || error.modelId || details.requestModelId || '').slice(0, 160);
  var category = String(error.category || error.type || details.category || '').slice(0, 80).toLowerCase();
  var message = String(error.message || terminal.message || details.message || '').slice(0, 240);
  var rateLimited = code === 6004 || statusCode === 429 || /rate.?limit|频率|限流/i.test(category + ' ' + message);
  var quotaExhausted = code === 14018 || code === 14012 || code === 14014 || code === 14019 || /quota|credit|额度|积分|余额/i.test(category + ' ' + message);
  var authFailure = statusCode === 401 || statusCode === 403 || /auth|credential|登录|认证/i.test(category + ' ' + message);
  var resetAt = null;
  var resetSource = details.resetAt || details.reset_at || terminal.resetAt || error.resetAt;
  if (resetSource === undefined || resetSource === null || resetSource === '') {
    var resetMatch = /(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}(?:\s+UTC[+-]\d{1,2})?)/i.exec(message);
    if (resetMatch) resetSource = resetMatch[1];
  }
  if (resetSource !== undefined && resetSource !== null && resetSource !== '') {
    var resetNumber = Number(resetSource);
    if (Number.isFinite(resetNumber)) resetAt = resetNumber < 1e12 ? Math.round(resetNumber * 1000) : Math.round(resetNumber);
    else {
      var resetText = String(resetSource).trim();
      var parsed = Date.parse(resetText.replace(' UTC+8', '+08:00').replace(' UTC+0800', '+08:00').replace(' ', 'T'));
      if (Number.isFinite(parsed)) resetAt = parsed;
    }
  }
  return {
    code: code,
    statusCode: statusCode,
    category: category,
    requestModelId: requestModelId,
    resetAt: resetAt,
    rateLimited: rateLimited,
    modelLimit: AUTO_CONTINUE_QUOTA_CODES[code] === true,
    quotaExhausted: quotaExhausted,
    authFailure: authFailure,
    nonRetryable: rateLimited || quotaExhausted || authFailure || AUTO_CONTINUE_QUOTA_CODES[code] === true,
    terminal: terminal === error.terminal || terminal.isTerminal === true,
  };
}

function classifyAutoContinueError(error) {
  var normalized = normalizeAutoContinueError(error) || {};
  return {
    quotaExhausted: !!normalized.quotaExhausted,
    rateLimited: !!normalized.rateLimited,
    authFailure: !!normalized.authFailure,
    nonRetryable: !!normalized.nonRetryable,
    code: normalized.code == null ? null : normalized.code,
  };
}

// WorkBuddy 新版 ConversationController 把会话运行态与消息时间线放在 store 中。
// 这里保持为纯函数：终局 complete/terminal 等价于旧 DOM 的助手操作区；
// 空闲后仍未 complete 的助手消息才是结构化的“回复中断”证据。
function classifyAutoContinueControllerSnapshot(snapshot) {
  var s = snapshot || {};
  return classifyAutoContinueReply({
    observed: !!s.assistantId,
    busy: !!s.busy,
    manualStop: !!s.manualStop,
    error: !!s.error,
    networkFailure: !!s.networkFailure,
    completionMarker: !!s.completionMarker,
    hasCompletionActions: !!(s.complete || s.terminal),
    complete: !!s.complete,
    terminal: !!s.terminal,
    serviceErrorFallback: !!s.serviceErrorFallback,
    quotaExhausted: !!s.quotaExhausted,
    rateLimited: !!s.rateLimited,
    authFailure: !!s.authFailure,
    nonRetryableError: !!s.nonRetryableError,
    looksTruncated: !!s.assistantId && !s.busy && !s.complete && !s.terminal,
  });
}

function autoContinueMessageText(message) {
  var blocks = message && Array.isArray(message.content) ? message.content : [];
  return blocks.filter(function (block) {
    return block && (block.type === 'text' || block.type === 'markdown') && typeof block.text === 'string';
  }).map(function (block) { return block.text; }).join('\n');
}

function autoContinueControllerCompleted(snapshot) {
  var s = snapshot || {};
  return s.terminalKnown ? !!s.terminal : !!s.complete;
}

// Controller/store 快照 → 判定证据的**唯一**映射。原来这份映射内联写在 acControllerCheck 里，
// 只有「已经进入判定」的会话才用得到它；而绑定闸门要判断「这个空闲会话该不该进判定」时，
// 若另写一套更窄的规则（例如只认 error），两条规则就会错位：判定层愿意续跑的会话被闸门
// 挡在门外，功能对这类会话彻底失效。判定与绑定必须共用同一份映射。
function controllerAutoContinueDecision(snapshot) {
  var s = snapshot || {};
  return classifyAutoContinueControllerSnapshot({
    assistantId: s.assistantId,
    busy: s.busy,
    manualStop: s.manualStop,
    error: s.error,
    networkFailure: s.networkFailure,
    completionMarker: s.completionMarker,
    serviceErrorFallback: s.serviceErrorFallback,
    quotaExhausted: s.quotaExhausted,
    rateLimited: s.rateLimited,
    authFailure: s.authFailure,
    nonRetryableError: s.nonRetryableError,
    // 新版明确暴露 isRequestTerminal 时只认该字段；旧版没有该字段才退回 complete。
    complete: s.terminalKnown ? false : s.complete,
    terminal: s.terminal,
  });
}

function selectAutoContinueAssistant(messageState) {
  var state = messageState || {};
  var messages = Array.isArray(state.messages) ? state.messages : [];
  var streamingMessageId = state.streamingMessageId == null ? '' : String(state.streamingMessageId);
  var streamingRequestId = state.streamingRequestId == null ? '' : String(state.streamingRequestId);
  if (streamingMessageId || streamingRequestId) {
    for (var si = messages.length - 1; si >= 0; si--) {
      var streaming = messages[si];
      if (!streaming || streaming.messageType !== 'assistant') continue;
      if ((streamingMessageId && String(streaming.id || '') === streamingMessageId) ||
          (streamingRequestId && String(streaming.requestId || '') === streamingRequestId)) return streaming;
    }
  }
  for (var mi = messages.length - 1; mi >= 0; mi--) {
    var message = messages[mi];
    if (!message || message.messageType !== 'assistant') continue;
    var id = String(message.id || message.requestId || '');
    if (/^timeline:/.test(id)) continue; // context-compaction 等时间线合成项不是一次助手回复
    return message;
  }
  return null;
}

function normalizeQueueText(value) {
  var parts = [];
  if (Array.isArray(value)) {
    value.forEach(function (block) {
      if (block && typeof block.text === 'string' && block.text) parts.push(block.text);
    });
  } else if (value && typeof value === 'object' && Array.isArray(value.contentBlocks)) {
    return normalizeQueueText(value.contentBlocks);
  } else if (typeof value === 'string') {
    parts.push(value);
  }
  return parts.join('\n').replace(/\s+/g, ' ').trim();
}

function parseComposerContentBlock(node) {
  if (!node || !node.getAttribute) return null;
  try {
    var raw = node.getAttribute('data-contentblock') || '';
    return JSON.parse(raw.indexOf('&quot;') >= 0 ? raw.replace(/&quot;/g, '"') : raw);
  } catch (e) {
    return null;
  }
}

// Preserve the DOM order of text and inline content blocks. Reading innerText
// separately from querySelectorAll loses that order when quotes are interleaved.
function composerBlocksFromTree(editor) {
  if (!editor || !editor.childNodes) return [];

  function appendText(output, value) {
    var text = String(value || '').replace(/[\uFEFF\u200B]/g, '');
    if (!text) return;
    var last = output[output.length - 1];
    if (last && last.type === 'text') last.text += text;
    else output.push({ type: 'text', text: text });
  }

  function collect(node, output) {
    if (!node) return;
    if (node.nodeType === 3) {
      appendText(output, node.nodeValue || '');
      return;
    }
    if (node.nodeType !== 1) return;
    if (node.hasAttribute && node.hasAttribute('data-slate-placeholder')) return;
    if (node.hasAttribute && node.hasAttribute('data-contentblock')) {
      var item = parseComposerContentBlock(node);
      if (item && item.type) output.push(item);
      return;
    }
    var children = node.childNodes || [];
    for (var i = 0; i < children.length; i++) collect(children[i], output);
  }

  var blocks = [];
  for (var i = 0; i < editor.childNodes.length; i++) {
    var part = [];
    collect(editor.childNodes[i], part);
    if (!part.length) continue;
    if (blocks.length) appendText(blocks, '\n');
    for (var j = 0; j < part.length; j++) {
      if (part[j].type === 'text') appendText(blocks, part[j].text);
      else blocks.push(part[j]);
    }
  }
  while (blocks.length && blocks[0].type === 'text' && !blocks[0].text) blocks.shift();
  while (blocks.length && blocks[blocks.length - 1].type === 'text' && !blocks[blocks.length - 1].text) blocks.pop();
  return blocks;
}

function composerTextFromTree(editor) {
  return composerBlocksFromTree(editor).filter(function (block) {
    return block && block.type === 'text';
  }).map(function (block) { return block.text; }).join('');
}

function selectionQuoteMeta(meta) {
  if (!meta || meta.selectionQuote !== true) return null;
  var safe = {};
  ['displayAsPhrase', 'displayAsContext', 'displayText', 'selectionQuote', 'mentionType',
   'selectedText', 'title'].forEach(function (key) {
    var value = meta[key];
    if (typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number') safe[key] = value;
  });
  return safe;
}

function contentItemToBlock(it) {
  if (!it || it.type === 'text') return null;
  if (it.type === 'image' && it.imageBase64) {
    return { type: 'image', data: it.imageBase64, mimeType: 'image/png', uri: it.uri || '' };
  }
  if (it.type === 'image') {
    return { type: 'image', data: it.data || '', mimeType: 'image/png', uri: it.uri || '' };
  }
  var block = { type: it.type, name: it.name || '附件', uri: it.uri || '', title: it.title || it.name || '附件' };
  if (it.mimeType) block.mimeType = it.mimeType;
  var quoteMeta = it.type === 'resource_link' ? selectionQuoteMeta(it._meta) : null;
  if (quoteMeta) block._meta = quoteMeta;
  return block;
}

// Convert captured composer data into clone-safe WorkBuddy queue blocks. Selection
// quotes keep their serializable metadata so the official editor can restore the tag.
function contentToBlocks(content) {
  if (content && Array.isArray(content.orderedBlocks)) {
    return content.orderedBlocks.map(function (block) {
      if (block && block.type === 'text') {
        return { type: 'text', text: block.text || '' };
      }
      return contentItemToBlock(block);
    }).filter(function (block) { return !!block; });
  }
  var blocks = [];
  var text = (content && content.text || '').replace(/[\uFEFF\u200B]+/g, '').trim();
  if (text) blocks.push({ type: 'text', text: text });
  (content && content.items || []).forEach(function (it) {
    try {
      if (it.type === 'image' && it.imageBase64) {
        blocks.push({ type: 'image', data: it.imageBase64, mimeType: 'image/png', uri: it.uri || '' });
      } else if (it.type === 'image') {
        blocks.push({ type: 'image', data: it.data || '', mimeType: 'image/png', uri: it.uri || '' });
      } else if (it.type !== 'text') {
        var block = contentItemToBlock(it);
        if (block) {
          blocks.push(block);
        }
      }
    } catch (e) {}
  });
  return blocks;
}

// Queue ids are the only authoritative identity. Text is an exact fallback for
// older renderers that did not expose ids; substring matching is deliberately
// forbidden because ordinary prompts commonly contain a stashed prompt.
function isStashQueueItem(item, stashIds, stashTexts) {
  var it = item || {};
  var ids = Array.isArray(stashIds) ? stashIds.map(String) : [];
  var id = it.id == null ? '' : String(it.id);
  if (ids.length) return !!id && ids.indexOf(id) >= 0;
  var text = normalizeQueueText(it.contentBlocks || it.blocks || it.content);
  if (!text) return false;
  var texts = Array.isArray(stashTexts) ? stashTexts : [];
  return texts.some(function (stashText) {
    return normalizeQueueText(stashText) === text;
  });
}

function stashContentSignature(content) {
  var c = content || {};
  var items = Array.isArray(c.items) ? c.items.map(function (item) {
    return [item && item.type || '', item && item.uri || '', item && item.name || ''].join(':');
  }).join('|') : '';
  return normalizeQueueText(c.text || '') + '||' + items;
}

function stashContentMatches(expected, current) {
  return !!expected && !!current && stashContentSignature(expected) === stashContentSignature(current);
}

/* ── 确认类弹窗的「允许」文案表（唯一事实来源，扫描与测试共用）──
 *
 * 精确匹配，不做模糊包含：泛化的「确认」「确定」永远不得命中（扣费/提权弹窗只有这类按钮）。
 *
 * 收录范围（按官方源码/文案核对）：
 *   · sandbox.interceptAllowOnce            「允许」          沙箱越权拦截卡（含 .sensitive 变体）
 *   · sensitiveProtection.allowAccess       「允许访问」      敏感凭证拦截卡 ingress 的 allow_once
 *   · sensitiveProtection.allowEncryptedAccess 「允许加密访问（推荐）」 ingress-protectable / protect-only 选项
 *   · sensitiveProtection.allowAndProtect   「允许，并加密保护」
 *
 * 故意不收录（自动放行会造成真实损失或提权，必须留人工把关）：
 *   · sensitiveProtection.allowSend 「允许发送」  凭证外发（egress）→ 自动点等于静默外泄；
 *   · 批量删除的「允许本次删除」      交给「大批量删除免确认」开关单独控制；
 *   · 「确认开启」                  开启「允许完全访问」的授权确认，属提权，必须人来点；
 *   · teamMember 的「本次允许」       其他成员请求执行工具，不是本机自动化的目标。
 */
var ND_ALLOW_ONCE_LABELS = /^(允许|允许一次|允许访问|允许，并加密保护|允许加密访问（推荐）|允许加密访问|Allow|Allow once|Allow access|Allow and encrypt|Allow encrypted access( \(Recommended\))?|Yes|同意|批准|确认允许)$/i;
var ND_ALLOW_SESSION_LABELS = /始终允许|Always\s*allow/i;
// 决策组按钮数量上限，也是「还在卡片内」的判据：超过即视为已上溯到会话/页面容器，停止。
var ND_MAX_DECISION_BUTTONS = 12;
var ND_DENY_HINTS = /拒绝|禁止|取消删除|Deny/i;
var ND_CREDIT_HINTS = /积分|信用|credit|消耗|付费|支付|费用|金额|余额|扣费/i;
var ND_CONFIRM_HINTS = /批量删除|沙箱|越界|越权|系统级工具|系统工具|权限|允许访问|允许加密访问|将运行|需要你确认|需要你的确认|确认允许|检测到|受保护|敏感|凭据|凭证|黑名单|sandbox|approval|permission/i;

// Pure approval-label/context gate shared by the renderer fallback and tests.
// Keep this deliberately narrow: a generic "确认" button must never qualify.
function classifyNoDisturbApprovalCandidate(input) {
  var value = input || {};
  var label = String(value.label || '').trim().replace(/^\d+\s*/, '');
  var kind = null;
  if (ND_ALLOW_SESSION_LABELS.test(label)) kind = 'session';
  else if (ND_ALLOW_ONCE_LABELS.test(label) || (/^Yes/i.test(label) && label.length < 24)) kind = 'once';
  if (!kind || value.disabled || value.ariaDisabled) return null;
  var context = String(value.context || '').slice(0, 700);
  if (value.creditSeen || ND_CREDIT_HINTS.test(context)) return null;
  var keywordHit = ND_CONFIRM_HINTS.test(context);
  var structuredHit = value.hasDeny === true && value.hasOnce === true && Number(value.buttonCount || 0) >= 2 && Number(value.buttonCount || 0) <= ND_MAX_DECISION_BUTTONS;
  return keywordHit || structuredHit ? kind : null;
}

function isSessionMonitorInProgress(snapshot) {
  return !!(snapshot && (snapshot.busy || snapshot.blocked || snapshot.hydrating));
}

// isSessionMonitorInProgress 判「还在跑」，本函数判「已经停下、但判定层会续跑」。
// 两者合起来才是完整的绑定闸门：只按 in-progress 过滤时，已中断的会话在绑定阶段就被
// 当成历史会话丢掉（acMultiCreateSession 返回 null / acBindController 重建 baseline），
// 判定层一次都看不到它。它又不会再产生新回复，于是「等新回复」的 baseline 门控是一条
// 死等待——用户关掉再打开开关同样无效，因为重开只是在同一条卡住的回复上重建 baseline。
// 这里不自己判断「算不算中断」，直接复用判定层的结论，保证「允许绑定的会话」与
// 「会被续跑的会话」永远一致：判定层不续跑的历史回复（已完成 / 带完成标记 / 主动取消）
// 同样不会绑定。
function isSessionMonitorInterrupted(snapshot) {
  var s = snapshot || {};
  if (!s || s.busy || s.blocked || s.hydrating) return false; // 运行/等决策/恢复中：交给 in-progress 分支
  // 额度/限频错误通常同时带有 terminal=true 和 serviceErrorFallback=true。
  // 它们必须进入一次监控判定，先落盘模型限频记录并刷新账号标签；
  // controllerAutoContinueDecision 仍会因终局证据返回 trigger=false，因此不会自动重试。
  if (s.rateLimited || s.quotaExhausted) return true;
  return controllerAutoContinueDecision(s).trigger === true;
}

var SESSION_MONITOR_ACTIVE_STATUSES = {
  planning: true, preparing: true, connecting: true, working: true, running: true,
  tool_start: true, tool_end: true, handoff: true, summarizing: true,
  waiting_team_members: true, model_requesting: true, model_streaming: true,
  model_done: true, tool_executing: true, await_input: true, awaitinput: true,
  waiting_input: true, waiting_user_input: true,
};
var SESSION_MONITOR_TERMINAL_STATUSES = {
  completed: true, cancelled: true, canceled: true, done: true, failed: true,
  error: true, terminated: true, archived: true, deleted: true, killed: true,
};

function normalizeSessionMonitorStatus(value) {
  return typeof value === 'string' ? value.trim().toLowerCase().replace(/[\s-]+/g, '_') : '';
}

function sessionMonitorLifecycleAction(update, exists) {
  if (!update || !update.id) return 'ignore';
  if (update.terminal) return exists ? 'remove' : 'ignore';
  if (!update.active) return exists ? 'update' : 'ignore';
  return exists ? 'update' : 'add';
}

// WorkBuddy's session resource is the authoritative cross-session lifecycle
// source. Prefer any terminal token across status/protocolStatus/state so a
// stale working field cannot mask a newer completed protocol status.
function normalizeSessionMonitorResourceRecord(record, eventName) {
  var value = record && typeof record === 'object' ? record : {};
  var id = String(value.id || value.sessionId || value.conversationId || '').trim();
  if (!id) return null;
  var tokens = [value.protocolStatus, value.status, value.state].map(normalizeSessionMonitorStatus).filter(Boolean);
  if (eventName === 'sessionDeleted') tokens.unshift('deleted');
  var terminalStatus = '';
  for (var i = 0; i < tokens.length; i++) {
    if (SESSION_MONITOR_TERMINAL_STATUSES[tokens[i]]) { terminalStatus = tokens[i]; break; }
  }
  var status = terminalStatus || tokens[0] || '';
  var pendingInputKind = normalizeSessionMonitorStatus(value.pendingInputKind);
  // 官方侧栏「待确认」= status 'pending'（cb-agent-card__status-tag「待确认」，
  // pending.fallback.waiting 文案；列表分运行中/规划中 vs 待确认）。store 未推
  // pendingInputKind 时，用该语义把 pending 视作待批准信号。
  if (!pendingInputKind && String(value.status || '') === 'pending') pendingInputKind = 'permission';
  var queueRuntime = value.messageQueueRuntime && typeof value.messageQueueRuntime === 'object' ? value.messageQueueRuntime : null;
  var queueActive = !!(queueRuntime && queueRuntime.paused !== true &&
    (queueRuntime.inflightItemId || Number(queueRuntime.pendingItemCount || 0) > 0 ||
      Number(queueRuntime.sendingItemCount || 0) > 0));
  var promptActive = typeof value.activePromptStartedAt === 'number' && Number.isFinite(value.activePromptStartedAt);
  var active = !terminalStatus && (!!SESSION_MONITOR_ACTIVE_STATUSES[status] ||
    pendingInputKind === 'permission' || pendingInputKind === 'question' || pendingInputKind === 'user_input' ||
    queueActive || promptActive);
  return {
    id: id,
    title: String(value.name || value.title || '').slice(0, 120),
    status: status,
    pendingInputKind: pendingInputKind,
    protocolStatus: normalizeSessionMonitorStatus(value.protocolStatus),
    state: normalizeSessionMonitorStatus(value.state),
    activePromptStartedAt: promptActive ? Number(value.activePromptStartedAt) : 0,
    queueRevision: queueRuntime ? [
      String(queueRuntime.inflightItemId || ''), Number(queueRuntime.pendingItemCount || 0),
      Number(queueRuntime.sendingItemCount || 0), queueRuntime.paused === true,
    ] : null,
    updatedAt: Number(value.updatedAt || value.updated_at || 0) || 0,
    lastActivityAt: Number(value.lastActivityAt || value.last_activity_at || 0) || 0,
    active: active,
    terminal: !!terminalStatus,
    event: String(eventName || 'sessionUpdated'),
  };
}

function subscribeSessionMonitorResource(resource, listener) {
  if (!resource || typeof resource.on !== 'function' || typeof listener !== 'function') return function () {};
  var subscriptions = [];
  function recordsFromPayload(eventName, payload) {
    if (eventName !== 'sessionsChanged') return [payload];
    if (Array.isArray(payload)) return payload;
    if (!payload || typeof payload !== 'object') return [];
    return payload.agents || payload.sessions || payload.conversations || payload.records || [];
  }
  ['sessionUpdated', 'sessionCreated', 'sessionDeleted', 'sessionsChanged'].forEach(function (eventName) {
    var handler = function (payload) {
      var records = recordsFromPayload(eventName, payload);
      for (var i = 0; i < records.length; i++) {
        var update = normalizeSessionMonitorResourceRecord(records[i], eventName);
        if (update) listener(update);
      }
    };
    try {
      resource.on(eventName, handler);
      subscriptions.push([eventName, handler]);
    } catch (_) {}
  });
  return function () {
    if (typeof resource.off !== 'function') return;
    for (var i = 0; i < subscriptions.length; i++) {
      try { resource.off(subscriptions[i][0], subscriptions[i][1]); } catch (_) {}
    }
    subscriptions = [];
  };
}

// Keep a renderer-local baseline so a broad sessionsChanged snapshot only
// marks records whose observable state actually changed. The daemon receives
// ids and event names, never message text or session contents.
function createSessionDirtyTracker(send, options) {
  var opts = options || {};
  var seen = Object.create(null);
  var pending = Object.create(null);
  var timer = null;
  var delay = Math.max(0, Number(opts.delay == null ? 120 : opts.delay));
  function signature(update) {
    var value = update && typeof update === 'object' ? update : {};
    // 账号 reload 会给**每一行**发 status/state/active/terminal 抖动 —— 那些字段描述的是
    // renderer 生命周期，不是会话内容。只保留可能代表「编辑」的持久化元数据修订号；
    // 万一漏掉一次内容事件，daemon 侧还有行修订号兜底。
    return JSON.stringify([
      String(value.id || ''), String(value.title || ''), String(value.customTitle || ''),
      // 打开/激活一个已复制的会话，在某些 WorkBuddy 版本里会改 lastActivityAt。
      // 那也是 renderer 生命周期抖动，不是消息编辑；updatedAt 仍是内容侧兜底。
      Number(value.updatedAt || 0),
    ]);
  }
  function flush() {
    timer = null;
    var batch = Object.keys(pending).map(function (id) { return pending[id]; });
    pending = Object.create(null);
    if (batch.length && typeof send === 'function') send(batch);
  }
  function queue(update) {
    var id = String((update && update.id) || '').trim();
    if (!id) return false;
    pending[id] = { id: id, event: String(update.event || 'sessionUpdated').slice(0, 40) };
    if (timer == null) timer = setTimeout(flush, delay);
    return true;
  }
  function observe(update) {
    var id = String((update && update.id) || '').trim();
    if (!id) return false;
    var next = signature(update);
    if (seen[id] === undefined) {
      seen[id] = next;
      // 第一次见到就存在的行 = 历史行，**不能**当成「刚变脏」；只有 sessionCreated 例外。
      return String(update.event || '') === 'sessionCreated' ? queue(update) : false;
    }
    if (seen[id] === next) return false;
    seen[id] = next;
    return queue(update);
  }
  function baseline(records) {
    var list = Array.isArray(records) ? records : [];
    for (var i = 0; i < list.length; i++) {
      var id = String((list[i] && (list[i].id || list[i].sessionId)) || '').trim();
      if (id) seen[id] = signature(list[i]);
    }
    if (typeof send === 'function') send({ ready: true });
  }
  function destroy() {
    if (timer != null) clearTimeout(timer);
    timer = null;
    pending = Object.create(null);
    seen = Object.create(null);
  }
  return { observe: observe, baseline: baseline, flush: flush, destroy: destroy };
}

// In-memory state for background-session monitors. This deliberately has no
// persistence or daemon transport: the About-page viewer is a live diagnostic
// surface and must not turn conversation activity into a local log file.
function createSessionMonitorRegistry(options) {
  var opts = options || {};
  var maxLogs = Math.max(1, Number(opts.maxLogs || 160));
  var maxSessions = Math.max(1, Number(opts.maxSessions || 64));
  var sessions = Object.create(null);
  var order = [];
  function ensure(id, meta) {
    var key = String(id || '').trim();
    if (!key) return null;
    if (!sessions[key]) {
      if (order.length >= maxSessions) {
        var evicted = order.shift();
        if (evicted) delete sessions[evicted];
      }
      sessions[key] = { id: key, title: '', status: 'unknown', updatedAt: 0, logs: [] };
      order.push(key);
    }
    if (meta) {
      if (meta.title != null) sessions[key].title = String(meta.title).slice(0, 120);
      if (meta.status != null) sessions[key].status = String(meta.status).slice(0, 40);
    }
    sessions[key].updatedAt = Date.now();
    return sessions[key];
  }
  function update(id, patch) {
    var item = ensure(id);
    if (!item) return null;
    var p = patch || {};
    Object.keys(p).forEach(function (key) {
      if (key === 'logs' || key === 'id') return;
      item[key] = p[key];
    });
    item.updatedAt = Date.now();
    return item;
  }
  function append(id, event, detail) {
    var item = ensure(id);
    if (!item) return null;
    var entry = {
      at: Date.now(),
      event: String(event || 'event').slice(0, 80),
      detail: detail && typeof detail === 'object' ? Object.assign({}, detail) : {},
    };
    item.logs.push(entry);
    if (item.logs.length > maxLogs) item.logs.splice(0, item.logs.length - maxLogs);
    item.updatedAt = entry.at;
    return entry;
  }
  function remove(id) {
    var key = String(id || '').trim();
    if (!sessions[key]) return false;
    delete sessions[key];
    var index = order.indexOf(key);
    if (index >= 0) order.splice(index, 1);
    return true;
  }
  function clear() {
    sessions = Object.create(null);
    order = [];
  }
  function list() {
    return order.map(function (key) { return sessions[key]; }).filter(Boolean);
  }
  return { ensure: ensure, update: update, append: append, remove: remove, clear: clear, list: list, get: function (id) { return sessions[String(id || '')] || null; } };
}

// 将官方消息 store 中的用户/助手消息还原成可直接粘贴的 Markdown。
// 消息列表可能被虚拟化，复制必须依赖完整 store，而不是当前 DOM 中的节点。
// 来源：上游 1.2.7（P3「会话用量模块增加复制完整会话的按钮」）—— 本地只取这一个纯函数，
// 不搬上游那 30 个宿主函数（本地没有 wbs-session-usage-* 模块，见 reports/1.2.7 §3.2 R2/R4）。
function conversationMessagesToMarkdown(messages) {
  var source = Array.isArray(messages) ? messages : [];
  function roleOf(message) {
    var role = String(message && (message.messageType || message.role || message.type) || '').toLowerCase();
    if (role === 'user' || role.indexOf('user') >= 0) return 'user';
    if (role === 'assistant' || role.indexOf('assistant') >= 0) return 'assistant';
    return '';
  }
  function blocksToMarkdown(content) {
    var parts = [];
    function visit(value) {
      if (typeof value === 'string') {
        parts.push(value);
        return;
      }
      if (Array.isArray(value)) {
        for (var i = 0; i < value.length; i++) visit(value[i]);
        return;
      }
      if (!value || typeof value !== 'object') return;
      var type = String(value.type || '').toLowerCase();
      if (typeof value.text === 'string' && (!type || type === 'text' || type === 'markdown')) {
        parts.push(value.text);
        return;
      }
      if (typeof value.content === 'string') {
        parts.push(value.content);
        return;
      }
      if (value.content) visit(value.content);
      else if (value.children) visit(value.children);
    }
    visit(content);
    return parts.join('\n');
  }
  var turns = [];
  for (var i = 0; i < source.length; i++) {
    var message = source[i];
    var role = roleOf(message);
    if (!role || /^timeline:/.test(String(message && message.id || ''))) continue;
    var markdown = blocksToMarkdown(message && message.content);
    if (!markdown) continue;
    // WorkDaddy 的完成标记是内部 Markdown 定义，不属于用户看到的回复正文。
    if (role === 'assistant') markdown = markdown.replace(/\n?\[wbs-reply-done\]:\s*#\s*$/, '');
    turns.push((role === 'user' ? '用户' : '助手') + '：\n\n' + markdown);
  }
  return turns.join('\n\n---\n\n');
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    conversationMessagesToMarkdown: conversationMessagesToMarkdown,
    createUsageActivity: createUsageActivity,
    createBuildLifecycle: createBuildLifecycle,
    createBrandClickAction: createBrandClickAction,
    createFabAppearance: createFabAppearance,
    classifySessionHealth: classifySessionHealth,
    classifyAutoContinueReply: classifyAutoContinueReply,
    normalizeAutoContinueError: normalizeAutoContinueError,
    classifyAutoContinueError: classifyAutoContinueError,
    classifyAutoContinueControllerSnapshot: classifyAutoContinueControllerSnapshot,
    autoContinueMessageText: autoContinueMessageText,
    autoContinueControllerCompleted: autoContinueControllerCompleted,
    controllerAutoContinueDecision: controllerAutoContinueDecision,
    selectAutoContinueAssistant: selectAutoContinueAssistant,
    composerBlocksFromTree: composerBlocksFromTree,
    composerTextFromTree: composerTextFromTree,
    contentToBlocks: contentToBlocks,
    normalizeQueueText: normalizeQueueText,
    isStashQueueItem: isStashQueueItem,
    stashContentSignature: stashContentSignature,
    stashContentMatches: stashContentMatches,
    classifyNoDisturbApprovalCandidate: classifyNoDisturbApprovalCandidate,
    ndAllowOnceLabels: ND_ALLOW_ONCE_LABELS,
    ndAllowSessionLabels: ND_ALLOW_SESSION_LABELS,
    ndConfirmHints: ND_CONFIRM_HINTS,
    ndDenyHints: ND_DENY_HINTS,
    isSessionMonitorInProgress: isSessionMonitorInProgress,
    isSessionMonitorInterrupted: isSessionMonitorInterrupted,
    normalizeSessionMonitorResourceRecord: normalizeSessionMonitorResourceRecord,
    sessionMonitorLifecycleAction: sessionMonitorLifecycleAction,
    subscribeSessionMonitorResource: subscribeSessionMonitorResource,
    createSessionDirtyTracker: createSessionDirtyTracker,
    createSessionMonitorRegistry: createSessionMonitorRegistry,
  };
}
