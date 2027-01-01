#!/usr/bin/env node
/**
 * Small Sentry envelope client used by the Node/shell/PowerShell entry points.
 * It intentionally has no npm dependency: installers must be able to report
 * before the Electron shell or a package manager is available.
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const https = require('https');
const crypto = require('crypto');
const plat = require('./platform.js');

const DEFAULT_DSN = 'https://bd48bee6c95aecb6aeead25953e79e8e@o4512683011604480.ingest.us.sentry.io/4512683061542913';
const CLIENT = 'workdaddy-sentry/1';
const HOME = os.homedir();
const PROFILE_ID = String(process.env.WBSWITCH_PROFILE || 'workbuddy-cn').trim().toLowerCase();
const CLIENT_VARIANT = PROFILE_ID === 'workbuddy-ai' ? 'workbuddy-ai'
  : PROFILE_ID === 'codebuddy-cn' ? 'codebuddy-cn'
    : PROFILE_ID === 'codebuddy-intl' ? 'codebuddy-intl' : 'workbuddy';
const CLIENT_NAME = CLIENT_VARIANT === 'workbuddy-ai' ? 'WorkBuddy AI'
  : CLIENT_VARIANT === 'codebuddy-cn' ? 'CodeBuddy CN'
    : CLIENT_VARIANT === 'codebuddy-intl' ? 'CodeBuddy' : 'WorkBuddy';
// 平台路径统一由 platform.js 推导（同目录、零 npm 依赖，不违反本文件的「不依赖 npm」约束）。
// 语义与原先的内联写法逐平台一致：Windows %APPDATA% / macOS ~/Library/Application Support。
// Linux 原先落在「非 Windows 即 macOS」分支，会在用户家目录下凭空创建
// ~/Library/Application Support/WorkDaddy，这里改为 $XDG_CONFIG_HOME。
const SHARED_DATA_DIR = process.env.WBSWITCH_SHARED_DATA_DIR
  || path.join(plat.appSupport, 'WorkDaddy');
const DATA_DIR = process.env.WBSWITCH_DATA_DIR || (PROFILE_ID === 'workbuddy-cn'
  ? SHARED_DATA_DIR : path.join(SHARED_DATA_DIR, 'profiles', PROFILE_ID));
const INSTALLATION_ID_FILE = path.join(SHARED_DATA_DIR, 'installation-id');
const OUTBOX_DIR = path.join(DATA_DIR, 'telemetry', 'outbox');
const TELEMETRY_SETTINGS_FILE = path.join(DATA_DIR, 'telemetry-settings.json');
const MAX_OUTBOX_FILES = 50;
const MAX_FLUSH_FILES = 1;
const REQUEST_TIMEOUT_MS = 3000;
const MAX_TEXT = 6000;
const FORCE_SEND_ATTEMPTS = 6;
const FORCE_SEND_DELAYS_MS = [250, 500, 1000, 2000, 3000];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let processInstallationId = null;

function installationId() {
  if (processInstallationId) return processInstallationId;
  const readPersisted = () => {
    const value = fs.readFileSync(INSTALLATION_ID_FILE, 'utf8').trim();
    if (!UUID_PATTERN.test(value)) throw new Error('invalid installation id');
    try { fs.chmodSync(INSTALLATION_ID_FILE, 0o600); } catch (_) {}
    return value.toLowerCase();
  };
  try {
    processInstallationId = readPersisted();
    return processInstallationId;
  } catch (_) {}

  const generated = crypto.randomUUID().toLowerCase();
  let temp = '';
  try {
    fs.mkdirSync(SHARED_DATA_DIR, { recursive: true, mode: 0o700 });
    try { fs.chmodSync(SHARED_DATA_DIR, 0o700); } catch (_) {}
    temp = `${INSTALLATION_ID_FILE}.tmp.${process.pid}.${crypto.randomBytes(4).toString('hex')}`;
    fs.writeFileSync(temp, generated + '\n', { flag: 'wx', mode: 0o600 });
    try {
      // Publish a fully-written inode atomically. Concurrent CN/AI starts either
      // create this link or read the winner; neither can observe a partial ID.
      fs.linkSync(temp, INSTALLATION_ID_FILE);
      try { fs.chmodSync(INSTALLATION_ID_FILE, 0o600); } catch (_) {}
      processInstallationId = generated;
    } catch (error) {
      if (!error || error.code !== 'EEXIST') throw error;
      processInstallationId = readPersisted();
    }
  } catch (_) {
    // Identity is diagnostic only. Never make startup depend on persistence.
    processInstallationId = generated;
  } finally {
    if (temp) try { fs.unlinkSync(temp); } catch (_) {}
  }
  return processInstallationId;
}

function persistentInstallationId() {
  const id = installationId();
  try {
    return fs.readFileSync(INSTALLATION_ID_FILE, 'utf8').trim().toLowerCase() === id ? id : null;
  } catch (_) { return null; }
}

function telemetrySettingsPath(env = process.env) {
  const dataDir = String(env.WBSWITCH_DATA_DIR || DATA_DIR);
  return path.join(dataDir, path.basename(TELEMETRY_SETTINGS_FILE));
}

function telemetryEnvironmentOverride(env = process.env) {
  const value = String(env.WORKDADDY_TELEMETRY || '').trim();
  if (value === '1') return true;
  if (value === '0') return false;
  return null;
}

function readTelemetrySetting(env = process.env) {
  const override = telemetryEnvironmentOverride(env);
  if (override !== null) return override;
  try {
    const value = JSON.parse(fs.readFileSync(telemetrySettingsPath(env), 'utf8'));
    if (value && typeof value.enabled === 'boolean') return value.enabled;
  } catch (_) {}
  return true;
}

function telemetryEnabled(env = process.env) {
  return readTelemetrySetting(env);
}

function setTelemetryEnabled(enabled, env = process.env) {
  if (typeof enabled !== 'boolean') throw new TypeError('telemetry enabled must be boolean');
  const file = telemetrySettingsPath(env);
  const dir = path.dirname(file);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const temp = `${file}.tmp.${process.pid}`;
  fs.writeFileSync(temp, JSON.stringify({ enabled, updatedAt: new Date().toISOString() }) + '\n', { mode: 0o600 });
  try { fs.chmodSync(temp, 0o600); } catch (_) {}
  try {
    fs.renameSync(temp, file);
  } catch (error) {
    // Windows refuses to rename over an existing destination. The setting is
    // small and non-sensitive, so overwrite it only after the atomic attempt.
    if (error && (error.code === 'EEXIST' || error.code === 'EPERM' || error.code === 'ENOTEMPTY')) {
      try {
        fs.copyFileSync(temp, file);
        try { fs.chmodSync(file, 0o600); } catch (_) {}
        fs.unlinkSync(temp);
      } catch (replaceError) {
        try { fs.unlinkSync(temp); } catch (_) {}
        throw replaceError;
      }
    } else {
      try { fs.unlinkSync(temp); } catch (_) {}
      throw error;
    }
  }
  return enabled;
}

function readVersion() {
  try {
    const source = fs.readFileSync(path.join(__dirname, 'daemon.js'), 'utf8');
    const match = source.match(/DAEMON_VERSION\s*=\s*'([^']+)'/);
    return match ? match[1] : 'unknown';
  } catch (_) {
    return 'unknown';
  }
}

function redactText(value) {
  return String(value == null ? '' : value)
    .replaceAll(HOME, '<HOME>')
    .replace(/[A-Za-z]:\\Users\\[^\\\s"']+/gi, 'C:\\Users\\<USER>')
    .replace(/\/Users\/[^/\s"']+/g, '/Users/<USER>')
    .replace(/(authorization\s*[:=]\s*bearer\s+)[^\s"']+/ig, '$1<redacted>')
    .replace(/(["']?(?:accessToken|refreshToken|idToken|token|cookie|password|secret|apiKey|authorization)["']?\s*[:=]\s*["']?)[^"'\s,}]+/ig, '$1<redacted>')
    .replace(/(https?:\/\/[^\s"']+)[?&](?:token|access_token|refresh_token)=[^&\s"']+/ig, '$1<redacted>')
    .slice(0, MAX_TEXT);
}

function sanitize(value, depth = 0) {
  if (depth > 4) return '<depth-limit>';
  if (typeof value === 'string') return redactText(value);
  if (value == null || typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) return value.slice(0, 50).map((item) => sanitize(item, depth + 1));
  if (typeof value === 'object') {
    const result = {};
    for (const [key, item] of Object.entries(value)) {
      if (/token|secret|password|cookie|authorization|credential|private.?key/i.test(key)) {
        result[key] = '<redacted>';
      } else {
        result[key] = sanitize(item, depth + 1);
      }
    }
    return result;
  }
  return redactText(value);
}

function parseDsn(dsn) {
  const url = new URL(dsn);
  const projectId = url.pathname.split('/').filter(Boolean).pop();
  if (!url.username || !projectId || !/^https?:$/.test(url.protocol)) {
    throw new Error('invalid Sentry DSN');
  }
  const endpoint = new URL(`${url.protocol}//${url.host}/api/${projectId}/envelope/`);
  endpoint.searchParams.set('sentry_version', '7');
  endpoint.searchParams.set('sentry_key', decodeURIComponent(url.username));
  endpoint.searchParams.set('sentry_client', CLIENT);
  return endpoint;
}

function eventEnvelope(event) {
  const header = JSON.stringify({ event_id: event.event_id, sent_at: new Date().toISOString() });
  const itemHeader = JSON.stringify({ type: 'event', content_type: 'application/json' });
  return `${header}\n${itemHeader}\n${JSON.stringify(event)}\n`;
}

function sendEvent(event) {
  return new Promise((resolve, reject) => {
    let endpoint;
    try { endpoint = parseDsn(process.env.WORKDADDY_SENTRY_DSN || DEFAULT_DSN); } catch (error) { reject(error); return; }
    const body = eventEnvelope(event);
    const request = https.request({
      method: 'POST',
      hostname: endpoint.hostname,
      port: endpoint.port || 443,
      path: `${endpoint.pathname}${endpoint.search}`,
      timeout: REQUEST_TIMEOUT_MS,
      headers: {
        'content-type': 'application/x-sentry-envelope',
        'content-length': Buffer.byteLength(body),
      },
    }, (response) => {
      response.resume();
      response.on('end', () => {
        if (response.statusCode >= 200 && response.statusCode < 300) resolve();
        else reject(new Error(`Sentry HTTP ${response.statusCode}`));
      });
    });
    request.on('timeout', () => request.destroy(new Error('Sentry request timeout')));
    request.on('error', reject);
    request.end(body);
  });
}

function queueEvent(event) {
  try {
    fs.mkdirSync(OUTBOX_DIR, { recursive: true, mode: 0o700 });
    const file = path.join(OUTBOX_DIR, `${event.event_id}.json`);
    fs.writeFileSync(file, JSON.stringify(event), { mode: 0o600 });
    const files = fs.readdirSync(OUTBOX_DIR).filter((name) => name.endsWith('.json')).sort();
    for (const old of files.slice(0, Math.max(0, files.length - MAX_OUTBOX_FILES))) {
      try { fs.unlinkSync(path.join(OUTBOX_DIR, old)); } catch (_) {}
    }
  } catch (_) {
    // Telemetry must never make installation or startup fail.
  }
}

async function flushOutbox() {
  if (!telemetryEnabled()) return;
  let files;
  try { files = fs.readdirSync(OUTBOX_DIR).filter((name) => name.endsWith('.json')).sort(); } catch (_) { return; }
  for (const name of files.slice(0, MAX_FLUSH_FILES)) {
    const file = path.join(OUTBOX_DIR, name);
    try {
      const event = JSON.parse(fs.readFileSync(file, 'utf8'));
      await sendEvent(event);
      fs.unlinkSync(file);
    } catch (_) {
      break;
    }
  }
}

// 把 V8 的 stack 字符串转成 Sentry 约定的 frames（由外向内：调用者在前、抛出点在最后）。
function parseStackFrames(stack) {
  if (typeof stack !== 'string' || !stack) return [];
  const frames = [];
  for (const rawLine of stack.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line.startsWith('at ')) continue;
    const m = /^at\s+(?:(.+?)\s+\((.+):(\d+):(\d+)\)|(.+):(\d+):(\d+))$/.exec(line);
    if (!m) continue;
    const filename = m[2] || m[5];
    const lineno = Number(m[3] || m[6]);
    const colno = Number(m[4] || m[7]);
    if (!Number.isFinite(lineno) || !Number.isFinite(colno)) continue;
    frames.push({
      filename: redactText(filename).slice(0, 300),
      function: m[1] ? String(m[1]).slice(0, 120) : null,
      lineno,
      colno,
      in_app: !filename.startsWith('node:'),
    });
  }
  return frames.slice(0, 50).reverse();
}

function makeEvent({ stage, message, level = 'error', tags = {}, extra = {}, exception = null, fingerprint = null }) {
  const version = readVersion();
  const event = {
    event_id: crypto.randomUUID().replaceAll('-', ''),
    timestamp: Date.now() / 1000,
    platform: 'node',
    level,
    message: redactText(message || 'WorkDaddy telemetry event'),
    logger: 'workdaddy',
    release: `workdaddy@${version}`,
    user: { id: installationId() },
    tags: sanitize({
      source: 'workdaddy',
      stage: stage || 'unknown',
      client: CLIENT_VARIANT,
      client_name: CLIENT_NAME,
      workbuddy_variant: CLIENT_VARIANT === 'workbuddy-ai' ? 'workbuddy-ai' : CLIENT_VARIANT === 'workbuddy' ? 'workbuddy' : 'other',
      os: process.platform,
      arch: process.arch,
      workdaddy_version: version,
      ...tags,
    }),
    contexts: {
      runtime: { name: 'node', version: process.version },
      os: { name: process.platform, version: os.release() },
      client: { name: CLIENT_NAME, profile: PROFILE_ID, variant: CLIENT_VARIANT },
    },
    extra: sanitize(extra),
  };
  if (exception) {
    const error = exception instanceof Error ? exception : new Error(String(exception));
    event.exception = { values: [{ type: error.name || 'Error', value: redactText(error.message), stacktrace: { frames: parseStackFrames(error.stack) } }] };
    if (error.stack) event.extra.stack = redactText(error.stack);
  }
  if (Array.isArray(fingerprint) && fingerprint.length) event.fingerprint = fingerprint.map((part) => redactText(String(part)).slice(0, 120));
  return event;
}

async function sendEventWithRetry(event, attempts = 1) {
  const maxAttempts = Math.max(1, Math.min(FORCE_SEND_ATTEMPTS, Number(attempts) || 1));
  let lastError;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      await sendEvent(event);
      return;
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, FORCE_SEND_DELAYS_MS[attempt] || 3000));
      }
    }
  }
  throw lastError || new Error('Sentry 上报失败');
}

async function captureEvent(event, { force = false, attempts = 1, startup = false } = {}) {
  if (!force && !telemetryEnabled()) return { disabled: true };
  // 启动器即将退出，优先发送本次故障；超时交给既有离线队列，不让积压拖住错误窗。
  if (!force && !startup) await flushOutbox();
  let timer;
  try {
    const delivery = sendEventWithRetry(event, force ? attempts : 1);
    if (startup) {
      await Promise.race([delivery, new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Startup telemetry timeout')), 2500);
      })]);
    } else await delivery;
    return { sent: true, eventId: event.event_id };
  } catch (error) {
    queueEvent(event);
    return { queued: true, sent: false, eventId: event.event_id, error: redactText(error && error.message) };
  } finally { clearTimeout(timer); }
}

// 原因码既供原生启动器选择提示，也供两个上报入口使用。未知错误不降级、不强制聚合。
const DEFENSIVE_KINDS = new Set(['client-path', 'install-conflict', 'process-identity', 'privilege-stop', 'preserve-lifecycle']);
const STAGE_KINDS = new Map([
  ['windows-launcher-workbuddy-path', 'client-path'],
  ['windows-native-launcher-workbuddy-path', 'client-path'],
  ['windows-native-launcher-daemon-timeout', 'daemon-timeout'],
  ['windows-native-launcher-workbuddy-exit', 'client-exit'],
  ['windows-native-launcher-cdp-timeout', 'cdp-timeout'],
  ['daemon-lock-fallback', 'lock-fallback'],
]);

function startupFailureKind(error, stage) {
  if (error?.startupKind) return error.startupKind;
  if (STAGE_KINDS.has(stage)) return STAGE_KINDS.get(stage);
  // 旧版 helper 没有原因码，仅对启动入口及明确的已知措辞做兼容。超时、CIM 查询失败不是安全中止。
  if (!/^windows-(?:native-)?launcher(?:-|$)/.test(stage || '') || (error?.name && error.name !== 'Error')) return '';
  if (error?.helperStatus != null) return '';
  const text = String(error?.message || error || '');
  if (/^(?:未找到安装时选择的 WorkBuddy 客户端|未找到 WorkBuddy\.exe)/.test(text)) return 'client-path';
  if (/^(?:当前客户端 profile 已由另一目录的 WorkDaddy 运行|存在当前 profile 进程，但没有进程属于已验证安装目录|检测到当前 profile 正从另一安装目录运行)/.test(text)) return 'install-conflict';
  if (/^(?:Cannot verify node process identity for PID |CIM 进程身份字段不完整)|的 Node 入口脚本不匹配/.test(text)) return 'process-identity';
  if (/^(?:无法结束已验证进程|已验证进程 PID=\d+ 未退出)| taskkill 失败 \(code=/.test(text)) return 'privilege-stop';
  if (/^(?:安装文件仍在变化或尚不完整|安装文件不完整|缺少原生启动器)/.test(text)) return 'install-files';
  return '';
}

function reportDiagnostic(message, exception, options) {
  const kind = startupFailureKind(exception || message, options.stage);
  const defensive = DEFENSIVE_KINDS.has(kind);
  const event = makeEvent({
    ...options, message, exception,
    level: exception?.sentryLevel || options.level || (defensive ? 'warning' : 'error'),
    tags: { ...options.tags, ...(kind ? { failure_kind: kind } : {}), ...(defensive ? { defensive: 'true' } : {}) },
    fingerprint: options.fingerprint || (defensive ? ['workdaddy-defensive-stop', kind] : null),
  });
  return captureEvent(event, { startup: options.startup === true });
}

function captureMessage(message, options = {}) {
  return reportDiagnostic(message, null, options);
}

function captureException(error, options = {}) {
  return reportDiagnostic(error?.message || String(error || 'Unknown error'), error, options);
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (!arg.startsWith('--')) continue;
    const key = arg.slice(2);
    if (key === 'dry-run') { args.dryRun = true; continue; }
    if (key === 'force-send') { args.forceSend = true; continue; }
    if (key === 'require-sent') { args.requireSent = true; continue; }
    args[key] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : '';
  }
  return args;
}

async function cli() {
  const args = parseArgs(process.argv.slice(2));
  let message = args.message || '';
  if (args['message-file']) {
    try { message = fs.readFileSync(path.resolve(args['message-file']), 'utf8'); } catch (_) {}
  }
  let extra = {};
  let tags = {};
  try { if (args['extra-json']) extra = JSON.parse(args['extra-json']); } catch (_) {}
  try { if (args['tags-json']) tags = JSON.parse(args['tags-json']); } catch (_) {}
  const event = makeEvent({ stage: args.stage || 'manual', message, level: args.level || 'error', extra, tags });
  if (args.dryRun) {
    process.stdout.write(JSON.stringify(event, null, 2) + '\n');
    return;
  }
  const result = await captureEvent(event, {
    force: !!(args.forceSend || args.requireSent),
    attempts: args.requireSent ? FORCE_SEND_ATTEMPTS : 1,
  });
  process.stdout.write(JSON.stringify(result) + '\n');
  if (args.requireSent && result.sent !== true) process.exitCode = 1;
}

module.exports = {
  persistentInstallationId,
  startupFailureKind,
  parseStackFrames,
  redactText,
  captureMessage,
  captureException,
  flushOutbox,
  makeEvent,
  readTelemetrySetting,
  setTelemetryEnabled,
  telemetryEnvironmentOverride,
  telemetryEnabled,
};

if (require.main === module) {
  cli().catch((error) => {
    try { process.stderr.write(redactText(error && error.message) + '\n'); } catch (_) {}
    process.exitCode = 1;
  });
}
