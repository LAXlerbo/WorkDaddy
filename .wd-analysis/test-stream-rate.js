'use strict';
// 事件桥流式采样：只做「正在流式」状态与服务端 usage 缓存命中率，不推算不可靠的 tok/s。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '../scripts/inject.js'), 'utf8').replace(/\r\n/g, '\n');
let passed = 0;
function check(name, ok) { assert.ok(ok, name); passed++; console.log('  ok  ' + name); }

const i = src.indexOf('var streamRate = (function () {');
const j = src.indexOf('try { window.__wbsStreamRate = streamRate; } catch (_) {}', i);
assert(i > 0 && j > i, 'streamRate block not found');
const code = src.slice(i, j);

check('清理阶段销毁旧流式实例', src.includes('window.__wbsStreamRate.destroy()') && src.includes('delete window.__wbsStreamRate'));
check('不读取跨模型 totals.tokPerSec', !code.includes('totals.tokPerSec'));

let bridgeCb = null, unsubCount = 0;
const storage = {};
let clock = 1000;
const step = (ms) => { clock += ms; };
const ctx = {
  window: {
    __wbEventBridge: (cb) => { bridgeCb = cb; return () => { unsubCount++; bridgeCb = null; }; },
  },
  localStorage: { getItem: k => storage[k] || null, setItem: (k, v) => { storage[k] = String(v); } },
  performance: { now: () => clock },
  Date, Math, Number, Object, Array, JSON, String,
  setInterval: () => 1, clearInterval: () => {},
};
vm.runInNewContext(code + '\nthis.streamRate = streamRate;', ctx);
const sr = ctx.streamRate;
const emit = (channel, payload) => bridgeCb && bridgeCb(channel, payload);
const acp = (sessionUpdate, content, messageId) => ({ sessionUpdate, content, messageId });
const usage = (u) => ({ usage: u });

check('订阅事件桥且初始可用', sr.status().available === true && typeof bridgeCb === 'function');
emit('wb:conversation:stateChange', { conversationId: 'c1', from: 'working', to: 'working' });
emit('wb:conversation:promptDispatched', { conversationId: 'c1', prompt: '用户敏感原文', text: '不应计数' });
check('只认 ACP 帧并丢弃含用户原文的通道帧', sr.status().diag.acpFrames === 0 && sr.status().diag.bridgeEvents === 2);

step(200);
emit('wb:conversation:requestUpdate', { conversationId: 'c1', chunk: { update: acp('agent_message_chunk', { type: 'text', text: '这是一段测试回复文本' }, 'm1') } });
check('可见文本帧置流式状态且不推算 tok/s', sr.status().streaming === true && sr.status().tokPerSec === null && sr.status().diag.textFrames === 1);
step(500);
emit('wb:conversation:requestUpdate', { conversationId: 'c1', chunk: { update: acp('agent_message_chunk', { type: 'text', text: '实时追加的可见文本增量' }, 'm1') } });
check('实时字符流速率随增量产生且阶段为文本', sr.status().phase === 'text' && sr.status().charPerSec > 0);
var live = sr.status();
check('实时速率单位换算为 tok/s 且使用校准系数', live.tokPerSec > 0 && Math.abs(live.tokPerSec - live.charPerSec * live.calib) < 1e-9 && live.diag.calib === 0.43);
step(100);
emit('wb:conversation:requestUpdate', { conversationId: 'c1', chunk: { update: acp('agent_thought_chunk', { type: 'text', text: '思考增量' }, 't1') } });
check('思考与正文帧均计入流式字符诊断', sr.status().diag.chars > 0 && sr.status().diag.textFrames === 3);

step(100);
emit('wb:conversation:requestUpdate', { conversationId: 'c1', patches: [usage({
  inputTokens: 1000, outputTokens: 500,
  prompt_cache_hit_tokens: 900, cache_read_input_tokens: 0, prompt_cache_miss_tokens: 100,
})] });
let st = sr.status();
check('离群比率不污染校准系数', sr.status().diag.calib === 0.43);
check('权威 usage 收尾并取缓存同义字段最大值',
  st.streaming === false && st.turns === 1 && Math.abs(st.hitRate - 0.9) < 1e-9 &&
  st.diag.lastUsage.includes('outputTokens=500'));

emit('wb:conversation:requestUpdate', { conversationId: 'c1', patches: [usage({
  inputTokens: 1000, outputTokens: 500,
  prompt_cache_hit_tokens: 900, cache_read_input_tokens: 0, prompt_cache_miss_tokens: 100,
})] });
check('同指纹历史回放不重复累加', sr.status().turns === 1 && Math.abs(sr.status().hitRate - 0.9) < 1e-9);

emit('wb:conversation:requestUpdate', { conversationId: 'c1', chunk: { update: acp('agent_message_chunk', { type: 'text', text: '新一轮' }, 'm2') } });
check('新一轮文本帧恢复流式状态', sr.status().streaming === true);
step(2600);
check('usage 缺失时文本停止 2.5 秒后自动结束流式', sr.status().streaming === false);

emit('wb:conversation:stateChange', { conversationId: 'c2', from: 'idle', to: 'working' });
step(100);
emit('wb:conversation:requestUpdate', { conversationId: 'c2', patches: [usage({
  inputTokens: 200, outputTokens: 999, prompt_cache_hit_tokens: 150, prompt_cache_miss_tokens: 50,
})] });
st = sr.status();
check('切换会话换一本账', st.convId === 'c2' && st.turns === 1 && st.diag.usageFrames === 3 && Math.abs(st.hitRate - 0.75) < 1e-9);

emit('wb:conversation:requestUpdateBatch',{conversationId:'c2',updates:[acp('tool_call_update'),acp('agent_message_chunk','a'),acp('agent_message_chunk','b')]});
check('真实批量帧后续文本不漏报',sr.status().streaming && sr.status().diag.chars===2);
emit('wb:conversation:requestUpdate',{conversationId:'c2',usage:{inputTokens:100}});
check('只有上下文输入的通知不终止流式',sr.status().streaming);
emit('wb:conversation:requestUpdate',{conversationId:'c2',usage:{inputTokens:100,outputTokens:20,prompt_cache_hit_tokens:0}});
check('显式零命中不继承历史命中',sr.status().hitRate===0 && !sr.status().streaming);
emit('wb:conversation:requestUpdate',{conversationId:'c2',usage:{inputTokens:100,outputTokens:30}});
check('缓存未报告不是 0%',sr.status().hitRate===null);
step(2600);
emit('wb:conversation:requestUpdateBatch',{conversationId:'c2',updates:[acp('tool_call_update')]});
const beforeToolCalib=sr.status().diag.calib;
emit('wb:conversation:requestUpdate',{conversationId:'c2',patches:[usage({inputTokens:100,outputTokens:9000,prompt_cache_hit_tokens:0})]});
check('含工具调用的轮次禁止校准系数',sr.status().diag.calib===beforeToolCalib);
emit('wb:conversation:requestUpdateBatch',{conversationId:'c2',updates:[acp('tool_call_update')]});
check('工具调用帧标记工具阶段且不虚构字符速率',sr.status().phase==='tool' && sr.status().tokPerSec===null);
step(8500);check('工具帧超时后自动退出实时态',sr.status().streaming===false && sr.status().phase==='idle');
emit('wb:conversation:stateChange', { conversationId: 'c3', from: 'idle', to: 'working' });
step(100);
emit('wb:conversation:requestUpdate', { conversationId: 'c3', chunk: { update: acp('agent_message_chunk', { type: 'text', text: new Array(701).join('文') }, 'm3') } });
emit('wb:conversation:requestUpdate', { conversationId: 'c3', patches: [usage({ inputTokens: 100, outputTokens: 500, prompt_cache_hit_tokens: 0 })] });
check('纯文本轮按服务端 usage 校准 token/字符系数', sr.status().diag.calib > 0.43 && sr.status().diag.calib <= 0.9);
sr.destroy();sr.destroy();
check('销毁后解绑事件桥且标记不可用', unsubCount === 1 && sr.status().available === false);

console.log(`==== test-stream-rate: ${passed} passed, 0 failed ====`);
