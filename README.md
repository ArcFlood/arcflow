# arcflow

![The arcflow lifecycle band: an ARCFLOW title, then eight step buttons from spec to open pr. Spec and plan are done, build is current, the rest are not started.](band/banner.svg)

My global Claude Code workflow: a lifecycle for every change, the rules that go with it, and a band in the desktop app that shows which step a session is on. This repo is also the backup of `~/.claude`.

## The lifecycle

| Step | Command | What it does |
|---|---|---|
| spec | `/spec` | Asks questions, then writes a spec for you to approve |
| plan | `/plan` | Breaks the spec into tasks in `tasks/plan.html` and `tasks/todo.md` |
| build | `/build` | Implements the next task. `/build auto` does the whole plan after one approval |
| test | `/test` | Writes failing tests, then makes them pass |
| review | `/review` | Reviews the change for correctness, readability, architecture, security and performance |
| simplify | `/code-simplify` | Makes the code clearer without changing what it does |
| checklist | `/ship-checklist` | Runs three reviewers and gives a go or no-go |
| open pr | `/open-pr` | Commits, pushes and opens a pull request. Never merges |

Extras: `/a11y` for UI changes, `/webperf` for page speed, `/constraints` to set a project's quality bar.

Use `/open-pr`, not the built-in `/ship`: `/ship` only reviews while the arcflow plugin is loaded.

## What is in `claude/`

- `CLAUDE.md`: the lifecycle rule, the response format and my engineering rules.
- `skills/`, `commands/` and `agents/`. My UI rules are the `design-rules` skill, so they load only for UI work.
- `settings.json` and the plugin install and marketplace lists (`plugins/*.json`).

Plugin caches, sessions, projects and history are not copied.

## Update the backup

Edit the files in `~/.claude`, not the copies in `claude/`: the next sync overwrites the copies.

```bash
./sync.sh
```

It stops, and copies nothing, when `~/.claude` is incomplete, when its skills, commands or agents hold a broken link or a `.env` file, when `~/.claude/hooks` holds scripts (they are not backed up), or when `settings.json` or a plugin list is unreadable or may hold a secret (a setting such as `env` or `apiKeyHelper`, or text shaped like a token). A token with no known shape still passes, and the text of `CLAUDE.md`, skills, commands and agents is not scanned. This repo is public, so read the diff.

Then run `/open-pr`.

## For an AI setting arcflow up

Every task that changes files goes through the arcflow lifecycle; questions and read-only requests do not. Load each step's skill, from `/spec` up to `/ship-checklist`. `/open-pr`, and any commit, push or merge, waits for the person to type it or ask. A structured process is what ensures quality output, so doing the same work by hand does not count.

Where a task starts:

- A new feature, or a change to schemas, APIs, data flow or permissions: `/spec`.
- A bug fix, whatever it touches: `debugging-and-error-recovery`, then build and test.
- Any other small change starts at `/build`, unless it is a new feature or touches schemas, APIs, data flow or permissions.
- Any other large change, such as a refactor: `/plan`.

Beyond that, only the person can skip a step, by asking. The full rule, with its exceptions, is in `claude/CLAUDE.md`; a restore copies it to `~/.claude/CLAUDE.md`, after the person confirms.

## Restore on a new machine

1. If `~/.claude/` already has files, back it up: the next step overwrites files with the same names.
2. Copy the contents of `claude/` into `~/.claude/`, except `plugins/`.
3. In `~/.claude/settings.json`, change the `arcflow` marketplace path to your clone.
4. Install the plugins with the `claude` command-line tool. Use your clone's path for `/path/to/arcflow`:

   ```bash
   claude plugin marketplace add https://github.com/DietrichGebert/ponytail.git
   claude plugin marketplace add https://github.com/JuliusBrussee/caveman.git
   claude plugin marketplace add /path/to/arcflow
   claude plugin install ponytail@ponytail
   claude plugin install caveman@caveman
   claude plugin install arcflow@arcflow
   ```

   Each address must match the one in `settings.json`, or the tool refuses it. Skip the two caveman lines if the desktop app already loads caveman.

Do not install `agent-skills`, though the plugin list names it: installing it turns it on, and Claude then sees a second copy of most skills.

## Lifecycle band

A strip above the prompt in the Claude desktop app that shows which step of the lifecycle the session is on: `spec → plan → build → test → review → simplify → checklist → open pr`. Each step has its own color. The current step is filled with it, earlier steps that have started carry a check mark, the rest are dim. Going back to a step (a skill load or a command, not a file read) unchecks the ones after it. Reading a step's file moves the band only to the next step. The `ARCFLOW` title cycles through the step colors for as long as the band shows; reduced motion keeps it still. In a terminal it draws as plain text.

Each step is a button. The first press puts the step's command (`/plan `) in the prompt box, after any text already there, and a toast says to press it again. A second press of the same step, with the box unchanged, sends it: a box that starts with that step's own command runs it, anything else goes as your message. After a click the button keeps the keyboard, so Enter is that second press. A step never runs any other command (`/clear`, another step's, another plugin's): for those, press Enter in the prompt box. A message sent this way does not expand `@file` mentions or pasted images, so press Enter in the prompt box for those too. If a send fails, the draft goes back in the box.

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
- The band has no background of its own. On a light theme, the title's yellow and light green letters are hard to read.

### Tests

```bash
node --test "band/*.test.ts" sync.test.ts
```

After changing `band/svg.ts`, rebuild the banner at the top of this file with `node band/banner.ts`. A test fails until you do.

Needs Node 24 or later. GitHub runs the same command on every pull request and on `main`. `sync.test.ts` covers `sync.sh` in temporary folders. The band tests cover `band/steps.ts`, `band/press.ts` (with a stand-in engine), `band/svg.ts`, the banner, and the rule text in `README.md` and `claude/`; `band/register.tsx` runs only inside the app.

## Plugins

Third-party plugins are referenced, not copied. A restore installs their newest versions; `claude/plugins/installed_plugins.json` records the ponytail version in use at the last sync.

| Plugin | Source | License |
|---|---|---|
| caveman | https://github.com/JuliusBrussee/caveman | Apache-2.0 |
| ponytail | https://github.com/DietrichGebert/ponytail | MIT |

`claude/skills/`, `claude/agents/` and `claude/commands/` derive from https://github.com/addyosmani/agent-skills (MIT), with my changes. The exceptions:

- `claude/skills/statechart/` is by Lauren Tan (MIT, see its `LICENSE`).
- `claude/skills/design-rules/` and `claude/commands/open-pr.md` are my own.
