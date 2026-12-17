    // Panel-local dialogs: only the top layer owns keyboard focus. Never hide the host app.
    var decisionStack = [];
    function closeTaskLayers() {
      if (!panel) return;
      Array.from(panel.querySelectorAll('[data-wd-auto-layer]')).reverse().forEach(function (mask) { mask.__wdClose(false); });
    }
    function bindPanelLayer(mask, initial, cancel) {
      var previous = document.activeElement;
      var closedMenu = previous && previous.closest('details:not([open])');
      if (closedMenu) previous = closedMenu.querySelector('summary');
      var isolated = [];
      var layer = { mask: mask };
      for (var node = mask; node && node !== panel && node.parentElement && panel.contains(node); node = node.parentElement) {
        Array.from(node.parentElement.children).forEach(function (peer) {
          if (peer !== node && !peer.hasAttribute('inert')) { peer.setAttribute('inert', ''); isolated.push(peer); }
        });
      }
      decisionStack.push(layer);
      function onKey(e) {
        if (decisionStack[decisionStack.length - 1] !== layer || e.isComposing || e.defaultPrevented) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancel(); return; }
        if (e.key !== 'Tab') return;
        e.stopPropagation();
        var fields = Array.from(mask.querySelectorAll('button,input:not([type="hidden"]),textarea,select,a[href],[tabindex]')).filter(function (field) {
          return field.tabIndex >= 0 && !field.disabled && !field.closest('[hidden],[inert]') && field.style.display !== 'none';
        });
        var first = fields[0], last = fields[fields.length - 1];
        if (!first) { e.preventDefault(); return; }
        if (!fields.includes(document.activeElement) || document.activeElement === (e.shiftKey ? first : last)) {
          e.preventDefault(); (e.shiftKey ? last : first).focus();
        }
      }
      function release(restore) {
        var index = decisionStack.indexOf(layer);
        if (index < 0) return;
        decisionStack.splice(index, 1);
        mask.removeEventListener('keydown', onKey);
        isolated.forEach(function (peer) { peer.removeAttribute('inert'); });
        if (restore !== false && index === decisionStack.length && previous && previous.isConnected && !previous.closest('[inert]')) previous.focus({ preventScroll: true });
      }
      mask.addEventListener('keydown', onKey);
      applyI18n(mask);
      initial.focus({ preventScroll: true });
      return release;
    }
    function setDecisionTone(mask, danger) {
      mask.classList.add('wd-decision');
      mask.classList.toggle('wd-destructive', !!danger);
      var title = mask.querySelector('.wbs-modal-title');
      var icon = title.parentElement.querySelector('.wd-decision-icon');
      if (!icon) {
        icon = document.createElement('span'); icon.className = 'wd-decision-icon';
        title.before(icon);
      }
      var action = mask.id === 'wbs-model-confirm' ? 'M4 12l5 5L20 6' : 'M4 8h15l-4-4m5 12H5l4 4';
      if (danger) action = mask.dataset.overwrite ? 'M12 3L2 21h20L12 3Zm0 6v5m0 3v.2' : 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7';
      icon.innerHTML = shellIcon(action, 18);
    }
    function decisionError(mask, message) {
      var status = mask.querySelector('.wd-decision-error');
      if (!status) {
        status = document.createElement('div'); status.className = 'wd-decision-error';
        status.setAttribute('role', 'alert');
        mask.querySelector('.wbs-modal-body').appendChild(status);
      }
      status.textContent = message;
      if (status.scrollIntoView) status.scrollIntoView({ block: 'nearest' });
    }
