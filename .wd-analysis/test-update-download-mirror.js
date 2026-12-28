'use strict';
/*
 * test-update-download-mirror.js —— 版本更新下载镜像候选链的脱机回归。
 *
 * 覆盖：
 *   [A] 纯函数：候选顺序 / 原 URL 保真 / 白名单（非本仓资产不套代理）/ 通道标注
 *   [B] daemon 接线：无 digest 拒绝安装、重定向不覆写 dmgUrl、停滞超时、状态暴露 downloadVia
 *   [C] 网关下载源统一为 gh-proxy.org
 *
 * 跑法：node .wd-analysis/test-update-download-mirror.js
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const daemonSrc = fs.readFileSync(path.join(ROOT, 'scripts/daemon.js'), 'utf8');
const gatewaySrc = fs.readFileSync(path.join(ROOT, 'scripts/api-gateway.js'), 'utf8');

let pass = 0;
let fail = 0;
const failures = [];
function ok(cond, label, extra) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { fail++; failures.push(label); console.log('  FAIL ' + label + (extra === undefined ? '' : ' :: ' + JSON.stringify(extra).slice(0, 300))); }
}
function eq(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

function extract(src, name, endMarker) {
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('未找到函数 ' + name);
  const end = src.indexOf(endMarker, start);
  if (end < 0) throw new Error('未找到结束标记 ' + endMarker);
  return src.slice(start, end);
}

const sandbox = {
  UPDATE_REPO: 'LAXlerbo/WorkDaddy',
  UPDATE_DOWNLOAD_MIRRORS: ['https://gh-proxy.org', 'https://gh-proxy.com'],
};
vm.createContext(sandbox);
vm.runInContext(
  extract(daemonSrc, 'updateDownloadCandidates', 'function updateDownloadChannel(') +
  extract(daemonSrc, 'updateDownloadChannel', 'const UPDATE_PROBE_BYTES'),
  sandbox
);
const { updateDownloadCandidates, updateDownloadChannel } = sandbox;

const CANONICAL = 'https://github.com/LAXlerbo/WorkDaddy/releases/download/v2.0.3/WorkDaddy-Setup-2.0.3.exe';

console.log('\n== A. 候选链纯函数 ==');
{
  const c = updateDownloadCandidates(CANONICAL);
  ok(c.length === 3, 'A1 三条候选', c);
  ok(c[0] === 'https://gh-proxy.org/' + CANONICAL, 'A2 首选 gh-proxy.org（实测国内最快）', c[0]);
  ok(c[1] === CANONICAL, 'A3 次选官方直连（镜像全挂时仍可成功）', c[1]);
  ok(c[2] === 'https://gh-proxy.com/' + CANONICAL, 'A4 末选 gh-proxy.com 备用镜像', c[2]);
  ok(updateDownloadCandidates('').length === 0 && updateDownloadCandidates(null).length === 0, 'A5 空 URL 返回零候选');
  const foreign = 'https://github.com/other/repo/releases/download/v1/x.exe';
  ok(eq(updateDownloadCandidates(foreign), [foreign]), 'A6 非本仓 Release URL 不套代理（白名单）');
  const evil = 'https://evil.example/releases/download/v1/x.exe';
  ok(eq(updateDownloadCandidates(evil), [evil]), 'A7 外部域名原样返回，不交给公共代理');
  const spoof = 'https://github.com/LAXlerbo/WorkDaddy/releases/download/v2.0.3/../evil.exe';
  ok(eq(updateDownloadCandidates(spoof), [spoof]), 'A8 含路径穿越的 URL 不套代理');
}
{
  ok(updateDownloadChannel('https://gh-proxy.org/https://github.com/a') === 'gh-proxy.org', 'A9 通道标注 gh-proxy.org');
  ok(updateDownloadChannel('https://gh-proxy.com/https://github.com/a') === 'gh-proxy.com', 'A10 通道标注 gh-proxy.com');
  ok(updateDownloadChannel(CANONICAL) === 'github', 'A11 通道标注 github');
  ok(updateDownloadChannel('https://objects.githubusercontent.com/x') === 'other', 'A12 CDN 重定向标注 other');
}

console.log('\n== B. daemon 接线与不变量 ==');
{
  ok(/downloadUpdateInternal\(updateDownloadCandidates\(snapshot\.dmgUrl\), snapshot\)/.test(daemonSrc),
    'B1 downloadUpdate 以候选链启动下载');
  ok(/function downloadUpdateInternal\(candidates, snapshot\)/.test(daemonSrc),
    'B2 下载过程显式接收候选链');
  ok(/const expectSha = snapshot\.dmgSha256;/.test(daemonSrc) && /if \(!expectSha\) \{\s*const error = new Error\('发布未提供可信的 SHA-256，已停止更新'\)/.test(daemonSrc),
    'B3 SHA-256 缺失仍直接拒绝安装（不可豁免）');
  ok(/validateUpdateArtifact\(tempTarget, expectSha\)/.test(daemonSrc),
    'B4 下载落盘前仍强制校验官方摘要');
  ok(!/updateState\.dmgUrl = res\.headers\.location/.test(daemonSrc),
    'B5 302 重定向不再覆写 updateState.dmgUrl（失败才能切换候选）');
  ok(/UPDATE_DOWNLOAD_STALL_MS = \d+/.test(daemonSrc) && /fail\(new Error\('下载连接停滞超时'\)\)/.test(daemonSrc),
    'B6 单通道停滞超时可中断并触发切换');
  ok(/if \(index \+ 1 >= candidates\.length\) throw error;/.test(daemonSrc),
    'B7 仅传输失败才切换下一条，摘要校验失败不重试');
  ok(/downloadVia: updateState\.downloadVia/.test(daemonSrc),
    'B8 /api/update-status 暴露实际下载通道');
  ok(/const UPDATE_DOWNLOAD_MIRRORS = \['https:\/\/gh-proxy\.org', 'https:\/\/gh-proxy\.com'\]/.test(daemonSrc),
    'B9 镜像优先级与实测一致');
}

console.log('\n== C. 网关下载源 ==');
{
  ok(/return 'https:\/\/gh-proxy\.org\/https:\/\/github\.com\/' \+ cand\.repo/.test(gatewaySrc),
    'C1 网关下载源已切到 gh-proxy.org');
  ok(!/gh-proxy\.com/.test(gatewaySrc), 'C2 网关模块无旧 gh-proxy.com 残留');
}

const section = (a,b) => {
  const i=daemonSrc.indexOf(a), j=daemonSrc.indexOf(b,i+1);
  if(i<0 || j<i) throw Error('missing: '+a+' / '+b);
  return daemonSrc.slice(i,j);
};
const runtime = [
  section('const UPDATE_BRANDS =','// 仅用于界面展示的品牌名'),
  section('let updateDownloadPromise = null;', 'recoverUpdateAttempt();'),
  section('function deterministicAssetURL(', '/** 网页兜底专用'),
  section('function parseSha256(', 'function checkUpdateOnce('),
  section('const UPDATE_PROBE_BYTES =', 'function sha256File('),
  section('function applyUpdate()', '// logWriteCount'),
].join('\n');
const digest = require('crypto').createHash('sha256').update('good').digest('hex');
async function scenario(steps, windows = true, verify = null) {
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'wd-stream-'));
  const assetName = windows ? 'WorkDaddy-Setup-2.0.3.exe' : 'WorkDaddy-2.0.3.dmg';
  const state = {latest:'2.0.3',assetName,hasUpdate:true,dmgSha256:digest,dmgUrl:CANONICAL.replace(/[^/]+$/,assetName)};
  const probes = [], installs = [];
  const paths = [], requests = [];
  const https = {get(url, options, callback) {
    const req = new (require('events').EventEmitter)();
    req.destroy = () => { req.closed = true; };
    if (options.headers.Range) {
      probes.push({url,range:options.headers.Range});
      setImmediate(()=>{
        const res=new (require('stream').PassThrough)();
        res.statusCode=206;
        res.headers={};
        callback(res);
        res.end(Buffer.alloc(url.startsWith('https://gh-proxy.org/')?65536:url.startsWith('https://github.com/')?4096:64));
      });
      return req;
    }
    const step = steps[requests.length];
    requests.push(req);
    if (step !== 'timeout') setImmediate(() => {
      const res = new (require('stream').PassThrough)();
      res.statusCode = step === 'redirect' ? 302 : 200;
      res.headers = {location:'/file', 'content-type':step === 'html' ? 'text/html; charset=UTF-8' : 'application/octet-stream'};
      callback(res);
      if (step === 'abort') {
        res.write('partial');
        res.destroy(new Error('断流'));
        setImmediate(() => req.emit('error', new Error('迟到错误')));
      } else if (step !== 'redirect') res.end(step || 'bad');
    });
    return req;
  }};
  const installer = {launchWindowsInstaller(file){
    const child=new (require('events').EventEmitter)();
    child.unref=()=>{};
    installs.push({file,child});
    setImmediate(()=>child.emit('spawn'));
    return child;
  }};
  const context = {require: name => name === 'https' ? https : name === './windows-installer-launch.js' ? installer : require(name),
    AbortController, process:{platform:windows?'win32':'darwin',pid:process.pid}, URL, path, IS_PORTABLE_WIN:false,
    updateDownloadCandidates, UPDATE_REPO:'LAXlerbo/WorkDaddy',DATA_DIR:dir,UPDATE_DEBUG_LOG:'fixture',
    UPDATE_ATTEMPT_FILE:path.join(dir,'attempt.json'),writeUpdateAttempt(){},captureException:async()=>{},
    semverCompare:(a,b)=>a.localeCompare(b,'en',{numeric:true}),checkUpdateOnce(){throw Error('检查不应插入');},
    fs:{...fs,createWriteStream(file,opts){ paths.push(file); return fs.createWriteStream(file,opts); }},
    crypto:require('crypto'), UPDATE_DIR:dir, IS_WIN:windows, IS_MAC:!windows, PROFILE:{id:'workbuddy-cn'},
    updateState:state, log(){}, updateDebug(){}, DAEMON_VERSION:'2.0.2', setTimeout, clearTimeout,
    UPDATE_DOWNLOAD_STALL_MS:150, updateDownloadChannel,
    sha256File:file=>require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex'),
    spawnSync:()=>({status:0})};
  let timer;
  try {
    const validation=section('function validateUpdateArtifact(', '\n}');
    vm.createContext(context);
    vm.runInContext(runtime+'\n'+validation+'\n}',context);
    const download = context.downloadUpdate;
    const deadline = new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('未按时完成')),4000);});
    let error;
    const first = download();
    const repeated = download();
    await context.checkUpdate(true);
    try { await Promise.race([first,deadline]); } catch(e) { error=e.message; }
    if(verify) await verify({context,first,repeated,probes,installs,state,dir,requests});
    return {state,requests,paths,error,files:fs.readdirSync(dir)};
  } finally { clearTimeout(timer); fs.rmSync(dir,{recursive:true,force:true}); }
}
(async()=>{
  await scenario(['good'],true,async({context:c,first,repeated,probes,installs,state,dir,requests})=>{
    const file=await first;
    ok(first===repeated && requests.length===1,'E1 重复下载合并且后台检查不插入');
    ok(probes.length===3 && probes.every(p=>p.range==='bytes=0-65535'),'E2 三线路各请求 64 KiB');
    const ranked=await c.rankUpdateRoutes(updateDownloadCandidates(CANONICAL));
    ok(probes.length===3 && ranked[0].url.includes('gh-proxy.org'),'E3 测速结果复用');
    await c.downloadUpdate();
    ok(requests.length===1 && probes.length===3,'E4 有效安装包复用');
    const a=c.applyUpdate(),b=c.applyUpdate();
    await Promise.all([a,b]);
    ok(a===b && installs.length===1 && installs[0].file===file,'E5 重复安装只打开一次');
    await require('assert').rejects(c.applyUpdate(),/进行中/);
    installs[0].child.emit('exit',0);
    state.dmgSha256='a'.repeat(64);
    await require('assert').rejects(c.applyUpdate(),/目标已变化/);
    state.dmgSha256=digest;
    fs.writeFileSync(file,'changed');
    await require('assert').rejects(c.applyUpdate(),/SHA-256/);
    ok(installs.length===1 && !state.downloaded,'E6 安装前拒绝已替换的文件');
    const long='x'.repeat(2500)+'\nSHA256 ('+state.assetName+'): '+digest;
    ok(c.parseSha256(long,state.assetName)===digest && c.parseSha256(digest+'  '+state.assetName,state.assetName)===digest,'E7 长正文和逐文件摘要');
    ok(!c.parseSha256('SHA256: '+digest,state.assetName) && !c.parseSha256(long,'WorkDaddy-AI.exe'),'E8 不接受无名或异名摘要');
    ok(c.preferFasterRoute(20,120000,3000000,200000) && !c.preferFasterRoute(20,120000,150000,200000),'E9 持续低速且进度未过半才换线');
    const rec={id:'t1',platform:'win32',profile:'workbuddy-cn',repo:c.UPDATE_REPO,fromVersion:'2.0.2',targetVersion:'2.0.3',startedAt:new Date().toISOString(),status:'starting'};
    const restore=patch=>{fs.writeFileSync(c.UPDATE_ATTEMPT_FILE,JSON.stringify({...rec,...patch}));c.recoverUpdateAttempt();};
    restore({profile:'codebuddy-cn'});restore({status:'installer-opened'});restore({startedAt:new Date(Date.now()-3600000).toISOString()});
    ok(!state.recovery,'E10 忽略其他渠道、已打开安装器和过期记录');
    restore({});
    ok(state.recovery?.id==='t1' && state.status==='error','E11 恢复近期未完成记录');
  });
  await scenario(['good'], true, async ({context:c, state, installs, requests, dir}) => {
    await c.applyUpdate();
    installs[0].child.emit('exit', 2);
    ok(!c.updateBusy() && state.downloaded && /取消/.test(state.error), 'F1 取消安装释放互斥锁');
    await c.downloadUpdate();
    await c.applyUpdate();
    ok(requests.length === 1 && installs.length === 2 && !state.error, 'F2 重试复验缓存并重新打开安装器');
    installs[1].child.emit('exit', null);
    ok(state.status === 'error' && !c.updateBusy(), 'F3 信号退出不能当作成功');
    Object.assign(c, {
      IS_LINUX:false, UPDATE_API:'fixture', UPDATE_SOURCES:[{id:'github'}], githubAuthHeaders:()=>({}),
      UPDATE_CHECK_CACHE:path.join(dir, 'cache.json'),
      updateError:{updateApiErrorText:x=>x, isRateLimitError:()=>false, isNetworkFailure:()=>true},
      httpsGet:async()=>{ throw Error('offline'); },
    });
    vm.runInContext(section('function checkUpdateOnce(', 'function versionCheckPayload('), c);
    fs.writeFileSync(c.UPDATE_CHECK_CACHE, JSON.stringify({...state, schema:2, profile:'codebuddy-cn', platform:'win32', repo:c.UPDATE_REPO}));
    const check = c.checkUpdate(true);
    ok(check === c.checkUpdate(true), 'F4 并发强制检查共享请求');
    await check;
    ok(!state.latest && !state.downloaded && !c.updateSnapshot() && state.error === 'offline', 'F5 离线且缓存渠道不匹配时旧目标失效');
    c.httpsGet = async () => ({status:200,body:JSON.stringify({tag_name:'v2.0.3', assets:[{
      name:path.basename(CANONICAL),browser_download_url:CANONICAL,size:4,state:'uploaded',
    }],body:'x'.repeat(2500)+'\nSHA256 ('+path.basename(CANONICAL)+'): '+digest})});
    await c.checkUpdate(true);
    ok(state.notes.length === 2000 && c.updateSnapshot()?.dmgSha256 === digest, 'F6 实际检查入口截短展示前保留完整摘要');
    await c.downloadUpdate();
    c.httpsGet = async () => ({status:200,body:JSON.stringify({tag_name:'v2.0.4',assets:[]})});
    await c.checkUpdate(true);
    await require('assert').rejects(c.applyUpdate(), /目标已变化/);
    ok(state.latest === '2.0.4' && !state.downloaded && installs.length === 2, 'F7 检查切换到缺包版本不得打开旧包');
  });

  const panel = fs.readFileSync(path.join(ROOT, 'panel-src/js/07f-update.js'), 'utf8');
  async function poll(platform, responses) {
    const calls = [], btn = {dataset:{target:'2.0.3'}}, check = {}, lines = [];
    const fields = {'#wbs-update-btn':btn, '#wbs-check-update':check, '#wd-plugin-update':{querySelector:()=>null}};
    let tick, time = 0, cleared = false;
    const ctx = {
      updateBusy:false, updateCheckSerial:0, manualCheckPending:false, WBS_PLATFORM:platform,
      aboutPane:{querySelector:id=>fields[id] || {}}, Date:{now:()=>time},
      setInterval:fn=>{tick=fn;return 1;}, clearInterval:()=>{cleared=true;},
      api:async url=>{
        calls.push(url);
        if (url === '/api/update-status') {
          const next = responses.shift();
          if (!next) throw Error('offline');
          return next;
        }
        return {ok:true,opened:true,attemptId:'t1'};
      },
    };
    vm.runInNewContext(panel, ctx);
    ctx.appendUpdateLog = (_, text) => lines.push(text);
    ctx.startUpdate();
    const flush = () => new Promise(resolve=>setImmediate(resolve));
    await flush();
    for (const ms of [1000,2000,3000,4000,121000]) {
      if (cleared) break;
      time = ms;
      tick();
      await flush();
    }
    return {calls,btn,lines,done:cleared && !ctx.updateBusy && !check.disabled};
  }
  const ready = {status:'idle',downloaded:true,latest:'2.0.3',version:'2.0.2'};
  const cancel = await poll('win32',[ready,{status:'installer-opened',attemptId:'t1'},{status:'error',error:'安装已取消'}]);
  ok(cancel.done && !cancel.btn.disabled && cancel.btn.textContent==='重试更新' && cancel.lines.some(x=>x.includes('已取消')), 'G1 面板取消后恢复重试入口');
  ok(cancel.calls.filter(x=>x==='/api/update-apply?target=2.0.3').length===1 && cancel.calls[0]==='/api/update-download?target=2.0.3', 'G2 下载和安装绑定同一版本且只触发一次');
  const changed = await poll('win32',[{...ready,latest:'2.0.4'}]);
  ok(changed.done && !changed.calls.some(x=>x.includes('apply')) && changed.lines.some(x=>x.includes('重新检查')), 'G3 目标变化停止轮询且不安装');
  const offline = await poll('darwin',[ready]);
  ok(offline.done && offline.lines.some(x=>x.includes('120 秒')), 'G4 重启持续断线仍按时超时');
  const completed = await poll('darwin',[ready,{version:'2.0.1'},{version:'2.0.3'}]);
  ok(completed.done && completed.lines.some(x=>x.includes('已升级到 v2.0.3')) && !completed.lines.some(x=>x.includes('已升级到 v2.0.1')), 'G5 只有指定目标版本就绪才提示完成');
  const recovery = await poll('darwin',[ready,{status:'idle',message:'已是最新版本',recovery:{message:'上次更新未完成'}}]);
  ok(recovery.done && recovery.lines.some(x=>x.includes('上次更新未完成')), 'G6 恢复提示优先于后台检查消息');
  const lost = await poll('darwin',[{status:'downloading',latest:'2.0.3'}]);
  ok(lost.done && lost.lines.some(x=>x.includes('无法连接更新服务')) && !lost.calls.some(x=>x.includes('apply')), 'G7 下载中断线不进入重启等待');
  async function sampleRoutes(samples) {
    const closed = [], elapsed = [];
    const ctx = { AbortController, URL, DAEMON_VERSION:'2.0.3', updateState:{},
      setTimeout(fn, ms) { return setTimeout(() => { elapsed.push(ms); fn(); }, ms === 500 ? 10 : 80); }, clearTimeout,
      require(name) {
        if (name !== 'https') throw Error(name);
        return {get(url, opts, callback) {
          const i = Number(new URL(url).pathname.slice(1));
          const req = new (require('events').EventEmitter)();
          req.destroy = () => closed.push(i);
          if (samples[i]) setImmediate(() => {
            const res = new (require('stream').PassThrough)();
            res.statusCode = 206;
            res.headers = {};
            callback(res);
            res.end(Buffer.alloc(samples[i]));
          });
          return req;
        }};
      },
    };
    vm.runInNewContext(section('const UPDATE_PROBE_BYTES =', 'function preferFasterRoute('), ctx);
    const routes = await ctx.rankUpdateRoutes(samples.map((_,i) => 'https://example.invalid/' + i));
    return { routes, closed, elapsed };
  }
  const fast = await sampleRoutes([0,65536,65536]);
  ok(!fast.elapsed.length && fast.closed.includes(0) && fast.routes.filter(r=>r.speed>0).length===2, 'H1 两条线路收齐完整样本后主动关闭挂起请求');
  ok(fast.routes.length===3 && fast.routes[2].url.endsWith('/0') && fast.routes[2].speed===0, 'H2 已取消的测速线路仍可作为下载后备');
  const short = await sampleRoutes([65536,64,0]);
  ok(short.routes.filter(r=>r.speed>0).length===1 && eq(short.elapsed,[500]) && short.closed.includes(2), 'H3 单个完整样本只再等 500 ms，短响应不计入成功');
  const none = await sampleRoutes([0,64,0]);
  ok(none.routes.length===3 && none.routes.every(r=>r.speed===0) && eq(none.elapsed,[4000,4000]), 'H4 无完整样本仍等到原截止时间并保留全部下载候选');
  const stalled = await scenario(['timeout','good']);
  ok(stalled.requests[0].closed && stalled.state.downloaded && stalled.state.downloadVia==='github','D1 响应头前超时释放请求并换源');
  const aborted = await scenario(['abort','good']);
  ok(aborted.state.downloaded && aborted.paths.length===2 && new Set(aborted.paths).size===2,'D2 断流后临时文件独立');
  ok(aborted.files.length===1 && aborted.files[0].endsWith('.exe'),'D3 旧错误不影响新文件且无残留');
  for(const win of [true,false]) {
    const html = await scenario(['html','good'],win);
    ok(html.state.downloaded && html.requests.length===2 && html.paths.length===1,`D4 错误页不落盘 ${win?'Windows':'macOS'}`);
  }
  const bad = await scenario(['bad','good']);
  ok(/SHA-256 校验失败/.test(bad.error) && bad.requests.length===1 && !bad.files.length,'D5 校验失败不得继续换源');
  const all = await scenario(['abort','html','abort']);
  ok(all.state.status==='error' && all.requests.length===3 && !all.files.length,'D6 全部失败无残留');
  const redirected = await scenario(['redirect','good']);
  ok(redirected.state.downloaded && redirected.state.downloadVia==='gh-proxy.org','D7 相对重定向保持通道');
console.log(`\n==== test-update-download-mirror: ${pass} passed, ${fail} failed ====`);
if (fail) {
  console.log('  未通过: ' + failures.join(' | '));
  process.exit(1);
}

})().catch(error=>{ console.error(error); process.exitCode=1; });
