'use strict';
// Exercise the daemon's actual native projects path, not the extension history adapter.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const vm = require('node:vm');
const judge = require('../scripts/auto-copy-judge');
const transfer = require('../scripts/session-transfer');
const secure = require('../scripts/secure-transfer');
const code = fs.readFileSync(path.join(__dirname, '../scripts/daemon.js'), 'utf8').replace(/\r/g, '');
function daemon(io = fs) {
  const ctx = vm.createContext({ fs: io, path, Buffer, log() {}, ...secure });
  for (const name of ['MAX_SESSION_ID_LENGTH', 'MAX_SESSION_EXPORT_FILES']) {
    vm.runInContext(code.match(new RegExp(`^const ${name} = \\d+;`, 'm'))[0], ctx);
  }
  for (const name of ['isValidSessionId', 'directoryStats', 'measurePathBytes', 'isCopyableSessionEntry',
    'copySessionFiles', 'archiveRelativePath', 'collectSessionArchiveFiles', 'ensureArchiveParentNoFollow',
    'restoreStagedSessionArchiveFiles', 'sessionBodyMtime']) {
    const source = code.match(new RegExp(`^(?:async )?function ${name}\\([^]*?^\\}`, 'm'));
    assert.ok(source, name);
    vm.runInContext(source[0], ctx);
  }
  return ctx;
}
function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-native-projects-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const workspace = '中文 Work Space.v5 (test)';
  const project = path.join(root, 'projects', workspace);
  const text = JSON.stringify({ type: 'message', sessionId: 'original', message: { role: 'user', content: '正文' } }) + '\n';
  const data = Buffer.from([1, 0, 255, 7]);
  fs.mkdirSync(path.join(project, 'original', 'tool-results'), { recursive: true });
  fs.writeFileSync(path.join(project, 'original.jsonl'), text);
  fs.writeFileSync(path.join(project, 'original', 'tool-results', 'a b.bin'), data);
  fs.writeFileSync(path.join(project, 'unrelated.jsonl'), text);
  return { root, project, workspace, text, data };
}
function checkCopy(f, id) {
  assert.equal(fs.readFileSync(path.join(f.project, id + '.jsonl'), 'utf8'), f.text);
  assert.deepEqual(fs.readFileSync(path.join(f.project, id, 'tool-results', 'a b.bin')), f.data);
}
test('native list size, body timestamp, writable and cached snapshots include JSONL and tool results', async t => {
  const f = fixture(t);
  const bytes = Buffer.byteLength(f.text) + f.data.length;
  assert.equal((await judge.readSessionSizes(f.root, ['original'])).get('original'), bytes);
  assert.ok(daemon().sessionBodyMtime(f.root, 'original') > 0);
  const snap = judge.readWritableSnapshot(f.root, 'original');
  assert.equal(snap.totalBytes, bytes);
  assert.equal(snap.transcriptKey, `projects/${f.workspace}/__session__.jsonl`);
  assert.equal(snap.records.length, 1);
  assert.equal(judge.readJudgedSnapshot(f.root, 'original').files.size, 2);
  fs.appendFileSync(path.join(f.project, 'original.jsonl'), f.text);
  assert.equal(judge.readJudgedSnapshot(f.root, 'original').records.length, 2);
});
test('both copy modes keep native tool results and the transcript together', async t => {
  const f = fixture(t), api = daemon();
  for (const id of ['manual', 'automatic']) {
    const result = await api.copySessionFiles(f.root, 'original', id, [], { skipWorkspaceSessions: id === 'automatic' });
    assert.equal(result.failed, 0);
    assert.equal(result.copiedBytes, Buffer.byteLength(f.text) + f.data.length);
    checkCopy(f, id);
  }
});
test('native project paths survive real WDS export and staged restore to a fresh ID', async t => {
  const f = fixture(t), api = daemon();
  const files = api.collectSessionArchiveFiles(f.root, 'original');
  assert.equal(files.length, 2);
  const archive = path.join(f.root, 'test.wds');
  await transfer.writeSessionTransfer(archive, [{ record: { id: 'original' }, files }], 'fixture-password');
  const decoded = await transfer.readSessionTransfer(archive, 'fixture-password', path.join(f.root, 'staging'));
  await api.restoreStagedSessionArchiveFiles(f.root, decoded.sessions[0], 'restored');
  checkCopy(f, 'restored');
  checkCopy(f, 'original');
});
test('an unrelated dangling project link cannot abort copying later workspaces', async t => {
  const f = fixture(t), projects = path.dirname(f.project);
  const io = Object.create(fs);
  // Deterministic ordering without OS-specific symlink privileges on Windows.
  io.readdirSync = (dir, opts) => {
    const entries = fs.readdirSync(dir, opts);
    if (dir !== projects) return entries;
    return [opts?.withFileTypes ? { name: 'dangling', isDirectory: () => false, isSymbolicLink: () => true } : 'dangling', ...entries];
  };
  const result = await daemon(io).copySessionFiles(f.root, 'original', 'after-link');
  assert.equal(result.copied, 2);
  assert.equal(result.failed, 0);
  checkCopy(f, 'after-link');
});
test('a projects enumeration failure is partial, not a successful empty copy', async t => {
  const f = fixture(t);
  const io = Object.create(fs);
  io.readdirSync = () => { throw Object.assign(Error('fixture denied'), { code: 'EACCES' }); };
  const result = await daemon(io).copySessionFiles(f.root, 'original', 'partial');
  assert.equal(result.failed, 1);
});
test("manual copy reports incomplete files and missing source rows separately", async () => {
  const start = code.indexOf("if (req.method === 'POST' && p === '/api/sessions/copy')");
  const route = code.slice(start, code.indexOf("\n  }", start) + 4);
  const ctx = { req: { method: "POST" }, p: "/api/sessions/copy", res: {}, accountSwitchInProgress: false,
    readBody: async () => ({ ids: ["one", "two", "gone"], targetUid: "dest" }), normalizeSessionIdBatch: ids => ids,
    sqlPlaceholders: () => "?,?,?", sqliteQuery: async () => [{ id: "one" }, { id: "two" }], copySpaceWriter: () => null,
    copySessionRecord: async row => ({ status: row.id === "one" ? "skipped" : "partial" }),
    json: (_, status, body) => ({ status, ...body }) };
  const run = vm.runInNewContext("(async function(){" + route + "})", ctx);
  const failed = await run();
  assert.deepEqual([failed.status, failed.ok, failed.code, failed.copied, failed.partial, failed.missing],
    [409, false, "SESSION_COPY_INCOMPLETE", 1, 1, 1]);
  ctx.readBody = async () => ({ ids: ["one", "two"], targetUid: "dest" });
  ctx.copySessionRecord = async () => ({ status: "copied" });
  const done = await run();
  assert.deepEqual([done.status, done.ok, done.copied], [200, true, 2]);
});
