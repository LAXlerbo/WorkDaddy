  // Keep the renderer detachable. Only view preferences survive a hot reload.
  var UI_REV = '45';
  const API = '__WBS_API__' + '/api/ck-memory/';
  const token = '__WBS_API_TOKEN__';
  const old = window.__ckmState || {};
  const resume = !!document.querySelector('[data-pane="ckmemory"].active');
  window.__ckm?.teardown?.();
  window.__ckmTimers = [];
  function track(t) { window.__ckmTimers.push(t); return t; }
  const S = window.__ckmState = {
    mode: ['facts','recent','timeline','search','manage'].includes(old.mode) ? old.mode : 'facts',
    selSid: old.selSid || '', fq: old.fq || '', q: old.q || '', deep: !!old.deep, fexp: !!old.fexp,
    adv:false, detail:false, handoffOpen:false, injOpen:false, fent:false, fcons:false, entPick:'', consOpen:'',
    sessions:[], list:null, stat:null, inj:null, tsw:null, facts:[], items:[], hits:[], ents:[],
    picked:new Set(), busy:'', note:'', err:'', loading:false, ready:false, stale:false
  };
  let panel, paneEl, tab, wrap, list, ui, popup, observer, densityRO, builtRev = '';
  let disposed = false, active = false, viewVersion = 0, metaVersion = 0, sourceVersion = 0;
  let debounce, pendingMeta, pendingView, layerClose, languageObserver;
  const t = (zh,en) => document.documentElement.getAttribute('data-wbs-language') === 'en' ? en : zh;
  const num = n => n == null ? '—' : Number(n).toLocaleString();
  const mb = n => n >= 1048576 ? (n/1048576).toFixed(1)+' MB' : Math.round(n/1024)+' KB';
  const stamp = ms => ms ? new Date(Number(ms)).toLocaleString(t('zh-CN','en-GB'), {dateStyle:'medium',timeStyle:'short'}) : '—';
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function button(label, fn, cls='', key='') {
    const b = el('button', 'ckm-btn '+cls, label);
    b.type = 'button'; b.onclick = fn;
    if (key) b.dataset.key = key;
    return b;
  }
  function field(label, cls) {
    const input = el('input',cls); input.type = 'search'; input.placeholder = label;
    input.setAttribute('aria-label', label); input.autocomplete='off';
    return input;
  }
  const row = (...nodes) => { const n = el('div','ckm-row'); n.append(...nodes); return n; };
  const note = text => el('div','ckm-note',text);
  const empty = text => el('div','ckm-empty',text);
  const validSid = sid => /^[A-Za-z0-9_-]{6,64}$/.test(sid || '');
  function targetSid() { return S.selSid || S.list?.activeSid || ''; }
  function session(sid=targetSid()) { return S.sessions.find(s => s.sid === sid); }
  function titleOf(sid) { return session(sid)?.title || sid.slice(0,8) || t('未定位到会话','No session selected'); }
  function visible() { return active && !disposed && paneEl?.isConnected && paneEl.classList.contains('active') && panel.classList.contains('show') && !document.hidden; }
  function mode() { return S.mode === 'facts' ? (S.fcons ? 'organize' : S.fent ? 'entities' : 'facts') : S.mode; }
  function scope() { return JSON.stringify([targetSid(),mode(),S.fq,S.fexp,S.q,S.deep,S.entPick,S.consOpen]); }
  function resetView() {
    clearTimeout(debounce); ++viewVersion; ++sourceVersion;
    S.loading = false; S.err = ''; S.note = ''; S.ready = false;
    S.hits = []; S.items = []; S.facts = []; S.ents = []; S.entFacts = [];
    S.consCand = null; S.consHist = []; S.consDet = []; S.viewError = '';
    if (ui && !ui.scroll.contains(document.activeElement)) ui.scroll.scrollTop = 0;
  }
  async function api(path, body) {
    const control = new AbortController();
    const timeout = setTimeout(() => control.abort(), body && !['search','recent','timeline','bind'].includes(path) ? 120000 : 20000);
    try {
      const r = await fetch(API + path, { method: body ? 'POST' : 'GET', cache:'no-store', signal:control.signal,
        headers:{'X-WorkDaddy-Token':token, ...(body ? {'Content-Type':'application/json'} : {})}, body:body && JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok || !j || j.ok === false) throw Error(j?.error || j?.why || 'HTTP '+r.status);
      return j;
    } catch (e) {
      if (control.signal.aborted) throw Error(t('请求超时，请刷新核对结果','Timed out. Refresh to check the result.'));
      throw e;
    } finally { clearTimeout(timeout); }
  }
  function array(value) {
    if (!Array.isArray(value)) throw Error(t('数据不完整，请刷新','Incomplete response. Refresh to retry.'));
    return value;
  }
  function invalidateMeta() { ++metaVersion; pendingMeta = null; }
  function loadTempSweep() { return api('tempsweep'); }
  async function refresh(poll=false) {
    if (!active || disposed || (poll && (pendingMeta || S.busy || layerClose))) return;
    const req = ++metaVersion; pendingMeta = req;
    const before = targetSid();
    const sweepRequest = loadTempSweep();
    const auxiliary = Promise.allSettled([api('inject-last'),sweepRequest]);
    if (!poll) { S.inj=null; S.tsw=null; renderHeader(); }
    auxiliary.then(([inj,tsw])=>{
      if (disposed || req !== metaVersion || !active) return;
      S.inj = inj.value?.config ? inj.value : null;
      S.tsw = tsw.value?.config ? tsw.value : null;
      renderHeader();
    });
    const refreshSessions = !poll || !S.list || !session() || S.mode==='manage';
    const results = await Promise.allSettled([api('status'), refreshSessions ? api('sessions?limit=300') : Promise.resolve(null)]);
    if (disposed || req !== metaVersion || !active) return;
    pendingMeta = null;
    const [status,sessions] = results.map(r => r.value);
    S.stat = typeof status?.stats?.enabled === 'boolean' ? status.stats : null;
    const updateManager = refreshSessions && S.mode==='manage' && JSON.stringify(S.sessions)!==JSON.stringify(sessions?.items);
    if (refreshSessions) {
      S.list = Array.isArray(sessions?.items) ? sessions : null;
      S.sessions = S.list?.items || [];
      S.picked = new Set([...S.picked].filter(id => session(id)?.indexed));
    }
    const current = readOpenSid();
    if (S.list && validSid(current)) S.list.activeSid = current;
    else if (poll && S.list && S.stat) S.list.activeSid = S.stat.active?.sid || '';
    S.stale = !S.stat || !S.list;
    const changed = before !== targetSid();
    if (changed) { resetView(); S.entPick = ''; S.consOpen = ''; closeLayer(false); }
    renderHeader();
    if (!poll || changed || updateManager || (!S.ready && !pendingView && !S.viewError && mode()!=='search')) return reload();
  }
  async function reload(quiet=false) {
    if (!active || disposed || (quiet && (pendingView || S.busy || layerClose || S.fq || S.viewError || list.contains(document.activeElement) || ui.scroll.scrollTop || window.getSelection()?.toString()))) return;
    const sid = targetSid(), key = scope(), req = ++viewVersion, view = mode();
    let repaint = true;
    pendingView = req;
    const current = () => !disposed && active && key === scope() && req === viewVersion;
    if (!quiet) { S.loading = true; S.viewError = ''; render(); }
    try {
      if (view === 'manage') { S.ready = !!S.list; return; }
      if (view === 'search' && !S.q.trim()) { S.ready = false; return; }
      if (!validSid(sid)) { S.ready = false; return; }
      const qs = new URLSearchParams({sid});
      if (S.fexp) qs.set('expired','1');
      if (view === 'facts') {
        if (S.fq.trim()) qs.set('q',S.fq.trim());
        qs.set('limit','200');
        const j = await api('facts?'+qs);
        if (!current()) return;
        const items = array(j.items).filter(f => f.sid === sid);
        if (quiet && JSON.stringify(items) === JSON.stringify(S.facts)) repaint = false;
        S.facts = items; S.fstat = j.stats; S.flast = j.last;
      } else if (view === 'entities') {
        const norm = S.entPick;
        const [ents, facts] = await Promise.all([loadEnts(qs), norm ? loadEntFacts(norm,qs) : []]);
        if (!current()) return;
        if (S.entPick !== norm) return;
        S.ents = ents; S.entFacts = facts.filter(f => f.sid === sid);
      } else if (view === 'organize') {
        const [cand,hist,det] = await Promise.all([loadConsCand(qs),loadConsHist(),S.consOpen ? api('consolidate-detail?run='+encodeURIComponent(S.consOpen)) : null]);
        if (!current()) return;
        S.consCand = array(cand.items).filter(c => c.sid === sid); S.scanned = cand.scanned;
        S.consHist = array(hist.items); S.consDet = det ? array(det.items) : [];
      } else {
        const j = await api(view, view === 'search' ? {sid,q:S.q,deep:S.deep,limit:12} : {sid,hours:6,limit:view==='timeline'?120:40});
        if (!current()) return;
        if (j.sid && j.sid !== sid) throw Error(t('会话已变化，请刷新','Session changed. Refresh to retry.'));
        if (view === 'search') { S.hits = array(j.hits); S.via = j.via; S.miss = j.miss || []; }
        else { S.items = array(j.items); S.tlTotal = j.total || 0; }
        S.resultNote = j.note || '';
      }
      S.ready = true;
    } catch (e) { if (current()) { S.viewError = e.message; S.ready = false; } }
    finally {
      if (pendingView === req) pendingView = null;
      if (current()) { S.loading = false; if (repaint) render(); }
    }
  }
  function loadEnts(qs) { return api('entities?'+qs+'&limit=120').then(j => array(j.items)); }
  function loadEntFacts(norm,qs) { return api('ent-facts?'+qs+'&ent='+encodeURIComponent(norm)).then(j => array(j.items)); }
  function loadConsCand(qs) { return api('consolidate-candidates?'+qs+'&limit=40'); }
  function loadConsHist() { return api('consolidate-history?limit=15'); }
  function change(view) {
    resetView(); S.mode = ['entities','organize'].includes(view) ? 'facts' : view;
    S.fent = view === 'entities'; S.fcons = view === 'organize'; S.entPick = ''; S.consOpen = ''; S.picked.clear();
    return reload();
  }
  function pickSession(sid) {
    if (sid && !validSid(sid)) return;
    S.selSid = sid || ''; S.q = ''; S.fq = '';
    return change(S.mode === 'manage' || S.mode === 'search' ? 'facts' : mode());
  }
  function doSearch(q) {
    S.q = String(q || '').trim();
    return change(S.q ? 'search' : 'recent');
  }
