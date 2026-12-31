'use strict';
// 回归：models.json 的 apiKey 在 WorkBuddy 5.6+ 是 $wbEncrypted 信封对象，
// 只读消费（无缝预览/展示/模型测试/交接/提炼）必须解密，绝不能把 [object Object] 当密钥。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const lib = require('../scripts/lib.js');
const ckMem = require('../scripts/ck-memory.js');

let pass = 0;
function ok(cond, label) { assert.ok(cond, label); pass++; console.log('  ok   ' + label); }
const src = name => fs.readFileSync(path.join(__dirname, '..', 'scripts', name), 'utf8').replace(/\r\n/g, '\n');

ok(lib.plainModelApiKey('sk-plain-key') === 'sk-plain-key', '字符串 apiKey 原样返回');
ok(lib.plainModelApiKey({ $wbEncrypted: 1, envelope: 'x' }) === '',
  '无法解密的信封返回空串，而不是 "[object Object]"');
ok(lib.plainModelApiKey(undefined) === '' && lib.plainModelApiKey({}) === '', '非字符串/非信封返回空串');

const reveal = lib.sanitizeModel({ id: 'm1', name: 'M1', url: 'https://x/v1/chat/completions', apiKey: 'sk-1234567890' }, { revealKey: true });
ok(reveal.apiKey === 'sk-1234567890', 'sanitizeModel revealKey 返回明文 apiKey');
const masked = lib.sanitizeModel({ id: 'm1', name: 'M1', url: 'https://x/v1/chat/completions', apiKey: 'sk-1234567890' });
ok(!masked.apiKey.includes('123456') && masked.apiKey.length > 0, 'sanitizeModel 默认脱敏仍生效');
ok(!lib.sanitizeModel({ id: 'm1', apiKey: { $wbEncrypted: 1, envelope: 'x' } }, { revealKey: true }).apiKey.includes('object'),
  'sanitizeModel 不会把信封对象暴露成 [object Object]');

const daemon = src('daemon.js');
ok(daemon.includes('plainModelApiKey,') && daemon.includes('const probeKey = plainModelApiKey(model && model.apiKey);') &&
  daemon.includes("if (probeKey) headers.Authorization = 'Bearer ' + probeKey;"),
  'daemon 模型连通测试使用解密后的 apiKey');
const handoff = src('work-handoff.js');
ok(handoff.includes('lib.wdCompatDecryptAuthJson(j)') && handoff.includes("typeof (m && m.apiKey) === 'string'"),
  '交接导出读取 models.json 时先解密 apiKey');
const ck = src('ck-memory.js');
ok(ck.includes('wd.wdCompatDecryptAuthJson(j)') && ck.includes("const key = typeof (m && m.apiKey) === 'string' ? m.apiKey : '';"),
  '记忆提炼读取 models.json 时先解密 apiKey');

// 明文 / 混合 / 坏信封 models.json 兼容性（真实 resolveFactEndpoints 链路）
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-model-key-mix-'));
const dataRoot = path.join(tmp, 'root');
const dataDir = path.join(tmp, 'data');
fs.mkdirSync(dataRoot, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });
ckMem.configure({ dataRoot, dataDir, log: () => {} });
try {
  fs.writeFileSync(path.join(dataRoot, 'models.json'), JSON.stringify([
    { id: 'plain-a', url: 'https://h1.example/v1/chat/completions', apiKey: 'sk-plain-a' },
    { id: 'plain-b', url: 'https://h1.example/v1/chat/completions', apiKey: 'sk-plain-b' },
  ]));
  const plain = ckMem.resolveFactEndpoints();
  ok(plain.length === 2 && plain[0].key === 'sk-plain-a' && plain[1].key === 'sk-plain-b',
    '明文 models.json 完全兼容，同网关多模型都保留');

  const origDecrypt = lib.wdCompatDecryptAuthJson;
  lib.wdCompatDecryptAuthJson = (j) => {
    const walk = (n) => {
      if (Array.isArray(n)) return n.forEach(walk);
      if (!n || typeof n !== 'object') return;
      for (const k of Object.keys(n)) {
        const v = n[k];
        if (v && typeof v === 'object' && v.$wbEncrypted === 1) n[k] = 'sk-decrypted';
        else if (v && typeof v === 'object') walk(v);
      }
    };
    walk(j);
    return j;
  };
  fs.writeFileSync(path.join(dataRoot, 'models.json'), JSON.stringify([
    { id: 'enc-model', url: 'https://h2.example/v1/chat/completions', apiKey: { $wbEncrypted: 1, envelope: 'stub' } },
    { id: 'plain-model', url: 'https://h2.example/v1/chat/completions', apiKey: 'sk-plain-c' },
  ]));
  const mixed = ckMem.resolveFactEndpoints();
  lib.wdCompatDecryptAuthJson = origDecrypt;
  ok(mixed.length === 2 && mixed[0].key === 'sk-decrypted' && mixed[1].key === 'sk-plain-c',
    '明文与加密混合共存，各自正确解析');

  fs.writeFileSync(path.join(dataRoot, 'models.json'), JSON.stringify([
    { id: 'bad-env', url: 'https://h3.example/v1/chat/completions', apiKey: { $wbEncrypted: 1, envelope: 'NOT_BASE64' } },
    { id: 'plain-ok', url: 'https://h3.example/v1/chat/completions', apiKey: 'sk-plain-d' },
  ]));
  const bad = ckMem.resolveFactEndpoints();
  ok(bad.length === 1 && bad[0].model === 'plain-ok' && bad.every(e => !String(e.key).includes('object')),
    '坏信封条目被跳过且不产生 [object Object]，其余明文条目正常');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log('test-model-credential-decrypt: ' + pass + ' passed, 0 failed');
