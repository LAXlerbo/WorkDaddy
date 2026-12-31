  // Only the static illustration uses markup. Session and library data stay text nodes.
  function bookScene() {
    const art = el('div','ckm-book');
    art.setAttribute('aria-hidden','true');
    art.innerHTML = `<svg viewBox="0 0 202 86" fill="currentColor" focusable="false">
      <circle cx="143" cy="26" r="19" opacity=".1"/>
      <path d="M5 68Q39 29 69 44T134 40T201 50V73H5Z" opacity=".065"/>
      <path d="M16 71Q68 39 104 56T191 51L200 72Z" opacity=".11"/>
      <path d="M38 26L27 45H32L20 62H56L44 45H49ZM58 15L45 40H51L36 61H80L65 40H71ZM169 35L160 51H164L155 65H184L174 51H178Z" opacity=".34"/>
      <ellipse cx="105" cy="76" rx="81" ry="4" opacity=".12"/>
      <path d="M39 46Q75 40 101 54Q130 40 163 46L172 74Q135 68 105 78H97Q69 68 30 74Z" opacity=".83"/>
      <g fill="var(--wbx-surface)" stroke="currentColor" stroke-linejoin="round" stroke-width="1.3">
        <path d="M43 43Q77 39 101 54Q128 39 159 43L167 70Q134 64 101 75Q68 64 35 70Z"/>
        <path d="M101 52Q80 37 48 38L42 65Q75 60 101 74Q127 60 160 65L154 38Q122 37 101 52V74"/>
      </g>
      <g fill="none" stroke="currentColor" stroke-linecap="round">
        <path opacity=".34" d="M56 46Q77 46 92 54M55 51Q73 50 88 57M54 56Q69 55 80 59M112 54Q126 46 145 46M113 59Q124 52 146 51M116 62Q125 57 133 57"/>
        <path stroke-width="1.7" d="M101 51Q99 32 112 19M103 32L94 24"/>
        <path d="M71 17q4-1 6 3q2-4 6-4M81 10q3 0 4 2q2-3 5-3" opacity=".55"/>
      </g>
      <path d="M105 29Q105 10 126 11Q121 29 105 29M101 31Q87 32 84 19Q99 18 101 31M136 42L143 41L147 72L143 69L140 74Z" opacity=".84"/>
    </svg>`;
    return art;
  }
  function openTokenConfig() {
    const tabBtn = document.querySelector('.wbs-tab[data-tab="token"]');
    if (tabBtn) tabBtn.click();
  }
  function toggleSection(key) {
    const open = !S[key];
    S.detail = S.adv = S.handoffOpen = false;
    S[key] = open;
    renderHeader();
  }
  // The search controls never live in the replaceable results list.
  function build() {
    const oldWrap = paneEl.querySelector('.ckm-wrap');
    if (oldWrap && builtRev === UI_REV && oldWrap === wrap) return;
    if (oldWrap) oldWrap.parentNode.removeChild(oldWrap);
    builtRev = UI_REV;
    wrap = el('div','ckm-wrap'); paneEl.append(wrap);
    const scroll = el('div','ckm-scroll'); wrap.append(scroll);
    const stat = el('section','ckm-stat');
    const big = el('div','ckm-big');
    const detail = button(t('详情','Details'),()=>toggleSection('detail'),'ckm-tool-btn');
    detail.dataset.detail='1';
    const advBtn = button(t('设置','Settings'),()=>toggleSection('adv'),'ckm-tool-btn');
    advBtn.dataset.adv='1';
    const refreshBtn = button(t('刷新','Refresh'),()=>{S.err=''; S.note=''; refresh();},'ckm-tool-btn ckm-refresh');
    const enabled = setting('enabled',t('自动索引','Auto-index'),'enabled');
    const detBox = el('div','ckm-detail'); detBox.hidden = true; detBox.dataset.detailBox='1';
    stat.setAttribute('aria-label',t('记忆库概览','Memory library'));
    const metrics = el('div','ckm-metrics');
    metrics.setAttribute('role','group');
    const counts = [t('全库有效记忆','All memories'),t('已索引会话','Indexed sessions'),t('有效事实','Live facts')].map(label=>{
      const metric=el('div','ckm-metric'), value=el('strong','','—');
      metric.append(value,el('span','',label)); metrics.append(metric); return value;
    });
    const overview=el('div','ckm-overview'); overview.append(metrics,big,bookScene());
    const exportBtn=button(t('交接导出','Handoff'),()=>toggleSection('handoffOpen'),'ckm-tool-btn');
    exportBtn.dataset.handoffToggle='1';
    const tools=row(enabled,el('span','ckm-grow'),refreshBtn,detail,advBtn,exportBtn);
    tools.classList.add('ckm-library-tools');
    stat.append(overview,tools,detBox);
    const advBox = el('section','ckm-adv'); advBox.setAttribute('data-adv-box','1');
    const inj = setting('autoInject',t('自动带入记忆','Auto-recall'),'inject');
    const showInj = button(t('上次带入','Last recall'),()=>{ S.injOpen = !S.injOpen; render(); });
    const injBox = el('div','ckm-inj-box'); injBox.dataset.injectBox='1';
    const injMeta = note(''); injMeta.dataset.injectMeta='1';
    const inherit = button(t('记忆继承授权','Memory inheritance'),()=>{ if (window.__wbsOpenMemoryInheritance) window.__wbsOpenMemoryInheritance(); });
    inherit.dataset.memInherit='1';
    const handoff = button(t('生成交接摘要','Generate handoff'),()=>{ if (window.__wbsOpenHandoff) window.__wbsOpenHandoff(); },'pri');
    handoff.dataset.memHandoff='1';
    const handoffBox = el('section','ckm-handoff'); handoffBox.setAttribute('data-handoff-box','1');
    for (const [trigger,box,id] of [[detail,detBox,'ckm-details'],[advBtn,advBox,'ckm-settings'],[exportBtn,handoffBox,'ckm-handoff']]) {
      box.id=id; trigger.setAttribute('aria-controls',id);
    }
    handoffBox.append(el('div','ckm-handoff-t',t('一次性交接','One-time handoff')),
      note(t('一次性导出工作上下文，不写入记忆、不自动关联；生成后需手动复制到新会话。','One-time export of working context. Not stored in memory and not linked automatically; copy manually into a new conversation.')),
      handoff);
    const fact = setting('factExtract',t('自动提炼事实','Auto-extract facts'),'fact');
    const toFacts = button(t('查看事实','View facts'),()=>{S.adv=false; change('facts');});
    const maintenance = setting('consolidate',t('自动整理事实','Auto-organize facts'),'consolidate');
    const temp = setting('tempSweep',t('自动清理临时目录','Auto-clean temp folders'),'tsw');
    const tsMeta = note(''); tsMeta.dataset.tswMeta='1';
    const run = button(t('立即清理','Clean now'),sweep,'danger');
    const index = button(t('索引一次','Index now'),actIndex);
    const rebuild = button(t('重建本会话','Rebuild session'),()=>maintain(false));
    const rebuildAll = button(t('重建全库','Rebuild library'),()=>maintain(true));
    const clear = button(t('清空全部索引','Clear all indexes'),()=>maintain(true,true),'danger');
    const modelRow = el('div','ckm-model-row'); modelRow.dataset.factModel='1'; modelRow.hidden = true;
    const modelRowText = el('span','ckm-model-name');
    modelRow.append(modelRowText,button(t('去词元配置','Open Tokens'),openTokenConfig,'ckm-tool-btn'));
    advBox.append(note(t('自动索引只控制新对话的收录。以下开关独立生效。','Auto-index controls new messages only. The following settings are independent.')),
      row(inj,showInj),injMeta,injBox,row(inherit),row(fact,toFacts),note(t('提炼会将对话片段发送给模型，可能消耗额度。','Extraction sends excerpts to the model and may use credits.')),modelRow,
      row(maintenance),note(t('按已有规则定期整理全库事实，可在“整理”中查看历史。','Runs library maintenance using your existing rules. See Organize for history.')),
      row(temp,run),tsMeta);
    const pick = button('',togglePop,'ckm-trig ckm-pick'); pick.setAttribute('aria-haspopup','dialog'); pick.setAttribute('aria-expanded','false');
    const trackBtn = button('',toggleFollow,'ckm-track ckm-tool-btn');
    const drop = button(t('移除索引','Remove index'),()=>dropMany([targetSid()]),'ckm-drop danger');
    const indexTarget=el('strong','ckm-index-target');
    advBox.append(indexTarget,row(index,rebuild,drop),row(el('strong','',t('全库索引','Library index')),el('span','ckm-grow'),rebuildAll,clear));
    const sessionBar = row(pick,trackBtn); sessionBar.classList.add('ckm-srow');
    const nav = el('div','ckm-seg'); nav.setAttribute('role','group'); nav.setAttribute('aria-label',t('记忆视图','Memory views'));
    for (const [key,label] of [['facts',t('事实','Facts')],['recent',t('最近','Recent')],['timeline',t('时间线','Timeline')],['search',t('搜原话','Search')],['manage',t('管理','Manage')]]) {
      const b = button(label,()=>change(key)); b.dataset.mode=key;
      if (key==='manage') b.setAttribute('data-mgr','1'); nav.append(b);
    }
    const fq = field(t('搜索本会话事实','Search session facts'),'ckm-fact-q'); fq.value=S.fq;
    const filter = button(t('含失效','Include expired'),()=>{ S.fexp=!S.fexp; resetView(); reload(); });
    const ents = button(t('按实体','Entities'),()=>change('entities'));
    const organize = button(t('整理','Organize'),()=>change('organize'));
    const extract = button(t('立即提炼','Extract'),extractNow,'pri');
    function query(e) {
      clearTimeout(debounce); S.fq = fq.value; ++viewVersion; S.ready=false; S.loading=true; S.viewError=''; render();
      if (!e.isComposing) debounce=setTimeout(()=>reload(),280);
    }
    fq.oninput=query; fq.oncompositionend=query;
    fq.onkeydown=e=>{ if (e.key==='Enter' && !e.isComposing) {clearTimeout(debounce); reload();} };
    const factTools=row(fq,filter,ents,organize,extract); factTools.classList.add('ckm-bar');
    const input = field(t('搜索本会话原话','Search transcript'),'ckm-input'); input.value=S.q;
    function submitSearch() {
      if (input.value.trim()) return doSearch(input.value);
      input.focus();
    }
    input.onkeydown = e=>{ if (e.key==='Enter' && !e.isComposing) submitSearch(); };
    input.oninput=()=>{ if (input.value !== S.q) { resetView(); S.q=input.value; render(); } };
    const deep = button(t('含过程记录','Include tool output'),()=>{ S.deep=!S.deep; if (input.value.trim()) submitSearch(); else renderHeader(); }); deep.dataset.deep='1';
    const searchTools=row(input,deep,button(t('搜索','Search'),submitSearch,'pri')); searchTools.classList.add('ckm-bar');
    const modelHint = el('div','ckm-model-hint'); modelHint.dataset.factModelHint='1'; modelHint.hidden = true;
    modelHint.append(el('span','',t('未配置提炼模型，请先在词元页配置自定义模型。','No extraction model configured. Set up a custom model in Tokens first.')),
      button(t('去词元配置','Open Tokens'),openTokenConfig,'ckm-tool-btn'));
    const msg = el('div','ckm-msg'); msg.setAttribute('role','status');
    const error = el('div','ckm-err'); error.setAttribute('role','alert');
    list = el('div','ckm-list');
    scroll.append(stat,advBox,handoffBox,sessionBar,nav,modelHint,factTools,searchTools,msg,error,list);
    ui={scroll,stat,big,metrics,counts,exportBtn,indexTarget,detail,detBox,advBox,handoffBox,advBtn,refreshBtn,enabled,inj,injMeta,showInj,injBox,fact,maintenance,temp,tsMeta,run,index,rebuild,rebuildAll,clear,pick,sessionBar,trackBtn,drop,nav,fq,filter,factTools,extract,input,deep,searchTools,msg,error,modelRow,modelRowText,modelHint};
    render();
  }
  function setting(key,label,attr) {
    const box = el('label','ckm-switch');
    const chk = el('input'); chk.type='checkbox'; chk.setAttribute('role','switch'); chk.setAttribute('data-'+attr,'1');
    chk.onchange=()=>saveSwitch(key,chk.checked);
    box.append(chk,el('span','',label));
    return box;
  }
  function syncSwitch(label,value) {
    const input = label.firstChild;
    input.indeterminate = typeof value !== 'boolean'; input.checked = value === true;
    input.disabled = !!S.busy || input.indeterminate || S.stat?.memoryUiVersion !== 45;
    label.title = input.indeterminate ? t('状态未知，请刷新','Unknown. Refresh to retry.') : '';
  }
  function sweepSummary(last) {
    if (!last?.at) return t('还没有清理记录','No cleanup recorded');
    return stamp(last.at)+' · '+t('已清理 ','Removed ')+num(last.removed)+' · '+(last.recycled?t('空间未确认回收','Space not confirmed'):mb(last.bytes || 0))+(last.failed?' · '+t('失败 ','Failed ')+last.failed:'');
  }
  function renderTempSweep() {
    syncSwitch(ui.temp,S.tsw?.config?.tempSweep);
    ui.run.disabled = !!S.busy || !S.tsw?.config?.tempSweepDays || !!S.tsw.busy || S.stat?.memoryUiVersion !== 45;
    ui.tsMeta.textContent = !S.tsw ? t('清理状态未知，请刷新','Cleanup status unknown. Refresh to retry.') : S.tsw.busy ? t('正在清理…','Cleaning…') : sweepSummary(S.tsw.last);
  }
  function renderHeader() {
    if (!ui) return;
    const st=S.stat, sid=targetSid(), cur=session(), lock=!!S.busy || !st?.available || st.memoryUiVersion !== 45;
    const {advBox,detBox} = ui;
    advBox.hidden = !S.adv; detBox.hidden = !S.detail;
    ui.handoffBox.hidden=!S.handoffOpen;
    ui.exportBtn.setAttribute('aria-expanded',String(S.handoffOpen));
    ui.advBtn.setAttribute('aria-expanded',String(S.adv)); ui.detail.setAttribute('aria-expanded',String(S.detail));
    ui.refreshBtn.disabled=!!S.busy || !!pendingMeta;
    syncSwitch(ui.enabled,st?.enabled);
    ui.metrics.hidden=!st?.available;
    ui.big.hidden=!!st?.available;
    if (st?.available) {
      const live=st.factLive;
      [st.validMem,st.sessions,live].forEach((value,i)=>{
        const text=num(value);
        if (ui.counts[i].textContent!==text) ui.counts[i].textContent=text;
      });
      ui.metrics.setAttribute('aria-label',t('全库已记住 '+num(st.sessions)+' 个会话 · '+num(st.validMem)+' 条有效记忆','Library: '+num(st.sessions)+' sessions · '+num(st.validMem)+' memories'));
    } else {
      ui.big.textContent = !st ? (S.stale?t('索引状态未知','Index status unknown'):t('正在读取索引…','Reading index…')) : st.sqliteMissing ? t('后台缺少 SQLite 支持，请用支持 SQLite 的 Node.js 重新启动 WorkDaddy。','SQLite is missing. Restart WorkDaddy with a SQLite-capable Node.js runtime.') : t('本地记忆库无法打开，请检查后台服务','Cannot open local memory. Check the service.');
    }
    if (S.detail && (ui.detailStats!==st || ui.detailFacts!==S.fstat || !detBox.childElementCount)) {
      renderDetails(detBox,st);
      ui.detailStats=st; ui.detailFacts=S.fstat;
    }
    if (S.adv) {
      syncSwitch(ui.inj,S.inj?.config?.autoInject); syncSwitch(ui.fact,st?.factExtract); syncSwitch(ui.maintenance,st?.consolidate);
      const last=S.inj?.last;
      ui.injMeta.textContent=!S.inj?t('带入状态未知，请刷新','Recall unavailable. Refresh to retry.') : !last?.at?t('尚无带入记录','No recall recorded') : stamp(last.at)+' · '+(last.reason==='ok'?num(last.n)+t(' 条',' items')+' / '+num(last.chars)+t(' 字',' chars'):t('未带入：','Skipped: ')+(last.reason||'—'));
      ui.injBox.hidden=!S.injOpen; ui.showInj.setAttribute('aria-expanded',String(S.injOpen));
      if (S.injOpen) {
        const entries=(last?.items||[]).map(it=>note((it.other?t('其他会话','Other session'):t('本会话','This session'))+' · '+(it.time||'')+' · '+(it.head||'')));
        ui.injBox.replaceChildren(note([...(last?.ids||[]),...(last?.dropped?.length ? [t('已排除：','Excluded: ')+last.dropped.join(', ')]:[])].join(' · ')), ...entries);
        if (!entries.length) ui.injBox.append(note(t('没有可展示的内容','No content to display')));
      }
      renderTempSweep();
      ui.index.disabled=ui.rebuild.disabled=lock||!cur; ui.rebuildAll.disabled=ui.clear.disabled=lock||!S.list;
    }
    ui.sessionBar.hidden=S.mode==='manage';
    const actSid = S.list?.activeSid || '';
    var sub = String(actSid).slice(0,8);
    const bound = !!actSid && (S.list?.bind?.sid === actSid || readOpenSid() === actSid);
    const serviceSid = st?.active?.sid || '';
    const label = S.selSid ? t('指定会话','Selected') : bound ? t('跟随当前会话','Current session') : t('最近活动会话','Last active');
    const info = cur ? [cur.short,cur.indexed?num(cur.valid ?? cur.rows)+t(' 条有效记录',' records'):t('未索引','Not indexed'),cur.lag>0 && cur.indexed?t('待同步 ','Pending ')+mb(cur.lag):''].filter(Boolean).join(' · ') : sub;
    const mainTitle=titleOf(sid);
    if (S.adv) ui.indexTarget.textContent=t('会话索引 · ','Session index · ')+mainTitle;
    const subTitle=label+(info?' · '+info:'')+(serviceSid && sid!==serviceSid ? t(' · 后台会话 ',' · Service: ')+serviceSid.slice(0,8):'');
    if (ui.pick.childElementCount!==2 || !ui.pick.firstElementChild.classList.contains('ckm-trig-t')) ui.pick.replaceChildren(el('span','ckm-trig-t',mainTitle),el('span','ckm-trig-s',subTitle));
    else { if (ui.pick.firstElementChild.textContent!==mainTitle) ui.pick.firstElementChild.textContent=mainTitle; if (ui.pick.lastElementChild.textContent!==subTitle) ui.pick.lastElementChild.textContent=subTitle; }
    const nextTitle=mainTitle+'\n'+subTitle; if (ui.pick.title!==nextTitle) ui.pick.title=nextTitle;
    ui.trackBtn.textContent=cur?.followed?t('停止跟踪','Untrack'):t('跟踪','Track'); ui.trackBtn.disabled=lock||!cur;
    ui.trackBtn.title=cur?.followed?t('停止跟踪，保留已有索引','Stop tracking and keep the existing index'):t('跟踪并索引此会话','Track and index this session');
    ui.drop.disabled=lock||!cur?.indexed;
    ui.nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===S.mode)));
    ui.factTools.hidden=mode()!=='facts'; ui.searchTools.hidden=S.mode!=='search';
    const fm=S.fstat||{}, fmKnown=typeof fm.modelReady==='boolean', fmReady=fm.modelReady===true;
    if (ui.modelRow) {
      ui.modelRow.hidden=!fmKnown;
      if (fmKnown) {
        const nm=fm.modelName||'—', cnt=Number(fm.modelCount)||0;
        const txt=fmReady
          ? (cnt>1?t('提炼模型：'+nm+'（共 '+cnt+' 个候选）','Extraction model: '+nm+' ('+cnt+' candidates)'):t('提炼模型：'+nm,'Extraction model: '+nm))
          : t('未配置可用的提炼模型，立即提炼不可用','No extraction model configured; extraction is unavailable');
        if (ui.modelRowText.textContent!==txt) ui.modelRowText.textContent=txt;
        ui.modelRow.classList.toggle('off',!fmReady);
      }
    }
    if (ui.modelHint) ui.modelHint.hidden=!(fmKnown&&!fmReady)||mode()!=='facts';
    ui.extract.disabled=lock||!cur?.indexed; ui.filter.setAttribute('aria-pressed',String(S.fexp)); ui.deep.setAttribute('aria-pressed',String(S.deep));
    if (ui.fq.value!==S.fq) ui.fq.value=S.fq;
    if (ui.input.value!==S.q) ui.input.value=S.q;
    const err = [S.err,S.stale?t('状态或会话列表读取失败，请刷新重试。','Status or sessions unavailable. Refresh to retry.'):st && st.memoryUiVersion!==45?t('请重新启动记忆后台以启用新版操作。','Restart the memory service to enable changes.'):'' ].filter(Boolean).join(' ');
    ui.error.textContent=err; ui.error.hidden=!err;
    ui.msg.textContent=S.busy||S.note; ui.msg.hidden=!ui.msg.textContent;
    list.setAttribute('aria-busy',String(S.loading||!!S.busy));
    if (ui.writeLock!==lock) {
      list.querySelectorAll('[data-write]').forEach(b=>{ b.disabled=lock; });
      ui.writeLock=lock;
    }
  }
  function renderDetails(box,st) {
    box.replaceChildren(); if (!st?.available) return;
    const stats = [
      [t('本地占用','Storage'),st.dbBytes==null?'—':mb(st.dbBytes),t('记忆库文件大小','Memory database size')],
      [t('已索引会话','Indexed'),num(st.sessions)+' / '+num(st.onDisk),t('已收录 / 本地会话','Indexed / on disk')],
      [t('跟踪','Tracked'),st.followed,t('纳入跟踪队列','Sessions in queue')],
      [t('待补索引','Pending'),st.pending,t('尚待收录的会话','Waiting for indexing')],
      [t('有效记忆','Memories'),st.validMem,t('用户发言和回合结论','Messages and conclusions')],
      [t('用户发言','User'),st.userTalk,t('时间线中的记录','Timeline messages')],
      [t('过程记录','Intermediate'),st.procMem,t('含过程回复与工具输出','Steps and tool output')],
      [t('总记录','Records'),st.segments,t('索引中的记录','In the local index')],
      [t('重复合并','Duplicates'),st.folded,t('已折叠的重复记录','Collapsed records')],
      [t('忽略续跑','Skipped'),st.noise,t('自动续跑提示','Auto-continue prompts')],
      [t('提炼事实','Facts'),num(st.factLive)+' / '+num(st.factTotal),t('有效 / 全部','Live / total')],
      [t('检索命中','Retrieved'),num(st.hitRows)+' / '+num(st.hitTotal),t('记录 / 次数','Records / hits')],
      [t('回写失败','Write errors'),st.hitErrors,t('影响命中统计','Affects hit counters')]
    ];
    if (st.active) stats.push([t('后台会话','Service'),st.active.sid.slice(0,8),num(st.active.n)+t(' 条记录',' records')+' · '+st.active.sizeMB+' MB']);
    if (S.fstat) stats.push([t('今日新增','Added today'),S.fstat.today,t('全库事实','Library facts')],[t('模型调用','Model calls'),S.fstat.calls,t('累计提炼 ','Extracted: ')+num(S.fstat.got)]);
    for (const [key,value,hint] of stats) box.append(el('span','ckm-dk',key),el('strong','ckm-dv',value??'—'),el('span','ckm-dw',hint));
    if (S.fstat?.err) {
      const at = Number(S.fstat.errAt) || 0;
      const when = at ? new Date(at).toLocaleDateString() : '';
      const stale = at && (Date.now() - at) >= 7 * 86400000;
      const label = stale
        ? t('全库历史提炼错误' + (when ? '（' + when + '）' : '') + '：', 'Earlier library extraction error' + (when ? ' (' + when + ')' : '') + ': ')
        : t('全库最近提炼错误' + (when ? '（' + when + '）' : '') + '：', 'Last library extraction error' + (when ? ' (' + when + ')' : '') + ': ');
      box.append(note(label + S.fstat.err));
    }
  }
