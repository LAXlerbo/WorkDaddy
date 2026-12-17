  // Use the panel as portal: same stacking context, palette and keyboard boundaries.
  function popHost() { return panel; }
  function closePop(restore=false) {
    if (!popup) return;
    popup.remove(); popup=null; ui.pick.setAttribute('aria-expanded','false');
    if (restore) ui.pick.focus({preventScroll:true});
  }
  function positionPop() {
    if (!popup) return;
    const box=panel.getBoundingClientRect(), trigger=ui.pick.getBoundingClientRect();
    const w=Math.min(box.width-20,Math.max(322,trigger.width));
    const x=Math.max(10,Math.min(trigger.left-box.left,box.width-w-10));
    let y=trigger.bottom-box.top+4;
    if (box.height-y<190) y=Math.max(10,trigger.top-box.top-324);
    Object.assign(popup.style,{left:x+'px',width:w+'px',top:y+'px',maxHeight:Math.min(320,box.height-y-10)+'px'});
  }
  function togglePop() {
    if (popup) return closePop(true);
    const pop=popup=el('div','ckm-pop'); pop.setAttribute('data-wbs-i18n-skip',''); pop.setAttribute('role','dialog'); pop.setAttribute('aria-label',t('选择会话','Choose session'));
    const input=field(t('搜索标题、项目或会话号','Search title, project or ID'),'ckm-pop-q');
    const options=el('div','ckm-pop-list');
    const select=sid=>{ closePop(true); pickSession(sid); };
    function paint() {
      const terms=input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      options.replaceChildren();
      if (!terms.length) options.append(button(t('跟随当前会话','Follow current session'),()=>select(''),'ckm-opt'));
      for (const s of S.sessions) {
        const hay=[s.title,s.proj,s.sid].join(' ').toLowerCase(); if (!terms.every(term=>hay.includes(term))) continue;
        const b=button('',()=>select(s.sid),'ckm-opt'); b.dataset.sid=s.sid;
        b.setAttribute('aria-pressed',String(s.sid===S.selSid));
        b.append(el('span','ckm-opt-t',titleOf(s.sid)),note([s.short,s.sizeMB+' MB',s.indexed?num(s.valid)+t(' 条有效',' records'):t('未索引','Not indexed'),s.followed?t('跟踪中','Tracked'):''].filter(Boolean).join(' · ')));
        options.append(b);
      }
      if (!options.children.length) options.append(empty(t('没有匹配的会话','No matches')));
    }
    input.oninput=paint; paint(); pop.append(input,options);
    const big=S.sessions.filter(s=>!s.followed && s.sizeMB>=0.3).slice(0,5);
    if (big.length) pop.append(button(t('跟踪最近的 '+big.length+' 个较大会话','Track '+big.length+' recent large sessions'),()=>{closePop(true);followMany(big.map(s=>s.sid));}));
    pop.onkeydown=e=>{
      if (e.isComposing) return;
      if (e.key==='Escape') { e.preventDefault(); e.stopPropagation(); closePop(true); return; }
      if (e.key==='Enter' && e.target===input) { e.preventDefault(); options.querySelector('button')?.click(); return; }
      if (!['ArrowDown','ArrowUp','Tab'].includes(e.key)) return;
      const fields=[input,...pop.querySelectorAll('button')];
      const step=e.key==='ArrowUp'||e.shiftKey?-1:1;
      e.preventDefault(); e.stopPropagation(); fields[(fields.indexOf(e.target)+step+fields.length)%fields.length].focus();
    };
    ui.pick.setAttribute('aria-expanded','true'); popHost().appendChild(pop); positionPop(); input.focus();
  }
  function outside(e) {
    if (!popup) return;
    const pick=ui.pick, popEl=popup;
    if (!(pick.contains(e.target) || (popEl && popEl.contains(e.target)))) closePop();
  }
  function readOpenSid() {
    const row=document.querySelector('[data-conversation-id][aria-selected="true"],[data-conversation-id][class*="_selected_"]');
    let sid=row?.getAttribute('data-conversation-id');
    try { if (!sid) sid=window.__WBS_COMPAT?.getSelectedConversationId?.(document); } catch (_) {}
    return validSid(sid)?sid:'';
  }
  let lastSid='', lastAt=0, bindVersion=0;
  async function reportBind() {
    const sid=readOpenSid();
    if (!sid || disposed || (lastSid===sid && Date.now()-lastAt<5000)) return;
    const version=++bindVersion; lastAt=Date.now(); lastSid=sid;
    if (visible() && !S.selSid && S.list?.activeSid!==sid) {
      if (S.list) S.list.activeSid=sid;
      resetView(); closeLayer(false); closePop(); render();
      if (!S.busy) refresh();
    }
    try {
      const r=await api('bind',{sid});
      if (disposed || version!==bindVersion || readOpenSid()!==sid) return;
      if (!r.accepted) { lastSid=''; return; }
      if (visible() && !S.selSid && (!S.ready || S.list?.activeSid!==sid) && !S.busy && !pendingView && !pendingMeta) await refresh();
    } catch (_) { if (version===bindVersion) lastSid=''; }
  }
  function syncDensity() {
    if (!wrap) return;
    const h=paneEl.clientHeight;
    wrap.classList.toggle('compact', h>0 && h<460);
    wrap.classList.toggle('tiny', h>0 && h<330);
    positionPop();
  }
  function enter() {
    if (disposed || !paneEl?.isConnected) return;
    active=true; syncDensity(); resetView(); render(); refresh();
  }
  function leave() {
    if (!active) return;
    active=false; invalidateMeta(); closeLayer(false); closePop(); resetView(); S.picked.clear();
    S.stat=null; S.list=null; S.sessions=[]; S.inj=null; S.tsw=null; S.fstat=null; S.stale=false;
    list?.replaceChildren();
  }
  function activate() { panel?.__memoryHost?.select(); }
  function unmount() {
    leave(); observer?.disconnect(); densityRO?.disconnect();
    if (panel?.__memoryEnter===enter) { delete panel.__memoryEnter; delete panel.__memoryLeave; }
    tab?.remove(); paneEl?.remove(); tab=paneEl=panel=ui=list=wrap=null;
  }
  function localize() {
    if (!panel) return;
    closePop(); closeLayer(false);
    tab.querySelector('span').textContent=t('记忆','Memory'); tab.title=tab.textContent;
    builtRev=''; build(); syncDensity();
  }
  function mount() {
    const root=document.querySelector('.wbs-root');
    const next=root?.querySelector('.wbs-panel');
    const tabs=next?.querySelector('.wbs-tabs'), body=next?.querySelector('.wbs-body');
    if (disposed) return false;
    if (!tabs || !body || !next.__memoryHost) { if (panel && !panel.isConnected) unmount(); return false; }
    if (panel===next && paneEl?.parentNode===body && tab?.parentNode===tabs && wrap?.parentNode===paneEl) return true;
    const wasOpen=active || (!panel && resume && !tabs.querySelector('.wbs-tab.active'));
    unmount(); panel=next;
    panel.querySelectorAll('[data-ckm-slot]').forEach(n=>n.remove());
    tab=button('',activate); tab.className='wbs-tab'; tab.dataset.tab='ckmemory'; tab.id='ckm-tab';
    tab.setAttribute('aria-controls','ckm-pane'); tab.setAttribute('aria-selected','false');
    tab.innerHTML='<svg viewBox="0 0 24 24" class="wbs-tab-ico" width="15" height="15" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14M6 9l2 .3M6 13l2 .3M16 9l2-.3"/></svg><span></span>';
    paneEl=el('div','wbs-pane'); paneEl.dataset.pane='ckmemory'; paneEl.id='ckm-pane'; paneEl.setAttribute('aria-labelledby',tab.id);
    for (const node of [tab,paneEl]) { node.dataset.ckmSlot='1'; node.dataset.ckmRev=UI_REV; node.setAttribute('data-wbs-i18n-skip',''); }
    const sessions=tabs.querySelector('[data-tab="sessions"]'); if (sessions) sessions.after(tab); else tabs.append(tab);
    body.append(paneEl); panel.__memoryEnter=enter; panel.__memoryLeave=leave;
    localize();
    observer=new MutationObserver(mount);
    for (const node of [panel,tabs,body,paneEl]) observer.observe(node,{childList:true});
    if (typeof ResizeObserver==='function') { densityRO=new ResizeObserver(syncDensity); densityRO.observe(paneEl); }
    if (tab.isConnected && paneEl.isConnected && wrap.isConnected && panel.__memoryHost && document.getElementById('ckm-style')) {
      api('mounted',{revision:UI_REV}).catch(()=>{});
    }
    if (wasOpen && panel.classList.contains('show')) activate();
    return true;
  }
  function teardown() {
    disposed=true; unmount(); languageObserver?.disconnect();
    document.removeEventListener('pointerdown',outside,true); document.removeEventListener('focusin',outside,true);
    window.__ckmTimers.forEach(t=>{ clearInterval(t); clearTimeout(t); }); window.__ckmTimers=[];
    document.getElementById('ckm-style')?.remove();
  }
  const style=el('style','',memoryCSS); style.id='ckm-style'; document.head.append(style);
  document.addEventListener('pointerdown',outside,true); document.addEventListener('focusin',outside,true);
  languageObserver=new MutationObserver(localize); languageObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-wbs-language']});
  window.__ckm={state:S, mount, teardown, activate, render, search:doSearch, recent:()=>change('recent'), timeline:()=>change('timeline'), status:refresh, sessions:refresh, pick:pickSession, follow:toggleFollow, followMany, indexNow:actIndex, drop:()=>dropMany([targetSid()]), bind:reportBind, openSid:readOpenSid};
  mount();
  track(setInterval(mount,1200));
  track(setTimeout(reportBind,600));
  track(setInterval(reportBind,2000));
  track(setInterval(()=>{ if (visible()) refresh(true); },8000));
  track(setInterval(()=>{ if (visible() && mode()==='facts' && S.ready) reload(true); },12000));
