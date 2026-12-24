'use strict';
// 词元写入模型配置：思考模式必须锁定开启，保证 defaultEffort 生效。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { applyRelayModels } = require(path.join(__dirname, '..', 'scripts', 'token-relay.js'));

const root = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
let pass = 0;
const ok = (name, cond) => { assert.ok(cond, name); pass++; console.log('  ✔ ' + name); };

(async () => {
  console.log('== 词元写入模型配置：思考模式锁定 ==');
  const fetchImpl = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ data: [{ id: 'gpt-6-astra' }, { id: 'glm-5.3' }] }),
  });
  const other = { id: 'other-model', name: 'other-model' };
  const parsed = { file: '/tmp/models.json', models: [
    {
      id: 'glm-5.3', name: 'glm-5.3', vendor: 'Custom', url: 'https://api.subnest.top/v1',
      supportsReasoning: true, reasoning: { defaultEffort: 'high', canDisableThinking: true },
    },
    other,
  ] };
  let written = null;
  const result = await applyRelayModels({
    apiKey: 'sk-test-token-relay',
    ids: ['gpt-6-astra', 'glm-5.3'],
    readModelsFile: () => parsed,
    writeModelsFile: (_, models) => { written = models; },
    fetchImpl,
  });
  ok('新增 1 条、覆盖 1 条', result.added === 1 && result.updated === 1);
  const added = written.find(m => m.id === 'gpt-6-astra');
  const updated = written.find(m => m.id === 'glm-5.3');
  for (const [label, rec] of [['新增', added], ['覆盖', updated]]) {
    ok(label + '条目 supportsReasoning=true', rec.supportsReasoning === true);
    ok(label + '条目 canDisableThinking=false', rec.reasoning.canDisableThinking === false);
    ok(label + '条目 defaultEffort=high', rec.reasoning.defaultEffort === 'high');
    ok(label + '条目 supportedEfforts 含 high', rec.reasoning.supportedEfforts.includes('high'));
    ok(label + '条目未设置 onlyReasoning', rec.onlyReasoning === undefined);
  }
  ok('覆盖旧条目时修正了原先的 canDisableThinking=true', updated.reasoning.canDisableThinking === false);
  ok('非词元模型未被改动', written.find(m => m.id === 'other-model') === other);

  console.log('== 面板文案与打包产物同步 ==');
  const src = read('panel-src/js/07g-token.js');
  const bundle = read('scripts/inject.js');
  ok('面板源码标明思考模式锁定开启不可关闭', src.includes('思考模式锁定开启不可关闭'));
  ok('打包产物包含同一说明', bundle.includes('思考模式锁定开启不可关闭'));

  console.log('\n结果: ' + pass + ' pass / 0 fail');
})().catch((e) => { console.error(e); process.exit(1); });
