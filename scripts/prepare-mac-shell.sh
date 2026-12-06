#!/usr/bin/env bash
# 从版本化的壳骨架重建 WorkDaddy.app（CI / 全新 clone 用）
# ============================================================
# 背景：WorkDaddy.app 被 .gitignore 排除，仓库里只有 scripts/assets/macos-shell
#       这份最小骨架（launcher / Info.plist）。builtin 壁纸、主题、图标、全部 JS
#       运行时代码都取自仓库 scripts/，由 build-mac-dmg.sh 覆盖；ws 依赖按
#       scripts/package.json + package-lock.json 现场 npm ci 安装（可复现）。
# 用法: bash scripts/prepare-mac-shell.sh [--force]
#       --force 时覆盖已存在的 WorkDaddy.app。
set -euo pipefail

DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$DIR"

SHELL_DIR="scripts/assets/macos-shell"
APP="WorkDaddy.app"
FORCE="${1:-}"

if [ -d "$APP" ] && [ "$FORCE" != "--force" ]; then
  echo "==> $APP 已存在，跳过（需要重建请加 --force）"
  exit 0
fi

for f in "$SHELL_DIR/Contents/MacOS/launcher" "$SHELL_DIR/Contents/Info.plist"; do
  if [ ! -f "$f" ]; then
    echo "错误：壳骨架缺少 $f" >&2
    exit 1
  fi
done

# 不用 rm -rf 整目录：沙箱环境可能拦截；mkdir -p + cp 覆盖即可，
# 残留的旧 JS 由 build-mac-dmg.sh 的白名单覆盖逻辑接管。
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/scripts"
cp "$SHELL_DIR/Contents/MacOS/launcher" "$APP/Contents/MacOS/launcher"
cp "$SHELL_DIR/Contents/Info.plist" "$APP/Contents/Info.plist"

# 内置 ws 依赖：按锁文件现场安装到壳内，避免把 node_modules 提交进仓库。
if [ ! -f "$APP/Contents/Resources/scripts/node_modules/ws/package.json" ]; then
  echo "==> 安装内置依赖（ws，按 scripts/package-lock.json 锁定版本）"
  (cd scripts && npm ci --ignore-scripts --no-audit --no-fund)
  cp -R scripts/node_modules "$APP/Contents/Resources/scripts/node_modules"
fi
chmod 755 "$APP/Contents/MacOS/launcher"
chmod 644 "$APP/Contents/Info.plist"

echo "==> 壳骨架已重建: $APP ($(du -sh "$APP" | awk '{print $1}'))"
echo "    launcher 权限: $(stat -f '%Sp' "$APP/Contents/MacOS/launcher")"
