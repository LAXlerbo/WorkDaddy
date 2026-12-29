  function render() {
    if (!ui || disposed) return;
    const focus = list.contains(document.activeElement) ? document.activeElement.dataset.key : '';
    const y = ui.scroll.scrollTop;
    ui.writeLock=undefined; // Newly rendered actions also need the current lock.
    list.dataset.view=mode();
    list.replaceChildren();
    if (S.loading) list.append(note(t('读取中…','Loading…')));
    else if (S.viewError) list.append(row(el('span','ckm-err',S.viewError),button(t('重试','Retry'),()=>reload())));
    else if (S.mode === 'manage') renderMgr();
    else if (!validSid(targetSid())) list.append(empty(t('请选择会话后查看记忆。','Select a session to view its memory.')));
    else if (S.stat && !S.stat.available) list.append(button(t('重新读取','Retry'),()=>refresh()));
    else if (S.mode === 'search' && !S.ready) list.append(note(t('输入关键词，按回车查找原话。','Enter keywords and press Return to search.')));
    else if (!S.ready) list.append(note(t('等待读取会话…','Waiting for session…')));
    else if (S.mode === 'facts' && S.fcons) renderConsol();
    else if (S.mode === 'facts' && S.fent) renderEnts();
    else if (S.mode === 'facts') renderFacts();
    else renderMessages();
    renderHeader();
    if (focus) Array.from(list.querySelectorAll('[data-key]')).find(b=>b.dataset.key===focus)?.focus({preventScroll:true});
    ui.scroll.scrollTop = y;
  }
  function action(label,fn,cls,key) {
    const b=button(label,fn,cls,key); b.dataset.write='1'; return b;
  }
  function kindLabel(k) {
    const names={order:['订单','Order'],money:['金额','Amount'],shipment:['船期','Shipping'],party:['客户','Client'],tech:['技术','Technical'],decision:['决定','Decision'],contact:['联系人','Contact']};
    return Object.hasOwn(names,k)?t(...names[k]):t('其他','Other');
  }
  // Ranked matches need not be contiguous. Only mark an actual literal occurrence.
  function readingText(cls,text,query) {
    const node=el('div',cls), source=String(text??''), word=query.trim();
    const at=word ? source.indexOf(word) : -1;
    if (at<0) node.textContent=source;
    else node.append(source.slice(0,at),el('mark','ckm-match',word),source.slice(at+word.length));
    return node;
  }
  function factCard(f,editable=true) {
    const card=el('article','ckm-fact'+(f.expired?' off':''));
    const head=row(el('span','ckm-fact-k k-'+f.kind,kindLabel(f.kind)),note(stamp(f.validFrom||f.createdAt)));
    if (f.expired) head.append(el('span','ckm-bad',t('已失效','Expired')+' · '+stamp(f.validTo)));
    if (f.exact) head.append(note(t('精确匹配','Exact match')));
    if (f.hits) head.append(el('span','ckm-hitn',t('命中 ','Used ')+num(f.hits)+t(' 次',' times')));
    card.append(head,readingText('ckm-fact-text',f.text,editable?S.fq:''));
    if (editable) {
      const bar=row(); bar.classList.add('ckm-fact-foot');
      if (f.srcSegId) bar.append(button(t('看原话','View source'),()=>showSource(f),'ckm-fact-src','src'+f.id));
      else bar.append(note(t('暂无关联原话','No linked message')));
      bar.append(el('span','ckm-grow'),action(f.expired?t('恢复','Restore'):t('标为失效','Expire'),()=>markFact(f,f.expired?'restore':'expire'),'','mark'+f.id),action(t('删除','Delete'),()=>markFact(f,'delete'),'danger','del'+f.id));
      card.append(bar);
    }
    return card;
  }
  function renderFacts() {
    const n=S.facts.length;
    const cap=S.fq.trim()?30:200;
    const summary=note((S.fq.trim()?t('本会话匹配 ','Matches in this session: '):t('本会话事实 ','Session facts: '))+num(n)+(n===cap?t('（已达显示上限）',' (limit reached)'):''));
    summary.classList.add('ckm-result-heading'); list.append(summary);
    if (!n) {
      const tip=S.fq ? t('没有匹配的事实。试试其他关键词或包含已失效的事实。','No match. Try other words or include expired facts.') : !session()?.indexed ? t('这条会话还没有索引。先索引对话，再提炼事实。','Index the conversation before extracting facts.') : t('这里会显示从对话中提炼的结论。可立即提炼，或在设置中开启自动提炼。','Extract facts now or enable auto-extraction in Settings.');
      list.append(empty(tip));
      if (S.fq) list.append(button(t('清除搜索','Clear search'),()=>{ S.fq=''; resetView(); reload(); ui.fq.focus(); }));
      else if (session() && !session().indexed) list.append(action(t('索引本会话','Index session'),actIndex));
    }
    S.facts.forEach(f=>list.append(factCard(f)));
  }
  function roleName(role) { return role==='user'?t('你','You'):role==='assistant'?t('助手','Assistant'):role==='tool'?t('工具','Tool'):t('记录','Message'); }
  function renderMessages() {
    const searching=S.mode==='search', timeline=S.mode==='timeline';
    const rows=searching?S.hits:S.items;
    if (timeline) list.append(note(t('共 ' + num(S.tlTotal)+' 条发言 · 显示最近 '+rows.length+' 条',num(S.tlTotal)+' messages · latest '+rows.length)));
    else if (!searching) list.append(note(t('最近 6 小时 · 最多 40 条有效记录','Last 6 hours · up to 40 messages')));
    if (searching && rows.length) {
      const via={AND:t('全部关键词','All keywords'),OR:t('部分关键词，按相关度排序','Partial match, ranked'),LIKE:t('字面匹配','Literal match')};
      list.append(note((via[S.via]||S.via||t('匹配','Matches'))+' · '+rows.length+' / '+t('最多 12 条','up to 12')));
    }
    if (!rows.length) {
      let tip=timeline?t('没有可显示的用户发言','No user messages'):t('最近 6 小时没有记录，可切换到时间线。','No recent activity. Try Timeline.');
      if (searching) {
        tip=S.miss && S.miss.length ? t('未出现这些关键词：','Terms not found: ')+S.miss.join(', ') : t('未找到匹配的原话','No matching messages');
        if (!S.deep) tip+=t('。可尝试包含过程记录。','. Try including tool output.');
      }
      list.append(empty(S.resultNote || tip)); return;
    }
    for (const r of rows) {
      const card=el('article','ckm-hit');
      const head=row(el('span','ckm-fact-k',roleName(timeline?'user':r.role)),note([r.time,r.tool,r.seq!=null?'#'+r.seq:''].filter(Boolean).join(' · ')));
      if (r.dup>1) head.append(el('span','ckm-dup','×'+r.dup));
      if (searching && r.lastHit!==undefined) head.append(el('span','ckm-hitn',r.lastHit?t('上次命中 ','Last hit ')+stamp(r.lastHit):t('首次命中','First hit')));
      const text=String(r.text||''), query=searching?S.q:'';
      const message=readingText('ckm-text',text.slice(0,600),query);
      card.append(head,message);
      if (text.length>600) {
        const more=button(t('展开全文','Show full message'),()=>{ message.replaceWith(readingText('ckm-text',text,query)); more.remove(); }); card.append(more);
      }
      for (const c of r.context||[]) if (!c.self) card.append(note(roleName(c.role)+' · '+(c.time||'')+'　'+c.text));
      list.append(card);
    }
  }
  function renderMgr() {
    const arr=S.sessions.filter(x=>x.indexed).sort((a,b)=>b.valid-a.valid);
    const ids=arr.map(x=>x.sid), selected=ids.filter(id=>S.picked.has(id));
    const n=selected.length;
    list.append(note(t('管理原文索引 · '+arr.length+' 个会话','Transcript indexes · '+arr.length+' sessions')));
    if (!arr.length) {list.append(empty(S.list?t('暂无已收录的会话','No indexed sessions'):t('请刷新会话列表','Refresh the session list'))); return;}
    const all=button(n===ids.length?t('取消全选','Deselect all'):t('全选','Select all'),()=>{S.picked=new Set(n===ids.length?[]:ids);render();},'','all');
    const remove=button(t('删除选中','Remove selected')+' ('+n+')',()=>dropMany(selected),'danger','selected');
    remove.disabled=!n||!!S.busy||!S.stat?.available||S.stat.memoryUiVersion!==45;
    if (n) remove.dataset.write='1';
    const batch=row(all,remove,el('span','ckm-grow'),action(t('删除列表全部','Remove all listed'),()=>dropMany(ids),'danger','dropall'));
    batch.classList.add('ckm-batch'); list.append(batch);
    for (const item of arr) {
      const check=el('input'); check.type='checkbox'; check.className='ckm-mgr-cb'; check.checked=S.picked.has(item.sid); check.dataset.key='pick'+item.sid;
      check.onchange=()=>{if(check.checked) S.picked.add(item.sid); else S.picked.delete(item.sid); render();};
      const label=el('label','ckm-mgr-label');
      const main=el('span','ckm-grow');
      main.append(el('span','ckm-mgr-title',item.title || item.sid.slice(0,8)));
      main.append(note([item.short,item.sizeMB+' MB',num(item.valid)+t(' 条有效',' memories'),item.active?t('当前','Current'):'',item.followed?t('跟踪中','Tracked'):''].filter(Boolean).join(' · ')));
      label.append(check,main);
      const line=row(label,button(t('查看','View'),()=>pickSession(item.sid)),action(t('删除','Remove'),()=>dropMany([item.sid]),'danger','drop'+item.sid));
      line.classList.add('ckm-mgr-row'); list.append(line);
    }
  }
  function renderEnts() {
    list.append(row(button(t('返回事实','Back to facts'),()=>change('facts')),note(t('按实体 · ','Entities · ')+S.ents.length)));
    if (!S.ents.length) list.append(empty(t('本会话的事实中还没有可检索的编号、文件名或版本号。','No identifiers, files or versions in this session yet.')));
    for (const it of S.ents) {
      const on=it.norm===S.entPick;
      const b=button('',()=>{ S.entPick=on?'':it.norm; reload(); },'ckm-ent','ent'+it.norm);
      b.append(el('span','ckm-ent-t',it.ent),el('span','ckm-hitn',num(it.n))); b.setAttribute('aria-expanded',String(on)); list.append(b);
      if (!on) continue;
      if (!S.entFacts.length) list.append(note(t('当前筛选下没有关联事实','No linked facts in this filter')));
      S.entFacts.forEach(f=>list.append(factCard(f,false)));
    }
  }
