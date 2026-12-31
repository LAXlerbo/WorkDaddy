'use strict';
// Optional: NODE_PATH must include jsdom. Use the real renderer, API handlers and a private temporary SQLite fixture.
const {JSDOM,VirtualConsole}=require('jsdom');
const {fixture,A,B}=require('./test-memory-workflows');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../scripts',f),'utf8');
const caps=require('../scripts/profiles').getProfile('workbuddy-cn').capabilities;
const bundle=f=>read(f).replaceAll('__WBS_API__','https://panel.invalid').replaceAll('__WBS_CAPS__',JSON.stringify(caps)).replaceAll('__WBS_DIAGNOSTICS_ENABLED__','false').replaceAll('__WBS_PLATFORM__','"darwin"').replaceAll('__WBS_PROFILE__','workbuddy-cn');
async function setup(){
  const errors=[],calls=[],vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(e.message));
  const {window:w}=new JSDOM('<!doctype html><html><head></head><body></body></html>',{url:'https://panel.invalid/',pretendToBeVisual:true,runScripts:'outside-only',virtualConsole:vc});
  const $=s=>w.document.querySelector(s),$$=s=>Array.from(w.document.querySelectorAll(s));
  const tick=()=>new Promise(r=>setImmediate(r));
  async function wait(fn){const end=Date.now()+3000;while(!fn()&&Date.now()<end)await tick();assert.ok(fn(),fn+' '+errors.join(';')+' '+$('.ckm-list')?.textContent.slice(0,160));}
  const fx=fixture();
  const mock={};
  w.fetch=async(url,opts={})=>{
    const u=new URL(url,w.location.href),route=u.pathname.split('/api/ck-memory/')[1];
    let data={ok:true,items:[],accounts:[],tasks:[],sessions:[],runs:[]};
    if(route){
      const body=opts.body?JSON.parse(opts.body):undefined;calls.push({route,body,q:u.searchParams});
      const real=()=>fx.request(route+u.search,body);
      data=await (mock[route]?mock[route](real,u):real());
    }
    return {ok:data.status==null||data.status<400,status:data.status||200,json:async()=>data,text:async()=>JSON.stringify(data)};
  };
  w.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
  w.ResizeObserver=class {observe(){} disconnect(){} unobserve(){}};
  w.__wbsPanelOpen=true;w.localStorage.setItem('workdaddy.ui.language','zh');
  for(const f of ['toast-runtime.js','workbuddy-compat.js','inject.js','ck-memory-ui.js'])w.eval(bundle(f));
  await wait(()=>$('#ckm-tab')&&$('.wbs-panel.show'));
  const key=(node,key)=>node.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
  const click=selector=>{const node=$(selector);assert.ok(node&&!node.disabled,selector);node.focus();node.click();};
  const button=text=>{const b=$$('#ckm-pane button').find(n=>n.textContent===text&&!n.closest('[hidden]'));assert.ok(b&&!b.disabled,text);b.focus();b.click();};
  click('#ckm-tab');await wait(()=>$('.ckm-fact-text'));
  return {w,$,$$,fx,mock,errors,calls,tick,wait,key,click,button,close:async()=>{w.__ckm.teardown();w.__wbsWidget.destroy();await new Promise(r=>w.requestAnimationFrame(r));await tick();w.close();fx.ck.stopAll();assert.deepEqual(errors,[]);}};
}
module.exports={setup};
async function main(){
  const {w,$,$$,fx,mock,errors,calls,tick,wait,key,click,button,close}=await setup();
  const state=()=>w.__ckmState, facts=()=>$('.ckm-list').textContent;
  const esc=()=>key(w.document.activeElement,'Escape');
  const ready=()=>state().ready&&!state().busy&&!state().loading&&!$('.ckm-refresh').disabled;
  try {
    assert.equal(calls.find(c=>c.route==='mounted')?.body.revision,'45');
    assert.equal($('#ckm-tab').getAttribute('aria-selected'),'true');assert.equal($$('.wbs-tab.active').length,1);
    assert.match(facts(),/森林绿/);assert.doesNotMatch(facts(),/紫罗兰/);
    assert.ok($('.ckm-model-hint').hidden);
    assert.match($('[data-fact-model]').textContent,/提炼模型：/);
    assert.equal(calls.find(c=>c.route==='facts').q.get('sid'),A);
    const counts=$$('.ckm-metric strong');
    assert.deepEqual(counts.map(n=>n.textContent),[state().stat.validMem,state().stat.sessions,state().stat.factLive].map(v=>v.toLocaleString()));
    assert.ok($('.ckm-book svg') && $('.ckm-handoff').hidden && $('.ckm-adv .ckm-drop') && !$('.ckm-srow .ckm-drop'));
    const beforeTools=calls.length;
    click('[data-handoff-toggle]');assert.ok(!$('.ckm-handoff').hidden && $('.ckm-handoff [data-mem-handoff]'));
    assert.match($('.ckm-handoff').textContent,/不写入记忆、不自动关联/);
    click('#ckm-pane [data-detail]');assert.ok($('.ckm-handoff').hidden && !$('.ckm-detail').hidden);
    assert.match($('.ckm-detail').textContent,/本地占用/);
    click('#ckm-pane [data-adv]');assert.ok($('.ckm-detail').hidden && !$('.ckm-adv').hidden);
    assert.ok($('.ckm-index-target').textContent.includes($('.ckm-trig-t').textContent));
    click('.ckm-drop');assert.ok($('.ckm-dialog.wd-destructive'));esc();click('#ckm-pane [data-adv]');
    assert.equal(calls.length,beforeTools);
    let releaseSweep;
    mock.tempsweep=real=>new Promise(resolve=>{releaseSweep=()=>resolve(real());});
    const fast=w.__ckm.status();await wait(()=>ready()&&state().tsw===null);assert.match(facts(),/森林绿/);
    releaseSweep();delete mock.tempsweep;await fast;await wait(()=>state().tsw);
    click('.ckm-fact-src');await wait(()=>$('.ckm-dialog .ckm-text'));assert.equal($('.ckm-dialog .ckm-text').textContent,fx.a[1]);
    assert.ok($('.wbs-body').hasAttribute('inert'));esc();assert.equal(w.document.activeElement,$('.ckm-fact-src'));assert.ok(!$('.wbs-body').hasAttribute('inert'));
    mock['fact-source']=()=>({ok:true,item:null});click('.ckm-fact-src');await wait(()=>$('.ckm-dialog').textContent.includes('已不可用'));esc();delete mock['fact-source'];
    click('.ckm-fact-foot .danger');assert.ok($('.ckm-dialog.wd-destructive'));esc();assert.ok(!calls.some(c=>c.route==='fact-mark'));
    click('.ckm-pick');const q=$('.ckm-pop-q');q.dispatchEvent(new w.Event('pointerdown',{bubbles:true}));assert.ok($('.ckm-pop'));
    q.value='验收';q.dispatchEvent(new w.Event('input'));key(q,'ArrowDown');assert.equal(w.document.activeElement.dataset.sid,B);w.document.activeElement.click();
    await wait(()=>facts().includes('紫罗兰'));assert.doesNotMatch(facts(),/森林绿/);
    let unlock;mock.facts=async(real,u)=>{const v=await real();if(u.searchParams.get('sid')===A)await new Promise(r=>{unlock=r;});return v;};
    const slow=w.__ckm.pick(A);await wait(()=>unlock);await w.__ckm.pick(B);unlock();await slow;delete mock.facts;
    assert.match(facts(),/紫罗兰/);assert.doesNotMatch(facts(),/森林绿/);
    await w.__ckm.pick('');const fq=$('.ckm-fact-q');fq.focus();fq.value='森林绿';fq.dispatchEvent(new w.InputEvent('input',{isComposing:true}));
    const count=calls.length;key(fq,'Enter');await wait(()=>ready()&&facts().includes('森林绿'));assert.ok(calls.length>count);assert.equal(w.document.activeElement,fq);
    assert.equal($('.ckm-fact-text .ckm-match').textContent,'森林绿');
    assert.equal($('.ckm-metric strong'),counts[0]);
    await w.__ckm.pick(A);click('[data-mode="search"]');const search=$('.ckm-input');
    const searchStart=calls.length;click('#ckm-pane [data-deep]');key(search,'Enter');
    assert.equal(state().mode,'search');assert.equal(calls.length,searchStart);assert.equal(w.document.activeElement,search);
    click('#ckm-pane [data-deep]');search.value='森林绿';search.dispatchEvent(new w.Event('input'));key(search,'Enter');await wait(()=>$('.ckm-hit'));assert.match(facts(),/森林绿/);
    assert.equal($('.ckm-hit .ckm-match').textContent,'森林绿');
    mock.search=()=>({ok:true,sid:A,hits:[{text:'<b>森林绿</b>'+'长'.repeat(650)}]});
    await w.__ckm.search('森林绿');assert.ok(!$('.ckm-text b'));button('展开全文');
    assert.equal($('.ckm-hit .ckm-text').textContent,'<b>森林绿</b>'+'长'.repeat(650));assert.equal($('.ckm-hit mark').textContent,'森林绿');delete mock.search;
    assert.ok($('.ckm-model-hint').hidden);
    click('#ckm-pane [data-mode="timeline"]');await wait(()=>ready());assert.match(facts(),/窄面板/);assert.doesNotMatch(facts(),/紫罗兰/);
    assert.ok($('.ckm-model-hint').hidden);
    click('#ckm-pane [data-mode="recent"]');await wait(ready);assert.match(facts(),/森林绿/);
    click('#ckm-pane [data-mode="facts"]');await wait(ready);button('立即提炼');esc();assert.ok(!calls.some(c=>c.route==='fact-extract'));
    mock.facts=async(real,u)=>{const v=await real();return {...v,stats:{...v.stats,modelReady:false,modelName:'',modelCount:0}};};
    await w.__ckm.pick(A);await wait(()=>ready()&&!$('.ckm-model-hint').hidden);
    assert.match($('.ckm-model-hint').textContent,/去词元配置/);
    assert.match($('[data-fact-model]').textContent,/未配置可用的提炼模型/);
    const extractCalls=calls.filter(c=>c.route==='fact-extract').length;
    button('立即提炼');await wait(()=>$('.ckm-err').textContent.includes('未配置'));
    assert.ok(!$('.ckm-dialog')&&calls.filter(c=>c.route==='fact-extract').length===extractCalls);
    delete mock.facts;await w.__ckm.pick(A);await wait(()=>ready()&&$('.ckm-model-hint').hidden);
    button('按实体');await wait(ready);button('返回事实');await wait(ready);button('整理');await wait(ready);assert.match(facts(),/全库维护/);button('返回事实');await wait(ready);
    mock.config=()=>({status:500,ok:false,error:'模拟写盘失败'});click('#ckm-pane [data-enabled]');await wait(()=>ready()&&$('.ckm-err').textContent.includes('写盘失败'));assert.equal($('#ckm-pane [data-enabled]').checked,false);delete mock.config;
    button('设置');assert.equal($('#ckm-pane [data-consolidate]').checked,false);assert.ok(!$('#ckm-pane [data-consolidate]').disabled);
    for(const label of ['清空全部索引','重建本会话','重建全库','立即清理']){button(label);assert.ok($('.ckm-dialog'));esc();}
    assert.ok(!calls.some(c=>c.body&&['tempsweep','clear','rebuild'].includes(c.route)));button('设置');
    click('#ckm-pane [data-mode="manage"]');await wait(ready);click('[data-key="all"]');click('[data-key="selected"]');assert.match($('.ckm-dialog').textContent,/· 2/);esc();assert.ok(!calls.some(c=>c.route==='dropMany'));
    fx.db.exec(`CREATE TEMP TRIGGER guard_drop BEFORE DELETE ON sessions WHEN OLD.sid='${B}' BEGIN SELECT RAISE(ABORT,'fixture'); END`);
    click('[data-key="selected"]');click('.ckm-dialog .wbs-modal-ok');await wait(()=>ready()&&$('.ckm-err').textContent.includes('1/2'));assert.equal($$('.ckm-mgr-cb').length,1);assert.ok($('.ckm-mgr-cb').checked);
    await w.__ckm.pick('');mock.sessions=()=>({ok:true,items:[],activeSid:''});await w.__ckm.status();assert.match(facts(),/请选择会话/);assert.ok(!calls.some(c=>c.route==='facts'&&!c.q.get('sid')));delete mock.sessions;
    mock.status=()=>({ok:false,status:503,error:'offline'});await w.__ckm.status();assert.ok($('[data-enabled]').indeterminate&&$('[data-enabled]').disabled);assert.ok($('.ckm-metrics').hidden && !$('.ckm-big').hidden);delete mock.status;
    await w.__ckm.pick(B);await w.__ckm.status();await wait(ready);w.__wbsWidget.setLanguage('en');await wait(()=>$('#ckm-tab span').textContent==='Memory');assert.match(facts(),/紫罗兰/);
    w.eval(bundle('ck-memory-ui.js'));await wait(()=>ready()&&$('.ckm-fact-text'));assert.equal($$('#ckm-tab').length,1);assert.equal($$('#ckm-style').length,1);assert.equal(w.__ckmTimers.length,5);
    click('.wbs-tab[data-tab="account"]');assert.equal(facts(),'');click('#ckm-tab');await wait(ready);click('.wbs-root [data-act="close"]');assert.equal(facts(),'');click('.wbs-fab');await wait(()=>$('.wbs-panel.show')&&ready()&&$('.ckm-fact-text'));assert.match(facts(),/紫罗兰/);
    assert.deepEqual(errors,[]);console.log('PASS: full panel + memory API + SQLite, scoped search, late reads, dialogs, cancel, partial delete, recovery, language, hot reload, reopen');
  } finally {await close();}
}
if(require.main===module)main().catch(e=>{console.error(e);process.exit(1);});
