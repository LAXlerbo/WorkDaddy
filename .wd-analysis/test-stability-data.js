'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { createSessionDb } = require('../scripts/session-db');
const { createSpaceCopyBatch, folderKey } = require('../scripts/session-space-copy');
const { createCreditUsageStore } = require('../scripts/credit-usage-store');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8').replace(/\r/g, '');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-space-test-'));
let n = 0;
function ok(value, label) { assert.ok(value, label); n++; }
async function spaces(cli) {
  const db = createSessionDb({ dbPath: path.join(tmp, String(cli) + '.db'), disableNodeSqlite: cli });
  const src = { id: 'one', user_id: 'a' }, next = { id: 'two', user_id: 'a' };
  const columns = ['id','user_id'];
  const writer = uid => createSpaceCopyBatch(db, [src, next], uid, false);
  await db.run('CREATE TABLE sessions (id TEXT PRIMARY KEY, user_id TEXT, deleted_at INTEGER);');
  ok(!await writer('b')(src,columns,['new','b']), 'old schema');
  await db.run('ALTER TABLE sessions ADD COLUMN space_id TEXT;');
  await db.run("INSERT INTO sessions VALUES ('one','a',NULL,'s'),('two','a',NULL,'s');");
  ok(!await writer('b')(src,columns,['new','b']), 'no space tables');
  await db.run('CREATE TABLE spaces(id TEXT PRIMARY KEY, user_id TEXT, name TEXT, primary_folder_path TEXT, create_folder_path TEXT, device_id TEXT, transport TEXT, status TEXT, deleted_at INTEGER, source_kind TEXT, pinned INTEGER);');
  await db.run('CREATE TABLE space_folders(space_id TEXT,path TEXT,type TEXT, sort_order INTEGER, PRIMARY KEY(space_id,path));');
  await db.run("INSERT INTO spaces VALUES ('s','a','Mine','/work/A B.1/',NULL,'device','local','active',-1,'user',1);");
  await db.run("INSERT INTO space_folders VALUES ('s','/work/A B.1','local',0),('s','/work/extra','local',1);");
  const batch = writer('b');
  await assert.rejects(batch(src,columns,['one','b']));
  ok(!(await db.all("SELECT * FROM spaces WHERE user_id='b';")).length, 'rollback on insert failure');
  ok(await batch(src,columns,['copy','b']), 'first insert');
  ok(await batch(next,columns,['copy2','b']), 'second insert');
  const [target] = await db.all("SELECT * FROM spaces WHERE user_id='b';");
  ok(target.id !== 's' && target.pinned === 0, 'new owner and reset pin');
  ok((await db.all('SELECT * FROM space_folders WHERE space_id=?;', [target.id])).length === 2, 'two folder bindings');
  ok((await db.all('SELECT * FROM sessions WHERE space_id=?;', [target.id])).length === 2, 'shared target');
  await db.run("UPDATE spaces SET name='Personal',primary_folder_path='/work/A B.1',pinned=1 WHERE user_id='b';");
  await writer('b')(src,columns,['copy3','b']);
  const reused = await db.all("SELECT * FROM spaces WHERE user_id='b';");
  ok(reused.length === 1 && reused[0].name === 'Personal' && reused[0].pinned === 1, 'preserve user settings');
  await Promise.all([writer('c')(src,columns,['c1','c']), writer('c')(next,columns,['c2','c'])]);
  ok((await db.all("SELECT * FROM spaces WHERE user_id='c';")).length === 1, 'concurrent writers');
  ok(!await writer('d')({...src,user_id:'wrong'},columns,['wrong','d']), 'source ownership');
  await db.run("UPDATE spaces SET primary_folder_path='/other' WHERE user_id='b';");
  await assert.rejects(batch(next,columns,['moved','b']), /会话或空间归属已变化/);
  ok(!(await db.all("SELECT id FROM sessions WHERE id='moved';")).length, 'cached space changed directory');
  await db.run("DELETE FROM spaces WHERE user_id='b';");
  await assert.rejects(batch(next,columns,['removed','b']), /会话或空间归属已变化/);
  ok(!(await db.all("SELECT id FROM sessions WHERE id='removed';")).length, 'no detached copy on deletion');
  const stale = writer('stale');
  const transaction = db.transaction;
  db.transaction = async ops => {
    await db.run("UPDATE sessions SET space_id=NULL WHERE id='one';");
    return transaction(ops);
  };
  try { await assert.rejects(stale(src, columns, ['stale-copy','stale']), /会话或空间归属已变化/); }
  finally { db.transaction = transaction; }
  ok(!(await db.all("SELECT id FROM spaces WHERE user_id='stale';")).length &&
    !(await db.all("SELECT id FROM sessions WHERE id='stale-copy';")).length &&
    !(await db.all('SELECT space_id FROM space_folders WHERE space_id NOT IN (SELECT id FROM spaces) AND space_id<>?;', [target.id])).length,
    'source change rolls back the whole transaction');
  await db.run("UPDATE sessions SET space_id='s' WHERE id='one';");
  for (const patch of ["transport='cloud'", "transport='local',deleted_at=10", "deleted_at=-1,source_kind='seed'"]) {
    await db.run(`UPDATE spaces SET ${patch} WHERE id='s';`);
    ok(!await writer('d')(src,columns,['ignore','d']), patch);
  }
  ok((await db.all("SELECT * FROM sessions WHERE user_id='a' AND space_id='s';")).length === 2, 'source untouched');
}
async function limits() {
  const store = createCreditUsageStore({dbPath:path.join(tmp,'limits.db'),profileId:'fixture'});
  const daemon = read('scripts/daemon.js');
  const start = daemon.indexOf("if (req.method === 'POST' && p === '/api/model-rate-limit')");
  const route = daemon.slice(start,daemon.indexOf('\n  }', start)+4);
  let active = 'a'; const now = Date.now();
  const ctx = { req:{method:'POST'},p:'/api/model-rate-limit',res:{},readBody:async()=>ctx.body,
    json:(_,status,result)=>({status,...result}),listAccounts:()=>[{uid:'a'},{uid:'b'}],DATA_DIR:tmp,
    CREDIT_USAGE_STORE:store,currentAccount:()=>({uid:active}),accountSwitchInProgress:false };
  const run = vm.runInNewContext('(async function(){'+route+'})',ctx);
  for (const uid of ['a','b']) {
    active = uid; ctx.body = {uid, modelId:'m',reasonCode:6004,resetAt:now+3600000};
    ok((await run()).ok, 'accepted '+uid);
  }
  await store.saveModelRateLimit({...ctx.body,observedAt:now-60000,resetAt:now+12000});
  const result = await store.listModelRateLimits(['a','b'],now);
  ok(result.a.length === 1 && result.b[0].resetAt === now+3600000,'same window, separate accounts; ignore late older event');
  active='a'; ok((await run()).status===409, 'stale owner');
  const theme = read('panel-src/js/08-theme-customization.js');
  const source = theme.slice(theme.indexOf('function acRecordModelRateLimit('),theme.indexOf('function acControllerSnapshot('));
  let t = now, sends = 0, reads = 0;
  const page = { Date:{now:()=>t}, acCurrentUidPromise:null, acRateLimitRecorded:{}, AUTO_CONTINUE_QUOTA_CODES:{6004:true},
    api:async url=>{ if(url==='/api/current')return {uid: ++reads===1?'':active}; if(++sends===1)throw Error('offline');return {ok:true}; } };
  const record=vm.runInNewContext('('+source+')',page);
  const snap={conversationId:'s',assistantId:'msg',rateLimited:true,errorCode:6004};
  await record(snap); await Promise.all([record(snap),record(snap)]); await record(snap);
  ok(sends===1 && reads===2,'retry empty identity, coalesce requests and back off');
  t+=3100; await record(snap); await record(snap); ok(sends===2,'retry then deduplicate');
  active='b';page.acCurrentUidPromise=null; await record(snap);ok(sends===3,'per-account signatures');
}
(async()=>{
  ok(folderKey('C:\\Work Space\\X\\',true)===folderKey('c:/work space/x',true),'Windows canonical folder');
  ok(folderKey('/A',false)!==folderKey('/a',false) && !folderKey('cloud://x',false), 'POSIX and non-local');
  await spaces(false);
  if (process.env.WD_TEST_SQLITE_CLI) await spaces(true);
  await limits();
  console.log(`test-stability-data: ${n} passed, 0 failed`);
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>fs.rmSync(tmp,{recursive:true,force:true}));
