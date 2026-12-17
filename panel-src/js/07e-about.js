    var updateCheckSerial = 0, updateBusy = false, manualCheckPending = false;
    function buildAboutPane() {
      if (!aboutPane) return;
      aboutPane.dataset.built = '1';
      var repo = 'https://github.com/LAXlerbo/WorkDaddy';
      var runtime = WBS_VERSION && WBS_VERSION.indexOf('__WBS_') !== 0 ? WBS_VERSION : '';
      var arrow = shellIcon('M6 18 18 6M6 6h12v12',14);
      aboutPane.innerHTML = '<div class="wd-system">' +
        '<header class="wd-product"><img src="' + WBS_AVATAR_LOGO + '" alt="" width="42" height="42">' +
        '<div><strong id="wbs-about-name" data-wbs-i18n-skip>' + esc(WBS_BRAND) + '</strong> <span id="wbs-about-ver"></span>' +
        '<small id="wbs-about-badge">本机回环 CDP 注入 · 不改官方安装包</small></div></header>' +
        '<section id="wbs-version-card"><div class="wd-system-row"><h3>版本与更新</h3>' +
        '<button type="button" class="wd-system-action" id="wbs-check-update">检查更新</button></div>' +
        '<div class="wd-version"><span>修改版版本</span><b id="wbs-self-ver">—</b></div>' +
        '<div class="wd-version"><span>上游基线</span><b id="wbs-upstream-ver">—</b></div>' +
        '<div id="wbs-ver-status" role="status">正在检查更新…</div><div id="wbs-upstream-tip" style="display:none"></div>' +
        '<div id="wd-plugin-update" style="display:none"><b id="wbs-update-title"></b>' +
        '<div class="wbs-update-notes" id="wbs-update-notes" tabindex="0" data-wbs-i18n-skip></div>' +
        '<button class="wd-system-action" id="wbs-update-btn" type="button">立即更新</button>' +
        '<div id="wbs-update-progress" style="display:none" role="status"></div>' +
        '<div id="wbs-update-bar" style="display:none" aria-hidden="true"><i id="wbs-update-bar-fill"></i></div></div></section>' +
        '<div class="wd-system-row"><h3 id="wd-language">语言</h3>' +
        '<div class="wbs-lang-seg wd-look-sources" role="group" aria-labelledby="wd-language" data-wbs-i18n-skip>' +
        '<button type="button" data-wbs-lang="zh">中文</button>' +
        '<button type="button" data-wbs-lang="en">English</button></div></div>' +
        '<section id="wbs-telemetry-card"><div class="wd-system-row"><label for="wbs-telemetry-switch"><b>发送错误诊断</b>' +
        '<small>仅发送脱敏错误信息。匿名安装量与日活统计不受此开关影响。</small></label>' +
        '<label class="wbs-switch"><input disabled type="checkbox" id="wbs-telemetry-switch" aria-describedby="wbs-telemetry-status"><span class="wbs-switch-slider"></span></label></div>' +
        '<div class="wd-system-message"><span id="wbs-telemetry-status" role="status"></span><button type="button" class="wd-look-retry" hidden>重新读取</button></div>' +
        '<details><summary>统计哪些数据？</summary><small>匿名统计包括随机安装标识、系统、架构、版本、客户端类型及出口国家。不包含账号、会话内容、Token 或 API Key。</small></details></section>' +
        '<section id="wbs-monitor-log-card"' + (hiddenToolsUnlocked ? '' : ' style="display:none"') + '><h3>会话监听日志</h3><small>仅保存在当前页面内存</small>' +
        '<div class="wbs-monitor-log-inline" id="wbs-monitor-log-inline"><div class="wbs-monitor-log-session-list" aria-label="进行中的会话"></div>' +
        '<div class="wbs-monitor-log-list" role="log" aria-live="polite">暂无进行中的会话</div></div></section>' +
        '<footer><a id="wbs-about-repo" href="' + repo + '" target="_blank" rel="noopener">GitHub ' + arrow + '</a>' +
        '<a id="wbs-about-issues" href="' + repo + '/issues" target="_blank" rel="noopener">问题反馈 ' + arrow + '</a>' +
        '<span id="wd-license"></span></footer></div>';
      var ver = aboutPane.querySelector('#wbs-about-ver');
      if (runtime) ver.textContent = 'v' + runtime;
      aboutPane.querySelector('#wbs-check-update').onclick = function () { checkForUpdate(true); };
      api('/api/about').then(function (d) {
        if (!d || !d.ok || !alive) return;
        if (d.name) aboutPane.querySelector('#wbs-about-name').textContent = d.name;
        if (d.principle) aboutPane.querySelector('#wbs-about-badge').textContent = d.principle;
        if (!runtime && d.version) ver.textContent = 'v' + d.version;
        if (d.license) aboutPane.querySelector('#wd-license').textContent = d.license;
        if (/^https:\/\//i.test(d.repository || '')) {
          aboutPane.querySelector('#wbs-about-repo').href = d.repository;
          aboutPane.querySelector('#wbs-about-issues').href = d.repository.replace(/\/$/, '') + '/issues';
        }
        // A slower local response must not erase a newer remote comparison.
        var self = aboutPane.querySelector('#wbs-self-ver'), up = aboutPane.querySelector('#wbs-upstream-ver');
        if (self.textContent === '—' && (d.selfVersion || d.version)) self.textContent = 'v' + (d.selfVersion || d.version);
        if (up.textContent === '—' && d.upstreamVersion) up.textContent = 'v' + d.upstreamVersion;
        applyI18n(aboutPane);
      }).catch(function () {});
      aboutPane.querySelectorAll('[data-wbs-lang]').forEach(function (btn) {
        var active = btn.dataset.wbsLang === WBS_LANGUAGE;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
        btn.onclick = function () {
          if (btn.dataset.wbsLang === WBS_LANGUAGE) return;
          setLanguage(btn.dataset.wbsLang);
          toast('语言设置已更新', false, root);
        };
      });
      wireTelemetrySettings();
      acRenderMonitorLogModal();
      applyI18n(aboutPane);
      checkForUpdate(false);
    }

    function wireTelemetrySettings() {
      var card = aboutPane.querySelector('#wbs-telemetry-card');
      var toggle = card.querySelector('input'), retry = card.querySelector('button');
      var status = card.querySelector('[role="status"]'), confirmed = null;
      function feedback(text, retryable) {
        status.textContent = text;
        retry.hidden = !retryable;
        status.parentNode.hidden = !text;
        applyI18n(card);
      }
      function request(save) {
        var next = toggle.checked;
        toggle.disabled = true;
        feedback(save ? '保存中…' : '正在读取设置…', false);
        var opts = save ? { method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({enabled:next}) } : {};
        return api('/api/telemetry-settings', opts).then(function (data) {
          if (!alive) return;
          if (typeof data.enabled !== 'boolean') throw Error('Missing setting');
          confirmed = data.enabled;
          WBS_DIAGNOSTICS_ENABLED = confirmed;
          toggle.checked = confirmed;
          toggle.disabled = data.managed === false;
          toggle.parentNode.hidden = false;
          feedback(toggle.disabled ? '由环境变量控制' : save && next !== confirmed ? '设置未确认' : '', false);
          if (confirmed) usageActivity.notify();
        }).catch(function () {
          if (!alive) return;
          toggle.checked = confirmed === true;
          toggle.disabled = confirmed === null;
          toggle.parentNode.hidden = confirmed === null;
          feedback(save ? '保存失败，已恢复上次的设置。' : '无法读取当前设置，请重新读取。', true);
        });
      }
      toggle.parentNode.hidden = true;
      retry.onclick = function () { request(false); };
      toggle.onchange = function () { request(true); };
      request(false);
    }

    function checkForUpdate(manual) {
      if (updateBusy || (manualCheckPending && !manual)) return;
      var serial = ++updateCheckSerial;
      manualCheckPending = !!manual;
      var check = aboutPane.querySelector('#wbs-check-update'), status = aboutPane.querySelector('#wbs-ver-status');
      function current() { return alive && serial === updateCheckSerial; }
      function finish(message, failed) {
        manualCheckPending = false;
        if (check) { check.disabled = false; check.textContent = '检查更新'; }
        if (status) {
          status.textContent = message;
          status.classList.toggle('is-error', !!failed);
          applyI18n(aboutPane);
        }
      }
      if (check && manual) { check.disabled = true; check.textContent = '正在检查…'; }
      if (status) { status.textContent = '正在检查更新…'; status.classList.remove('is-error'); }
      var timer = setTimeout(function () {
        if (!current()) return;
        finish('检查超时（网络较慢），可稍后重试', true);
      }, 20000);
      return api('/api/update-check?force=1').then(function (d) {
        clearTimeout(timer);
        if (!current()) return;
        var tab = root.querySelector('.wbs-tab[data-tab="about"]');
        if (tab && (d.hasUpdate || d.upstreamHasUpdate || d.latest && !d.apiError)) tab.classList.toggle('wbs-tab-dot', !!(d.hasUpdate || d.upstreamHasUpdate));
        if (!status) return;
        var card = aboutPane.querySelector('#wd-plugin-update'), tip = aboutPane.querySelector('#wbs-upstream-tip');
        var up = aboutPane.querySelector('#wbs-upstream-ver');
        if (d.current) aboutPane.querySelector('#wbs-self-ver').textContent = 'v' + d.current;
        if (d.upstreamVersion) up.textContent = 'v' + d.upstreamVersion;
        if (d.upstreamHasUpdate && d.upstreamLatest) up.textContent = (d.upstreamVersion ? 'v' + d.upstreamVersion + ' → ' : '') + 'v' + d.upstreamLatest;
        tip.textContent = '';
        function notice(text, url, label) {
          var line = document.createElement('div');
          line.textContent = text;
          if (/^https:\/\//i.test(url || '')) {
            var link = document.createElement('a');
            link.href = url; link.target = '_blank'; link.rel = 'noopener'; link.textContent = label;
            line.appendChild(link);
          }
          tip.appendChild(line);
        }
        if (d.upstreamHasUpdate) notice('上游安装包会覆盖当前修改版，不会自动安装。', d.upstreamReleaseUrl, '查看上游发布页');
        if (d.hasUpdate && !d.installable) notice('此版本暂不支持一键更新。', d.releaseUrl, '去发布页手动下载');
        tip.style.display = tip.childElementCount ? '' : 'none';
        card.style.display = d.hasUpdate && d.installable && d.latest ? '' : 'none';
        if (card.style.display !== 'none') {
          aboutPane.querySelector('#wbs-update-title').textContent = '发现新版本 v' + d.latest;
          var notes = String(d.notes || '').split('\n').map(function (l) {
            return l.trim().replace(/^[-*+]\s*/, '').replace(/^#+\s*/, '').replace(/\*\*/g, '').replace(/`/g, '');
          }).filter(function (l) {
            return l && !/^SHA-?256\b/i.test(l) && !/^[a-f0-9]{64}\s/i.test(l) && !/^https?:\/\//i.test(l) && !/full changelog/i.test(l);
          });
          aboutPane.querySelector('#wbs-update-notes').textContent = notes.join('\n');
          aboutPane.querySelector('#wbs-update-btn').onclick = startUpdate;
        }
        if (d.hasUpdate && d.latest) finish(d.installable ? '' : '发现新版本 v' + d.latest);
        else if (d.selfReleaseMissing) finish('修改版还没有发布版本。');
        else if (!d.latest || (d.apiError && d.checkedVia !== 'html')) finish('检查更新失败' + (d.apiError ? '：' + d.apiError : ''), true);
        else if (d.upstreamHasUpdate) finish('修改版已是最新，上游有可用更新。');
        else finish(d.checkedVia === 'html' ? '已是最新版本（通过发布页核对）' : '已是最新版本');
      }).catch(function () {
        clearTimeout(timer);
        if (current()) finish('检查更新失败：无法连接本地服务', true);
      });
    }
