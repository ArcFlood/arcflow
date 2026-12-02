# arcflow

Backup of my global Claude Code workflows from `~/.claude`.

`claude/` holds: `agents/`, `commands/`, `hooks/`, `skills/`, `CLAUDE.md`, `settings.json`, and the plugin install and marketplace lists (`plugins/*.json`). Plugin caches, sessions, projects and history are not copied.

## Update the backup

```bash
./sync.sh
git add -A && git commit -m "Sync workflows" && git push
```

## Restore on a new machine

Copy the contents of `claude/` into `~/.claude/`, then reinstall the plugins listed in `claude/plugins/installed_plugins.json`.
