'use strict';
// 执行实际的主题函数和生成的页面脚本；CDP、时钟、DOM 与存储均为内存对象。
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const src = fs.readFileSync(path.resolve(__dirname,'../scripts/daemon.js'),'utf8').replace(/\r\n/g,'\n');
function section(start,end) {
  const i=src.indexOf(start), j=src.indexOf(end,i+start.length);
  assert.ok(i>=0 && j>i,start);
  return src.slice(i,j);
}
const code=section('async function releaseThemeByCdp()', '/** 应用主题：通过 CDP 注入主题样式') + section('async function applyThemeByCdp(', '/**\n * 通过 CDP 清空 WorkBuddy 输入框');
function fixture(resource='theme-tkbera') {
  const writes=[], calls=[], observers=new Set(), timers=new Set(), styles=new Map();
  const mode=resource==='dark'?'dark':'light';
  const key='workbuddy.appearance.lastApplied';
  const data=new Map([[key,JSON.stringify({resourceKey:resource,appearance:mode})],
    ['agent-ui-theme',JSON.stringify({theme:mode,followSystem:true})],
    ['workbuddy.appearance.state::personal::demo',JSON.stringify({currentTheme:resource,pendingSync:{theme:resource}})],
    [key+'::personal::demo',JSON.stringify({resourceKey:resource})],[key+'::personal::other','{}'],
    ['workdaddy.theme.native-snapshot::demo',JSON.stringify({keys:[[key,JSON.stringify({resourceKey:'dark'})]]})]]);
  if(resource!==mode) data.set(key+'.css',JSON.stringify({resourceKey:resource,css:'body{--wb-bg-primary:white}'}));
  const initial=[...data];
  const localStorage={get length(){return data.size;},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,
    setItem(k,v){writes.push(k);data.set(k,v);},removeItem(k){writes.push(k);data.delete(k);}};
  function element(attrs={}) {
    const classes=new Set(['cb-'+mode,'host']);
    return {attrs,classes,style:{colorScheme:mode},getAttribute:k=>attrs[k]??null,hasAttribute:k=>k in attrs,
      setAttribute(k,v){attrs[k]=v;},removeAttribute(k){delete attrs[k];},remove(){styles.delete(this.id);},
      classList:{contains:k=>classes.has(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k),add:k=>classes.add(k),remove:k=>classes.delete(k)}};
  }
  const h=element({'data-theme':mode,...(resource!==mode?{'data-skin':resource}:{})});
  const b=element({'data-vscode-theme-name':mode==='dark'?'IDE Night':'IDE Light'});
  const sheet={cssRules:[{cssText:'body{--wb-bg-primary:white}'}],replaceSync(){writes.push('native sheet');}};
  const document={documentElement:h,body:b,adoptedStyleSheets:[sheet],head:{appendChild:s=>styles.set(s.id,s)},
    getElementById:id=>styles.get(id),createElement:()=>element(),querySelectorAll:()=>[]};
  const page=vm.createContext({document,window:{},localStorage,wb:{config:{setPreference:async(k,v)=>writes.push([k,v])}},
    getComputedStyle:()=>({getPropertyValue:()=>''}),MutationObserver:class {constructor(fn){this.fn=fn;} observe(){observers.add(this);}disconnect(){observers.delete(this);}},
    setInterval(fn){timers.add(fn);return fn;},clearInterval:fn=>timers.delete(fn),setTimeout(fn){timers.add(fn);return fn;},clearTimeout:fn=>timers.delete(fn)});
  const state={themeTakeoverEnabled:true};
  const env={readSessionState:()=>state,PROFILE:{capabilities:{theme:true}},cdp:{connected:true,ws:{readyState:1}},
    cdpSend:async(_,p)=>{calls.push(p.expression);return {result:{value:await vm.runInContext(p.expression,page,{timeout:1000})}};},
    currentAccount:()=>({uid:'demo'}),getTheme:id=>({dark:id==='dark'||id==='nebula',colors:{'--wb-bg-primary':'black'}}),
    LOCAL_THEME_OVERRIDES:[],themeExtrasCss:()=>'',themeVarsCss:()=>'',syncStaticWallpaper:function(){},
    themeApplyGeneration:0,lastVideoKey:null,setTimeout:fn=>fn(),log(){},cdpActivatePage:async()=>{}};
  const api=vm.runInNewContext(code+'\n({applyThemeByCdp,releaseThemeByCdp,restoreSavedTheme})',env);
  const snapshot=()=>[h,b].map(el=>[Object.assign({},el.attrs),[...el.classes].sort(),el.style.colorScheme]);
  const before=snapshot();
  return {h,b,styles,state,api,writes,calls,page,data,observers,timers,async release(){state.themeTakeoverEnabled=false;await api.releaseThemeByCdp();},
    clean(){assert.deepEqual(writes,[]);assert.deepEqual([...data],initial);assert.deepEqual(snapshot(),before);
      assert.equal(styles.size,0);assert.equal(observers.size,0);assert.equal(timers.size,0);assert.deepEqual(document.adoptedStyleSheets,[sheet]);}};
}
for(const native of ['theme-tkbera','dark','light']) {
  test(native+'：重复接管、切色、释放后保留原生设置',async()=>{
    const f=fixture(native);
    for(const id of ['custom','nebula','nebula']) {
      const result=await f.api.applyThemeByCdp(id);
      assert.equal(result.applied,true);assert.ok(f.styles.has('wbs-theme-style'));
      assert.equal(f.h.attrs['data-theme'],id==='nebula'?'dark':'light');assert.deepEqual(f.writes,[]);
    }
    await f.release();await f.release();f.clean();
  });
}
test('关闭后重连、手动应用及壁纸重绘不接管',async()=>{
  const f=fixture();f.state.themeTakeoverEnabled=false;
  await f.api.restoreSavedTheme();
  for(const id of ['nebula','default','dark','custom']) assert.equal((await f.api.applyThemeByCdp(id)).applied,false);
  assert.equal(f.calls.length,0);f.clean();
});
test('迟到的守护回调在释放后失效，旧定时器已取消',async()=>{
  const f=fixture();
  const legacy=()=>{};f.page.window.__wbsNativeAppearanceSync=legacy;f.timers.add(legacy);
  await f.api.restoreSavedTheme();const [guard]=f.observers;
  assert.ok(guard);await f.release();guard.fn();f.clean();
});
test('宿主在接管期间更新底色、皮肤和业务类，关闭时保留最新值',async()=>{
  const f=fixture();await f.api.applyThemeByCdp('nebula');
  f.h.attrs['data-theme']='system';f.h.attrs['data-skin']='theme-two';f.b.classes.add('busy');
  const [guard]=f.observers;guard.fn();assert.equal(f.h.attrs['data-theme'],'dark');
  await f.release();assert.equal(f.h.attrs['data-theme'],'system');assert.equal(f.h.attrs['data-skin'],'theme-two');
  assert.ok(f.b.classes.has('busy'));assert.deepEqual(f.writes,[]);
});
test('没有接管记录时重复关闭不采信旧快照',async()=>{
  const f=fixture();await f.release();await f.release();f.clean();
});
test('关闭后用户换肤，重连不覆盖新选择',async()=>{
  const f=fixture();await f.api.applyThemeByCdp('custom');await f.release();
  f.h.attrs['data-skin']='theme-other';f.data.set('agent-ui-theme','{"theme":"dark","followSystem":true}');
  const n=f.calls.length;await f.api.restoreSavedTheme();assert.equal(f.calls.length,n);
  assert.equal(f.h.attrs['data-skin'],'theme-other');assert.equal(f.timers.size,0);assert.deepEqual(f.writes,[]);
});
