'use strict';
// No real transcripts, network, user configuration or running daemon are needed.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const ck = require('../scripts/ck-memory');
const A = 'design-session-A', B = 'review-session-B';
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-memory-tests-'));
  const dataRoot = path.join(root,'host'), dataDir = path.join(root,'plugin');
  const folder = path.join(dataRoot,'projects','demo');
  fs.mkdirSync(folder,{recursive:true});
  ck.configure({dataRoot,dataDir});
  const db = ck._internal.open(); assert.ok(db, 'requires node:sqlite');
  ck._internal.saveConf({enabled:false,autoInject:false,consolidate:false,tempSweep:false,factExtract:false,factBaseUrl:'https://model.invalid/v1',factApiKey:'fixture-only'},true);
  const file = sid => path.join(folder,sid+'.jsonl');
  function put(sid, texts) {
    fs.writeFileSync(file(sid),texts.map((text,i)=>JSON.stringify({type:'message',metadata:i?'':'fixture'.repeat(160),role:i%2?'assistant':'user',timestamp:Date.now()-10000+i,content:[{type:'text',text}]})).join('\n')+'\n');
    const s=fs.statSync(file(sid));
    return ck._internal.ingestSession(db,{sid,proj:'demo',path:file(sid),size:s.size,mtimeMs:s.mtimeMs},{force:true});
  }
  const a=['确认工作台的浅色与深色主题方案','已选用森林绿作为主色，正文保持高对比度。','窄面板也要保留搜索入口','面板宽度不足时将操作按钮换行。'];
  assert.equal(put(A,a).added,4);
  assert.equal(put(B,['整理验收清单与发布计划','紫罗兰项目下周开始验收。']).added,2);
  const get=(sql,...args)=>db.prepare(sql).get(...args);
  const fact=sid=>get('SELECT * FROM fact WHERE sid=? ORDER BY id LIMIT 1',sid);
  function add(sid,text,seq=1) {
    const id=get('SELECT id FROM seg WHERE sid=? AND seq=?',sid,seq).id;
    assert.equal(ck.insertFact(db,sid,id,{text,kind:'decision'},{now:Date.now(),model:'fixture'}),'added');
  }
  add(A,'工作台采用森林绿作为主色，支持浅色与深色主题。');
  add(B,'紫罗兰项目计划下周验收。');
  ck.setBind(A);
  const request = (route,body) => new Promise((resolve,reject)=>{
    const url='/api/ck-memory/'+route;
    const req=Readable.from(body===undefined?[]:[Buffer.from(typeof body==='string'?body:JSON.stringify(body))]);
    req.method=body===undefined?'GET':'POST';req.url=url;
    let status;
    const res={writeHead(s){status=s;},end(data){try{resolve({status,...JSON.parse(data)});}catch(e){reject(e);}}};
    ck.handleApi(req,res,url.split('?')[0]);
  });
  return {db,ck,request,put,a,add,get,fact,file,config:path.join(dataDir,'ck-memory','config.json')};
}
module.exports={fixture,A,B};
async function main(){
  const {db,request,put,a,get,fact,file,config}=fixture();
  const src=(f,sid=f.sid)=>request('fact-source?'+new URLSearchParams({id:f.id,sid,seg:f.src_seg_id}));
  const first=fact(A);
  assert.ok(!ck._internal.state.follow.includes(A));
  assert.equal((await request('status')).stats.consolidate,false);
  assert.equal((await src(first)).item.text,a[1]); assert.equal((await src(first,B)).item,null);
  assert.equal((await request('index',{sid:'bad'})).status,400);
  assert.equal((await request('index',{sid:'missing-file'})).status,404);
  assert.equal((await request('rebuild','{')).status,400);
  assert.equal((await request('rebuild',{sid:''})).status,400);
  assert.equal((await request('rebuild',{sid:A})).ok,true);
  assert.notEqual(fact(A).src_seg_id, first.src_seg_id); assert.equal((await src(fact(A))).item.text,a[1]);
  assert.equal((await src(first)).item,null);
  const size=fs.statSync(file(A)).size;
  assert.ok(ck._internal.ingestSession(db,{sid:A,path:file(A),size:size+1},{force:true}).error);
  assert.equal((await src(fact(A))).item.text,a[1]);
  db.exec(`CREATE TEMP TRIGGER reject_insert BEFORE INSERT ON seg WHEN NEW.sid='${A}' BEGIN SELECT RAISE(ABORT,'test write failure'); END`);
  assert.equal((await request('rebuild',{sid:A})).ok,false);
  assert.equal((await request('rebuild',{})).ok,false);
  assert.equal((await src(fact(A))).item.text,a[1]); assert.ok((await src(fact(B))).item);
  db.exec('DROP TRIGGER reject_insert');
  const original=fs.readFileSync(config,'utf8'), rename=fs.renameSync;
  fs.renameSync=(a,b)=>{if(b===config)throw Error('simulated disk failure');return rename(a,b);};
  try {
    assert.equal((await request('config',{enabled:true})).status,500);
    assert.equal((await request('status')).stats.enabled,false);
    assert.equal((await request('follow',{sid:B,on:true})).status,500);
    assert.ok(!ck._internal.state.follow.includes(B)); assert.equal(fs.readFileSync(config,'utf8'),original);
  } finally {fs.renameSync=rename;}
  const f=fact(B), del={id:f.id,sid:B,expectedText:f.text,action:'delete'};
  const tmp='版本 v2.4.8 的发布验收清单由设计组确认';
  ck.insertFact(db,B,f.src_seg_id,{text:tmp,kind:'tech'},{now:Date.now(),model:'fixture'});
  const version=get('SELECT id FROM fact WHERE text=?',tmp);
  assert.ok((await request('entities?sid='+B)).items.some(e=>e.ent.includes('2.4.8')));
  await request('fact-mark',{sid:B,id:version.id,action:'expire'});
  assert.ok(!(await request('entities?sid='+B)).items.some(e=>e.ent.includes('2.4.8')));
  assert.ok((await request('entities?sid='+B+'&expired=1')).items.some(e=>e.ent.includes('2.4.8')));
  await request('fact-mark',{sid:B,id:version.id,action:'delete'});
  assert.ok(!get('SELECT * FROM ent WHERE fact_id=?',version.id));
  assert.equal((await request('fact-mark',{...del,sid:A})).status,409);
  assert.equal((await request('fact-mark',{...del,expectedText:'changed'})).status,409);
  db.exec(`CREATE TEMP TRIGGER reject_delete BEFORE DELETE ON fact BEGIN SELECT RAISE(ABORT,'test delete failure'); END`);
  assert.equal((await request('fact-mark',del)).ok,false);
  assert.ok(get('SELECT rowid FROM fact_fts WHERE rowid=?',f.id));assert.ok(fact(B));
  db.exec('DROP TRIGGER reject_delete');
  assert.equal((await request('fact-mark',del)).changed,1);assert.ok(!fact(B));
  assert.ok(!get('SELECT rowid FROM fact_fts WHERE rowid=?',f.id));
  const response=()=>({ok:true,text:async()=>JSON.stringify({choices:[{message:{content:'[]'}}]})});
  const origFetch=global.fetch;
  try {
    global.fetch=async url=>{assert.ok(url.startsWith('https://model.invalid/'));return response();};
    const cap=a[0].length+a[1].length+25;
    const progress=()=>get('SELECT last_seq FROM factq WHERE sid=?',A)?.last_seq;
    assert.equal((await ck.extractFacts(A,{force:true,cap})).ok,true);assert.equal(progress(),1);
    assert.equal((await ck.extractFacts(A,{force:true})).ok,true);assert.equal(progress(),3);
    assert.equal(put(A,[...a,'最后一句等待答复']).added,5);
    assert.equal((await ck.extractFacts(A,{force:true})).why,'too-few');assert.equal(progress(),3);
    let finish;
    global.fetch=()=>new Promise(resolve=>{finish=()=>resolve(response());});
    const pending=ck.extractFacts(B,{force:true});assert.ok(finish);
    assert.deepEqual((await request('dropMany',{sids:[B,'nonexistent']})).sids,[B]);
    finish();assert.equal((await pending).ok,false);assert.ok(!get('SELECT * FROM factq WHERE sid=?',B));
  } finally {global.fetch=origFetch;}
  const keep=fact(A), other='工作台采用森林绿作为主色，支持浅色与深色主题以及高对比度。';
  db.prepare('INSERT INTO fact(sid,text,h,kind,created_at,conf) VALUES(?,?,?,?,?,?)').run(A,other,'extra-check','decision',Date.now(),0.7);
  const drop=get('SELECT id FROM fact WHERE text=?',other).id;
  const merge={sid:A,keep:keep.id,drop,keepText:keep.text,dropText:other};
  assert.equal((await request('consolidate-merge',{...merge,dropText:'stale'})).ok,false);
  const result=await request('consolidate-merge',merge);assert.ok(result.runId,JSON.stringify(result));
  await request('fact-mark',{id:drop,sid:A,action:'restore'});
  const undo=await request('consolidate',{rollback:result.runId});assert.equal(undo.reverted,0);assert.equal(undo.errors.length,1);
  assert.ok(!get('SELECT undone FROM consol_log WHERE run_id=?',result.runId).undone);
  const oldSet=global.setTimeout,oldClear=global.clearTimeout,timers=new Set();
  global.setTimeout=()=>{const h={};timers.add(h);return h;};global.clearTimeout=h=>timers.delete(h);
  try {
    Object.assign(ck._internal.state,{enabled:true,consolidate:true,tempSweep:true,factExtract:true});
    ck.restartTimer();ck.restartTimer();assert.equal(timers.size,4);
    ck._internal.state.enabled=false;ck.restartTimer();assert.equal(timers.size,3);
    ck.stopAll();assert.equal(timers.size,0);
  } finally {global.setTimeout=oldSet;global.clearTimeout=oldClear;}
  assert.equal((await request('clear',{})).ok,true);
  assert.equal((await request('facts?sid='+A)).items[0].srcSegId,0);
  assert.ok(fs.existsSync(file(A)));assert.ok(fs.existsSync(file(B)));
  console.log('PASS: scoped source, rebuild, config, deletion, extraction, stale response, worker restart, clear');
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>ck.stopAll());
