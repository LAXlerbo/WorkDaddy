    function updateLogTimestamp() {
      var d = new Date();
      var pad = function (n) { return String(n).padStart(2, '0'); };
      return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    }
    function appendUpdateLog(prog, message) {
      if (!prog || !message) return;
      var text = String(message);
      if (prog._wbsLastLog === text) return;
      prog._wbsLastLog = text;
      prog.style.display = '';
      var line = document.createElement('div');
      line.className = 'wbs-update-log-line';
      line.textContent = updateLogTimestamp() + ' ' + text;
      prog.appendChild(line);
      while (prog.childNodes.length > 80) prog.removeChild(prog.firstChild);
      prog.scrollTop = prog.scrollHeight;
    }
    function formatDownloadRate(rate) {
      var n = Number(rate) || 0;
      if (n < 1024) return Math.round(n) + ' B/s';
      if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB/s';
      return (n / (1024 * 1024)).toFixed(1) + ' MB/s';
    }
    function formatDownloadEta(seconds) {
      if (seconds === null || typeof seconds === 'undefined' || !isFinite(Number(seconds))) return '剩余时间计算中';
      var s = Math.max(0, Math.round(Number(seconds)));
      if (s < 60) return '预计剩余 ' + s + ' 秒';
      var m = Math.floor(s / 60);
      var rem = s % 60;
      return '预计剩余 ' + m + ' 分 ' + rem + ' 秒';
    }
    function formatDownloadTransfer(status) {
      var rate = Number(status && status.downloadRate) || 0;
      var eta = status && status.etaSeconds;
      var parts = [];
      // 初始请求尚未收到数据时不要展示“0 B/s · 剩余时间计算中”。
      if (rate > 0) {
        parts.push(formatDownloadRate(rate));
        parts.push(formatDownloadEta(eta));
      } else if (eta !== null && typeof eta !== 'undefined' && isFinite(Number(eta))) {
        parts.push(formatDownloadEta(eta));
      }
      return parts.length ? ' · ' + parts.join(' · ') : '';
    }
    function formatUpdateFailure(value, fallback) {
      var payload = value && value.payload ? value.payload : (value && typeof value === 'object' ? value : null);
      var detail = payload && (payload.error || payload.message) || (value && value.message) || fallback || '未知错误';
      var stage = payload && payload.status;
      var stageNames = { checking: '检查', downloading: '下载', verifying: '校验', installing: '安装', rebooting: '重启' };
      var text = '更新失败' + (stage ? '（阶段：' + (stageNames[stage] || stage) + '）' : '') + '：' + detail;
      if (payload && payload.attemptId) text += '；尝试 ID：' + payload.attemptId;
      if (payload && payload.applyLog) text += '；安装日志：' + payload.applyLog;
      if (payload && payload.debugLog) text += '；诊断日志：' + payload.debugLog;
      return text;
    }

    // Windows 打开可见安装向导；macOS 等待目标版本的服务就绪。
    function startUpdate() {
      var btn = aboutPane.querySelector('#wbs-update-btn');
      var prog = aboutPane.querySelector('#wbs-update-progress');
      var card = aboutPane.querySelector('#wd-plugin-update');
      if (!btn || !card || updateBusy) return;
      updateBusy = true;
      updateCheckSerial++;
      manualCheckPending = false;
      var check = aboutPane.querySelector('#wbs-check-update');
      check.disabled = true;
      check.textContent = '检查更新';
      aboutPane.querySelector('#wbs-ver-status').textContent = '';
      btn.disabled = true;
      btn.textContent = '下载中…';
      if (prog) { prog.innerHTML = ''; prog._wbsLastLog = ''; appendUpdateLog(prog, '正在准备更新…'); }
      var target = btn.dataset.target;
      api('/api/update-download?target=' + encodeURIComponent(target), { method: 'POST' }).then(function (d) {
        if (!d.ok) throw new Error(d.error || '下载失败');
        return pollUpdateProgress(prog, btn, card, target);
      }).catch(function (e) {
        if (btn) { btn.disabled = false; btn.textContent = '重试更新'; }
        var failure = formatUpdateFailure(e, '更新失败');
        if (prog) appendUpdateLog(prog, failure);
        try { toast(failure, true, root); } catch (_) {}
      }).finally(function () {
        updateBusy = false;
        check.disabled = false;
      });
    }

    // 轮询 /api/update-status 直到下载完成 → 触发 apply → daemon 自我退出进入「重启等待」。
    // 重启期间 /api/update-status 会连接失败（daemon 已退出换文件）——这属于"正常重启"而非失败，
    // 继续重试直到新 daemon 起来并报告新版本号，才算完成。全程用分阶段文案反馈，不再一句「即将重启」了事。
    // 重启等待阶段的分阶段预估进度（替换/启动真实耗时不透明，按安装向导惯例分步推进，
    // 让用户看到进度而非一句「30~60 秒」干等；新 daemon 真正就绪后以实际版本收尾）
    var REBOOT_STEPS = [
      { t: 0,     pct: 12, text: '停止旧服务…' },
      { t: 3000,  pct: 30, text: '写入新文件…' },
      { t: 9000,  pct: 55, text: '启动新版本…' },
      { t: 16000, pct: 80, text: '连接新服务…' },
      { t: 26000, pct: 95, text: '即将完成…' },
    ];
    function pollUpdateProgress(prog, btn, card, target) {
      return new Promise(function (resolve, reject) {
        var pending = false, finished = false, disconnected = 0;
        var rebootStartedAt = 0, installerAttempt = null;
        function finish(error) {
          if (finished) return;
          finished = true;
          clearInterval(timer);
          if (error) reject(error);
          else resolve(true);
        }
        var rebooting = false;
        var rebootElapsed = 0;
        var applyStarted = false;
        var bar = card ? card.querySelector('#wbs-update-bar') : null;
        var barFill = bar ? bar.querySelector('#wbs-update-bar-fill') : null;
        function renderRebootUi() {
          var text = '正在重启…';
          var pct = 95;
          for (var i = 0; i < REBOOT_STEPS.length; i++) {
            if (rebootElapsed >= REBOOT_STEPS[i].t) { text = REBOOT_STEPS[i].text; pct = REBOOT_STEPS[i].pct; }
          }
          if (rebootElapsed > 45000) { text = '启动较慢，请稍候…'; pct = 99; }
          appendUpdateLog(prog, text);
          if (bar) bar.style.display = '';
          if (barFill) barFill.style.width = pct + '%';
        }
        var timer = setInterval(function () {
          if (rebooting) {
            rebootElapsed = Date.now() - rebootStartedAt;
            if (rebootElapsed >= 120000) {
              finish(new Error('新版本服务在 120 秒内未恢复，请检查当前版本'));
              return;
            }
            renderRebootUi();
          }
          if (pending || finished) return;
          pending = true;
          api('/api/update-status').then(function (s) {
            if (finished) return;
            if (!s) throw new Error('status-empty');
            disconnected = 0;
            if ((rebooting || installerAttempt) && s.version === target) {
              if (barFill) barFill.style.width = '100%';
              appendUpdateLog(prog, '已升级到 v' + target + '，更新完成');
              btn.textContent = '已完成';
              return finish();
            }
            if (s.recovery || s.status === 'error') {
              var failed = new Error(s.recovery ? s.recovery.message : formatUpdateFailure(s, '安装未完成'));
              failed.payload = s.recovery ? Object.assign({}, s, { error: s.recovery.message }) : s;
              return finish(failed);
            }
            if (rebooting) return;
            if (installerAttempt) {
              if (s.attemptId === installerAttempt && s.status === 'installer-opened') return;
              appendUpdateLog(prog, '安装程序已关闭，请检查当前版本。');
              btn.disabled = false;
              btn.textContent = '重试更新';
              return finish();
            }
            if (s.status === 'checking') return;
            if (s.latest !== target || (s.status === 'idle' && !s.downloaded)) {
              return finish(new Error('安装目标已变化或不可用，请重新检查更新'));
            }
            var st = s.status;
            if (st === 'downloading' || st === 'verifying') {
              var transfer = '';
              if (st === 'downloading') {
                transfer = (s.downloadVia ? ' · ' + s.downloadVia : '') + formatDownloadTransfer(s);
              }
              appendUpdateLog(prog, (s.message || '正在下载…') + (s.progress ? ' ' + s.progress + '%' : '') + transfer);
            } else if (st === 'idle' && s.downloaded && !applyStarted) {
              applyStarted = true;
              var windows = WBS_PLATFORM === 'win32';
              appendUpdateLog(prog, windows ? '正在打开已校验的安装程序…' : '下载完成，准备安装…');
              btn.textContent = windows ? '正在打开…' : '安装中…';
              if (bar) bar.style.display = '';
              if (barFill) barFill.style.width = '100%';
              return api('/api/update-apply?target=' + encodeURIComponent(target), { method: 'POST' }).then(function (r) {
                if (!r || !r.ok || (windows && (!r.opened || !r.attemptId))) {
                  var error = new Error('启动安装失败');
                  error.payload = r;
                  return finish(error);
                }
                if (!windows) return enterRebootWait();
                installerAttempt = r.attemptId;
                btn.textContent = '安装程序已打开';
                appendUpdateLog(prog, '请按安装向导提示完成安装。');
              }).catch(function (e) {
                if (!windows && /ECONNREFUSED|Failed to fetch|NetworkError|load failed/i.test(String(e))) return enterRebootWait();
                finish(e);
              });
            } else if (st === 'installer-opened' || st === 'installing') {
              finish(new Error('已有安装操作进行中，请稍后检查版本'));
            }
          }).catch(function () {
            if (rebooting || finished) return;
            if (++disconnected >= 3) finish(new Error('无法连接更新服务，请重新检查版本'));
          }).finally(function () { pending = false; });

          function enterRebootWait() {
            if (rebooting) return;
            rebooting = true;
            rebootStartedAt = Date.now();
            rebootElapsed = 0;
            renderRebootUi();
            if (btn) btn.textContent = '重启中…';
          }
        }, 1000);
      });
    }
