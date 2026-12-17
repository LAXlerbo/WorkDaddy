    // Saved policy and the running sleep inhibitor are separate facts.
    var sleepMode = 'allow', sleepUntilDoneCheck = null, sleepSessionCache = Object.create(null);
    var sleepState = { value: null, serial: 0, writing: false, stale: false, failed: false };
    var sleepChoices = [
      ['allow','跟随系统','按系统设置在空闲时休眠。','M20 14A9 9 0 0 1 10 4a8.6 8.6 0 1 0 10 10Z'],
      ['keep','持续唤醒','持续阻止自动休眠，直到你切换模式。','M9 16h6M5 3h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM12 16v5M8 21h8'],
      ['until-done','唤醒至会话结束','仅在有会话运行时可选。全部结束后恢复系统设置。','M21 11a9 9 0 1 0-9 10M12 7v5l3 1m0 5 2 2 5-6']
    ];
    function buildPcPane() {
      pcPane.dataset.built = '1';
      pcPane.innerHTML = '<div class="wd-system">' +
        '<header class="wd-power">' + panelScenery() + '<div><h3>电脑休眠</h3><strong role="status" id="wd-power-state"></strong></div></header>' +
        '<div class="wd-system-message"><span role="status" id="wd-power-note"></span><button type="button" class="wd-look-retry" hidden>重试</button></div>' +
        '<div role="radiogroup" aria-label="电脑休眠" id="wbs-sleep-modes">' + sleepChoices.map(function (item) {
          return '<label class="wd-power-choice">' + shellIcon(item[3],19) + '<span><b>' + item[1] + '</b><small>' + item[2] + '</small></span>' +
            '<input type="radio" name="wbs-sleep-mode" value="' + item[0] + '"></label>';
        }).join('') + '</div>' +
        '<div class="wd-system-row" id="wbs-display-sleep-row"><label for="wbs-display-switch"><b>允许显示器休眠</b><small id="wd-display-note"></small></label>' +
        '<label class="wbs-switch"><input id="wbs-display-switch" type="checkbox"><span class="wbs-switch-slider"></span></label></div></div>';
      pcPane.addEventListener('change', function (event) {
        var input = event.target, current = sleepState.value;
        if (!current || sleepState.writing || sleepState.stale) return;
        if (input.name === 'wbs-sleep-mode' && input.checked) {
          if (input.value === 'until-done' && !isAnySessionBusy()) {
            renderSleepState();
            pcPane.querySelector('input:checked').focus();
            toast('当前没有进行中的会话，休眠设置未更改。', true, root);
            return;
          }
          postSleepMode(input.value, current.displaySleep);
        } else if (input.id === 'wbs-display-switch' && current.mode !== 'allow') {
          postSleepMode(current.mode, input.checked);
        }
      });
      pcPane.querySelector('button').onclick = function () {
        var d = sleepState.value;
        if (!sleepState.stale && d && sleepMismatch(d)) postSleepMode(d.mode, d.displaySleep);
        else syncSleepState();
      };
      renderSleepState();
    }
    function sleepMismatch(d) {
      return typeof d.active === 'boolean' && d.active !== (d.mode !== 'allow');
    }
    function renderSleepState() {
      var d = sleepState.value, stale = sleepState.stale, writing = sleepState.writing;
      var known = d && !stale && typeof d.active === 'boolean';
      var enabled = d && d.mode !== 'allow', mismatch = known && sleepMismatch(d);
      var text = !d && !stale ? '正在读取设置…' : !known ? '运行状态未知' : mismatch ? '策略未生效' :
        !enabled ? '由系统管理' : d.mode === 'keep' ? '正在保持唤醒' : '等待会话结束';
      var dot = root.querySelector('#wbs-fab-sleep-light');
      if (dot) {
        dot.classList.toggle('sleep-on', !!(known && d.active && d.mode !== 'until-done'));
        dot.classList.toggle('sleep-until-done', !!(known && d.active && d.mode === 'until-done'));
        dot.title = text + (known && d.active ? (d.displaySleep ? '，显示器可单独休眠' : d.antiLock ? '，已防锁屏' : '') : '');
        applyI18n(dot);
      }
      if (!pcPane || !pcPane.dataset.built) return;
      var note = writing ? '保存中…' : stale ? '无法读取当前设置，请重新读取。' :
        mismatch ? '后台运行状态与所选策略不一致。' : sleepState.failed ? '保存失败，已恢复上次的设置。' :
        d && !known ? '暂时无法确认策略是否生效。' : '';
      var retry = pcPane.querySelector('button');
      retry.hidden = writing || !(stale || mismatch || (d && !known));
      retry.textContent = !stale && mismatch ? '重新应用' : '重新读取';
      pcPane.querySelector('#wd-power-state').textContent = text;
      pcPane.querySelector('#wd-power-note').textContent = note;
      pcPane.querySelector('.wd-system-message').hidden = !note;
      pcPane.querySelector('.wd-system').setAttribute('aria-busy', String(writing));
      pcPane.querySelectorAll('input').forEach(function (input) {
        var display = input.type === 'checkbox';
        input.disabled = !d || stale || writing || (display && !enabled);
        input.checked = !!d && (display ? d.displaySleep : d.mode === input.value);
      });
      pcPane.querySelector('#wd-display-note').textContent = !enabled ? '仅在保持唤醒时可设置。' :
        d.displaySleep ? '电脑保持运行，显示器可关闭，系统仍可能锁屏。' : '请求保持屏幕常亮，实际行为取决于系统设置。';
      applyI18n(pcPane);
    }
    function postSleepMode(mode, displaySleep, automatic) {
      if (sleepState.writing) return;
      var focused = pcPane && pcPane.contains(document.activeElement) ? document.activeElement : null;
      sleepState.serial++;
      sleepState.writing = true;
      sleepState.failed = false;
      renderSleepState();
      return api('/api/sleep-mode', {
        method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({ mode:mode, displaySleep:!!displaySleep })
      }).then(function (d) {
        if (d.mode !== mode || d.displaySleep !== !!displaySleep) throw Error('设置未确认');
        sleepState.value = d;
        sleepMode = mode;
        if (mode === 'until-done') startUntilDoneCheck(); else stopUntilDoneCheck();
        if (automatic) toast('所有进行中的会话已完成，已自动恢复「允许电脑休眠」', false, root);
      }).catch(function (e) {
        sleepState.failed = true;
        toast('设置失败: ' + (e.message || e), true, root);
      }).then(function () {
        sleepState.writing = false;
        renderSleepState();
        if (focused && document.activeElement === document.body && pcPane.classList.contains('active')) {
          var target = focused.type === 'checkbox' && !focused.disabled ? focused : pcPane.querySelector('input:checked');
          if (target) target.focus();
        }
        return syncSleepState();
      });
    }
    function syncSleepState() {
      if (sleepState.writing) return;
      var serial = ++sleepState.serial;
      return api('/api/sleep-mode').then(function (d) {
        if (serial !== sleepState.serial || !alive) return;
        if (!d || !sleepChoices.some(function (item) { return d.mode === item[0]; })) throw Error('Invalid sleep mode');
        sleepState.stale = false;
        sleepState.value = d;
        sleepMode = d.mode;
        if (d.mode === 'until-done') startUntilDoneCheck(); else stopUntilDoneCheck();
        renderSleepState();
      }).catch(function () {
        if (serial !== sleepState.serial || !alive) return;
        sleepState.stale = true;
        renderSleepState();
      });
    }
