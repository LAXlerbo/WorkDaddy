'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const contextAudit = require('../scripts/context-audit');
const memoryGovernance = require('../scripts/memory-governance');
const { resolveMemoryPaths } = require('../scripts/memory-paths');
const src = fs.readFileSync(path.join(__dirname, '../scripts/daemon.js'), 'utf8').replace(/\r\n/g, '\n');
const tmp = fs.mkdtempSync(path.join(__dirname, 'tmp-memory-paths-'));
const root = path.join(tmp, 'custom-root');
const ws = path.join(tmp, 'project');
const A = { uid: 'alpha', identitySource: 'page' };
const B = { uid: 'beta', identitySource: 'local' };
let passed = 0;
function check(label, ok) { assert.ok(ok, label); passed++; console.log('  ok   ' + label); }
function put(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}
// 只执行实际体检路由，使用临时根和模拟的身份判定，不加载后台进程。
function route(name) {
  const p = '/api/' + name;
  const start = src.indexOf(`  if (req.method === 'GET' && p === '${p}') {`);
  const end = src.indexOf('\n  }', start);
  const helper = src.match(/async function memoryAuditAccount\(\) \{[\s\S]*?\n\}/)[0];
  assert.ok(start > 0 && end > start);
  const run = new vm.Script(`(async () => {${helper}\n${src.slice(start, end + 4)}\n})()`);
  return async (account, switching = false) => {
    const url = new URL('http://localhost' + p + '?uid=beta&paths=0');
    url.searchParams.set('workspace', ws);
    return run.runInNewContext({ p, url, req: { method: 'GET' }, res: {}, path, contextAudit, memoryGovernance,
      PROFILE: { dataRoot: root }, currentAccountWithPageCheck: async () => account,
      accountSwitchInProgress: switching, log() {}, json(_, code, body) { assert.equal(code, 200, body.error); return body; } });
  };
}
async function main() {
  const context = route('context-audit');
  const audit = route('memory-audit');
  const file = name => path.join(root, name);
  put(file('USER.md'), 'old');
  put(file('MEMORY.md'), 'old-memory');
  put(file('memory/alpha_memory.md'), '1234');
  put(file('memory/beta_memory.md'), '987654321');
  put(file('memory/beta_memory.md.bak'), 'backup');
  put(file('memory/alpha_memory.md.bak'), 'backup');
  put(path.join(ws, '.workbuddy/memory/MEMORY.md'), 'project');
  put(path.join(ws, '.workbuddy/memory/2026-12-01.md'), 'daily');
  const legacy = await audit(A);
  check('旧版平铺文件保留', legacy.scope.layout === 'legacy' && legacy.layers.user.bytes === 10);
  check('旧布局也不汇总其他账号档案', legacy.layers.cloud.bytes === 4 && legacy.backups.length === 1);
  check('未确认账号不使用旧身份', (await context(null)).memory.items.length === 0);
  put(file('storage/user-beta-personal/global/preferences.json'), '{}');
  check('过渡偏好目录不混用平铺身份', (await audit(A)).scope.layout === 'skipped');
  put(file('user-beta-personal/SOUL.md'), 'ABCD');
  put(file('user-beta-personal/MEMORY.md'), 'secret-beta');
  put(file('storage/user-alpha-personal/global/USER.md'), 'not-identity');
  check('只有另一账号个人目录，不回落旧版', (await context(A)).memory.scope.layout === 'skipped');
  fs.mkdirSync(file('user-alpha-personal'));
  const empty = await audit(A);
  check('空目录不回落旧身份且仍统计本账号云档案', empty.scope.partial && empty.injected.count === 2 &&
    empty.layers.cloud.bytes === 4 && empty.layers.project.bytes === 7 && empty.layers.user.bytes === 0 &&
    !empty.layers.identity.files.some(item => item.present) && empty.injected.totalBytes === 11);
  put(file('user-alpha-personal/SOUL.md'), '1234567');
  put(file('user-alpha-personal/USER.md'), '123');
  put(file('user-alpha-personal/BOOTSTRAP.md'), 'ignored');
  put(file('user-alpha-personal/USER.md.bak'), 'backup');
  const ca = (await context(A)).memory;
  const a = await audit(A);
  check('自定义数据根与页面已核实身份', ca.scope.layout === 'personal' && ca.scope.source === 'page');
  check('请求参数不能指定其他账号', ca.items.length === 4 && ca.items.every(x => x.path.startsWith(file('user-alpha-personal'))));
  check('两入口统计一致', ca.items.reduce((n, x) => n + x.bytes, 0) === 10 && a.injected.identityBytes === 10);
  check('缺失 MEMORY 不读根目录', !ca.items.find(x => x.path.endsWith('MEMORY.md')).present && !a.layers.user.files.length);
  check('缺失身份不计入数量', a.injected.count === 4);
  check('只统计本账号档案与副本', a.layers.cloud.bytes === 4 && a.backups.length === 2 && !JSON.stringify(a).includes('beta'));
  check('保留项目与日档', a.layers.project.bytes === 7 && a.layers.daily.bytes === 5);
  const b = await audit(B);
  check('切换后复用可信本地来源', b.scope.source === 'local' && b.layers.user.bytes === 11 && b.layers.cloud.bytes === 9);
  check('不返回完整身份与记忆正文', !JSON.stringify(b).includes('secret-beta') && !JSON.stringify(b).includes('ABCD'));
  check('切回后不复用 B 路径', (await audit(A)).injected.identityBytes === 10);
  for (const [label, account, switching] of [['未识别', null], ['页面冲突', { ...A, pendingSwitch: true }],
    ['断线', { ...A, identitySource: 'none' }], ['切号中', A, true], ['非法路径', { ...A, uid: '../beta' }]]) {
    const r = await audit(account, switching);
    const c = await context(account, switching);
    check(label + ' 跳过个人和云端，保留项目', r.scope.partial && !r.layers.identity.files.length && !r.layers.cloud.files.length &&
      r.layers.project.bytes === 7 && !r.backups.length && c.memory.items.length === 0 && c.memory.scope.partial);
  }
  check('命令行无账号不猜测', resolveMemoryPaths(root).scope.layout === 'skipped');
  check('Markdown 说明跳过范围', memoryGovernance.formatMemoryGovernance(await audit(null)).includes('已跳过账号记忆'));
  check('空列表保持跳过', contextAudit.auditContext({ home: tmp, dataRoot: root, account: A, memoryFiles: [], skillsRoots: [], sessionRoot: null }).memory.items.length === 0);
  fs.symlinkSync(file('user-beta-personal'), file('user-link-personal'), process.platform === 'win32' ? 'junction' : 'dir');
  check('拒绝链接目录', resolveMemoryPaths(root, { ...A, uid: 'link' }).scope.layout === 'skipped');
  fs.linkSync(file('user-beta-personal/MEMORY.md'), file('user-alpha-personal/MEMORY.md'));
  check('拒绝硬链接记忆', !(await audit(A)).layers.user.bytes && (await context(A)).memory.scope.partial);
  const mac = fs.readFileSync(path.join(__dirname, '../scripts/build-mac-dmg.sh'), 'utf8');
  check('mac 打包和预检均已接入', /for f in [^;]*memory-paths\.js/.test(mac) && mac.includes('"$APP/Contents/Resources/scripts/memory-paths.js"'));
}
main().then(() => console.log(`==== test-memory-paths: ${passed} passed, 0 failed ====`)).catch(error => {
  console.error(error); process.exitCode = 1;
}).finally(() => fs.rmSync(tmp, { recursive: true, force: true }));
