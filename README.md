# arcflow

![The arcflow lifecycle band: an ARCFLOW title, then eight step buttons from spec to ship. Spec and plan are done, build is current, the rest are not started.](band/banner.svg)

Backup of my global Claude Code workflows from `~/.claude`.

`claude/` holds: `agents/`, `commands/`, `hooks/`, `skills/`, `CLAUDE.md`, `settings.json`, and the plugin install and marketplace lists (`plugins/*.json`). Plugin caches, sessions, projects and history are not copied.

## Update the backup

```bash
./sync.sh
git add -A && git commit -m "Sync workflows" && git push
```

## For an AI setting arcflow up

Every task that changes files goes through the arcflow lifecycle; questions and read-only requests do not. Load each step's skill, from `/spec` up to `/ship-checklist`. `/open-pr`, and any commit, push or merge, waits for the person to type it or ask. Small bug fixes are included; they start at `debugging-and-error-recovery`, not at `/spec`. Any other small change starts at `/build`, unless it is a new feature or touches schemas, APIs, data flow or permissions. Beyond that, only the person can skip a step, by asking. A structured process is what ensures quality output, so doing the same work by hand does not count. The full rule, with its exceptions, is in `claude/CLAUDE.md`; a restore copies it to `~/.claude/CLAUDE.md`, after the person confirms.

## Restore on a new machine

Copy the contents of `claude/` into `~/.claude/`, then reinstall the plugins listed in `claude/plugins/installed_plugins.json`.

## Lifecycle band

A strip above the prompt in the Claude desktop app that shows which step of the lifecycle the session is on: `spec → plan → build → test → review → simplify → checklist → ship`. Each step has its own color. The current step is filled with it, earlier steps that have started carry a check mark, the rest are dim. Going back to a step (a skill load or a command, not a file read) unchecks the ones after it. Reading a step's file moves the band only to the next step. The `ARCFLOW` title and the stripes above and below the steps cycle through the step colors for as long as the band shows; reduced motion keeps them still. In a terminal it draws as plain text.

Each step is a button. The first press puts the step's command (`/plan `) in the prompt box, after any text already there, and a toast says to press it again. A second press of the same step, with the box unchanged, sends it: a box that starts with that step's own command runs it, anything else goes as your message. After a click the button keeps the keyboard, so Enter is that second press. A step never runs any other command (`/clear`, another step's, another plugin's): for those, press Enter in the prompt box. A message sent this way does not expand `@file` mentions or pasted images, so press Enter in the prompt box for those too. If a send fails, the draft goes back in the box. The ship button's command is `/open-pr`, which commits the work, pushes it and opens a pull request. It replaces the built-in `/ship`, which only reviews while this plugin is loaded.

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
- A first press never sends, and a double-click sends. The buttons and animation are desktop only.
- Whether the title stops under the macOS reduce-motion setting has not been checked.

### Tests

```bash
node --test "band/*.test.ts"
```

After changing `band/svg.ts`, rebuild the banner at the top of this file with `node band/banner.ts`. A test fails until you do.

Needs Node 24 or later. The tests cover `band/steps.ts`, `band/press.ts` (with a stand-in engine), `band/svg.ts`, the banner, and the arcflow rule text in `README.md` and `claude/CLAUDE.md`; `band/register.tsx` runs only inside the app.

## Plugins

Third-party plugins are referenced, not copied:

| Plugin | Source | Pinned | License |
|---|---|---|---|
| caveman | https://github.com/JuliusBrussee/caveman | `v4.1.0` (submodule at `plugins/caveman`) | Apache-2.0 |
| ponytail | https://github.com/DietrichGebert/ponytail | see `claude/plugins/installed_plugins.json` | MIT |

`claude/skills/`, `claude/agents/`, `claude/commands/` and `claude/hooks/agent-skills/` derive from https://github.com/addyosmani/agent-skills (MIT), except `claude/skills/design-rules/`, which holds my own UI rules.

Clone with the submodule:

```bash
git clone --recurse-submodules https://github.com/ArcFlood/arcflow.git
```
