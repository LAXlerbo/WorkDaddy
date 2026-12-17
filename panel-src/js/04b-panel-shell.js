    // The quick picker and the permanent rail share the real tab controls,
    // including late-mounted extensions. No duplicate IDs or alternate routing.
    function shellIcon(path, size) {
      size = size || 17;
      return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
    }
    function mountPanelShell() {
      var bar = panel.querySelector('.wbs-head');
      var brand = bar.querySelector('.wbs-brand');
      var row = bar.querySelector('.wbs-title-row');
      var title = el('h2','wd-page-title');
      var group = el('span','wd-nav-group');
      var picker = el('button','wd-picker');
      var close = bar.querySelector('.wbs-btn-close');
      var toolsButton = accountTools.querySelector('summary');
      var t = panelText;
      [title,group,picker,toolsButton,close].forEach(function (n) { n.setAttribute('data-wbs-i18n-skip',''); });
      group.setAttribute('aria-hidden','true');
      var spaces = tabBar.querySelector('[data-tab="spaces"]');
      if (spaces) spaces.before(group);
      row.prepend(title);
      picker.type = 'button';
      picker.innerHTML = shellIcon('M4 6h16M4 12h16M4 18h16');
      picker.setAttribute('aria-controls',tabBar.id);
      picker.setAttribute('aria-expanded','false');
      toolsButton.innerHTML = shellIcon('M4 7h8m4 0h4M4 17h4m4 0h8M16 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0');
      modeButton.before(accountTools,picker);
      function label(node, value) {
        node.title = value;
        node.setAttribute('aria-label',value);
      }
      function caption() {
        var active = tabBar.querySelector('.wbs-tab.active');
        if (!active) return;
        var name = (active.querySelector('span') || active).textContent.trim();
        if (name !== title.textContent) title.textContent = name;
        if (active.title !== name) active.title = name;
      }
      function dismiss() {
        panel.classList.remove('wd-picking');
        picker.setAttribute('aria-expanded','false');
        accountTools.open = false;
      }
      function sync(quick) {
        if (quick && brand.parentNode !== row) row.prepend(brand);
        if (!quick && brand.parentNode !== panel) bar.before(brand);
        label(brand,'WorkDaddy · ' + t('打开官网','Open website'));
        label(picker,t('功能导航','Navigation'));
        label(toolsButton,t('账号工具','Account tools'));
        label(close,t('关闭面板','Close panel'));
        label(modeButton,quick ? t('打开管理中心','Full panel') : t('回到快捷面板','Quick view'));
        modeButton.setAttribute('aria-pressed',String(quick));
        modeButton.innerHTML = shellIcon(quick ? 'M14 4h6v6m0-6-7 7M10 20H4v-6m0 6 7-7' : 'M20 4l-7 7m0-6v6h6M4 20l7-7m0 6v-6H5');
        tabBar.setAttribute('aria-label',picker.title);
        group.textContent = t('资源与工具','Resources');
        caption();
      }
      // Text translations and extension tabs can change outside switchTab().
      var observer = new MutationObserver(caption);
      observer.observe(tabBar,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['class']});
      registerDisposer(function () { observer.disconnect(); });
      picker.addEventListener('click',function () {
        if (panel.classList.contains('wd-picking')) { dismiss(); return; }
        cancelAccountAction(true);
        panel.classList.add('wd-picking');
        picker.setAttribute('aria-expanded','true');
        var first = tabBar.querySelector('.wbs-tab.active') || tabBar.querySelector('.wbs-tab');
        if (first) first.focus();
      });
      tabBar.addEventListener('click',function (e) {
        if (!e.target.closest('.wbs-tab')) return;
        dismiss();
        if (panel.classList.contains('wbs-quick')) setQuickView(false);
      },true);
      panel.addEventListener('keydown',function (e) {
        if (e.key !== 'Escape') return;
        if (panel.classList.contains('wd-picking')) { e.preventDefault(); e.stopPropagation(); dismiss(); picker.focus(); }
        else if (accountTools.open && !accountTools.querySelector('[aria-expanded="true"]')) {
          e.preventDefault(); e.stopPropagation(); dismiss(); toolsButton.focus();
        }
      });
      function outside(e) {
        if (panel.classList.contains('wd-picking') && !picker.contains(e.target) && !tabBar.contains(e.target)) dismiss();
        if (accountTools.open && !accountTools.contains(e.target) && !accountTools.querySelector('[aria-expanded="true"]')) accountTools.open = false;
      }
      listen(document,'pointerdown',outside,true);
      listen(document,'focusin',outside,true);
      return {sync:sync,caption:caption,dismiss:dismiss};
    }
