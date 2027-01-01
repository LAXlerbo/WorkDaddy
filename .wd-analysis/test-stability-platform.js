'use strict';
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const read = f => fs.readFileSync(path.join(__dirname, '../scripts', f), 'utf8');
let passed = 0;
function check(cond, name) { assert.ok(cond, name); passed++; }
const iss = read('win/workdaddy.iss');
check(iss.includes('Filename: "{uninstallexe}"') && !/RenameUninstaller|QuietUninstallString|unins000/i.test(iss), 'Inno owns uninstall paths');
check(iss.includes('CurStep = ssDone') && iss.includes("FileExists(ChangeFileExt(Native, '.dat'))"), 'replace legacy pairs only after success');
const close = iss.slice(iss.indexOf('function EnsureWorkBuddyClosed'), iss.indexOf('function ShowElevatedSessionConsent'));
check(iss.includes('ValidateClientSelection(not WizardSilent)') && /if not WizardSilent then\s+MsgBox/.test(close) && /if WizardSilent then\s+begin[^]*?exit;\s+end;[^]*?Choice := ShowWorkBuddyCloseDialog/.test(close), 'unattended install refuses unconfirmed closure');
const files = fs.readdirSync(path.join(__dirname, '../scripts')).filter(f => /\.cmd$/i.test(f)).concat('win/probe/probe-windows.cmd');
check(files.every(f => !/(?<!\r)\n|^\s*rem\s+.*[^\x00-\x7f]|^\s*(?:cd|set) .*\srem\s/im.test(read(f))), 'ASCII batch comments, CRLF and no inline rem');
check(read('make-setup.cmd').includes('cd /d "%~dp0.." || exit /b 1'), 'repository root');
check(!read('build-mac-dmg.sh').includes('local -a matches=()'), 'no embedded alternate launcher discovery');
if (process.platform !== 'win32') {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-apps-'));
  try {
    function add(name) {
      const dir = path.join(tmp, name + '.app/Contents/MacOS');
      fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'Electron'), '', { mode: 0o755 });
    }
    ['WorkBuddy', 'WorkBuddy AI', 'WorkBuddy Code CN', 'WorkBuddy Code AI'].forEach(add);
    function discover(file, profile) {
      const src = read(file).replace(/\r/g, '');
      const fn = src.match(/discover_\w+_app\(\) \{[^]*?\n\}/)[0];
      const script = fn.replaceAll('/Applications/', '"$1"/') + '\nPROFILE=$2; ' + fn.split('(')[0] + ' "$1" || true; printf "%s" "$APP_NAME"';
      return execFileSync('bash', ['-uc', script, 'test', tmp, profile], { encoding: 'utf8' });
    }
    const shells = ['assets/macos-shell/Contents/MacOS/launcher', 'relaunch-with-cdp.sh'];
    for (const f of shells) {
      check(discover(f, 'workbuddy-cn') === 'WorkBuddy', f + ' CN');
      check(discover(f, 'workbuddy-ai') === 'WorkBuddy AI', f + ' AI');
    }
    add('WorkBuddy Enterprise');
    for (const f of shells) check(!discover(f, 'workbuddy-cn'), f + ' genuine ambiguity');
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
console.log(`test-stability-platform: ${passed} passed, 0 failed`);
