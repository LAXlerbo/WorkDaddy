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
    const detail = button(t('详情','Details'),()=>{ S.detail=!S.detail; S.adv=false; renderHeader(); });
    detail.dataset.detail='1';
    const advBtn = button(t('设置','Settings'),()=>{ S.adv=!S.adv; S.detail=false; renderHeader(); });
    advBtn.dataset.adv='1';
    const refreshBtn = button(t('刷新','Refresh'),()=>{S.err=''; S.note=''; refresh();},'ckm-refresh');
    const enabled = setting('enabled',t('自动索引','Auto-index'),'enabled');
    const detBox = el('div','ckm-detail'); detBox.hidden = true; detBox.dataset.detailBox='1';
    stat.append(row(enabled,el('span','ckm-grow'),refreshBtn,detail,advBtn),big,detBox);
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
    handoffBox.append(el('div','ckm-handoff-t',t('交接导出','Handoff export')),
      note(t('一次性导出工作上下文，不写入记忆、不自动关联；生成后需手动复制到新会话。','One-time export of working context. Not stored in memory and not linked automatically; copy manually into a new conversation.')),
      row(el('span','ckm-grow'),handoff));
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
    advBox.append(note(t('自动索引只控制新对话的收录。以下开关独立生效。','Auto-index controls new messages only. The following settings are independent.')),
      row(inj,showInj),injMeta,injBox,row(inherit),row(fact,toFacts),note(t('提炼会将对话片段发送给模型，可能消耗额度。','Extraction sends excerpts to the model and may use credits.')),
      row(maintenance),note(t('按已有规则定期整理全库事实，可在“整理”中查看历史。','Runs library maintenance using your existing rules. See Organize for history.')),
      row(temp,run),tsMeta,row(index,rebuild,rebuildAll,clear));
    const pick = button('',togglePop,'ckm-trig ckm-pick'); pick.setAttribute('aria-haspopup','dialog'); pick.setAttribute('aria-expanded','false');
    const trackBtn = button('',toggleFollow,'ckm-track');
    const drop = button(t('移除索引','Remove index'),()=>dropMany([targetSid()]),'ckm-drop danger');
    const sessionBar = row(pick,trackBtn,drop); sessionBar.classList.add('ckm-srow');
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
    input.onkeydown = e=>{ if (e.key==='Enter' && !e.isComposing) doSearch(input.value); };
    input.oninput=()=>{ if (input.value !== S.q) { resetView(); S.q=input.value; render(); } };
    const deep = button(t('含过程记录','Include tool output'),()=>{ S.deep=!S.deep; doSearch(input.value); }); deep.dataset.deep='1';
    const searchTools=row(input,deep,button(t('搜索','Search'),()=>doSearch(input.value),'pri')); searchTools.classList.add('ckm-bar');
    const msg = el('div','ckm-msg'); msg.setAttribute('role','status');
    const error = el('div','ckm-err'); error.setAttribute('role','alert');
    list = el('div','ckm-list');
    scroll.append(stat,advBox,handoffBox,sessionBar,nav,factTools,searchTools,msg,error,list);
    ui={scroll,stat,big,detail,detBox,advBox,handoffBox,advBtn,refreshBtn,enabled,inj,injMeta,showInj,injBox,fact,maintenance,temp,tsMeta,run,index,rebuild,rebuildAll,clear,pick,sessionBar,trackBtn,drop,nav,fq,filter,factTools,extract,input,deep,searchTools,msg,error};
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
    ui.advBtn.setAttribute('aria-expanded',String(S.adv)); ui.detail.setAttribute('aria-expanded',String(S.detail));
    ui.refreshBtn.disabled=!!S.busy || !!pendingMeta;
    syncSwitch(ui.enabled,st?.enabled);
    ui.big.textContent = !st ? (S.stale?t('索引状态未知','Index status unknown'):t('正在读取索引…','Reading index…')) : !st.available ? (st.sqliteMissing ? t('后台缺少 SQLite 支持，请用支持 SQLite 的 Node.js 重新启动 WorkDaddy。','SQLite is missing. Restart WorkDaddy with a SQLite-capable Node.js runtime.') : t('本地记忆库无法打开，请检查后台服务','Cannot open local memory. Check the service.')) :
      t('全库已记住 '+num(st.sessions)+' 个会话 · '+num(st.validMem)+' 条有效记忆','Library: '+num(st.sessions)+' sessions · '+num(st.validMem)+' memories')+' · '+mb(st.dbBytes||0);
    if (S.detail) renderDetails(detBox,st);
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
    const main=el('span','ckm-trig-t',titleOf(sid)); main.title=main.textContent;
    ui.pick.replaceChildren(main,el('span','ckm-trig-s',label+(info?' · '+info:'')+(serviceSid && sid!==serviceSid ? t(' · 后台会话 ',' · Service: ')+serviceSid.slice(0,8):'')));
    ui.pick.title=[main.textContent,ui.pick.lastChild.textContent].join('\n');
    ui.trackBtn.textContent=cur?.followed?t('停止跟踪','Untrack'):t('跟踪','Track'); ui.trackBtn.disabled=lock||!cur;
    ui.drop.disabled=lock||!cur?.indexed;
    ui.nav.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===S.mode)));
    ui.factTools.hidden=mode()!=='facts'; ui.searchTools.hidden=S.mode!=='search';
    ui.extract.disabled=lock||!cur?.indexed; ui.filter.setAttribute('aria-pressed',String(S.fexp)); ui.deep.setAttribute('aria-pressed',String(S.deep));
    if (ui.fq.value!==S.fq) ui.fq.value=S.fq;
    if (ui.input.value!==S.q) ui.input.value=S.q;
    const err = [S.err,S.stale?t('状态或会话列表读取失败，请刷新重试。','Status or sessions unavailable. Refresh to retry.'):st && st.memoryUiVersion!==45?t('请重新启动记忆后台以启用新版操作。','Restart the memory service to enable changes.'):'' ].filter(Boolean).join(' ');
    ui.error.textContent=err; ui.error.hidden=!err;
    ui.msg.textContent=S.busy||S.note; ui.msg.hidden=!ui.msg.textContent;
    list.setAttribute('aria-busy',String(S.loading||!!S.busy));
    list.querySelectorAll('[data-write]').forEach(b=>{ b.disabled=lock; });
  }
  function renderDetails(box,st) {
    box.replaceChildren(); if (!st?.available) return;
    const stats = [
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
    if (S.fstat?.err) box.append(note(t('全库最近提炼错误：','Last library extraction error: ')+S.fstat.err));
  }
