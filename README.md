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

## Plugins

Third-party plugins are referenced, not copied:

| Plugin | Source | Pinned | License |
|---|---|---|---|
| caveman | https://github.com/JuliusBrussee/caveman | `v4.1.0` (submodule at `plugins/caveman`) | Apache-2.0 |
| ponytail | https://github.com/DietrichGebert/ponytail | see `claude/plugins/installed_plugins.json` | MIT |

`claude/skills/`, `claude/agents/`, `claude/commands/` and `claude/hooks/agent-skills/` derive from https://github.com/addyosmani/agent-skills (MIT).

Clone with the submodule:

```bash
git clone --recurse-submodules https://github.com/ArcFlood/arcflow.git
```
