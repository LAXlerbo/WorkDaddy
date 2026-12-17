  function runConsol(op) {
    const label=op==='ent'?t('补实体链接','Repair links'):t('恢复误判','Review expiry');
    const msg=op==='ent'?t('检查全库事实，补齐缺失的实体链接。','Repair missing entity links across the library.') : t('检查全库自动标记失效的事实并恢复误判项，不处理手动失效的记录。','Review the entire library and restore incorrectly expired facts. Manual expiry is excluded.');
    dialog(label,msg,label,()=>write(t('整理中…','Organizing…'),async()=>{
      const r=await api('consolidate',{ops:[op],force:true});
      if (!r[op] || r[op].error) throw Error(r[op]?.error || t('未确认整理结果','Result not confirmed'));
      return label+' · '+num(r[op].changed??r[op].revived??0);
    }),false);
  }
  function renderConsol() {
    list.append(row(button(t('返回事实','Back to facts'),()=>change('facts')),button(t('扫描候选','Scan again'),()=>reload())),
      note(t('为什么没有「一键自动合并」？相似的表述可能有相反含义。只扫描本会话，逐对确认后才会合并。','Similar wording can have opposite meanings. Only this session is scanned. Confirm each merge.')),
      note(t('已检查 ','Scanned ')+num(S.scanned)+t(' 条，候选 ',' facts · pairs ')+num(S.consCand?.length)));
    for (const c of S.consCand||[]) {
      const card=el('article','ckm-cons-card');
      const blocked=!!c.blockers?.length;
      const keep=c.a.id===c.keep?c.a:c.b, drop=keep===c.a?c.b:c.a;
      card.append(note(t('重合度 ','Overlap ')+Math.round(c.jac*100)+'%'));
      for (const f of [keep,drop]) card.append(row(el('span','ckm-fact-k',(blocked?'':f===keep?t('保留 ','Keep '):t('失效 ','Expire '))+'#'+f.id),el('span','ckm-cons-tx',f.text)));
      if (c.reasons?.length) card.append(note(c.reasons.join(' · ')));
      if (blocked) card.append(el('div','ckm-err',t('不可合并：','Blocked: ')+c.blockers.join(' · ')));
      else card.append(action(t('合并这两条','Merge pair'),()=>dialog(t('确认合并','Confirm merge'),t('保留：','Keep: ')+keep.text+'\n'+t('标为失效：','Expire: ')+drop.text,t('合并','Merge'),()=>write(t('合并中…','Merging…'),async()=>{
        const r=await api('consolidate-merge',{keep:keep.id,drop:drop.id,sid:c.sid,keepText:keep.text,dropText:drop.text});
        return t('已合并，保留 #','Merged. Kept #')+r.kept;
      }),false),'','merge'+keep.id+'-'+drop.id));
      list.append(card);
    }
    list.append(el('strong','ckm-section',t('全库维护与整理历史','Library maintenance & history')),
      row(action(t('补实体链接','Repair links'),()=>runConsol('ent')),action(t('检查误标失效','Review expiry'),()=>runConsol('revive'))));
    if (!S.consHist.length) list.append(note(t('暂无整理记录','No activity yet')));
    for (const it of S.consHist) {
      const open = S.consOpen===it.runId;
      const stats=[t('补实体 ','Links ')+it.ent,t('合并 ','Merges ')+it.merge,t('恢复 ','Restored ')+it.revive];
      const b=button(stamp(it.at)+' · '+stats.join(' / '),()=>{S.consOpen=open?'':it.runId;reload();},'ckm-history','hist'+it.runId);
      b.setAttribute('aria-expanded',String(open)); const line=row(b);
      if (it.open) line.append(action(t('回滚','Undo'),()=>dialog(t('回滚本次整理？','Undo this run?'),it.runId+'\n'+t('待回滚记录：','Pending changes: ')+num(it.open),t('回滚','Undo'),()=>write(t('正在回滚…','Undoing…'),async()=>{
        const r=await api('consolidate',{rollback: it.runId});
        if (r.errors?.length) throw Error(t('已回滚 ','Reverted ')+num(r.reverted)+' · '+r.errors.join('; '));
        return t('已回滚 ','Reverted ')+num(r.reverted);
      })),'','undo'+it.runId));
      else line.append(note(t('已回滚','Undone')));
      list.append(line);
      if (open) {
        if (!S.consDet.length) list.append(note(t('没有可显示的明细','No details available')));
        for (const d of S.consDet) list.append(note([d.op,'#'+d.factId,d.why,d.undone?t('已回滚','Undone'):''].filter(Boolean).join(' · ')));
      }
    }
  }
