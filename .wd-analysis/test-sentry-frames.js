const fs = require('fs');
const os = require('os');
const path = require('path');
const s = require('../scripts/sentry-report.js');

let pass = 0, failed = 0;
function ok(cond, label) {
  if (cond) { pass++; console.log('  ok   ' + label); }
  else { failed++; console.log('  FAIL ' + label); }
}

const stack = [
  'Error: boom',
  '    at inner (/app/src/c.js:30:7)',
  '    at /app/src/b.js:20:5',
  '    at outer (/app/src/a.js:10:2)',
].join('\n');
const f = s.parseStackFrames(stack);
ok(f.length === 3 && f[f.length - 1].function === 'inner' && f[f.length - 1].lineno === 30 && f[f.length - 1].colno === 7, 'V8 标准帧解析且抛出点在最后');
ok(f[0].function === 'outer' && f[0].lineno === 10, '帧顺序由外向内（最外层调用者在第一帧）');
ok(f[1].function === null && f[1].lineno === 20 && f[1].colno === 5, '无函数名的裸路径帧解析正确');
const fn = s.parseStackFrames(['Error: x', '    at tick (node:internal/timers:1:2)'].join('\n'));
ok(fn[0].in_app === false && f[0].in_app === true, 'node:internal 帧 in_app=false，业务文件 in_app=true');
const homeF = s.parseStackFrames(['Error: x', '    at x (' + os.homedir() + '/proj/secret.js:5:6)'].join('\n'));
ok(homeF[0].filename.startsWith('<HOME>') && !homeF[0].filename.includes(os.homedir()), '帧文件名中的本机家目录被脱敏为 <HOME>');
ok(JSON.stringify(s.parseStackFrames('')) === '[]' && JSON.stringify(s.parseStackFrames(null)) === '[]' && JSON.stringify(s.parseStackFrames(123)) === '[]', '空值/非字符串堆栈安全返回空数组');

const ev = s.makeEvent({ message: 'unit', exception: new Error('unit-boom') });
const frames = ev.exception.values[0].stacktrace.frames;
ok(frames.length > 0, 'makeEvent 真实异常携带非空 frames');
ok(typeof ev.extra.stack === 'string' && ev.extra.stack.includes('unit-boom'), '原始 extra.stack 保留向后兼容');
const red = s.makeEvent({ message: 'accessToken: abc123secret', exception: new Error('token=xyz987') });
ok(red.message.indexOf('abc123secret') < 0 && red.exception.values[0].value.indexOf('xyz987') < 0, '消息与异常值中的 token 已脱敏');
const bigStack = 'Error: x\n' + Array.from({ length: 80 }, (_, i) => '    at f' + i + ' (/a.js:' + (i + 1) + ':1)').join('\n');
ok(s.parseStackFrames(bigStack).length === 50, '超长堆栈截断到最多 50 帧');

const src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'sentry-report.js'), 'utf8');
ok(/DEFAULT_DSN = 'https:\/\/[^'@]+@[^']+\/\d+'/.test(src), 'DEFAULT_DSN 为合法 Sentry DSN 格式');
const bin = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'sentry-report.js'));
const bareLf = bin.toString('binary').replace(/\r\n/g, '').split('\n').length - 1;
ok(bareLf === 0, 'sentry-report.js 保持纯 CRLF 行尾');

console.log('test-sentry-frames: ' + pass + ' passed, ' + failed + ' failed');
if (failed) process.exit(1);
