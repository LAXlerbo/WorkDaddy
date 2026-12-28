'use strict';
// 在隔离环境中执行实际状态页处理器。禁止调用系统进程或真实客户端。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const src = require('node:fs').readFileSync(require.resolve('../scripts/daemon.js'), 'utf8').replace(/\r\n/g, '\n');
function part(a,b) {
  const start = src.indexOf(a), end = src.indexOf(b,start);
  assert.ok(start >= 0 && end > start);
  return src.slice(start,end);
}
function fixture(opts={}) {
  const calls=[];
  const context = {
    calls, clientDebugState:{needsDebugRelaunch:true,updatedAt:101}, cdp:{connected:false},
    IS_MAC:true, WORKBUDDY_APP_NAME:'WorkBuddy', batchState:{running:false}, accountSwitchInProgress:false,
    clientRunningState:{value:false}, idePages:new Map(), ideChannelMounted:()=>false,
    safeClientRunning:()=>calls.length===0, waitForWorkBuddyExit:async()=>true,
    runCommand:async(cmd)=>{calls.push(cmd);return {code:0};},
    relaunchWorkBuddy:async()=>calls.push('start'),resetClientDebugState:()=>calls.push('reset'),
    pendingRelaunchAuth:null, plannedRelaunchDevMode:()=>null, writeRelaunchAuthFromBackup:()=>{}, setWorkBuddyAuthMode:()=>{}, DATA_DIR:'/tmp/wd-test',
    log:()=>{},json:(_,code)=>code,...opts
  };
  const route=part("if (req.method === 'POST' && p === '/api/client/relaunch')",'// The existing local API authorization gate');
  vm.runInNewContext(part('let clientRecoveryBusy = false;', 'async function cdpLoop()')+`
    function request(stamp='101') {
      const req={method:'POST',headers:{'x-wd-confirm-restart':stamp}},p='/api/client/relaunch',res={};
      ${route}
    }`,context);
  return context;
}
test('客户端已退出时才待机；连接、IDE、未知状态不降频',()=>{
  const c=fixture();assert.equal(c.clientStandby(),true);
  c.cdp.connected=true; assert.equal(c.clientStandby(),false);
  c.cdp.connected=false;c.idePages.set('a',{});assert.equal(c.clientStandby(),false);
  c.idePages.clear();c.clientRunningState.value=null;assert.equal(c.clientStandby(),false);
});
test('失效提示、缺少确认、已连接、切号、批处理或进程未知均不退出',async()=>{
  const c=fixture();for (const stamp of ['','100',null]) assert.equal(await c.request(stamp),409);
  assert.deepEqual(c.calls,[]);
  for(const opt of [{cdp:{connected:true}},{accountSwitchInProgress:true},{ideChannelMounted:()=>true},{batchState:{running:true}},{safeClientRunning:()=>null},{safeClientRunning:()=>false},{clientDebugState:{needsDebugRelaunch:false,updatedAt:101}}]){
    const f=fixture(opt);assert.equal(await f.request(),409);assert.deepEqual(f.calls,[]);
  }
});
test('同时确认两次仅一次正常退出与启动；冷却期内禁止重复启动',async()=>{
  const c=fixture();assert.deepEqual(await Promise.all([c.request(),c.request()]),[202,409]);
  assert.equal(await c.request(),409);assert.deepEqual(c.calls,['osascript','start','reset']);
});
test('用户取消、退出超时或退出后进程未知：不强杀、不启动',async()=>{
  for(const opt of [{waitForWorkBuddyExit:async()=>false},{runCommand:async()=>({code:1})},{safeClientRunning:(()=>{let n=0;return()=>++n===1?true:null;})()}]){
    const f=fixture(opt);assert.equal(await f.request(),500);assert.ok(f.calls.every(x=>x==='osascript'));
  }
});
test('状态页取消确认时不发送请求，确认时使用本次提示标记',()=>{
  const ctx={needRelaunch:true,clientDebugState:{updatedAt:101}};
  const html=vm.runInNewContext(part('const warnBlock = needRelaunch',"        : ''; ".trimEnd()).trim()+" : ''; warnBlock",ctx);
  const btn={},body=html.match(/<script>(.*?)<\/script>/s)[1];let confirmed=false,sent;
  vm.runInNewContext(body,{document:{getElementById:id=>id==='wbs-relaunch'?btn:{}},window:{confirm:()=>confirmed},fetch:(url,opts)=>{sent=opts;return Promise.resolve({json:()=>({ok:true})});}});
  btn.onclick();assert.equal(sent,undefined);confirmed=true;btn.onclick();assert.equal(sent.headers['X-WD-Confirm-Restart'],'101');
});
