    // Appearance: wallpaper controls depend on takeover; identity and motion do not.
    function appearanceSwitch(id, title, hint) {
      return '<div class="wd-look-row"><label for="' + id + '">' + title + '<small>' + hint + '</small></label>' +
        '<label class="wbs-switch"><input type="checkbox" id="' + id + '" disabled><span class="wbs-switch-slider"></span></label></div>';
    }
    var PANEL_MODE_KEY = 'workdaddy.panel.appearance.' + PROFILE_ID;
    function readPanelMode() {
      try { var value = localStorage.getItem(PANEL_MODE_KEY); return value === 'light' || value === 'dark' ? value : 'auto'; } catch (_) { return 'auto'; }
    }
    function panelModeIsDark(mode) { return mode === 'dark' || (mode === 'auto' && typeof wbsIsDarkTheme === 'function' && wbsIsDarkTheme()); }
    function applyPanelMode(mode) {
      var value = mode === 'light' || mode === 'dark' ? mode : 'auto';
      try { if (value === 'auto') localStorage.removeItem(PANEL_MODE_KEY); else localStorage.setItem(PANEL_MODE_KEY, value); } catch (_) {}
      if (root) {
        root.classList.toggle('wbs-panel-mode-dark', panelModeIsDark(value));
        root.classList.toggle('wbs-panel-mode-light', !panelModeIsDark(value));
        root.setAttribute('data-wbs-panel-mode', value);
      }
      return value;
    }
    function wirePanelMode() {
      var current = applyPanelMode(readPanelMode());
      themePane.querySelectorAll('input[name="wbs-panel-mode"]').forEach(function (input) {
        input.checked = input.value === current;
        input.addEventListener('change', function () { if (input.checked) { applyPanelMode(input.value); themePane.querySelectorAll('input[name="wbs-panel-mode"]').forEach(function (x) { x.checked = x.value === input.value; }); } });
      });
    }
    function appearanceRange(key, title) {
      return '<div class="wd-look-range"><label for="wbs-' + key + '-range">' + title + '</label><output id="wbs-' + key + '-val" for="wbs-' + key + '-range">—</output>' +
        '<input type="range" min="0" max="100" step="1" id="wbs-' + key + '-range" disabled></div>';
    }
    function appearanceBackground() {
      if (CAPS.themeTakeover === false) return '';
      return '<section data-look-view="wall" hidden>' +
        appearanceSwitch('wbs-theme-takeover','毛玻璃主题','关闭后使用客户端原有外观，不影响头像和机器人。') +
        '<div class="wd-look-hint" role="status" id="wd-look-read">正在读取设置…</div>' +
        '<button type="button" class="wd-look-retry" id="wd-look-sync" hidden>重新读取</button>' +
        '<div class="wbs-theme-managed" id="wbs-wallpaper-card" style="display:none">' +
        '<div class="wd-look-editor"><figure><div class="wd-look-scene"><img alt="" hidden><video muted loop playsinline disablepictureinpicture hidden></video><span>壁纸加载中…</span><b hidden>消息预览</b>' +
        '<button type="button" id="wbs-video-play" hidden><svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2L14 8 4 14Z"/></svg></button></div>' +
        '<figcaption data-wbs-i18n-skip></figcaption></figure><div>' + appearanceRange('mask','背景蒙版') + appearanceRange('bg-blur','背景毛玻璃') + '</div></div>' +
        appearanceSwitch('wbs-text-shadow','消息文字阴影','增强壁纸上的消息文字辨识度') +
        '<div class="wd-look-hint" id="wd-look-feedback" role="status"></div><button class="wd-look-retry" id="wd-look-fix" type="button" hidden>重新读取</button>' +
        '<div class="wd-look-sources" role="group" aria-label="壁纸来源"><button type="button" data-src="official" aria-pressed="true">内置壁纸</button>' +
        '<button type="button" data-src="custom" aria-pressed="false">自定义图片</button>' +
        '<button type="button" data-src="video" aria-pressed="false">视频壁纸</button></div>' +
        '<div class="wd-look-hint" role="status" id="wd-look-operation"></div>' +
        '<div data-src-panel="official"><div class="wbs-wallpapers" id="wbs-wallpapers"></div></div>' +
        '<div data-src-panel="custom" hidden><button type="button" id="wbs-bg-upload">点击或拖入图片，上传并应用<small>PNG / JPG / WebP</small></button>' +
        '<input type="file" id="wbs-theme-file" accept="image/png,image/jpeg,image/webp" hidden><div class="wbs-wallpapers" id="wbs-custom-wallpapers"></div></div>' +
        '<div data-src-panel="video" class="wd-look-video" hidden>' +
        '<button type="button" id="wbs-video-upload"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="3"/><path d="M10 9l5 3-5 3Z"/></svg>' +
        '<span><strong>点击或拖入视频</strong><small id="wbs-video-status" role="status">MP4 / WebM · 最大 128 MB</small></span><span class="wd-video-change" hidden>更换</span></button>' +
        '<input type="file" id="wbs-video-file" accept="video/mp4,video/webm,.mp4,.webm" hidden>' +
        '<div class="wd-video-actions"><small id="wd-video-note">先预览，应用后静音循环播放。</small>' +
        '<button type="button" id="wbs-video-remove" title="移除视频" hidden>移除视频</button>' +
        '<button type="button" id="wbs-video-cancel" hidden>取消</button>' +
        '<button type="button" id="wbs-video-apply" hidden>应用视频</button></div></div>' +
        '<button class="wd-look-retry" type="button" id="wd-look-reload" hidden>重新加载壁纸</button></div></section>';
    }
    // A miniature of the account panel. The split sample shows both palettes,
    // independent of the active theme. No user data is used for the preview.
    function panelSample(mode) {
      function scene(tone) {
        return '<svg class="wd-sample-' + tone + '" aria-hidden="true" viewBox="0 0 108 66" fill="currentColor">' +
          '<rect width="108" height="66" rx="6" fill="var(--sample-base)"/>' +
          '<path d="M6 0H25V66H6Q0 66 0 60V6Q0 0 6 0" fill="var(--sample-tint)"/>' +
          '<circle cx="12.5" cy="10" r="4"/><rect x="4" y="20" width="17" height="8" rx="2" opacity=".24"/>' +
          '<path d="M9 24h7m-7 11h7m-7 11h7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>' +
          '<rect x="32" y="8" width="69" height="29" rx="4" fill="var(--sample-tint)"/>' +
          (tone === 'light' ? '<circle cx="78" cy="18" r="5" fill="var(--sample-base)"/>' : '<path d="M80 13a5 5 0 1 0 4 7 6 6 0 0 1-4-7"/>') +
          '<path opacity=".32" d="M38 37 63 21 79 32 94 20 101 25V33Q101 37 97 37Z"/>' +
          '<path opacity=".76" d="M60 37 78 28 85 31 101 24V33Q101 37 97 37Z"/>' +
          '<path d="M34 46h24m-24 10h46" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".48"/>' +
          '<rect x="87" y="43" width="14" height="6" rx="3"/></svg>';
      }
      return '<span class="wd-panel-sample" aria-hidden="true">' + (mode === 'auto' ? scene('light') + scene('dark') : scene(mode)) + '</span>';
    }
    function appearanceModes() {
      var modes = [['off','全部动效','保留装饰动画和加载提示。'],['lite','流畅','关闭装饰动画，减少局部模糊，保留加载提示。'],['turbo','极速','暂停页面动画，包括加载转圈。']];
      return '<section data-look-view="motion" id="wbs-motion-card" hidden>' +
        '<div class="wd-look-setting"><h3 id="wd-panel-title">面板明暗</h3><small id="wd-panel-scope">仅调整 WorkDaddy 面板，不改变客户端主题。</small>' +
        '<div class="wd-look-modes wd-panel-picks" role="radiogroup" aria-labelledby="wd-panel-title" aria-describedby="wd-panel-scope">' +
        [['auto','跟随客户端'],['light','浅色'],['dark','深色']].map(function (mode) {
          return '<label class="wd-look-mode"><input type="radio" name="wbs-panel-mode" value="' + mode[0] + '">' +
            panelSample(mode[0]) + '<span>' + mode[1] + '</span></label>';
        }).join('') + '</div></div>' +
        '<div class="wd-look-setting"><h3 id="wd-motion-title">动效</h3>' +
        '<div class="wd-look-modes" role="radiogroup" aria-labelledby="wd-motion-title">' +
        modes.map(function (mode) {
          return '<label class="wd-look-mode"><input type="radio" name="wbs-motion-mode" value="' + mode[0] + '" aria-describedby="wd-motion-' + mode[0] + '"><span>' + mode[1] + '</span></label>';
        }).join('') + '</div><div class="wd-motion-caption">' + modes.map(function (mode) {
          return '<small id="wd-motion-' + mode[0] + '" data-motion-hint="' + mode[0] + '" hidden>' + mode[2] + '</small>';
        }).join('') + '</div></div></section>';
    }
    function buildThemePane() {
      if (!themePane) return;
      themePane.dataset.built = '1';
      themePane.innerHTML =
        '<div class="wd-enh-nav" role="group" aria-label="主题外观">' +
        (CAPS.themeTakeover === false ? '' : '<button type="button" data-look="wall">壁纸</button>') +
        '<button type="button" data-look="identity">' + (CAPS.nativeComposer ? '悬浮机器人' : '头像与机器人') + '</button>' +
        '<button type="button" data-look="motion">面板与动效</button></div>' + appearanceBackground() +
        '<section data-look-view="identity" hidden><div class="wbs-avatar-card">' +
        '<h3>头像</h3><small>WorkBuddy 跟随当前登录账号，WorkDaddy 使用内置机器人。</small>' +
        '<div class="wbs-avatar-row">' +
        '<label class="wbs-avatar-option" title="跟随 WorkBuddy 当前账号头像"><input type="radio" name="wbs-avatar-preset" value="workbuddy"><img data-avatar-image="workbuddy" alt="" referrerpolicy="no-referrer"><span>WorkBuddy</span></label>' +
        '<label class="wbs-avatar-option" title="WorkDaddy"><input type="radio" name="wbs-avatar-preset" value="workdaddy"><img data-avatar-image="workdaddy" alt="WorkDaddy"><span>WorkDaddy</span></label>' +
        '<div class="wbs-avatar-custom-list" id="wbs-avatar-custom-list"></div>' +
        '<button class="wbs-avatar-add" id="wbs-avatar-upload" type="button" title="添加头像" aria-label="添加头像"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>' +
        '<input type="file" id="wbs-avatar-file" accept="image/png,image/jpeg,image/webp" style="display:none">' +
        '</div>' +
        '</div>' +
        '<div class="wbs-fab-settings"><h3>悬浮机器人</h3>' +
        '<div class="wd-bot-samples" data-wbs-i18n-skip data-wbs-robot-style="' + fabAppearance.get() + '">' + robotSamples() + '</div>' +
        '<div class="wbs-theme-seg wbs-robot-seg" role="radiogroup" aria-label="机器人外观">' +
        '<label class="wbs-theme-opt wbs-robot-option" title="跟随发送按钮的主题色"><input type="radio" name="wbs-robot-style" value="theme"><span>主题色</span></label>' +
        '<label class="wbs-theme-opt wbs-robot-option" title="白底黑眼"><input type="radio" name="wbs-robot-style" value="white"><span>白色</span></label>' +
        '<label class="wbs-theme-opt wbs-robot-option" title="黑底白眼"><input type="radio" name="wbs-robot-style" value="black"><span>黑色</span></label>' +
        '<label class="wbs-theme-opt wbs-robot-option" title="毛玻璃底与镂空眼睛"><input type="radio" name="wbs-robot-style" value="glass"><span>毛玻璃</span></label>' +
        '</div>' +
        appearanceSwitch('wbs-fab-auto-dock','自动贴边','闲置 5 秒后收起，鼠标靠近即展开') + '</div></section>' +
        appearanceModes();
      if (CAPS.nativeComposer) {
        // CodeBuddy：官方不提供可替换头像，悬浮球也只有原生黑白两档 ⇒ 相关控件留着点了不生效。
        var avatarCard = themePane.querySelector('.wbs-avatar-card');
        if (avatarCard) avatarCard.style.display = 'none';
        Array.prototype.forEach.call(themePane.querySelectorAll('.wbs-robot-option'), function (opt) {
          var input = opt.querySelector('input');
          var value = input && input.value;
          if (value === 'theme' || value === 'glass') opt.style.display = 'none';
        });
      }
      wireThemePane();
      applyAvatar();
    }
    function wireThemePane() {
      function showView(key) {
        resetAppearanceDelete();
        themePane.querySelectorAll('[data-look]').forEach(function (el) { el.setAttribute('aria-pressed', String(el.dataset.look === key)); });
        themePane.querySelectorAll('[data-look-view]').forEach(function (el) { el.hidden = el.dataset.lookView !== key; });
      }
      themePane.querySelectorAll('[data-look]').forEach(function (el) {
        el.addEventListener('click', function () { showView(el.dataset.look); });
      });
      showView(themePane.querySelector('[data-look]').dataset.look);
      wirePanelMode();
      if (CAPS.themeTakeover !== false) wireWallpaperEditor();
      var motionRadios = themePane.querySelectorAll('input[name="wbs-motion-mode"]');
      if (motionRadios.length) {
        var motionCur = readPerfMode();
        var showMotionHint = function (value) {
          themePane.querySelectorAll('[data-motion-hint]').forEach(function (hint) {
            hint.hidden = hint.dataset.motionHint !== value;
          });
        };
        showMotionHint(motionCur);
        Array.prototype.forEach.call(motionRadios, function (input) {
          input.checked = input.value === motionCur;
          input.addEventListener('change', function () {
            if (!input.checked) return;
            var applied = applyPerfMode(input.value);
            showMotionHint(applied);
            toast(applied === 'off' ? '已恢复全部动效'
              : applied === 'lite' ? '已开启流畅模式：关闭装饰动画，减少局部模糊'
              : '已开启极速模式：页面内动画全部静止', false, root);
          });
        });
      }
      themePane.querySelectorAll('input[name="wbs-robot-style"]').forEach(function (input) {
        input.checked = input.value === fabAppearance.get();
        input.closest('.wbs-theme-opt').classList.toggle('active', input.checked);
        input.addEventListener('change', function () {
          if (input.checked) {
            fabAppearance.set(input.value);
            themePane.querySelector('.wd-bot-samples').dataset.wbsRobotStyle = fabAppearance.get();
          }
          themePane.querySelectorAll('input[name="wbs-robot-style"]').forEach(function (radio) { radio.closest('.wbs-theme-opt').classList.toggle('active', radio.checked); });
        });
      });
      var dockSwitch = themePane.querySelector('#wbs-fab-auto-dock');
      if (dockSwitch) {
        dockSwitch.disabled = false;
        dockSwitch.checked = fabQuietMode.isEnabled();
        dockSwitch.addEventListener('change', function () { fabQuietMode.setEnabled(this.checked); });
      }
      themePane.addEventListener('click', function (e) {
        var t = e.target;
        var removeAvatar = t.closest ? t.closest('[data-avatar-delete]') : null;
        if (removeAvatar) {
          e.preventDefault();
          if (!confirmAppearanceDelete(removeAvatar, '再次点击确认删除头像')) return;
          try { avatarLibrary.remove(removeAvatar.getAttribute('data-avatar-delete')); applyAvatar(); themePane.querySelector('#wbs-avatar-upload').focus(); }
          catch (_) { toast('头像保存失败，请清理存储空间后重试', true, root); }
          return;
        }
        var av = t.closest ? t.closest('#wbs-avatar-upload') : null;
        if (av) { var af = themePane.querySelector('#wbs-avatar-file'); if (af) af.click(); return; }
      });
      themePane.addEventListener('change', function (e) {
        var t = e.target;
        if (t && t.name === 'wbs-avatar-preset') {
          resetAppearanceDelete();
          try { avatarLibrary.select(t.value); }
          catch (_) { toast('头像保存失败，请清理存储空间后重试', true, root); }
          applyAvatar();
          return;
        }
        if (t && t.id === 'wbs-avatar-file') {
          var f2 = t.files && t.files[0];
          if (!f2) return;
          var reader2 = new FileReader();
          reader2.onload = function () {
            var imgEl = new Image();
            imgEl.onload = function () {
              try {
                var size = Math.min(imgEl.width, imgEl.height);
                var c = document.createElement('canvas');
                c.width = 96; c.height = 96;
                c.getContext('2d').drawImage(imgEl, (imgEl.width - size) / 2, (imgEl.height - size) / 2, size, size, 0, 0, 96, 96);
                var dataUrl = c.toDataURL('image/webp', 0.85);
                if (!alive) return;
                avatarLibrary.add(dataUrl);
                applyAvatar();
                toast('头像已更新 ✓', false, root);
              } catch (e) {
                toast('头像保存失败，请清理存储空间后重试', true, root);
              }
            };
            imgEl.onerror = function () { if (alive) toast('头像图片读取失败', true, root); };
            imgEl.src = reader2.result;
          };
          reader2.onerror = function () { if (alive) toast('头像图片读取失败', true, root); };
          reader2.readAsDataURL(f2);
          t.value = '';
        }
      });
    }
    var lookDelete = null, wallpaperEditor = null;
    function resetAppearanceDelete() {
      if (!lookDelete) return;
      var btn = lookDelete.btn;
      clearTimeout(lookDelete.timer);
      btn.classList.remove('armed');
      btn.title = lookDelete.title;
      btn.setAttribute('aria-label', btn.title);
      lookDelete = null;
    }
    function confirmAppearanceDelete(btn, text) {
      var confirmed = lookDelete && lookDelete.btn === btn;
      resetAppearanceDelete();
      if (confirmed) return true;
      lookDelete = { btn: btn, title: btn.title, timer: setBuildTimeout(resetAppearanceDelete, 3500) };
      btn.title = wbsTranslateString(text, WBS_LANGUAGE);
      btn.setAttribute('aria-label', btn.title);
      btn.classList.add('armed');
      toast(btn.title, false, root);
      return false;
    }
    function syncAppearanceRead(locked, failed) {
      if (!wallpaperEditor) return;
      wallpaperEditor.locked = locked;
      var status = themePane.querySelector('#wd-look-read');
      status.textContent = failed ? '无法读取主题设置' : locked && !sessWriting ? '正在读取设置…' : '';
      themePane.querySelector('#wd-look-sync').hidden = !failed;
      wallpaperEditor.updateLock();
    }
    function syncThemeTakeoverVisibility(enabled) {
      if (!wallpaperEditor) return;
      wallpaperEditor.card.style.display = enabled ? '' : 'none';
      if (!enabled) resetAppearanceDelete();
    }
    function syncWallpaperCardVisibility() {
      if (!wallpaperEditor || wallpaperEditor.locked) return;
      syncThemeTakeoverVisibility(sessState.themeTakeover);
      if (sessState.themeTakeover) wallpaperEditor.start();
    }
    function loadWallpapers(force) {
      if (wallpaperEditor && sessState.themeTakeover) return wallpaperEditor.load(force);
    }
    function wireWallpaperEditor() {
      var find = function (sel) { return themePane.querySelector(sel); };
      var toggle = find('#wbs-theme-takeover'), card = find('#wbs-wallpaper-card');
      var editor = wallpaperEditor = { locked: true, busy: false, card: card, started: false };
      var settings = [], saving = false;
      var scene = find('.wd-look-scene'), shadow = find('#wbs-text-shadow');
      var feedback = find('#wd-look-feedback'), retry = find('#wd-look-fix');
      function paint() {
        scene.style.setProperty('--look-dim', (Number(find('#wbs-mask-range').value) * 0.006).toFixed(3));
        scene.style.setProperty('--look-blur', (Number(find('#wbs-bg-blur-range').value) * 0.12).toFixed(1) + 'px');
        scene.classList.toggle('shadow', shadow.checked);
      }
      editor.updateLock = function () {
        var pending = settings.some(function (s) { return s.dirty; });
        toggle.disabled = editor.locked || editor.busy || saving || pending;
        card.inert = editor.locked;
        card.setAttribute('aria-busy', String(editor.busy || saving));
        card.querySelectorAll('[data-wp], [data-del], #wbs-bg-upload, .wd-look-video button, [data-src]').forEach(function (b) {
          b.disabled = editor.busy || saving || pending || editor.loading || (b.id === 'wbs-video-apply' && !editor.videoReady);
        });
        settings.forEach(function (s) { s.input.disabled = !s.ready || editor.busy; });
      };
      function report() {
        var failed = settings.some(function (s) { return s.failed; });
        retry.hidden = !failed;
        feedback.textContent = failed ? '部分外观设置读取失败' : saving || settings.some(function (s) { return s.dirty; }) ? '正在保存…' :
          settings.some(function (s) { return s.rollback; }) ? '保存失败，已恢复上次设置' :
          settings.some(function (s) { return s.pendingApply; }) ? '已保存，客户端尚未应用' : '';
        editor.updateLock();
      }
      // Serialize writes: each endpoint reapplies the same client theme. Coalesce drag events per slider.
      function flush() {
        if (saving || !alive) return;
        var s = settings.find(function (x) { return x.dirty && !x.timer; });
        if (!s) return;
        saving = true; s.dirty = false;
        var value = s.readInput(), body = {}; body[s.key] = value;
        report();
        api(s.route, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (d) {
          if (!d || !d.ok || d[s.key] !== value) throw new Error('保存失败');
          s.saved = value; s.rollback = false; s.pendingApply = d.applied === false;
          if (d.applied === true) settings.forEach(function (x) { x.pendingApply = false; });
        }).catch(function () {
          if (!s.dirty) { s.show(s.saved); s.rollback = true; }
        }).finally(function () { saving = false; if (alive) { report(); flush(); } });
      }
      function control(id, route, key) {
        var check = key === 'enabled', input = find('#wbs-' + id + (check ? '' : '-range'));
        var out = check ? null : find('#wbs-' + id + '-val');
        var s = { input: input, route: route, key: key };
        settings.push(s);
        s.readInput = function () { return check ? input.checked : Number(input.value) / 100; };
        s.show = function (v) {
          if (check) input.checked = v;
          else { input.value = String(Math.round(v * 100)); out.textContent = input.value + '%'; input.setAttribute('aria-valuetext', out.textContent); }
          paint();
        };
        s.read = function () {
          if (s.loading || s.ready) return;
          s.loading = true; s.failed = false; report();
          api(route).then(function (d) {
            var v = d && d[key];
            if (!d || !d.ok || (check ? typeof v !== 'boolean' : !Number.isFinite(v) || v < 0 || v > 1)) throw new Error('读取失败');
            s.saved = v; s.ready = true; s.show(v);
          }).catch(function () { s.failed = true; }).finally(function () { s.loading = false; if (alive) report(); });
        };
        input.addEventListener(check ? 'change' : 'input', function () {
          if (!s.ready || editor.busy || editor.locked) return;
          s.dirty = true; s.rollback = false; s.show(s.readInput());
          clearTimeout(s.timer);
          if (!check) s.timer = setBuildTimeout(function () { s.timer = null; flush(); }, 300);
          report(); if (check) flush();
        });
        if (!check) input.value = '0';
      }
      control('mask','/api/mask','opacity'); control('bg-blur','/api/blur','blur'); control('text-shadow','/api/theme-text-shadow','enabled');
      function readControls() { settings.forEach(function (s) { s.read(); }); }
      retry.addEventListener('click', readControls);
      find('#wd-look-sync').addEventListener('click', syncSessionModule);
      toggle.addEventListener('change', function () { resetAppearanceDelete(); setSessionSwitchWire('themeTakeoverEnabled', toggle); });
      wireWallpaperLibrary(editor, find);
      editor.start = function () {
        if (!editor.started) { editor.started = true; readControls(); }
        loadWallpapers();
      };
      syncSessionModule();
    }
    function wireWallpaperLibrary(editor, find) {
      var base = API.replace(/\/api\/?$/, ''), generation = 0, loaded = false;
      var items = [], selected = '', source = 'official', picked = false;
      var grids = { official: find('#wbs-wallpapers'), custom: find('#wbs-custom-wallpapers') };
      var operation = find('#wd-look-operation'), reload = find('#wd-look-reload');
      var stage = find('.wd-look-scene'), preview = stage.querySelector('img'), caption = find('figcaption');
      var upload = find('#wbs-bg-upload'), file = find('#wbs-theme-file');
      function release() {
        items.forEach(function (item) { if (item.url) URL.revokeObjectURL(item.url); });
      }
      registerDisposer(function () { generation++; release(); resetAppearanceDelete(); });
      function title(item) {
        return WBS_LANGUAGE === 'en' ? item.title.replace(/^官方壁纸 /,'Built-in ').replace(/^自定义壁纸 /,'Custom ') : item.title;
      }
      editor.label = function () {
        caption.textContent = '';
        items.forEach(function (item) {
          var text = title(item);
          item.button.title = text;
          item.button.setAttribute('aria-label', text);
          if (item.name === selected) caption.textContent = text;
        });
        if (showingVideo()) caption.textContent = videoActive && !draft ? panelText('当前 · 视频壁纸','Current · Video') : panelText('视频预览 · 未应用','Video preview · Not applied');
        labelPlayback();
      };
      function display(item) {
        if (showingVideo()) return;
        var ready = !!(item && item.url && !item.error);
        if (ready) preview.src = item.url; else preview.removeAttribute('src');
        preview.hidden = !ready;
        stage.querySelector('b').hidden = !ready;
        var hint = stage.querySelector('span');
        hint.hidden = ready;
        hint.textContent = !item ? '当前背景不在图库中' : item.error ? '无法预览这张壁纸' : '壁纸加载中…';
      }
      // Electron file pages need blob URLs. Share the selected thumbnail with the preview and revoke on refresh.
      function fetchImage(item) {
        if (item.requested) return;
        item.requested = true;
        var serial = generation;
        function fail() {
          if (serial !== generation || item.error) return;
          item.error = true; reload.hidden = false;
          item.img.hidden = true;
          item.button.querySelector('span').hidden = false;
          if (item.name === selected) display(item);
        }
        item.img.onerror = fail;
        fetch(base + '/wallpapers/' + encodeURIComponent(item.name), { cache: 'no-store' })
          .then(function (r) { if (!r.ok) throw new Error('加载失败'); return r.blob(); })
          .then(function (blob) {
            if (serial !== generation || !alive) return;
            item.url = URL.createObjectURL(blob);
            item.img.src = item.url;
            if (item.name === selected) display(item);
          }).catch(fail);
      }
      function chooseSource(next) {
        if (next !== source && !editor.busy) operation.textContent = '';
        resetAppearanceDelete(); source = next;
        if (next !== 'video') draft = null;
        themePane.querySelectorAll('[data-src-panel]').forEach(function (el) { el.hidden = el.dataset.srcPanel !== next; });
        themePane.querySelectorAll('.wd-look-sources button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.src === next)); });
        items.forEach(function (item) { if (item.group === next || item.name === selected) fetchImage(item); });
        refreshPreview();
      }
      function select(name) {
        selected = name;
        var current = items.find(function (item) { return item.name === selected; });
        items.forEach(function (item) { item.button.setAttribute('aria-pressed', String(!videoActive && item === current)); });
        chooseSource(picked ? source : videoActive ? 'video' : current ? current.group : 'official');
      }
      function render(list, group) {
        var grid = grids[group];
        grid.innerHTML = list.length ? '' : '<small>' + (group === 'custom' ? '还没有自定义壁纸' : '暂无官方壁纸') + '</small>';
        list.forEach(function (w) {
          var wrap = document.createElement('div'); wrap.className = 'wd-look-tile';
          wrap.innerHTML = '<button type="button" data-wp="' + escAttr(w.name) + '" data-wbs-i18n-skip><img alt=""><span hidden>' + esc(panelText('加载失败','Unavailable')) + '</span></button>' +
            (group === 'custom' ? '<button type="button" title="删除壁纸" aria-label="删除壁纸" data-del="' + escAttr(w.name) + '"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg></button>' : '');
          grid.appendChild(wrap);
          items.push({ group: group, name: w.name, title: String(w.title || w.name), button: wrap.firstChild, img: wrap.querySelector('img') });
        });
      }
      editor.load = function (force) {
        if (editor.loading || (loaded && !force)) return;
        editor.loading = true; editor.updateLock(); reload.hidden = true;
        var serial = ++generation, timer;
        resetAppearanceDelete();
        var timeout = new Promise(function (_, reject) { timer = setBuildTimeout(function () { reject(new Error('壁纸请求超时')); }, 8000); });
        return Promise.race([api('/api/wallpapers'), timeout]).then(function (d) {
          if (serial !== generation || !alive) return;
          if (!d || !d.ok || !Array.isArray(d.wallpapers) || !Array.isArray(d.customWallpapers)) throw new Error('壁纸列表读取失败');
          release(); items = [];
          render(d.wallpapers,'official'); render(d.customWallpapers,'custom');
          savedVideo = d.savedVideo || d.currentVideo || '';
          videoActive = !!d.currentVideo;
          loaded = true; select(d.currentWallpaper || '');
          editor.updateLock();
          if (themePane.classList.contains('active') && !panel.classList.contains('wbs-quick')) lockPanelHeight();
        }).catch(function () {
          if (serial !== generation) return;
          loaded = false; reload.hidden = false; operation.textContent = '壁纸列表读取失败';
          stage.querySelector('span').textContent = '无法预览这张壁纸';
        }).finally(function () { clearTimeout(timer); editor.loading = false; if (alive) editor.updateLock(); });
      };
      function run(action) {
        if (editor.busy || editor.locked || !sessState.themeTakeover) return;
        resetAppearanceDelete(); editor.busy = true; editor.updateLock();
        operation.textContent = '正在更新壁纸…'; reload.disabled = true;
        return Promise.resolve().then(action).catch(function (err) {
          operation.textContent = '壁纸更新失败'; toast(err.message || '壁纸更新失败', true, root);
        }).finally(function () {
          if (!alive) return;
          editor.busy = false; reload.disabled = false; editor.updateLock();
        });
      }
      function apply(name, custom) {
        var body = { id: themeSelectValue() }; body[custom ? 'custom' : 'wallpaper'] = name;
        return api('/api/theme-bg', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(function (d) {
          if (!d || !d.ok) throw new Error((d && d.error) || '切换壁纸失败');
          videoActive = false;
          select(name);
          operation.textContent = d.applied === false ? '已保存，客户端尚未应用' : '壁纸已应用';
        });
      }
      function addImage(f) {
        if (!f || upload.disabled) return;
        if (!/^image\/(png|jpe?g|webp)$/i.test(f.type)) { toast('仅支持 PNG / JPG / WebP', true, root); return; }
        run(function () {
          return new Promise(function (resolve, reject) {
            var reader = new FileReader(), image = new Image();
            image.onerror = reader.onerror = reader.onabort = function () { reject(new Error('图片读取失败')); };
            reader.onload = function () { image.src = reader.result; };
            image.onload = function () {
              try {
                var ratio = Math.min(1, 1600 / Math.max(image.width,image.height));
                var canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(image.width * ratio)); canvas.height = Math.max(1, Math.round(image.height * ratio));
                canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
                resolve(canvas.toDataURL('image/webp',0.82));
              } catch (e) { reject(e); }
            };
            reader.readAsDataURL(f);
          }).then(function (dataUrl) {
            if (!alive) throw new Error('图片读取失败');
            return api('/api/custom-wallpapers', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ dataUrl: dataUrl }) });
          }).then(function (up) {
            if (!up || !up.ok || !up.name) throw new Error((up && up.error) || '上传壁纸失败');
            if (!alive) return;
            return apply(up.name,true).catch(function () { operation.textContent = '壁纸已上传，应用失败'; }).then(function () { return editor.load(true); });
          });
        });
      }
      upload.addEventListener('click', function () { file.click(); });
      file.addEventListener('change', function () { addImage(file.files[0]); file.value = ''; });
      upload.addEventListener('dragover', function (e) { e.preventDefault(); upload.classList.add('drag'); });
      upload.addEventListener('dragleave', function () { upload.classList.remove('drag'); });
      upload.addEventListener('drop', function (e) { e.preventDefault(); upload.classList.remove('drag'); addImage(e.dataTransfer && e.dataTransfer.files[0]); });
      var videoUpload = find('#wbs-video-upload'), videoRemove = find('#wbs-video-remove');
      var videoFile = find('#wbs-video-file'), videoStatus = find('#wbs-video-status');
      var video = stage.querySelector('video'), play = find('#wbs-video-play');
      var applyVideo = find('#wbs-video-apply'), cancel = find('#wbs-video-cancel');
      var savedVideo = '', videoActive = false, draft = null, clip = null, ownUrl = '', request = null;
      video.muted = true;
      function showingVideo() { return !!(draft || videoActive || (source === 'video' && savedVideo)); }
      function labelPlayback() {
        play.title = video.paused ? panelText('播放预览','Play preview') : panelText('暂停预览','Pause preview');
        play.setAttribute('aria-label', play.title);
        play.querySelector('path').setAttribute('d', video.paused ? 'M4 2L14 8 4 14Z' : 'M4 2h3v12H4zM9 2h3v12H9z');
      }
      function clearClip() {
        if (request) request.abort();
        request = null; clip = null; editor.videoReady = false;
        if (video.hasAttribute('src')) { video.pause(); video.removeAttribute('src'); video.load(); }
        if (ownUrl) URL.revokeObjectURL(ownUrl);
        ownUrl = ''; video.hidden = play.hidden = true;
      }
      function unavailable() {
        if (!clip) return;
        clearClip(); editor.updateLock();
        stage.querySelector('b').hidden = true;
        stage.querySelector('span').hidden = false;
        stage.querySelector('span').textContent = '视频无法预览，请更换文件';
      }
      var wallView = editor.card.closest('[data-look-view]');
      function previewVisible() {
        return !document.hidden && panel.classList.contains('show') && !panel.classList.contains('wbs-quick') &&
          themePane.classList.contains('active') && !wallView.hidden && editor.card.style.display !== 'none';
      }
      function previewClip() {
        if (!previewVisible()) { clearClip(); return; }
        var next = draft || savedVideo;
        if (next === clip) return;
        clearClip(); clip = next;
        preview.hidden = stage.querySelector('b').hidden = true;
        stage.querySelector('span').hidden = false;
        stage.querySelector('span').textContent = '视频加载中…';
        var active = videoActive && document.querySelector('#wbs-video-wallpaper video');
        if (draft) video.src = ownUrl = URL.createObjectURL(draft);
        else if (active && active.src) video.src = active.src;
        else {
          var controller = request = new AbortController();
          api('/api/theme-video?id=' + encodeURIComponent(themeSelectValue()), { responseType: 'blob', signal: controller.signal }).then(function (d) {
            if (request === controller && alive) video.src = ownUrl = URL.createObjectURL(d.content);
          }).catch(function () { if (request === controller) unavailable(); });
        }
      }
      function refreshPreview() {
        var filled = !!(draft || savedVideo);
        videoUpload.classList.toggle('filled', filled);
        videoUpload.querySelector('.wd-video-change').hidden = !filled;
        var titleEl = videoUpload.querySelector('strong');
        titleEl.toggleAttribute('data-wbs-i18n-skip', !!draft);
        titleEl.textContent = draft ? draft.name : videoActive ? '当前视频' : savedVideo ? '已保存的视频' : '点击或拖入视频';
        videoStatus.textContent = draft ? (draft.size / 1048576).toFixed(1) + ' MB' : savedVideo ? savedVideo.split('.').pop().toUpperCase() + ' · ' + panelText('静音循环','Muted loop') : 'MP4 / WebM · 最大 128 MB';
        find('#wd-video-note').textContent = draft ? savedVideo ? '应用后替换已保存的视频。' : '应用后静音循环播放。' : videoActive ? '切换到图片会保留视频。' : savedVideo ? '当前使用图片壁纸。' : '先预览，应用后静音循环播放。';
        videoRemove.hidden = !savedVideo || !!draft;
        cancel.hidden = !draft;
        applyVideo.hidden = !draft && (!savedVideo || videoActive);
        if (showingVideo()) previewClip();
        else { clearClip(); display(items.find(function (item) { return item.name === selected; })); }
        editor.label(); editor.updateLock();
      }
      video.addEventListener('loadeddata', function () {
        if (!clip || !video.videoWidth) { unavailable(); return; }
        video.hidden = play.hidden = stage.querySelector('b').hidden = false;
        stage.querySelector('span').hidden = true;
        editor.videoReady = true; editor.updateLock();
        if (draft && video.getClientRects().length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) video.play().catch(labelPlayback);
      });
      video.addEventListener('error', unavailable);
      video.addEventListener('play', labelPlayback);
      video.addEventListener('pause', labelPlayback);
      play.addEventListener('click', function () { if (video.paused) video.play().catch(unavailable); else video.pause(); });
      var wasVisible = previewVisible();
      function syncPreviewVisibility() {
        var visible = previewVisible();
        if (!alive || visible === wasVisible) return;
        wasVisible = visible;
        if (!showingVideo()) return;
        if (visible) refreshPreview();
        else { clearClip(); editor.updateLock(); }
      }
      var visibilityObserver = new MutationObserver(syncPreviewVisibility);
      [panel, themePane, wallView, editor.card].forEach(function (node) {
        visibilityObserver.observe(node, { attributes: true, attributeFilter: ['class','hidden','style'] });
      });
      var observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting && !video.paused) video.pause();
      }) : null;
      if (observer) observer.observe(video);
      document.addEventListener('visibilitychange', syncPreviewVisibility);
      registerDisposer(function () {
        if (observer) observer.disconnect();
        visibilityObserver.disconnect();
        document.removeEventListener('visibilitychange', syncPreviewVisibility); clearClip(); draft = null;
      });
      function pickVideo(f) {
        if (!f || !alive || videoUpload.disabled || source !== 'video') return;
        if (!/\.(mp4|webm)$/i.test(f.name) && !/^video\/(mp4|webm)$/i.test(f.type)) { toast('仅支持 MP4 / WebM 视频', true, root); return; }
        if (!f.size || f.size > 128 * 1048576) { toast('请选择不超过 128 MB 的非空视频', true, root); return; }
        resetAppearanceDelete(); operation.textContent = ''; draft = f; refreshPreview();
      }
      videoUpload.addEventListener('click', function () { videoFile.click(); });
      videoFile.addEventListener('change', function () { pickVideo(videoFile.files[0]); videoFile.value = ''; });
      videoUpload.addEventListener('dragover', function (e) { e.preventDefault(); if (!videoUpload.disabled) videoUpload.classList.add('drag'); });
      videoUpload.addEventListener('dragleave', function () { videoUpload.classList.remove('drag'); });
      videoUpload.addEventListener('drop', function (e) { e.preventDefault(); videoUpload.classList.remove('drag'); pickVideo(e.dataTransfer && e.dataTransfer.files[0]); });
      cancel.addEventListener('click', function () { draft = null; operation.textContent = ''; refreshPreview(); videoUpload.focus(); });
      applyVideo.addEventListener('click', function () {
        if (!editor.videoReady) return;
        run(function () {
          var opts = { method: 'POST' };
          if (draft) { opts.body = draft; opts.headers = { 'content-type': draft.type || 'application/octet-stream' }; }
          return api('/api/theme-video' + (draft ? '/upload' : '') + '?id=' + encodeURIComponent(themeSelectValue()), opts).then(function (d) {
            if (!alive) return;
            savedVideo = d.video; videoActive = true; draft = null; picked = false;
            if (editor.videoReady) { clip = savedVideo; video.pause(); }
            select(selected);
            operation.textContent = d.mounted ? '视频壁纸已应用' : '已保存，客户端尚未应用';
          });
        });
      });
      videoRemove.addEventListener('click', function () {
        if (!confirmAppearanceDelete(videoRemove, '再次点击确认移除视频')) return;
        run(function () {
          return api('/api/theme-video?id=' + encodeURIComponent(themeSelectValue()), { method: 'DELETE' }).then(function (d) {
            if (!alive) return;
            savedVideo = ''; videoActive = false; picked = false;
            select(selected);
            operation.textContent = d.applied === false ? '已保存，客户端尚未应用' : '已移除视频壁纸';
          });
        });
      });
      reload.addEventListener('click', function () { operation.textContent = ''; run(function () { return editor.load(true).then(function () { if (loaded) operation.textContent = ''; }); }); });
      editor.card.addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (!btn || btn.disabled) return;
        if (btn.dataset.src) { picked = true; chooseSource(btn.dataset.src); return; }
        if (btn.dataset.wp) { run(function () { return apply(btn.dataset.wp, source === 'custom'); }); return; }
        if (!btn.dataset.del || !confirmAppearanceDelete(btn, '再次点击确认删除本地壁纸')) return;
        var name = btn.dataset.del;
        run(function () {
          return api('/api/custom-wallpapers?name=' + encodeURIComponent(name), { method: 'DELETE' }).then(function (d) {
            if (!d || !d.ok) throw new Error((d && d.error) || '删除失败');
            operation.textContent = selected === name ? '已删除当前壁纸（背景保留不变）' : '已删除壁纸';
            return editor.load(true);
          });
        });
      });
    }
    // 面板高度固定为主题页高度：防止切 tab 时高度忽高忽低（首次主题页壁纸渲染后锁定一次）
    function lockPanelHeight() {
      if (!panel || panel.dataset.hLocked) return;
      // 用户拖拽调过尺寸时 setupPanelResize 已写入内联 height —— 不覆盖用户的选择。
      if (panel.style.height) return;
      panel.style.height = '650px';
      // maxHeight 不能写死 650px：那会盖掉 CSS 的 calc(100vh - 110px)，
      // 窗口矮时面板顶出屏幕。留空即沿用响应式上限，height 会被自动压下来。
      panel.style.maxHeight = '';
      panel.dataset.hLocked = '1';
      var bodyEl = panel.querySelector('.wbs-body');
      if (bodyEl) bodyEl.style.overflowY = 'auto';
    }
