'use strict';
// P0-2：共享 ck.db 的跨会话记忆必须按官方 workbuddy.db 的 sid → user_id 隔离。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const ck = require('../scripts/ck-memory');
const inh = require('../scripts/memory-inheritance');
const tmp = fs.mkdtempSync(path.join(__dirname, 'memory-isolation-fixture-'));
const dataDir = path.join(tmp, 'ck-memory');
fs.mkdirSync(dataDir, { recursive: true });
const now = Date.now();
let passed = 0;
function check(name, ok) { assert.ok(ok, name); passed++; console.log('  ok  ' + name); }
function api(sub) {
  let body;
  const res = { setHeader() {}, end(text) { body = text; }, writeHead() {} };
  const [p, qs] = sub.split('?');
  ck.handleApi({ method: 'GET', url: '/api/ck-memory/' + sub }, res, '/api/ck-memory/' + p);
  return body ? JSON.parse(body) : {};
}

// 官方库：两个账号，含已删除与后台自动化会话；orphan 不在官方库里。
const off = new DatabaseSync(path.join(tmp, 'workbuddy.db'));
off.exec('CREATE TABLE sessions(id TEXT PRIMARY KEY, user_id TEXT, title TEXT, deleted_at INTEGER, is_background_automation INTEGER)');
const addOff = off.prepare('INSERT INTO sessions VALUES(?,?,?,?,?)');
for (const [sid, uid, del, auto] of [
  ['a1', 'A', null, 0], ['a2', 'A', null, 0], ['a_del', 'A', now, 0], ['a_auto', 'A', null, 1],
  ['b1', 'B', null, 0], ['b2', 'B', null, 0],
]) addOff.run(sid, uid, sid, del, auto);
off.close();

ck.configure({ dataRoot: tmp, dataDir, log: () => {} });
const db = ck._internal.open();
const insSeg = db.prepare('INSERT INTO seg(sid,seq,ts,role,kind,text,h,dup,last_ts,pri,noise) VALUES(?,?,?,?,?,?,?,?,?,?,?)');
const insFts = db.prepare('INSERT INTO seg_fts(rowid,big) VALUES(?,?)');
const segRows = [
  ['a1', 'ABC-991122 账号 A 的会话 a1 记录，尾款 USD 231472 未付'],
  ['a2', 'ABC-991122 账号 A 的会话 a2 记录，约定使用本地备份'],
  ['b1', 'ABC-991122 账号 B 的会话 b1 记录，属于另一个账号'],
  ['b2', 'ABC-991122 账号 B 的会话 b2 记录，另有完全不同的安排'],
  ['a_del', 'ABC-991122 已删除会话里的残留内容'],
  ['a_auto', 'ABC-991122 后台自动化会话内容'],
  ['orphan', 'ABC-991122 无官方归属会话的内容'],
];
for (const [sid, text] of segRows) {
  const info = insSeg.run(sid, 1, now, 'user', 'user', text, 'h_' + sid, 1, now, 1, 0);
  insFts.run(info.lastInsertRowid, ck.bigram(text));
}
const insFact = db.prepare('INSERT INTO fact(sid,text,h,valid_from,created_at) VALUES(?,?,?,?,?)');
const insFactFts = db.prepare('INSERT INTO fact_fts(rowid,big) VALUES(?,?)');
const insEnt = db.prepare('INSERT INTO ent(sid,fact_id,ent,norm,n) VALUES(?,?,?,?,?)');
for (const [sid, text] of [
  ['a2', 'ABC-991122 账号 A 的事实：尾款已付'],
  ['b2', 'ABC-991122 账号 B 的事实：私有结论'],
  ['orphan', 'ABC-991122 无归属事实：不应出现'],
]) {
  const info = insFact.run(sid, text, 'fh_' + sid, now, now);
  insFactFts.run(info.lastInsertRowid, ck.bigram(text));
  insEnt.run(sid, info.lastInsertRowid, 'ABC-991122', 'abc991122', 1);
}

const A_TEXT = /账号 A|本地备份|尾款已付/;
const B_ONLY = /账号 B|另一个账号|完全不同的安排|私有结论/;
const FOREIGN_TEXT = /已删除会话|后台自动化|无官方归属|无归属事实|不应出现/;

async function main() {
  check('默认开启全局互通（长期懒人模式）', !!inh.globalInfo(dataDir) && inh.globalInfo(dataDir).expiresAt === 0);
  inh.setGlobal(dataDir, { enabled: false }); // 关闭全局互通，验证按账号隔离语义
  const owners = ck._internal.accountOwners({ fresh: true });
  check('官方会话按 user_id 建立归属索引', owners.bySid.get('a1') === 'A' && owners.bySid.get('b1') === 'B');
  check('已删除、后台自动化与无官方记录会话不纳入归属', !owners.bySid.has('a_del') && !owners.bySid.has('a_auto') && !owners.bySid.has('orphan'));
  const scopeA = ck._internal.accountScope('a1', { fresh: true });
  check('账号 A 作用域只包含 a1/a2', scopeA.uid === 'A' && [...scopeA.sids].sort().join(',') === 'a1,a2');
  check('归属未知时 fail closed', !ck._internal.accountScope('orphan', { fresh: true }).known);

  const injA = ck.searchForPrompt('ABC-991122 尾款', { sid: 'a1', max: 10, chars: 4000, gap: true, crossOnly: false });
  check('自动带入命中同账号跨会话记录（正向，不空跑）', injA.items.length >= 1 && injA.items.some(x => x.other === true && /本地备份/.test(x.text)));
  check('自动带入不含另一账号/删除/后台/无归属内容', injA.items.every(x => !B_ONLY.test(x.text) && !FOREIGN_TEXT.test(x.text)));
  const injB = ck.searchForPrompt('ABC-991122 尾款', { sid: 'b1', max: 10, chars: 4000, gap: true, crossOnly: false });
  check('切到账号 B 仅能取到 B 的内容', injB.items.length >= 1 && injB.items.length >= 1 && injB.items.every(x => !A_TEXT.test(x.text) && !FOREIGN_TEXT.test(x.text)) && injB.items.some(x => B_ONLY.test(x.text)));
  const injOrphan = ck.searchForPrompt('ABC-991122 尾款', { sid: 'orphan', max: 10 });
  check('归属不明会话不发自动带入', injOrphan.items.length === 0 && injOrphan.reason === 'account-unknown');

  const factsA = ck._internal.searchFacts('a1', 'ABC-991122', 20, { crossSid: true });
  check('跨会话事实检索排除 B 与无归属事实', factsA.items.length === 1 && factsA.items[0].sid === 'a2' && A_TEXT.test(factsA.items[0].text));
  check('无归属 SID 的跨会话事实检索为空', ck._internal.searchFacts('orphan', 'ABC-991122', 20, { crossSid: true }).items.length === 0);
  const entsA = ck.entityList('a1', { crossSid: true });
  check('实体清单按账号范围统计', entsA.items.length === 1 && entsA.items[0].ent === 'ABC-991122' && entsA.items[0].n === 1);
  check('无归属 SID 的实体清单为空', ck.entityList('orphan', { crossSid: true }).items.length === 0);
  const entFactsA = ck.factsByEnt('a1', 'ABC-991122', { crossSid: true });
  check('按实体取事实只返回同账号', entFactsA.items.length === 1 && entFactsA.items[0].sid === 'a2');
  check('无归属 SID 按实体取事实为空', ck.factsByEnt('orphan', 'ABC-991122', { crossSid: true }).items.length === 0);

  fs.writeFileSync(path.join(dataDir, 'ck-memory', 'bind.json'), JSON.stringify({ sid: 'a1', at: Date.now(), pid: process.pid }));
  const elsewhere = ck.factCountElsewhere('ABC-991122');
  check('MCP 跨会话计数只数同账号其他会话', elsewhere.count === 1 && elsewhere.sids.every(x => x.short.startsWith('a')));

  const panelFacts = api('facts?limit=50');
  check('面板无 sid 事实清单不泄露 B 或无归属', panelFacts.items.length === 1 && panelFacts.items[0].sid === 'a2');
  const panelEntities = api('entities?limit=50');
  check('面板无 sid 实体清单不泄露 B 或无归属', panelEntities.items.length === 1 && panelEntities.items[0].n === 1);
  const panelEntFacts = api('ent-facts?ent=ABC-991122');
  check('面板无 sid 按实体取事实不泄露 B 或无归属', panelEntFacts.items.length === 1 && panelEntFacts.items[0].sid === 'a2');
  const panelSearch = api('facts?q=ABC-991122&limit=50');
  check('面板无 sid 跨会话事实搜索不泄露 B 或无归属', panelSearch.items.length === 1 && panelSearch.items[0].sid === 'a2');
  check('以上所有结果均未出现跨账号文本', !JSON.stringify([injA, injB, factsA, entFactsA, panelFacts, panelSearch]).includes('账号 B 的事实'));
}

main().then(() => console.log(`==== test-memory-account-isolation: ${passed} passed, 0 failed ====`))
  .catch(e => { console.error(e); process.exitCode = 1; })
  .finally(() => {
    // Windows 上 SQLite 句柄释放有延迟，删临时目录可能 EBUSY/EPERM；
    // 清理失败不能掩盖真实测试结论，重试一次后静默放弃残留目录。
    for (let i = 0; i < 2; i++) {
      try { fs.rmSync(tmp, { recursive: true, force: true }); break; }
      catch (_) {}
    }
  });
