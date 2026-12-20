#!/usr/bin/env bash
# Copy global Claude Code workflows from ~/.claude into ./claude, mirroring deletions.
# Plugin caches, sessions, projects and history are left out: they are state, not workflows.
set -euo pipefail

SRC="${CLAUDE_HOME:-$HOME/.claude}"
DEST="$(cd "$(dirname "$0")" && pwd)/claude"

stop() { echo "sync stopped, nothing copied: $1" >&2; exit 1; }

# Every check runs before the first write: a half-empty home must not wipe the backup.
for dir in agents commands skills; do
  [ -n "$(find -L "$SRC/$dir" -type f ! -name .DS_Store 2>/dev/null | head -n 1)" ] || stop "$SRC/$dir is missing or empty"
  broken="$(find -L "$SRC/$dir" -type l | head -n 1)"
  [ -z "$broken" ] || stop "$broken is a broken link: fix or delete it"
  secret="$(find -L "$SRC/$dir" -name ".env*" ! -name "*.example" | head -n 1)"
  [ -z "$secret" ] || stop "$secret may hold a secret: move it out of that folder first"
done
for file in CLAUDE.md settings.json; do
  [ -s "$SRC/$file" ] && [ -r "$SRC/$file" ] || stop "$SRC/$file is missing, empty or unreadable"
done

# Hooks are not copied, so settings that run one would restore to a missing file.
[ -z "$(find -L "$SRC/hooks/" ! -type d ! -name .DS_Store 2>/dev/null | head -n 1)" ] || stop "$SRC/hooks holds scripts, which this script does not copy: add hooks to the folders it copies"

# The repo is public, so stop on settings that hold credentials and on text shaped like one.
# shortcut: a token with no known shape still passes; use a secret scanner if these files ever need one.
KEYS='"(env|apiKeyHelper|otelHeadersHelper|headers|pluginConfigs)"[[:space:]]*:'
TOKENS='://[^/"]+@|[?&][a-z_-]*(token|key|secret)=|bearer |x-api-key|hooks\.slack\.com/services/|sk-ant-|gh[pousr]_|github_pat_'
for file in settings.json plugins/installed_plugins.json plugins/known_marketplaces.json; do
  [ -e "$SRC/$file" ] || continue
  [ -r "$SRC/$file" ] || stop "$SRC/$file cannot be checked: it is unreadable"
  # The line number, never the line: it may be the secret.
  line="$(grep -niE "$KEYS|$TOKENS" "$SRC/$file" | head -n 1 | cut -d: -f1)" || true
  [ -z "$line" ] || stop "$SRC/$file line $line may hold a secret: take it out of that file first"
done

mkdir -p "$DEST/plugins"

for dir in agents commands skills; do
  # -L: copy what a link points to. The link itself leads nowhere on another machine.
  # .git: with it, git would commit a linked clone as a pointer and not as files.
  rsync -aL --delete --exclude '.DS_Store' --exclude .git "$SRC/$dir/" "$DEST/$dir/"
done

cp "$SRC/CLAUDE.md" "$SRC/settings.json" "$DEST/"

for file in installed_plugins.json known_marketplaces.json; do
  [ -f "$SRC/plugins/$file" ] && cp "$SRC/plugins/$file" "$DEST/plugins/$file"
done

echo "Synced $SRC -> $DEST"
git -C "$DEST/.." status --short
