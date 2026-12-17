'use strict';
const assert = require('node:assert/strict');
const src = require('node:fs').readFileSync(require.resolve('../scripts/inject.js'), 'utf8');
function slice(start, end) {
  const i = src.indexOf(start), j = src.indexOf(end, i);
  assert(i > 0 && j > i);
  return src.slice(i, j);
}
const { dailyOverview, copyProgressNote, creditExpiryHint } = new Function('panelText', 'fmtCredits', 'esc', 'fmtDateTime', [
  slice('function dailyOverview(', 'function paintDailyOverview('),
  slice('var observedCopy = null;', 'function renderSwitchFlow('),
  slice('function creditExpiryHint(', 'function nearestCreditExpiry('),
  'return {dailyOverview, copyProgressNote, creditExpiryHint};'
].join('\n'))(zh=>zh, String, String, String);
let passed = 0;
function check(value, expected) { assert.deepStrictEqual(value, expected); passed++; }
const day = '2026-12-15';
const entry = (is_active, date=day, ok=true)=>({growthTodayActive:{ok,date,is_active}});
check(dailyOverview([],day), {count:0, checked:0, active:0, unknown:0});
check(dailyOverview([{checkin:{ok:true}},entry(false),entry(true)],day), {count:3,checked:1,active:1,unknown:1});
check(dailyOverview([entry(true,'2026-12-14'),entry(true,day,false),entry('false')],day).unknown,3);
check(dailyOverview([{checkin:{ok:true,inactive:true}}, {checkin:{ok:true,date:'2026-12-14'}}],day).checked,0);
const job = {id:'a',processed:0,total:15};
check(copyProgressNote(null,0),'');
check(copyProgressNote({...job,total:0},0),'');
check(copyProgressNote(job,0),'');
check(copyProgressNote(job,30000),'已 30 秒未观察到新进展');
job.processed++;
check(copyProgressNote(job,31000),'0 秒前有进展');
check(copyProgressNote(job,34000),'3 秒前有进展');
job.copiedBytes=128;
check(copyProgressNote(job,35000),'0 秒前有进展');
check(copyProgressNote({...job,id:'b'},70000),'');
const now = Date.now();
const segment = (remaining,offset)=>({remaining, expiresAt:now+offset});
check(creditExpiryHint(null,now),'');
check(creditExpiryHint([segment(0,1),segment(8,-1),segment(4,8*86400000)],now),'');
check(creditExpiryHint([segment(5,50),segment(8,10),segment(7,10)],now).includes('>15</span>'),true);
console.log('panel-overview: '+passed+' passed, 0 failed');
