'use strict';
/**
 * Mac launcher 的 plist 路径陈旧守卫（2026-12-07 立档）
 *
 * 真实故障：用户把 app 从 `WorkDaddy 2.app` 重装/改名为 `WorkDaddy.app`，
 * 新旧 daemon 的 version / buildId 完全相同，但 launchd plist 仍指向旧路径。
 * 旧 launcher 的「是否重启 daemon」判断只看 version/buildId ⇒ 判「非旧版」
 * ⇒ 不重启、不重写 plist ⇒ 旧 daemon 被 KeepAlive 保活，仍以失效 __dirname
 * 读取注入脚本 ⇒ ENOENT ⇒ 页面无 .wbs-root / .wbs-fab，悬浮图标消失、
 * 面板打不开。
 *
 * 本套件静态断言 launcher 源码里：
 *   ① 存在「plist 内 daemon.js 路径必须等于当前 SCRIPTS_DIR/daemon.js」的判断；
 *   ② 判断命中时置 PLIST_STALE=1（而不是只打印日志就放过）；
 *   ③ 该判断位于 write_plist 定义之后、重启判断之前（顺序错就不生效）。
 *
 * 跑法：node .wd-analysis/test-mac-launcher-plist.js
 */
const fs = require('fs');
const path = require('path');

const repo = path.resolve(__dirname, '..');
const launch = fs.readFileSync(
  path.join(repo, 'scripts', 'assets', 'macos-shell', 'Contents', 'MacOS', 'launcher'), 'utf8');

let pass = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { pass += 1; console.log('  ok   ' + label); }
  else { failures.push(label); console.log('  FAIL ' + label); }
}

// 关键片段：路径比较 + 置陈旧
const checkRe = /if \[ -f "\$PLIST" \] && ! grep -qF "<string>\$\{SCRIPTS_DIR\}\/daemon\.js<\/string>" "\$PLIST" 2>\/dev\/null; then[\s\S]*?PLIST_STALE=1\nfi/;
const m = launch.match(checkRe);
ok(!!m, 'M1 plist daemon.js 路径与当前 SCRIPTS_DIR 不一致时判定为陈旧');
if (m) {
  ok(/PLIST_STALE=1/.test(m[0]), 'M2 路径陈旧时置 PLIST_STALE=1（会触发重启+重写 plist）');
  ok(/\[\$\(date -u \+%FT%TZ\)\] plist daemon 路径陈旧/.test(m[0]), 'M3 命中时写日志，便于事后排查');
}
const writePlistAt = launch.indexOf('write_plist() {');
const staleAt = launch.indexOf('PLIST_STALE=0');
const restartAt = launch.indexOf('if [ "$STATUS_UP" = "1" ] && {');
ok(writePlistAt >= 0 && staleAt > writePlistAt, 'M4 路径检测在 write_plist 定义之后');
ok(staleAt >= 0 && restartAt > staleAt, 'M5 路径检测在重启判断之前（顺序正确）');
ok(/"\$PLIST_STALE" = "1"/.test(launch.slice(restartAt, restartAt + 400)),
  'M6 重启判断读取 PLIST_STALE（路径陈旧确实能触发重启）');

console.log('\n===== 结果：' + pass + ' 通过 / ' + failures.length + ' 失败 =====');
if (failures.length) {
  console.log('失败项：');
  failures.forEach((f) => console.log('  - ' + f));
  process.exitCode = 1;
}
