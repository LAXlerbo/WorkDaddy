  function closeLayer(restore=true) { if (layerClose) layerClose(restore); }
  function dialog(title, text, label, action, danger=true) {
    if (!visible() || layerClose || S.busy) return;
    const host = panel.__memoryHost;
    if (!host) { S.err = t('请刷新面板后重试','Refresh the panel and retry'); renderHeader(); return; }
    const mask = el('div','wbs-modal-mask ckm-dialog');
    mask.setAttribute('data-wbs-i18n-skip','');
    const box = el('div','wbs-modal'); box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true'); box.setAttribute('aria-label',title);
    const body = el('div','wbs-modal-body'); body.tabIndex = 0;
    body.append(el('div','wd-decision-target',text));
    const actions = el('div','wbs-modal-actions');
    const cancel = button(action ? t('取消','Cancel') : t('关闭','Close'), () => closeLayer(), 'wbs-modal-btn');
    actions.append(cancel);
    if (action) actions.append(button(label, () => { if (layerClose !== close) return; closeLayer(); action(); }, 'wbs-modal-btn wbs-modal-ok'));
    box.append(el('div','wbs-modal-title',title),body,actions); mask.append(box); panel.append(mask);
    host.tone(mask,danger);
    const release = host.layer(mask,cancel,() => closeLayer());
    function close(restore) { layerClose = null; ++sourceVersion; mask.remove(); release(restore); }
    layerClose = close;
    mask.onclick = e => { if (e.target === mask) closeLayer(); };
    return body;
  }
  async function showSource(f) {
    const body = dialog(t('关联原话','Linked message'),f.text,null,null,false);
    if (!body) return;
    body.append(note(t('以下是提炼时匹配的消息，供核对。','The message matched during extraction is shown for review.')));
    const slot = note(t('正在读取…','Loading…')); body.append(slot);
    const id = ++sourceVersion;
    try {
      const r = await api('fact-source?'+new URLSearchParams({id:f.id, sid:f.sid, seg:f.srcSegId}));
      if (sourceVersion !== id) return;
      const s = r.item;
      if (!s || s.sid !== f.sid || s.id !== f.srcSegId) { slot.textContent = t('关联记录已不可用，未用相似内容替代。','The linked message is no longer available.'); return; }
      slot.textContent = roleName(s.role)+' · '+s.time+' · #'+s.seq;
      body.append(el('div','ckm-text',s.text));
    } catch (e) { if (sourceVersion === id) slot.textContent = t('读取失败：','Could not load: ')+e.message; }
  }
  // Keep writes serialized across view changes. An old completion may refresh data,
  // but must never select another session, replace the query or close a newer layer.
  async function write(name, task) {
    if (!visible() || S.busy || layerClose) return;
    if (S.stat?.memoryUiVersion !== 45) { S.err=t('后台状态未确认，请刷新后重试。','Service not verified. Refresh and retry.'); renderHeader(); return; }
    const start = scope(), owner = paneEl;
    S.busy = name; S.err = ''; S.note = ''; invalidateMeta(); renderHeader();
    let message = '', error = '';
    try { message = await task(); }
    catch (e) { error = e.message; }
    finally {
      if (!disposed) {
        S.busy = '';
        if (active) {
          if (start === scope() && owner === paneEl) { S.err = error; S.note = message || ''; }
          renderHeader(); await refresh();
        }
      }
    }
  }
  function saveSwitch(key,value) {
    return write(t('正在保存…','Saving…'),async () => {
      const r = await api(key === 'tempSweep' ? 'tempsweep' : 'config',{[key]:value});
      if (r.config?.[key] !== value) throw Error(t('未确认保存，请刷新核对','Save not confirmed. Refresh to verify.'));
      if (r.warning) throw Error(t('设置已保存，但自动带入未就绪：','Saved, but recall is not ready: ')+r.warning);
      return t('已保存','Saved');
    });
  }
  function toggleFollow() {
    const sid = targetSid(), on = !session()?.followed;
    if (!validSid(sid) || !session()) return;
    return write(t('正在更新跟踪…','Updating tracking…'), async () => {
      const r = await api('follow',{sid,on});
      if (array(r.followed).includes(sid) !== on) throw Error(t('跟踪未生效','Tracking did not change'));
      if (!on) return t('已停止跟踪，已有索引保留','Tracking stopped. Index retained.');
      try { const j = await api('index',{sid}); return t('已跟踪，新增记录：','Tracking on. Records added: ')+num(j.added); }
      catch (e) { throw Error(t('跟踪已保存，索引失败：','Tracking saved. Index failed: ')+e.message); }
    });
  }
  function followMany(sids) {
    if (!sids.length) return;
    dialog(t('批量跟踪会话','Track sessions'),sids.map(titleOf).join('\n'),t('跟踪','Track'),()=>write(t('正在更新…','Updating…'),async()=>{
      const r = await api('follow',{sids,on:true});
      return t('新增跟踪：','Newly tracked: ')+num(r.changed);
    }),false);
  }
  function markFact(f,action) {
    const run = () => write(t('正在更新事实…','Updating fact…'), async () => {
      const j = await api('fact-mark',{id:f.id,sid:f.sid,action,expectedText:f.text});
      if (!j.changed) throw Error(t('记录已发生变化，请核对最新列表','Record changed. Review the latest list.'));
      return action === 'delete' ? t('事实已删除','Fact deleted') : action === 'expire' ? t('已标失效，可在“含失效”中恢复','Expired. Use Include expired to restore.') : t('已恢复','Restored');
    });
    if (action !== 'delete') return run();
    dialog(t('永久删除这条事实？','Delete this fact permanently?'),titleOf(f.sid)+'\n'+f.text+'\n\n'+t('聊天原文保留。删除后无法通过“恢复”找回。','The transcript stays. This cannot be undone.'),t('删除事实','Delete fact'),run);
  }
  function dropMany(sids) {
    const ids = [...new Set(sids)].filter(s => session(s)?.indexed);
    if (!ids.length) return;
    dialog(t('删除会话索引','Delete session indexes')+' · '+ids.length,
      t('移除以下会话的原文索引并停止跟踪，保留聊天原文和已提炼事实。之后可能自动重新收录。','Removes indexes and stops tracking. Transcripts and facts stay. Auto-indexing may add them again.')+'\n\n'+ids.map(id=>titleOf(id)+' · '+id.slice(0,8)).join('\n'),
      t('删除索引','Delete indexes'),()=>write(t('正在删除索引…','Removing indexes…'),async()=>{
        const j = await api('dropMany',{sids:ids});
        const done = array(j.sids);
        if (!disposed) done.forEach(id => S.picked.delete(id));
        if (j.warning) throw Error(t('索引已处理，但停止跟踪未保存，请刷新核对。','Indexes processed, but tracking changes were not saved. Refresh to verify.'));
        if (done.length !== ids.length) throw Error(t('已删除索引：','Indexes removed: ')+done.length+'/'+ids.length+t('，其余未确认，请核对。','. Check remaining items.'));
        return t('已删除索引：','Indexes removed: ')+done.length+t(' 个会话，记录数：',' sessions. Records: ')+num(j.removed);
      }));
  }
  function extractNow() {
    const sid = targetSid();
    if (!validSid(sid)) return;
    if (S.fstat && S.fstat.modelReady === false) {
      S.err = t('未配置可用的提炼模型：请先到「词元」页配置自定义模型。','No extraction model configured. Set up a custom model in Tokens first.');
      renderHeader(); return;
    }
    dialog(t('提炼会话事实','Extract facts'),titleOf(sid)+'\n'+t('将未处理的对话片段发送给已配置的模型，可能消耗模型额度。','Sends pending messages to the configured model and may use credits.'),t('立即提炼','Extract'),()=>write(t('正在提炼…','Extracting…'),async()=>{
      const j = await api('fact-extract',{sid});
      if (j.sid !== sid) throw Error(t('无法核对提炼目标','Could not verify the session'));
      if (j.why === 'nothing-new') return t('没有新增对话可提炼','No new dialogue to extract');
      if (j.why === 'too-few') return t('对话还不完整，下一轮后再试','Not enough dialogue yet. Try after the next turn.');
      if (j.why === 'no-endpoint' || j.ok === false) throw Error(j.error || t('提炼失败：','Extraction failed: ')+(j.why || t('未知原因','unknown')));
      return t('新增事实：','Facts added: ')+num(j.added)+(j.why ? ' · '+j.why : '');
    }),false);
  }
  function actIndex() {
    const sid = targetSid(); if (!validSid(sid)) return;
    return write(t('正在索引…','Indexing…'),async()=>{
      const j = await api('index',{sid});
      if (j.sid !== sid) throw Error(t('索引会话不一致','Session mismatch'));
      return t('新增记录：','Records added: ')+num(j.added);
    });
  }
  function maintain(all,clear=false) {
    const sid = targetSid(); if (!all && !validSid(sid)) return;
    const label = clear ? t('清空全部索引','Clear all indexes') : all ? t('重建全库索引','Rebuild library') : t('重建本会话','Rebuild session');
    const impact = clear ? t('所有会话的原文索引都会移除，跟踪设置不变。','Removes every transcript index. Tracking stays enabled where configured.') : all ? t('只重建当前和已跟踪会话，其他会话的索引将被移除。','Only current and tracked sessions are rebuilt. Other indexes will be removed.') : titleOf(sid);
    dialog(label,impact+'\n'+t('聊天原文和已提炼事实保留。部分原话链接可能失效。','Transcripts and facts stay. Some source links may become unavailable.'),label,()=>write(t('正在处理…','Processing…'),async()=>{
      const r = await api(clear?'clear':'rebuild',all?{}:{sid});
      return clear ? t('索引已清空','Indexes cleared') : t('重建完成，记录数：','Rebuilt. Records: ')+num(r.total);
    }));
  }
  function sweep() {
    const days = S.tsw?.config.tempSweepDays;
    if (!days || S.tsw.busy) return;
    if (!S.tsw.config.tempSweep) {
      dialog(t('临时清理已关闭','Cleanup is off'),t('当前设置不会清理临时目录。开启自动清理后才能立即清理。','No folders will be removed. Enable automatic cleanup to use Clean now.'),null,null,false);
      return;
    }
    dialog(t('清理过期临时目录？','Clean old temporary folders?'),t('仅处理客户端临时目录中符合条件的浏览器配置目录。不可撤销。保留天数：','Only eligible browser profiles under client temp folders. Cannot be undone. Retention days: ')+days,t('立即清理','Clean now'),()=>write(t('正在清理…','Cleaning…'),async()=>{
      const j = await api('tempsweep',{run:true});
      if (j.busy || j.last?.skipped==='busy') return t('后台正在清理','Cleanup is already running');
      if (j.last?.skipped==='off') throw Error(t('清理已关闭，本次未执行。','Cleanup is disabled. Nothing was removed.'));
      if (j.last?.skipped) throw Error(t('未找到可清理的临时目录。','No eligible temporary directory found.'));
      return sweepSummary(j.last);
    }));
  }
