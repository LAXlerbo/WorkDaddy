const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');

let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); process.exitCode = 1; }
}

const daemonSrc = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'daemon.js'), 'utf8').replace(/\r\n/g, '\n');

// [A] isCopyableSessionEntry 切片 + 真实硬链接目录 fs.promises.cp 集成验证
function sliceFn(src, signature, nextMarker) {
  const s = src.indexOf(signature);
  const e = src.indexOf(nextMarker, s);
  if (s < 0 || e < s) throw new Error('slice not found: ' + signature);
  return src.slice(s, e);
}
const entryFnSrc = sliceFn(daemonSrc, 'function isCopyableSessionEntry(', '// 复制会话的消息文件：');
const isCopyableSessionEntry = vm.runInNewContext(entryFnSrc + '\nthis.fn = isCopyableSessionEntry;', { fs });

(async () => {
  ok(typeof isCopyableSessionEntry === 'function', 'isCopyableSessionEntry 函数切片可执行');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wd-cp-hl-unit-'));
  try {
    const a = path.join(tmp, 'src-dir'), b = path.join(tmp, 'dst-dir');
    fs.mkdirSync(a); fs.mkdirSync(b);
    fs.writeFileSync(path.join(a, 'linked.txt'), 'same-hardlink-bytes');
    fs.writeFileSync(path.join(a, 'changed.txt'), 'new-version-content');
    fs.writeFileSync(path.join(b, 'changed.txt'), 'old-version-content');
    let hardlinkOk = false;
    try { fs.linkSync(path.join(a, 'linked.txt'), path.join(b, 'linked.txt')); hardlinkOk = true; } catch (_) {}
    if (hardlinkOk) {
      // 不带 inode 保护的原 filter 在 POSIX 会抛 EINVAL（证明测试场景确实覆盖了这个 bug）
      let oldFilterThrew = false;
      try {
        await fs.promises.cp(a, b, { recursive: true, force: true, preserveTimestamps: true,
          filter: (s) => { const st = fs.lstatSync(s); return st.isFile() || st.isDirectory() || st.isSymbolicLink(); } });
      } catch (e) { oldFilterThrew = /EINVAL|cannot be the same/.test(e.message); }
      if (process.platform === 'win32') {
        ok(true, '对照实验：Windows 上 fs.cp 对同 inode 硬链接不保证抛 EINVAL，改为验证修复后行为');
      } else {
        ok(oldFilterThrew, '对照实验：无 inode 保护的原 filter 在同 inode 硬链接上确实抛 EINVAL');
      }
      await fs.promises.cp(a, b, { recursive: true, force: true, preserveTimestamps: true,
        filter: (s, d) => isCopyableSessionEntry(fs, s, d) });
      ok(fs.readFileSync(path.join(b, 'changed.txt'), 'utf8') === 'new-version-content', '新 inode 的变更文件正常覆盖目标目录');
      ok(fs.readFileSync(path.join(b, 'linked.txt'), 'utf8') === 'same-hardlink-bytes', '同 inode 硬链接跳过不报错且内容保持正确');
    } else {
      const inodeFs = { lstatSync(p) {
        const same = String(p).endsWith('linked.txt');
        return { isFile: () => true, isDirectory: () => false, isSymbolicLink: () => false,
          dev: 1, ino: same ? 42 : 43 };
      } };
      ok(isCopyableSessionEntry(inodeFs, path.join(a, 'linked.txt'), path.join(b, 'linked.txt')) === false,
        '同 inode 硬链接被跳过（平台不支持真实硬链接时使用虚拟 fs 验证）');
      ok(isCopyableSessionEntry(inodeFs, path.join(a, 'changed.txt'), path.join(b, 'changed.txt')) === true,
        '不同 inode 的变更文件正常放行');
    }
    // 符号链接判据用虚拟 fs 验证，跨平台不依赖系统创建权限（Windows 需开发者模式）
    const symFs = { lstatSync() { return { isFile: () => false, isDirectory: () => false, isSymbolicLink: () => true }; } };
    ok(isCopyableSessionEntry(symFs, path.join(a, 'link-sym'), path.join(b, 'link-sym')) === true, '符号链接仍放行复制');

    const sockTarget = path.join(tmp, 'fake.sock');
    fs.writeFileSync(sockTarget, 'x');
    const origLstat = fs.lstatSync;
    const fakeFs = { lstatSync(p) { if (String(p).endsWith('.sock')) return { isFile: () => false, isDirectory: () => false, isSymbolicLink: () => false }; return origLstat(p); } };
    ok(isCopyableSessionEntry(fakeFs, sockTarget, path.join(tmp, 'dst.sock')) === false, 'socket/特殊文件仍被拒绝返回 false');
  } finally {
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  }

  // [B] stopActiveGenerationBeforeFastSwitch 行为测试（VM 虚拟时钟调度器）
  const stopBlockSrc = sliceFn(daemonSrc, 'function buildFastSwitchStopExpr()', '// 「快照导航免重启」实验开关（默认开启）');
  const timerStart = daemonSrc.indexOf('function withAccountPrefTimeout(');
  const timerEnd = daemonSrc.indexOf('async function captureAccountPrefSyncSnapshot', timerStart);
  const timerSrc = daemonSrc.slice(timerStart, timerEnd);

  function makeStopHarness({ stopPresentSeq, streamingSeq, mtimeSeq, connected = true, budgetMs = 8000 }) {
    let now = 1000000;
    let seq = 1;
    const timers = new Map();
    function flushDue() {
      for (const [id, item] of [...timers.entries()].sort((a, b) => a[1].at - b[1].at)) {
        if (item.at <= now) { timers.delete(id); item.fn(); }
      }
    }
    let evalCount = 0;
    let mtimeIdx = 0;
    const logs = [];
    const ctx = {
      console, JSON, Object, Array, String, Number, Math,
      Date: { now: () => now },
      setTimeout: (fn, ms) => { const id = seq++; timers.set(id, { fn, at: now + (Number(ms) || 0) }); return id; },
      clearTimeout: (id) => { timers.delete(id); },
      cdp: { connected },
      PROFILE: { dataRoot: '' },
      sessionBodyMtime: () => mtimeSeq[Math.min(mtimeIdx++, mtimeSeq.length - 1)],
      runCdpExpression: async () => {
        const i = evalCount++;
        return { clicked: !!stopPresentSeq[Math.min(i, stopPresentSeq.length - 1)], streaming: !!streamingSeq[Math.min(i, streamingSeq.length - 1)], convId: 'conv-1' };
      },
      log: (m) => logs.push(m),
      sleep: async (ms) => { now += ms; flushDue(); },
      __advance: (ms) => { now += ms; flushDue(); },
    };
    vm.runInNewContext(timerSrc + '\n' + stopBlockSrc + '\nthis.__stop = stopActiveGenerationBeforeFastSwitch;', ctx);
    return { run: () => ctx.__stop({ budgetMs }), logs, getNow: () => now, t0: 1000000 };
  }

  const hA = makeStopHarness({ stopPresentSeq: [true, false, false], streamingSeq: [true, false, false], mtimeSeq: [100, 200, 300, 300] });
  const rA = await hA.run();
  ok(rA.ok === true && rA.stopped === true && rA.convId === 'conv-1', '停止按钮点击并等待流式结束、文件落盘稳定后返回 ok=true stopped=true');
  ok(hA.logs.some((l) => l.includes('切号前已停止当前生成并确认正文落盘稳定')), '成功停止落盘后输出明确后台日志');

  const hB = makeStopHarness({ stopPresentSeq: [false], streamingSeq: [false], mtimeSeq: [1] });
  const rB = await hB.run();
  ok(rB.ok === true && rB.stopped === false && hB.getNow() - hB.t0 < 700, '当前没有在生成回复时不点击停止、仅做快速落盘确认后返回（<700ms）');

  const hC = makeStopHarness({ stopPresentSeq: [true], streamingSeq: [true], mtimeSeq: [100], budgetMs: 4000 });
  const rC = await hC.run();
  ok(rC.ok === false && hC.getNow() - hC.t0 <= 4500, '停止按钮始终不消失时在预算内超时返回 ok=false（不无限卡死切号）');

  const hD = makeStopHarness({ stopPresentSeq: [false], streamingSeq: [false], mtimeSeq: [1], connected: false });
  const rD = await hD.run();
  ok(rD.ok === true && rD.skipped === true, 'CDP 未连接时安全跳过返回 skipped=true');

  // [C] 静态接线守卫：闸门在预同步之前，且仅在免重启开启的手动切号生效
  const swIdx = daemonSrc.indexOf("p === '/api/switch'");
  const swSlice = daemonSrc.slice(swIdx, swIdx + 8000);
  const guardIdx = swSlice.indexOf('await stopActiveGenerationBeforeFastSwitch()');
  const preIdx = swSlice.indexOf('await preSyncBeforeSwitch(');
  ok(guardIdx > 0 && preIdx > guardIdx && swSlice.slice(Math.max(0, guardIdx - 260), guardIdx).includes('readFastSwitchConfig().enabled'), '预同步前先跑停止生成保护且仅在免重启开关开启时触发');

  const onlyCopyableOk = daemonSrc.includes('const onlyCopyable = (src, dest) => isCopyableSessionEntry(fsMod, src, dest);');
  ok(onlyCopyableOk, 'copySessionFiles 的 fs.cp filter 已接入同 inode 跳过逻辑');

  const dBin = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'daemon.js'));
  const dBinStr = dBin.toString('binary'); ok(dBinStr === dBinStr.replace(/\r\n/g, '\n').replace(/\r/g, '\n') || dBinStr === dBinStr.replace(/\r\n/g, '\n').replace(/(?<!\r)\n/g, '\r\n'), 'daemon.js 行尾纯一（跨平台 checkout 不混用 CRLF/LF）');

  console.log('test-switch-settle-hardlink: ' + pass + ' passed, ' + failed + ' failed');
  if (failed) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
