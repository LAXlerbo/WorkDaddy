'use strict';
// #4 / #5: no desktop client, real processes or network required.
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const vm = require('node:vm');
const { buildOfficialTargetFromBinary, buildTargetFromBinary } = require('../scripts/workbuddy-target.js');
const read = name => fs.readFileSync(path.join(__dirname, '../scripts', name), 'utf8').replace(/\r\n/g, '\n');
const daemon = read('daemon.js');
const launcher = read('win-launcher.js');
function fn(src, name) {
  const match = src.match(new RegExp(`^(?:async )?function ${name}\\([^\\n]*\\) \\{[\\s\\S]*?^\\}`, 'm'));
  assert.ok(match, name);
  return match[0];
}
function between(src, a, b) {
  const start = src.indexOf(a), end = src.indexOf(b, start + a.length);
  assert.ok(start >= 0 && end > start, a);
  return src.slice(start, end);
}
async function simulate(codes) {
  const commands = [];
  const ctx = { IS_WIN: true, Buffer, log() {}, sleep: async ms => assert.equal(ms, 1000),
    runCommand: async (cmd, args) => {
      assert.equal(cmd, 'powershell');
      commands.push(Buffer.from(args.at(-1), 'base64').toString('utf16le'));
      return { code: codes[commands.length - 1] ?? 2 };
    } };
  const result = await vm.runInNewContext([fn(daemon, 'restoreWorkBuddyWindow'), fn(daemon, 'restoreWorkBuddyWindowWhenReady'), 'restoreWorkBuddyWindowWhenReady(123)'].join('\n'), ctx);
  return { result, commands };
}
for (const [label, codes, ok, count] of [
  ['ready', [0], true, 1], ['late window', [2, 2, 0], true, 3],
  ['PowerShell failure is not success', [1, 0], true, 2], ['bounded retries', [], false, 5],
]) test(label, async () => {
  const { result, commands } = await simulate(codes);
  assert.equal(result, ok);
  assert.equal(commands.length, count);
  assert.match(daemon, /await restoreWorkBuddyWindowWhenReady\(child.pid\)/);
});
test('window bridge: filter tray, owned and blank windows; compile on Windows only', async () => {
  const { commands: [ps] } = await simulate([0]);
  assert.match(ps, /owner != targetPid/);
  assert.match(ps, /Electron_NotifyIconHostWindow[\s\S]*?ShowWindowAsync\(hWnd, 0\);[\s\S]*?return true;/);
  assert.match(ps, /!= "Chrome_WidgetWin_1".*GetWindow\(hWnd, 4\)/);
  assert.match(ps, /String.IsNullOrWhiteSpace/);
  assert.doesNotMatch(ps, /GetWindowRect/);
  assert.match(ps, /if \(\[WorkDaddyWindowBridge\]::Restore\(123\)\) \{ exit 0 \}\nexit 2/);
  if (process.platform === 'win32') {
    // Compile only. Never call Restore on a real PID.
    const compile = ps.slice(0, ps.indexOf('\nif ([WorkDaddyWindowBridge]'));
    assert.ok(compile.endsWith("'@"));
    const p = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', compile], { encoding: 'utf8', timeout: 30000 });
    assert.equal(p.status, 0, p.stderr || String(p.error));
  }
});
test('graceful shutdown: only omit explicit Electron helpers, retain unknowns and all-helper fallback', () => {
  const pick = vm.runInNewContext(`(${fn(daemon, 'gracefulWindowCandidates')})`);
  const row = (...args) => ({ ArgumentsSource: 'CommandLineToArgvW', Arguments: ['WorkBuddy.exe', ...args] });
  const helpers = ['gpu-process', 'renderer', 'renderer', 'utility', 'crashpad-handler'].map(t => row('--type=' + t));
  const main = row();
  assert.deepEqual(pick([main, ...helpers]), [main]);
  assert.deepEqual(pick(helpers), helpers);
  const keep = [{}, row('--type=other'), row('--', '--type=renderer'), { Arguments: ['app', '--type=renderer'] }];
  assert.deepEqual(pick([...helpers, ...keep]), keep);
  assert.match(daemon, /for \(const process of gracefulWindowCandidates\(processes\)\) \{\s+const current = revalidateWindowsWorkBuddyProcess/);
});
test('installer defaults: CN 9333, AI unchanged, user overrides win', () => {
  assert.equal(buildOfficialTargetFromBinary({ platform: 'win32', binary: 'C:\\Apps\\WorkBuddy.exe' }).cdp.port, 9333);
  assert.equal(buildOfficialTargetFromBinary({ platform: 'win32', profileId: 'workbuddy-ai', binary: 'C:\\Apps\\WorkBuddyAI.exe' }).cdp.port, 9223);
  for (const platform of ['linux', 'darwin']) {
    const opts = { platform, binary: '/opt/WorkBuddy/workbuddy', home: '/fixture' };
    assert.equal(buildTargetFromBinary(opts).cdp.port, 9333);
    assert.equal(buildTargetFromBinary({ ...opts, cdpPort: 9222 }).cdp.port, 9222);
  }
});
for (const [name, src] of [['daemon', daemon], ['Windows', launcher]]) {
  test(name + ': discard cached 9222 but respect explicit preference', () => {
    const config = src === daemon ? between(src, 'const PROFILE_CDP_PORT =', 'const CDP_PORT_FILE =') : between(src, 'const PROFILE_CDP_PORTS =', 'const CDP_PORT_FILE =');
    const pick = (env, saved) => Array.from(vm.runInNewContext([config, fn(src, 'validCdpPort'), fn(src, 'readCdpPortFile'), fn(src, 'cdpPortCandidates'), 'cdpPortCandidates()'].join('\n'), {
      PROFILE: { id: 'workbuddy-cn' }, process: { env, argv: [] }, CDP_PORT_FILE: 'fake', fs: { readFileSync: () => JSON.stringify({ port: saved }) },
    }));
    const defaults = pick({}, 9222);
    assert.equal(defaults[0], 9333);
    assert.ok(!defaults.includes(9222));
    assert.ok(pick({}, 9228).includes(9228));
    assert.equal(pick({ WBSWITCH_CDP_PORT: '9222' }, 9333)[0], 9222);
  });
}
for (const name of ['relaunch-with-cdp.sh', 'relaunch-with-cdp-linux.sh', 'assets/macos-shell/Contents/MacOS/launcher']) {
  test(name + ': fresh, cache, explicit, busy, exhausted', { skip: process.platform === 'win32' }, t => {
    const src = read(name);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-port-test-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const file = path.join(dir, 'cdp-port.json');
    const defaultPort = src.match(/PROFILE="workbuddy-cn";[^\n]*DEFAULT_CDP_PORT=(\d+)/)[1];
    assert.equal(defaultPort, '9333');
    const get = n => src.match(new RegExp(`^${n}\\(\\) \\{[\\s\\S]*?^\\}`, 'm'))[0];
    const code = [
      'set -eu', 'DATA_DIR="$1"; CDP_PORT_FILE="$1/cdp-port.json"; PORT="$2"; busy="$3"',
      src.match(/^valid_port\(\).*$/m)[0],
      'is_workbuddy_cdp() { return 1; }', 'is_profile_cdp() { return 1; }',
      'port_in_use() { [ "$busy" = all ] || [ "$busy" = "$1" ]; }',
      ...(name.endsWith('launcher') ? [get('persist_cdp_port'), get('cdp_candidates')] : []),
      get('resolve_cdp_port'), 'resolve_cdp_port',
    ].join('\n');
    for (const [pref, saved, busy, expected] of [[defaultPort, 0, '', 9333], [defaultPort, 9222, '9333', 9223], ['9222', 9333, '', 9222], [defaultPort, 9228, '9333', 9228], [defaultPort, 9222, 'all', null]]) {
      const original = JSON.stringify({ port: saved });
      fs.writeFileSync(file, original);
      const run = spawnSync('bash', ['-c', code, 'test', dir, pref, busy], { encoding: 'utf8', timeout: 5000 });
      assert.equal(run.status, expected === null ? 1 : 0, name + ': ' + run.stderr);
      const after = fs.readFileSync(file, 'utf8');
      if (expected === null) assert.equal(after, original);
      else assert.equal(JSON.parse(after).port, expected);
    }
  });
}
