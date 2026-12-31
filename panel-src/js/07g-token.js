    var TOKEN_RELAY_DASHBOARD = 'https://api.subnest.top/dashboard';
    var TOKEN_RELAY_URL = 'https://api.subnest.top/v1';
    function buildTokenPane() {
      if (!tokenPane) return;
      tokenPane.dataset.built = '1';
      tokenPane.innerHTML = '<div class="wd-token-guide">' +
        '<header class="wdt-head"><div><h3>词元中转站配置</h3><small>按步骤获取密钥，拉取可用模型并写入客户端配置</small></div>' +
        '<button type="button" class="wdt-link" id="wdt-open-dash" data-wbs-i18n-skip>打开控制台</button></header>' +
        '<div class="wdt-flow" aria-hidden="true">' +
          '<svg viewBox="0 0 360 52" width="100%" height="52" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
            '<rect x="6" y="7" width="74" height="38" rx="8"/><path d="M20 20h46M20 29h32"/>' +
            '<path d="M90 26h22m-6-6 6 6-6 6"/>' +
            '<rect x="122" y="7" width="74" height="38" rx="8"/><path d="M136 26h46m-32-9h18v18h-18z"/>' +
            '<path d="M206 26h22m-6-6 6 6-6 6"/>' +
            '<rect x="238" y="7" width="116" height="38" rx="8"/><path d="M252 20h66M252 29h48"/>' +
          '</svg>' +
        '</div>' +
        '<ol class="wdt-steps">' +
          '<li><b>注册并登录</b><span>点击 <a class="wdt-inline-link" href="' + esc(TOKEN_RELAY_DASHBOARD) + '" target="_blank" rel="noopener noreferrer" data-wdt-open-dash>打开控制台</a>（' + esc(TOKEN_RELAY_DASHBOARD.replace(/^https:\/\//, '')) + '）注册账号。</span></li>' +
          '<li><b>创建 API Key</b><span>在控制台的密钥管理页面新建密钥并复制完整字符串（仅显示一次）。</span></li>' +
          '<li><b>粘贴并导入</b><span>填入下方输入框，拉取模型后勾选需要的条目，一键写入客户端配置。</span></li>' +
        '</ol>' +
        '<section class="wdt-key-card">' +
          '<label for="wdt-apikey">API Key</label>' +
          '<div class="wdt-key-row">' +
            '<input id="wdt-apikey" type="password" autocomplete="off" spellcheck="false" placeholder="粘贴 API Key（sk-...）">' +
            '<button type="button" class="wdt-ghost" id="wdt-toggle-key" data-wbs-i18n-skip>显示</button>' +
            '<button type="button" class="wdt-primary" id="wdt-fetch" data-wbs-i18n-skip>拉取模型</button>' +
          '</div>' +
          '<div class="wdt-status" id="wdt-status" role="status"></div>' +
        '</section>' +
        '<section class="wdt-models" id="wdt-models" hidden>' +
          '<div class="wdt-models-head"><b>可用模型 <span id="wdt-count"></span></b>' +
          '<div><button type="button" class="wdt-ghost" id="wdt-all" data-wbs-i18n-skip>全选</button>' +
          '<button type="button" class="wdt-ghost" id="wdt-none" data-wbs-i18n-skip>清空</button></div></div>' +
          '<div class="wdt-model-list" id="wdt-model-list"></div>' +
          '<div class="wdt-apply-row"><button type="button" class="wdt-primary" id="wdt-apply" data-wbs-i18n-skip>写入模型配置</button>' +
          '<small>新增自定义模型配置（工具调用 / 图片输入）默认开启，思考模式锁定开启不可关闭，思考程度默认 high；取消勾选不会删除已配置模型；写入前将自动备份当前配置文件</small></div>' +
        '</section>' +
      '</div>';
      var keyInput = tokenPane.querySelector('#wdt-apikey');
      var statusEl = tokenPane.querySelector('#wdt-status');
      var modelsBox = tokenPane.querySelector('#wdt-models');
      var modelList = tokenPane.querySelector('#wdt-model-list');
      var countEl = tokenPane.querySelector('#wdt-count');
      var fetchBtn = tokenPane.querySelector('#wdt-fetch');
      var applyBtn = tokenPane.querySelector('#wdt-apply');
      var available = [];
      var configured = new Set();
      function setStatus(text, isError) {
        statusEl.textContent = text || '';
        statusEl.classList.toggle('wdt-error', !!isError);
      }
      function loadConfigured() {
        return api('/api/models').then(function (data) {
          configured = new Set((data.official || []).filter(function (m) {
            return String(m.url || '').trim() === TOKEN_RELAY_URL;
          }).map(function (m) { return String(m.id || m.name || ''); }));
        }).catch(function () {});
      }
      function renderModels() {
        countEl.textContent = '(' + available.length + ')';
        modelList.innerHTML = available.map(function (m) {
          var ready = configured.has(m.id);
          return '<label class="wdt-model-row"><input type="checkbox" value="' + escAttr(m.id) + '"' + (ready ? ' checked' : '') + '>' +
            '<span class="wdt-model-name">' + esc(m.id) + '</span>' +
            (ready ? '<em class="wdt-ready">已配置</em>' : '') + '</label>';
        }).join('');
        modelsBox.hidden = false;
      }
      function postJson(url, body) {
        return api(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      }
      function openConsole(ev) {
        if (ev) ev.preventDefault();
        postJson('/api/open-url', { url: TOKEN_RELAY_DASHBOARD })
          .catch(function (error) { setStatus(error.message || '无法打开控制台', true); });
      }
      tokenPane.querySelectorAll('#wdt-open-dash, [data-wdt-open-dash]').forEach(function (node) {
        node.addEventListener('click', openConsole);
      });
      tokenPane.querySelector('#wdt-toggle-key').addEventListener('click', function () {
        var show = keyInput.type === 'password';
        keyInput.type = show ? 'text' : 'password';
        this.textContent = show ? '隐藏' : '显示';
      });
      fetchBtn.addEventListener('click', function () {
        var apiKey = keyInput.value.trim();
        if (!apiKey) { setStatus('请先粘贴 API Key', true); keyInput.focus(); return; }
        fetchBtn.disabled = true;
        setStatus('正在拉取可用模型…');
        postJson('/api/token-relay/models', { apiKey: apiKey }).then(function (data) {
          available = data.models || [];
          return loadConfigured().then(function () {
            renderModels();
            var readyCount = available.filter(function (m) { return configured.has(m.id); }).length;
            setStatus('拉取成功，共 ' + available.length + ' 个可用模型；其中已配置 ' + readyCount + ' 个。');
          });
        }).catch(function (error) {
          modelsBox.hidden = true;
          setStatus(error.message || '拉取失败，请检查 Key 是否正确', true);
        }).finally(function () { fetchBtn.disabled = false; });
      });
      tokenPane.querySelector('#wdt-all').addEventListener('click', function () {
        modelList.querySelectorAll('input[type="checkbox"]').forEach(function (box) { box.checked = true; });
      });
      tokenPane.querySelector('#wdt-none').addEventListener('click', function () {
        modelList.querySelectorAll('input[type="checkbox"]').forEach(function (box) { box.checked = false; });
      });
      applyBtn.addEventListener('click', function () {
        var apiKey = keyInput.value.trim();
        var ids = Array.from(modelList.querySelectorAll('input[type="checkbox"]:checked'), function (box) { return box.value; });
        if (!apiKey) { setStatus('请先粘贴 API Key', true); return; }
        if (!ids.length) { setStatus('请先勾选至少一个模型', true); return; }
        applyBtn.disabled = true;
        setStatus('正在写入模型配置…');
        postJson('/api/token-relay/apply', { apiKey: apiKey, ids: ids }).then(function (data) {
          ids.forEach(function (id) { configured.add(id); });
          renderModels();
          var backupHint = data.backup ? '；已自动备份为 ' + data.backup.split(/[\\/]/).pop() : '';
          setStatus('写入完成：新增 ' + data.added + '、覆盖 ' + data.updated + (data.skipped ? '、去重 ' + data.skipped : '') + backupHint + '。');
          toast('已写入 ' + (data.added + data.updated) + ' 个模型配置', false, root);
        }).catch(function (error) {
          setStatus(error.message || '写入失败，请重试', true);
        }).finally(function () { applyBtn.disabled = false; });
      });
      loadConfigured();
    }
