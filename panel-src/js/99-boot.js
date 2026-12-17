  (document.head || document.documentElement).appendChild(css);
  applyPerfMode(readPerfMode());  // 面板未打开也要生效：页面加载即恢复上次选择
  start();

  window.__wbsWidget = {
    init: start,
    refresh: function () { if (state._refresh) state._refresh(); },
    destroy: destroyWidget,
    getLanguage: function () { return WBS_LANGUAGE; },
    setLanguage: function (value) { return typeof window.__wbsSetLanguage === 'function' ? window.__wbsSetLanguage(value) : undefined; },
  };
})();
}
