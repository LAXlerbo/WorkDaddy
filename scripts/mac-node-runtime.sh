# Shared by the app, installer and manual relaunch. Finder's PATH can omit Node.
# Probe the features used by ck-memory rather than guessing from directory order.
find_node() {
  local f fallback=''
  for f in "$(command -v node 2>/dev/null || true)" \
    "$HOME/.workbuddy/binaries/node/versions/current/bin/node" \
    "$HOME/.workbuddy/binaries/node/versions/"*/bin/node \
    "$HOME/.nvm/versions/node/"*/bin/node \
    /opt/homebrew/bin/node /usr/local/bin/node /usr/bin/node; do
    [ -f "$f" ] && [ -x "$f" ] || continue
    if "$f" --no-warnings -e 'const db = new (require("node:sqlite").DatabaseSync)(":memory:"); db.exec("CREATE VIRTUAL TABLE probe USING fts5(body)"); db.close()' >/dev/null 2>&1; then
      printf '%s\n' "$f"; return 0
    fi
    if [ -z "$fallback" ] && "$f" -v >/dev/null 2>&1; then fallback="$f"; fi
  done
  if [ -n "$fallback" ]; then
    printf '%s\n' 'WorkDaddy: 未找到支持 SQLite 和 FTS5 的 Node.js，记忆库不可用。' >&2
  fi
  printf '%s\n' "$fallback"
}
