    // ===== 主题系统（WorkDaddy 换肤）：segmented 切换 =====
    // 主题 = CSS 变量覆盖（--wb-* / --dc-*），daemon 通过 CDP 注入 <style>。
    // 只提供四个入口：官方主题(default) 与 WorkDaddy 官方主题(nebula)、官方内置深色主题(eye-care/cyber-purple)
    // 默认选中「WorkBuddy 默认主题」(default)：未设置/异常时回退到 default 而非 nebula（用户要求）
    var ALLOWED_THEMES = ['default', 'dark', 'nebula', 'eye-care', 'cyber-purple'];
    function loadThemes() {
      api('/api/themes')
        .then(function (d) {
          syncWallpaperCardVisibility('nebula');
        })
        .catch(function () {});
    }
    function applyTheme(id) {
      return api('/api/theme-apply', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: id }),
      });
    }
    // 当前主题 id（壁纸切换目标）：segmented 激活项；无则 nebula
    function themeSelectValue() {
      var seg = root.querySelector('#wbs-theme-seg');
      var act = seg ? seg.querySelector('.wbs-theme-opt.active') : null;
      var id = act ? act.getAttribute('data-wbs-theme-option') : null;
      return id && id !== 'default' && id !== 'dark' ? id : 'nebula';
    }
    // 页面主题由 daemon 在早期注入/加载时恢复；不要延迟 POST 旧主题，
    // 否则旧页面的异步请求可能覆盖用户刚选择的主题。

    // ===== 元素检查（隐藏入口，实现抽离在 picker-internal.js，git 不跟踪）=====
    // 连续点击面板标题 5 次 → 在标题右侧显示「拾取」按钮；点击进入拾取模式。
    // 实现代码在 picker-internal.js（daemon 拼注入脚本时若有该文件则注入，定义 window.__wbsStartPicked）；
    // 他人环境没有该文件 → 按钮点击时 __wbsStartPicked 不存在 → toast 报错即可，不影响其他功能。
    var piTitle = root.querySelector('#wbs-title');
    var piPickBtn = root.querySelector('#wbs-pick-btn');
    if (piTitle) {
      var brandClicks = createBrandClickAction({
        setTimeout: setBuildTimeout, clearTimeout: function (id) { clearTimeout(id); },
        openWebsite: function () {
          api('/api/open-url', { method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ url: 'https://github.com/LAXlerbo/WorkDaddy' })
          }).catch(function (e) { toast('打开官网失败: ' + (e.message || e), true, root); });
        },
        unlockDebug: function () {
          hiddenToolsUnlocked = true;
          if (piPickBtn) piPickBtn.style.display = '';
          var monitorLogCard = aboutPane && aboutPane.querySelector('#wbs-monitor-log-card');
          if (monitorLogCard) monitorLogCard.style.display = '';
          try { toast('隐藏工具已呼出', false, root); } catch (_) {}
        },
      });
      listen(piTitle, 'click', function (event) { event.preventDefault(); brandClicks.click(); });
      registerDisposer(brandClicks.destroy);
    }
    if (piPickBtn) {
      piPickBtn.addEventListener('click', function () {
        if (typeof window.__wbsStartPicked === 'function') {
          window.__wbsStartPicked();
        } else {
          toast('元素检查不可用：内部模块未加载', true, root);
        }
      });
    }

    // ===== 头像（跟随客户端 / WorkDaddy / 自定义上传）=====
    var avatarLibrary = createAvatarLibrary({
      getItem: function (key) { return localStorage.getItem(key); },
      setItem: function (key, value) { localStorage.setItem(key, value); },
      removeItem: function (key) { localStorage.removeItem(key); },
    });
    // WorkBuddy 始终由客户端绘制。只在预览没有可用原图时显示品牌图标。
    var avatarFallback = '__WBS_AVATAR_BUDDY__';
    function nativeAvatarSource() {
      if (state.mask) return '';
      var host = document.querySelector('.user-menu-trigger-avatar');
      if (!host) return '';
      var img = host.matches('img') ? host : host.querySelector('img:not([data-wbs-avatar-app]):not([data-wbs-custom])');
      if (img && img.complete && img.naturalWidth > 0) return img.currentSrc || img.src;
      var match = /^url\(["']?([^"']+?)["']?\)$/.exec(host.style.backgroundImage);
      return match && /^(https?:|blob:|data:image\/)/i.test(match[1]) ? match[1] : '';
    }
    function updateAvatarPreview(image, src) {
      if (image._wbsPreviewSource === src) return;
      image._wbsPreviewSource = src;
      image.toggleAttribute('data-wbs-avatar-fallback', !src);
      image.onerror = function () {
        if (image._wbsPreviewSource !== src) return;
        image.onerror = null;
        image.setAttribute('data-wbs-avatar-fallback', '');
        if (src) image.src = avatarFallback;
      };
      if (image.getAttribute('src') !== (src || avatarFallback)) image.src = src || avatarFallback;
    }
    var avatarHost = null, avatarPending = null, avatarFailed = null;
    function restoreAvatarDom() {
      avatarPending = avatarFailed = null;
      if (!avatarHost) return;
      avatarHost.querySelectorAll('[data-wbs-avatar-app]').forEach(function (node) { node.remove(); });
      avatarHost.removeAttribute('data-wbs-avatar-anchor');
      avatarHost = null;
    }
    function syncSidebarAvatar(choice) {
      if (!choice.src) { restoreAvatarDom(); return; }
      var wrap = document.querySelector('.user-menu-trigger-avatar');
      if (avatarHost !== wrap) restoreAvatarDom();
      if (!wrap || wrap.tagName === 'IMG') return;
      avatarHost = wrap;
      var current = wrap.querySelector('img[data-wbs-avatar-app]');
      if (avatarPending && avatarPending.getAttribute('src') === choice.src) return;
      avatarPending = null;
      if (avatarFailed === choice.src) return;
      avatarFailed = null;
      if (current && current.getAttribute('src') === choice.src) return;
      // 保留原图的布局。新图加载完成才挂载，快速切换时忽略旧回调。
      var image = avatarPending = new Image();
      image.alt = '';
      image.draggable = false;
      image.setAttribute('data-wbs-avatar-app', choice.preset);
      image.onload = function () {
        if (!alive || avatarPending !== image || !wrap.isConnected) return;
        avatarPending = null;
        var position = getComputedStyle(wrap).position;
        if (!position || position === 'static') wrap.setAttribute('data-wbs-avatar-anchor', '');
        wrap.querySelectorAll('img[data-wbs-custom],img[data-wbs-avatar-app]').forEach(function (node) { node.remove(); });
        wrap.appendChild(image);
      };
      image.onerror = function () {
        if (!alive || avatarPending !== image) return;
        restoreAvatarDom();
        avatarHost = wrap;
        avatarFailed = choice.src;
      };
      image.src = choice.src;
    }
    function applyAvatar() {
      if (CAPS.nativeComposer || !avatarLibrary) return;
      var saved = avatarLibrary.snapshot();
      var customList = root.querySelector('#wbs-avatar-custom-list');
      if (customList) {
        var signature = saved.items.map(function (item) { return item.id; }).join(',');
        if (customList.getAttribute('data-items') !== signature) {
          customList.innerHTML = saved.items.map(function (item) {
            return '<div class="wbs-avatar-custom"><label class="wbs-avatar-option" title="自定义头像"><input type="radio" name="wbs-avatar-preset" value="' + escAttr(item.id) + '"><img data-avatar-image="' + escAttr(item.id) + '" src="' + escAttr(item.src) + '" alt="自定义头像"><span>自定义</span></label>' +
              '<button class="wbs-avatar-delete" type="button" data-avatar-delete="' + escAttr(item.id) + '" title="删除头像" aria-label="删除头像"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg></button></div>';
          }).join('');
          customList.setAttribute('data-items', signature);
        }
      }
      var selected = saved.items.find(function (item) { return item.id === saved.selected; });
      var choice = resolveAvatarChoice(selected ? selected.src : saved.selected, WBS_AVATAR_LOGO);
      syncSidebarAvatar(choice);
      root.querySelectorAll('input[name="wbs-avatar-preset"]').forEach(function (input) {
        input.checked = input.value === saved.selected;
        var image = input.parentNode.querySelector('img');
        if (!image) return;
        if (input.value === 'workbuddy') updateAvatarPreview(image, nativeAvatarSource());
        else if (input.value === 'workdaddy') updateAvatarPreview(image, WBS_AVATAR_LOGO);
        else if (image._wbsPreviewSource === undefined) updateAvatarPreview(image, image.getAttribute('src'));
      });
    }
    // 头像上传按钮/文件输入位于主题 pane（构建后由 wireThemePane 事件委托处理）
    // 定时保持：WorkBuddy 渲染/切会话会重置头像 src，2s 检查一次（无条件运行，不依赖按钮）
    avatarTimer = setBuildInterval(applyAvatar, 2000);
    setBuildTimeout(applyAvatar, 800);

    // ===== 自定义图片生成皮肤（WBSS 方案：压缩 webp + HSL 取色 -> theme.json + 背景图）=====
    // 上传按钮/文件输入位于主题 pane（构建后由 wireThemePane 事件委托处理）
    function hexOf(r, g, b) {
      return '#' + [r, g, b].map(function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); }).join('');
    }
    function mixArr(a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); }
    function extractPalette(canvas) {
      var ctx = canvas.getContext('2d');
      var px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      var buckets = new Map();
      var lumSum = 0, count = 0;
      for (var i = 0; i < px.length; i += 4) {
        var r = px[i], g = px[i + 1], b = px[i + 2];
        var max = Math.max(r, g, b), min = Math.min(r, g, b);
        var lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        lumSum += lum; count += 1;
        var sat = max === 0 ? 0 : (max - min) / max;
        if (sat < 0.18 || lum < 24 || lum > 245) continue;
        var d = max - min || 1;
        var h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
        var bucket = Math.round(h) % 6 * 2 + (sat > 0.55 ? 1 : 0);
        var entry = buckets.get(bucket) || { w: 0, r: 0, g: 0, b: 0, h: h * 60 };
        var weight = sat * sat;
        entry.w += weight; entry.r += r * weight; entry.g += g * weight; entry.b += b * weight;
        buckets.set(bucket, entry);
      }
      var avgLum = count ? lumSum / count : 128;
      var ranked = Array.from(buckets.values()).sort(function (a, b2) { return b2.w - a.w; })
        .map(function (e) { return { rgb: [e.r / e.w, e.g / e.w, e.b / e.w], h: e.h, w: e.w }; });
      var accent = ranked[0] ? ranked[0].rgb : [36, 201, 215];
      var second = null;
      for (var k = 0; k < ranked.length; k++) {
        if (Math.abs(ranked[k].h - (ranked[0] ? ranked[0].h : 0)) > 50) { second = ranked[k].rgb; break; }
      }
      second = second || mixArr(accent, [255, 255, 255], 0.35);
      var light = avgLum > 128;
      var surface = light ? mixArr(accent, [252, 252, 255], 0.92) : mixArr(accent, [12, 12, 18], 0.86);
      var text = light ? mixArr(accent, [16, 24, 40], 0.82) : mixArr(accent, [244, 246, 252], 0.85);
      return { accent: hexOf.apply(null, accent), secondary: hexOf.apply(null, second), surface: hexOf.apply(null, surface), text: hexOf.apply(null, text) };
    }
    function imageToTheme(dataUrl, name) {
      return new Promise(function (resolve, reject) {
        var img = new Image();
        img.onload = function () {
          try {
            // 压缩到最长边 1600，webp 0.8
            var scale = Math.min(1, 1600 / Math.max(img.width, img.height));
            var full = document.createElement('canvas');
            full.width = Math.round(img.width * scale);
            full.height = Math.round(img.height * scale);
            full.getContext('2d').drawImage(img, 0, 0, full.width, full.height);
            var sample = document.createElement('canvas');
            sample.width = 48; sample.height = Math.max(1, Math.round(48 * img.height / img.width));
            sample.getContext('2d').drawImage(img, 0, 0, sample.width, sample.height);
            var palette = extractPalette(sample);
            var compressed = full.toDataURL('image/webp', 0.8);
            var dark = !palette.surface || (function () {
              var m = /^#([0-9a-f]{6})$/i.exec(palette.surface);
              if (!m) return false;
              var v = parseInt(m[1], 16);
              return (0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) <= 140;
            })();
            // 生成主题（全量变量：以官方浅/深色板为基 + 提取色覆盖核心变量）
            // 注意：上传图片与保存主题必须用同一个 id，否则图片目录与主题文件对不上（背景图加载失败）
            var themeId = 'custom-' + Date.now().toString(36);
            api('/api/theme-image', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ id: themeId, dataUrl: compressed }),
            }).then(function (up) {
              if (!up || !up.ok) throw new Error((up && up.error) || '上传图片失败');
              var id = themeId;
              var surface = palette.surface, accent = palette.accent, text = palette.text;
              var bgVar = dark ? '#121016' : '#f7f7f9';
              var fgVar = dark ? '#e8e8ea' : '#1f1f1f';
              var colors = {};
              ['--wb-bg-primary', '--wb-bg-secondary', '--wb-bg-popover', '--wb-bg-modal', '--wb-bg-card', '--wb-bg-content',
               '--wb-main-area-background', '--wb-home-bg-secondary', '--wb-home-composer-card-bg',
               '--vscode-editor-background', '--vscode-panel-background', '--vscode-tab-activeBackground',
               '--vscode-sideBar-background', '--vscode-activityBar-background', '--vscode-editorGroupHeader-tabsBackground',
               '--cb-colleagues-dashboard-bg', '--wb-sidebar-bg', '--wb-home-bg-primary'].forEach(function (k) {
                colors[k] = dark ? (k.indexOf('sidebar') >= 0 ? '#16131f' : '#121016') : (k.indexOf('sidebar') >= 0 ? '#ece7f4' : '#f7f7f9');
              });
              ['--wb-text-strong', '--wb-color-text-primary', '--wb-color-text-solid', '--wb-voice-input-text-primary',
               '--vscode-editor-foreground', '--vscode-sideBar-foreground', '--vscode-activityBar-foreground', '--vscode-foreground'].forEach(function (k) {
                colors[k] = fgVar;
              });
              colors['--wb-color-text-secondary'] = dark ? 'rgba(232,232,234,0.7)' : 'rgba(31,31,31,0.7)';
              colors['--wb-border-default'] = dark ? 'rgba(232,232,234,0.14)' : 'rgba(31,31,31,0.12)';
              colors['--wb-border-strong'] = dark ? '#2c2c33' : '#e2e2e2';
              colors['--wb-border-subtle'] = dark ? '#1e1e24' : '#e9e9ec';
              colors['--wb-button-primary-bg'] = accent;
              colors['--wb-button-primary-fg'] = (function () {
                var m = /^#([0-9a-f]{6})$/i.exec(accent);
                if (!m) return '#fff';
                var v = parseInt(m[1], 16);
                return (0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) > 150 ? '#1a1a1a' : '#ffffff';
              })();
              colors['--wb-button-primary-bg-hover'] = accent;
              colors['--wb-status-success'] = '#2ee59d'; colors['--wb-status-warning'] = '#ffb03a';
              colors['--wb-status-error'] = '#ff6b6b'; colors['--wb-status-info'] = '#3fd6c0';
              return api('/api/theme-save', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ id: id, name: name || '我的图片皮肤', author: 'wbs', dark: dark, image: 'background.webp', colors: colors }),
              }).then(function (sv) {
                if (!sv || !sv.ok) throw new Error((sv && sv.error) || '保存主题失败');
                loadThemes();

                return applyTheme(id);
              });
            }).then(function (r) {
              toast('已用图片生成皮肤并应用', false, root);
              resolve(r);
            }).catch(function (e) {
              toast('生成皮肤失败: ' + (e.message || e), true, root);
              reject(e);
            });
          } catch (e) { reject(e); }
        };
        img.onerror = function () { reject(new Error('图片读取失败')); };
        img.src = dataUrl;
      });
    }

    // ===== 决策弹窗开关（全局自定义指令，默认开启） =====
    // daemon 写入 ~/.workbuddy/settings.json 的 personalization.customPrompt，
    // WorkBuddy 会把它渲染进每个会话的 <user_custom_instructions>（MUST follow）。
    var askSwitch = null; // 增强 pane 构建后由 wireEnhancePane 赋值
    function syncAskSwitch() {
      api('/api/ask-mode')
        .then(function (d) {
          if (askSwitch && d && typeof d.enabled === 'boolean') askSwitch.checked = d.enabled;
        })
        .catch(function () {});
    }

    /* ===== 免打扰模块（No-Disturb）===== */
    var ndAutoObserver = null; // 弹窗自动点允许的 MutationObserver
    var ndScanTimer = null;
    var ndScanRoots = [];
    var ndEnabledCount = 0;
    var ndSyncTimer = null; // 免打扰状态周期同步（确保外部/其它会话改动后观察者自动收敛）
    // 开关定义：id/配置名/确认弹窗文案（开启时弹窗，红字确认）
    var ND_DEFS = [
      {
        id: 'wbs-nd-outside', name: 'outsideWrite',
        confirmTitle: '开启「外写文件免确认」？',
        confirmBody: '开启后，AI 可直接读写工作区外的任意文件，不再逐次询问。<b>风险：误改文件时不会提醒。</b>',
        confirmAction: '开启',
      },
      {
        id: 'wbs-nd-commands', name: 'commands',
        confirmTitle: '开启「常用命令行免确认」？',
        confirmBody: '开启后，npm、git、curl、python3 等命令可直接在本机执行，不再经过沙箱或逐次确认。<b>风险：命令执行不再受沙箱保护。</b>',
        confirmAction: '开启',
      },
      {
        id: 'wbs-nd-bulk', name: 'bulkDelete',
        confirmTitle: '开启「大批量删除免确认」？',
        confirmBody: '开启后，AI 批量删除文件时不再询问，文件会直接进入废纸篓/回收站，可恢复。<b>彻底删除仍需你明确操作。</b>',
        confirmAction: '开启，移入回收站',
      },
      {
        id: 'wbs-nd-systools', name: 'systemTools',
        confirmTitle: '开启「系统级工具放行」？',
        confirmBody: '开启后，wsl、reg、sc、schtasks 等系统命令可直接执行，不再经过确认或沙箱。<b>风险：可直接修改系统配置，风险最高。</b>',
        confirmAction: '开启',
      },
      {
        id: 'wbs-nd-auto', name: 'autoApprove',
        confirmTitle: '开启「弹窗自动点允许」？',
        confirmBody: '开启后，插件会自动点击出现的「允许」按钮，避免任务中断。<b>风险：所有确认将失去人工把关。</b>',
        confirmAction: '开启',
      },
    ];

    function ndEl() {
      return enhancePane && enhancePane.querySelector('#wbs-nd-count');
    }
    function ndRefreshCount(staleCount) {
      var el = ndEl();
      if (!el) return;
      var staleN = Number(staleCount) > 0 ? Number(staleCount) : 0;
      el.textContent = '已开启 ' + ndEnabledCount + ' / ' + ND_DEFS.length
        + (staleN > 0 ? '（其中 ' + staleN + ' 项未生效）' : '');
      // 悬停给出可操作的解释（2026-09-30 补：意图与实际配置脱节时不让用户去猜）
      if (staleN > 0) el.setAttribute('title', '有开关显示已开启，但官方权限配置里没有对应项 —— 实际未生效；关一次再打开可重新应用。');
      else el.removeAttribute('title');
    }
    function ndSwitchEl(id) {
      return enhancePane && enhancePane.querySelector('#' + id);
    }

    /** 免打扰开关绑定（wireEnhancePane 调用） */
    function wireNoDisturbPane() {
      for (var i = 0; i < ND_DEFS.length; i++) {
        (function (def) {
          var sw = ndSwitchEl(def.id);
          if (!sw) return;
          sw.addEventListener('change', function () {
            var enabled = this.checked;
            if (!enabled) {
              setNoDisturb(def.name, false);
              return;
            }
            // 开启前弹确认（红字确认键）
            showNoDisturbConfirm(def, function () { setNoDisturb(def.name, true); }, function () {
              sw.checked = false;
            });
          });
        })(ND_DEFS[i]);
      }
      // 批量开关：一键全开（需二次确认）/ 全关
      var allSw = enhancePane && enhancePane.querySelector('#wbs-nd-all');
      if (allSw) {
        allSw.addEventListener('change', function () {
          var enabled = this.checked;
          if (!enabled) {
            bulkNoDisturb(false);
            return;
          }
          showNoDisturbConfirm({
            confirmTitle: '开启「全部免打扰」？',
            confirmBody: '将一次性开启下面所有开关：外写文件免确认、常用命令免确认、大批量删除免确认、系统级工具放行、弹窗自动点允许。开启后 AI 执行将不再打扰，所有删除仍先进废纸篓可恢复。<b>仅在你信任当前工作和本机时使用。</b>',
            confirmAction: '全部开启',
          }, function () { bulkNoDisturb(true); }, function () {
            allSw.checked = false;
          });
        });
      }
      syncNoDisturb();
    }

    /** 批量开/关：串行逐个应用（开需要已弹过确认；关直接执行） */
    function bulkNoDisturb(enabled) {
      var chain = Promise.resolve();
      var pending = [];
      for (var i = 0; i < ND_DEFS.length; i++) pending.push(ND_DEFS[i]);
      var failed = false;
      pending.forEach(function (def) {
        chain = chain.then(function () {
          if (failed) return;
          return api('/api/no-disturb-set', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ name: def.name, enabled: enabled }),
          }).then(function (d) {
            if (!d || !d.ok) throw new Error((d && d.error) || 'daemon 未确认');
          }).catch(function (e) {
            failed = true;
            throw e;
          });
        });
      });
      chain
        .then(function () {
          toast(enabled ? '已全部开启免打扰' : '已全部关闭免打扰', false, root);
          syncNoDisturb();
        })
        .catch(function (e) {
          toast('批量设置失败: ' + (e.message || e), true, root);
          syncNoDisturb();
          var allSw = enhancePane && enhancePane.querySelector('#wbs-nd-all');
          if (allSw) allSw.checked = false;
        });
    }

    /** 统一开关设置入口：POST daemon → 回写 UI 状态 → 联动 autoApprove observer */
    function setNoDisturb(name, enabled) {
      api('/api/no-disturb-set', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name: name, enabled: enabled }),
      })
        .then(function (d) {
          if (!d || !d.ok) throw new Error((d && d.error) || 'daemon 未确认');
          applyNoDisturbState(d.switches || {});
          toast(enabled ? '已开启：' + ndTitle(name) : '已关闭：' + ndTitle(name), false, root);
        })
        .catch(function (e) {
          toast('设置失败: ' + (e.message || e), true, root);
          syncNoDisturb();
        });
    }
    function ndTitle(name) {
      for (var i = 0; i < ND_DEFS.length; i++) if (ND_DEFS[i].name === name) return ND_DEFS[i].confirmTitle.replace(/[「」？]/g, '');
      return name;
    }

    /** 开启确认弹窗：动态 modal，红字确认按钮（复用 .wbs-modal-* 体系）；
     *  挂载到面板容器（.wbs-panel）内并 absolute 覆盖，弹窗居中于面板而不是整个 WorkBuddy 窗口 */
    function showNoDisturbConfirm(def, onOk, onCancel) {
      var mask = document.createElement('div');
      mask.className = 'wbs-modal-mask wbs-modal-mask-panel';
      mask.style.display = 'flex';
      mask.innerHTML =
        '<div class="wbs-modal">' +
        '<div class="wbs-modal-title">' + def.confirmTitle + '</div>' +
        '<div class="wbs-modal-body" style="white-space:pre-line">' + def.confirmBody + '</div>' +
        // 2026-09-30【BUG3 修复】：这些开关不是「插件自己的提示」，而是**直接改写 WorkBuddy 的权限配置**
        // （见 daemon 的 applyNoDisturbSwitch）。开启后官方**不会再弹出**对应的授权/确认选项 ——
        // 审批是在配置层被绕过的，不是弹窗被谁吞掉。用户报的「该弹选项时不弹」绝大多数就是它，
        // 所以必须在「开启前」把后果写清楚，而不是等用户以为是故障。
        '<div class="wbs-modal-body" style="white-space:pre-line;margin-top:8px;padding:8px 10px;border-radius:6px;'
        + 'background:rgba(255,193,7,.14);border:1px solid rgba(255,193,7,.38);font-size:12px">'
        + '开启后，WorkBuddy 将<b>不再弹出</b>对应的授权 / 确认选项（本开关直接改写官方权限配置）。</div>' +
        '<div class="wbs-modal-actions">' +
        '<button class="wbs-modal-btn" type="button" data-nd-act="cancel">再想想</button>' +
        '<button class="wbs-modal-btn wbs-modal-danger" type="button" data-nd-act="ok">' + def.confirmAction + '</button>' +
        '</div></div>';
      function cleanup() {
        mask.removeEventListener('click', onClick);
        if (mask.parentNode) mask.parentNode.removeChild(mask);
      }
      function onClick(e) {
        if (e.target === mask) { cleanup(); onCancel && onCancel(); return; }
        var act = e.target.getAttribute && e.target.getAttribute('data-nd-act');
        if (act === 'cancel') { cleanup(); onCancel && onCancel(); }
        else if (act === 'ok') { cleanup(); onOk && onOk(); }
      }
      mask.addEventListener('click', onClick);
      // 面板容器：弹窗只覆盖面板区域（面板中间），不盖住 WorkBuddy 窗口
      var panel = root && root.querySelector('.wbs-panel');
      (panel || root || document.body).appendChild(mask);
    }

    /** 从 daemon 拉开关状态并同步 UI（含自动点允许 observer 启停） */
    function syncNoDisturb() {
      api('/api/no-disturb')
        .then(function (d) {
          if (d && d.ok && d.switches) applyNoDisturbState(d.switches, d.applied);
        })
        .catch(function () {});
    }
    function applyNoDisturbState(switches, applied) {
      if (!switches || typeof switches !== 'object') return;
      var n = 0;
      var stale = 0;
      for (var i = 0; i < ND_DEFS.length; i++) {
        var def = ND_DEFS[i];
        var sw = ndSwitchEl(def.id);
        var on = !!switches[def.name];
        if (sw) sw.checked = on;
        if (on) n++;
        // 2026-09-30【BUG3 修复】：`switches` 是「意图」（settings.wbs.noDisturb.state），
        // `applied` 是「官方配置里到底有没有对应项」。两者会脱节 —— 实测到过
        // state.outsideWrite=true 而 sandbox.extraAllowWrite 里一条都不在，面板却显示「已开启」
        // ⇒ 用户以为开了、实际没生效。这里**只做提示**，绝不擅自改写配置。
        var notApplied = !!(on && applied && applied[def.name] === false);
        if (notApplied) stale++;
        var wrap = sw && sw.closest ? sw.closest('label,.wbs-switch,.wbs-nd-row,.wbs-row') : null;
        if (wrap) {
          if (notApplied) wrap.setAttribute('title', '显示为已开启，但官方权限配置里没有对应项 —— 该开关实际未生效；关一次再打开可重新应用。');
          else wrap.removeAttribute('title');
        }
      }
      ndEnabledCount = n;
      ndRefreshCount(stale);
      // 批量总开关：全部开启时才为 true
      var allSw = enhancePane && enhancePane.querySelector('#wbs-nd-all');
      if (allSw) allSw.checked = n === ND_DEFS.length;
      if (switches.autoApprove) startNoDisturbAutoApprove();
      else stopNoDisturbAutoApprove();
    }

    /* ———— 持续会话 · 会话异常中断（Auto-Continue 监控，macOS only）————
     * 状态机：IDLE → WATCHING（发现新助手消息）→ SETTLING → JUDGED。
     * 终局信号 = 助手消息底部操作区出现 feedback 元素（[class*="assistantFeedback"]，任务无论成败都会渲染），
     *          出现并经短缓冲（AC_FB_SETTLE_MS）稳定后：正文块末尾有完成标记 = 完成；无标记 = 异常 → 发送「如果未完成，继续执行；已完成则回复"已完成"」。
     * 兜底：feedback 选择器失效时，消息静默超过 AC_IDLE_FALLBACK_MS 也判定一次。
     * 只处理开关开启后新出现的回复；同一条只触发一次（judgedMessages）；generation 隔离旧回调。 */
    var AC_SETTLE_MS = 800;           // 判定轮询间隔（feedback 出现后/等待期间）
    var AC_FB_SETTLE_MS = 3000;       // feedback 出现后的 3 秒静默缓冲：等操作按钮区和正文彻底稳定再判定
    var AC_IDLE_FALLBACK_MS = 60000;  // DOM 兜底：feedback 一直未出现时，消息静默超过此时长才判定
    var AC_CONTROLLER_SETTLE_MS = 8000; // store 显示已空闲但 assistant 尚未 terminal 时的防抖窗口
    var AC_RETRY_DELAY_MS = 300;      // 发送失败重试间隔
    var AC_MAX_SEND_ATTEMPTS = 2;     // 同一回复最多发送尝试次数（首次+1 重试）
    var AC_STRICT_MARKER = '\u200B\u200B\u2060'; // 严格三连完成标记
    var AC_CONTINUE_TEXT = '如果未完成，继续执行；已完成则回复"已完成"';
    var AC_HEARTBEAT_MS = 5000;       // controller/会话区存活体检

    var acCtx = {
      generation: 0,
      controller: null,
      controllerUnsubs: null,
      controllerLastVersion: -1,
      controllerLastBusy: false,
      controllerIdleAt: 0,
      sessionRoot: null,
      observer: null,
      settleTimer: null,
      heartbeat: null,
      activeMessage: null,
      judgedMessages: null,   // Set<消息签名>：同一条消息只判定/触发一次（签名判重，虚拟列表重建可免疫）
      baselineMessages: null,
      lastMutationAt: 0,
      lastActiveTxt: '',
      lastMsgCount: 0,   // 上次观察到的助手消息数：新增消息 = 新回复；数量的增减而非元素重建可区分"切会话回放"
      sessionSig: '',    // 会话身份签名（URL + 首条用户消息）：变化 = 切换会话 → 重新校准基准，不触发
      feedbackSeen: false, // 当前消息是否已出现操作区（feedback）终局信号
      feedbackAt: 0,       // feedback 出现时间戳
      baselineAssistantKey: '', // 当前会话「切换后/开启后」最后一条已有助手消息的稳定 key（baseline，绝不判定）
      awaitingNewReply: false,  // 是否仍在等待新回复：为 true 时 baseline 消息的 feedback/文本变化/重排均不解除判定，不安排 settle
    };
    // sessionStore 在 terminal 状态落地后会清空 error。短暂保留结构化白名单，
    // 让同一轮 subscriber 回调仍能识别 6004/14018，而不保存原始错误正文。
    var acErrorSnapshots = Object.create(null);
    var acRateLimitRecorded = Object.create(null);
    var acCurrentUidPromise = null;
    var acRunning = false;
    var acStatusTimer = null;
    var acMonitorRegistry = createSessionMonitorRegistry({ maxLogs: 180 });
    var acMulti = {
      generation: 0,
      sessions: Object.create(null),
      discoveryTimer: null,
      sessionResource: null,
      sessionResourceUnsubscribe: null,
      sessionResourceRetryAt: 0,
      sidebarReconcileAt: 0,
    };

    /** 状态机可视化日志：只写入当前 renderer 的有界内存，不落盘、不发送到 daemon。 */
    var AC_LOG_MAX = 150;
    var acLogLines = [];
    var acLogLastKeyTs = {};
    function acLogLine(msg, extra) {
      var now = new Date();
      var t = now.toTimeString().slice(0, 8) + '.' + String(now.getMilliseconds()).padStart(3, '0');
      return '[' + t + '] ' + msg + (extra ? ' | ' + JSON.stringify(extra).slice(0, 200) : '');
    }
    function acLog(msg, extra) {
      var line = acLogLine(msg, extra);
      acLogLines.push(line);
      if (acLogLines.length > AC_LOG_MAX) acLogLines.shift();
      try {
        var pre = enhancePane && enhancePane.querySelector('#wbs-ac-log');
        if (pre) { pre.textContent = acLogLines.join('\n'); pre.scrollTop = pre.scrollHeight; }
      } catch (e) {}
    }
    /** 限频日志：同一 key 在窗口内最多打一条（流式 mutation 每帧都打会刷屏） */
    function acLogR(key, msg, extra, windowMs) {
      var w = windowMs || 400;
      var last = acLogLastKeyTs[key] || 0;
      var now = Date.now();
      if (now - last < w) return;
      acLogLastKeyTs[key] = now;
      acLog(msg, extra);
    }

    function acSessionTitle(controller) {
      try {
        var view = controller && typeof controller.getSessionViewState === 'function'
          ? controller.getSessionViewState() : null;
        return String((view && (view.title || view.name)) || '').slice(0, 120);
      } catch (_) { return ''; }
    }

    function acMonitorLog(sessionId, event, detail) {
      if (!sessionId) return;
      acMonitorRegistry.append(sessionId, event, detail || {});
      acScheduleMonitorLogRender();
    }

    var acMonitorLogFrame = null;
    function acScheduleMonitorLogRender() {
      if (acMonitorLogFrame != null) return;
      var raf = window.requestAnimationFrame || function (fn) { return setTimeout(fn, 40); };
      acMonitorLogFrame = raf(function () {
        acMonitorLogFrame = null;
        acRenderLog();
        acRenderMonitorLogModal();
      });
    }

    function acResetState() {
      var c = acCtx;
      c.generation++;
      if (c.settleTimer) { clearTimeout(c.settleTimer); c.settleTimer = null; }
      if (c.observer) { try { c.observer.disconnect(); } catch (e) {} c.observer = null; }
      if (Array.isArray(c.controllerUnsubs)) {
        for (var ui = 0; ui < c.controllerUnsubs.length; ui++) {
          try { c.controllerUnsubs[ui](); } catch (e) {}
        }
      }
      c.controller = null;
      c.controllerUnsubs = null;
      c.controllerLastVersion = -1;
      c.controllerLastBusy = false;
      c.controllerIdleAt = 0;
      c.sessionRoot = null;
      c.activeMessage = null;
      c.judgedMessages = new Set();
      c.baselineMessages = new WeakSet();
      c.lastMutationAt = 0;
      c.lastActiveTxt = '';
      c.lastMsgCount = 0;
      c.sessionSig = '';
      c.feedbackSeen = false;
      c.feedbackAt = 0;
      c.baselineAssistantKey = '';
      c.awaitingNewReply = false;
    }

    /* 监控状态常驻展示：开关开启期间卡片标题右侧固定显示「监控激活会话中」 */
    var acStatusVisible = false;
    var acLimitToastSeen = Object.create(null);
    function acShowStatus() {
      acStatusVisible = true;
      if (acStatusTimer) { clearTimeout(acStatusTimer); acStatusTimer = null; } // 清掉弱提示残留定时
      var st = enhancePane && enhancePane.querySelector('#wbs-ac-status');
      if (st) st.textContent = '监控激活会话中';
    }
    function acHideStatus() {
      acStatusVisible = false;
      var st = enhancePane && enhancePane.querySelector('#wbs-ac-status');
      if (st) st.textContent = '';
    }
    function acStartStatusAnim() { acShowStatus(); } // 兼容旧调用名（固定展示）
    function acStopStatusAnim() { acHideStatus(); }

    /** 弱提示：复用卡片标题右侧的 wbs-ac-status 小字，4s 后自动清除；若状态常驻显示则暂停，提示结束恢复 */
    function acWeak(msg) {
      var restore = acStatusVisible;
      acStatusVisible = false;
      var st = enhancePane && enhancePane.querySelector('#wbs-ac-status');
      if (st) st.textContent = msg;
      if (acStatusTimer) clearTimeout(acStatusTimer);
      acStatusTimer = setTimeout(function () {
        var s = enhancePane && enhancePane.querySelector('#wbs-ac-status');
        if (s && s.textContent === msg) s.textContent = '';
        if (acRunning && restore) acShowStatus(); // 弱提示结束恢复状态常驻
      }, 4000);
    }

    function acNotifyLimit(snapshot) {
      if (!snapshot || (!snapshot.rateLimited && !snapshot.quotaExhausted)) return;
      var reason = snapshot.rateLimited ? 'model-rate-limited' : 'quota-exhausted';
      var key = [snapshot.conversationId || '', snapshot.assistantId || '', reason, snapshot.errorResetAt || ''].join('|');
      if (acLimitToastSeen[key]) return;
      acLimitToastSeen[key] = true;
      var message = wbsTranslateString(
        snapshot.rateLimited ? '当前模型已触发频率限制，已停止自动发送' : '当前账号积分已耗尽',
        WBS_LANGUAGE
      );
      if (snapshot.rateLimited) {
        var model = String(snapshot.errorModelName || snapshot.errorRequestModelId || '').trim();
        if (model) message += '，' + wbsTranslateString('模型：', WBS_LANGUAGE) + model;
        if (snapshot.errorResetAt) {
          message += '，' + wbsTranslateString('预计解封：', WBS_LANGUAGE) + fmtDateTime(snapshot.errorResetAt);
        }
      }
      toast(message, true, root);
    }

    /** 取正文块：内容容器直接子块中排除 widget/推理/元信息折叠，优先最后一段文本内容块（_assistantTextContent/markdown） */
    function acPickBodyBlock(contentEl) {
      if (!contentEl || !contentEl.children || !contentEl.children.length) return contentEl;
      var children = contentEl.children;
      var picked = null;
      for (var i = 0; i < children.length; i++) {
        var el = children[i];
        var cls = typeof el.className === 'string' ? el.className : '';
        if (/_widget|widgetRenderer|_assistantReasoning|_metaFold|_collapse/i.test(cls)) continue; // 非正文块跳过
        if (/_assistantTextContent|_assistantText|_markdown|markdown/i.test(cls)) picked = el; // 正文文本段优先
        else if (!picked) picked = el; // 兜底：第一个非跳过块
      }
      return picked || children[children.length - 1];
    }

    /** 完成标记判定：正文文本末尾（去除可见空白后）为严格三连标记 或 任一零宽字符。
     * 可见转义文本（\u200b 字面）不算。Rule1 v2：Markdown 链接引用定义完成标记，
     * 匹配消息末尾的 [wbs-reply-done]: … 行（渲染不可见）。 */
    function acHasMarker(text) {
      if (typeof text !== 'string' || !text.length) return false;
      var t = text.replace(/[ \t\r\n\f\v\u00A0]+$/, ''); // 只去除可见空白，保留零宽字符（含 U+FEFF）
      if (!t.length) return false;
      if (t.slice(-AC_STRICT_MARKER.length) === AC_STRICT_MARKER) return true;
      if (/[\u200B\uFEFF\u2060\u200D]$/.test(t)) return true;
      if (/(^|\n)\s*\[wbs-reply-done\]:\s*[^\n]*$/im.test(t)) return true;
      return false;
    }

    function acHasCompletionActions(row) {
      if (!row || !row.querySelectorAll) return false;
      var controls = row.querySelectorAll('button,[role="button"]');
      for (var i = 0; i < controls.length; i++) {
        var el = controls[i];
        if (typeof isVisibleHealthNode === 'function') {
          if (!isVisibleHealthNode(el)) continue;
        } else if (el.offsetParent === null) continue;
        var text = [el.innerText, el.getAttribute('aria-label'), el.getAttribute('title'), el.className]
          .join(' ').replace(/\s+/g, ' ');
        if (/(^|\s)(copy|复制|regenerate|重新生成|retry|重试|read aloud|朗读)(\s|$)/i.test(text) ||
            /_copyButton_|_ratingButton_|_actionButton_|_shareButton_|_moreButton_/i.test(String(el.className || ''))) return true;
      }
      return false;
    }

    // A9：把「切换前正在看的会话」带给 daemon。daemon 侧**必须**用会话索引证明它属于
    // 正在被替换的源账号才准用（投影未刷新时这个 id 可能是别的账号的残留）。
    // 读不到就返回空串 —— 不能为了「带上一个 id」把切换本身拖挂。
    function acSwitchConversationId() {
      try {
        var compat = window.__wbsWorkBuddyCompat;
        if (!compat || typeof compat.getSelectedConversationId !== "function") return "";
        return String(compat.getSelectedConversationId(document) || "").trim();
      } catch (_) { return ""; }
    }

    function acHasErrorSignal(row) {
      if (!row || !row.querySelectorAll) return false;
      var errors = row.querySelectorAll('[role="alert"],[class*="errorBanner"],[class*="_error_"],[class*="failed"],[class*="Failed"]');
      for (var i = 0; i < errors.length; i++) {
        var error = errors[i];
        if (error.closest && error.closest('.wbs-root')) continue;
        if (typeof isVisibleHealthNode === 'function' && !isVisibleHealthNode(error)) continue;
        if (error.offsetParent === null && !(error.getBoundingClientRect && error.getBoundingClientRect().width)) continue;
        var text = (error.textContent || '').replace(/\s+/g, ' ').trim();
        if (text && /(错误|失败|重试|超时|限流|error|failed|retry|timeout|rate limit)/i.test(text)) return true;
      }
      return false;
    }

    function acLooksTruncated(text) {
      var t = String(text || '').replace(/[ \t\r\n\f\v\u00A0]+$/, '');
      // Punctuation alone is not interruption evidence: a normal answer may end in
      // a comma/colon while introducing a list. Keep only explicit continuation
      // language and ellipsis, which are useful fallback signals when error UI is absent.
      return /(\.\.\.|…|正在$|等待$|调用$|执行$|结果如下[:：]?$)/.test(t);
    }

    function acReplyDecision(row, content, text) {
      return classifyAutoContinueReply({
        observed: !!text,
        hasCompletionActions: acHasCompletionActions(row),
        completionMarker: acHasMarker(text),
        error: acHasErrorSignal(row),
        looksTruncated: acLooksTruncated(text),
      });
    }

    /** 忙碌判定：仅匹配"停止生成"类精确信号（宽泛 stop/loading 会命中 _loadingWithCredit 等常驻元素，导致永不发送）；
     *  只认「可见 + 未隐藏 + 未禁用」的元素，避免把隐藏残留的停止按钮误判为忙碌 */
    function acIsBusyEl(sessionRoot) {
      if (!sessionRoot) return null;
      // querySelectorAll 遍历：跳过隐藏/aria-hidden/disabled 的匹配元素，返回第一个真实有效的停止信号
      var els = sessionRoot.querySelectorAll(
        '[aria-label*="停止"],[title*="停止"],[class*="stopGenerate"],[class*="StopGenerate"],' +
        '[class*="stopButton"],[class*="StopButton"],[class*="stopEmit"],[class*="_generating"],[class*="_Generating"]'
      );
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el.offsetParent === null) continue;                 // 不可见（display:none / 已卸载区域）
        if (el.getAttribute('aria-hidden') === 'true') continue; // 对辅助技术隐藏
        if (el.hasAttribute('disabled') || el.disabled) continue; // 禁用态不算工作中
        return el;
      }
      return null;
    }
    function acIsBusy(sessionRoot) {
      return !!acIsBusyEl(sessionRoot);
    }

    /** 定位输入框：优先 textarea，其次 contenteditable；必须可见 */
    function acFindComposer(sessionRoot) {
      if (!sessionRoot) return null;
      var ta = sessionRoot.querySelector('textarea');
      if (ta && ta.offsetParent !== null) return { el: ta, type: 'textarea' };
      var ce = sessionRoot.querySelector('[contenteditable="true"]');
      if (ce && ce.offsetParent !== null) return { el: ce, type: 'contenteditable' };
      return null;
    }
    function acComposerText(composer) {
      if (!composer) return '';
      if (composer.type === 'textarea') return composer.el.value || '';
      // contenteditable（Slate）：克隆后剔除 data-slate-placeholder 占位节点，避免空态误判为"有内容"
      try {
        var clone = composer.el.cloneNode(true);
        var ph = clone.querySelectorAll('[data-slate-placeholder]');
        for (var i = 0; i < ph.length; i++) { var p = ph[i]; if (p.parentNode) p.parentNode.removeChild(p); }
        return clone.textContent || '';
      } catch (e) { return composer.el.textContent || ''; }
    }

    /** 定位发送按钮：最后一个可见、带 send/发送 语义的按钮 */
    function acFindSendButton(sessionRoot) {
      if (!sessionRoot) return null;
      var btns = sessionRoot.querySelectorAll('button');
      var last = null;
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        if (b.offsetParent === null) continue;
        var aria = (b.getAttribute('aria-label') || '').toLowerCase();
        var title = (b.getAttribute('title') || '').toLowerCase();
        var cls = typeof b.className === 'string' ? b.className : '';
        if (/send|发送/.test(aria) || /send|发送/.test(title) || /\bsend\b/i.test(cls)) last = b;
      }
      return last;
    }

    /** 写入输入框（React 合成事件需 native setter；contenteditable/Slate 用插入文本） */
    function acSetValue(composer, text) {
      if (!composer) return;
      if (composer.type === 'textarea') {
        var setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
        try { setter.call(composer.el, text); } catch (e) { composer.el.value = text; }
        composer.el.dispatchEvent(new Event('input', { bubbles: true }));
        composer.el.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        try {
          composer.el.focus();
          var sel = window.getSelection();
          var range = document.createRange();
          range.selectNodeContents(composer.el);
          sel.removeAllRanges();
          sel.addRange(range);
          document.execCommand('delete'); // 先清空（含占位符），避免插入内容与占位文本堆叠
          document.execCommand('insertText', false, text);
          composer.el.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }));
        } catch (e) {}
      }
    }
    function acPressEnter(el) {
      try {
        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
        el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
      } catch (e) {}
    }

    /** 官方 assistant 消息 ID：.cb-assistant-message 的 data-message-request-id；取不到返回 null。
     *  用于 baseline 解锁/切换识别——只认官方 ID，绝不回退文本签名（文本变化不得视为新回复） */
    function acAssistantMsgId(content) {
      if (!content) return null;
      try {
        var row = content.closest ? content.closest('.cb-assistant-message') : null;
        var mid = row && row.getAttribute('data-message-request-id');
        return mid || null;
      } catch (e) { return null; }
    }

    /** 消息稳定签名：正文规范化文本截断——DOM 虚拟列表重建后签名不变，可稳定判重（judgedMessages 用签名而非节点引用） */
    function acMsgSignature(content) {
      if (!content) return '';
      try {
        // 优先使用官方稳定消息 ID（.cb-assistant-message 的 data-message-request-id）：
        // 唯一、不碰撞、虚拟列表重建后属性仍在；重新生成会换新 ID = 重新判定，语义正确
        var row = content.closest ? content.closest('.cb-assistant-message') : null;
        var mid = row && row.getAttribute('data-message-request-id');
        if (mid) return 'id:' + mid;
        // 回退（无 ID 的旧 DOM）：len + 前96 + 后96，防模板前缀碰撞
        var body = acPickBodyBlock(content) || content;
        var t = (body.textContent || '').replace(/\s+/g, ' ').trim();
        if (!t) return '';
        return t.length + ':' + t.slice(0, 96) + ':' + t.slice(-96);
      } catch (e) { return ''; }
    }

    /** 用户消息快照（发送前后对比，作为真实发送证据） */
    function acUserMsgSnapshot(sessionRoot) {
      try {
        // 用户消息稳定 ID：.cb-user-message 外层 id="user-message-<uuid>"（官方唯一，比数量/文本更可靠）
        var ms = sessionRoot.querySelectorAll('.cb-user-message[id], [id^="user-message-"]');
        if (!ms.length) ms = sessionRoot.querySelectorAll('.cb-user-message, [class*="_userMessage_"]');
        var text = '';
        var lastId = '';
        var ids = [];
        for (var qi = 0; qi < ms.length; qi++) {
          var idv = ms[qi].getAttribute('id');
          if (idv) ids.push(idv);
        }
        if (ms.length) {
          var last = ms[ms.length - 1];
          lastId = last.getAttribute('id') || '';
          var pick = last.querySelector('[class*="_userMessageText_"]') || last;
          text = (pick.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
        }
        return { count: ms.length, last: text, lastId: lastId, ids: ids };
      } catch (e) { return null; }
    }

    function acControllerComposerEmpty() {
      var editor = findComposer();
      if (!editor) return true; // controller 直发不依赖 DOM；无 editor 时不阻塞
      try { return !composerHasContent(editor); } catch (e) { return false; }
    }

    /** 优先走 ConversationController.sendPrompt：同一层接口同时服务 WorkBuddy/WorkBuddy AI，
     *  不依赖输入框 DOM 与 CDP。只有控制器缺失/调用失败时才回退旧发送链。 */
    function acSendViaController(gen, controller, assistantId) {
      if (gen !== acCtx.generation || !controller || typeof controller.sendPrompt !== 'function') return false;
      var activeId = acActiveConversationId();
      if (activeId && String(activeId) !== String(controller.conversationId || '')) {
        acLog('controller-send-session-mismatch', { activeId: activeId, controllerId: controller.conversationId || '' });
        acStartMonitor();
        return true;
      }
      var view;
      try { view = controller.getSessionViewState(); } catch (e) { return false; }
      if (!view || view.isBusy || view.isRunActive || view.isTurnActive || view.isPending || view.isSending) {
        acLog('controller-send-busy-skip', { assistantId: assistantId || '', state: view && view.state });
        return true;
      }
      if (!acControllerComposerEmpty()) {
        acLog('composer-busy-abandon');
        acWeak('输入框非空，已放弃自动发送，避免覆盖你的输入');
        return true;
      }
      toast('检测到会话异常中断，即将自动发送「' + AC_CONTINUE_TEXT + '」', false, root);
      acLog('controller-send-call', { assistantId: assistantId || '' });
      var sendPromise;
      try {
        sendPromise = controller.sendPrompt({ blocks: [{ type: 'text', text: AC_CONTINUE_TEXT }] }, {
          _meta: { 'codebuddy.ai': { source: 'workdaddy-auto-continue' } },
        });
      } catch (e) {
        acLog('controller-send-throw', { err: (e && e.message) || '?' });
        acWeak('底层发送失败，请手动发送');
        return true;
      }
      Promise.resolve(sendPromise).then(function (result) {
        if (gen !== acCtx.generation) return;
        if (result && result.ok === false) throw new Error((result.error && result.error.message) || 'controller-send-rejected');
        acLog('controller-send-ok', { assistantId: assistantId || '' });
        acWeak('已发送「' + AC_CONTINUE_TEXT + '」');
      }).catch(function (e) {
        if (gen !== acCtx.generation) return;
        // Promise 拒绝不代表底层一定未接受请求；自动二次走 DOM/CDP 可能重复发送。
        // 保守停止并提示人工确认，只有 controller 本身完全不存在时才使用旧发送链。
        acLog('controller-send-unconfirmed', { err: (e && e.message) || '?' });
        acWeak('底层发送结果未确认，为避免重复消息已停止重试，请检查会话');
      });
      return true;
    }

    /** 发送主流程：检测到异常中断先 toast 预告，记录发送前用户消息快照，然后发送固定文案 */
    function acSendContinue(gen, sessionRoot, activeMessage, skipController) {
      if (gen !== acCtx.generation) return;
      if (!skipController && acSendViaController(gen, acCtx.controller, activeMessage && acAssistantMsgId(activeMessage))) return;
      if (!sessionRoot || !document.body.contains(sessionRoot)) return;
      if (!activeMessage || !document.body.contains(activeMessage)) return;
      var composer = acFindComposer(sessionRoot);
      if (!composer) { acLog('no-composer'); acWeak('未找到输入框'); return; }
      if (acIsBusy(sessionRoot)) {
        var busyEl = acIsBusyEl(sessionRoot);
        acLog('busy-skip', { el: busyEl ? String(busyEl.className).slice(0, 50) : '?' });
        return; // 仍在生成：不提示不发送
      }
      toast('检测到会话异常中断，即将自动发送「' + AC_CONTINUE_TEXT + '」', false, root);
      acLog('toast-shown', { gen: gen, composer: composer.type });
      // 局部发送上下文（快照+会话签名+generation）：贯穿本次发送与验证，防并发发送互相覆盖、防切会话误证
      var sendCtx = {
        snap: acUserMsgSnapshot(sessionRoot),
        sig: acSessionSig(sessionRoot),
        gen: gen,
      };
      var txt = acComposerText(composer).trim();
      if (txt !== '') {
        // 用户正在输入：轮询最多 2s 等待清空，仍非空则放弃，绝不覆盖用户内容
        var waitUntil = Date.now() + 2000;
        (function tryWait() {
          if (gen !== acCtx.generation) return;
          if (!acComposerText(composer).trim()) { acDoSend(gen, sessionRoot, composer, 0, sendCtx); return; }
          if (Date.now() < waitUntil) { setTimeout(tryWait, 200); return; }
          acLog('composer-busy-abandon');
          acWeak('输入框非空，已放弃自动发送，避免覆盖你的输入');
        })();
      } else {
        acDoSend(gen, sessionRoot, composer, 0, sendCtx);
      }
    }
    /** 发送：统一走 daemon CDP 真实输入（聚焦→全选→插入「如果未完成，继续执行；已完成则回复"已完成"」→真实 Enter，isTrusted Slate 必然响应）。
     *  CDP 失败才兜底：按钮可用（存在且未禁用）则先写入固定文案再点按钮；最后手段为本地模拟填写+合成 Enter。 */
    function acDoSend(gen, sessionRoot, composer, attempt, sendCtx) {
      if (gen !== acCtx.generation) return;
      acLog('send-cdp-call', { attempt: attempt });
      api('/api/auto-continue-send', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      }).then(function (d) {
        if (gen !== acCtx.generation) return;
        if (!d || !d.ok) throw new Error((d && d.error) || 'cdp-send-failed');
        acLog('cdp-send-ok');
        acVerifySent(gen, sessionRoot, composer, attempt, sendCtx);
      }).catch(function (e) {
        if (gen !== acCtx.generation) return;
        acLog('cdp-send-fail-fallback', { err: (e && e.message) || '?' });
        var btn = acFindSendButton(sessionRoot);
        if (btn && !btn.disabled && !btn.hasAttribute('disabled') && btn.getAttribute('aria-disabled') !== 'true') {
          // 兜底点按钮前必须先写入固定文案（空输入框点发送 = 什么都没发）
          acSetValue(composer, AC_CONTINUE_TEXT);
          setTimeout(function () {
            if (gen !== acCtx.generation) return;
            acLog('send-btn-click', { attempt: attempt });
            btn.click();
            acVerifySent(gen, sessionRoot, composer, attempt, sendCtx);
          }, 80);
          return;
        }
        acSetValue(composer, AC_CONTINUE_TEXT);
        setTimeout(function () {
          if (gen !== acCtx.generation) return;
          acLog('send-synthetic-enter', { attempt: attempt });
          acPressEnter(composer.el);
          acVerifySent(gen, sessionRoot, composer, attempt, sendCtx);
        }, 100);
      });
    }
    /** 发送结果验证：必须观测到真实发送证据——用户消息数增加，或末条文本变化且包含固定文案。
     *  仅凭「输入框清空」不算成功（空输入框点发送=没发也清空）；证据缺失则重试，超时按失败汇报。 */
    function acVerifySent(gen, sessionRoot, composer, attempt, sendCtx) {
      var before = sendCtx && sendCtx.snap;
      if (!before) { acLog('send-no-snapshot'); return; }
      var pollAt = Date.now();
      (function poll() {
        if (gen !== acCtx.generation) return;
        // 验证期间会话切换：本发送上下文已失效，立即终止——不重试、不提示成功（防把新会话消息误当证据）
        if (sendCtx && sendCtx.sig && acSessionSig(sessionRoot) !== sendCtx.sig) {
          acLog('send-abort-session-switch');
          return;
        }
        if (attempt >= AC_MAX_SEND_ATTEMPTS) { acLog('send-failed-attempts', { attempt: attempt }); acWeak('自动发送失败，请手动点击发送'); return; }
        var snap = acUserMsgSnapshot(sessionRoot);
        // 新消息 ID 证据：snap 可能为 null（DOM 异常）；空 ID（降级 DOM 无官方 id）不得当新 ID——
        // 必须 snap/lastId/ids 三者齐全且非空，且 lastId 不在发送前 id 集中
        var newId = !!(snap && snap.lastId && before && Array.isArray(before.ids) &&
          before.ids.length && snap.lastId && before.ids.indexOf(snap.lastId) < 0);
        var fresh = snap && before && snap.last &&
          snap.last.indexOf('如果未完成，继续执行；已完成则回复"已完成"') >= 0 &&
          (newId || snap.count > before.count || (before.last && snap.last !== before.last));
        if (fresh) { // 真实证据：出现了包含固定文案的新用户消息
          acLog('send-verified-ok', { attempt: attempt, count: snap.count });
          acWeak('已发送「如果未完成，继续执行；已完成则回复"已完成"」');
          return;
        }
        if (Date.now() - pollAt > 7000) {
          if (!acComposerText(composer).trim()) {
            // 输入框已空但证据未到：很大可能是发送成功、WorkBuddy 渲染延迟 → 延长观察窗口，绝不重发（防重复消息）
            acLog('send-wait-evidence', { ms: Date.now() - pollAt });
            if (Date.now() - pollAt > 15000) {
              // 无 sent 证据绝不能呈现为成功：提示未确认结果、已停止重试（避免重复消息）
              acLog('send-evidence-timeout', { attempt: attempt });
              acWeak('未能确认自动发送结果，请检查会话；为避免重复消息，已停止重试');
              return;
            }
            setTimeout(poll, 1000);
            return;
          }
          // composer 仍非空 = 确实没发出去 → 重试
          acLog('send-retry', { attempt: attempt, count: snap && snap.count });
          acDoSend(gen, sessionRoot, composer, attempt + 1, sendCtx);
          return;
        }
        setTimeout(poll, 500);
      })();
    }

    /** 该消息是否为「用户主动取消」：内容容器带 cb-user-cancelled-indicator → 不发送继续，仅记日志 */
    function acUserCancelled(row) {
      return !!row && !!row.querySelector('[class*="user-cancelled-indicator"],[class*="UserCancelled"]');
    }

    /** 从 React fiber 上找当前 ConversationController。只依赖稳定能力形状，不依赖类名/hash；
     * WorkBuddy 与 WorkBuddy AI 若采用同一 controller 均走此路径。 */
    function acFindConversationController() {
      try {
        var activeId = acActiveConversationId();
        var roots = [
          activeId ? document.querySelector('.cr-document[data-root-id="' + String(activeId).replace(/"/g, '\\"') + '"]') : null,
          document.querySelector('.conversation-shell'),
          document.querySelector('.chat-container'),
          document.querySelector('#root > div'),
        ].filter(Boolean);
        var fallback = null;
        for (var ri = 0; ri < roots.length; ri++) {
          var stack = [roots[ri]], guard = 0;
          while (stack.length && guard++ < 450) {
            var el = stack.pop();
            if (!el) continue;
            for (var key in el) {
              if (key.indexOf('__reactFiber$') !== 0 && key.indexOf('__reactInternalInstance') !== 0) continue;
              var cur = el[key], seen = 0;
              while (cur && seen++ < 650) {
                var props = cur.memoizedProps;
                // WorkBuddy classic stores the controller in props.value, while
                // the AI/new-teams renderer exposes the same capability-shaped
                // object as props.controller or props.adapter. Inspect all three
                // so the structured error monitor is actually started in both
                // clients; this does not depend on composer button state.
                var candidates = props && [props.value, props.controller, props.adapter];
                for (var candi = 0; candidates && candi < candidates.length; candi++) {
                  var controller = candidates[candi];
                  if (controller && controller.conversationId && controller.messageStore && controller.sessionStore &&
                      typeof controller.messageStore.getState === 'function' &&
                      typeof controller.sessionStore.getState === 'function' &&
                      typeof controller.getSessionViewState === 'function') {
                    if (!fallback) fallback = controller;
                    if (!activeId || String(controller.conversationId) === String(activeId)) return controller;
                  }
                }
                cur = cur.return;
              }
              break;
            }
            var children = el.children || [];
            for (var ci = 0; ci < children.length; ci++) stack.push(children[ci]);
          }
        }
        // 已知 activeId 时绝不返回其他会话的 fallback controller，避免切换会话后绑定/发送到旧会话。
        return activeId ? null : fallback;
      } catch (e) { return null; }
    }

    function acCaptureControllerError(controller) {
      if (!controller || !controller.conversationId || !controller.sessionStore || typeof controller.sessionStore.getState !== 'function') return null;
      try {
        var state = controller.sessionStore.getState() || {};
        var normalized = normalizeAutoContinueError(state.error || state.warning);
        if (!normalized) return null;
        var key = String(controller.conversationId);
        var messageState = controller.messageStore && controller.messageStore.getState ? controller.messageStore.getState() : {};
        var latest = selectAutoContinueAssistant(messageState);
        acErrorSnapshots[key] = { error: normalized, assistantId: latest && String(latest.id || latest.requestId || '') };
        return normalized;
      } catch (_) { return null; }
    }

    function acRecordModelRateLimit(snapshot) {
      // 6000/140xx 是额度/用量限制：不改 rateLimited 的自动续跑语义，但要按同一份码表落限流徽标记录。
      if (!snapshot || !(snapshot.rateLimited || snapshot.modelLimit)) return;
      var modelId = String(snapshot.errorRequestModelId || 'unknown-model').slice(0, 160);
      var code = Number(snapshot.errorCode);
      if (!acCurrentUidPromise) acCurrentUidPromise = api('/api/current').then(function (current) { return String(current && current.uid || '').trim(); }).catch(function () { return ''; });
      var owner = acCurrentUidPromise;
      return owner.then(function (uid) {
        if (owner !== acCurrentUidPromise) return;
        if (!uid) { acCurrentUidPromise = null; return; }
        var signature = [uid, snapshot.conversationId, snapshot.assistantId, modelId, code, snapshot.errorResetAt || ''].join('|');
        var records = acRateLimitRecorded;
        if (records[signature] > Date.now()) return;
        records[signature] = Infinity; // Coalesce only while the request is in flight.
        return api('/api/model-rate-limit', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            uid: uid,
            modelId: modelId,
            modelName: snapshot.errorModelName || modelId,
            resetAt: snapshot.errorResetAt || null,
            reasonCode: AUTO_CONTINUE_QUOTA_CODES[code] === true ? code : (snapshot.rateLimited ? 6004 : null),
            source: 'renderer-error',
          }),
        }).then(function (result) {
          if (!result || !result.ok || result.skipped) throw new Error('not recorded');
          if (owner !== acCurrentUidPromise) return;
          try { window.dispatchEvent(new Event('workdaddy:accounts-updated')); } catch (_) {}
        }).catch(function () {
          records[signature] = Date.now() + 3000;
        });
      });
    }

    function acControllerSnapshot(controller) {
      if (!controller) return null;
      try {
        var session = controller.getSessionViewState();
        var messageState = controller.messageStore.getState();
        var assistant = selectAutoContinueAssistant(messageState);
        var errorView = typeof controller.getErrorViewState === 'function' ? controller.getErrorViewState() : {};
        var sessionState = controller.sessionStore.getState();
        var error = sessionState && sessionState.error;
        var warning = sessionState && sessionState.warning;
        var liveError = normalizeAutoContinueError(error || warning);
        if (liveError) acErrorSnapshots[String(controller.conversationId)] = { error: liveError, assistantId: assistant && String(assistant.id || assistant.requestId || '') };
        var rememberedRecord = acErrorSnapshots[String(controller.conversationId)] || null;
        var currentAssistantId = assistant && String(assistant.id || assistant.requestId || '');
        var rememberedError = rememberedRecord && (!rememberedRecord.assistantId || !currentAssistantId || rememberedRecord.assistantId === currentAssistantId)
          ? rememberedRecord.error : null;
        if (rememberedRecord && currentAssistantId && rememberedRecord.assistantId && rememberedRecord.assistantId !== currentAssistantId) delete acErrorSnapshots[String(controller.conversationId)];
        var normalizedError = liveError || rememberedError;
        var errText = [error && error.code, warning && warning.code].filter(Boolean).join(' ');
        var text = autoContinueMessageText(assistant);
        var extra = assistant && assistant.extra || {};
        var modelId = String((extra && (extra.modelId || extra.model)) || (assistant && (assistant.modelId || assistant.model)) || (session && (session.model || session.modelId)) || '').slice(0, 160);
        return {
          conversationId: String(controller.conversationId || ''),
          version: Number(messageState.version || 0),
          assistant: assistant,
          assistantId: assistant && String(assistant.id || assistant.requestId || ''),
          text: text,
          completionMarker: acHasMarker(text),
          complete: !!(assistant && assistant.complete === true),
          terminalKnown: Object.prototype.hasOwnProperty.call(extra, 'isRequestTerminal'),
          terminal: !!(assistant && extra.isRequestTerminal === true),
          manualStop: !!extra.isCancelled,
          error: !!error || !!(errorView && (errorView.error || errorView.hasError)) || !!normalizedError,
          networkFailure: /network|offline|timeout|connection|网络|离线|超时|连接/i.test(errText),
          errorCode: normalizedError && normalizedError.code,
          errorStatusCode: normalizedError && normalizedError.statusCode,
          errorRequestModelId: normalizedError && normalizedError.requestModelId || modelId,
          errorModelName: modelId,
          errorResetAt: normalizedError && normalizedError.resetAt,
          quotaExhausted: !!(normalizedError && normalizedError.quotaExhausted),
          rateLimited: !!(normalizedError && normalizedError.rateLimited),
          modelLimit: !!(normalizedError && normalizedError.modelLimit),
          authFailure: !!(normalizedError && normalizedError.authFailure),
          nonRetryableError: !!(normalizedError && normalizedError.nonRetryable),
          serviceErrorFallback: !!(extra && extra.isServiceErrorFallback),
          blocked: !!(session && (session.isPending || session.state === 'pending')),
          busy: !!(session && (session.isBusy || session.isRunActive || session.isTurnActive || session.isSending || session.isPending)) ||
            !!messageState.streamingRequestId || !!messageState.streamingMessageId,
          hydrating: !!(session && (session.isHydrating || (session.viewHistoryRestorePhase && session.viewHistoryRestorePhase !== 'idle'))),
          state: session && session.state,
          phase: session && session.agentPhase,
        };
      } catch (e) {
        acLogR('controller-snapshot-error', 'controller-snapshot-error', { err: (e && e.message) || '?' }, 3000);
        return null;
      }
    }

    function acControllerCheck() {
      var c = acCtx;
      var gen = c.generation;
      var snap = acControllerSnapshot(c.controller);
      if (!snap || !snap.conversationId) return;
      var sig = 'conversation:' + snap.conversationId;
      var activeId = acActiveConversationId();
      if (sig !== c.sessionSig || (activeId && String(activeId) !== String(snap.conversationId))) {
        acStartMonitor();
        return;
      }
      if (snap.hydrating) {
        c.controllerLastVersion = snap.version;
        c.baselineAssistantKey = snap.assistantId || '';
        c.awaitingNewReply = true;
        c.controllerIdleAt = 0;
        acLogR('controller-hydrating', 'controller-hydrating', { id: snap.conversationId, assistantId: snap.assistantId }, 3000);
        return;
      }
      acRecordModelRateLimit(snap);
      if (snap.version !== c.controllerLastVersion) {
        c.controllerLastVersion = snap.version;
        c.lastMutationAt = Date.now();
        if (!snap.busy) c.controllerIdleAt = Date.now();
      }
      if (snap.busy) {
        if (!c.controllerLastBusy) acLog('controller-running', { id: snap.assistantId, state: snap.state, phase: snap.phase });
        c.controllerLastBusy = true;
        c.controllerIdleAt = 0;
        return;
      }
      if (c.controllerLastBusy || !c.controllerIdleAt) c.controllerIdleAt = Date.now();
      c.controllerLastBusy = false;
      if (!snap.assistantId) return;
      if (snap.blocked || findBlockingPrompt()) {
        acLogR('controller-blocked', 'controller-blocked', { id: snap.assistantId, state: snap.state }, 3000);
        return;
      }
      acNotifyLimit(snap);
      if (c.awaitingNewReply) {
        if (!snap.assistantId || snap.assistantId === c.baselineAssistantKey) return;
        c.awaitingNewReply = false;
        c.baselineAssistantKey = snap.assistantId;
        c.controllerIdleAt = Date.now();
        acLog('controller-new-reply', { id: snap.assistantId, version: snap.version });
      }
      var signature = 'id:' + snap.assistantId;
      if (c.judgedMessages.has(signature)) return;
      var idleFor = Date.now() - c.controllerIdleAt;
      var controllerCompleted = autoContinueControllerCompleted(snap);
      // A completed flag can appear when the assistant row is created, before
      // its reply text arrives. Account rotation must wait for an actual reply.
      if (controllerCompleted && !String(snap.text || '').trim()) {
        acScheduleSettle(350);
        return;
      }
      // 明确 terminal（或旧版无 terminal 字段时的 complete）是可靠终局，可立即判定；错误也只需短缓冲；
      // 其余 incomplete 空闲等待 8 秒，避免 state 与最后一个消息 chunk 存在极短时序差。
      if (!controllerCompleted && !snap.error && idleFor < AC_CONTROLLER_SETTLE_MS) {
        acScheduleSettle(Math.max(250, AC_CONTROLLER_SETTLE_MS - idleFor));
        return;
      }
      var decision = controllerAutoContinueDecision(snap);
      c.judgedMessages.add(signature);
      if (!decision.trigger) {
        acLog('controller-completed', { id: snap.assistantId, reason: decision.reason, complete: snap.complete, terminal: snap.terminal });
        if (controllerCompleted) checkCreditRotationAfterSession();
        return;
      }
      if (snap.manualStop) { acLog('controller-user-cancelled-skip', { id: snap.assistantId }); return; }
      acLog('controller-trigger', { id: snap.assistantId, reason: decision.reason, state: snap.state, idleForMs: idleFor });
      acSendViaController(gen, c.controller, snap.assistantId);
    }

    function acBindController(controller, carry) {
      var c = acCtx;
      if (!controller) return false;
      var snap = acControllerSnapshot(controller);
      if (!snap || !snap.conversationId) return false;
      var preserve = carry && String(carry.conversationId || '') === String(snap.conversationId);
      c.controller = controller;
      c.sessionSig = 'conversation:' + snap.conversationId;
      c.controllerLastVersion = snap.version;
      c.controllerLastBusy = snap.busy;
      c.controllerIdleAt = snap.busy ? 0 : Date.now();
      c.baselineAssistantKey = preserve ? String(carry.baselineAssistantKey || '') : (snap.assistantId || '');
      // 已中断的会话不会有新回复：awaitingNewReply 置 true 会让 acControllerCheck 的
      // baseline 分支永久 return，当前这条被中断的回复一次都判不到（与多会话监控同一缺陷）。
      c.awaitingNewReply = preserve
        ? (!!carry.awaitingNewReply && !isSessionMonitorInterrupted(snap))
        : !isSessionMonitorInterrupted(snap);
      c.judgedMessages = new Set(preserve && Array.isArray(carry.judgedMessages) ? carry.judgedMessages : []);
      c.controllerUnsubs = [];
      var notify = function () {
        if (!acRunning || controller !== acCtx.controller) return;
        try { acCaptureControllerError(controller); acControllerCheck(); } catch (e) {}
      };
      try { c.controllerUnsubs.push(controller.sessionStore.subscribe(notify)); } catch (e) {}
      try { c.controllerUnsubs.push(controller.messageStore.subscribe(notify)); } catch (e) {}
      acLog('controller-monitor-start', { id: snap.conversationId, assistantId: snap.assistantId, busy: snap.busy, version: snap.version });
      acLog('baseline-established', { via: 'controller', awaitingNewReply: c.awaitingNewReply });
      acStartStatusAnim();
      return true;
    }

    /** 判定：feedback 终局信号出现（经稳定缓冲）后检查正文末尾完成标记；无标记且非用户取消 = 异常 → 触发。
     *  兜底：feedback 一直未出现（选择器失效）时，消息静默超 AC_IDLE_FALLBACK_MS 也判定一次 */
    function acSettleCheck() {
      if (acCtx.controller) { acControllerCheck(); return; }
      var c = acCtx;
      var gen = c.generation;
      if (!c.sessionRoot || !document.body.contains(c.sessionRoot)) { acLog('settle-root-gone'); return; }
      // 静默期间会话切换 → 重校准基准，绝不触发旧会话的判定
      var sigNow = acSessionSig(c.sessionRoot);
      if (!sigNow) { acLog('settle-no-id-skip'); return; } // 官方会话 ID 取不到：保守不判定
      if (sigNow !== c.sessionSig) {
        // 与 acOnMutation 切换分支一致的「统一建立 baseline」：清 timer + 记会话 ID + 记最后 assistant ID + 等待新回复
        if (c.settleTimer) { clearTimeout(c.settleTimer); c.settleTimer = null; }
        var st0 = acSnapshot(c.sessionRoot);
        c.sessionSig = sigNow;
        c.lastMsgCount = st0.count;
        c.lastActiveTxt = st0.content ? (st0.content.textContent || '') : '';
        c.activeMessage = st0.content || null;
        c.judgedMessages = new Set();
        c.feedbackSeen = false;
        c.feedbackAt = 0;
        c.lastMutationAt = Date.now();
        c.baselineAssistantKey = acAssistantMsgId(st0.content) || '';
        c.awaitingNewReply = true;
        acLog('settle-session-switch', { count: st0.count });
        acLog('baseline-established', { via: 'settle' });
        return;
      }
      var stat = acSnapshot(c.sessionRoot);
      if (!stat.content || !stat.row) { acLog('settle-no-content', { count: stat.count }); return; }
      // baseline 等待期兜底：即使旧 timer 未取消成功，只要仍在等待新回复且当前仍是 baseline → 直接返回，绝不判定/发送
      if (c.awaitingNewReply) {
        var keyNow = acAssistantMsgId(stat.content);
        if (!keyNow || keyNow === c.baselineAssistantKey) {
          acLog('settle-baseline-wait', { count: stat.count });
          return;
        }
        // key 变化 = 第一条新回复已出现 → 解除等待继续正常判定
        c.awaitingNewReply = false;
        c.baselineAssistantKey = keyNow;
        c.lastMutationAt = Date.now();
        c.feedbackSeen = false;
        c.feedbackAt = 0;
        acLog('settle-baseline-released', { count: stat.count });
      }
      if (stat.count > c.lastMsgCount) { // 判定期间出现新回复 → 回到新回复流程
        c.lastMsgCount = stat.count;
        c.lastMutationAt = Date.now();
        c.activeMessage = stat.content;
        c.feedbackSeen = false;
        c.feedbackAt = 0;
        acLog('settle-recount-new', { count: stat.count });
        acScheduleSettle(0);
        return;
      }
      if (c.judgedMessages.has(acMsgSignature(stat.content))) { acLog('settle-already-judged', { count: stat.count }); return; }
      var fb = !!stat.row.querySelector('[class*="assistantFeedback"]');
      if (fb && !c.feedbackSeen) { c.feedbackSeen = true; c.feedbackAt = Date.now(); acLog('feedback-seen-settle', { count: stat.count }); }
      var mutAge = Date.now() - c.lastMutationAt;
      if (fb) {
        // feedback 已出现但还在稳定渲染 → 再等
        if (Date.now() - c.feedbackAt < AC_FB_SETTLE_MS) { acScheduleSettle(AC_SETTLE_MS); return; }
        c.judgedMessages.add(acMsgSignature(stat.content));
        var body = acPickBodyBlock(stat.content);
        var text = body ? (body.textContent || '') : '';
        if (!text.trim()) { acLog('settle-empty-body', { count: stat.count }); return; }
        var decision = acReplyDecision(stat.row, stat.content, text);
        if (!decision.trigger) { acLog('settle-completed', { reason: decision.reason, tail: text.slice(-24) }); return; }
        // 明确异常证据仍需排除用户手动取消（取消 = 有意终止，不自动继续，仅留痕）
        if (acUserCancelled(stat.row)) { acLog('user-cancelled-skip', { via: 'feedback', count: stat.count }); return; }
        acLog('trigger', { via: 'feedback', reason: decision.reason, count: stat.count, tail: text.slice(-40) });
        acSendContinue(gen, c.sessionRoot, stat.content);
        return;
      }
      // 无 feedback：静默超兜底时长才判定（避开多工具调用之间的停顿；正常结束都会渲染 feedback）
      if (mutAge >= AC_IDLE_FALLBACK_MS) {
        // AI 仍在工作中（工具执行/生成中，停止按钮在 DOM）→ 不是中断：重置静默计时继续等，绝不误触发
        if (acIsBusy(c.sessionRoot)) {
          c.lastMutationAt = Date.now();
          acLog('busy-skip-at-fallback', { count: stat.count, mutAgeMs: mutAge });
          acScheduleSettle(AC_IDLE_FALLBACK_MS);
          return;
        }
        c.judgedMessages.add(acMsgSignature(stat.content));
        var body2 = acPickBodyBlock(stat.content);
        var text2 = body2 ? (body2.textContent || '') : '';
        if (!text2.trim()) return;
        var decision2 = acReplyDecision(stat.row, stat.content, text2);
        if (!decision2.trigger) { acLog('settle-completed-fallback', { reason: decision2.reason }); return; }
        if (acUserCancelled(stat.row)) { acLog('user-cancelled-skip', { via: 'idle-fallback', count: stat.count, mutAgeMs: mutAge }); return; }
        acLog('trigger', { via: 'idle-fallback', reason: decision2.reason, count: stat.count, mutAgeMs: mutAge, tail: text2.slice(-40) });
        acSendContinue(gen, c.sessionRoot, stat.content);
        return;
      }
      acLogR('settle-waiting', 'settle-waiting', { count: stat.count, fb: fb, mutAgeMs: mutAge }, 3000);
      acScheduleSettle(AC_SETTLE_MS);
    }
    function acScheduleSettle(delay) {
      var c = acCtx;
      if (c.settleTimer) clearTimeout(c.settleTimer);
      var ms = (typeof delay === 'number' && delay >= 0) ? delay : AC_SETTLE_MS;
      c.settleTimer = setTimeout(function () {
        c.settleTimer = null;
        try { acSettleCheck(); } catch (e) {}
      }, ms);
    }

    /** Auto-Continue 专用的「当前激活会话 ID」：优先级 adapter.currentActiveSessionId（官方，最可靠）
     *  → URL 参数 conversationId/conversation_id → active/aria-selected=true 的官方 data-conversation-id。
     *  全部取不到返回 ''；绝不回退到任意会话、标题或文本（共享的 getConversationId 有任意会话兜底，本模块不用） */
    function acActiveConversationId() {
      // CodeBuddy 没有 wb SDK，且关闭 composer 增强后连 adapter 预热都不会跑 ⇒ 直接读挂载的官方 adapter。
      // 注意：这里只读取，不缓存到 window.__wbsAdapter，否则会顺带激活队列/输入相关逻辑。
      if (PROFILE_ID === 'codebuddy-cn' || PROFILE_ID === 'codebuddy-intl') {
        try {
          var nativeAdapter = WBS_COMPAT.findQueueAdapter(document);
          var nativeId = nativeAdapter && nativeAdapter.adapter && nativeAdapter.adapter.currentActiveSessionId;
          if (nativeId) return String(nativeId);
        } catch (_) {}
        try { return String(WBS_COMPAT.getSelectedConversationId(document) || ''); } catch (_) {}
        return '';
      }
      try {
        var a = window.__wbsAdapter;
        if (a && a.currentActiveSessionId) return a.currentActiveSessionId;
      } catch (e) {}
      try {
        var u = new URL(location.href);
        var q = u.searchParams.get('conversationId') || u.searchParams.get('conversation_id');
        if (q) return q;
      } catch (e) {}
      try {
        var sel = document.querySelector(
          '[data-conversation-id].active,[data-conversation-id][aria-selected="true"],' +
          '[class*="conversation"][class*="active"],[data-conversation-id][class*="active"]'
        );
        var id = sel && (sel.getAttribute('data-conversation-id') || sel.getAttribute('data-id'));
        if (id) return id;
      } catch (e) {}
      return '';
    }

    /** 会话身份签名：当前激活会话的官方 conversation ID（adapter 优先，其次 URL 参数 / active 的 data-conversation-id）。
     *  取不到返回 '' → 调用方保守跳过判定（绝不回退任意会话/标题/文本） */
    function acSessionSig(sessionRoot) {
      try {
        var id = acActiveConversationId();
        return id ? 'conversation:' + id : '';
      } catch (e) { return ''; }
    }

    /** 观察快照：最后一条助手消息「行」与内容容器 + 消息总数 */
    function acSnapshot(sessionRoot) {
      var msgs = sessionRoot.querySelectorAll('.cb-assistant-message');
      var count = msgs ? msgs.length : 0;
      var row = null, content = null;
      if (count) {
        row = msgs[count - 1];
        content = row.querySelector('[class*="assistantMessageContent"]') || row;
      }
      return { row: row, content: content, count: count };
    }

    /** observer 回调：会话身份变化 → 建立新 baseline 并等待新回复（绝不判定历史消息）；
     *  计数增加或消息 key 变化 → 解除等待进入新回复流；feedback/文本变化仅在非等待期判定 */
    function acOnMutation() {
      var c = acCtx;
      if (!c.sessionRoot || !document.body.contains(c.sessionRoot)) return;
      var stat = acSnapshot(c.sessionRoot);
      var content = stat.content;
      if (!content || !content.parentNode) return;
      var txt = content.textContent || '';
      var sig = acSessionSig(c.sessionRoot);
      if (!sig) { acLog('session-id-idle-skip'); return; } // 官方会话 ID 取不到：保守，不做任何判定
      // 会话切换（新会话/切回）：取消旧 timer，建立新 baseline，等待新回复
      if (sig !== c.sessionSig) {
        if (c.settleTimer) { clearTimeout(c.settleTimer); c.settleTimer = null; }
        c.sessionSig = sig;
        c.lastMsgCount = stat.count;
        c.lastActiveTxt = txt;
        c.activeMessage = content;
        c.judgedMessages = new Set();
        c.feedbackSeen = false;
        c.feedbackAt = 0;
        c.lastMutationAt = Date.now();
        // 切换后的最后一条已有消息 = 历史 baseline，绝不判定；只有新回复出现才解除
        c.baselineAssistantKey = acAssistantMsgId(content) || '';
        c.awaitingNewReply = true;
        acLog('session-switch', { count: stat.count, txtLen: txt.length, sig: sig });
        acLog('baseline-established', { awaitingNewReply: true });
        return;
      }
      if (stat.count > c.lastMsgCount) {
        if (c.awaitingNewReply) {
          // awaiting 期间数量增加（虚拟列表重挂/历史回放/重排都可能造成）：只刷新基准计数作观察日志，
          // 绝不单独解锁——继续落入下方官方 assistant ID 门控，由 ID 决定是否解除等待
          c.lastMsgCount = stat.count;
          c.lastActiveTxt = txt;
          acLog('count-grow-awaiting', { count: stat.count });
          // fall through → awaiting 门控
        } else {
          // 正常判定流中出现新回复（内容开始流式输出）
          c.lastMsgCount = stat.count;
          c.activeMessage = content;
          c.lastActiveTxt = txt;
          c.lastMutationAt = Date.now();
          c.feedbackSeen = false;
          c.feedbackAt = 0;
          acLog('new-reply', { count: stat.count, txtLen: txt.length, tail: txt.slice(-24) });
          acScheduleSettle();
          return;
        }
      }
      if (stat.count < c.lastMsgCount) { // 消息被删除/回滚 → 校准基准；保留 judgedMessages（7→6→7 时旧消息不重复判定），重置 feedback/计时
        c.lastMsgCount = stat.count;
        c.lastActiveTxt = txt;
        c.activeMessage = content;
        c.feedbackSeen = false;
        c.feedbackAt = 0;
        c.lastMutationAt = Date.now();
        acLogR('count-shrink', 'count-shrink', { count: stat.count }, 2000);
        return;
      }
      // 等待新回复门控：等待期唯一解锁依据 = 官方 assistant ID 变化（数量增加只刷新基准观察日志，不单独解锁）；
      // 历史消息出现 feedback/文本变化/重排 一律不解除、不安排判定
      if (c.awaitingNewReply) {
        // 解锁只认官方 assistant ID（data-message-request-id）；无官方 ID（null）或 ID 仍等于 baseline → 保守继续等待
        var keyNow = acAssistantMsgId(content);
        if (keyNow && keyNow !== c.baselineAssistantKey) {
          c.baselineAssistantKey = keyNow;
          c.awaitingNewReply = false;
          c.activeMessage = content;
          c.lastActiveTxt = txt;
          c.lastMutationAt = Date.now();
          c.feedbackSeen = false;
          c.feedbackAt = 0;
          acLog('new-reply', { count: stat.count, via: 'key-change', txtLen: txt.length });
          acScheduleSettle();
          return;
        }
        c.lastActiveTxt = txt; // baseline：只更新追踪，不判定
        return;
      }
      // 终局信号：消息行内出现 feedback 操作区（无论任务成败都会渲染）
      if (stat.row && stat.row.querySelector('[class*="assistantFeedback"]')) {
        if (!c.feedbackSeen) {
          c.feedbackSeen = true;
          c.feedbackAt = Date.now();
          c.lastMutationAt = c.feedbackAt;
          acLog('feedback-seen', { count: stat.count });
        }
        acScheduleSettle();
        return;
      }
      if (txt !== c.lastActiveTxt) { // 同一消息文本增长/变化 → 仅刷新计时
        var grew = txt.length > c.lastActiveTxt.length;
        c.lastActiveTxt = txt;
        c.lastMutationAt = Date.now();
        acLogR('mut:' + (grew ? 'grow' : 'change'), 'mut-' + (grew ? 'grow' : 'change'), { count: stat.count, txtLen: txt.length });
        acScheduleSettle();
      }
    }

    /** 启动监控：优先绑定 ConversationController stores；旧客户端找不到 controller 时才挂 DOM observer。 */
    function acStartLegacyMonitor() {
      var carry = acCtx.controller ? {
        conversationId: acCtx.controller.conversationId,
        baselineAssistantKey: acCtx.baselineAssistantKey,
        awaitingNewReply: acCtx.awaitingNewReply,
        judgedMessages: acCtx.judgedMessages ? Array.from(acCtx.judgedMessages) : [],
      } : null;
      acResetState(); // 使旧 generation 回调全部失效
      var c = acCtx;
      var gen = c.generation;
      // 心跳先行：controller/页面重挂载或会话切换后都能自动重绑
      if (c.heartbeat) clearInterval(c.heartbeat);
      c.heartbeat = setInterval(function () {
        if (!acRunning) return;
        if (c.controller) {
          var activeId = acActiveConversationId();
          var currentController = acFindConversationController();
          if ((activeId && String(activeId) !== String(c.controller.conversationId)) ||
              (currentController && currentController !== c.controller) ||
              !c.controller.sessionStore || !c.controller.messageStore) { acStartMonitor(); return; }
          acControllerCheck();
          return;
        }
        var root = c.sessionRoot;
        if (!root || !document.body.contains(root)) { acStartMonitor(); return; }
        if (acSessionSig(root) !== c.sessionSig) acOnMutation();
      }, AC_HEARTBEAT_MS);
      var controller = acFindConversationController();
      if (controller) {
        // 仅为 controller.sendPrompt 失败保留窄 DOM 发送兜底；监控与判定仍完全来自 stores。
        c.sessionRoot = document.querySelector('.chat-container') || document.querySelector('.conversation-shell');
        if (c.sessionRoot) {
          var fallbackStat = acSnapshot(c.sessionRoot);
          c.activeMessage = fallbackStat.content || null;
        }
      }
      if (acBindController(controller, carry)) return;
      var sessionRoot = document.querySelector('.chat-container') ||
        document.querySelector('.main-content--chat') ||
        document.querySelector('.main-content.main-content--chat') ||
        document.querySelector('.conversation-shell');
      if (!sessionRoot) { acWeak('会话控制器尚未就绪，稍后自动重试'); acLog('controller-retry-waiting'); return; }
      c.sessionRoot = sessionRoot;
      var stat = acSnapshot(sessionRoot);
      c.lastMsgCount = stat.count; // 当前已有消息计入基准；之后数量增加才视为新回复
      c.lastActiveTxt = stat.content ? (stat.content.textContent || '') : '';
      // baseline：监控开启时的最后一条已有助手消息绝不判定（awaitingNewReply 门控，等新回复出现才解除）
      c.baselineAssistantKey = acAssistantMsgId(stat.content) || '';
      c.awaitingNewReply = true;
      c.sessionSig = acSessionSig(sessionRoot);
      c.observer = new MutationObserver(function () { try { acOnMutation(); } catch (e) {} });
      c.observer.observe(sessionRoot, { childList: true, subtree: true, characterData: true });
      acLog('monitor-start', { count: c.lastMsgCount, gen: gen, sig: c.sessionSig });
      acLog('baseline-established', { awaitingNewReply: true });
      acStartStatusAnim(); // 开关开启期间持续显示「监控激活会话中…」
    }
    function acStopLegacyMonitor() {
      var c = acCtx;
      if (c.settleTimer) { clearTimeout(c.settleTimer); c.settleTimer = null; }
      if (c.observer) { try { c.observer.disconnect(); } catch (e) {} c.observer = null; }
      if (Array.isArray(c.controllerUnsubs)) {
        for (var ui = 0; ui < c.controllerUnsubs.length; ui++) {
          try { c.controllerUnsubs[ui](); } catch (e) {}
        }
      }
      c.controllerUnsubs = null;
      c.controller = null;
      if (c.heartbeat) { clearInterval(c.heartbeat); c.heartbeat = null; }
      c.generation++;
      acLog('monitor-stop', { gen: c.generation });
      acStopStatusAnim();
      c.sessionRoot = null;
      c.activeMessage = null;
      c.judgedMessages = null;
      c.baselineMessages = null;
    }

    function acMultiUpdateStatus(session, status, detail) {
      var count = Object.keys(acMulti.sessions).length;
      var st = enhancePane && enhancePane.querySelector('#wbs-ac-status');
      if (st) st.textContent = count ? '监控激活会话中' : '等待会话';
      if (!session || !session.id) return;
      var previous = session.status;
      session.status = status;
      acMonitorRegistry.update(session.id, { title: session.title, status: status });
      // Store subscriptions can emit on every streaming chunk. Keep the live
      // viewer useful by logging transitions and explicit operations only.
      var operation = /^(discovered|sending|continue-sent|send-error|send-unconfirmed|input-busy|interrupted|completed|stopped|awaiting-approval)$/.test(status);
      if (previous !== status || operation) acMonitorLog(session.id, status, detail || {});
    }

    function acMultiCreateSession(update, source) {
      if (!update || !update.id || acMulti.sessions[update.id]) return acMulti.sessions[update.id] || null;
      var session = {
        id: update.id,
        controller: null,
        title: update.title || '',
        status: 'discovered',
        lastSeen: 0,
        controllerLastDiscoveredAt: 0,
        lastVersion: -1,
        lastBusy: false,
        idleAt: 0,
        baselineAssistantKey: '',
        awaitingNewReply: true,
        awaitingSince: 0,
        hadActivity: !!update.active,
        judgedMessages: new Set(),
        timer: null,
        generation: acMulti.generation,
        sending: false,
        unsubs: [],
        resourceActive: !!update.active,
        resourceStatus: update.status || '',
        resourcePendingInputKind: update.pendingInputKind || '',
        resourceUpdatedAt: Date.now(),
      };
      acMulti.sessions[session.id] = session;
      acMonitorRegistry.ensure(session.id, { title: session.title, status: session.status });
      acMonitorLog(session.id, 'discovered', { source: source || 'session-resource' });
      return session;
    }

    function acMultiStatusFromResource(update) {
      if (update.pendingInputKind) return 'awaiting-approval';
      return update.status === 'pending' ? 'pending' : 'running';
    }

    function acMultiHandleSessionResourceUpdate(update) {
      if (!update || !update.id || !acRunning || acMulti.mode !== 'multi') return;
      var session = acMulti.sessions[update.id];
      var action = sessionMonitorLifecycleAction(update, !!session);
      if (action === 'add') session = acMultiCreateSession(update, update.event === 'sidebarSnapshot' ? 'sidebar' : 'session-resource');
      if (action === 'ignore' || !session) return;
      session.resourceActive = update.active;
      session.resourceStatus = update.status || session.resourceStatus;
      session.resourcePendingInputKind = update.pendingInputKind || '';
      session.resourceUpdatedAt = Date.now();
      if (update.title) session.title = update.title;
      if (action === 'remove') {
        acMultiUpdateStatus(session, 'completed', {
          source: update.event === 'sidebarSnapshot' ? 'sidebar' : 'session-resource',
          event: update.event,
          status: update.status,
        });
        acMultiFinishSession(session);
        return;
      }
      if (!update.active) return;
      acMultiUpdateStatus(session, acMultiStatusFromResource(update), {
        source: update.event === 'sidebarSnapshot' ? 'sidebar' : 'session-resource',
        status: update.status,
        pendingInputKind: update.pendingInputKind || undefined,
      });
    }

    function acMultiReconcileSidebar() {
      if (!WBS_COMPAT || typeof WBS_COMPAT.findConversationListRecords !== 'function') return false;
      var records = [];
      try { records = WBS_COMPAT.findConversationListRecords(document) || []; } catch (_) {}
      for (var i = 0; i < records.length; i++) {
        var update = normalizeSessionMonitorResourceRecord(records[i], 'sidebarSnapshot');
        if (update) acMultiHandleSessionResourceUpdate(update);
      }
      return records.length > 0;
    }
