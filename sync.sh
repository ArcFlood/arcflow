#!/usr/bin/env bash
# Copy global Claude Code workflows from ~/.claude into ./claude, mirroring deletions.
# Plugin caches, sessions, projects and history are left out: they are state, not workflows.
set -euo pipefail

SRC="${CLAUDE_HOME:-$HOME/.claude}"
DEST="$(cd "$(dirname "$0")" && pwd)/claude"

mkdir -p "$DEST/plugins"

for dir in agents commands hooks skills; do
  [ -d "$SRC/$dir" ] && rsync -a --delete --exclude '.DS_Store' "$SRC/$dir/" "$DEST/$dir/"
done

for file in CLAUDE.md settings.json; do
  [ -f "$SRC/$file" ] && cp "$SRC/$file" "$DEST/$file"
done

for file in installed_plugins.json known_marketplaces.json; do
  [ -f "$SRC/plugins/$file" ] && cp "$SRC/plugins/$file" "$DEST/plugins/$file"
done

echo "Synced $SRC -> $DEST"
git -C "$DEST/.." status --short
