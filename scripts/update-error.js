'use strict';

/*
 * 更新检查失败的分类与文案（纯模块：无 fs / 无网络 / 无副作用）。
 *
 * 病灶：daemon 的 catch 把 `Releases API 403` 先交给网页兜底，网页兜底再超时后
 * 用**后一个**错误（timeout）生成文案 ⇒ 面板显示「连接 GitHub 超时」，
 * 而真正原因是匿名 API 限流。用户按提示反复重试只会继续 403。
 *
 * 纪律：403 这类根因错误必须优先于兜底通道的次级错误，且 `status` 与文本两种
 * 入口都要能识别（现有调用点大多只传 e.message，不传 status）。
 */

const RATE_LIMIT_PATTERN = /rate\s*limit|Releases API\s+403|\b403\b/i;
const NOT_FOUND_PATTERN = /Releases API\s+404|\b404\b|no release|无\s*Release/i;
const NETWORK_PATTERN = /timeout|ETIMEDOUT|handshake|ECONNRESET|ECONNREFUSED|EAI_AGAIN|ENOTFOUND|EPIPE|socket\s+hang\s+up|network/i;

function isRateLimitError(detail, status) {
  return status === 403 || RATE_LIMIT_PATTERN.test(String(detail || ''));
}

/** 网络本身不通（而非 GitHub 拒绝/限流）：这时网页兜底也是白等一次超时。 */
function isNetworkFailure(err) {
  const text = String((err && err.message) || err || '');
  return NETWORK_PATTERN.test(text);
}

function updateApiErrorText(detail, status) {
  const text = String(detail || '');
  if (isRateLimitError(text, status)) {
    return 'GitHub API 被限流（匿名 60 次/小时，按出口 IP 共享），可配置 github-token.txt 或稍后再试';
  }
  if (status === 404 || NOT_FOUND_PATTERN.test(text)) {
    return '仓库不可见或暂无 Release（404）';
  }
  if (NETWORK_PATTERN.test(text)) {
    return '连接 GitHub 超时（网络或代理不稳定），请稍后再试';
  }
  return text ? '检查失败：' + text : '检查失败';
}

module.exports = {
  RATE_LIMIT_PATTERN,
  NOT_FOUND_PATTERN,
  NETWORK_PATTERN,
  isRateLimitError,
  isNetworkFailure,
  updateApiErrorText,
};
