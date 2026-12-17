    function panelScenery() {
      return '<svg class="wd-scene" preserveAspectRatio="none" viewBox="0 0 400 160" aria-hidden="true"><circle cx="328" cy="47" r="21" fill="var(--wd-sun)"/><g fill="var(--wd-ridge)"><path opacity=".17" d="M90 160Q155 119 190 115L216 96 225 99 241 87 250 90 279 68 293 71 311 62 338 80 371 52 399 65 410 160Z"/><path opacity=".33" d="M137 160 205 111 218 115 246 105 258 108 308 78 323 80 342 73 365 81 400 64V160Z"/><path opacity=".55" d="M169 160Q207 130 245 127L277 117 319 95 343 99 378 80 400 78V160Z"/></g><path fill="currentColor" opacity=".8" d="M220 160Q263 132 296 126T361 104L408 92V165Z"/><g fill="currentColor">' +
        Array.from({length:31}, function (_,i) { return '<path transform="translate(' + (250+i*5) + ' ' + (150-i*1.77) + ') scale(' + ((6+((i*11)%24)*(i/35+.25))/30) + ')" d="M0-30 -5-14 -2-15 -7-6 -4-7 -9 2H9L4-7 7-6 2-15 5-14Z"/>'; }).join('') +
        '</g><path d="M252 49q4-2 7 2 3-5 8-4m-32 13q3-2 5 1 2-4 6-3" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>';
    }

    // The footer stays put. Move the original controls once, retaining their handlers and fold preferences.
    function mountSwitchPreferences() {
      var login = accountsPane.querySelector('.wbs-login-btn');
      var footer = el('div','wbs-account-footer'), trigger = el('button','wd-policy-open');
      trigger.type = 'button';
      trigger.setAttribute('aria-haspopup','dialog');
      trigger.setAttribute('aria-controls','wd-switch-preferences');
      trigger.setAttribute('aria-expanded','false');
      trigger.innerHTML = shellIcon('M3 7h3m4 0h11M3 17h11m4 0h3M6 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m8 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0',16) + '<span>切换策略</span>';
      login.before(footer);
      footer.append(trigger,login);
      var mask = el('div','wbs-modal-mask wbs-modal-mask-panel wd-policy-mask');
      mask.hidden = true;
      mask.innerHTML = '<section class="wd-policy-window" id="wd-switch-preferences" role="dialog" aria-modal="true" aria-labelledby="wd-policy-title" aria-describedby="wd-policy-scope">' +
        '<div class="wd-policy-heading"><div><b id="wd-policy-title">切换策略</b><div id="wd-policy-scope">适用于本客户端的所有账号</div></div>' +
        '<button type="button" class="wd-policy-close" aria-label="关闭">' + shellIcon('M6 6l12 12M6 18 18 6',16) + '</button></div>' +
        '<div class="wbs-switch-policies"></div></section>';
      var body = mask.querySelector('.wbs-switch-policies'), dismiss = mask.querySelector('.wd-policy-close');
      body.append(accountsPane.querySelector('#wbs-idle-card'),accountsPane.querySelector('#wbs-failover-card'));
      var autoLabel = body.querySelector('.wbs-failover-card .wbs-idle-label');
      autoLabel.id = 'wd-policy-auto-label';
      body.querySelector('#wbs-failover-auto').setAttribute('aria-labelledby',autoLabel.id);
      panel.appendChild(mask);
      var blocked = [];
      function close(restore) {
        if (mask.hidden) return;
        mask.hidden = true;
        trigger.setAttribute('aria-expanded','false');
        blocked.forEach(function (node) { node.inert = false; });
        blocked = [];
        if (restore !== false && !trigger.disabled) trigger.focus({preventScroll:true});
      }
      function lock(value) {
        trigger.disabled = !!value;
        body.inert = !!value;
        if (value) close(false);
      }
      trigger.addEventListener('click',function () {
        if (!mask.hidden || state.accountStale || state.accountMismatch || panel.classList.contains('wbs-quick')) return;
        cancelAccountAction(true);
        if (accountTools) accountTools.open = false;
        blocked = Array.from(panel.children).filter(function (node) { return node !== mask && !node.inert; });
        blocked.forEach(function (node) { node.inert = true; });
        mask.hidden = false;
        trigger.setAttribute('aria-expanded','true');
        body.scrollTop = 0;
        dismiss.focus({preventScroll:true});
      });
      dismiss.addEventListener('click',function () { close(); });
      mask.addEventListener('click',function (event) { if (event.target === mask) close(); });
      mask.addEventListener('keydown',function (event) {
        if (event.isComposing || mask.hidden) return;
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); return; }
        if (event.key !== 'Tab') return;
        var controls = Array.from(mask.querySelectorAll('button:enabled,select:enabled,input:enabled')).filter(function (node) {
          return node.tabIndex >= 0 && !node.closest('[hidden],[inert],.collapsed .wbs-idle-body,.collapsed .wbs-fold-body') && node.getClientRects().length;
        });
        var first = controls[0] || dismiss, last = controls[controls.length-1] || dismiss;
        if (event.target === (event.shiftKey ? first : last)) { event.preventDefault(); (event.shiftKey ? last : first).focus(); }
      });
      registerDisposer(function () { close(false); });
      lock(state.accountStale || state.accountMismatch);
      return {close:close,lock:lock};
    }
    // Read-only projections of the same snapshot. Switching stays on the original
    // account button: no alternate API path, confirmation timer or health policy.
    function mountAccountDashboard() {
      var t = panelText, list = accountsPane.querySelector('.wbs-acct-list');
      var ledger = panel.querySelector('[data-pane="credits"]');
      var selected = '', pickedDay = '', queued = false, keyboardPick = false;
      function block(cls, markup) {
        var node = el('div', 'wd-' + cls);
        node.setAttribute('data-wbs-i18n-skip', '');
        node.innerHTML = markup || '';
        accountsPane.insertBefore(node, list);
        return node;
      }
      function button(action, text) {
        return '<button type="button" data-hub="' + action + '">' + text + '</button>';
      }
      function text(node, value) { if (node.textContent !== value) node.textContent = value; }
      function html(node, value) {
        if (node._hubHTML === value) return;
        var focus = node.contains(document.activeElement) && document.activeElement.dataset.hub;
        node.innerHTML = value; node._hubHTML = value;
        if (focus) {
          var next = Array.from(node.querySelectorAll('[data-hub]')).find(function (b) { return b.dataset.hub === focus; });
          if (next) next.focus({preventScroll:true});
        }
      }
      var hero = block('hero'), section = block('section'), quickFoot = block('quick-foot'), checkline = block('checkline');
      var find = block('find', '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" autocomplete="off" spellcheck="false"><kbd>↑ ↓</kbd>');
      var input = find.querySelector('input');
      var empty = block('no-results'); empty.setAttribute('role','status');
      var feed = el('div','wd-feed'), toolbar = accountsPane.querySelector('.wbs-acct-toolbar');
      var matchCount = el('span','wd-match-count');
      matchCount.setAttribute('data-wbs-i18n-skip','');
      matchCount.setAttribute('role','status');
      toolbar.appendChild(matchCount);
      list.before(feed);
      feed.append(list,empty);
      var daySummary = accountsPane.querySelector('.wbs-day-summary');
      if (daySummary) feed.appendChild(daySummary);
      var preferences = mountSwitchPreferences();
      find.querySelector('kbd').setAttribute('aria-hidden','true');
      find.addEventListener('click',function () { if (document.activeElement!==input) input.focus(); });
      var eye = accountsPane.querySelector('.wbs-acct-summary .wbs-acct-eye');
      eye.classList.add('wd-eye');
      eye.setAttribute('data-wbs-i18n-skip','');
      accountTools.before(eye);
      var usageLink = el('button','wd-usage-link');
      usageLink.type = 'button'; usageLink.dataset.hub = 'usage';
      usageLink.setAttribute('data-wbs-i18n-skip','');
      eye.before(usageLink);
      var arrow = shellIcon('m9 6 6 6-6 6',13);
      var scenery = panelScenery();
      function name(a) { var n = a.nickname || t('未命名','Unnamed'); return state.mask ? maskAccountName(n) : n; }
      function amount(n) { return state.mask ? '••••' : fmtCredits(n).replace(/\.00$/, ''); }
      function label(a) {
        if (a.health && a.health.state === 'disabled') return t('已停用','Disabled');
        if (a.authValid === false || isIdentityExpired(a) || a.creditExpired || accountHealthLocked(a)) return t('需重新登录','Sign in again');
        return '';
      }
      function value(a) { return label(a) || a.creditUnlimited || !Number.isFinite(a.credits) ? null : Math.max(0,a.credits); }
      function balance(a) { return label(a) ? '—' : a.creditUnlimited ? t('不限量','Unlimited') : amount(value(a)); }
      function usage(a) {
        var u = a.todayUsage;
        return u && u.synced === true && Number.isFinite(u.used) && !label(a) ? t('今日已用 ','Used today ') + amount(u.used) : '';
      }
      function activity(a) {
        if (label(a)) return label(a);
        var parts = [], c = a.checkin, streak = a.activityStreak;
        if (!WBS_PROFILE_IS_AI && CAPS.checkin !== false && c) {
          var today = new Date(Date.now()+28800000).toISOString().slice(0,10);
          parts.push(c.ok && !c.inactive && (!c.date || c.date === today) ? t('已签到','Checked in') : t('今日未签到','Not checked in'));
        }
        if (!isKnownActivityStreak(streak) && a.dailyProgress) streak = a.dailyProgress.streak;
        if (!WBS_PROFILE_IS_AI && CAPS.growthDaily && isKnownActivityStreak(streak)) parts.push(t('连续登录 ' + streak.days + ' 天',streak.days + '-day streak'));
        return parts.join(' · ');
      }
      // Use the same local calendar as fmtDateTime, not ceil(milliseconds / day).
      // Unknown dates and expired segments never count as future allocations.
      function analyze(accounts, now) {
        var dates = [], byDay = new Map(), rows = new Map(), total = 0, excluded = 0;
        for (var i=0;i<7;i++) {
          var day = new Date(now); day.setDate(day.getDate()+i);
          dates.push(fmtDateTime(day.getTime()).slice(0,10));
        }
        var buckets = [0,0,0,0];
        accounts.forEach(function (a) {
          var left = value(a), row = {a:a, week:0, first:'', due:0, unknown:0};
          rows.set(String(a.uid), row);
          if (left === null) { excluded++; return; }
          total += left;
          var segments = Array.isArray(a.creditSegments) ? a.creditSegments : [];
          segments.filter(function (s) { return s && Number.isFinite(+s.expiresAt) && +s.expiresAt > now && +s.expiresAt <= 8640000000000000 && Number.isFinite(+s.remaining) && +s.remaining > 0; })
            .sort(function (a,b) { return a.expiresAt-b.expiresAt; }).forEach(function (s) {
              var n = Math.min(left,+s.remaining); if (!n) return;
              var key = fmtDateTime(+s.expiresAt).slice(0,10), index = dates.indexOf(key);
              var bucket = index < 0 ? 2 : index <= 1 ? 0 : 1;
              buckets[bucket] += n; left -= n;
              if (index >= 0) row.week += n;
              if (!row.first) row.first = key;
              if (row.first === key) row.due += n;
              var entry = byDay.get(key) || {sum:0, owners:new Map()};
              entry.sum += n; entry.owners.set(a,(entry.owners.get(a)||0)+n); byDay.set(key,entry);
            });
          row.unknown = left; buckets[3] += left;
        });
        return {total:total, excluded:excluded, dates:dates, byDay:byDay, rows:rows, buckets:buckets};
      }
      function due(row, data) {
        if (label(row.a)) return label(row.a);
        if (row.first) {
          var when = row.first === data.dates[0] ? t('今日','Today') : row.first === data.dates[1] ? t('明日','Tomorrow') : row.first.slice(5).replace('-','/');
          return when + t(/[0-9]$/.test(when) ? ' 到期 ' : '到期 ',' · due ') + amount(row.due);
        }
        if (row.unknown > 0) return t('有效期待确认','Expiry unknown');
        if (value(row.a) === 0) return t('积分不足','No credits');
        return t('积分明细','Credit details');
      }
      function monogram(a) {
        if (state.mask) return '•';
        var initial = Array.from(name(a).trim())[0];
        return initial && /[\p{L}\p{N}]/u.test(initial) ? initial : '';
      }
      function avatar(a, view) {
        var face = esc(monogram(a)) || shellIcon('M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',17);
        if (!view || !view.confirmed) return face;
        return face + '<span class="wd-current-mark" title="' + escAttr(view.label + ' · ' + view.sourceTitle) + '">' +
          shellIcon('M5 12l4.5 4.5L19 7',12) + '</span>';
      }
      function paintQuick(data, current, view) {
        hero.hidden = !current;
        if (current) {
          var a = current.a;
          var health = !state.accountStale && label(a);
          var healthClass = view.confirmed ? '' : ' wd-unverified';
          var status = identityMarkup(view) + (health ? '<span class="wd-health">' + esc(health) + '</span>' : '');
          html(hero,'<div class="wd-cover">' + scenery + '<div class="wd-person' + healthClass + '"><span class="wd-avatar" aria-hidden="true">' + avatar(a,view) + '</span><div><b>' + esc(name(a)) + '</b><small role="status" aria-atomic="true">' + status + '</small></div></div>' +
            '<div class="wd-balance"><small>' + t('可用积分','Available credits') + '</small><strong>' + balance(a) + '</strong><small>' + usage(a) + '</small></div></div>' +
            '<div class="wd-hero-foot"><span>' + (activity(a) ? shellIcon('M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M9 15l2 2 4-4',15) + esc(activity(a)) : '') + '</span>' + button('credits',esc(due(current,data)) + arrow) + '</div>');
        } else html(hero,'');
        var day = dailyOverview(state.accounts,new Date(Date.now()+28800000).toISOString().slice(0,10));
        var daily = !WBS_PROFILE_IS_AI && CAPS.checkin !== false ? t('今日签到 ','Check-ins ') + day.checked + '/' + day.count : '';
        var total = data.excluded === day.count ? '—' : amount(data.total);
        html(checkline, day.count ? '<span>' + (state.accountStale ? t('上次记录','Last snapshot') : (daily ? shellIcon('M5 12l4 4L19 6',14) + daily : '')) + '</span><span>' + (data.excluded ? t('已知总积分 ','Known total ') : t('全部账号 ','All accounts ')) + '<b>' + total + '</b>' + t(' 分','') + '</span>' : '');
        var count = state.accounts.length - (current ? 1 : 0);
        var sum = data.total - (current ? value(current.a)||0 : 0);
        var known = count - data.excluded + (current && value(current.a) === null ? 1 : 0);
        var subtotal = known ? (known === count ? t('共 ','Total ') : t('已知积分 ','Known credits ')) + amount(sum) + t(' 分','') : t('暂无可用积分','No known credits');
        html(section,'<b>' + (current ? t('其他账号','Other accounts') : t('账号','Accounts')) + ' <small>' + count + '</small></b><span>' + (count ? subtotal : '') + '</span>');
        html(quickFoot,button('credits', '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M10 3a9 9 0 1 0 11 11H10Z M14 2v8h8a9 9 0 0 0-8-8Z"/></svg>' + t('积分分析','Credits')) + button('manage', t('管理账号','Manage accounts') + arrow));
      }
      function paintLedger(data) {
        var days = data.dates, buckets = data.buckets, offset = 0;
        var labels = [t('今明到期','Today & tomorrow'),t('第 3–7 天到期','Days 3–7'),t('更晚到期','Later'),t('有效期未知','Unknown expiry')];
        var arcs = '', legend = '';
        buckets.forEach(function (n,i) {
          if (i===3 && !n) return;
          var pct = data.total ? n/data.total*100 : 0;
          if (pct && !state.mask) arcs += '<circle cx="60" cy="60" r="52" pathLength="100" stroke="var(--wd-part'+i+')" stroke-dasharray="' + pct + ' ' + (100-pct) + '" stroke-dashoffset="' + (-offset) + '"/>';
          offset += pct;
          legend += '<div><i style="background:var(--wd-part'+i+')"></i><span>' + labels[i] + '</span><b>' + amount(n) + '</b><small>' + (!state.mask && data.total ? Math.round(pct)+'%' : '—') + '</small></div>';
        });
        var activeDay = days.includes(pickedDay) ? pickedDay : days.find(function (key) { return data.byDay.has(key); }) || days[0];
        var calendar = days.map(function (key,i) {
          var d = data.byDay.get(key);
          return '<button type="button" data-hub="day:' + key + '" aria-pressed="' + (key===activeDay) + '"><span>' + (i===0?t('今天','Today'):i===1?t('明天','Tmrw'):key.slice(5).replace('-','/')) + '</span><b>' + (d?amount(d.sum):'—') + '</b></button>';
        }).join('');
        var entry = data.byDay.get(activeDay);
        var owners = entry ? Array.from(entry.owners,function (pair) { return '<div class="wd-owner"><span>' + esc(name(pair[0])) + '</span><b>' + amount(pair[1]) + '</b></div>'; }).join('') : '<span>' + t('当天没有已知到期积分','No known expirations on this date') + '</span>';
        var accounts = Array.from(data.rows.values(),function (r) {
          return '<div class="wd-owner"><span>' + esc(name(r.a)) + '</span><small>' + esc(due(r,data)) + '</small><b>' + balance(r.a) + '</b></div>';
        }).join('');
        usageLink.hidden = !!(state.accountStale || state.mask);
        html(usageLink, t('用量看板','Usage') + arrow);
        html(ledger,'<div class="wd-ledger">' +
          (state.accountStale ? '<p role="status">'+t('刷新失败或账号未核实，仅显示上次记录。','Unverified snapshot. Check accounts.')+'</p>' : '') +
          '<div class="wd-dist"><div class="wd-ring"><svg viewBox="0 0 120 120" fill="none" stroke-width="11" aria-hidden="true"><g transform="rotate(-90 60 60)"><circle cx="60" cy="60" r="52" stroke="var(--wbx-hairline)"/>' + arcs + '</g></svg><div><b>' + (data.excluded === state.accounts.length ? '—' : amount(data.total)) + '</b><small>' + t('已知积分','Known credits') + '</small></div></div><div class="wd-legend">' + legend + '</div></div>' +
          (data.excluded ? '<small>' + t('未计入 ' + data.excluded + ' 个不限量、不可用或待查询账号。',data.excluded+' unlimited, unavailable or pending accounts excluded.') + '</small>' : '') +
          '<div class="wd-split"><b>' + t('到期日历','Expiry calendar') + '</b><small>' + t('含今天在内 7 天','7 days incl. today') + '</small></div><div class="wd-week">' + calendar + '</div><div class="wd-owners" aria-live="polite"><small>' + activeDay + t(' 到期归属',' · Expiring credits') + '</small>' + owners + '</div><div class="wd-split"><b>' + t('按账号查看','By account') + '</b>' + button('manage',t('管理账号','Accounts') + ' ›') + '</div>' + accounts + '</div>');
      }
      function visibleCards() {
        var cards = Array.from(list.querySelectorAll('.wbs-card:not([hidden])'));
        if (!accountsPane.classList.contains('wbs-fixed-order')) cards.sort(function (a,b) { return Number(b.classList.contains('cur'))-Number(a.classList.contains('cur')); });
        return cards;
      }
      function paint() {
        var quick = panel.classList.contains('wbs-quick'), data = analyze(state.accounts,Date.now());
        var current = state.current && data.rows.get(String(state.current.uid));
        var view = identityView();
        var creditTab = tabBar.querySelector('[data-tab="credits"] span');
        text(creditTab,t('积分分析','Credits'));
        tabBar.querySelectorAll('.wbs-tab').forEach(function (tab) {
          var caption = tab.querySelector('span'); if (caption && tab.title !== caption.textContent) tab.title = caption.textContent;
        });
        var hint = t('查找账号名称','Find account by name');
        if (input.placeholder !== hint) { input.placeholder = hint; input.setAttribute('aria-label',hint); }
        html(eye,state.mask ? EYE_OFF_SVG : EYE_SVG);
        var eyeLabel = state.mask ? t('显示明文','Show details') : t('隐藏敏感信息','Hide details');
        if (eye.title !== eyeLabel) { eye.title = eyeLabel; eye.setAttribute('aria-label',eyeLabel); }
        panel.classList.toggle('wd-masked',!!state.mask);
        var query = quick ? '' : input.value.trim().toLowerCase();
        list.querySelectorAll('.wbs-card').forEach(function (card) {
          var row = data.rows.get(card.dataset.uid); if (!row) return;
          var a = row.a;
          card.hidden = !!query && !name(a).toLowerCase().includes(query);
          var identity = card.querySelector('.wbs-row1');
          if (!identity.querySelector('.wd-avatar')) {
            identity.insertAdjacentHTML('afterbegin','<span class="wd-avatar" aria-hidden="true" data-wbs-i18n-skip></span>');
            identity.insertAdjacentHTML('beforeend','<span class="wd-sub" data-wbs-i18n-skip></span>');
          }
          var isCurrent = card.classList.contains('cur');
          html(identity.querySelector('.wd-avatar'),avatar(a,isCurrent ? view : null));
          var detail = card.querySelector('.wbs-account-detail summary');
          var caption = t('账号明细','Account details') + ' · ' + name(a);
          if (isCurrent && view.confirmed) caption += ' · ' + view.label + ' · ' + view.sourceTitle;
          if (detail.title !== caption) { detail.title = caption; detail.setAttribute('aria-label',caption); }
          var blocked = label(a), hasBadge = identity.querySelector('.wbs-health-needs-reauth,.wbs-health-disabled,.wbs-auth-invalid');
          var expiring = row.week || value(a)===0;
          var info = activity(a);
          var line = blocked ? (hasBadge ? '' : blocked) : expiring ? due(row,data) : (quick ? info || usage(a) : info.split(' · ')[0]);
          var sub = identity.querySelector('.wd-sub');
          text(sub,line);
          var hintText = info && info!==line ? (expiring ? line + ' · ' : '') + info : line;
          if (sub.title !== hintText) sub.title = hintText;
          card.classList.toggle('wd-locked',!!blocked);
          var cell = card.querySelector('.wbs-credit-cell');
          var fallback = cell.querySelector('.wd-credit-caption');
          if (!fallback) { fallback = el('span','wd-credit-caption'); fallback.setAttribute('data-wbs-i18n-skip',''); cell.appendChild(fallback); }
          fallback.hidden = quick || !!blocked || !!state.mask || value(a)===null || !!cell.querySelector('.wbs-usage-tag');
          text(fallback,t('可用积分','Available'));
        });
        var cards = visibleCards();
        if (!cards.some(function (card) {return card.dataset.uid===selected;})) selected = cards.length ? cards[0].dataset.uid : '';
        var showPick = !quick && (!!query || keyboardPick) && document.activeElement===input;
        list.querySelectorAll('.wbs-card').forEach(function (card) {
          card.classList.toggle('wd-picked',showPick && !card.hidden && card.dataset.uid===selected);
        });
        matchCount.hidden = !query;
        toolbar.classList.toggle('wd-filtering',!!query);
        text(matchCount,query ? t('匹配 ' + cards.length + ' / ' + state.accounts.length + ' 个账号',cards.length + ' of ' + state.accounts.length + ' accounts') : '');
        empty.hidden = !query || !!cards.length || !state.accounts.length;
        html(empty,t('没有匹配的账号','No matching accounts') + button('clear',t('清空搜索','Clear search')));
        paintQuick(data,current,view);
        if (ledger.classList.contains('active') || ledger.childElementCount) paintLedger(data);
      }
      function reset() { preferences.close(false); input.value = ''; selected = ''; keyboardPick = false; feed.scrollTop = list.scrollTop = 0; paint(); }
      function schedule() {
        if (queued) return;
        queued = true;
        Promise.resolve().then(function () { queued = false; if (alive) paint(); });
      }
      input.addEventListener('input',function () { cancelAccountAction(true); selected=''; keyboardPick=false; feed.scrollTop=list.scrollTop=0; paint(); });
      input.addEventListener('focus',schedule);
      input.addEventListener('blur',function () { keyboardPick=false; schedule(); });
      list.addEventListener('keydown',function (e) {
        if (e.key!=='Escape') return;
        var disclosure = e.target.closest('details[open]');
        if (!disclosure) return;
        e.preventDefault(); e.stopPropagation(); cancelAccountAction(false);
        disclosure.open=false; disclosure.querySelector('summary').focus();
      });
      input.addEventListener('keydown',function (e) {
        if (e.isComposing || !['ArrowUp','ArrowDown','Enter','Escape'].includes(e.key)) return;
        if (e.key==='Escape' && !input.value) return;
        e.stopPropagation(); e.preventDefault();
        if (e.key==='Escape') { cancelAccountAction(true); reset(); return; }
        var cards = visibleCards(); if (!cards.length) return;
        var i = cards.findIndex(function (c) {return c.dataset.uid===selected;});
        if (e.key==='Enter') {
          if (e.repeat || i<0) return;
          var target = cards[i].querySelector('.wbs-acc-switch');
          if (!target || target.disabled || state.accountStale || target.style.display==='none' || target.closest('[inert]')) target=cards[i].querySelector('.wbs-account-detail summary');
          target.focus(); return;
        }
        cancelAccountAction(true);
        i = (i + (e.key==='ArrowDown'?1:-1) + cards.length)%cards.length;
        keyboardPick=true; selected=cards[i].dataset.uid;
        cards.forEach(function (c) {c.classList.toggle('wd-picked',c===cards[i]);});
        cards[i].scrollIntoView?.({block:'nearest'});
      });
      panel.addEventListener('click',function (e) {
        var btn = e.target.closest('[data-hub]'); if (!btn) return;
        var action = btn.dataset.hub;
        if (action.indexOf('day:')===0) { pickedDay=action.slice(4); paint(); return; }
        if (action==='usage') { if (!state.accountStale && !state.mask) onUsageBoard(); return; }
        if (action==='verify') { if (identityView().kind==='unknown') checkIdentity(true); return; }
        if (action==='clear') { reset(); input.focus(); return; }
        if (action==='manage') { setQuickView(false); switchTab('account'); reset(); input.focus(); }
        if (action==='credits') { pickedDay=''; switchTab('credits'); tabBar.querySelector('[data-tab="credits"]').focus(); }
      });
      paint();
      return {paint:paint,reset:reset,schedule:schedule,preferences:preferences};
    }
