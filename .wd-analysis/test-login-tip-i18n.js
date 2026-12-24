'use strict';
// 登录方式「优缺点悬停提示」的 i18n 回归测试（纯 Node，不需要 WorkBuddy / CDP）。
//
// 为什么必须测：inject.js 的翻译器是「按位置最长匹配」的扫描器（wbsTranslateString），
// 中文串里只要嵌了一个短词典项（比如 '重启'、'下载'），就会被撕成中英混合。
// 所以新增长句必须整句入词典，且翻完不能残留任何 CJK 字符。
//
// 用法: node D:\WorkDaddy\.wd-analysis\test-login-tip-i18n.js
const fs = require('fs');
const path = require('path');

const INJECT = process.argv[2] || path.join(__dirname, '../scripts/inject.js');
const src = fs.readFileSync(INJECT, 'utf8').split(/\r?\n/);

function indexOfLine(re, from) {
  for (let i = from || 0; i < src.length; i++) if (re.test(src[i])) return i;
  return -1;
}
const dictStart = indexOfLine(/var WBS_I18N_EN = \{/);
const dictEnd = indexOfLine(/^\s*\};\s*$/, dictStart + 1);
const matcherStart = indexOfLine(/var wbsI18nMatchers = null;/);
const matcherEnd = indexOfLine(/function wbsIsBuiltinAutomation/, matcherStart);

if (dictStart < 0 || dictEnd < 0 || matcherStart < 0 || matcherEnd < 0) {
  console.error('抽取失败: dict=' + dictStart + '..' + dictEnd + ' matcher=' + matcherStart + '..' + matcherEnd);
  process.exit(1);
}

// eslint-disable-next-line no-new-func
const translate = new Function(
  src.slice(dictStart, dictEnd + 1).join('\n') + '\n' +
  src.slice(matcherStart, matcherEnd).join('\n') + '\n' +
  'return wbsTranslateString;'
)();

const CJK = /[\u4e00-\u9fff]/;
let pass = 0, fail = 0;
const check = (name, zh, expect) => {
  const got = translate(zh, 'en');
  const ok = !CJK.test(got) && (expect === undefined || got === expect);
  if (ok) { pass++; console.log('  ✔ ' + name); }
  else { fail++; console.log('  ✘ ' + name + '\n      in : ' + JSON.stringify(zh) + '\n      out: ' + JSON.stringify(got) + (expect !== undefined ? '\n      exp: ' + JSON.stringify(expect) : '')); }
  return got;
};

console.log('== 登录新账号弹窗文案（必须整句命中、零 CJK 残留）==');
check('弹窗标题', '登录新账号', 'Sign in to a new account');
check('方式标题', '无感添加', 'Add without switching');
check('方式描述', '在浏览器扫码授权，只添加账号，不切换当前账号', 'Scan in your browser to add an account without switching.');
check('手动路径提示',
  '需要客户端原生登录时，请从客户端头像菜单进入账号切换；该方式会撤销当前会话，且不会自动同步会话',
  'To use the client native sign-in, open the account switcher from the profile menu; it revokes the current session and does not sync conversations automatically.');
check('授权状态', '请在浏览器扫码授权，完成后账号将加入列表', 'Scan the code in your browser to add the account.');
check('添加完成', '账号已加入列表，未切换当前账号', 'Account added. Your current account has not changed.');
check('浏览器失败', '无法打开授权页，请检查默认浏览器后重试', 'Could not open the authorization page. Check your default browser and try again.');
check('超时', '登录超时，请重新发起', 'Login timed out. Please try again.');
check('重试', '网络暂时失败，正在重试…', 'Network error. Retrying…');

console.log('== 方案 D/D1：会话同步「分叉」与「两边都改过」的文案必须分开 ==');
check('分叉标题', '会话同步完成，有会话两边分叉', 'Session sync complete with branched sessions');
// 2026-09-21 补：上面这条原先写作「有会话分叉」，而 inject.js 源码里用的是「有会话两边分叉」——
// 词典 key 对不上 ⇒ 英文界面下这句一直漏译，而本测试**直接拿词典 key 当输入，根本测不出来**。
// 这里改成「从 inject.js 里取出真正在用的那一句」再翻，把测试输入与源码绑死。
const titleLiteral = (src.join('\n').match(/'(会话同步完成，有会话[^']*)'/) || [])[1] || '';
const titleOut = translate(titleLiteral, 'en');
if (titleLiteral && !CJK.test(titleOut)) { pass++; console.log('  ✔ 源码里真正在用的分叉标题可翻译（' + titleLiteral + '）'); }
else { fail++; console.log('  ✘ 源码在用的分叉标题漏译: ' + JSON.stringify(titleLiteral) + ' -> ' + JSON.stringify(titleOut)); }
check('分叉明细片段', ' 个会话两边各自分叉，已保留双方，未覆盖任何一边',
  ' session(s) branched on both sides; both copies were kept and neither was overwritten');
// 实测形态：面板是把 route + ' · N ' + 片段 拼起来再交给翻译器的，所以必须按**拼接后**的样子验
const divergentDetail = 'A → B · 3 个会话两边各自分叉，已保留双方，未覆盖任何一边';
const divergentOut = translate(divergentDetail, 'en');
if (!CJK.test(divergentOut)) { pass++; console.log('  ✔ 分叉明细拼起来零 CJK 残留\n    ' + divergentOut); }
else { fail++; console.log('  ✘ 分叉明细仍有中文: ' + JSON.stringify(divergentOut)); }
// 旧文案不能被新词典项撕坏（最长匹配，长短两条必须同时成立）
const legacyDetail = 'A → B · 2 个会话两边都修改过，未覆盖任何一边';
const legacyOut = translate(legacyDetail, 'en');
if (!CJK.test(legacyOut)) { pass++; console.log('  ✔ 旧「两边都修改过」文案未被新词典项撕坏\n    ' + legacyOut); }
else { fail++; console.log('  ✘ 旧文案被撕坏: ' + JSON.stringify(legacyOut)); }

console.log('== 逐句扫描：登录弹窗里实际出现的中文全部可翻译 ==');
const startLine = indexOfLine(/function openLoginChoice\(/);
const endLine = indexOfLine(/function startSeamlessLogin\(/, startLine);
if (startLine < 0 || endLine <= startLine) throw new Error('没有找到登录弹窗');
const literals = [];
src.slice(startLine, endLine).forEach(line => {
  for (const m of line.matchAll(/'([^'\n]*)'/g)) {
    const v = m[1];
    if (!/[\u4e00-\u9fff]/.test(v)) continue;
    if (v.indexOf('<') >= 0) {
      for (const t of v.matchAll(/>([^<>]*[\u4e00-\u9fff][^<>]*)</g)) literals.push(t[1].trim());
    } else literals.push(v);
  }
});
if (literals.length < 6) throw new Error('登录提示抽取不完整: ' + literals.length);
const joined = literals.join(' ');
const joinedOut = translate(joined, 'en');
if (!CJK.test(joinedOut)) { pass++; console.log('  ✔ 拼接后零 CJK 残留'); console.log('    ' + joinedOut); }
else { fail++; console.log('  ✘ 拼接后仍有中文: ' + JSON.stringify(joinedOut)); }

console.log('\n结果: ' + pass + ' pass / ' + fail + ' fail');
process.exit(fail ? 1 : 0);
