# arcflow

![The arcflow lifecycle band: an ARCFLOW title, then eight step buttons from spec to ship. Spec and plan are done, build is current, the rest are not started.](band/banner.svg)

Backup of my global Claude Code workflows from `~/.claude`.

`claude/` holds: `agents/`, `commands/`, `hooks/`, `skills/`, `CLAUDE.md`, `settings.json`, and the plugin install and marketplace lists (`plugins/*.json`). Plugin caches, sessions, projects and history are not copied.

## Update the backup

```bash
./sync.sh
git add -A && git commit -m "Sync workflows" && git push
```

## Restore on a new machine

Copy the contents of `claude/` into `~/.claude/`, then reinstall the plugins listed in `claude/plugins/installed_plugins.json`.

## Lifecycle band

A strip above the prompt in the Claude desktop app that shows which step of the lifecycle the session is on: `spec → plan → build → test → review → simplify → checklist → ship`. Each step has its own color. The current step is filled with it, steps already started carry a check mark, the rest are dim. The `ARCFLOW` title and the stripes above and below the steps cycle through the step colors for as long as the band shows; reduced motion keeps them still. In a terminal it draws as plain text.

Each step is a button: a press puts the step's command (`/plan `) in the prompt box, and you press Enter to run it. If the box already holds text, the press does nothing and a toast says to clear it first.

A step starts when its skill loads, its command runs, or its skill or command file is read. The table is in `band/steps.ts`.

### Install

Add to `~/.claude/settings.json`, with the path of your clone:

```json
{
  "extraKnownMarketplaces": {
    "arcflow": { "source": { "source": "directory", "path": "/path/to/arcflow" } }
  },
  "enabledPlugins": { "arcflow@arcflow": true }
}
```

Start a new session. To update, pull the repo and start a new session.

### Limits

- It shows which step started, not whether the step finished.
- Each session keeps its own step. `/clear` resets it.
- A press never runs a command on its own, and the buttons and animation are desktop only.
- Whether the title stops under the macOS reduce-motion setting has not been checked.

### Tests

```bash
node --test "band/*.test.ts"
```

After changing `band/svg.ts`, rebuild the banner at the top of this file with `node band/banner.ts`. A test fails until you do.

Needs Node 24 or later. The tests cover `band/steps.ts`, `band/svg.ts` and the banner; `band/register.tsx` runs only inside the app.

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
