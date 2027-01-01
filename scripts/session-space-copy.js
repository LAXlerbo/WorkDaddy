'use strict';

const path = require('node:path');
const { randomUUID } = require('node:crypto');

// Only the cross-account INSERT path uses this adapter. No schema migrations,
// no changes to existing sessions or to an account's own workspace preferences.
const active = "status='active' AND (deleted_at IS NULL OR deleted_at<0) AND (transport IS NULL OR transport='local')";
const writers = new Map();

function insert(table, row, columns) {
  const keys = Object.keys(row).filter(key => columns.has(key));
  return { sql: `INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')});`, params: keys.map(k => row[k]) };
}

function folderKey(value, windows) {
  const raw = String(value || '');
  if (!raw || raw.includes('\0')) return '';
  if (windows) {
    if (!/^(?:[a-z]:[\\/]|[\\/]{2}[^\\/]+[\\/][^\\/]+)/i.test(raw)) return '';
    return path.win32.normalize(raw).replace(/\\+$/, '').toLowerCase();
  }
  if (!path.posix.isAbsolute(raw)) return '';
  return path.posix.normalize(raw).replace(/\/+$/, '') || '/';
}

async function schemaFor(db) {
  const columns = async table => new Set((await db.all(`PRAGMA table_info(${table});`)).map(c => c.name));
  if (!(await columns('sessions')).has('space_id')) return null;
  const spaces = await columns('spaces');
  const folders = await columns('space_folders');
  if (!['id','user_id','status','deleted_at','transport','primary_folder_path','create_folder_path'].every(k => spaces.has(k)) ||
      !['space_id','path'].every(k => folders.has(k))) return null;
  return { spaces, folders };
}

// Resolve source memberships in bounded batches, lazily: a no-op sync which
// reuses existing copies never hits the space tables.
function createSpaceCopyBatch(db, rows, targetUid, windows = process.platform === 'win32') {
  let schema;
  const memberships = new Map();
  const mapped = new Map();
  const key = value => folderKey(value, windows);
  async function load() {
    const capabilities = await schemaFor(db);
    if (!capabilities) return null;
    const ids = [...new Set(rows.map(r => r.id).filter(Boolean))];
    for (let i = 0; i < ids.length; i += 400) {
      const part = ids.slice(i, i + 400);
      const found = await db.all(`SELECT id,user_id,space_id FROM sessions WHERE deleted_at IS NULL AND space_id IS NOT NULL AND id IN (${part.map(() => '?').join(',')});`, part);
      for (const row of found) memberships.set(row.id, row);
    }
    return capabilities;
  }
  async function resolve(member, caps) {
    const [src] = await db.all(`SELECT * FROM spaces WHERE id=? AND user_id=? AND ${active};`, [member.space_id, member.user_id]);
    if (!src || src.primary_library_node_id || (src.source_kind && src.source_kind !== 'user')) return null;
    const folder = src.primary_folder_path || src.create_folder_path;
    const identity = key(folder);
    if (!identity) return null;
    const bindings = await db.all('SELECT * FROM space_folders WHERE space_id=?;', [src.id]);
    if (bindings.some(b => (b.type && b.type !== 'local') || !key(b.path))) return null;
    const targets = await db.all(`SELECT * FROM spaces WHERE user_id=? AND ${active};`, [targetUid]);
    const matches = targets.filter(t => !t.primary_library_node_id && (!t.source_kind || t.source_kind === 'user') &&
      key(t.primary_folder_path || t.create_folder_path) === identity);
    if (matches.length > 1) return null; // No reliable choice between two user-created spaces.
    if (matches.length) return { id: matches[0].id, sourceFolder: folder, targetFolder: matches[0].primary_folder_path || matches[0].create_folder_path, statements: [] };
    const id = randomUUID();
    const now = Date.now();
    const statements = [insert('spaces', {
      id, user_id: targetUid, device_id: src.device_id || '', name: src.name || folder.split(/[\\/]/).filter(Boolean).pop() || 'Folder',
      primary_folder_path: src.primary_folder_path || null, create_folder_path: src.create_folder_path || null,
      pinned: 0, sort_order: null, status: 'active', transport: 'local', source_kind: 'user',
      deleted_at: -1, created_at: now, updated_at: now, last_activity_at: now,
    }, caps.spaces)];
    if (!bindings.some(b => key(b.path) === identity)) bindings.unshift({ path: folder });
    const added = new Set();
    for (const b of bindings) {
      const k = key(b.path);
      if (added.has(k)) continue;
      added.add(k);
      statements.push(insert('space_folders', {
        space_id: id, path: b.path, type: 'local', sort_order: Number(b.sort_order || 0), display_name: b.display_name || null,
      }, caps.folders));
    }
    return { id, sourceFolder: folder, targetFolder: folder, statements };
  }
  return async function insertWithSpace(src, columns, values) {
    if (!src.user_id || src.user_id === targetUid || !targetUid) return false;
    const caps = await (schema ||= load());
    const member = memberships.get(src.id);
    if (!caps || !member || !member.space_id || member.user_id !== src.user_id) return false;
    const write = async () => {
      const plan = mapped.get(member.space_id) || await resolve(member, caps);
      if (!plan) return false;
      // A stale scalar subquery returns NULL, which sessions.space_id permits.
      // A connection-local NOT NULL guard aborts both SQLite backends before any persistent write.
      const eligible = `${active} AND COALESCE(NULLIF(primary_folder_path,''),create_folder_path)=?` +
        (caps.spaces.has('source_kind') ? " AND COALESCE(source_kind,'') IN ('','user')" : '') +
        (caps.spaces.has('primary_library_node_id') ? " AND COALESCE(primary_library_node_id,'')=''" : '');
      const guard = `INSERT INTO temp.copy_guard(space_id) VALUES ((SELECT id FROM spaces
        WHERE id=? AND user_id=? AND ${eligible} AND EXISTS (
          SELECT 1 FROM sessions WHERE id=? AND user_id=? AND deleted_at IS NULL AND space_id=?
        )));`;
      const target = `INSERT INTO temp.copy_guard(space_id) VALUES ((SELECT id FROM spaces WHERE id=? AND user_id=? AND ${eligible}));`;
      const sql = `INSERT INTO sessions (${columns.join(',')},space_id) VALUES (${values.map(() => '?').join(',')},?);`;
      try {
        await db.transaction([
          { sql: 'CREATE TEMP TABLE copy_guard(space_id TEXT NOT NULL);' },
          { sql: guard, params: [member.space_id, member.user_id, plan.sourceFolder, src.id, member.user_id, member.space_id] },
          ...(plan.statements.length ? plan.statements : [{ sql: target, params: [plan.id, targetUid, plan.targetFolder] }]),
          { sql, params: [...values, plan.id] },
        ]);
      } catch (error) {
        if (!/NOT NULL constraint failed: (?:temp\.)?copy_guard\.space_id/.test(error.message)) throw error;
        throw new Error('会话或空间归属已变化，请刷新后重试。', { cause: error });
      }
      mapped.set(member.space_id, { ...plan, statements: [] });
      return true;
    };
    // Serialize space resolution and creation across requests for one target account.
    const pending = (writers.get(targetUid) || Promise.resolve()).then(write, write);
    writers.set(targetUid, pending);
    try { return await pending; }
    finally { if (writers.get(targetUid) === pending) writers.delete(targetUid); }
  };
}

module.exports = { createSpaceCopyBatch, folderKey };
