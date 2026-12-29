'use strict';
// 输入区状态条：默认开启、流式/均速/端到端三档、幂等挂载、关闭清理与设置项接线。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const sc = require('../scripts/session-cost');
const src = fs.readFileSync(path.join(__dirname, '../scripts/inject.js'), 'utf8').replace(/\r\n/g, '\n');
let passed = 0;
function check(name, ok) { assert.ok(ok, name); passed++; console.log('  ok  ' + name); }

const i = src.indexOf('var composerStats = (function () {');
const j = src.indexOf('var stashSyncThrottle;', i);
assert(i > 0 && j > i, 'composerStats block not found');
const code = src.slice(i, j);

check('设置项默认开启并位于输入与浏览区',
  src.includes('id="wbs-sess-composer-stats"') &&
  src.includes("var COMPOSER_STATS_ENABLED_KEY = 'workdaddy.session.composerStatsEnabled';") &&
  src.includes("try { return localStorage.getItem(COMPOSER_STATS_ENABLED_KEY) !== '0'; } catch (_) { return true; }"));
check('状态条挂靠原生提示行、按可用宽度分行并带生成中圆点',src.includes('container:wd-footer') && src.includes('@container wd-footer (max-width:620px)') && src.includes('position:absolute;left:50%') && !src.includes('#wbs-composer-stats{grid-row:2') && src.includes('#wbs-composer-stats:focus-visible') && src.includes('#wbs-composer-stats.live::before'));
check('布局同步与开关正确接线',src.includes('composerStats.sync();') && src.includes('writeComposerStatsEnabled(sessState.composerStats);') && src.includes('composerStats.setEnabled(!!sessState.composerStats);'));
check('热重注入清理及中英文说明',src.includes('window.__wbsComposerStats.setEnabled(false)') && src.includes('对话实时速率') && src.includes('实时显示对话生成速度与缓存命中率') && src.includes('Show live generation speed and cache hit rate') && !src.includes('在输入框下方右侧显示实时速度与调用统计（默认开启）'));
const wait = () => new Promise(resolve=>setImmediate(resolve));
const cost = {speed:{model:'demo',tokPerSec:42.1,calls:12,genMs:2500,output:105,hitRate:0.73,
  recent:{tokPerSec:62.29,overallTokPerSec:62.29,hitRate:0.98,replyHitRate:0.94,calls:5,output:623,genMs:10000,decodeMs:10000,ttftMs:0},
  e2e:{tokPerSec:8,overallTokPerSec:4,hitRate:0.5,replyHitRate:0.4,calls:2,output:480,genMs:120000,decodeMs:60000,ttftMs:1000}}};
function harness(opts={}) {
  const footer={children:[],querySelector:()=>({}),appendChild(el){el.parentNode=this;el.isConnected=true;this.children.push(el)}};
  const area={querySelector:()=>opts.noFooter?null:footer};
  const anchor={closest:()=>area};
  const timers=[],calls=[],storage={},st={available:true,convId:'a',turns:0,streaming:false,hitRate:0.4};
  let time=100000, dispose;
  const ctx={document:{documentElement:{lang:'zh'},hidden:false,querySelectorAll:()=>opts.stale?[opts.stale]:[],
    createElement:tag=>({tag,attrs:{},classList:{toggle(k,v){this[k]=v}},setAttribute(k,v){this.attrs[k]=v},addEventListener(k,fn){this[k]=fn},remove(){this.isConnected=false;this.parentNode=null;footer.children=[]}})},
    window:{},sessState:{composerStats:false},getConversationId:()=>opts.id||'a',isComposerAnchorVisible:()=>!opts.hidden,
    WBS_COMPAT:{findComposerToolbar:()=>({element:anchor})},streamRate:opts.noBridge?undefined:{status:()=>st},
    localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}, registerDisposer:fn=>{dispose=fn},
    api:route=>{calls.push(route);return opts.read?opts.read():Promise.resolve({ok:true,data:cost})},
    setInterval:(fn,ms)=>{timers.push({fn,ms});return timers.length},clearInterval:id=>timers[id-1].off=true,Date:{now:()=>time}};
  vm.runInNewContext(code,ctx);
  return {footer,st,calls,timers,storage,stats:ctx.window.__wbsComposerStats,dispose,tick(ms=1000){time+=ms;timers[0].fn()}};
}
async function main(){
  const opts={},h=harness(opts);
  check('关闭时无请求和计时器',!h.calls.length && !h.timers.length);
  h.stats.setEnabled(true);h.stats.setEnabled(true);await wait();
  const bar=h.footer.children[0];
  check('原生按钮位于底栏而非工具栏',bar.tag==='button' && bar.type==='button' && bar.parentNode===h.footer);
  check('单一 1 秒计时器，不重复挂载',h.timers.length===1 && h.timers[0].ms===1000 && h.calls[0]==='/api/session-cost?sessionId=a&rounds=10');
  check('默认显示近 5 次整体吞吐，缓存和速度来自同一窗口',bar.textContent==='近5  62.3 tok/s · 缓存 94%' && bar.title.includes('623 tok / 10.00 s') && bar.title.includes('不含工具调用轮') && bar.title.includes('含工具调用的全部调用缓存：98.0%'));
  bar.click();check('切换近 30 次：无正文轮样本时显式标注含工具轮命中率',
    bar.textContent==='近30  42.1 tok/s · 缓存 73%（含工具轮）' && bar.title.includes('本窗口没有正文回复轮样本'));
  bar.click();check('120s 明确含空闲时间',bar.textContent==='120s  4.0 tok/s · 缓存 40%' && bar.title.includes('含等待时间'));
  const noSample={speed:Object.assign({},cost.speed,{recent:Object.assign({},cost.speed.recent,{replyHitRate:null,hitRate:null})})};
  const h0=harness({read:()=>Promise.resolve({ok:true,data:noSample})});
  h0.stats.setEnabled(true);await wait();
  const bar0=h0.footer.children[0];
  check('完全无缓存样本时给原因、不猜测数值',bar0.textContent==='近5  62.3 tok/s · 缓存 无正文轮样本' && bar0.title.includes('没有任何缓存命中样本'));
  bar.click();check('三档循环并持久化',h.storage['workdaddy.session.composerStatsMode']==='stream' && h.calls.length===1);
  h.st.streaming=true;for(let i=0;i<100;i++)h.stats.sync();
  check('高频布局事件不改变读数或触发请求',!bar.classList.live && h.footer.children.length===1 && h.calls.length===1);
  h.st.phase='text';h.st.charPerSec=62;h.st.tokPerSec=26.7;h.tick();
  check('文本流每秒实时变化并以 tok/s 展示',bar.classList.live && bar.textContent==='实时 ≈ 26.7 tok/s' && !bar.textContent.includes('缓存') && bar.title.includes('不显示缓存率') && bar.title.includes('已结算真实统计'));
  h.st.charPerSec=41;h.st.tokPerSec=17.6;h.tick();check('实时 tok/s 随下一秒真实变化',bar.textContent==='实时 ≈ 17.6 tok/s');
  h.st.phase='tool';h.st.charPerSec=null;h.tick();check('工具调用段如实显示状态',bar.textContent==='实时 工具执行中');
  h.st.phase='waiting';h.tick();check('首字等待段如实显示状态',bar.textContent==='实时 首字等待中');
  h.st.streaming=false;h.st.turns++;h.tick();check('结算后延后展示已结算真实数据且不立即重复扫描',!bar.classList.live && bar.textContent==='近5  62.3 tok/s · 缓存 94%' && h.calls.length===1);
  h.tick(4000);await wait();check('结算触发合并刷新',h.calls.length===2);
  h.tick(30000);await wait();check('低频兜底',h.calls.length===3);
  h.st.convId='b';h.st.streaming=true;h.tick();check('其他会话流式不高亮',!bar.classList.live);
  opts.noFooter=true;h.stats.sync();check('没有原生底栏就移除，避免遮挡',!bar.isConnected);
  opts.noFooter=false;h.tick();await wait();check('恢复锚点后重新挂载',bar.isConnected && h.footer.children.length===1);
  h.dispose();check('销毁清理按钮和计时器',!bar.isConnected && h.timers[0].off);
  const stale={remove(){this.gone=true}},no=harness({noBridge:true,stale});no.stats.setEnabled(true);await wait();
  check('无桥也能使用逐次调用数据并清理旧节点',stale.gone && no.footer.children[0].textContent===bar.textContent);
  const bad=harness({read:()=>Promise.reject(Error('offline'))});bad.stats.setEnabled(true);await wait();
  check('接口失败显示缺值',bad.footer.children[0].textContent==='近5  — · 缓存 —');
  let resolve;const switcher={read:()=>new Promise(r=>resolve=r)},race=harness(switcher);race.stats.setEnabled(true);
  const old=resolve; switcher.id='b';race.tick();resolve({ok:true,data:{sessionId:'b',speed:{recent:{tokPerSec:11,hitRate:0,calls:1,output:11,genMs:1000}}}});await wait();old({ok:true,data:cost});await wait();
  check('跨会话迟到响应被丢弃，零命中保留并标注含工具轮',race.footer.children[0].textContent==='近5  11.0 tok/s · 缓存 0%（含工具轮）');
  const now=Date.now(),call=(age,output,durationMs,model='a',input=0,cached=null,ttftMs=0)=>({ts:now-age,output,durationMs,model,input,cached,ttftMs,kind:'message',decodeMs:ttftMs<durationMs?durationMs-ttftMs:durationMs});
  const speed=a=>sc.speedFromCalls(a,now);
  const a=[call(30000,100,1000,'a',100,0),call(0,200,19000,'a',300,300)];
  check('默认含首字等待的整体吞吐与纯生成速度分开给出',speed(a).overallTokPerSec===15 && speed(a).tokPerSec===15 && speed(a).hitRate===0.75);
  check('顺序无关',speed(a.slice().reverse()).tokPerSec===15);
  const mixed=[Object.assign(call(0,100,1000,'a',1000,1000),{kind:'function_call'}),call(0,200,1000,'a',1000,900)];
  check('缓存率仅取正文回复轮，不含工具调用轮',speed(mixed).replyHitRate===0.9 && speed(mixed).hitRate===0.95);
  check('旧日志无时长不编造调用速度，120s 仍给产出吞吐',speed([call(0,12)]).overallTokPerSec===null && speed([call(0,12)]).e2e.overallTokPerSec===0.1);
  check('跨模型和未来样本隔离',speed([...a,call(-10,1,1,'b'),call(0,60,2000,'c')]).overallTokPerSec===30);
  check('墙钟窗口边界与过期',speed([call(120000,999,1),call(10000,120,1000)]).e2e.overallTokPerSec===1 && speed([call(120001,999,1)]).e2e.overallTokPerSec===null);
  const many=Array.from({length:35},(_,i)=>call(i*2000,10,1000));check('5/30 次样本上限正确',speed(many).recent.calls===5 && speed(many).calls===30);
  const ttft=[call(0,200,1000,'a',0,null,800),call(0,300,1000,'a',0,null,800)];
  check('首字等待不混入纯生成速度，单独给出占比',speed(ttft).overallTokPerSec===250 && speed(ttft).tokPerSec===1250 && speed(ttft).ttftMs===1600);
  check('无效样本不参加计算',speed([call(0,0,500),call(0,30,0),call(0,Infinity,20)]).tokPerSec===null);
  const legacy=harness({read:()=>Promise.resolve({ok:true,data:{state:'ok'}})});
  legacy.stats.setEnabled(true); await wait();
  const legacyBar=legacy.footer.children[0];
  check('后端缺少 speed 时给出明确诊断而非静默破折号', legacyBar.textContent==='近5  — · 后端待更新' && legacyBar.title.includes('session-cost 缺少 speed 字段'));
  const path=require('node:path'),os=require('node:os');const root=fs.mkdtempSync(path.join(os.tmpdir(),'wd-rate-fixture-'));
  const dir=path.join(root,'projects','test'),file=path.join(dir,'abc.jsonl');fs.mkdirSync(dir,{recursive:true});
  try {
    const rec={timestamp:now,providerData:{conversationRequestId:'r',messageId:'m',usage:{input_tokens:100,output_tokens:9000,cache_read_input_tokens:20},rawUsage:{model_calls:[{result:'failed',duration_ms:9999,output_tokens:999},{result:'success',model:'test',duration_ms:4000,time_to_first_token_ms:3900,output_tokens:200}]}}};
    const line=JSON.stringify(rec);fs.writeFileSync(file,' '.repeat(sc.TAIL_MIN_BYTES)+'\n'+line+'\n'+line+'\n');
    const res=await sc.buildSessionCost({root,sessionId:'abc',now,query:async()=>[{credit_json:'{}'}]});
    check('真实结构：只取成功尝试，区分首字等待与纯生成，不重复读取扩窗或回放',res.speed.calls===1 && res.speed.overallTokPerSec===50 && res.speed.tokPerSec===2000 && res.speed.recent.hitRate===0.2 && res.speed.recent.replyHitRate===null);
  } finally {fs.unlinkSync(file);fs.rmdirSync(dir);fs.rmdirSync(path.dirname(dir));fs.rmdirSync(root)}
}
main().then(() => console.log(`==== test-composer-stats: ${passed} passed, 0 failed ====`))
  .catch(e => { console.error(e); process.exitCode = 1; });
