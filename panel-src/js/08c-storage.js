    // ===== 空间占用：完整快照与进行中的任务分开呈现 =====
    // 只读分析：总量 / 按账号 / 按空间 / 其它占用，并显式标注统计口径。
    // **不提供任何删除入口** —— 真实删除路径是 lineage 级联的（见 SKILL §4.5 / §16.3），
    // 按「文件」维度删会让同源副本变孤儿、或误删别的账号的原始会话。清理仍走「会话」页。
    // attempted：本次会话里点过「开始扫描」没有。用来决定空态下要不要露出工具栏的「重新扫描」——
    // 从没扫过就只给一个「开始扫描」，避免两个语义重复的按钮并排。
    // sort：每个分组各一份 {key:'bytes'|'files', dir:'desc'|'asc'}；
    // result/meta：最近一次扫描结果 —— 点列头排序时直接用它重渲染，不再打一次 daemon（数据没变，只是顺序变了）。
    var spaceWatch = { timer: null, jobId: '', pollMs: 1200, misses: 0, attempted: false, sort: {}, result: null, meta: null, serial: 0, busy: false, cancelling: false, job: null, view: '', query: '', limit: 0 };
    var spaceViews = { accounts: '账号', spaces: '工作目录', conversations: '任务对话', shared: '其他数据' };
    function spaceText(text) { return wbsTranslateString(text, WBS_LANGUAGE); }
    function localizeStorage() {
      if (spaceWatch.result) spaceSortRender();
      if (spaceWatch.job) renderSpaceJob(spaceWatch.job);
    }
    function spaceMatches(row) {
      var term = spaceWatch.query.trim().toLowerCase();
      if (!term) return true;
      var fields = [row.nickname, row.uid, row.name, row.title, row.cwd, row.slug];
      if (Array.isArray(row.conversations)) row.conversations.forEach(function (c) { fields.push(c.title); });
      return fields.some(function (field) { return field && String(field).toLowerCase().indexOf(term) >= 0; });
    }
    function spaceFocus(selector) {
      var button = spacesPane.querySelector(selector);
      if (button && spacesPane.classList.contains('active')) button.focus({ preventScroll: true });
    }

    function spaceNum(n) {
      var v = Math.max(0, Math.round(Number(n) || 0));
      return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    function spaceShare(part, whole) {
      if (!whole) return '0%';
      var pct = (Number(part) || 0) / whole * 100;
      if (pct > 0 && pct < 0.1) return '<0.1%';
      if (pct > 99 && pct < 100) return '>99%';
      return (pct >= 10 ? pct.toFixed(0) : pct.toFixed(1)) + '%';
    }

    function spaceTimeText(ms) {
      var value = Number(ms);
      if (!value || !isFinite(value)) return '';
      var d = new Date(value);
      function pad(n) { return n < 10 ? '0' + n : '' + n; }
      return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    function spaceBaseName(value) {
      var parts = String(value == null ? '' : value).split(/[\\/]/).filter(function (item) { return !!item; });
      return parts.length ? parts[parts.length - 1] : String(value || '');
    }

    function spaceScanEls() {
      if (!spacesPane) return null;
      return {
        body: spacesPane.querySelector('#wbs-space-body'),
        stamp: spacesPane.querySelector('#wbs-space-stamp'),
        rescan: spacesPane.querySelector('#wbs-space-rescan'),
        box: spacesPane.querySelector('#wbs-space-scan'),
        icon: spacesPane.querySelector('#wbs-space-scan-icon'),
        label: spacesPane.querySelector('#wbs-space-scan-label'),
        count: spacesPane.querySelector('#wbs-space-scan-count'),
        fill: spacesPane.querySelector('#wbs-space-scan-fill'),
        sub: spacesPane.querySelector('#wbs-space-scan-sub'),
        btn: spacesPane.querySelector('#wbs-space-scan-btn'),
      };
    }

    // state: '' 跑动中 / 'ok' / 'err' / 'paused'，与 .wbs-sess-progress 的修饰类一致。
    function setSpaceScanBox(state, icon, label, count, sub) {
      var els = spaceScanEls();
      if (!els || !els.box) return;
      var busy = !state;
      els.box.className = 'wbs-sess-progress wbs-space-scan on' + (busy ? ' wbs-space-indet' : ' ' + state + ' settled');
      if (els.icon) els.icon.innerHTML = icon || '';
      if (els.label) els.label.textContent = label || '';
      if (els.count) els.count.textContent = count || '';
      if (els.sub) {
        els.sub.toggleAttribute('data-wbs-i18n-skip', !!(spaceWatch.job && (busy || state === 'ok')));
        els.sub.textContent = sub || '';
      }
      // 总量事先不可知，所以跑动中走「不确定进度条」动画，不伪造百分比；
      // 收尾时才把条填满，颜色沿用 .ok / .err / .paused 三态。
      if (els.fill) els.fill.style.width = busy ? '' : '100%';
      // 跑动中收掉工具栏按钮（此时的动作是「中断扫描」）；收尾后露出来，让用户能重扫。
      spaceWatch.busy = busy;
      if (els.rescan) {
        els.rescan.hidden = busy;
        els.rescan.disabled = false;
        els.rescan.textContent = spaceWatch.retry ? '重新读取' : '重新扫描';
        els.rescan.title = spaceWatch.retry ? '重新读取' : '重新扫描：只读，不改动任何文件';
      }
      if (els.btn) {
        els.btn.hidden = !busy || !spaceWatch.jobId;
        els.btn.disabled = spaceWatch.cancelling;
        els.btn.textContent = spaceWatch.cancelling ? '正在中断…' : '中断扫描';
        els.btn.title = '中断扫描：停在下一个检查点，部分结果不保存';
      }
      var previous = spacesPane.querySelector('.wd-space-previous');
      previous.hidden = !spaceWatch.result || state === 'ok';
      previous.textContent = busy ? '本次扫描尚未完成，以下为上次完整结果。' : '扫描已停止，以下为上次完整结果。';
      if (!spaceWatch.result) els.body.replaceChildren();
    }

    function hideSpaceScanBox() {
      var els = spaceScanEls();
      if (els && els.box) els.box.className = 'wbs-sess-progress wbs-space-scan';
      if (els && els.fill) els.fill.style.width = '';
      spacesPane.querySelector('.wd-space-previous').hidden = true;
      spaceWatch.busy = false;
      spaceWatch.job = null;
      spaceWatch.retry = false;
      els.rescan.textContent = '重新扫描';
      els.rescan.title = '重新扫描：只读，不改动任何文件';
      els.rescan.disabled = false;
    }

    function stopSpacePolling() {
      if (spaceWatch.timer) { clearTimeout(spaceWatch.timer); spaceWatch.timer = null; }
    }

    function spaceJobSub(job) {
      var en = WBS_LANGUAGE === 'en';
      var parts = [(en ? 'Files ' : '文件 ') + spaceNum(job.files), (en ? 'Folders ' : '目录 ') + spaceNum(job.dirs)];
      if (Number(job.dedupedFiles)) parts.push((en ? 'Duplicates ' : '硬链接去重 ') + spaceNum(job.dedupedFiles));
      if (job.current) parts.push((en ? 'Folder ' : '当前位置 ') + job.current);
      return parts.join(' · ');
    }

    function renderSpaceJob(job) {
      var running = job.status === 'running' || job.status === 'queued';
      spaceWatch.job = job;
      spaceWatch.jobId = running ? job.id : '';
      spaceWatch.cancelling = running && (spaceWatch.cancelling || !!job.cancelRequested);
      if (running) {
        setSpaceScanBox('', '', '正在扫描空间占用…', spaceNum(job.processed) + (WBS_LANGUAGE === 'en' ? ' entries' : ' 个条目'), spaceJobSub(job));
        return;
      }
      if (job.status === 'cancelled') {
        setSpaceScanBox('paused', '<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>', '扫描已中断', spaceNum(job.processed) + ' 个条目', '部分结果不保存；需要数据时重新扫描一次即可。');
        return;
      }
      if (job.status === 'error') {
        setSpaceScanBox('err', '!', '扫描失败', '', String(job.error || '未知错误'));
        return;
      }
      setSpaceScanBox('ok', shellIcon('M5 12l4 4L19 6', 14), '扫描完成', spaceNum(job.processed) + (WBS_LANGUAGE === 'en' ? ' entries' : ' 个条目'), spaceJobSub(job));
    }

    function spaceRowHtml(name, sub, bytes, files, basis) {
      var size = Number(bytes) || 0;
      var bar = basis ? '<span class="wbs-space-bar" aria-hidden="true"><i style="width:' + Math.max(0, Math.min(100, size / basis * 100)) + '%"></i></span>' : '';
      return '<div class="wbs-space-row">' +
        '<div class="wbs-space-name" data-wbs-i18n-skip><b title="' + escAttr(name) + '">' + esc(name) + '</b>' +
        '<i title="' + escAttr(sub || '') + '">' + esc(sub || '') + '</i>' + bar + '</div>' +
        '<div class="wbs-space-size"><b>' + esc(fmtBytes(size)) + '</b>' + (basis ? '<i>' + esc(spaceShare(size, basis)) + '</i>' : '') + '</div>' +
        '<div class="wbs-space-files">' + esc(spaceNum(files)) + '</div>' +
        '</div>';
    }

    function spaceRestRow(label, count, bytes, files) {
      return '<div class="wbs-space-row wbs-space-row-more">' +
        '<div class="wbs-space-name"><b>' + esc(label) + ' · ' + spaceNum(count) + '</b></div>' +
        '<div class="wbs-space-size"><b>' + esc(fmtBytes(bytes)) + '</b></div>' +
        '<div class="wbs-space-files">' + esc(spaceNum(files)) + '</div>' +
        '</div>';
    }

    function renderSpaceEmpty() {
      var els = spaceScanEls();
      if (!els || !els.body) return;
      // 第一次进来：只留「开始扫描」一个入口；已经试过一次（哪怕失败/中断）才露出「重新扫描」。
      if (els.rescan) els.rescan.hidden = !spaceWatch.attempted;
      spaceWatch.result = null;
      els.stamp.textContent = '';
      els.body.innerHTML = '<div class="wbs-space-empty">' + shellIcon('M3 12l3-8h12l3 8v7H3zM3 12h18M7 16h.1M11 16h.1', 30) +
        '<strong>查看本地数据占用</strong>' +
        '<div>扫描 WorkBuddy 数据目录，按账号、工作目录和对话查看占用。</div>' +
        '<div>只读扫描，不改动任何文件；全程可中断。</div>' +
        (spaceWatch.attempted ? '' : '<button class="wbs-sess-bbtn" type="button" id="wbs-space-start">开始扫描</button>') + '</div>';
      var start = els.body.querySelector('#wbs-space-start');
      if (start) start.addEventListener('click', function () { startSpaceScan(); });
    }

    // 「空间」= WorkBuddy 给每个任务对话分配的自动工作目录，目录名形如 2026-09-14-10-51-52 ——
    // 它只表示「什么时候开的」，和用户提的需求毫无关系，所以只显示目录名时用户根本认不出这是哪个任务。
    // 标题只在会话库里，扫描器已透传到 space.conversations，这里把它提为主标签、路径降为副标签。
    function spaceConvLabel(space) {
      var convs = space && space.conversations;
      if (!Array.isArray(convs) || !convs.length) return '';
      var first = convs[0].title || '';
      if (!first) return '';
      return convs.length > 1 ? (first + (WBS_LANGUAGE === 'en' ? ' · ' + convs.length + ' chats' : ' 等 ' + convs.length + ' 个对话')) : first;
    }

    function spaceSubText(space) {
      var convs = Array.isArray(space.conversations) ? space.conversations : [];
      var parts = [];
      if (convs.length) parts.push(convs.length + (WBS_LANGUAGE === 'en' ? ' chats' : ' 个对话'));
      if (space.sessions) parts.push(space.sessions + (WBS_LANGUAGE === 'en' ? ' records' : ' 份记录'));
      if (!convs.length) parts.push(spaceText('未匹配到会话记录（可能已被删除）'));
      if (space.resolved === false) parts.push(spaceText('目录已不存在，仅剩历史数据'));
      if (space.cwd || space.slug) parts.push(space.cwd || space.slug);
      return parts.join(' · ');
    }

    // ===== 列头点击排序（在渲染层做，不碰扫描器）=====
    // 为什么不改 space-scan.js：扫描器已经把每个条目的 bytes / files 都算好了，换个顺序纯属展示问题。
    // 改扫描器必须递增 SPACE_SCAN_VERSION，那会让所有旧缓存失效、逼用户重扫一次（本机冷跑约 110 秒）
    // —— 为了一次排序不值当，而且「只是换个顺序」也不该改写扫描结果的语义。
    // 状态按分组隔离（账号 / 空间 / 任务对话 / 其它占用 各一份），存在 spaceWatch 里：
    // 结果每次重渲染都会重建 innerHTML，状态必须活在渲染之外才不会被抹掉。
    var SPACE_SORT_KEYS = { bytes: 1, files: 1 };

    function spaceSortOf(sec) {
      if (!spaceWatch.sort) spaceWatch.sort = {};
      var state = spaceWatch.sort[sec];
      if (!state) { state = { key: '', dir: 'desc' }; spaceWatch.sort[sec] = state; }
      return state;
    }

    // 第一下 = 从大到小 / 从多到少（用户要的默认），再点同一列才反过来；换一列 = 新列重新从大到小。
    function spaceSortClick(sec, key) {
      if (!Object.prototype.hasOwnProperty.call(SPACE_SORT_KEYS, key)) return false;
      var state = spaceSortOf(sec);
      if (state.key === key) state.dir = state.dir === 'desc' ? 'asc' : 'desc';
      else { state.key = key; state.dir = 'desc'; }
      return true;
    }

    function spaceSortName(item) {
      var value = item && (item.title || item.nickname || item.name || item.cwd || item.slug || item.uid);
      return String(value == null ? '' : value);
    }

    // 返回新数组，绝不原地重排：同一份 result 会被重复渲染（缓存命中、点排序），
    // 原地排序会让「默认顺序」在第二次渲染时已经无从恢复。
    function spaceSortList(list, sec) {
      var rows = Array.isArray(list) ? list : [];
      var state = spaceSortOf(sec);
      if (!state.key || rows.length < 2) return rows;
      var key = state.key;
      var sign = state.dir === 'asc' ? 1 : -1;
      return rows.slice().sort(function (a, b) {
        var diff = ((Number(a[key]) || 0) - (Number(b[key]) || 0)) * sign;
        if (diff) return diff;
        // 同值时的次序必须确定，否则每次渲染都在抖：先比体积，再比名称。
        var byBytes = (Number(b.bytes) || 0) - (Number(a.bytes) || 0);
        if (byBytes) return byBytes;
        var an = spaceSortName(a), bn = spaceSortName(b);
        return an < bn ? -1 : (an > bn ? 1 : 0);
      });
    }

    // 列头。用 <button> 而不是 <span>：键盘 Tab + 回车天然可用，不必自己补 keydown。
    // 箭头用绝对定位挂在按钮右缘之外（落在列头 10px 内边距里），这样文字右缘与下方数值严格对齐、
    // 箭头也不占宽度 —— 否则「实际占用 / 文件数」两列的数字会被顶偏几个像素。
    // 文案保持中文原文，交给 i18n 扫描器整句替换（两条 tooltip 必须整句入词典，否则会被撕成中英混合）。
    function spaceSortHeadHtml(sec, label) {
      var state = spaceSortOf(sec);
      var cell = function (key, text, tip) {
        var on = state.key === key;
        return '<button type="button" class="wbs-space-sort' + (on ? ' on' : '') + '"' +
          ' data-space-sort="' + escAttr(sec) + '" data-space-key="' + escAttr(key) + '"' +
          ' data-space-dir="' + (on ? state.dir : '') + '"' +
          ' aria-pressed="' + (on ? 'true' : 'false') + '" title="' + escAttr(tip) + '" aria-label="' + escAttr(text + (on ? ' · ' + (state.dir === 'asc' ? '按升序排列' : '按降序排列') : '')) + '">' +
          '<span>' + esc(text) + '</span><i class="wbs-space-caret" aria-hidden="true">' +
          (on && state.dir === 'asc' ? '\u25b2' : '\u25bc') + '</i></button>';
      };
      return '<div class="wbs-space-sec-head"><span>' + esc(label) + '</span>' +
        cell('bytes', '实际占用', '点击按实际占用排序') +
        cell('files', '文件数', '点击按文件数排序') +
        '</div>';
    }

    // 用最近一次结果重渲染。数据没变、只是顺序变了 —— 不打 daemon、也不重新扫描。
    function spaceSortRender() {
      if (spaceWatch.result) { renderSpaceResult(spaceWatch.result, spaceWatch.meta); return; }
      refreshSpaceScan();
    }

    // 事件委托挂在 #wbs-space-body 上（渲染只换它的 innerHTML，容器本身不换），
    // 所以每次重渲染都不需要重新绑事件。
    function onSpaceSortClick(event) {
      var target = event && event.target;
      if (!target || !target.closest) return;
      var view = target.closest('[data-space-view]');
      if (view) {
        spaceWatch.view = view.dataset.spaceView;
        spaceWatch.limit = 0;
        spaceSortRender();
        spaceFocus('[data-space-view="' + spaceWatch.view + '"]');
        return;
      }
      if (target.closest('[data-space-more]')) {
        var collapse = target.closest('[data-space-more]').dataset.spaceMore === 'less';
        spaceWatch.limit = collapse ? 0 : (spaceWatch.limit || (spaceWatch.view === 'shared' ? 12 : 15)) + 30;
        spaceSortRender();
        spaceFocus(collapse ? '.wbs-space-sort' : '[data-space-more]');
        if (collapse) spacesPane.querySelector('.wd-space-nav').scrollIntoView({block:'nearest'});
        return;
      }
      if (target.closest('[data-space-clear]')) {
        spaceWatch.query = ''; spaceWatch.limit = 0;
        spacesPane.querySelector('#wd-space-query').value = '';
        spaceSortRender(); spaceFocus('#wd-space-query'); return;
      }
      var btn = target.closest('.wbs-space-sort');
      if (!btn) return;
      var sec = btn.getAttribute('data-space-sort') || '';
      var key = btn.getAttribute('data-space-key') || '';
      if (!sec || !spaceSortClick(sec, key)) return;
      event.preventDefault();
      spaceSortRender();
      spaceFocus('[data-space-key="' + key + '"]');
    }

    function renderSpaceResult(result, meta) {
      var els = spaceScanEls();
      if (!els || !els.body) return;
      if (!result || !result.totals) { spaceWatch.result = null; renderSpaceEmpty(); return; }
      // 记住最近一次结果：点列头排序时直接重渲染，不再打一次 daemon。
      var fresh = spaceWatch.result !== result;
      spaceWatch.result = result;
      spaceWatch.meta = meta || null;
      if (fresh) spaceWatch.limit = 0;
      if (!spaceWatch.busy) els.rescan.hidden = false;
      var totals = result.totals, unattr = result.unattributed || {};
      var totalBytes = Number(totals.bytes) || 0;
      var rawBytes = Number(totals.rawBytes) || 0;
      var en = WBS_LANGUAGE === 'en';
      var when = spaceTimeText(result.finishedAt);
      els.stamp.textContent = when ? when + ' · ' + Math.round((Number(result.elapsedMs) || 0) / 1000) + ' s' : '';
      var body = els.body;
      var details = body.querySelector('.wd-space-details');
      if (!details || fresh) {
        var open = body.querySelector('details[open]');
        var overview = '<div class="wbs-space-hero">' +
          '<div><span>实际占用（去重后）</span><strong>' + esc(fmtBytes(totalBytes)) + '</strong></div>' +
          '<div><span>去重前（含重复）</span><strong>' + esc(fmtBytes(rawBytes)) + '</strong></div>' +
          '<div><span>文件数</span><strong>' + spaceNum(totals.files) + '</strong></div>' +
          '<div><span>目录数</span><strong>' + spaceNum(totals.dirs) + '</strong></div></div>' +
          '<details class="wbs-space-note"' + (open ? ' open' : '') + '><summary>统计口径' +
          (Number(totals.dedupedFiles) ? '<span>重复计入</span> ' + spaceNum(totals.dedupedFiles) + ' / ' + esc(fmtBytes(totals.dedupedBytes)) : '') + '</summary>' +
          '<div>同一文件按 (设备号, inode) 只计一次。账号、空间、任务对话是同一批文件的三种切法，互相重叠，不能相加。</div>' +
          '<div>本页只读，不提供删除入口。管理会话及其跨账号副本，请到「会话」页操作。</div></details>';
        if (Number(totals.unreadable)) overview += '<div class="wbs-space-note warn">' + spaceNum(totals.unreadable) + ' 个条目无法读取，统计值可能略小。</div>';
        body.innerHTML = overview + '<div class="wd-space-nav" role="group" aria-label="查看维度"></div>' +
          '<div class="wd-space-tools"><label class="wd-find wd-list-search">' + shellIcon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6') +
          '<input type="search" id="wd-space-query" autocomplete="off" spellcheck="false" aria-controls="wd-space-details" placeholder="搜索名称或路径" aria-label="搜索名称或路径"></label>' +
          '<span class="wd-space-count" role="status"></span></div><div class="wd-space-details" id="wd-space-details"></div>';
        var input = body.querySelector('#wd-space-query');
        input.value = spaceWatch.query;
        input.addEventListener('input', function () {
          spaceWatch.query = input.value; spaceWatch.limit = 0; spaceSortRender();
        });
        details = body.querySelector('.wd-space-details');
      }
      // 只为当前维度构造行；检索覆盖完整快照而非已展开的前几项。
      var available = Object.keys(spaceViews).filter(function (key) {
        return (Array.isArray(result[key]) && result[key].length) || (key === 'shared' && Number(unattr.files));
      });
      if (available.indexOf(spaceWatch.view) < 0) spaceWatch.view = available[0] || '';
      var view = spaceWatch.view, list = result[view] || [];
      var extras = view === 'shared' && Number(unattr.files) ? 1 : 0;
      var showExtra = extras && spaceMatches({name:spaceText('未归属')});
      var rows = spaceWatch.query.trim() ? list.filter(spaceMatches) : list;
      var count = rows.length + (showExtra ? 1 : 0);
      var nav = body.querySelector('.wd-space-nav');
      if (fresh || nav.dataset.view !== view) {
        nav.dataset.view = view;
        nav.innerHTML = available.map(function (key) {
          var size = (result[key] || []).length + (key === 'shared' && Number(unattr.files) ? 1 : 0);
          return '<button type="button" aria-pressed="' + (key === view) + '" data-space-view="' + key + '" aria-controls="wd-space-details">' + spaceViews[key] + '<span>' + spaceNum(size) + '</span></button>';
        }).join('');
      }
      nav.hidden = !view;
      body.querySelector('.wd-space-tools').hidden = !view;
      body.querySelector('.wd-space-count').textContent = spaceNum(count) + ' / ' + spaceNum(list.length + extras);
      var html = '', i;
      var accounts = view === 'accounts' ? rows : [];
      var spaces = view === 'spaces' ? rows : [];
      var conversations = view === 'conversations' ? rows : [];
      var shared = view === 'shared' ? rows : [];
      if (view && !spaceSortOf(view).key) spaceSortClick(view, 'bytes');
      if (accounts.length) {
        html += '<div class="wbs-space-sec">' + spaceSortHeadHtml('accounts', '账号');
        var accRows = spaceSortList(accounts, 'accounts');
        for (i = 0; i < accRows.length; i++) {
          html += spaceRowHtml(accRows[i].nickname || accRows[i].uid || '—',
            (accRows[i].sessions || 0) + (en ? ' sessions' : ' 个会话'), accRows[i].bytes, accRows[i].files, totalBytes);
        }
        html += '</div>';
      }

      if (spaces.length) {
        html += '<div class="wbs-space-sec">' + spaceSortHeadHtml('spaces', '空间（工作目录）');
        var spaceRows = spaceSortList(spaces, 'spaces');
        var top = spaceWatch.limit ? spaceRows.slice(0, spaceWatch.limit) : spaceRows.slice(0, 15);
        for (i = 0; i < top.length; i++) {
          var space = top[i];
          var spaceTitle = spaceConvLabel(space);
          html += spaceRowHtml(spaceTitle || spaceBaseName(space.cwd || space.slug),
            spaceSubText(space), space.bytes, space.files, totalBytes);
        }
        if (spaceRows.length > top.length) {
          var sBytes = 0, sFiles = 0;
          for (i = top.length; i < spaceRows.length; i++) { sBytes += Number(spaceRows[i].bytes) || 0; sFiles += Number(spaceRows[i].files) || 0; }
          html += spaceRestRow('其余空间', spaceRows.length - top.length, sBytes, sFiles);
        }
        html += '</div>';
      }

      if (conversations.length) {
        html += '<div class="wbs-space-sec">' + spaceSortHeadHtml('conversations', '任务对话');
        var convRows = spaceSortList(conversations, 'conversations');
        var topConv = spaceWatch.limit ? convRows.slice(0, spaceWatch.limit) : convRows.slice(0, 15);
        for (i = 0; i < topConv.length; i++) {
          var conv = topConv[i];
          var convSub = (conv.sessions > 1 ? (en ? 'Copies ×' : '跨账号副本 ×') + conv.sessions + ' · ' : '')
            + (spaceBaseName(conv.cwd || '') || spaceText('未知空间'));
          html += spaceRowHtml(conv.title || spaceText('(未命名对话)'), convSub, conv.bytes, conv.files, totalBytes);
        }
        if (convRows.length > topConv.length) {
          var cBytes = 0, cFiles = 0;
          for (i = topConv.length; i < convRows.length; i++) {
            cBytes += Number(convRows[i].bytes) || 0;
            cFiles += Number(convRows[i].files) || 0;
          }
          html += spaceRestRow('其余对话', convRows.length - topConv.length, cBytes, cFiles);
        }
        html += '</div>';
      }

      if (shared.length) {
        html += '<div class="wbs-space-sec">' + spaceSortHeadHtml('shared', '其它占用（不属于任何账号或空间）');
        var sharedRows = spaceSortList(shared, 'shared');
        var topShared = spaceWatch.limit ? sharedRows.slice(0, spaceWatch.limit) : sharedRows.slice(0, 12);
        for (i = 0; i < topShared.length; i++) {
          html += spaceRowHtml(topShared[i].name, spaceText(sharedHint(topShared[i])), topShared[i].bytes, topShared[i].files, totalBytes);
        }
        if (sharedRows.length > topShared.length) {
          var hBytes = 0, hFiles = 0;
          for (i = topShared.length; i < sharedRows.length; i++) { hBytes += Number(sharedRows[i].bytes) || 0; hFiles += Number(sharedRows[i].files) || 0; }
          html += spaceRestRow('其余共享项', sharedRows.length - topShared.length, hBytes, hFiles);
        }
        html += '</div>';
      }

      var cutoff = view === 'shared' ? 12 : 15;
      if (view !== 'accounts' && rows.length > cutoff) {
        var more = rows.length > (spaceWatch.limit || cutoff);
        html += '<button type="button" data-space-more="' + (more ? 'more' : 'less') + '">' + (more ? '显示更多' : '收起明细') + '</button>';
      }
      if (showExtra) {
        html += '<div class="wbs-space-sec"><div class="wbs-space-sec-head"><span>未归属</span><span>实际占用</span><span>文件数</span></div>' +
          '<div class="wbs-space-row"><div class="wbs-space-name"><b>认不出账号的会话数据</b>' +
          '<i>会话记录已被删或不属于任何已保存账号</i></div>' +
          '<div class="wbs-space-size"><b>' + esc(fmtBytes(unattr.bytes)) + '</b></div>' +
          '<div class="wbs-space-files">' + esc(spaceNum(unattr.files)) + '</div></div></div>';
      }

      if (!count) html = '<div class="wbs-space-empty">' + (view ? '没有匹配的条目<button type="button" data-space-clear>清除搜索</button>' : '未发现占用数据') + '</div>';
      details.innerHTML = html;
      if (en) applyI18n(body);
    }

    // 共享项是 dataRoot 的直接子项，给几个高频的补一句人话解释，其余留空。
    function sharedHint(item) {
      var name = String((item && item.name) || '');
      var table = {
        logs: '运行日志',
        traces: '链路追踪',
        binaries: '内置运行时与工具二进制',
        plugins: '插件与技能包',
        blobs: '内容寻址的大对象缓存',
        app: '客户端静态资源',
        cache: '可重建的缓存',
        'shell-snapshots': '终端快照',
        'clipboard-images': '剪贴板图片历史',
      };
      if (table[name]) return table[name];
      if (Number(item && item.dirs) === 0) return '位于数据根目录的文件';
      return '无法归属到账号或空间';
    }

    function scheduleSpacePoll(delay) {
      stopSpacePolling();
      spaceWatch.timer = setBuildTimeout(function () {
        spaceWatch.timer = null;
        pollSpaceScan();
      }, delay || spaceWatch.pollMs);
    }

    function spaceReadError(label, message) {
      stopSpacePolling();
      spaceWatch.retry = true;
      spaceWatch.job = null;
      spaceWatch.jobId = '';
      setSpaceScanBox('err', '!', label, '', message);
      spacesPane.querySelector('.wd-space-previous').textContent = '上次完整扫描';
    }

    function pollSpaceScan() {
      var serial = ++spaceWatch.serial;
      api('/api/space/scan/status').then(function (res) {
        if (!alive || serial !== spaceWatch.serial) return;
        var job = res && res.job;
        if (!job || !job.id || job.id !== spaceWatch.jobId) return refreshSpaceScan();
        if (job.status === 'running' || job.status === 'queued') {
          spaceWatch.misses = 0;
          renderSpaceJob(job); scheduleSpacePoll(); return;
        }
        if (job.status === 'cancelled' || job.status === 'error') {
          renderSpaceJob(job); return;
        }
        if (job.status !== 'done') throw new Error('未收到完整扫描结果');
        spaceScanEls().btn.hidden = true;
        spaceScanEls().label.textContent = '正在读取最新结果…';
        return api('/api/space/scan/result').then(function (body) {
          if (!alive || serial !== spaceWatch.serial) return;
          if (!body || !body.result || !body.result.totals || body.result.cancelled || Number(body.result.finishedAt) < Number(job.startedAt)) throw new Error('未收到完整扫描结果');
          spaceWatch.misses = 0;
          renderSpaceJob(job);
          renderSpaceResult(body.result, { ageMs: body.ageMs });
        });
      }).catch(function () {
        if (!alive || serial !== spaceWatch.serial) return;
        spaceWatch.misses += 1;
        if (spaceWatch.misses >= 5) {
          spaceReadError('读不到扫描进度', '连接恢复后可重新读取进度。'); return;
        }
        scheduleSpacePoll();
      });
    }

    function startSpaceScan() {
      if (spaceWatch.busy) return;
      var serial = ++spaceWatch.serial;
      spaceWatch.attempted = true;
      spaceWatch.jobId = ''; spaceWatch.job = null;
      spaceWatch.misses = 0; spaceWatch.cancelling = false; spaceWatch.retry = false;
      stopSpacePolling();
      setSpaceScanBox('', '', '正在启动扫描…', '', '只读扫描，不改动任何文件；全程可中断。');
      api('/api/space/scan/start', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({}) })
        .then(function (res) {
          if (!alive || serial !== spaceWatch.serial) return;
          var job = res && res.job;
          if (!job || !job.id || ['queued','running','done','error','cancelled'].indexOf(job.status) < 0) throw new Error('未收到完整扫描结果');
          if (job.status === 'done') { spaceWatch.jobId = job.id; return refreshSpaceScan(); }
          renderSpaceJob(job);
          if (spaceWatch.busy) scheduleSpacePoll(700);
        })
        .catch(function (error) {
          if (!alive || serial !== spaceWatch.serial) return;
          setSpaceScanBox('err', '!', '无法启动扫描', '', String((error && error.message) || error));
        });
    }

    function cancelSpaceScan() {
      if (!spaceWatch.jobId || spaceWatch.cancelling || !spaceWatch.busy) return;
      var serial = ++spaceWatch.serial;
      stopSpacePolling();
      spaceWatch.cancelling = true;
      var els = spaceScanEls();
      if (els && els.btn) { els.btn.disabled = true; els.btn.textContent = '正在中断…'; }
      api('/api/space/scan/cancel', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jobId: spaceWatch.jobId || '' }) })
        .then(function () { if (alive && serial === spaceWatch.serial) scheduleSpacePoll(500); })
        .catch(function (error) {
          if (!alive || serial !== spaceWatch.serial) return;
          spaceWatch.cancelling = false;
          scheduleSpacePoll(500);
          if (els && els.btn) { els.btn.disabled = false; els.btn.textContent = '中断扫描'; }
          toast('中断失败：' + ((error && error.message) || error), true, root);
        });
    }

    // 进入空间页：正在跑就接管进度，否则用缓存结果秒出；没有缓存才提示扫描。
    function refreshSpaceScan() {
      if (!spacesPane || (spaceWatch.busy && !spaceWatch.jobId && !spaceWatch.job)) return;
      var serial = ++spaceWatch.serial;
      var els = spaceScanEls();
      stopSpacePolling();
      spaceWatch.misses = 0; spaceWatch.retry = false;
      els.rescan.disabled = true;
      api('/api/space/scan/status').then(function (res) {
        if (!alive || serial !== spaceWatch.serial) return;
        var job = res && res.job;
        spaceWatch.cancelling = false;
        if (job && job.id && (job.status === 'running' || job.status === 'queued')) {
          spaceWatch.attempted = true;
          renderSpaceJob(job);
          scheduleSpacePoll(500);
          return;
        }
        return api('/api/space/scan/result').then(function (body) {
          if (!alive || serial !== spaceWatch.serial) return;
          if (!body || body.result === undefined || (body.result && (body.result.cancelled || !body.result.totals))) throw new Error('未收到完整扫描结果');
          hideSpaceScanBox();
          spaceWatch.jobId = '';
          if (body.result) renderSpaceResult(body.result, { ageMs: body.ageMs });
          else renderSpaceEmpty();
          if (job && (job.status === 'cancelled' || job.status === 'error')) renderSpaceJob(job);
        });
      }).catch(function (error) {
        if (!alive || serial !== spaceWatch.serial) return;
        spaceReadError('读取扫描结果失败', String((error && error.message) || error));
      });
    }

    function buildSpacesPane() {
      if (!spacesPane) return;
      spacesPane.dataset.built = '1';
      spacesPane.innerHTML =
        '<div class="wbs-space-card">' +
        '<div class="wbs-space-toolbar">' +
        '<div><strong>空间占用</strong><span id="wbs-space-stamp" title="上次完整扫描"></span></div>' +
        '<div class="wbs-space-actions">' +
        '<button class="wbs-sess-bbtn" type="button" id="wbs-space-rescan" title="重新扫描：只读，不改动任何文件">重新扫描</button>' +
        '</div>' +
        '</div>' +
        '<div class="wbs-sess-progress wbs-space-scan" id="wbs-space-scan" role="status" aria-live="polite">' +
        '<div class="wbs-sess-progress-head">' +
        '<span class="wbs-sess-progress-spin" aria-hidden="true"></span>' +
        '<span class="wbs-sess-progress-icon" id="wbs-space-scan-icon" aria-hidden="true"></span>' +
        '<span class="wbs-sess-progress-label" id="wbs-space-scan-label">准备扫描…</span>' +
        '<span class="wbs-sess-progress-count" id="wbs-space-scan-count">0</span>' +
        '<button class="wbs-sess-progress-btn" type="button" id="wbs-space-scan-btn" hidden>中断扫描</button>' +
        '</div>' +
        '<div class="wbs-sess-progress-track"><div class="wbs-sess-progress-fill" id="wbs-space-scan-fill"></div></div>' +
        '<div class="wbs-sess-progress-sub" id="wbs-space-scan-sub"></div>' +
        '</div>' +
        '<div class="wd-space-previous" hidden></div>' +
        '<div class="wbs-space-body" id="wbs-space-body" role="region" aria-label="占用明细" tabindex="0"></div>' +
        '</div>';
      var els = spaceScanEls();
      if (els && els.body) els.body.innerHTML = '<div class="wbs-space-empty">正在读取扫描结果…</div>';
      els.rescan.hidden = true;
      els.rescan.addEventListener('click', function () {
        if (spaceWatch.retry) refreshSpaceScan(); else startSpaceScan();
      });
      if (els && els.btn) els.btn.addEventListener('click', function () { cancelSpaceScan(); });
      // 列头排序走事件委托：渲染只换 innerHTML，容器不换，所以绑一次就够。
      if (els && els.body) els.body.addEventListener('click', onSpaceSortClick);
    }

