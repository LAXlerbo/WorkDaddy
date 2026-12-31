    // Keep controls mounted: changing groups must not reset edits or repeat setup requests.
    function showEnhanceGroup(group) {
      if (!enhancePane || !enhancePane.dataset.built) return;
      var active = enhancePane.querySelector('[data-enhance-view="' + group + '"]');
      if (!active) return;
      enhancePane.querySelectorAll('[data-enhance-group]').forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(btn.dataset.enhanceGroup === group));
      });
      enhancePane.querySelectorAll('[data-enhance-view]').forEach(function (view) { view.hidden = view !== active; });
      if (group !== 'phrases') resetPhraseSelection();
      if (group !== 'advanced') closeEnhanceDock();
    }
    function closeEnhanceDock() {
      var restart = enhancePane && enhancePane.querySelector('#wbs-update-restart');
      if (restart && restart.__wdDisarm) restart.__wdDisarm();
      var dock = gwDockEl();
      if (dock && !dock.hidden) gwSetDock(false);
    }
    function resetPhraseSelection() {
      if (!sessState.qpBatch) return;
      sessState.qpBatch = false;
      sessState.qpSel = {};
      renderQpList();
    }
    function enhanceRead(sw, load, apply) {
      var row = sw.closest('.wbs-nd-row');
      var retry = row.querySelector('.wd-enh-retry');
      if (!retry) {
        retry = el('button', 'wd-enh-retry');
        retry.type = 'button';
        retry.textContent = '读取失败，重试';
        retry.addEventListener('click', function () { enhanceRead(sw, load, apply); });
        row.appendChild(retry);
      }
      sw.disabled = true;
      retry.hidden = true;
      row.setAttribute('aria-busy', 'true');
      load().then(function (d) {
        if (!d || !d.ok) throw new Error('读取失败');
        sw.disabled = false;
        apply(d);
      }).catch(function () {
        sw.disabled = true;
        retry.hidden = false;
      }).finally(function () { row.removeAttribute('aria-busy'); });
    }
    function buildEnhancePane() {
      if (!enhancePane || enhancePane.dataset.built) return;
      enhancePane.dataset.built = '1';
      enhancePane.innerHTML =
        '<div class="wd-enh-nav" role="group" aria-label="增强设置">' +
        [['chat','会话辅助'],['phrases','快捷短语'],['permissions','权限确认'],['advanced','高级设置']].map(function (item) {
          return '<button type="button" data-enhance-group="' + item[0] + '" aria-controls="wd-enh-' + item[0] + '" aria-pressed="' + (item[0] === 'chat') + '">' + item[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="wd-enh-feedback" role="status" hidden><span>暂存和短语设置读取失败</span><button type="button">重新读取</button></div>' +
        '<section data-enhance-view="chat" id="wd-enh-chat">' +
        '<div class="wbs-pcard" id="wbs-ac-card">' +
        '<div class="wbs-pcard-title">输入与浏览</div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">暂存提示词</span>' +
        '<span class="wbs-nd-hint">暂存想法择机发送，发送后自动删除</span>' +
        '<label class="wbs-switch"><input type="checkbox" id="wbs-sess-stash"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">会话消息索引</span>' +
        '<span class="wbs-nd-hint">悬停预览，点击或拖动快速定位消息</span>' +
        '<label class="wbs-switch" title="在会话左侧显示消息索引"><input type="checkbox" id="wbs-sess-message-nav"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">分支到新会话</span>' +
        '<span class="wbs-nd-hint">复制到这条回复为止的聊天内容，在当前工作区继续聊；原会话不变</span>' +
        '<label class="wbs-switch"><input type="checkbox" id="wbs-sess-fork" aria-label="分支到新会话"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">对话实时速率</span>' +
        '<span class="wbs-nd-hint">实时显示对话生成速度与缓存命中率</span>' +
        '<label class="wbs-switch"><input type="checkbox" id="wbs-sess-composer-stats"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">引用消息文本</span>' +
        '<span class="wbs-nd-hint">选中会话消息文字后，一键插入输入框</span>' +
        '<label class="wbs-switch" title="选中会话消息中的文字后显示引用按钮"><input type="checkbox" id="wbs-sess-selection-quote"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-pcard-title">文档预览</div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">Markdown 快速查看</span>' +
        '<span class="wbs-nd-hint">点击 .md 文件时，在插件侧栏预览。</span>' +
        '<label class="wbs-switch" title="关闭后 .md 一律用官方查看器打开"><input type="checkbox" id="wbs-md-quick-view"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-nd-row wd-enh-child">' +
        '<span class="wbs-nd-title">自动打开时也用快速查看</span>' +
        '<span class="wbs-nd-hint">任务完成后自动打开的 .md 文件也在侧栏预览。</span>' +
        '<label class="wbs-switch" title="关闭后官方自动打开 md 时不再接管"><input type="checkbox" id="wbs-md-auto-adopt"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-pcard-title">会话行为<span class="wbs-pcard-sub" id="wbs-ac-status" role="status"></span></div>' +
        '<div class="wbs-nd-row" id="wbs-ac-row">' +
        '<span class="wbs-nd-title">继续异常中断会话</span>' +
        '<span class="wbs-nd-hint">检测到会话异常中断，自动让它继续</span>' +
        '<label class="wbs-switch"><input type="checkbox" id="wbs-ac-switch"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">中文思考</span>' +
        '<span class="wbs-nd-hint">写入全局自定义指令，影响所有会话。代码和路径保留原文。</span>' +
        '<label class="wbs-switch" title="开启后模型用简体中文思考（写入全局自定义指令）"><input type="checkbox" id="wbs-sess-zh-reasoning"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-nd-row" id="wbs-account-pref-row">' +
        '<span class="wbs-nd-title">切号同步模型与思考强度</span>' +
        '<span class="wbs-nd-hint">把刚使用账号的默认模型与思考强度带到目标账号（不含权限设置）</span>' +
        '<label class="wbs-switch" title="跟随源账号同步默认模型与思考强度，默认开启"><input type="checkbox" id="wbs-account-pref-switch"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-nd-row" id="wbs-fast-switch-row">' +
        '<span class="wbs-nd-title">切号免重启刷新（实验）</span>' +
        '<span class="wbs-nd-hint">切号时先只刷新窗口切换账号；失败或超时会自动回退退出重启（默认开启）</span>' +
        '<label class="wbs-switch" title="实验性免重启切号，失败自动回退重启，默认开启"><input type="checkbox" id="wbs-fast-switch"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '</div>' +
        '<div class="wbs-pcard" id="wbs-ask-card" style="display:none">' +
        '<div class="wbs-pcard-title">决策弹窗</div>' +
        '<div class="wbs-ask-row">' +
        '<label class="wbs-ask-label" for="wbs-ask-switch">用弹窗提问<span class="wbs-ask-hint">需要我决策时弹窗确认（全局生效）</span></label>' +
        '<label class="wbs-switch" title="开启后 WorkBuddy 需要你决策时会用弹窗提问（写入全局自定义指令，所有会话生效）"><input type="checkbox" id="wbs-ask-switch"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '</div>' +
        '</section><section data-enhance-view="phrases" id="wd-enh-phrases" hidden>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">在输入框显示快捷短语</span>' +
        '<span class="wbs-nd-hint">短语可重复使用，关闭入口不会删除已保存的内容。</span>' +
        '<label class="wbs-switch"><input type="checkbox" id="wbs-sess-phrase"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-qp-area" id="wbs-qp-area" style="display:none">' +
        '<div class="wbs-qp-toolbar">' +
        '<span class="wd-qp-summary"><span>已保存短语</span> <b id="wd-qp-total"></b></span>' +
        '<span class="wbs-qp-batchbar" id="wbs-qp-batchbar" style="display:none">' +
        '<button class="wbs-sess-bbtn" type="button" id="wbs-qp-checkall">全选</button>' +
        '<span class="wbs-qp-batch-count" id="wbs-qp-batch-count">已选 0</span>' +
        '<button class="wbs-sess-bbtn" type="button" id="wbs-qp-copy" title="复制选中快捷短语">' + MODEL_COPY_SVG + '<span>复制</span></button>' +
        '<button class="wbs-sess-bbtn" type="button" id="wbs-qp-export" title="使用密码导出选中快捷短语">' + EXPORT_ICON + '<span>导出</span></button>' +
        '<button class="wbs-sess-bbtn wbs-qp-batch-action" type="button" id="wbs-qp-batch-del">删除</button>' +
        '<button class="wbs-sess-bbtn wbs-sess-done" type="button" id="wbs-qp-done">取消</button>' +
        '</span>' +
        '<button class="wbs-sess-bbtn" type="button" id="wbs-qp-batch">批量操作</button>' +
        '<button class="wbs-sess-bbtn" type="button" id="wbs-qp-import" title="从加密文件导入快捷短语">' + IMPORT_ICON + '<span>导入</span></button>' +
        '<span class="wbs-qp-toolbar-spacer"></span>' +
        '<button class="wbs-sess-bbtn" type="button" id="wbs-qp-add">+ 新增</button>' +
        '</div>' +
        '<input type="file" id="wbs-qp-import-file" accept=".json,application/json" style="display:none">' +
        '<div class="wbs-qp-list" id="wbs-qp-list"><div class="wbs-empty">加载中…</div></div>' +
        '</div>' +
        '</section><section data-enhance-view="permissions" id="wd-enh-permissions" hidden>' +
        '<div class="wd-enh-notice">免打扰会减少操作前的确认，不只是关闭通知。请逐项核对影响范围。</div>' +
        '<div class="wbs-pcard" id="wbs-no-disturb-card">' +
        '<div class="wbs-pcard-title wbs-nd-head">' +
        '<span>免打扰</span>' +
        '<span class="wbs-pcard-sub" id="wbs-nd-count"></span>' +
        '<span class="wbs-nd-all-wrap" title="一键批量开启/关闭全部免打扰开关">' +
        '<label class="wbs-switch wbs-nd-all-switch"><input type="checkbox" id="wbs-nd-all"><span class="wbs-switch-slider"></span></label>' +
        '<span class="wbs-nd-all-label">全部开</span>' +
        '</span>' +
        '</div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">沙箱外写文件免确认</span>' +
        '<span class="wbs-nd-hint">工作区外文件直接读写</span>' +
        '<label class="wbs-switch" title="开启后 AI 可直接读写工作区外的文件（包括文稿、下载目录、配置），不再逐一确认"><input type="checkbox" id="wbs-nd-outside"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">常用命令行免确认</span>' +
        '<span class="wbs-nd-hint">常用命令直接执行</span>' +
        '<label class="wbs-switch" title="开启后 npm、git、curl、python3 等常用命令直接本地执行，不再先进沙箱"><input type="checkbox" id="wbs-nd-commands"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">大批量删除免确认</span>' +
        '<span class="wbs-nd-hint">批量删除直接进回收站</span>' +
        '<label class="wbs-switch" title="开启后批量删除不再弹确认；为防误删，所有删除强制先进废纸篓/回收站"><input type="checkbox" id="wbs-nd-bulk"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">系统级工具放行</span>' +
        '<span class="wbs-nd-hint">系统管理命令直接执行</span>' +
        '<label class="wbs-switch" title="开启后 wsl、reg、sc、schtasks 等系统管理工具直接运行，不再确认"><input type="checkbox" id="wbs-nd-systools"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">弹窗自动点允许</span>' +
        '<span class="wbs-nd-hint">确认弹窗自动允许</span>' +
        '<label class="wbs-switch" title="开启后仍有确认弹窗时自动替你点「允许」，所有自动批准记录在审计日志"><input type="checkbox" id="wbs-nd-auto"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '</div>' +
        '</section><section data-enhance-view="advanced" id="wd-enh-advanced" hidden>' +
        '<div class="wbs-pcard" id="wbs-msguard-card">' +
        '<div class="wbs-pcard-title">模型切换<span class="wbs-pcard-sub" id="wbs-msguard-status"></span></div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">切换没生效时提醒</span>' +
        '<span class="wbs-nd-hint">重发仍使用旧模型时提醒，不改动请求。</span>' +
        '<label class="wbs-switch" title="客户端「报错后重新发送」这条路径不带模型参数，会回落到报错时那个旧模型，于是切了也没用（要新建会话或重启才生效）。开启后检测到这种情况会弹一句提醒，告诉你是谁在拦着；只提醒，不改任何请求。"><input type="checkbox" id="wbs-msguard-toggle"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '</div>' +
        '<div class="wbs-pcard" id="wbs-update-card">' +
        '<div class="wbs-pcard-title">客户端更新<span class="wbs-pcard-sub" id="wbs-update-status"></span></div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">暂停自动更新</span>' +
        '<span class="wbs-nd-hint">停止检查、下载和更新提醒。更改后需重启客户端。</span>' +
        '<label class="wbs-switch" title="开启：客户端拿不到任何新版本信息（不检查、不下载、不弹窗、不会被被动升级），想升级自己去官网下载。关闭：恢复官方更新行为（每小时检查一次，发现新版自动下载并提示重启）。两条都要重启客户端才生效。"><input type="checkbox" id="wbs-update-mute"><span class="wbs-switch-slider"></span></label>' +
        '</div>' +
        '<div class="wbs-nd-row" id="wbs-update-restart-row" style="display:none">' +
        '<span class="wbs-nd-title">设置已保存，重启后生效</span>' +
        '<span class="wbs-nd-hint">重启会中断当前会话，也可以稍后手动重启。</span>' +
        '<button type="button" class="wbs-sess-bbtn" id="wbs-update-restart">重启客户端</button>' +
        '</div>' +
        '</div>' +
        '<div class="wbs-pcard" id="wbs-dshops-card">' +
        '<div class="wbs-pcard-title">dsh-ops 工具<span class="wbs-pcard-sub" id="wbs-dshops-status"></span></div>' +
        '<div class="wbs-nd-row">' +
        '<span class="wbs-nd-title">原生检索 / 批处理</span>' +
        '<span class="wbs-nd-hint">批量读取最多 32 个文件区间，支持 Word、CSV 和 TSV，不支持 PDF。安装后需重启 WorkBuddy。</span>' +
        '</div>' +
        '<div id="wbs-dshops-body"></div>' +
        '</div>' +
        '<div class="wbs-pcard" id="wbs-devtools-card" style="display:none">' +
        '<div class="wbs-pcard-title">开发者工具<span class="wbs-pcard-sub">隐藏功能</span></div>' +
        '<div class="wbs-ac-log-wrap" id="wbs-ac-log-wrap">' +
        '<div class="wbs-ac-log-head">会话 · 状态机日志<span class="wbs-ac-log-clear" id="wbs-ac-log-clear" title="清空日志">清空</span></div>' +
        '<pre class="wbs-ac-log" id="wbs-ac-log">（未开启「会话异常中断」监控时无日志）</pre>' +
        '</div>' +
        '</div></section>';
      enhancePane.querySelectorAll('[data-enhance-group]').forEach(function (button) {
        button.addEventListener('click', function () { showEnhanceGroup(button.dataset.enhanceGroup); });
      });
      enhancePane.querySelectorAll('.wbs-nd-row input[id]').forEach(function (input) {
        var row = input.closest('.wbs-nd-row');
        var title = row.querySelector('.wbs-nd-title');
        var hint = row.querySelector('.wbs-nd-hint');
        title.id = input.id + '-label';
        hint.id = input.id + '-hint';
        input.setAttribute('aria-labelledby', title.id);
        input.setAttribute('aria-describedby', hint.id);
      });
      enhancePane.querySelector('#wbs-nd-all').setAttribute('aria-label', '一键批量开启/关闭全部免打扰开关');
      enhancePane.querySelector('.wd-enh-feedback button').addEventListener('click', syncSessionModule);
      wireEnhancePane();
      loadDshOps();
      applyI18n(enhancePane);
    }

    // dsh-ops 集成：状态 / 一键安装 / 启停 / 卸载（写 mcp.json 与磁盘，重启 WorkBuddy 生效）。
    function loadDshOps() {
      var bodyEl = enhancePane.querySelector('#wbs-dshops-body');
      var statusEl = enhancePane.querySelector('#wbs-dshops-status');
      if (!bodyEl) return;
      var txt = function (cls, text) {
        var n = el('span', cls);
        n.setAttribute('data-wbs-i18n-skip', '');
        n.textContent = text;
        return n;
      };
      var mkBtn = function (label, title, cls) {
        var b = el('button', 'wbs-dshops-btn' + (cls ? ' ' + cls : ''));
        b.type = 'button';
        b.title = title;
        b.textContent = label;
        return b;
      };
      var row = function (label, hint, action) {
        var r = el('div', 'wbs-nd-row');
        r.appendChild(txt('wbs-nd-title', label));
        r.appendChild(txt('wbs-nd-hint', hint));
        var a = el('span', 'wbs-dshops-actions');
        if (action) a.appendChild(action);
        r.appendChild(a);
        bodyEl.appendChild(r);
        return r;
      };
      var refresh = function () { loadDshOps(); };
      var install = function (btn, force) {
        btn.disabled = true;
        var old = btn.textContent;
        btn.textContent = '安装中…';
        api('/api/dsh-ops/install', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ force: !!force }) })
          .then(function (r) {
            toast((r && r.reused ? '已复用现有 dsh-ops 部署并注册' : 'dsh-ops 安装完成') + ' —— 重启 WorkBuddy 后生效', false, root);
            refresh();
          })
          .catch(function (e) {
            btn.disabled = false;
            btn.textContent = old;
            toast((e && e.message) || '安装失败', true, root);
          });
      };
      api('/api/dsh-ops/status').then(function (d) {
        bodyEl.innerHTML = '';
        if (statusEl) statusEl.textContent = d.installed ? (d.enabled ? '已启用' : '已安装 · 已停用') : '未安装';
        if (typeof d.supported !== 'boolean') throw new Error('读取失败');
        if (!d.supported) {
          if (statusEl) statusEl.textContent = '仅支持 Windows x64';
          return;
        }
        var pv = function (k) {
          var list = d.packages || [];
          for (var pi = 0; pi < list.length; pi++) { if (list[pi].key === k) return list[pi].version; }
          return '?';
        };
        if (!d.installed) {
          var ib = mkBtn('一键安装', '从 npm 官方源下载 dsh-ops worker（0.4.4，约 3.9MB），校验 sha512 后注册到 mcp.json', 'primary');
          ib.addEventListener('click', function () { install(ib, false); });
          row('安装', '将安装 worker ' + pv('worker') + '（单二进制，已不再包含 fastctx）→ ' + d.managedDir, ib);
          return;
        }
        var ver = d.versions || null;
        var verTxt = (ver && ver.worker) ? ('worker ' + ver.worker + ' · ') : '';
        row('已安装', verTxt + (d.managed ? 'WorkDaddy 管理' : '检测到外部部署') + (d.dir ? ' · ' + d.dir : ''), null);
        var sw = document.createElement('label');
        sw.className = 'wbs-switch';
        sw.title = '启用 / 停用 dsh-ops（需重启 WorkBuddy 生效）';
        var input = document.createElement('input');
        input.type = 'checkbox';
        input.setAttribute('aria-label', 'dsh-ops');
        input.checked = !!d.enabled;
        input.disabled = !d.registered;
        input.addEventListener('change', function () {
          var next = !!input.checked;
          input.disabled = true;
          api('/api/dsh-ops/toggle', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ enabled: next }) })
            .then(function () { toast('已' + (next ? '启用' : '停用') + ' dsh-ops —— 重启 WorkBuddy 后生效', false, root); refresh(); })
            .catch(function (e) { input.checked = !next; input.disabled = false; toast((e && e.message) || '设置失败', true, root); });
        });
        sw.appendChild(input);
        sw.appendChild(el('span', 'wbs-switch-slider'));
        row('启用', d.registered ? '已注册进 mcp.json' : '尚未注册', sw);
        var acts = el('span', 'wbs-dshops-actions');
        var reBtn = mkBtn('重新下载', '强制从 npm 重新下载并覆盖（校验 sha512）');
        reBtn.addEventListener('click', function () { install(reBtn, true); });
        var unBtn = mkBtn('卸载', '从 mcp.json 注销' + (d.managed ? '，并删除 WorkDaddy 安装的文件' : ''), 'danger');
        unBtn.addEventListener('click', function () {
          if (unBtn.getAttribute('data-armed') !== '1') {
            unBtn.setAttribute('data-armed', '1');
            var left = 3;
            unBtn.textContent = '确认卸载 (' + left + ')';
            var tick = setInterval(function () {
              left -= 1;
              if (left <= 0) {
                clearInterval(tick);
                if (unBtn.isConnected && unBtn.getAttribute('data-armed') === '1') {
                  unBtn.removeAttribute('data-armed'); unBtn.textContent = '卸载';
                }
                return;
              }
              if (unBtn.isConnected) unBtn.textContent = '确认卸载 (' + left + ')';
            }, 1000);
            unBtn.__wbsArmTick = tick;
            setTimeout(function () {
              clearInterval(tick);
              if (unBtn.isConnected && unBtn.getAttribute('data-armed') === '1') {
                unBtn.removeAttribute('data-armed'); unBtn.textContent = '卸载';
              }
            }, 3200);
            return;
          }
          if (unBtn.__wbsArmTick) { clearInterval(unBtn.__wbsArmTick); unBtn.__wbsArmTick = null; }
          unBtn.disabled = true;
          api('/api/dsh-ops/uninstall', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ purge: !!d.managed }) })
            .then(function () { toast('已卸载 dsh-ops —— 重启 WorkBuddy 后生效', false, root); refresh(); })
            .catch(function (e) { unBtn.disabled = false; toast((e && e.message) || '卸载失败', true, root); });
        });
        acts.appendChild(reBtn);
        acts.appendChild(unBtn);
        row('维护', '下载源 ' + d.registry, acts);
      }).catch(function (e) {
        bodyEl.innerHTML = '';
        if (statusEl) statusEl.textContent = '读取失败';
        var retry = mkBtn('重新读取', '重新读取', 'wd-enh-retry');
        retry.addEventListener('click', function () { retry.disabled = true; refresh(); });
        bodyEl.appendChild(retry);
      });
    }

    /* ===== 客户端更新策略（增强页「彻底静音」开关）===== */
    // 开关本身只写 DATA_DIR/client-update-policy.json；客户端进程启动时由
    // workbuddy-launch-env.js 读它决定 WORKBUDDY_UPDATE_URL 走官方域还是本机 204。
    // 所以改完必须重启客户端 —— 这里用两步确认（Electron 不实现 window.confirm，
    // 弹原生确认会静默返回 false，等于按钮永远点不动）。
    function wireUpdatePolicy() {
      if (!enhancePane) return;
      var sw = enhancePane.querySelector('#wbs-update-mute');
      var statusEl = enhancePane.querySelector('#wbs-update-status');
      var restartRow = enhancePane.querySelector('#wbs-update-restart-row');
      var restartBtn = enhancePane.querySelector('#wbs-update-restart');
      if (!sw) return;

      function paint(d) {
        sw.checked = !!(d && d.mute);
        sw.disabled = !!(d && d.supported === false);
        if (!statusEl) return;
        if (d && d.supported === false) statusEl.textContent = '当前客户端不支持';
        else if (!d) statusEl.textContent = '读取失败';
        else statusEl.textContent = d.mute ? '已暂停' : '随官方更新';
      }

      function sync() {
        enhanceRead(sw, function () { return api('/api/client-update-policy'); }, function (d) {
          if (typeof d.mute !== 'boolean' && d.supported !== false) throw new Error('读取失败');
          paint(d);
        });
      }

      sw.addEventListener('change', function () {
        var mute = sw.checked;
        sw.disabled = true;
        api('/api/client-update-policy-set', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ mute: mute }),
        })
          .then(function (d) {
            if (!d || !d.ok || d.mute !== mute) throw new Error((d && d.error) || 'daemon 未确认');
            paint(d);
            if (restartRow) restartRow.style.display = '';
            toast('设置已保存，重启后生效', false, root);
          })
          .catch(function (e) {
            sw.checked = !mute;
            toast('设置失败: ' + (e.message || e), true, root);
          })
          .then(function () { sw.disabled = false; });
      });

      if (restartBtn) {
        var armed = false;
        var armTimer = null;
        restartBtn.__wdDisarm = function () {
          if (!armed) return;
          clearTimeout(armTimer);
          armed = false;
          restartBtn.textContent = '重启客户端';
        };
        sw.addEventListener('change', restartBtn.__wdDisarm);
        restartBtn.addEventListener('click', function () {
          if (!armed) {
            armed = true;
            restartBtn.textContent = '确认重启（会中断当前会话）';
            armTimer = setTimeout(restartBtn.__wdDisarm, 5000);
            return;
          }
          clearTimeout(armTimer);
          armed = false;
          restartBtn.disabled = true;
          restartBtn.textContent = '正在重启…';
          api('/api/client/relaunch', { method: 'POST' })
            .then(function () { toast('正在重启客户端…', false, root); })
            .catch(function (e) {
              restartBtn.disabled = false;
              restartBtn.textContent = '重启客户端';
              toast('重启失败: ' + (e.message || e), true, root);
            });
        });
      }

      sync();
    }

    function wireModelSwitchGuard() {
      if (!enhancePane) return;
      var sw = enhancePane.querySelector('#wbs-msguard-toggle');
      var statusEl = enhancePane.querySelector('#wbs-msguard-status');
      if (!sw) return;
      function paint(d) {
        sw.checked = !!(d && d.enabled);
        if (statusEl) statusEl.textContent = d.enabled ? '已开启' : '已关闭';
      }
      function sync() {
        enhanceRead(sw, function () { return api('/api/model-switch-check'); }, function (d) {
          if (typeof d.enabled !== 'boolean') throw new Error('读取失败');
          paint(d);
        });
      }
      sw.addEventListener('change', function () {
        var enabled = sw.checked;
        sw.disabled = true;
        api('/api/model-switch-guard-set', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ enabled: enabled }),
        })
          .then(function (d) {
            if (!d || !d.ok || d.enabled !== enabled) throw new Error((d && d.error) || 'daemon 未确认');
            paint(d);
            toast(enabled ? '已开启：切换没生效时会提醒你' : '已关闭切换提醒', false, root);
          })
          .catch(function (e) {
            sw.checked = !enabled;
            toast('设置失败: ' + (e.message || e), true, root);
          })
          .then(function () { sw.disabled = false; });
      });
      sync();
    }
    function wireAccountPrefSync() {
      if (!enhancePane) return;
      var sw = enhancePane.querySelector('#wbs-account-pref-switch');
      if (!sw) return;
      function paint(d) { sw.checked = !!(d && d.enabled); }
      function sync() {
        enhanceRead(sw, function () { return api('/api/account-pref-sync'); }, function (d) {
          if (!d || typeof d.enabled !== 'boolean') throw new Error('读取失败');
          paint(d);
        });
      }
      sw.addEventListener('change', function () {
        var next = sw.checked;
        sw.disabled = true;
        api('/api/account-pref-sync-set', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ enabled: next }),
        }).then(function (d) {
          if (!d || !d.ok || d.enabled !== next) throw new Error('保存失败');
          paint(d);
          toast(next ? '已开启切号同步默认模型与思考强度' : '已关闭切号同步模型与思考强度', false, root);
        }).catch(function (e) {
          sw.checked = !next;
          toast('设置失败: ' + (e.message || e), true, root);
        }).then(function () { sw.disabled = false; });
      });
      sync();
    }
    function wireEnhancePane() {
      try { wireAccountPrefSync(); } catch (e) { /* 开关失败不影响增强页 */ }
      try {
        var fastSw = enhancePane.querySelector('#wbs-fast-switch');
        if (fastSw) {
          enhanceRead(fastSw, function () { return api('/api/fast-switch'); }, function (d) { fastSw.checked = !!(d && d.enabled); });
          fastSw.addEventListener('change', function () {
            var next = fastSw.checked;
            fastSw.disabled = true;
            api('/api/fast-switch-set', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ enabled: next }),
            }).then(function (d) {
              if (!d || !d.ok || d.enabled !== next) throw new Error('保存失败');
              fastSw.checked = !!(d && d.enabled);
              toast(next ? '已开启实验性免重启切号（失败将自动回退重启）' : '已关闭实验性免重启切号', false, root);
            }).catch(function (e) {
              fastSw.checked = !next;
              toast('设置失败: ' + (e.message || e), true, root);
            }).then(function () { fastSw.disabled = false; });
          });
        }
      } catch (e) { /* 实验开关失败不影响增强页 */ }
      try { buildGatewayCard(); } catch (e) { /* 卡片失败不影响既有面板 */ }
      try { wireUpdatePolicy(); } catch (e) { /* 卡片失败不影响既有面板 */ }
      try { wireModelSwitchGuard(); } catch (e) { /* 卡片失败不影响既有面板 */ }
      // 决策弹窗开关
      askSwitch = enhancePane.querySelector('#wbs-ask-switch');
      if (askSwitch) {
        askSwitch.addEventListener('change', function () {
          var enabled = this.checked;
          api('/api/ask-mode-set', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ enabled: enabled }),
          })
            .then(function (d) {
              toast(enabled
                ? '已开启：需要你决策时 WorkBuddy 会用弹窗提问（全局生效）'
                : '已关闭：WorkBuddy 需要决策时可能改用文本询问', false, root);
            })
            .catch(function (e) {
              toast('设置失败: ' + (e.message || e), true, root);
              askSwitch.checked = !enabled;
            });
        });
      }
      syncAskSwitch();
      wireNoDisturbPane();
      wireAutoContinuePane();
      wireSessionControls();
      // （开发调试入口已抽离至独立脚本 picker-internal.js，连点 logo 右侧按钮呼出）
    }

