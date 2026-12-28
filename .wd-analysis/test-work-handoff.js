'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { DatabaseSync } = require('node:sqlite');
const workHandoff = require('../scripts/work-handoff');
const source = name => fs.readFileSync(path.join(__dirname, '../scripts', name), 'utf8').replace(/\r\n/g, '\n');
const tmp = fs.mkdtempSync(path.join(__dirname, 'handoff-fixture-'));
const ws = path.join(tmp, 'demo');
const logs = path.join(tmp, 'projects/demo');
const at = Date.now();
const date = new Date(at);
const day = [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
let passed = 0;
function check(name, ok) { assert.ok(ok, name); passed++; console.log('  ok  ' + name); }
function put(file, text) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); }
function fixture() {
  const db = new DatabaseSync(path.join(tmp,'workbuddy.db'));
  db.exec('CREATE TABLE sessions(id TEXT,user_id TEXT,cwd TEXT,title TEXT,custom_title TEXT,last_activity_at INTEGER,created_at INTEGER,updated_at INTEGER,deleted_at INTEGER,is_background_automation INTEGER)');
  const add = db.prepare('INSERT INTO sessions VALUES(?,?,?,?,?,?,NULL,NULL,?,?)');
  for (const [id,uid] of [['alpha','A'],['beta','B'],['gone','A'],['auto','A'],['facts','A'],['empty','A'],['dup','A'],['dup','B']]) {
    add.run(id, uid, ws, id === 'alpha' ? 'Atlas 导出' : id, null, at, id === 'gone' ? at : null, id === 'auto' ? 1 : 0);
  }
  db.close();
  fs.mkdirSync(path.join(tmp,'ck-memory'));
  const ck = new DatabaseSync(path.join(tmp,'ck-memory/ck.db'));
  ck.exec('CREATE TABLE fact(id INTEGER PRIMARY KEY,sid TEXT,text TEXT,valid_to INTEGER)');
  const fact = ck.prepare('INSERT INTO fact(sid,text,valid_to) VALUES(?,?,?)');
  fact.run('alpha','Atlas 导出只用本地生成器',null); fact.run('alpha','旧事实',at); fact.run('beta','他人事实',null);
  fact.run('facts','只有一条独立事实',null); ck.close();
  const ev = (role,content,extra={}) => JSON.stringify({type:'message',role,content,timestamp:at,...extra});
  put(path.join(logs,'alpha.jsonl'),[
    ev('user','<system-reminder>用户环境</system-reminder><user_query>实现 Atlas 导出，禁止上线</user_query>'),
    ev('assistant','我会完成全部交付。'), ev('assistant','不可展示内容',{channel:'analysis'}),
    JSON.stringify({type:'function_call_result',output:'工具正文'}), 'broken row',
    ev('user','请补齐 Atlas 的回归测试'), ev('user','继续'),
    ev('assistant',[{type:'thinking',text:'不可展示内容'},{type:'text',text:'已修复 src/export.js 的格式。\n回归 12 项通过。\n下一步：补充安装验证。\npassword: not-for-clipboard'}])
  ].join('\n'));
  put(path.join(ws,'.workbuddy/memory/MEMORY.md'),'约定：必须保留原始格式。');
  put(path.join(ws,'.workbuddy/memory',day+'.md'),'无关事项\nAtlas 记录：已制作样例。');
}
const ck = require("../scripts/ck-memory");
const original = ck.orderedFactEndpoints;
const requests = [];
let ep, response, onRequest;
const answer = {main:"Atlas 导出交接",stage:"本地验收",action:"回归测试",completed:["修复导出格式"],
  verified:["12 项通过"],pending:["安装待核实"],constraints:["禁止上线"],files:["src/export.js"],next:["补充安装验证"]};
const mock = require("node:http").createServer(async (req,res) => {
  let data="";
  for await (const chunk of req) data+=chunk;
  requests.push({url:req.url,method:req.method,...JSON.parse(data)});
  if (onRequest) onRequest();
  if (response?.redirect) { res.writeHead(307,{location:"/unexpected"}); return res.end(); }
  if (response?.error) {res.writeHead(503);return res.end("fixture-private-error");}
  res.end(JSON.stringify({choices:[{finish_reason:response?.finish || "stop",message:{content:response?.content ?? JSON.stringify(answer)}}]}));
});
function server() {
  const js = source("daemon.js");
  const i = js.indexOf("  if ((req.method === 'GET' && p === '/api/handoff')");
  const end = js.indexOf("\n  }",i);
  assert(i > 0 && end > i);
  const run = new vm.Script("(async()=>{"+js.slice(i,end+4)+"})()");
  return async (request,uid="A",live=uid,opts={},generation=0) => {
    const url = new URL(request,"http://localhost");
    const headers = {};
    return run.runInNewContext({url,p:url.pathname,req:{method:opts.method || "GET"},res:{setHeader(k,v){headers[k]=v;}},
      readBody:async()=>JSON.parse(opts.body),workHandoff, PROFILE:{dataRoot:tmp},DATA_DIR:tmp,
      accountSwitchGateToken:generation,accountSwitchInProgress:false,memoryAuditAccount:async()=>uid?{uid}:null,
      currentAccount:()=>({uid:typeof live==="function"?live():live}),json:(_,code,body)=>({code,body,headers})});
  };
}
async function panel(call, empty) {
  const src = source('inject.js');
  function cut(a,b){ const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>0 && j>i);return src.slice(i,j); }
  const iHandoff=src.indexOf('async function openHandoff() {');
  const jHandoff=src.indexOf('\n', src.indexOf('try { window.__wbsOpenHandoff = openHandoff; }', iHandoff)) + 1;
  assert(iHandoff > 0 && jHandoff > iHandoff);
  const code = cut('function copyPlainText(text)','// 导出账号：') + src.slice(iHandoff, jHandoff);
  function node(){return {isConnected:true,style:{},children:[],textContent:'',value:'',hidden:false,appendChild(n){this.children.push(n);},
    addEventListener(k,fn){this[k]=fn;},setSelectionRange(){},focus(){this.focused=true;},select(){this.selected=this.value;},
    remove(){this.isConnected=false;},elements:new Map(),querySelector(key){if(!this.elements.has(key)) this.elements.set(key,node()); return this.elements.get(key);}};}
  let mask, cancel, copied, deny=true, calls=0, switched=null;
  const win={};
  const posts=[];
  const caCard=node(),panel=node(),entry=node();
  panel.querySelector=()=>mask?.isConnected?mask:null; panel.appendChild=e=>mask=e;
  const api=async (route,opts)=>{calls++;if(opts?.method==='POST')posts.push(JSON.parse(opts.body));const r=await call(route,undefined,undefined,opts);if(!r.body.ok)throw Error(r.body.error);return r.body;};
  vm.runInNewContext(code,{panel,caCard,api,window:win,switchTab(name){switched=name;},document:{createElement:node,querySelector(){return entry;}},applyI18n(){},bindPanelLayer(m,f,fn){cancel=fn;return ()=>{};},
    navigator:{clipboard:{async writeText(text){if(deny)throw Error('denied');copied=text;}}}});
  check('交接入口注册在记忆页而非上下文体检',typeof win.__wbsOpenHandoff==='function' && !caCard.elements.has('#wbs-ca-handoff') && !src.includes('wbs-ca-handoff'));
  const memoryUi = source('ck-memory-ui.js');
  check('交接在记忆页独立「交接导出」分组并标明一次性导出',
    memoryUi.includes('data-handoff-box') && memoryUi.includes('交接导出') &&
    memoryUi.includes('不写入记忆、不自动关联') && !memoryUi.includes('row(inherit,handoff)'));
  await win.__wbsOpenHandoff();const q = sel=>mask.querySelector(sel);
  if (empty) {
    check('无自定义模型显示前往词元引导',!q('[data-model-guide]').hidden && q('[data-generate]').disabled && q('select').children.length===3 && !q('[data-model-select]').children.length);
    q('[data-goto-token]').click();
    check('引导按钮关闭弹窗并切到词元页',!mask.isConnected && switched==='token');
    return;
  }
  check('面板只有本账号来源与自定义模型，未自动生成',q('select').children.length===3 && q('select').selectedIndex===-1 && q('[data-model-select]').children.length===2 && calls===1);
  q('select').value='alpha';q('select').change();q('[data-model-select]').value='fixture:other';q('[data-model-select]').change();
  await q('[data-generate]').click();
  const field=q('textarea');
  const start=requests.length;
  check("发送前显示只读材料与所选模型",field.readOnly && field.value.includes("Atlas") && q("[data-sources]").textContent.includes("fixture:other") && !q("[data-send]").hidden);
  q("[data-back]").click();
  check("重新选择清除预览而不调用模型",!field.value && field.hidden && !q("select").disabled && requests.length===start);
  await q("[data-generate]").click();
  response={error:true};await q("[data-send]").click();response=null;
  check("模型失败不回退，允许重新预览",field.hidden && !field.value && !q("[data-generate]").disabled && !copied);
  await q("[data-generate]").click();
  const shown=field.value;
  await Promise.all([q("[data-send]").click(),q("[data-send]").click()]);
  check("确认连点只发一次，发送所选模型与预览材料",requests.length===start+2 && requests.at(-1).messages[1].content===shown && requests.at(-1).model==='fixture:other' && posts.at(-1).model==='fixture:other');
  const afterSend=calls;
  check('草稿可编辑、不会直接复制',!field.hidden && field.value.includes('Atlas') && !copied && !field.readOnly);
  field.value='手工修改后的交接\n<保留文字>';field.input();await q('[data-copy]').click();
  check('复制被拒仍保留并选中全文',field.selected===field.value && mask.isConnected && !field.readOnly);
  deny=false;await q('[data-copy]').click();
  check('重试复制编辑后的值，未重新请求',copied===field.value && calls===afterSend);
  field.value='  ';field.input();check('空白草稿禁止复制',q('[data-copy]').disabled);
  cancel();check('关闭恢复入口焦点',!mask.isConnected && entry.focused);
}
async function main(){
  fixture();
  await new Promise((resolve,reject)=>mock.once("error",reject).listen(0,"127.0.0.1",resolve));
  ep={id:'fixture:atlas',base:"http://127.0.0.1:"+mock.address().port+"/v1",key:"fixture-only",model:"fixture:atlas"};
  const modelsFile=path.join(tmp,'models.json');
  put(modelsFile,JSON.stringify([
    {id:'fixture:atlas',name:'Atlas 自定义模型',url:ep.base+'/chat/completions',apiKey:ep.key},
    {id:'fixture:other',name:'备用自定义模型',url:ep.base+'/chat/completions',apiKey:'other-key'},
    {id:'fixture:invalid',name:'无密钥模型',url:ep.base+'/chat/completions',apiKey:''}
  ]));
  const call=server();const get=(sid,extra='')=>call('/api/handoff?sid='+encodeURIComponent(sid)+extra);
  const list=await call('/api/handoff?uid=B');
  check('只列出本账号且排除删除、后台与重复 ID',list.body.sessions.map(s=>s.id).sort().join(',')==='alpha,empty,facts');
  check('只列词元已配置模型且不暴露密钥',list.body.models.length===2 && list.body.models[0].id==='fixture:atlas' && list.body.models[1].id==='fixture:other' && !JSON.stringify(list.body.models).includes(ep.key));
  put(path.join(tmp,'gateway/.api_key'),'gateway-only');
  check('不将本地反代网关纳入交接候选',!(await call('/api/handoff')).body.models.some(m=>/glm|gateway/i.test(m.id)));
  check('不缓存且不返回绝对路径',list.headers['Cache-Control']==='no-store' && !JSON.stringify(list.body).includes(tmp));
  for (const id of ['beta','gone','auto','dup','../beta','']) check('拒绝 '+(id||'空标识'),(await get(id)).code===400);
  check('未确认身份拒绝读取',(await call('/api/handoff',null)).code===409);
  check('生成期间账号改变不返回草稿',(await call('/api/handoff?sid=alpha','A','B')).code===409);
  const preview=async()=> (await get("alpha")).body;
  const send=(data,patch={},uid="A",live=uid,generation=0)=>call("/api/handoff/generate",uid,live,{method:"POST",
    body:JSON.stringify({sid:"alpha",confirm:true,previewId:data.previewId,model:data.modelId,...patch})},generation);
  const data=await preview();
  check("GET 预览不调用 AI 或生成本地稿",data.ok && data.previewId && !data.markdown && requests.length===0);
  check("预览不暴露配置密钥与绝对路径",!JSON.stringify(data).includes(ep.key) && !JSON.stringify(data).includes(tmp));
  check("预览显示接收方及所选模型",data.origin===new URL(ep.base).origin && data.model===ep.model && data.modelId===ep.id);
  check("可选择第二个模型预览且不调用 AI",(await get("alpha","&model=fixture:other")).body.model==='fixture:other' && requests.length===0);
  check("未知模型拒绝预览",(await get("alpha","&model=unknown")).code===400);
  check("确认时切换模型被拒绝",(await send(data,{model:"fixture:other"})).code===400 && requests.length===0);
  const payload=JSON.parse(data.material);
  check("消息顺序与计数一致",payload.messages.length===data.sources.messages && payload.messages[0].text.includes("禁止上线") && payload.messages.at(-1).text.includes("12 项通过"));
  check("只取同会话有效事实",payload.facts.length===1 && payload.facts[0].includes("Atlas") && !/旧事实|他人事实/.test(data.material));
  check("过滤系统、工具、思考和敏感行",!/用户环境|工具正文|不可展示内容|not-for-clipboard/.test(data.material));
  check("共享项目默认关闭",!data.material.includes("原始格式") && data.sources.project===0);
  const extra=(await get("alpha","&project=1")).body;
  check("启用后预览项目和日档摘录",extra.sources.project===2 && extra.material.includes("原始格式") && extra.material.includes("制作样例"));
  const only=(await get("facts")).body;
  check("仅有事实仍需确认，不在本地生成",only.material.includes("独立事实") && !only.markdown);
  check("无材料拒绝生成",(await get("empty")).code===400);
  check("不支持 GET 直接调用 AI",!(await call("/api/handoff/generate")));
  check("没有确认不可发送",(await send(data,{confirm:false})).code===400);
  check("不能替换来源 SID",(await send(data,{sid:"beta"})).code===400);
  check("不能跨账号消费预览",(await send(data,{},"B")).code===400);
  check("切换代际不符拒绝",(await send(data,{},"A","A",1)).code===400);
  check("以上步骤没有任何模型请求",requests.length===0);
  const file=path.join(logs,"alpha.jsonl"),before=fs.readFileSync(file);
  fs.appendFileSync(file,"\n"+JSON.stringify({type:"message",role:"user",content:"未预览的新消息"}));
  const [ok,replay]=await Promise.all([send(data,{material:"伪造材料"}),send(data)]);
  check("一次性快照并发只发送一次",ok.code===200 && replay.code===400 && requests.length===1);
  const request=requests[0];
  check("真实模型请求函数发送正确路由与模型",request.method==="POST" && request.url==="/v1/chat/completions" && request.model===ep.model);
  check("系统指令独立于材料",request.messages.length===2 && request.messages[0].role==="system" && request.messages[0].content.includes("主任务"));
  check("提示词排除交接自身动作的时序滞后",request.messages[0].content.includes("不要把预览材料、确认发送、生成本交接稿") && request.messages[0].content.includes("宣称交接尚未生成"));
  check("提示词要求列出关键文件完整路径",request.messages[0].content.includes("后台路由、面板脚本与备份路径") && request.messages[0].content.includes("按完整路径去重"));
  check("忽略前端替换和预览后变更",request.messages[1].role==="user" && request.messages[1].content===data.material);
  check("响应只展示 AI 产出的结构化内容",Object.values(answer).flat().every(v=>ok.body.markdown.includes(v)) && !ok.body.markdown.includes("本地生成器"));
  check("草稿响应禁止缓存",ok.headers["Cache-Control"]==="no-store");
  put(file,before);
  const savedModels=fs.readFileSync(modelsFile);
  fs.unlinkSync(modelsFile);
  check("未配置自定义模型引导词元且不生成本地替代稿",(await get("alpha")).code===400 && (await get("alpha")).body.error.includes('词元') && (await call('/api/handoff')).body.models.length===0);
  await panel(call,true);
  fs.writeFileSync(modelsFile,savedModels);
  put(modelsFile,JSON.stringify([{id:'fixture:atlas',name:'Atlas 自定义模型',url:'http://example.invalid/v1/chat/completions',apiKey:ep.key}]));
  check("远程明文地址拒绝预览",(await get("alpha")).code===400);
  fs.writeFileSync(modelsFile,savedModels);
  const expired=await preview();const now=Date.now;
  try {Date.now=()=>now()+301000;check("过期确认不会发送",(await send(expired)).code===400 && requests.length===1);} finally {Date.now=now;}
  let live="A";onRequest=()=>{live="B";};
  const switched=await send(await preview(),{},"A",()=>live);onRequest=null;
  check("生成途中切号丢弃结果",!switched.body.markdown && switched.code!==200);
  const db = new DatabaseSync(path.join(tmp,"workbuddy.db"));
  const mark=db.prepare("UPDATE sessions SET deleted_at=? WHERE id=?");
  const revoked=await preview();mark.run(at,"alpha");const count=requests.length;
  check("确认前会话被删除不发请求",(await send(revoked)).code===400 && requests.length===count);
  mark.run(null,"alpha");db.close();
  for(const [name,value] of [["上游错误",{error:true}],["重定向",{redirect:true}],["截断",{finish:"length"}],["空输出",{content:""}],["非 JSON",{content:"随意文本"}],["缺字段",{content:"{}"}],["类型错误",{content:JSON.stringify({...answer,next:"单行"})}],["不安全内容",{content:JSON.stringify({...answer,main:"password: demo"})}]]) {
    response=value;const n=requests.length;const r=await send(await preview());
    check(name+"不切源、不泄露异常、不回退",requests.length===n+1 && !r.body.ok && !r.body.markdown && !JSON.stringify(r.body).includes("fixture-private-error"));
  }
  response={content:"```json\n"+JSON.stringify(answer)+"\n```"};
  check("兼容代码围栏 JSON",(await send(await preview())).body.markdown.includes(answer.main));response=null;
  await panel(call);
  const event=text=>JSON.stringify({type:"message",role:"user",content:text});
  const pad=JSON.stringify({type:"tool",output:"x".repeat(1024)});
  put(file,[event("开头任务"),...Array(3400).fill(pad).map((v,i)=>i%30===0?event("阶段"+i):v),event("最后一次任务")].join("\n"));
  const sampled=JSON.parse((await preview()).material).messages;
  check("大文件覆盖首中尾，限制总量",sampled[0].text==="开头任务" && sampled.at(-1).text==="最后一次任务" && sampled.some(m=>m.segment===3) && sampled.length<=96);
  check("抽样保持时序",sampled.every((m,i)=>!i || m.segment>=sampled[i-1].segment));
  put(path.join(tmp,'projects/second/alpha.jsonl'),'{}');
  check('重复会话轨迹拒绝混用',(await get('alpha')).code===400);
}
main().then(()=>console.log(`==== test-work-handoff: ${passed} passed, 0 failed ====`)).catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{ck.orderedFactEndpoints=original;mock.close();mock.closeAllConnections();fs.rmSync(tmp,{recursive:true,force:true});});
