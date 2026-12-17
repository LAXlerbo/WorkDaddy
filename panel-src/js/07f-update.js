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

    // 点击「立即更新」：后台下载并校验。Windows 下载完成后由用户明确打开
    // 可见 Setup.exe；macOS 继续沿用原有自动安装与重启流程。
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
      api('/api/update-download', { method: 'POST' }).then(function (d) {
        if (!d.ok) throw new Error(d.error || '下载失败');
        return pollUpdateProgress(prog, btn, card);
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

    function openWindowsInstaller(prog, btn) {
      if (!btn) return;
      btn.disabled = true;
      btn.textContent = '正在打开…';
      appendUpdateLog(prog, '正在打开已校验的安装程序…');
      api('/api/update-apply', { method: 'POST' }).then(function (result) {
        if (!result || !result.ok || !result.opened) {
          var rejected = new Error(formatUpdateFailure(result, '无法打开安装程序'));
          rejected.payload = result;
          throw rejected;
        }
        btn.textContent = '安装程序已打开';
        appendUpdateLog(prog, '安装程序已打开，请按提示退出 WorkBuddy 并完成安装。');
      }).catch(function (error) {
        btn.disabled = false;
        btn.textContent = '打开安装程序';
        var failure = formatUpdateFailure(error, '无法打开安装程序');
        appendUpdateLog(prog, failure);
        try { toast(failure, true, root); } catch (_) {}
      });
    }

    function showWindowsInstallerReady(prog, btn, card, timer) {
      if (timer) clearInterval(timer);
      appendUpdateLog(prog, '即将打开安装包…');
      var bar = card ? card.querySelector('#wbs-update-bar') : null;
      var barFill = bar ? bar.querySelector('#wbs-update-bar-fill') : null;
      if (bar) bar.style.display = '';
      if (barFill) barFill.style.width = '100%';
      if (btn) {
        btn.disabled = false;
        btn.textContent = '打开安装程序';
        btn.onclick = function () { openWindowsInstaller(prog, btn); };
      }
    }

    function openWindowsInstallerAfterDownload(prog, btn, card, timer, resolve, reject) {
      showWindowsInstallerReady(prog, btn, card, timer);
      api('/api/update-apply', { method: 'POST' }).then(function (result) {
        if (!result || !result.ok || !result.opened) {
          var rejected = new Error(formatUpdateFailure(result, '无法打开安装程序'));
          rejected.payload = result;
          throw rejected;
        }
        if (btn) {
          btn.disabled = true;
          btn.textContent = '安装包已打开';
          btn.onclick = null;
        }
        resolve(true);
      }).catch(function (error) {
        var failure = formatUpdateFailure(error, '无法打开安装程序');
        appendUpdateLog(prog, failure);
        try { toast(failure, true, root); } catch (_) {}
        reject(error);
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
    function pollUpdateProgress(prog, btn, card) {
      return new Promise(function (resolve, reject) {
        var rounds = 0;
        var rebooting = false;
        var rebootElapsed = 0;
        var applyStarted = false;
        var lastStatus = null;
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
          rounds++;
          api('/api/update-status').then(function (s) {
            if (!prog) return;
            if (!s) throw new Error('status-empty');
            lastStatus = s;
            if (rebooting) {
              if (rebootElapsed > 120000) {
                clearInterval(timer);
                var timeoutError = new Error('新版本服务在 120 秒内未恢复');
                timeoutError.payload = lastStatus || {};
                reject(timeoutError);
                return;
              }
              // 重启等待阶段：新 daemon 已就绪且有版本 → 完成
              var newVer = s.version;
              if (newVer && (!WBS_VERSION || WBS_VERSION.indexOf('__WBS_') === 0 || newVer !== WBS_VERSION)) {
                clearInterval(timer);
                if (bar) bar.style.display = '';
                if (barFill) barFill.style.width = '100%';
                appendUpdateLog(prog, '已升级到 v' + newVer + '，更新完成');
                if (btn) btn.textContent = '已完成';
                resolve(true);
              } else {
                rebootElapsed += 1000;
                renderRebootUi();
              }
              return;
            }
            var st = s.status;
            if (st === 'downloading' || st === 'verifying') {
              var transfer = '';
              if (st === 'downloading') {
                transfer = formatDownloadTransfer(s);
              }
              appendUpdateLog(prog, (s.message || '正在下载…') + (s.progress ? ' ' + s.progress + '%' : '') + transfer);
            } else if (st === 'installing') {
              // Windows 安装由用户打开的 Setup.exe 接管；兼容旧 daemon 的残留
              // installing 状态时也必须停在安装包入口，不能再次触发自动重启流程。
              if (WBS_PLATFORM === 'win32') {
                if (s.downloaded) {
                  showWindowsInstallerReady(prog, btn, card, timer);
                  resolve(true);
                }
              } else {
                appendUpdateLog(prog, '正在安装新版本…');
                if (btn) btn.textContent = '安装中…';
                fireApply();
              }
            } else if (st === 'error') {
              clearInterval(timer);
              var statusError = new Error(formatUpdateFailure(s, '更新出错'));
              statusError.payload = s;
              reject(statusError);
            } else if (st === 'idle' && s.downloaded) {
              if (WBS_PLATFORM === 'win32') {
                openWindowsInstallerAfterDownload(prog, btn, card, timer, resolve, reject);
              } else {
                appendUpdateLog(prog, '下载完成，准备安装…');
                fireApply();
              }
            } else if (st === 'idle' && s.hasUpdate) {
              appendUpdateLog(prog, s.message || '发现新版本，准备更新…');
            }
          }).catch(function (e) {
            // 连接断开（daemon 已退出替换文件）= 正在重启；稍等片刻再进入等待态
            if (!rebooting && rounds > 2) { appendUpdateLog(prog, '更新服务正在重启…'); enterRebootWait(); return; }
            if (rebooting) { rebootElapsed += 1000; renderRebootUi(); return; }
            clearInterval(timer); reject(new Error(formatUpdateFailure(e, '更新失败')));
          });

          function fireApply() {
            if (rebooting || applyStarted) return;
            applyStarted = true;
            api('/api/update-apply', { method: 'POST' }).then(function (r) {
              if (r && r.ok) { enterRebootWait(); }
              else { clearInterval(timer); reject(new Error(formatUpdateFailure(r, '安装失败'))); }
            }).catch(function (e2) {
              var msg = String((e2 && e2.message) || e2);
              if (/ECONNREFUSED|Failed to fetch|NetworkError|load failed/i.test(msg)) { enterRebootWait(); }
              else { clearInterval(timer); reject(new Error(formatUpdateFailure(e2, '安装失败'))); }
            });
          }

          function enterRebootWait() {
            if (rebooting) return;
            rebooting = true;
            rebootElapsed = 0;
            renderRebootUi();
            if (btn) btn.textContent = '重启中…';
          }
        }, 1000);
      });
    }
