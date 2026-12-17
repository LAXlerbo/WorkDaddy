  // ===== 统一悬浮提示 =====
  // 面板内大量控件用原生 title 作说明：深色主题下走浏览器系统色（白底黑字），
  // 与面板设计不符，窄屏还会被视口裁掉。这里在悬停/聚焦时把 title 内容接到
  // 一个面板内浮层上展示，离开后原样还原。
  //
  // 关键点：
  //  1) 不改动 title 的"归属"——悬停时暂存文本并移除 title，离开时还原。
  //     移除后 i18n observer 因元素已无 title 会自动跳过，不会重新加回；
  //     还原时 i18n 依据缓存的 source 重新计算，结果不变。
  //  2) 已有专属浮层的控件（data-tip 多行积分、role=tooltip 的图例、带
  //     data-wbs-tip 的实体图、正在被弹出层覆盖的控件）跳过，避免双重提示。
  //  3) 键盘聚焦保留原生 title（无障碍朗读不受影响）；Esc 关闭浮层；
  //     滚动/切页/关面板立即收起。
  function initTitleTips(root, registerDisposer, translate) {
    if (!root || !root.addEventListener) return;
    var held = new WeakMap();       // element -> 原始 title 文本
    var activeEl = null;
    var tip = document.createElement('div');
    tip.className = 'wbs-title-tip';
    tip.setAttribute('role', 'tooltip');
    tip.setAttribute('aria-hidden', 'true');
    tip.hidden = true;
    // 主题令牌 --wbx-* 定义在 .wbs-panel 上，浮层必须挂在它内部才能跟随明暗；
    // position:fixed 使其定位不受面板容器影响。找不到 panel 时退回 root。
    var host = root.querySelector('.wbs-panel') || root;
    host.appendChild(tip);

    function label(text) {
      return typeof translate === 'function' ? translate(text, WBS_LANGUAGE) : text;
    }
    function skip(el) {
      if (!el || el === tip) return true;
      if (el.hasAttribute('data-tip') || el.hasAttribute('data-wbs-tip')) return true;
      if (el.getAttribute('role') === 'tooltip') return true;
      if (el.closest && el.closest('[data-wbs-tip-skip]')) return true;
      if (el.closest && el.closest('.wbs-modal-mask, .wbs-ops-popover, .wd-decision')) return true;
      return false;
    }
    function textOf(el) {
      var raw = typeof held.get(el) === 'string' ? held.get(el) : el.getAttribute('title');
      return String(raw == null ? '' : raw).trim();
    }
    function place(el) {
      var r = el.getBoundingClientRect();
      var tr = tip.getBoundingClientRect();
      var vw = window.innerWidth || document.documentElement.clientWidth;
      var vh = window.innerHeight || document.documentElement.clientHeight;
      var gap = 8;
      var left = r.left + r.width / 2 - tr.width / 2;
      var top = r.bottom + gap;
      if (top + tr.height > vh - 6) top = r.top - tr.height - gap;
      if (top < 6) top = Math.max(6, Math.min(vh - tr.height - 6, r.bottom + gap));
      left = Math.max(6, Math.min(vw - tr.width - 6, left));
      tip.style.left = Math.round(left) + 'px';
      tip.style.top = Math.round(top) + 'px';
    }
    function show(el) {
      if (activeEl === el && !tip.hidden) { place(el); return; }
      hide();
      if (!el || !el.isConnected) return;
      var text = textOf(el);
      if (!text) return;
      if (!held.has(el)) {
        held.set(el, el.getAttribute('title'));
        el.setAttribute('data-wbs-tip-hold', '1');
        el.removeAttribute('title');
      }
      tip.textContent = label(text);
      tip.hidden = false;
      tip.setAttribute('aria-hidden', 'false');
      activeEl = el;
      if (el.setAttribute) el.setAttribute('aria-describedby', 'wbs-title-tip');
      tip.id = 'wbs-title-tip';
      place(el);
    }
    function hide() {
      if (activeEl && activeEl.isConnected) {
        var original = held.get(activeEl);
        if (typeof original === 'string') activeEl.setAttribute('title', original);
        activeEl.removeAttribute('data-wbs-tip-hold');
        activeEl.removeAttribute('aria-describedby');
      }
      held.delete(activeEl);
      activeEl = null;
      tip.hidden = true;
      tip.setAttribute('aria-hidden', 'true');
      tip.textContent = '';
    }
    function target(node) {
      if (!node || node.nodeType !== 1 || !root.contains(node)) return null;
      var el = node.closest ? node.closest('[title], [data-wbs-tip-hold]') : null;
      if (!el || skip(el)) return null;
      return el;
    }
    function onOver(e) {
      // 只接管鼠标/笔悬停；键盘聚焦保留原生 title，避免干扰键盘操作与无障碍朗读。
      if (e.pointerType === 'touch') return;
      var el = target(e.target);
      if (!el || el === activeEl) return;
      show(el);
    }
    function onOut(e) {
      if (!activeEl) return;
      var to = e.relatedTarget;
      if (to && activeEl.contains && activeEl.contains(to)) return;
      if (to && to.closest && to.closest('.wbs-title-tip')) return;
      hide();
    }
    function onKey(e) { if (e.key === 'Escape' && activeEl) hide(); }
    function onScroll() { if (activeEl) hide(); }

    root.addEventListener('pointerover', onOver);
    root.addEventListener('pointerout', onOut);
    root.addEventListener('keydown', onKey);
    root.addEventListener('scroll', onScroll, true);
    registerDisposer(function () {
      root.removeEventListener('pointerover', onOver);
      root.removeEventListener('pointerout', onOut);
      root.removeEventListener('keydown', onKey);
      root.removeEventListener('scroll', onScroll, true);
      hide();
      if (tip.parentNode) tip.parentNode.removeChild(tip);
    });
    // 面板切换标签、打开关闭时统一收起，避免浮层停留在旧位置。
    registerDisposer(function () {
      document.removeEventListener('workdaddy:pane-change', onScroll);
    });
    document.addEventListener('workdaddy:pane-change', onScroll);
  }
