    // ===== 模型 pane（当前模型 + WorkDaddy 本地备份） =====
    var modelsState = { tab: 'official', official: [], groups: [], imports: [], selected: {}, batch: false, officialError: '', query: '', feature: '', loading: false, error: '', serial: 0 };
    var modelFeatures = { supportsToolCall: '工具调用', supportsImages: '图片输入', supportsReasoning: '推理' };
    function modelMatches(model) {
      if (modelsState.feature && !model[modelsState.feature]) return false;
      return !modelsState.query || [model.name, model.id, model.vendor, modelHost(model)].some(function (value) {
        return String(value || '').toLowerCase().includes(modelsState.query);
      });
    }
    function modelHost(model) {
      try { return new URL(model.url).host; } catch (_) { return ''; }
    }
    function modelVisibleIds() {
      return Array.from(modelsPane.querySelectorAll('#wbs-model-list [data-model-select]'), function (box) { return box.dataset.modelSelect; });
    }
    function resetModelFilter() {
      modelsState.query = modelsState.feature = '';
      modelsPane.querySelector('#wd-model-query').value = '';
      modelsPane.querySelector('#wd-model-feature').value = '';
      modelsState.selected = {};
    }
    function buildModelsPane() {
      if (!modelsPane) return;
      modelsPane.dataset.built = '1';
      modelsPane.innerHTML =
        '<div class="wbs-pcard wbs-model-card">' +
        '<div class="wd-model-head"><div class="wbs-model-tabs" role="tablist" aria-label="配置类型">' +
        '<button class="wbs-model-tab active" type="button" role="tab" aria-selected="true" aria-controls="wbs-model-list" data-model-tab="official">已配置<span class="wbs-model-tab-count" id="wbs-model-official-count">—</span></button>' +
        '<button class="wbs-model-tab" type="button" role="tab" tabindex="-1" aria-selected="false" aria-controls="wbs-model-list" data-model-tab="mine">备选模型<span class="wbs-model-tab-count" id="wbs-model-mine-count">—</span></button>' +
        '</div><button type="button" class="wbs-model-icon-action" id="wd-model-refresh" title="刷新" aria-label="刷新">' + shellIcon('M20 11a8 8 0 1 0-2.4 6.7M20 5v6h-6') + '</button></div>' +
        '<div class="wd-model-filters"><label class="wd-find wd-list-search">' + shellIcon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6') + '<input id="wd-model-query" type="search" aria-label="搜索模型或服务商" placeholder="搜索模型或服务商" aria-controls="wbs-model-list" autocomplete="off" spellcheck="false"></label>' +
        '<select id="wd-model-feature" aria-label="模型能力" aria-controls="wbs-model-list"><option value="">全部能力</option>' + Object.keys(modelFeatures).map(function (key) { return '<option value="' + key + '">' + modelFeatures[key] + '</option>'; }).join('') + '</select></div>' +
        '<div class="wbs-model-count" id="wbs-model-count" role="status" aria-atomic="true"></div>' +
        '<div class="wbs-model-list" id="wbs-model-list" role="tabpanel" tabindex="0" aria-label="模型列表"><div class="wbs-empty">加载中…</div></div>' +
        '<div class="wbs-model-toolbar">' +
        '<span class="wbs-model-imports" id="wbs-model-imports"></span>' +
        '<span class="wbs-model-toolbar-spacer"></span>' +
        '<button class="wbs-sess-bbtn" type="button" id="wbs-model-batch" style="display:none">批量管理</button>' +
        '<div class="wbs-model-batchbar" id="wbs-model-batchbar" style="display:none">' +
        '<button class="wbs-sess-bbtn wbs-model-check-all" type="button" id="wbs-model-check-all">全选</button>' +
        '<span class="wbs-model-batch-count" id="wbs-model-batch-count">已选 0</span>' +
        '<button class="wbs-sess-bbtn wbs-model-batch-action" type="button" id="wbs-model-batch-action"></button>' +
        '<button class="wbs-sess-bbtn wbs-sess-done" type="button" id="wbs-model-done">取消</button>' +
        '</div>' +
        '</div>' +
        '<div class="wbs-model-tip" id="wbs-model-tip" style="display:none"><span class="wbs-model-tip-ico">' + MODEL_TIP_SVG + '</span><span>启用只更新模型配置，不会切换当前对话的模型。</span></div>' +
        '</div>' +
        '<div class="wbs-modal-mask" id="wbs-model-confirm" style="display:none"><div class="wbs-modal"><div class="wbs-modal-title" id="wbs-model-confirm-title">确认操作</div><div class="wbs-modal-body" id="wbs-model-confirm-body"></div><div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" id="wbs-model-confirm-cancel">取消</button><button class="wbs-modal-btn wbs-modal-ok" type="button" id="wbs-model-confirm-ok">确定</button></div></div></div>' +
        '<div class="wbs-modal-mask" id="wbs-model-edit" style="display:none"><div class="wbs-modal wbs-model-edit-modal"><div class="wbs-modal-title">编辑模型</div><div class="wbs-model-edit-form"><label class="wbs-model-edit-field"><span>自定义名称</span><input id="wbs-model-edit-name" type="text" autocomplete="off" placeholder="例如我的 DeepSeek"></label><label class="wbs-model-edit-field"><span>模型名</span><input id="wbs-model-edit-id" type="text" autocomplete="off" placeholder="例如 deepseek-v4-flash"></label><label class="wbs-model-edit-field"><span>URL</span><input id="wbs-model-edit-url" type="url" autocomplete="off"></label><label class="wbs-model-edit-field"><span>API Key</span><span class="wbs-model-secret-wrap"><input id="wbs-model-edit-key" type="password" autocomplete="off"><button class="wbs-model-eye" id="wbs-model-edit-eye" type="button" title="显示或隐藏 API Key" aria-label="显示或隐藏 API Key"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></svg></button></span></label></div><div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" id="wbs-model-edit-cancel">取消</button><button class="wbs-modal-btn wbs-modal-ok" type="button" id="wbs-model-edit-save">保存</button></div></div></div>';
      wireModelsPane();
      loadModels();
    }
    // 前端脱敏：与后端 maskApiKey 一致。cell 列表展示短脱敏串，title 同样脱敏；编辑弹窗用明文原值
    function maskModelKey(apiKey) {
      var value = String(apiKey || '');
      if (!value) return '';
      if (value.length <= 8) return '••••••';
      var prefix = value.slice(0, Math.min(3, value.length - 8));
      return prefix + '••••' + value.slice(-4);
    }
    function modelDetailsHtml(model) {
      var host = modelHost(model);
      var url = '—';
      if (host) { var endpoint = new URL(model.url); url = endpoint.origin + endpoint.pathname; }
      var masked = maskModelKey(model.apiKey);
      var abilities = Object.keys(modelFeatures).filter(function (key) { return model[key]; });
      return '<details class="wbs-model-details"><summary>' + shellIcon('M9 6l6 6-6 6', 14) +
        '<span class="wd-model-host" data-wbs-i18n-skip>' + esc(host || 'URL —') + '</span>' +
        abilities.map(function (key) { return '<span class="wd-model-feature">' + modelFeatures[key] + '</span>'; }).join('') + '</summary>' +
        '<div class="wbs-model-field"><span>URL</span><strong class="wbs-model-url" data-wbs-i18n-skip>' + esc(url) + '</strong></div>' +
        '<div class="wbs-model-field"><span>API Key</span><strong class="wbs-model-key"' + (masked ? ' data-wbs-i18n-skip' : '') + '>' + esc(masked || '未设置') + '</strong></div>' +
        '</details>';
    }
    function modelReplacesExisting(model) {
      var id = String(model.id || model.name || '').trim();
      return modelsState.official.some(function (entry) { return entry.id === id; });
    }
    function modelRowHtml(model, options) {
      options = options || {};
      var selectionKey = options.selectionKey || '';
      var checked = selectionKey && modelsState.selected[selectionKey] ? ' checked' : '';
      var name = model.name || model.id || '(未命名)';
      var checkbox = modelsState.batch && selectionKey ? '<input class="wbs-model-check" type="checkbox" aria-label="' + escAttr(name) + '" data-wbs-i18n-skip data-model-select="' + escAttr(selectionKey) + '"' + checked + '>' : '';
      // 批量模式不混入单行操作，常规模式下键盘和鼠标均可直接访问。
      var actions = options.official
        ? '<div class="wbs-model-actions">' +
          '<button class="wbs-model-icon-action" type="button" data-model-backup="' + escAttr(model.index) + '" title="备份" aria-label="备份">' + MODEL_BACKUP_SVG + '</button>' +
          '<button class="wbs-model-icon-action" type="button" data-model-test="' + escAttr(model.index) + '" title="连通测试" aria-label="连通测试">' + MODEL_TEST_SVG + '</button>' +
          '<button class="wbs-model-icon-action wbs-model-danger-action" type="button" data-model-delete-official="' + escAttr(model.index) + '" title="删除" aria-label="删除">' + TRASH_SVG + '</button>' +
          '</div>'
        : '<div class="wbs-model-actions">' +
          '<button class="wbs-model-icon-action" type="button" data-model-copy="' + escAttr(model.backupId) + '" title="复制" aria-label="复制">' + MODEL_COPY_SVG + '</button>' +
          '<button class="wbs-model-icon-action" type="button" data-model-edit="' + escAttr(model.backupId) + '" title="编辑" aria-label="编辑">' + MODEL_EDIT_SVG + '</button>' +
          '<button class="wbs-model-action wbs-model-enable" type="button" data-model-enable="' + escAttr(model.backupId) + '" title="启用"><span class="wbs-model-enable-icon">' + MODEL_ENABLE_SVG + '</span><span>启用</span></button>' +
          '</div>';
      var tags = model.vendor ? '<span data-wbs-i18n-skip>' + esc(model.vendor) + '</span>' : '';
      if (options.official && model.id && model.id !== name) tags += '<span class="wbs-model-tag-id" data-wbs-i18n-skip>' + esc(model.id) + '</span>';
      if (!options.official && !modelsState.officialError) {
        var replaces = modelReplacesExisting(model);
        tags += '<span class="wd-model-effect">' + (replaces ? '启用将替换同 ID 配置' : '启用将新增配置') + '</span>';
      }
      return '<div class="wbs-model-row' + (options.official ? '' : ' wbs-model-backup-row') + '">' +
        '<div class="wbs-model-main">' +
        '<div class="wbs-model-title-row">' + checkbox +
        '<div class="wbs-model-name" data-wbs-i18n-skip title="' + escAttr(name) + '">' + esc(name) + '</div>' +
        (modelsState.batch ? '' : actions) + '</div>' +
        (tags ? '<div class="wbs-model-tag-row">' + tags + '</div>' : '') +
        modelDetailsHtml(model) +
        '</div></div>';
    }

    function loadModels() {
      if (!modelsPane) return;
      var serial = ++modelsState.serial;
      modelsState.loading = true;
      modelsState.batch = false;
      modelsState.selected = {};
      modelsState.error = modelsState.officialError = '';
      modelsState.official = []; modelsState.groups = []; modelsState.imports = [];
      renderModels();
      api('/api/models').then(function (data) {
        if (!alive || serial !== modelsState.serial) return;
        modelsState.official = data.official || [];
        modelsState.groups = data.backups || [];
        modelsState.imports = data.imports || [];
        modelsState.officialError = data.officialError || '';
        modelsState.loading = false;
        renderModels();
      }).catch(function (e) {
        if (!alive || serial !== modelsState.serial) return;
        modelsState.loading = false;
        modelsState.error = e.message || String(e);
        renderModels();
      });
    }
    function updateModelCounts() {
      if (!modelsPane) return;
      var officialCount = modelsPane.querySelector('#wbs-model-official-count');
      var mineCount = modelsPane.querySelector('#wbs-model-mine-count');
      var count = modelsPane.querySelector('#wbs-model-count');
      var backupCount = modelsState.groups.reduce(function (n, group) { return n + (group.items || []).length; }, 0);
      var unavailable = modelsState.loading || modelsState.error;
      if (officialCount) officialCount.textContent = unavailable || modelsState.officialError ? '—' : modelsState.official.length;
      if (mineCount) mineCount.textContent = unavailable ? '—' : backupCount;
      var total = modelsState.tab === 'official' ? modelsState.official.length : backupCount;
      var results = modelsPane.querySelectorAll('.wbs-model-row').length;
      count.textContent = !unavailable && total && (modelsState.query || modelsState.feature) && !(modelsState.tab === 'official' && modelsState.officialError) ? panelText('匹配 ', 'Matches: ') + results + ' / ' + total : '';
      modelsPane.querySelector('#wbs-model-batch').disabled = !results;
      modelsPane.querySelector('#wd-model-refresh').disabled = modelsState.loading || modelsState.batch;
    }
    function renderModels() {
      if (!modelsPane) return;
      var list = modelsPane.querySelector('#wbs-model-list');
      if (!list) return;
      modelsPane.querySelectorAll('.wbs-model-tab').forEach(function (tab) {
        var selected = tab.getAttribute('data-model-tab') === modelsState.tab;
        tab.classList.toggle('active', selected);
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        tab.tabIndex = selected ? 0 : -1;
      });
      var official = modelsState.tab === 'official';
      var error = modelsState.error || (official && modelsState.officialError);
      list.setAttribute('aria-busy', String(modelsState.loading));
      modelsPane.querySelector('.wbs-model-toolbar').hidden = !!(modelsState.loading || error);
      var batchBtn = modelsPane.querySelector('#wbs-model-batch');
      if (batchBtn) batchBtn.style.display = !modelsState.batch ? '' : 'none';
      var batchbar = modelsPane.querySelector('#wbs-model-batchbar');
      if (batchbar) batchbar.style.display = modelsState.batch ? 'flex' : 'none';
      var tip = modelsPane.querySelector('#wbs-model-tip');
      tip.style.display = !official && modelsState.groups.length && !modelsState.batch && !error ? '' : 'none';
      var imports = modelsPane.querySelector('#wbs-model-imports');
      if (imports) {
        imports.style.display = modelsState.tab === 'official' && !modelsState.batch ? '' : 'none';
        imports.innerHTML = modelsState.imports.map(function (source) {
          var disabled = source.shared ? ' disabled' : (source.available ? '' : ' disabled');
          var title = source.shared
            ? '两个 WorkBuddy 客户端共用同一份模型配置，无需导入，切换客户端即可看到模型'
            : (source.available ? '只导入当前不存在的模型，同名模型保留当前配置' : '未找到模型配置文件');
          var label = source.shared ? '模型配置已共用' : '从 ' + esc(source.name) + ' 导入';
          return '<button class="wbs-sess-bbtn wbs-model-import" type="button" data-model-import="' + escAttr(source.profileId) + '" title="' + escAttr(title) + '"' + disabled + '>' + label + '</button>';
        }).join('') + '<span class="wbs-model-third-party"><button class="wbs-sess-bbtn" id="wbs-model-third-party" type="button" aria-haspopup="menu" aria-expanded="false">从第三方导入</button><span class="wbs-model-source-menu" id="wbs-model-source-menu" role="menu" style="display:none"><button type="button" role="menuitem" id="wbs-model-source-cc-switch">CC Switch</button></span></span>';
      }
      var html = '';
      if (modelsState.loading) html = '<div class="wbs-empty">加载中…</div>';
      else if (error) {
        html = '<div class="wbs-empty" role="alert"><span>' + (modelsState.error ? '模型加载失败' : '当前模型加载失败') + '</span><div data-wbs-i18n-skip>' + esc(error) + '</div><button class="wbs-empty-action" type="button" data-wd-model-retry>重试</button></div>';
      } else if (official) {
        html = modelsState.official.filter(modelMatches).map(function (model) {
          return modelRowHtml(model, { official: true, selectionKey: 'official:' + model.index });
        }).join('');
        if (!modelsState.official.length) html = '<div class="wbs-empty">当前还未添加模型</div>';
      } else {
        html = modelsState.groups.map(function (group) {
          var items = (group.items || []).filter(modelMatches);
          if (!items.length) return '';
          return '<div class="wbs-model-group"><div class="wbs-model-group-head"><span class="wbs-model-group-title" data-wbs-i18n-skip>' + esc(group.id || '(未命名模型)') + '</span><span class="wbs-model-group-count">' + items.length + '</span></div>' + items.map(function (model) {
            return modelRowHtml(model, { selectionKey: 'backup:' + model.backupId });
          }).join('') + '</div>';
        }).join('');
        if (!modelsState.groups.length) html = '<div class="wbs-empty">还没有模型备份<div>从已配置的模型中选择「备份」，即可在这里保留多套配置。</div></div>';
      }
      list.innerHTML = html || '<div class="wbs-empty">没有匹配的模型<button class="wbs-empty-action" type="button" data-wd-model-clear>清除筛选</button></div>';
      if (!official && modelsState.officialError) {
        tip.lastElementChild.textContent = '请先刷新并确认已配置的模型，再启用备选。';
        list.querySelectorAll('[data-model-enable]').forEach(function (button) { button.disabled = true; });
      } else { tip.lastElementChild.textContent = '启用只更新模型配置，不会切换当前对话的模型。'; }
      updateModelCounts();
      updateModelBatchState();
      applyI18n(modelsPane.querySelector('.wbs-model-card'));
    }
    function updateModelBatchState() {
      if (!modelsPane) return;
      var ids = modelVisibleIds().filter(function (id) { return modelsState.selected[id]; });
      var count = modelsPane.querySelector('#wbs-model-batch-count');
      var action = modelsPane.querySelector('#wbs-model-batch-action');
      if (count) count.textContent = '已选 ' + ids.length;
      if (action) {
        action.disabled = !ids.length;
        action.textContent = '删除选中';
      }
      var all = modelVisibleIds();
      var allSelected = all.length > 0 && all.every(function (id) { return modelsState.selected[id]; });
      var checkAll = modelsPane.querySelector('#wbs-model-check-all');
      if (checkAll) { checkAll.disabled = !all.length; checkAll.textContent = allSelected ? '取消全选' : '全选'; }
    }
    function closeModelOverlays() {
      if (!modelsPane || !modelsPane.dataset.built) return;
      modelsPane.querySelectorAll('#wbs-model-confirm-cancel, #wbs-model-edit-cancel').forEach(function (button) {
        if (button.closest('.wbs-modal-mask').style.display !== 'none') button.click();
      });
      closeThirdPartyMenu();
    }
    function showModelDialog(mask, initialFocus) {
      var previous = document.activeElement;
      var card = modelsPane.querySelector('.wbs-model-card');
      var dialog = mask.querySelector('.wbs-modal');
      var title = dialog.querySelector('.wbs-modal-title');
      if (!title.id) title.id = mask.id + '-title';
      dialog.setAttribute('role', 'dialog'); dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('aria-labelledby', title.id);
      card.setAttribute('inert', '');
      mask.style.display = '';
      applyI18n(dialog);
      initialFocus.focus();
      mask.onkeydown = function (event) {
        if (event.isComposing) return;
        if (event.key === 'Escape') {
          event.stopPropagation(); event.preventDefault(); mask.querySelector('[id$="-cancel"]').click();
        } else if (event.key === 'Tab') {
          var fields = dialog.querySelectorAll('input:not(:disabled), button:not(:disabled)');
          var first = fields[0], last = fields[fields.length - 1];
          if (event.shiftKey && event.target === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && event.target === last) { event.preventDefault(); first.focus(); }
        }
      };
      return function () {
        if (mask.style.display === 'none') return;
        mask.style.display = 'none'; mask.onkeydown = mask.onclick = null;
        card.removeAttribute('inert');
        if (previous && previous.isConnected && modelsPane.classList.contains('active')) previous.focus();
      };
    }
    function showModelConfirm(title, bodyText, onConfirm, subject, action) {
      var mask = modelsPane.querySelector('#wbs-model-confirm');
      var titleEl = modelsPane.querySelector('#wbs-model-confirm-title');
      var body = modelsPane.querySelector('#wbs-model-confirm-body');
      var ok = modelsPane.querySelector('#wbs-model-confirm-ok');
      var cancel = modelsPane.querySelector('#wbs-model-confirm-cancel');
      titleEl.textContent = title;
      body.textContent = bodyText;
      var targets = modelsState.batch ? Array.from(modelsPane.querySelectorAll('.wbs-model-check:checked'), function (box) { return box.getAttribute('aria-label'); }) : [subject];
      if (targets.length && targets[0]) {
        var context = document.createElement('strong'); context.className = 'wd-model-target';
        context.setAttribute('data-wbs-i18n-skip', '');
        context.textContent = (modelsState.batch ? panelText('已选 ', 'Selected: ') + targets.length + ' · ' : '') + targets.slice(0, 3).join(' / ') + (targets.length > 3 ? ' …' : '');
        body.prepend(context);
      }
      mask.querySelector('.wbs-modal').setAttribute('aria-describedby', body.id);
      var enabling = action === 'enable';
      ok.textContent = enabling ? '启用' : '删除';
      setDecisionTone(mask, !enabling);
      mask.style.display = '';
      var release = bindPanelLayer(mask, cancel, function () { close(); });
      var close = function () {
        mask.style.display = 'none'; mask.onclick = ok.onclick = cancel.onclick = null;
        release(modelsPane.classList.contains('active'));
      };
      cancel.onclick = close;
      mask.onclick = function (event) { if (event.target === mask) close(); };
      ok.onclick = function () { close(); onConfirm(); };
    }
    function closeThirdPartyMenu() {
      var menu = modelsPane.querySelector('#wbs-model-source-menu');
      var button = modelsPane.querySelector('#wbs-model-third-party');
      if (menu) menu.style.display = 'none';
      if (button) button.setAttribute('aria-expanded', 'false');
    }
    function openThirdPartyModels(data) {
      var prior = modelsPane.querySelector('#wbs-model-third-party-modal');
      if (prior) prior.remove();
      var mask = document.createElement('div');
      mask.className = 'wbs-modal-mask';
      mask.id = 'wbs-model-third-party-modal';
      mask.innerHTML = '<div class="wbs-modal wbs-model-import-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-model-import-title"><div class="wbs-modal-title" id="wbs-model-import-title">从 CC Switch 导入模型</div><div class="wbs-modal-body"></div><div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" data-third-cancel>取消</button><button class="wbs-modal-btn wbs-modal-ok" type="button" data-third-ok>确定</button></div></div>';
      modelsPane.appendChild(mask);
      var body = mask.querySelector('.wbs-modal-body');
      var title = mask.querySelector('.wbs-modal-title');
      var ok = mask.querySelector('[data-third-ok]');
      var cancel = mask.querySelector('[data-third-cancel]');
      // The preview contains only importable models. It no longer has an available flag.
      var rows = Array.isArray(data.models) ? data.models : [];
      var groups = [];
      rows.forEach(function (row) {
        var key = row.providerKey || row.key;
        var group = groups.find(function (item) { return item.key === key; });
        if (!group) { group = { key: key, provider: row.provider || row.name, appType: row.appType, rows: [] }; groups.push(group); }
        group.rows.push(row);
      });
      var appNames = { claude: 'Claude Code', codex: 'Codex', gemini: 'Gemini', opencode: 'OpenCode', openclaw: 'OpenClaw' };
      var apps = Object.keys(appNames).filter(function (app) { return groups.some(function (group) { return group.appType === app; }); });
      var activeApp = apps[0] || '';
      var visibleGroups = function () { return groups.filter(function (group) { return group.appType === activeApp; }); };
      var chosen = {};
      groups.forEach(function (group) { chosen[group.key] = true; });
      var step = 'select', pending = false;
      var selectedGroups = function () { return visibleGroups().filter(function (group) { return chosen[group.key]; }); };
      var selectedIds = function () { return selectedGroups().reduce(function (ids, group) { return ids.concat(group.rows.map(function (row) { return row.key; })); }, []); };
      var close = function () {
        if (pending) return;
        mask.remove();
        var trigger = modelsPane.querySelector('#wbs-model-third-party');
        if (trigger) trigger.focus();
      };
      var updateCount = function () {
        var count = selectedGroups().length;
        var all = body.querySelector('[data-third-all]');
        var total = visibleGroups().length;
        if (all) { all.checked = total > 0 && count === total; all.indeterminate = count > 0 && count < total; all.disabled = !total; }
        var label = body.querySelector('[data-third-count]');
        if (label) label.textContent = '已选 ' + count + ' / ' + total;
        ok.disabled = !count;
      };
      body.innerHTML = '<div class="wbs-third-toolbar"><select class="wbs-sess-select" data-third-app aria-label="来源客户端">' + apps.map(function (app) { return '<option value="' + escAttr(app) + '">' + esc(appNames[app]) + '</option>'; }).join('') + '</select><label class="wbs-third-all"><input type="checkbox" data-third-all><span>全选</span><span data-third-count></span></label></div><div data-third-list></div>';
      var renderGroups = function () {
        var visible = visibleGroups();
        body.querySelector('[data-third-list]').innerHTML = visible.length ? visible.map(function (group) {
          var credentials = [];
          group.rows.forEach(function (row) {
            if (!credentials.some(function (item) { return item.url === row.url && item.apiKey === row.apiKey; })) credentials.push(row);
          });
          return '<label class="wbs-third-row"><input type="checkbox" data-third-key="' + escAttr(group.key) + '"' + (chosen[group.key] ? ' checked' : '') + '><span class="wbs-third-text"><strong>' + esc(group.provider || '未命名供应商') + '</strong><span>' + esc(group.rows.map(function (row) { return row.id; }).join(' / ')) + '</span>' + credentials.map(function (row) { return (row.url ? '<span>' + esc(row.url) + '</span>' : '') + (row.apiKey ? '<span>apiKey：' + esc(row.apiKey) + '</span>' : ''); }).join('') + '</span></label>';
        }).join('') : '<div class="wbs-empty">未找到可导入的模型配置</div>';
        updateCount();
      };
      renderGroups();
      body.onchange = function (event) {
        if (pending) return;
        var input = event.target;
        if (input.hasAttribute('data-third-app')) {
          activeApp = input.value;
          renderGroups();
          return;
        }
        if (input.hasAttribute('data-third-all')) {
          visibleGroups().forEach(function (group) { chosen[group.key] = input.checked; });
          body.querySelectorAll('[data-third-key]').forEach(function (box) { box.checked = input.checked; });
        } else if (input.hasAttribute('data-third-key')) chosen[input.getAttribute('data-third-key')] = input.checked;
        updateCount();
      };
      cancel.onclick = close;
      mask.addEventListener('click', function (event) { event.stopPropagation(); if (event.target === mask) close(); });
      ['pointerdown', 'mousedown', 'keyup'].forEach(function (name) { mask.addEventListener(name, function (event) { event.stopPropagation(); }); });
      mask.addEventListener('keydown', function (event) {
        event.stopPropagation();
        if (event.key === 'Escape') { event.preventDefault(); close(); }
        if (event.key === 'Tab') {
          var controls = Array.from(mask.querySelectorAll('button:not(:disabled),select:not(:disabled),input:not(:disabled)'));
          var first = controls[0], last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
        }
      });
      ok.onclick = function () {
        if (pending) return;
        var ids = selectedIds();
        if (!ids.length) return;
        pending = true;
        ok.disabled = true;
        cancel.disabled = true;
        body.querySelectorAll('input,select').forEach(function (input) { input.disabled = true; });
        ok.textContent = '导入中…';
        api('/api/models/third-party/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ snapshot: data.snapshot, ids: ids, confirmed: step === 'confirm' }) })
          .then(function (result) {
            pending = false;
            if (result.confirmationRequired) {
              step = 'confirm';
              mask.querySelector('.wbs-modal').classList.add('wbs-model-import-confirm');
              title.textContent = '确认覆盖同名模型？';
              body.onchange = null;
              body.textContent = (result.replaced ? '将覆盖 ' + result.replaced + ' 个现有模型。' : '') +
                (result.duplicateIds ? '所选配置中有 ' + result.duplicateIds + ' 个重复模型 ID，当前模型将采用最后一项。' : '') +
                '导入前会自动备份，所选配置也会保存到「备选模型」。';
              ok.disabled = false;
              cancel.disabled = false;
              ok.textContent = '确认导入';
              cancel.focus();
              return;
            }
            close();
            toast('已导入 ' + result.imported + ' 个模型' + (result.replaced ? '，覆盖 ' + result.replaced + ' 个现有模型' : '') + '，所选配置已保存到「备选模型」', false, root);
            loadModels();
          }).catch(function (error) {
            pending = false;
            ok.disabled = false;
            cancel.disabled = false;
            body.querySelectorAll('input,select').forEach(function (input) { input.disabled = false; });
            ok.textContent = step === 'confirm' ? '确认导入' : '确定';
            toast(error.message || '导入失败，请重新读取模型列表', true, root);
          });
      };
      cancel.focus();
    }
    function wireModelsPane() {
      var query = modelsPane.querySelector('#wd-model-query');
      var feature = modelsPane.querySelector('#wd-model-feature');
      var list = modelsPane.querySelector('#wbs-model-list');
      function filterModels() {
        var value = query.value.trim().toLowerCase();
        if (value === modelsState.query && feature.value === modelsState.feature) return;
        modelsState.query = value; modelsState.feature = feature.value;
        modelsState.selected = {}; list.scrollTop = 0; renderModels();
      }
      query.addEventListener('input', function (event) { if (!event.isComposing) filterModels(); });
      query.addEventListener('compositionend', filterModels);
      feature.addEventListener('change', filterModels);
      query.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape' || !query.value || event.isComposing) return;
        event.preventDefault(); event.stopPropagation(); query.value = ''; filterModels();
      });
      modelsPane.querySelector('.wbs-model-tabs').addEventListener('keydown', function (event) {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault(); event.stopPropagation();
        var first = event.key === 'Home' || (event.key !== 'End' && modelsState.tab !== 'official');
        var next = modelsPane.querySelector('[data-model-tab="' + (first ? 'official' : 'mine') + '"]');
        next.click(); next.focus();
      });
      modelsPane.querySelector('#wd-model-refresh').addEventListener('click', loadModels);
      list.addEventListener('click', function (event) {
        if (event.target.closest('[data-wd-model-retry]')) { query.focus(); loadModels(); }
        if (event.target.closest('[data-wd-model-clear]')) { resetModelFilter(); renderModels(); query.focus(); }
      });
      listen(document, 'click', function (event) { if (!event.target.closest || !event.target.closest('.wbs-model-third-party')) closeThirdPartyMenu(); });
      modelsPane.addEventListener('keydown', function (event) {
        var menu = modelsPane.querySelector('#wbs-model-source-menu');
        if (event.key === 'Escape' && menu && menu.style.display !== 'none') {
          event.preventDefault(); event.stopPropagation(); closeThirdPartyMenu();
          modelsPane.querySelector('#wbs-model-third-party').focus();
        }
      });
      modelsPane.addEventListener('click', function (event) {
        var third = event.target.closest ? event.target.closest('#wbs-model-third-party') : null;
        if (third && !third.disabled) {
          var menu = modelsPane.querySelector('#wbs-model-source-menu');
          if (menu.style.display !== 'none') { closeThirdPartyMenu(); return; }
          third.disabled = true;
          api('/api/models/third-party').then(function (result) {
            if (!(result.sources || []).some(function (source) { return source.id === 'cc-switch'; })) { toast('未检测到 CC Switch 本地模型配置', true, root); return; }
            menu.style.display = '';
            third.setAttribute('aria-expanded', 'true');
            menu.querySelector('button').focus();
          }).catch(function (error) { toast(error.message || '读取第三方配置失败', true, root); }).finally(function () { third.disabled = false; });
          return;
        }
        var cc = event.target.closest ? event.target.closest('#wbs-model-source-cc-switch') : null;
        if (cc && !cc.disabled) {
          closeThirdPartyMenu();
          cc.disabled = true;
          api('/api/models/third-party/preview', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'cc-switch' }) })
            .then(openThirdPartyModels).catch(function (error) { toast(error.message || '读取 CC Switch 模型失败', true, root); }).finally(function () { cc.disabled = false; });
          return;
        }
        var tab = event.target.closest ? event.target.closest('.wbs-model-tab') : null;
        if (tab) {
          if (modelsState.tab === tab.dataset.modelTab) return;
          modelsState.tab = tab.dataset.modelTab; modelsState.batch = false; modelsState.selected = {};
          list.scrollTop = 0; renderModels(); return;
        }
        var backup = event.target.closest ? event.target.closest('[data-model-backup]') : null;
        if (backup) {
          api('/api/models/backup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ index: Number(backup.getAttribute('data-model-backup')) }) })
            .then(function () { toast('模型已备份到「备选模型」', false, root); modelsState.tab = 'mine'; modelsState.batch = false; modelsState.selected = {}; loadModels(); })
            .catch(function (e) { toast('模型备份失败：' + (e.message || e), true, root); });
          return;
        }
        var modelImport = event.target.closest ? event.target.closest('[data-model-import]') : null;
        if (modelImport && !modelImport.disabled) {
          var importProfileId = modelImport.getAttribute('data-model-import');
          modelImport.disabled = true;
          api('/api/models/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ profileId: importProfileId }) })
            .then(function (data) {
              if (data && data.shared) {
                toast('两个客户端共用同一份模型配置，无需导入', false, root);
              } else {
                var imported = (data && data.imported || []).length;
                var skipped = (data && data.skipped || []).length;
                // 0 新增 + 全是同名 ⇒ 「已导入 0 个模型」读起来像失败（实测用户就是这么理解的，
                // 还去查为什么客户端看不到）。这其实是「你要的都在列表里」，直说。
                if (!imported && skipped) toast('这 ' + skipped + ' 个模型都已经在列表里了，无需重复导入', false, root);
                else toast('已导入 ' + imported + ' 个模型' + (skipped ? '，跳过同名模型 ' + skipped + ' 个' : ''), false, root);
              }
              loadModels();
            })
            .catch(function (e) { toast('导入模型失败：' + (e.message || e), true, root); renderModels(); });
          return;
        }
        var modelTest = event.target.closest ? event.target.closest('[data-model-test]') : null;
        if (modelTest) {
          var testIndex = Number(modelTest.getAttribute('data-model-test'));
          modelTest.disabled = true;
          api('/api/models/test', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ index: testIndex }) })
            .then(function (data) {
              var result = data && data.result || {};
              toast(result.message || ('接口返回 HTTP ' + (result.status || '-')), !(result.authorized), root);
            })
            .catch(function (e) { toast('连通测试失败：' + (e.message || e), true, root); })
            .finally(function () { modelTest.disabled = false; });
          return;
        }
        var officialDelete = event.target.closest ? event.target.closest('[data-model-delete-official]') : null;
        if (officialDelete) {
          var officialIndex = Number(officialDelete.getAttribute('data-model-delete-official'));
          showModelConfirm('删除当前模型？', '删除后会直接修改官方 models.json，已备份到「备选模型」的配置不会受影响。', function () {
            api('/api/models/delete-official', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ indexes: [officialIndex] }) })
              .then(function () { toast('当前模型已删除', false, root); loadModels(); })
              .catch(function (e) { toast('删除当前模型失败：' + (e.message || e), true, root); });
          }, officialDelete.closest('.wbs-model-row').querySelector('.wbs-model-name').textContent);
          return;
        }
        var copy = event.target.closest ? event.target.closest('[data-model-copy]') : null;
        if (copy) {
          var copyId = copy.getAttribute('data-model-copy');
          copy.disabled = true;
          api('/api/models/copy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ backupId: copyId }) })
            .then(function () { toast('模型已复制', false, root); loadModels(); })
            .catch(function (e) { toast('复制模型失败：' + (e.message || e), true, root); copy.disabled = false; });
          return;
        }
        var edit = event.target.closest ? event.target.closest('[data-model-edit]') : null;
        if (edit) { openModelEdit(edit.getAttribute('data-model-edit')); return; }
        var enable = event.target.closest ? event.target.closest('[data-model-enable]') : null;
        if (enable) {
          var backupId = enable.getAttribute('data-model-enable');
          var targetModel = findModelBackup(backupId);
          if (!targetModel || modelsState.officialError) return;
          var impact = modelReplacesExisting(targetModel) ? '将替换所有相同 ID 的配置，其他模型不受影响。' : '将这份备选配置添加到已配置列表，不影响其他模型。';
          showModelConfirm('启用模型配置？', impact, function () {
            enable.disabled = true;
            api('/api/models/enable', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ backupId: backupId }) })
              .then(function () { toast('模型已启用', false, root); loadModels(); })
              .catch(function (e) { toast('启用模型失败：' + (e.message || e), true, root); renderModels(); });
          }, enable.closest('.wbs-model-row').querySelector('.wbs-model-name').textContent, 'enable');
          return;
        }
        var batch = event.target.closest ? event.target.closest('#wbs-model-batch') : null;
        if (batch) { modelsState.batch = true; modelsState.selected = {}; renderModels(); modelsPane.querySelector('#wbs-model-check-all').focus(); return; }
        var checkAll = event.target.closest ? event.target.closest('#wbs-model-check-all') : null;
        if (checkAll) {
          var all = modelVisibleIds();
          var allSelected = all.length > 0 && all.every(function (id) { return modelsState.selected[id]; });
          modelsPane.querySelectorAll('[data-model-select]').forEach(function (box) {
            box.checked = modelsState.selected[box.dataset.modelSelect] = !allSelected;
          });
          updateModelBatchState();
          return;
        }
        var done = event.target.closest ? event.target.closest('#wbs-model-done') : null;
        if (done) { modelsState.batch = false; modelsState.selected = {}; renderModels(); var trigger = modelsPane.querySelector('#wbs-model-batch'); (trigger.disabled ? query : trigger).focus(); return; }
        var batchAction = event.target.closest ? event.target.closest('#wbs-model-batch-action') : null;
        if (batchAction && !batchAction.disabled) {
          var ids = modelVisibleIds().filter(function (id) { return modelsState.selected[id]; });
          if (modelsState.tab === 'official') {
            showModelConfirm('删除当前模型？', '删除后会直接修改官方 models.json，已备份到「备选模型」的配置不会受影响。', function () {
              var indexes = ids.map(function (id) { return Number(id.slice('official:'.length)); });
              api('/api/models/delete-official', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ indexes: indexes }) })
                .then(function () { toast('已删除 ' + indexes.length + ' 个当前模型', false, root); modelsState.batch = false; modelsState.selected = {}; loadModels(); })
                .catch(function (e) { toast('删除当前模型失败：' + (e.message || e), true, root); });
            });
          } else {
            showModelConfirm('删除模型备份？', '删除后无法恢复，但不会影响官方 models.json。', function () {
              var backupIds = ids.map(function (id) { return id.slice('backup:'.length); });
              api('/api/models/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ backupIds: backupIds }) })
                .then(function (data) {
                  var deleted = Number(data && data.deleted) || 0;
                  var requested = Number(data && data.requested) || backupIds.length;
                  toast('已删除 ' + deleted + ' 个模型备份' + (deleted < requested ? '，' + (requested - deleted) + ' 个已不存在' : ''), false, root);
                  modelsState.batch = false; modelsState.selected = {}; loadModels();
                })
                .catch(function (e) { toast('删除模型备份失败：' + (e.message || e), true, root); });
            });
          }
        }
      });
      modelsPane.addEventListener('change', function (event) {
        var checkbox = event.target.closest ? event.target.closest('.wbs-model-check') : null;
        if (!checkbox) return;
        modelsState.selected[checkbox.getAttribute('data-model-select')] = checkbox.checked;
        updateModelBatchState();
      });
    }

    function findModelBackup(backupId) {
      for (var i = 0; i < modelsState.groups.length; i++) {
        var item = (modelsState.groups[i].items || []).find(function (m) { return m.backupId === backupId; });
        if (item) return item;
      }
      return null;
    }
    function openModelEdit(backupId) {
      var item = findModelBackup(backupId);
      var mask = modelsPane.querySelector('#wbs-model-edit');
      if (!item || !mask) return;
      var id = modelsPane.querySelector('#wbs-model-edit-id');
      var name = modelsPane.querySelector('#wbs-model-edit-name');
      var url = modelsPane.querySelector('#wbs-model-edit-url');
      var key = modelsPane.querySelector('#wbs-model-edit-key');
      var eye = modelsPane.querySelector('#wbs-model-edit-eye');
      var save = modelsPane.querySelector('#wbs-model-edit-save');
      var cancel = modelsPane.querySelector('#wbs-model-edit-cancel');
      id.value = item.id || item.name || '';
      name.value = item.name || item.id || '';
      url.value = item.url || '';
      key.value = item.apiKey || '';
      key.type = 'password';
      save.disabled = false;
      eye.setAttribute('aria-pressed', 'false');
      var dismiss = showModelDialog(mask, name);
      var close = function () {
        key.type = 'password'; key.value = '';
        eye.onclick = save.onclick = cancel.onclick = null;
        dismiss();
      };
      cancel.onclick = close;
      mask.onclick = function (event) { if (event.target === mask) close(); };
      eye.onclick = function () { key.type = key.type === 'password' ? 'text' : 'password'; eye.setAttribute('aria-pressed', String(key.type === 'text')); };
      save.onclick = function () {
        var patch = { id: id.value, name: name.value, url: url.value };
        if (key.value !== (item.apiKey || '')) patch.apiKey = key.value;
        save.disabled = true;
        api('/api/models/edit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ backupId: backupId, patch: patch }) })
          .then(function () { close(); toast('模型已保存', false, root); loadModels(); })
          .catch(function (e) { toast('保存模型失败：' + (e.message || e), true, root); save.disabled = false; });
      };
    }

    /* ===== API 网关（反代）卡片 —— 2026-09-30 初版 / 2026-10-15 重做 =====
     * 初版只有 6 个哑按钮；重做后是「状态机驱动的控制台」：
     *   ① 按钮按 installed / running 决定可用，不再出现「没装也能点启动」；
     *   ② 账号池健康度（网关 /status）—— 之前完全看不到「有账号被禁用」；
     *   ③ 可复制的用法（base_url / api_key / model）；
     *   ④ 显式「自动拉起」开关 + 版本漂移提示 + 日志尾部。
     * 纪律：① 判据与实现全在 scripts/api-gateway.js 与 daemon 的 /api/gateway*，面板只展示与触发；
     *       ② 只碰本卡自己的 DOM（id 一律 wbs-gw-*），不动 buildEnhancePane 既有拼接；
     *       ③ **api_key 绝不常驻卡片状态** —— 一律按需从 /api/gateway/api-key 取。 */
    var gwState = { last: null, pool: null, logShown: false, models: null, modelsShown: false, modelsSel: null };
    var gwFoldController = null; // 折叠行与控制台浮层共享同一个持久化状态

    /* ---------- 上下文档位（客户端认知的窗口，写 models.json 的 maxInputTokens） ----------
     * 为什么需要它：网关注册的条目一律用网关声明的 context_length（常见 1M），
     * 而 WorkBuddy 没有选上下文的入口 ⇒ 客户端以为窗口无限，迟迟不自己压缩，
     * 历史越堆越长，最后触发客户端裁头（历史头部被整段丢弃）。
     * 给它一个档位，就能把「客户端认知的窗口」压到合理范围。 */
    var GW_CTX_PRESETS = [
      { v: 0, label: '模型默认' },
      { v: 1000000, label: '1M' },
      { v: 600000, label: '600K' },
      { v: 300000, label: '300K' },
      { v: 200000, label: '200K' },
      { v: 100000, label: '100K' },
    ];
    // 自定义输入的可用区间（K 为单位）：用户定的是 64K – 1000K。
    var GW_CTX_MIN_K = 64;
    var GW_CTX_MAX_K = 1000;
    function gwCtxLabel(v) {
      var n = Number(v) || 0;
      if (n <= 0) return '模型默认';
      for (var i = 0; i < GW_CTX_PRESETS.length; i += 1) {
        if (GW_CTX_PRESETS[i].v === n) return GW_CTX_PRESETS[i].label;
      }
      if (n >= 1000) return (n % 1000 === 0 ? String(n / 1000) : (n / 1000).toFixed(1)) + 'K';
      return String(n);
    }

    /** 写一个模型的 maxInputTokens；value=0 表示删掉该字段（回落到客户端默认）。 */
    function gwSetModelContext(modelId, value, btn) {
      if (btn) btn.disabled = true;
      return api('/api/gateway/set-model-context', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ modelId: modelId, maxInputTokens: Number(value) || 0 }),
      }).then(function (d) {
        if (!d || d.ok === false) throw new Error((d && d.error) || '失败');
        var shown = Number(d.maxInputTokens) > 0 ? gwCtxLabel(d.maxInputTokens) : '模型默认';
        toast('上下文已设为 ' + shown + '（只对新建会话生效，已有会话的预算是创建时定下的）', false, root);
        if (gwState.modelsShown) gwOpenModels();
        return d;
      }).catch(function (e) {
        toast('设置上下文失败: ' + ((e && e.message) || e), true, root);
        throw e;
      }).finally(function () { if (btn) btn.disabled = false; });
    }

    /* 行内自定义输入（替代 window.prompt）。
     * ⚠️ Electron / Chromium 不实现 window.prompt —— 调用返回 null 且不弹窗，
     *    之前「自定义…」点了像没反应就是这个原因。
     * 单位用 K（64–1000），比让人数一串零更不容易错。
     * 提交成功才调用 onCommit；取消 / 非法则原样复位下拉，不写盘。 */
    function gwCtxInlineEdit(anchor, current, onCommit) {
      if (!anchor || !anchor.parentNode) return;
      var host = anchor.parentNode;
      var stale = host.querySelector('.wbs-gw-ctx-edit');
      if (stale) stale.remove();
      anchor.style.display = 'none';
      var wrap = el('span', 'wbs-gw-ctx-edit');
      var input = document.createElement('input');
      input.type = 'number';
      input.min = String(GW_CTX_MIN_K);
      input.max = String(GW_CTX_MAX_K);
      input.step = '1';
      input.className = 'wbs-gw-ctx-input';
      input.setAttribute('data-wbs-i18n-skip', '');
      input.value = Number(current) > 0 ? String(Math.round(Number(current) / 1000)) : '';
      input.placeholder = GW_CTX_MIN_K + '–' + GW_CTX_MAX_K;
      input.title = '上下文大小（' + GW_CTX_MIN_K + 'K – ' + GW_CTX_MAX_K + 'K）。'
        + '\n单位是 K：输 128 = 128K；也可以直接输 128000（按 token 数理解）。'
        + '\n回车确定，Esc 取消。';
      var unit = el('span', 'wbs-gw-ctx-unit');
      unit.textContent = 'K';
      var okBtn = el('button', 'wbs-gw-ctx-ok');
      okBtn.type = 'button'; okBtn.textContent = '确定'; okBtn.title = '回车也可';
      var noBtn = el('button', 'wbs-gw-ctx-no');
      noBtn.type = 'button'; noBtn.textContent = '取消';
      function close() {
        if (wrap.parentNode) wrap.remove();
        anchor.style.display = '';
      }
      function commit() {
        var raw = Number(String(input.value).replace(/[^0-9]/g, ''));
        // 兼容两种输法：128 = 128K；128000 = 128K（≥64K 的数字按 token 数理解）
        var k = raw >= GW_CTX_MIN_K * 1000 ? Math.round(raw / 1000) : raw;
        if (!k) { toast('请输入 ' + GW_CTX_MIN_K + ' – ' + GW_CTX_MAX_K + ' 之间的数字（单位 K）', true, root); input.focus(); return; }
        if (k < GW_CTX_MIN_K || k > GW_CTX_MAX_K) {
          toast('超出范围：' + k + 'K（只接受 ' + GW_CTX_MIN_K + 'K – ' + GW_CTX_MAX_K + 'K）', true, root);
          input.focus();
          return;
        }
        close();
        onCommit(k * 1000);
      }
      okBtn.addEventListener('click', commit);
      noBtn.addEventListener('click', function () { close(); });
      input.addEventListener('keydown', function (e2) {
        if (e2.key === 'Enter') { e2.preventDefault(); commit(); }
        else if (e2.key === 'Escape' || e2.key === 'Esc') { e2.preventDefault(); close(); }
      });
      wrap.appendChild(input);
      wrap.appendChild(unit);
      wrap.appendChild(okBtn);
      wrap.appendChild(noBtn);
      anchor.parentNode.appendChild(wrap);
      try { input.focus(); input.select(); } catch (_) {}
    }

    /** 批量：把同一档位应用到全部已注册条目。 */
    function gwSetAllContexts(value) {
      var items = (gwState.models || []).filter(function (m) { return m.registration !== 'absent'; });
      if (!items.length) { toast('还没有已注册的模型', true, root); return; }
      var shown = Number(value) > 0 ? gwCtxLabel(value) : '模型默认';
      toast('正在把 ' + items.length + ' 个模型设为 ' + shown + '…', false, root);
      var seq = Promise.resolve();
      var failed = 0;
      items.forEach(function (m) {
        seq = seq.then(function () {
          return api('/api/gateway/set-model-context', {
            method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ modelId: m.id, maxInputTokens: Number(value) || 0 }),
          }).then(function (d) {
            if (!d || d.ok === false) failed += 1;
          }).catch(function () { failed += 1; });
        });
      });
      return seq.then(function () {
        toast(failed
          ? ('部分失败：' + failed + ' / ' + items.length + ' 个未生效')
          : ('已把 ' + items.length + ' 个模型设为 ' + shown), failed > 0, root);
        if (gwState.modelsShown) gwOpenModels();
      });
    }
    function gwCardEl() { return enhancePane && enhancePane.querySelector('#wbs-gw-card'); }
    function gwDockEl() { return panel ? panel.querySelector('#wbs-gw-dock') : null; }
    function gwEl(id) { var d = gwDockEl(); return d ? d.querySelector('#' + id) : null; }
    /** 折叠行 ↔ 大浮层：开 = 每次回到干净初始态（日志与模型面板收起）后刷新；关 = 复位到折叠行。 */
    function gwSetDock(open) {
      var btn = gwCardEl() && gwCardEl().querySelector('#wbs-gw-expand');
      if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      // 关闭 / Esc 也回写折叠卡并持久化，避免下次开面板「浮层关着但卡显示展开」。
      if (gwFoldController) gwFoldController.setCollapsed(!open);
      var d = gwDockEl();
      if (!d) return;
      d.hidden = !open;
      gwState.logShown = false;
      var log = gwEl('wbs-gw-log');
      if (log) log.style.display = 'none';
      var models = gwEl('wbs-gw-models');
      if (models) models.style.display = 'none';
      gwState.modelsShown = false;
      if (open) gwRefresh();
    }
    /** Esc 收起（仅在浮层可见时生效；document 级只绑一次）。 */
    var gwDockKeyBound = false;
    function gwBindDockKey() {
      if (gwDockKeyBound) return;
      gwDockKeyBound = true;
      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' && e.key !== 'Esc') return;
        var d = gwDockEl();
        if (d && !d.hidden) {
          // 自定义上下文输入框里按 Esc = 只取消输入，别把整个浮层一起关掉
          var ae = document.activeElement;
          if (ae && ae.classList && ae.classList.contains('wbs-gw-ctx-input')) return;
          e.preventDefault(); gwSetDock(false);
        }
      }, true);
    }
    function gwBtnEl(label, act, cls, title) {
      var b = el('button', 'wbs-mini-btn' + (cls ? ' ' + cls : ''));
      b.type = 'button';
      b.textContent = label;
      if (act) b.setAttribute('data-gw', act);
      if (title) b.title = title;
      return b;
    }
    function gwFmtCredits(n) {
      var v = Number(n) || 0;
      if (v >= 10000) return (v / 10000).toFixed(1).replace(/\.0$/, '') + ' 万';
      return String(v);
    }
    function gwFmtRel(iso) {
      if (!iso || /^0001-/.test(iso)) return '';
      var t = Date.parse(iso);
      if (!isFinite(t)) return '';
      var sec = Math.max(0, Math.round((Date.now() - t) / 1000));
      if (sec < 60) return sec + ' 秒前';
      if (sec < 3600) return Math.round(sec / 60) + ' 分钟前';
      if (sec < 86400) return Math.round(sec / 3600) + ' 小时前';
      return Math.round(sec / 86400) + ' 天前';
    }
    function gwAction(path, label, opts) {
      var o = opts || {};
      toast(label + '中…', false, root);
      return api(path, { method: o.method || 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o.body || {}) })
        .then(function (d) {
          if (!d || !d.ok) throw new Error((d && d.error) || '失败');
          toast(label + '完成', false, root);
          gwRefresh();
          return d;
        })
        .catch(function (e) {
          toast(label + '失败: ' + ((e && e.message) || e), true, root);
          gwRefresh();
          throw e;
        });
    }
    /** 破坏性操作二次确认（armed 双点，替代风格突兀的 window.confirm）。 */
    function gwArm(btn, label, run) {
      if (btn.getAttribute('data-armed') !== '1') {
        btn.setAttribute('data-armed', '1');
        var old = btn.textContent;
        btn.textContent = '确认' + label + '？';
        setTimeout(function () {
          if (btn.isConnected) { btn.removeAttribute('data-armed'); btn.textContent = old; }
        }, 3500);
        return;
      }
      btn.removeAttribute('data-armed');
      run();
    }

    function gwRenderPool(pool) {
      var box = gwEl('wbs-gw-pool');
      if (!box) return;
      var list = (pool && pool.accounts) || [];
      box.innerHTML = '';
      // ⭐ 账号池对齐度（2026-10-16）：本仓已登录、但网关池里还没有的账号 —— 提示 + 手动兜底入口。
      //    （正常情况下账号一登录就会自动同步，这里只是「万一没同步」时的可见抓手）
      var ap = gwState.last && gwState.last.accountPool;
      if (ap && ap.missing > 0) {
        var drift = el('div', 'wbs-gw-pool-note');
        drift.setAttribute('data-wbs-i18n-skip', '');
        drift.textContent = '⚠️ 本仓有 ' + ap.missing + ' 个账号还没进池（池 ' + ap.pool + ' / 本仓 ' + ap.local + '）—— 点「同步账号池」补齐。';
        box.appendChild(drift);
      } else if (ap && ap.stale > 0) {
        var stale = el('div', 'wbs-gw-pool-note');
        stale.setAttribute('data-wbs-i18n-skip', '');
        stale.textContent = 'ℹ️ 池里有 ' + ap.stale + ' 个账号本仓已不存在（点「同步账号池」可清理）。';
        box.appendChild(stale);
      }
      if (!list.length) {
        var none = el('div', 'wbs-gw-meta');
        none.setAttribute('data-wbs-i18n-skip', '');
        none.textContent = gwState.last && gwState.last.running ? '（账号池为空或网关未响应）' : '（网关未运行）';
        box.appendChild(none);
        return;
      }
      list.slice().sort(function (a, b) { return (b.credits || 0) - (a.credits || 0); }).forEach(function (a) {
        var row = el('div', 'wbs-gw-acct');
        var left = el('span', 'wbs-gw-acct-name');
        left.setAttribute('data-wbs-i18n-skip', '');
        var tone = a.disabled ? ' bad' : (a.cooling || a.consecutiveFails > 0 ? ' warn' : '');
        left.appendChild(el('span', 'wbs-gw-dot' + tone));
        left.appendChild(document.createTextNode(' ' + (a.nickname || String(a.uid).slice(0, 8)) + (a.realm ? ' · ' + a.realm : '')));
        var mid = el('span', 'wbs-gw-acct-credits');
        mid.setAttribute('data-wbs-i18n-skip', '');
        mid.textContent = gwFmtCredits(a.credits) + ' 积分';
        var right = el('span', 'wbs-gw-acct-credits');
        right.setAttribute('data-wbs-i18n-skip', '');
        right.textContent = a.disabled ? '已禁用' : (a.cooling ? '冷却中' : ('正常 · ' + (a.requests || 0) + ' 次'));
        right.title = [a.lastModel ? '最后 ' + a.lastModel : '', gwFmtRel(a.lastUsedAt)].filter(Boolean).join(' · ');
        row.appendChild(left); row.appendChild(mid); row.appendChild(right);
        box.appendChild(row);
      });
      if (pool.disabled > 0) {
        var note = el('div', 'wbs-gw-meta');
        note.setAttribute('data-wbs-i18n-skip', '');
        note.textContent = '⚠️ ' + pool.disabled + ' 个账号在网关侧被禁用（不参与选号），可在网关面板里解冻。';
        box.appendChild(note);
      }
    }

    function gwRender(status) {
      var card = gwCardEl();
      if (!card) return;
      var s = status || {};
      gwState.last = s;
      var installed = !!s.installed;
      var running = !!s.running;
      var h = s.health || {};
      var healthyAccounts = Number(h.healthyAccounts) || 0;
      var totalAccounts = Number(h.total) || Number(s.accountCount) || 0;

      var subText = !installed ? '未安装'
        : (running ? (h.reachable ? (healthyAccounts > 0 ? '运行中' : '运行中 · 无可用账号') : '已启动 · 未响应')
                   : '已安装 · 未运行');
      var sub = gwCardEl() && gwCardEl().querySelector('#wbs-gw-sub');
      if (sub) { sub.setAttribute('data-wbs-i18n-skip', ''); sub.textContent = subText; }
      var dsub = gwEl('wbs-gw-dock-sub');
      if (dsub) { dsub.setAttribute('data-wbs-i18n-skip', ''); dsub.textContent = subText; }
      var meta = gwEl('wbs-gw-meta');
      if (meta) {
        meta.setAttribute('data-wbs-i18n-skip', '');
        meta.textContent = installed
          ? ('127.0.0.1:' + (s.port || '') + ' · ' + (s.gatewayVersion || '?')
             + ' · 账号 ' + healthyAccounts + '/' + totalAccounts + ' 可用'
             + ' · 密钥 ' + (s.apiKeyHint || '')
             + ' · 已注册模型 ' + (s.registeredModelCount || 0))
          : '把本机已登录账号的额度暴露成本地 OpenAI 兼容接口（/v1/chat/completions）；安装时自动生成凭证，无需再走一遍登录';
      }
      var alertBox = gwEl('wbs-gw-alert');
      if (alertBox) {
        alertBox.innerHTML = '';
        if (installed && s.versionDrift) {
          var a1 = el('div', 'wbs-gw-alert-line');
          a1.setAttribute('data-wbs-i18n-skip', '');
          a1.textContent = '可升级：当前 ' + (s.gatewayVersion || '?') + ' → ' + (s.expectedVersion || '?') + '（点「安装 / 更新」，会自动停→装→重启）';
          alertBox.appendChild(a1);
        }
        if (installed && running && h.reachable === false) {
          var a2 = el('div', 'wbs-gw-alert-line');
          a2.setAttribute('data-wbs-i18n-skip', '');
          a2.textContent = '进程在跑但 /healthz 探不通 —— 可能刚启动或端口被占，可点「检查」。';
          alertBox.appendChild(a2);
        }
      }

      var auto = gwEl('wbs-gw-auto');
      if (auto) {
        auto.checked = !!s.autoStart;
        auto.disabled = !installed;
        auto.title = '开启后，WorkDaddy 每次启动都会把网关一并拉起（注意：关掉网关闭面板不影响网关进程）';
      }

      // 按钮：状态机（避免「没装也能点启动」）
      var box = gwEl('wbs-gw-actions');
      if (box) {
        box.innerHTML = '';
        var mk = function (label, act, cls, title, enabled) {
          var b = gwBtnEl(label, act, cls, title);
          if (enabled === false) b.disabled = true;
          box.appendChild(b);
          return b;
        };
        mk('安装 / 更新', 'install', 'primary', installed ? '重新下载并校验官方二进制（会先停进程，装完自动重启）' : '下载官方二进制（约 3.4MB，SHA-256 校验）并用本机账号生成凭证');
        mk('启动', 'start', '', '', installed && !running);
        mk('停止', 'stop', '', '', installed && running);
        mk('复制密钥', 'key', '', '复制网关 api_key（走剪贴板，不常驻面板）', installed);
        mk(gwState.modelsShown ? '收起模型' : '注册模型', 'models', '', '挑选要写进 WorkBuddy models.json 的网关模型（含思考档位；写前自动备份）', installed && running);
        mk('撤销注册', 'unregister', '', '按上次登记的名单摘掉本插件写入的模型条目', installed && (s.registeredModelCount || 0) > 0);
        mk(gwState.logShown ? '收起日志' : '日志', 'log', '', '看网关运行日志尾部（排障）', installed);
        mk('检查', 'probe', '', '重新探活一次', installed && running);
        var poolDrift = (s.accountPool && s.accountPool.missing) || 0;
        mk('同步账号池' + (poolDrift ? ' (' + poolDrift + ')' : ''), 'sync-accounts', poolDrift ? 'primary' : '',
          '把本仓已登录的账号补进网关账号池（增量、幂等）。账号登录后本应自动同步，这是手动兜底', installed);
        mk('打开网关面板', 'panel', '', '打开网关自带的 7 视图管理面板（账号池 / 用量 / 积分 / 任务 / 模型档位 / 配置 / 日志）', installed);
        mk('复制用法', 'usage', 'primary', '复制 OpenAI 兼容配置片段（含 base_url 与 api_key）', installed);
      }

      // 用法块（常显，装了就显示）
      var usage = gwEl('wbs-gw-usage');
      if (usage) {
        if (installed) {
          usage.style.display = '';
          usage.setAttribute('data-wbs-i18n-skip', '');
          usage.textContent = 'base_url  http://127.0.0.1:' + (s.port || '') + '/v1\n'
            + 'api_key   ' + (s.apiKeyHint || '') + '（点「复制用法」拿到完整片段）\n'
            + 'model     网关里的模型 id，形如 cn:deepseek-v4.1-flash';
        } else {
          usage.style.display = 'none';
        }
      }

      // 账号池：运行中才拉
      if (installed && running) {
        var pool = gwEl('wbs-gw-pool');
        if (pool) pool.style.display = '';
        gwFetchPool();
      } else {
        var p2 = gwEl('wbs-gw-pool');
        if (p2) { p2.style.display = ''; gwRenderPool(null); }
        gwState.pool = null;
      }

      var risk = gwEl('wbs-gw-risk');
      if (risk) {
        risk.setAttribute('data-wbs-i18n-skip', '');
        risk.textContent = '⚠️ 该网关以伪造客户端指纹直连上游，存在账号风控风险；仅限自用，请勿分发额度。';
      }
    }

    function gwFetchPool() {
      if (!gwState.last || !gwState.last.running) return;
      api('/api/gateway/pool').then(function (d) {
        if (d && d.ok) { gwState.pool = d.pool; gwRenderPool(d.pool); }
      }).catch(function (e) {
        var box = gwEl('wbs-gw-pool');
        if (!box) return;
        box.innerHTML = '';
        var n = el('div', 'wbs-gw-meta');
        n.setAttribute('data-wbs-i18n-skip', '');
        n.textContent = '读账号池失败：' + ((e && e.message) || e);
        box.appendChild(n);
      });
    }

    /**
     * 公网隧道（frpc）那一行。
     * ⚠️ 状态单独拉、单独渲染：隧道坏了不该让整个网关卡变灰，反之亦然 ——
     *    这正是「两个进程分开托管」的意义（面板上一眼看出是哪一段断了）。
     */
    function gwRenderTunnel(t) {
      gwState.tunnel = t || null;
      var meta = gwEl('wbs-gw-tunnel-meta');
      var box = gwEl('wbs-gw-tunnel-actions');
      if (!meta || !box) return;
      meta.setAttribute('data-wbs-i18n-skip', '');
      if (!t || !t.installed) {
        meta.textContent = '未安装（需要 %APPDATA%\\WorkDaddy\\tunnel\\ 下的 frpc.exe 与 frpc.toml）';
        box.innerHTML = '';
        return;
      }
      var text;
      if (!t.running) {
        text = '已安装 · 未运行';
      } else if (t.connected) {
        text = '已连接 · ' + (t.serverAddr || '') + ':' + (t.remotePort || '') + ' → 本机网关';
      } else {
        var why = (t.proxies && t.proxies[0] && t.proxies[0].err) ? t.proxies[0].err : '等待服务器';
        text = '进程在 · 未连上（' + why + '）';
      }
      if (Number(t.restartAttempts) > 0) text += ' · 重连 ' + t.restartAttempts + ' 次';
      meta.textContent = text;
      box.innerHTML = '';
      var mk = function (label, act, cls, title, enabled) {
        var b = gwBtnEl(label, act, cls, title);
        if (enabled === false) b.disabled = true;
        box.appendChild(b);
        return b;
      };
      mk(t.running ? '断开隧道' : '连接隧道', t.running ? 'tunnel-stop' : 'tunnel-start',
        t.running ? '' : 'primary',
        t.running
          ? '断开公网隧道。本机 127.0.0.1:7863 照旧可用，只是外面进不来；断开后不会再自动重拉'
          : '连上公网隧道，外地即可用 ' + (t.publicUrl || '') + '。开启后进程挂了会自动重连（退避到 60s 一次）',
        true);
      mk('复制公网地址', 'tunnel-copy', '', t.publicUrl || '（还没读到远端地址）', !!(t.publicUrl));
      mk('隧道日志', 'tunnel-log', '', '看 frpc 日志尾部：能区分 token 错 / 服务器不可达 / 证书问题');
    }

    function gwRefresh() {
      var p1 = api('/api/gateway').then(function (d) {
        if (d && d.ok) gwRender(d.gateway);
      }).catch(function () { /* 静默：面板其它部分不该被网关拖累 */ });
      var p2 = api('/api/gateway/tunnel/status').then(function (d) {
        if (d && d.ok) gwRenderTunnel(d.tunnel);
      }).catch(function () { /* 静默：隧道状态不影响网关面板 */ });
      return Promise.all([p1, p2]);
    }

    function gwCopyUsage() {
      return api('/api/gateway/api-key').then(function (d) {
        if (!d || !d.ok || !d.apiKey) throw new Error((d && d.error) || '取不到密钥');
        var s = gwState.last || {};
        var text = 'base_url: http://127.0.0.1:' + (s.port || '') + '/v1\n'
          + 'api_key: ' + d.apiKey + '\n'
          + 'model: cn:deepseek-v4.1-flash（换网关里任意模型 id；完整列表见网关面板「模型与档位」）\n';
        return copyPlainText(text);
      }).then(function () { toast('用法已复制到剪贴板', false, root); })
        .catch(function (e) { toast('复制失败: ' + ((e && e.message) || e), true, root); });
    }

    function gwToggleLog() {
      var box = gwEl('wbs-gw-log');
      if (!box) return;
      if (gwState.logShown) {
        gwState.logShown = false;
        box.style.display = 'none';
        box.textContent = '';
      } else {
        gwState.logShown = true;
        box.style.display = '';
        box.textContent = '读取中…';
        api('/api/gateway/log?lines=60').then(function (d) {
          var lines = (d && d.lines) || [];
          box.textContent = lines.length ? lines.join('\n') : '（日志为空）';
        }).catch(function (e) {
          box.textContent = '读取日志失败：' + ((e && e.message) || e);
        });
      }
      var btn = gwEl('wbs-gw-actions') && gwEl('wbs-gw-actions').querySelector('[data-gw="log"]');
      if (btn) btn.textContent = gwState.logShown ? '收起日志' : '日志';
    }

    /** 倍率 "x0.05" → 0.05（取不到时给个大值，排序时沉底）。 */
    function gwCreditsNum(s) {
      var m = /([0-9]+(?:\.[0-9]+)?)/.exec(String(s || ''));
      return m ? parseFloat(m[1]) : 9999;
    }

    /** 一个模型的徽标（思考档位 / 只能思考 / 视觉 / 上下文 / 倍率）。 */
    function gwModelBadges(m) {
      var out = [];
      if (m.supportsReasoning) out.push(m.efforts && m.efforts.length ? ('思考 ' + m.efforts.join('/')) : '思考');
      if (m.onlyReasoning) out.push('只能思考');
      if (m.supportsImages) out.push('视觉');
      if (m.context) out.push(Math.round(m.context / 1000) + 'k');
      if (m.credits) out.push(m.credits);
      return out;
    }

    /** 打开「注册模型」选择面板：拉可取清单 → 渲染（默认只勾本插件已注册的）。 */
    function gwOpenModels() {
      var box = gwEl('wbs-gw-models');
      if (!box) return;
      gwState.modelsShown = true;
      gwState.modelsSel = null;
      box.style.display = '';
      var list = gwEl('wbs-gw-models-list');
      if (list) list.textContent = '读取中…';
      var btn = gwEl('wbs-gw-actions') && gwEl('wbs-gw-actions').querySelector('[data-gw="models"]');
      if (btn) btn.textContent = '收起模型';
      api('/api/gateway/models-available').then(function (d) {
        if (!d || !d.ok) throw new Error((d && d.error) || '取不到模型清单');
        gwState.models = d.models || [];
        var sel = {};
        // 打开即回填**当前真实状态**：models.json 里已经有的（本插件写的 / 你手工配的）一律勾上 ——
        // 于是「勾选 = 保留或安装，取消勾选 = 从 WorkBuddy 移除」从打开那一刻起就是自洽的。
        gwState.models.forEach(function (m) { sel[m.id] = m.registration !== 'absent'; });
        gwState.modelsSel = sel;
        gwState.modelsBase = Object.assign({}, sel);
        gwRenderModels();
      }).catch(function (e) {
        if (list) list.textContent = '读取失败：' + ((e && e.message) || e);
      });
    }

    function gwCloseModels() {
      var box = gwEl('wbs-gw-models');
      if (box) box.style.display = 'none';
      gwState.modelsShown = false;
      var btn = gwEl('wbs-gw-actions') && gwEl('wbs-gw-actions').querySelector('[data-gw="models"]');
      if (btn) btn.textContent = '注册模型';
    }

    function gwRenderModels() {
      var host = gwEl('wbs-gw-models-list');
      if (host && !host.getAttribute('data-ctx-bound')) {
        host.setAttribute('data-ctx-bound', '1');
        host.addEventListener('change', gwOnCtxChange);
      }
      var bulk = gwEl('wbs-gw-ctx-bulk');
      if (bulk && !bulk.getAttribute('data-ctx-bound')) {
        bulk.setAttribute('data-ctx-bound', '1');
        bulk.addEventListener('change', function () {
          var v = bulk.value;
          bulk.value = '';
          if (v === '') return;
          if (v === '-1') {
            gwCtxInlineEdit(bulk, 0, function (n) { gwSetAllContexts(n); });
            return;
          }
          gwSetAllContexts(Number(v) || 0);
        });
      }
      var list = gwEl('wbs-gw-models-list');
      if (!list) return;
      var items = gwState.models || [];
      var sel = gwState.modelsSel || {};
      var running = !!(gwState.last && gwState.last.running);
      list.innerHTML = '';
      items.forEach(function (m) {
        // ⚠️ 行容器必须是 div：行内现在有 <select>，label 会把「点下拉」当成「切换勾选」
        var row = el('div', 'wbs-gw-mrow');
        row.setAttribute('data-wbs-i18n-skip', '');
        var pick = el('label', 'wbs-gw-mpick');
        var cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.setAttribute('data-gwmid', m.id);
        cb.checked = !!sel[m.id];
        cb.disabled = !running;
        var main = el('span', 'wbs-gw-mmain');
        var nm = el('span', 'wbs-gw-mname');
        nm.textContent = m.name || m.id;
        nm.title = m.id + (m.description ? '\n' + m.description : '');
        main.appendChild(nm);
        gwModelBadges(m).forEach(function (t) {
          var b = el('span', 'wbs-gw-mbadge');
          b.textContent = t;
          main.appendChild(b);
        });
        var st = el('span', 'wbs-gw-mstate' + (m.registration === 'registered' ? ' ok' : (m.registration === 'external' ? ' warn' : '')));
        st.textContent = m.registration === 'registered' ? '已注册' : (m.registration === 'external' ? '已存在' : '未注册');
        if (m.registration === 'registered') st.title = '已写进 WorkBuddy 自定义模型。取消勾选 → 点「应用」，即可把它从 WorkBuddy 里移除。';
        if (m.registration === 'external') st.title = 'models.json 里已有这个模型的条目（指向同一网关，多半是你手工配的）。勾选 = 保留它并同步网关最新的能力字段（id 保持不变）；取消勾选 → 点「应用」= 从 WorkBuddy 里移除。';
        pick.appendChild(cb); pick.appendChild(main);
        row.appendChild(pick); row.appendChild(st);

        // 上下文下拉：只有「有对应条目」的才可调（未注册的没东西可改）
        var ctx = document.createElement('select');
        ctx.className = 'wbs-gw-mctx';
        ctx.setAttribute('data-gwctx', m.id);
        ctx.title = '客户端认知的上下文窗口（写 models.json 的 maxInputTokens + contextWindow.defaultLength）。'
          + '\n⚠️ 官方目录给 deepseek / glm 这类模型预置了「默认 300K」，只改 maxInputTokens 会被它盖住，'
          + '\n所以这里两个字段一起写 —— 面板上的值才是客户端真正会用的值。'
          + '\n调小 → 客户端会更早自行压缩，历史不会堆到触发裁头；'
          + '\n调大 → 能塞更多历史，但更容易被裁。'
          + '\n⚠️ 只对新建会话生效；只影响客户端怎么规划上下文，不改变网关真实能吞多少 token。';
        var cur = Number(m.currentMaxInput) || 0;
        ctx.setAttribute('data-gwcur', String(cur));
        var opts = GW_CTX_PRESETS.slice();
        if (cur > 0 && !opts.some(function (o) { return o.v === cur; })) {
          opts.splice(opts.length - 1, 0, { v: cur, label: gwCtxLabel(cur) });
        }
        opts.forEach(function (o) {
          var op = document.createElement('option');
          op.value = String(o.v);
          op.textContent = o.label;
          if (o.v === cur) op.selected = true;
          ctx.appendChild(op);
        });
        var custom = document.createElement('option');
        custom.value = '-1';
        custom.textContent = '自定义…';
        ctx.appendChild(custom);
        if (m.registration === 'absent') {
          // 未注册 = models.json 里还没有条目，没有东西可调 —— 直接不渲染下拉
          // （渲染成灰下拉会让人以为能点，反而误导）
          var dash = el('span', 'wbs-gw-mctx-off');
          dash.textContent = '—';
          dash.title = '还没注册进 WorkBuddy，没有可调的条目。先勾选并「应用」再调。';
          row.appendChild(dash);
        } else {
          row.appendChild(ctx);
        }

        list.appendChild(row);
      });
      var sum = gwEl('wbs-gw-models-sum');
      if (sum) {
        var c = { registered: 0, external: 0, absent: 0 };
        items.forEach(function (m) { c[m.registration] = (c[m.registration] || 0) + 1; });
        sum.textContent = '共 ' + items.length + ' 个 · 已注册 ' + c.registered + ' · 已存在 ' + c.external + ' · 未注册 ' + c.absent;
      }
      gwUpdateModelsDiff();
    }

    /** 上下文下拉的 change 委托：读值 → 自定义走行内输入 → 写盘。 */
    function gwOnCtxChange(e) {
      var sel = e.target;
      if (!sel || !sel.getAttribute || !sel.getAttribute('data-gwctx')) return;
      var modelId = sel.getAttribute('data-gwctx');
      var v = String(sel.value);
      if (v === '-1') {
        var cur = Number(sel.getAttribute('data-gwcur')) || 0;
        sel.value = String(cur);   // 先复位，免得停在一个不存在的档位上
        gwCtxInlineEdit(sel, cur, function (n) { gwSetModelContext(modelId, n, null); });
        return;
      }
      gwSetModelContext(modelId, Number(v) || 0, null);
    }

    /** 差异预览：应用后会发生什么。基准 = 面板打开时的勾选快照（所以「只是打开」不算改动）。 */
    function gwUpdateModelsDiff() {
      var box = gwEl('wbs-gw-models-diff');
      var sel = gwState.modelsSel || {};
      var base = gwState.modelsBase || {};
      var add = 0, del = 0;
      (gwState.models || []).forEach(function (m) {
        var now = !!sel[m.id], was = !!base[m.id];
        if (now && !was) add += 1;
        if (!now && was) del += 1;
      });
      var parts = [];
      if (add) parts.push('新增 ' + add);
      if (del) parts.push('移除 ' + del);
      var changed = add + del;
      if (box) {
        box.textContent = changed ? ('将 ' + parts.join(' · ')) : '与当前一致，无改动';
        box.classList.toggle('warn', del > 0);
      }
      // 「应用」按钮直接说明这次会动多少 —— 用户抱怨「不能取消」的根因就是看不出取消勾选会怎样
      var apply = gwEl('wbs-gw-models') && gwEl('wbs-gw-models').querySelector('[data-gw="mk-apply"]');
      if (apply) {
        apply.disabled = !changed;
        apply.textContent = changed ? ('应用（' + changed + ' 项改动）') : '应用';
      }
    }

    /** 勾选状态回填到 DOM（工具按钮改完 sel 后调用）。 */
    function gwSyncModelsChecks() {
      var list = gwEl('wbs-gw-models-list');
      if (!list) return;
      var sel = gwState.modelsSel || {};
      var boxes = list.querySelectorAll('input[data-gwmid]');
      for (var i = 0; i < boxes.length; i += 1) boxes[i].checked = !!sel[boxes[i].getAttribute('data-gwmid')];
    }

    function gwModelsTool(act) {
      var items = gwState.models || [];
      if (!gwState.modelsSel) gwState.modelsSel = {};
      var sel = gwState.modelsSel;
      if (act === 'mk-cancel') { gwCloseModels(); return; }
      if (act === 'mk-apply') { gwApplyModels(); return; }
      if (act === 'mk-all') items.forEach(function (m) { sel[m.id] = true; });
      else if (act === 'mk-none') items.forEach(function (m) { sel[m.id] = false; });
      else if (act === 'mk-cheap') {
        sel = {};
        items.slice().sort(function (a, b) { return gwCreditsNum(a.credits) - gwCreditsNum(b.credits); })
          .slice(0, 5).forEach(function (m) { sel[m.id] = true; });
        gwState.modelsSel = sel;
      }
      gwRenderModels();
      gwSyncModelsChecks();
    }

    function gwApplyModels() {
      var sel = gwState.modelsSel || {};
      var ids = [];
      (gwState.models || []).forEach(function (m) { if (sel[m.id]) ids.push(m.id); });
      toast('应用模型注册中…', false, root);
      api('/api/gateway/register-models', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ selected: ids }),
      }).then(function (d) {
        if (!d || !d.ok) throw new Error((d && d.error) || '失败');
        var msg = '模型已更新：新增 ' + (d.added || 0) + ' · 移除 ' + (d.removed || 0);
        if (d.rewritten) msg += ' · 更新 ' + d.rewritten;
        if (d.skipped && d.skipped.length) msg += ' · 跳过重复 ' + d.skipped.length;
        toast(msg, false, root);
        return gwRefresh().then(function () { if (gwState.modelsShown) gwOpenModels(); });
      }).catch(function (e) {
        toast('应用失败: ' + ((e && e.message) || e), true, root);
      });
    }
    function buildGatewayCard() {
      if (!enhancePane || gwCardEl()) return;
      enhancePane.querySelector('#wd-enh-advanced').insertAdjacentHTML('beforeend',
        '<div class="wbs-pcard collapsed" id="wbs-gw-card">' +
        '<button class="wbs-fold-head" type="button" id="wbs-gw-expand" aria-expanded="false" title="展开 / 收起反代控制台">' +
        '<span class="wbs-fold-chevron"></span>' +
        '<span class="wbs-fold-title">API 网关</span>' +
        '<span class="wbs-fold-summary" id="wbs-gw-sub">读取中…</span>' +
        '</button>' +
        '</div>');
      // 控制台浮层挂在 .wbs-panel 上 —— 挂 pane 里会被 .wbs-body 的 overflow 裁切（同 ops-popover 的理由）。
      if (panel && !panel.querySelector('#wbs-gw-dock')) {
        panel.insertAdjacentHTML('beforeend',
          '<div class="wbs-gw-dock" id="wbs-gw-dock" hidden>' +
          '<div class="wbs-gw-dock-head">' +
          '<span class="wbs-gw-dock-title">API 网关 · 反代控制台</span>' +
          '<span class="wbs-gw-dock-sub" id="wbs-gw-dock-sub"></span>' +
          '<button class="wbs-ops-close" type="button" id="wbs-gw-dock-close" title="收起（Esc）" aria-label="收起">✕</button>' +
          '</div>' +
          '<div class="wbs-gw-dock-body" id="wbs-gw-dock-body">' +
          '<div class="wbs-nd-row">' +
          '<span class="wbs-nd-title">反代为 OpenAI 接口</span>' +
          '<span class="wbs-gw-meta" id="wbs-gw-meta"></span>' +
          '<label class="wbs-switch" title="WorkDaddy 启动时自动拉起网关"><input type="checkbox" id="wbs-gw-auto"><span class="wbs-switch-slider"></span></label>' +
          '</div>' +
          '<div id="wbs-gw-alert"></div>' +
          '<div class="wbs-nd-row" id="wbs-gw-tunnel-row">' +
          '<span class="wbs-nd-title">公网隧道</span>' +
          '<span class="wbs-gw-meta" id="wbs-gw-tunnel-meta"></span>' +
          '<span class="wbs-gw-actions" id="wbs-gw-tunnel-actions"></span>' +
          '</div>' +
          '<div id="wbs-gw-pool" class="wbs-gw-pool"></div>' +
          '<pre class="wbs-gw-usage" id="wbs-gw-usage" style="display:none"></pre>' +
          '<div class="wbs-nd-row"><span class="wbs-gw-actions" id="wbs-gw-actions"></span></div>' +
          '<pre class="wbs-gw-log" id="wbs-gw-log" style="display:none"></pre>' +
          '<div class="wbs-gw-models" id="wbs-gw-models" style="display:none">' +
          '<div class="wbs-gw-models-bar"><span class="wbs-gw-meta" id="wbs-gw-models-sum"></span>' +
          '<span class="wbs-gw-models-tools">' +
          '<button type="button" class="wbs-mini-btn" data-gw="mk-all" title="全部勾选；再点「应用」即全部写入 WorkBuddy 自定义模型">全选</button>' +
          '<button type="button" class="wbs-mini-btn" data-gw="mk-none" title="取消全部勾选；再点「应用」即把已注册的网关模型从 WorkBuddy 里全部移除">全不选</button>' +
          '<button type="button" class="wbs-mini-btn" data-gw="mk-cheap" title="按积分倍率从低到高取前 5 个">只选便宜</button>' +
          '<select class="wbs-gw-mctx wbs-gw-mctx-bulk" id="wbs-gw-ctx-bulk" title="把同一个上下文档位应用到**全部已注册模型**">' +
          '<option value="">统一上下文…</option>' +
          '<option value="0">模型默认</option>' +
          '<option value="1000000">1M</option>' +
          '<option value="600000">600K</option>' +
          '<option value="300000">300K</option>' +
          '<option value="200000">200K</option>' +
          '<option value="100000">100K</option>' +
          '<option value="-1">自定义…</option>' +
          '</select>' +
          '</span></div>' +
          '<div class="wbs-gw-models-hint" id="wbs-gw-models-hint">打开时已按 <b>当前实际状态</b> 勾好（models.json 里已有的都会勾上）。勾选 = 保留或写进 WorkBuddy 自定义模型；<b>取消勾选后点「应用」= 从 WorkBuddy 里移除该模型</b>。标「已存在」的是你手工配的条目，勾选会就地更新它（id 不变）。<br><b>右侧「上下文」</b>= 客户端认知的窗口（同时写 <code>maxInputTokens</code> 与 <code>contextWindow.defaultLength</code>）：调小可让客户端更早自行压缩、避免历史堆到触发裁头；<b>只对新建会话生效，已有会话的预算不会回溯</b>。<br>⚠️ 客户端自己那个「上下文」按钮里的档位只显示<b>当前值附近 2~3 档</b>（官方写死只认 2/3 档，给多了它整块不渲染），要换其它档位在这里选，改完<b>重启客户端</b>才会读到新档位。</div>' +
          '<div class="wbs-gw-models-list" id="wbs-gw-models-list"></div>' +
          '<div class="wbs-gw-models-foot"><span class="wbs-gw-meta" id="wbs-gw-models-diff"></span>' +
          '<span class="wbs-gw-models-tools">' +
          '<button type="button" class="wbs-mini-btn" data-gw="mk-cancel" title="只关闭这个面板，不改动 models.json">关闭</button>' +
          '<button type="button" class="wbs-mini-btn primary" data-gw="mk-apply">应用</button>' +
          '</span></div>' +
          '</div>' +
          '<div class="wbs-gw-meta" id="wbs-gw-risk"></div>' +
          '</div>' +
          '</div>');
      }
      var card = gwCardEl();
      if (!card) return;
      gwFoldController = setupFoldCard(card);
      var gwExp = card.querySelector('#wbs-gw-expand');
      if (gwExp) gwExp.addEventListener('click', function () { var d = gwDockEl(); gwSetDock(!!d && d.hidden); });
      var gwClose = gwDockEl() && gwDockEl().querySelector('#wbs-gw-dock-close');
      if (gwClose) gwClose.addEventListener('click', function () { gwSetDock(false); });
      gwBindDockKey();
      // 控制台是独立浮层，不能在进入会话辅助时自动遮挡页面。
      if (!card.classList.contains('collapsed')) gwSetDock(false);
      var auto = gwEl('wbs-gw-auto');
      if (auto) {
        auto.addEventListener('change', function () {
          var next = !!auto.checked;
          auto.disabled = true;
          api('/api/gateway/set-enabled', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ enabled: next }) })
            .then(function () { toast(next ? '已开启自动拉起' : '已关闭自动拉起（不影响当前进程）', false, root); gwRefresh(); })
            .catch(function (e) { auto.checked = !next; toast('设置失败: ' + ((e && e.message) || e), true, root); })
            .finally(function () { auto.disabled = false; });
        });
      }
      var gwDockRoot = gwDockEl();
      if (gwDockRoot) gwDockRoot.addEventListener('change', function (e) {
        var cb = e.target;
        if (!cb || !cb.getAttribute || !cb.getAttribute('data-gwmid')) return;
        if (!gwState.modelsSel) gwState.modelsSel = {};
        gwState.modelsSel[cb.getAttribute('data-gwmid')] = !!cb.checked;
        gwUpdateModelsDiff();
      });
      if (gwDockRoot) gwDockRoot.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-gw]') : null;
        if (!btn || btn.disabled) return;
        var act = btn.getAttribute('data-gw');
        if (act === 'key') {
          if (typeof copyPlainText !== 'function') { toast('复制功能未就绪，请重开面板', true, root); return; }
          api('/api/gateway/api-key').then(function (d) {
            if (!d || !d.ok || !d.apiKey) throw new Error((d && d.error) || '取不到密钥');
            return copyPlainText(d.apiKey);
          }).then(function () { toast('密钥已复制到剪贴板', false, root); })
            .catch(function (e2) { toast('复制密钥失败: ' + ((e2 && e2.message) || e2), true, root); });
        } else if (act === 'usage') {
          gwCopyUsage();
        } else if (act === 'sync-accounts') {
          api('/api/gateway/sync-accounts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
            .then(function (d) {
              if (!d || !d.ok) throw new Error((d && d.error) || '失败');
              var msg = (d.added || d.updated || d.removed)
                ? ('账号池：新增 ' + (d.added || 0) + ' · 更新 ' + (d.updated || 0) + ' · 移除 ' + (d.removed || 0))
                : ('账号池已是最新（' + (d.total || 0) + ' 个账号）');
              toast(msg, false, root);
              gwRefresh();
            })
            .catch(function (e2) { toast('同步账号池失败: ' + ((e2 && e2.message) || e2), true, root); gwRefresh(); });
        } else if (act === 'install') {
          gwArm(btn, '安装 / 更新', function () {
            gwAction('/api/gateway/install', '安装网关', { body: {} });
          });
        } else if (act === 'start') {
          gwAction('/api/gateway/start', '启动网关', { body: {} });
        } else if (act === 'stop') {
          gwAction('/api/gateway/stop', '停止网关', { body: {} });
        } else if (act.indexOf('mk-') === 0) {
          gwModelsTool(act);
        } else if (act === 'models') {
          if (gwState.modelsShown) gwCloseModels(); else gwOpenModels();
        } else if (act === 'unregister') {
          gwArm(btn, '清空注册', function () {
            gwAction('/api/gateway/register-models', '清空模型注册', { body: { remove: true } });
          });
        } else if (act === 'log') {
          gwToggleLog();
        } else if (act === 'tunnel-start') {
          gwAction('/api/gateway/tunnel/start', '连接隧道', { body: {} });
        } else if (act === 'tunnel-stop') {
          gwAction('/api/gateway/tunnel/stop', '断开隧道', { body: {} });
        } else if (act === 'tunnel-copy') {
          var pu = (gwState.tunnel && gwState.tunnel.publicUrl) || '';
          if (!pu) { toast('还没读到公网地址', true, root); return; }
          if (typeof copyPlainText !== 'function') { toast('复制功能未就绪，请重开面板', true, root); return; }
          copyPlainText(pu).then(function () { toast('已复制：' + pu, false, root); })
            .catch(function (e2) { toast('复制失败: ' + ((e2 && e2.message) || e2), true, root); });
        } else if (act === 'tunnel-log') {
          var tlBox = gwEl('wbs-gw-log');
          if (!tlBox) return;
          tlBox.style.display = '';
          tlBox.textContent = '读取中…';
          gwState.logShown = true;
          api('/api/gateway/tunnel/log').then(function (d) {
            var ls = (d && d.lines) || [];
            tlBox.textContent = ls.length ? ls.join('\n') : '(隧道日志为空)';
          }).catch(function () { tlBox.textContent = '隧道日志读取失败'; });
        } else if (act === 'probe') {
          gwAction('/api/gateway/probe', '探活', { body: {} });
        } else if (act === 'panel') {
          var url = (gwState.last && gwState.last.panelUrl) || '';
          if (url) { try { window.open(url, '_blank'); } catch (err) { toast('浏览器拦截了打开请求', true, root); } }
        }
      });
      gwRefresh();
    }

    function setOpen(open, options) {
      if (open && typeof closeRotationNotice === 'function') closeRotationNotice();
      if (open && window.__wbsAutomationInputActive) {
        toast('正在输入或切换账号，请稍后打开面板', false, root);
        return;
      }
      var newlyOpened = open && !state.open;
      // 面板还不可见时应用最新到期顺序；首次加载/切换后的积分批次另行校正一次。
      if (newlyOpened && CAPS.accounts) {
        state.activityRetryUsed = false;
        sortAccountsByCreditExpiry();
        reorderAccountCards();
      }
      if (!open && panel.__memoryLeave) panel.__memoryLeave();
      if (!open && dashboard) dashboard.preferences.close(false);
      if (!open) {
        closeTaskLayers();
        if (sessionsPane && sessionsPane.dataset.built) showSessModal(false, false);
        closeModelOverlays(); resetAppearanceDelete();
      }
      if (!open && enhancePane && enhancePane.dataset.built) { closePhraseDialogs(); resetPhraseSelection(); closeEnhanceDock(); }
      if (!open) cancelAccountAction(true);
      if (!open && typeof closeAccountNotePopover === 'function') closeAccountNotePopover();
      state.open = open;
      // 供重注入后恢复开合态用（见脚本顶部 WBS_PREV_PANEL_OPEN）
      try { window.__wbsPanelOpen = open; } catch (_) {}
      panel.classList.toggle('show', open);
      fab.classList.toggle('hidden', open); // 打开时隐藏按钮
      robot.paint();
      if (!open) robot.schedule();
      fabQuietMode.wake();
      if (open) {
        if (newlyOpened && typeof preloadAutomationDiscovery === 'function') preloadAutomationDiscovery().catch(function () {});
        // 恢复上次停的那一页。放在 preload 之后：恢复会触发目标页的懒构建，
        // 排在后面可避免首帧闪一下「账号」再跳走。
        if (newlyOpened) { try { restorePanelTab(0); } catch (_) {} }
        // ⚠️ 只有「用户亲手打开」才上报：automation（daemon 程序化开合）与 restore（重注入还原）都不算。
        if (newlyOpened && !(options && (options.automation || options.restore))) {
          // 熔断：任何未知链路导致的开合自激都在这里止血（10 秒内超过 4 次就不再上报）。
          var nowTs = Date.now();
          if (!window.__wbsPanelOpenedLog || nowTs - window.__wbsPanelOpenedLog.at > 10000 || window.__wbsPanelOpenedLog.at > nowTs) {
            window.__wbsPanelOpenedLog = { at: nowTs, count: 1 };
          } else {
            window.__wbsPanelOpenedLog.count += 1;
          }
          if (window.__wbsPanelOpenedLog.count <= 4) {
            api('/api/automations/events', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'panelOpened' }) }).catch(function () {});
          } else if (window.__wbsPanelOpenedLog.count === 5) {
            console.warn('[wbs] panelOpened 10 秒内已达 5 次，疑似面板开合自激，暂停上报');
          }
        }
        if (newlyOpened) state.dailyProgressForceNext = true;
        var panelRefresh = refresh();
        if (newlyOpened && CAPS.accounts) {
          // B4（上游 1.2.13）：打开面板时把**全部**备份账号按日保活一遍，再重取一次快照，
          // 把轮换后的新有效期显示出来。daemon 侧负责「按天去重 + 合并并发」，
          // 所以快速开关面板不会产生 refresh token 风暴。
          Promise.resolve(panelRefresh).then(function () {
            return api('/api/accounts/refresh-tokens', {
              method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
            });
          }).then(function (result) {
            // 代际守卫（本地口径）：热更后旧副本不许再写 DOM；面板已关则不刷新。
            if (window.__wbsGeneration !== WBS_GENERATION || !state.open) return;
            if (!result || Number(result.refreshed) <= 0) return;
            refresh();
          }).catch(function () {});
        }
        checkForUpdate(); // 打开面板即检测更新（每次打开都强制查一次新版本）
        try { acCheckPromptOnOpen(); } catch (e) {} // 每次打开面板：指令块丢失则请求 daemon 补写（无 toast）
        try { syncSessionModule(); } catch (e) {} // 每次打开面板刷新会话模块（开关+快捷短语，含外部修改）
      } else {
        if (typeof hideCreditTooltip === 'function') hideCreditTooltip();
        if (typeof closeDailyProgressPopover === 'function') closeDailyProgressPopover();
        state.accountRefreshId = (state.accountRefreshId || 0) + 1;
        stopIdentityCheck();
        state.activityRunId++;
        state.creditRunId++;
        state.dailyProgressRunId++;
      }
    }

    // ⭐ 重注入恢复：本次注入前面板是展开的 ⇒ 界面建好后自动展开回去（见脚本顶部 WBS_PREV_PANEL_OPEN）。
    //    ⚠️ 自动化任务正在输入时不恢复（否则会顶掉任务的焦点，且 setOpen 里的守卫会弹一句用户没触发的提示）。
    //    ⚠️ 带代际守卫：期间若又发生一次重注入，交回给最新副本处理，避免旧副本抢着开面板。
    if (WBS_PREV_PANEL_OPEN && !window.__wbsAutomationInputActive) {
      setTimeout(function () {
        try {
          if (window.__wbsGeneration !== WBS_GENERATION) return;
          // restore:true —— 这是「重注入后把面板还原」，不是用户点了机器人按钮，
          // 不能当成 panelOpened 事件上报（否则会触发自动化任务并可能形成开合循环）。
          if (!state.open) setOpen(true, { restore: true });
        } catch (_) {}
      }, 0);
    }

    function setupFabDrag() {
      var handle = fab.querySelector('.wbs-fab .button.up');
      if (!handle) return;
      fab.style.touchAction = 'none';
      fab.style.userSelect = 'none';
      handle.style.touchAction = 'none';
      listen(handle, 'pointerdown', function (e) {
        if (e.button !== undefined && e.button !== 0) return;
        fab.classList.add('is-dragging');
        robot.paint();
        fabQuietMode.wake();
        var rect = fab.getBoundingClientRect();
        fabDrag = {
          pointerId: e.pointerId,
          startY: e.clientY,
          startX: e.clientX,
          startRight: window.innerWidth - rect.right,
          startBottom: window.innerHeight - rect.bottom,
        };
        fabDragMoved = false;
        fabDragSuppressClick = false;
        try { handle.setPointerCapture(e.pointerId); } catch (_) {}
        if (e.preventDefault) e.preventDefault();
      });
      listen(handle, 'pointermove', function (e) {
        if (!fabDrag || e.pointerId !== fabDrag.pointerId) return;
        var deltaX = e.clientX - fabDrag.startX;
        var deltaY = e.clientY - fabDrag.startY;
        if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) >= FAB_DRAG_THRESHOLD) {
          fabDragMoved = true;
          fabDragSuppressClick = true;
        }
        applyFabPosition(fab, fabDrag.startRight - deltaX, fabDrag.startBottom - deltaY);
        if (e.preventDefault) e.preventDefault();
      });
      function finishFabDrag(e) {
        if (!fabDrag || (e && e.pointerId !== fabDrag.pointerId)) return;
        var rect = fab.getBoundingClientRect();
        var bottom = clampFabBottom(window.innerHeight - rect.bottom, rect.height || 32);
        // 释放后水平吸附回右边，垂直位置保留。
        if (fabSnapTimer !== null) {
          clearTimeout(fabSnapTimer);
          fabSnapTimer = null;
        }
        fab.classList.remove('is-dragging');
        fab.classList.add('is-snapping');
        robot.paint();
        applyFabPosition(fab, FAB_EDGE_GAP, bottom);
        try { localStorage.setItem(FAB_POSITION_KEY, String(Math.round(bottom))); } catch (_) {}
        fabDrag = null;
        fabQuietMode.wake();
        fabSnapTimer = setBuildTimeout(function () {
          fabSnapTimer = null;
          fab.classList.remove('is-snapping');
          robot.paint();
        }, 620);
      }
      listen(handle, 'pointerup', finishFabDrag);
      listen(handle, 'pointercancel', finishFabDrag);
      listen(handle, 'lostpointercapture', function () {
        if (fabDrag) finishFabDrag();
      });
    }

    var fabQuietMode = createFabQuietMode({
      fab: fab, window: window, document: document, listen: listen,
      storage: localStorage, settingKey: 'wbs-fab-auto-dock-' + PROFILE_ID,
      isDragging: function () { return !!fabDrag; },
    });
    registerDisposer(fabQuietMode.destroy);
    setupFabDrag();
    fab.addEventListener('click', function (e) {
      if (fabDragSuppressClick || fabDragMoved) {
        fabDragSuppressClick = false;
        fabDragMoved = false;
        if (e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
        return;
      }
      setOpen(true);
    });
    root.querySelector('[data-act="close"]').addEventListener('click', function () { setOpen(false); });

    // 供 daemon 程序化开合面板：等价于「点机器人按钮/点关闭按钮」，复用同一 setOpen，
    // 保证 DOM(.show/.hidden) 与 state.open 始终一致、完全可逆，不做任何 display 硬改。
    // daemon 经 CDP dispatch: window.dispatchEvent(new CustomEvent('workdaddy:panel-open',{detail:{open:boolean}}))
    var panelOpenBridge = function (event) {
      var detail = event && event.detail && typeof event.detail === 'object' ? event.detail : {};
      var open = !!detail.open;
      if (open !== state.open) setOpen(open, detail);
    };
    listen(window, 'workdaddy:panel-open', panelOpenBridge);
    registerDisposer(function () { try { window.removeEventListener('workdaddy:panel-open', panelOpenBridge); } catch (_) {} });

    // 登录新账号：弹窗二选一 —— 方法一 假退出当前账号 / 方法二 无感登录
    if (logoutBtn) logoutBtn.addEventListener('click', function () {
      if (this.disabled) return;
      openLoginChoice();
    });

    function closeLoginModal(mask) {
      if (mask && typeof mask.__wbsCancel === 'function') {
        var cancel = mask.__wbsCancel;
        mask.__wbsCancel = null;
        try { cancel(); } catch (_) {}
      }
      if (mask && mask.parentNode) mask.parentNode.removeChild(mask);
    }

    function openLoginChoice() {
      closeLoginModal(panel && panel.querySelector('#wbs-login-modal'));
      var mask = document.createElement('div');
      mask.className = 'wbs-panel-modal-mask';
      mask.id = 'wbs-login-modal';
      mask.innerHTML =
        '<div class="wbs-login-modal" role="dialog" aria-modal="true" aria-labelledby="wbs-login-modal-title">' +
        '<div class="wbs-login-modal-title" id="wbs-login-modal-title">选择登录方式</div>' +
        '<div class="wbs-login-body" id="wbs-login-body" role="radiogroup" aria-label="登录方式">' +
        '<label class="wbs-login-option selected" data-way="logout" aria-describedby="wbs-login-tip-logout">' +
        '<input type="radio" name="wbs-login-way" value="logout" checked>' +
        '<span class="wbs-login-option-copy"><span class="wbs-login-option-title">假退出</span>' +
        '<span class="wbs-login-option-desc">以「不让当前账号登录身份过期」的方式切到登录页，可以登录新账号，也可以切回已登录账号</span></span>' +
        '</label>' +
        '<label class="wbs-login-option" data-way="seamless" aria-describedby="wbs-login-tip-seamless">' +
        '<input type="radio" name="wbs-login-way" value="seamless">' +
        '<span class="wbs-login-option-copy"><span class="wbs-login-option-title">无感登录</span>' +
        '<span class="wbs-login-option-desc">不退出 WorkBuddy，在浏览器完成授权后新账号自动加入列表</span></span>' +
        '</label>' +
        '</div>' +
        // 悬停提示：鼠标移到（或键盘聚焦到）任一登录方式上，就在这块固定高度的槽位里显示该方式的优缺点。
        // 槽位高度写死、卡片绝对定位淡入 —— 既不撑高弹窗（避免遮罩居中溢出被面板裁剪），也不会让选项在悬停时位移。
        '<div class="wbs-login-tip" id="wbs-login-tip">' +
        '<div class="wbs-login-tip-hint">把鼠标移到任一方式上，可查看它的优缺点</div>' +
        '<div class="wbs-login-tip-card" id="wbs-login-tip-logout" data-tip-for="logout" role="tooltip" aria-hidden="true">' +
        '<div class="wbs-login-tip-row"><span class="wbs-login-tip-tag pro">优点</span>' +
        '<span class="wbs-login-tip-text">无须浏览器授权，旧账号登录身份不过期，之后能随时切回</span></div>' +
        '<div class="wbs-login-tip-row"><span class="wbs-login-tip-tag con">缺点</span>' +
        '<span class="wbs-login-tip-text">要关掉并重开 WorkBuddy，当前会话与正在跑的任务会中断</span></div>' +
        '</div>' +
        '<div class="wbs-login-tip-card" id="wbs-login-tip-seamless" data-tip-for="seamless" role="tooltip" aria-hidden="true">' +
        '<div class="wbs-login-tip-row"><span class="wbs-login-tip-tag pro">优点</span>' +
        '<span class="wbs-login-tip-text">不用退出或重开应用，授权成功后新账号自动加入列表并切换</span></div>' +
        '<div class="wbs-login-tip-row"><span class="wbs-login-tip-tag con">缺点</span>' +
        '<span class="wbs-login-tip-text">必须在浏览器扫码完成授权，依赖官方接口与网络可用</span></div>' +
        '</div>' +
        '</div>' +
        '<div class="wbs-modal-actions"><button class="wbs-modal-btn" type="button" id="wbs-login-cancel">取消</button>' +
        '<button class="wbs-modal-btn wbs-modal-ok" type="button" id="wbs-login-confirm">确定</button></div>' +
        '</div>';
      (panel || root).appendChild(mask);
      var body = mask.querySelector('#wbs-login-body');
      mask.querySelector('#wbs-login-cancel').addEventListener('click', function () { closeLoginModal(mask); });
      mask.addEventListener('click', function (ev) { if (ev.target === mask) closeLoginModal(mask); });

      var options = mask.querySelectorAll('.wbs-login-option');
      var syncSelected = function () {
        for (var i = 0; i < options.length; i++) {
          var input = options[i].querySelector('input');
          options[i].classList.toggle('selected', !!(input && input.checked));
        }
      };
      for (var oi = 0; oi < options.length; oi++) {
        options[oi].querySelector('input').addEventListener('change', syncSelected);
        options[oi].addEventListener('click', function () { syncSelected(); });
      }

      // 优缺点提示：hover / 键盘聚焦切换槽位内的卡片，移出选项组即回到初始提示语。
      var tipSlot = mask.querySelector('#wbs-login-tip');
      var tipCards = tipSlot ? tipSlot.querySelectorAll('.wbs-login-tip-card') : [];
      var tipHint = tipSlot ? tipSlot.querySelector('.wbs-login-tip-hint') : null;
      var showTip = function (way) {
        if (tipHint) tipHint.classList.toggle('is-off', !!way);
        for (var ti = 0; ti < tipCards.length; ti++) {
          var on = !!way && tipCards[ti].getAttribute('data-tip-for') === way;
          tipCards[ti].classList.toggle('is-on', on);
          tipCards[ti].setAttribute('aria-hidden', on ? 'false' : 'true');
        }
      };
      for (var pi = 0; pi < options.length; pi++) {
        (function (opt) {
          var way = opt.getAttribute('data-way');
          opt.addEventListener('mouseenter', function () { showTip(way); });
          opt.addEventListener('focusin', function () { showTip(way); });
        })(options[pi]);
      }
      body.addEventListener('mouseleave', function () { showTip(null); });
      body.addEventListener('focusout', function (ev) {
        if (!ev.relatedTarget || !body.contains(ev.relatedTarget)) showTip(null);
      });

      mask.querySelector('#wbs-login-confirm').addEventListener('click', function () {
        var confirmBtn = this;
        var selected = body.querySelector('input[name="wbs-login-way"]:checked');
        if (!selected || confirmBtn.disabled) return;
        if (selected.value === 'seamless') {
          startSeamlessLogin(mask, body);
          return;
        }
        confirmBtn.disabled = true;
        confirmBtn.textContent = '处理中…';
        api('/api/logout', { method: 'POST' })
          .then(function () {
            closeLoginModal(mask);
            toast('WorkBuddy 即将退出并重新打开到登录页', false, root);
          })
          .catch(function (e) {
            confirmBtn.disabled = false;
            confirmBtn.textContent = '确定';
            toast('退出失败: ' + (e.message || e), true, root);
          });
      });
    }

    function startSeamlessLogin(mask, body) {
      var pollTimer = null;
      var cancelled = false;
      mask.__wbsCancel = function () {
        cancelled = true;
        if (pollTimer) clearTimeout(pollTimer);
      };
      body.innerHTML =
        '<div class="wbs-login-status" id="wbs-login-status">正在发起授权…</div>';
      // 进入授权流程后不再需要「优缺点」槽位，撤掉把空间让给进度状态。
      var tipSlot = mask.querySelector('#wbs-login-tip');
      if (tipSlot && tipSlot.parentNode) tipSlot.parentNode.removeChild(tipSlot);
      mask.querySelector('.wbs-modal-actions').innerHTML =
        '<button class="wbs-modal-btn" type="button" id="wbs-login-cancel2">取消</button>';
      mask.querySelector('#wbs-login-cancel2').addEventListener('click', function () {
        closeLoginModal(mask);
      });

      var statusEl = function () { return mask.querySelector('#wbs-login-status'); };
      api('/api/oauth/start', { method: 'POST' })
        .then(function (r) {
          if (cancelled) return;
          // 自动在系统浏览器打开授权页；失败不阻断
          api('/api/open-url', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url: r.verificationUri }),
          }).catch(function () {});
          var el = statusEl();
          if (el) {
            el.textContent = '已在系统浏览器打开授权页，扫码确认后会自动切换到新账号...';
          }
          var poll = function () {
            if (cancelled) return;
            api('/api/oauth/poll?loginId=' + encodeURIComponent(r.loginId))
              .then(function (p) {
                if (cancelled) return;
                if (!p.done) { pollTimer = setTimeout(poll, 1500); return; }
                if (p.result) {
                  var uid = String(p.result.uid || '').trim();
                  if (!uid) {
                    var missingUidEl = statusEl();
                    if (missingUidEl) missingUidEl.textContent = '授权成功，但未获取到新账号 UID，请关闭后重试';
                    return;
                  }
                  var switchingEl = statusEl();
                  if (switchingEl) switchingEl.textContent = '授权成功，正在切换到「' + (p.result.nickname || uid) + '」…';
                  api('/api/switch', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ uid: uid, reload: true, currentConversationId: acSwitchConversationId() }),
                  })
                    .then(function (switched) {
                      if (cancelled) return;
                      closeLoginModal(mask);
                      toast(
                        switched && switched.reloaded
                          ? '已登录并切换到「' + (switched.nickname || uid) + '」'
                          : '已登录「' + (switched.nickname || uid) + '」，请刷新 WorkBuddy 窗口',
                        false,
                        root
                      );
                      setBuildTimeout(refresh, 1500);
                    })
                    .catch(function (e) {
                      if (cancelled) return;
                      var switchErrEl = statusEl();
                      if (switchErrEl) switchErrEl.textContent = '账号已授权，但自动切换失败：' + (e.message || e) + '。可关闭后在列表中手动切换。';
                    });
                } else {
                  var errEl = statusEl();
                  if (errEl) errEl.textContent = p.error || '登录失败，请关闭后重试';
                }
              })
              .catch(function (e) {
                if (cancelled) return;
                var errEl = statusEl();
                if (errEl) errEl.textContent = '网络暂时失败，正在重试…';
                pollTimer = setTimeout(poll, 1500);
              });
          };
          pollTimer = setTimeout(poll, 1500);
        })
        .catch(function (e) {
          if (cancelled) return;
          var el = statusEl();
          if (el) el.textContent = '发起授权失败: ' + (e.message || e);
        });
    }
