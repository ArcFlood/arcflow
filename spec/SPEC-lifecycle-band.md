# Spec: Arcflow Lifecycle Band — V2

Status: approved (2026-12-13). V2 folds in `SPEC-band-buttons-animation.md`: animated title, step buttons.

## Objective

Show where the current session is in the arcflow lifecycle, at a glance, in the Claude desktop app.

A band (the strip above the prompt box, like ponytail's) lists the eight steps in order and marks the current one:

`spec → plan → build → test → review → simplify → checklist → open pr`

User: the repo owner, working in the Claude desktop app with the global `~/.claude` workflow that arcflow backs up.

## Assumptions

1. The band is a plugin module loaded by the Claude desktop app, written against the same `claude-code` module API ponytail's band uses (`atom`, `read`, `update`, `register(on, options)`, `ui.render` on `AbovePrompt`).
2. Arcflow becomes a Claude Code plugin (it gains `.claude-plugin/plugin.json`). The backup in `claude/` and `sync.sh` stay as they are.
3. Step tracking lives inside the band module. No separate shell hook.
4. "Current step" means the last lifecycle step that started in this session. It is not a verified state.
5. Other bands (ponytail's) keep drawing; arcflow's stacks with them.

## How a step is detected

A step becomes current when any of its triggers fires in the session:

| Step | Skill loaded | Command typed or run | Command file read |
|---|---|---|---|
| spec | `spec-driven-development` | `/spec` | `commands/spec.md` |
| plan | `planning-and-task-breakdown` | `/plan` | `commands/plan.md` |
| build | `incremental-implementation` | `/build` | `commands/build.md` |
| test | `test-driven-development` | `/test` | `commands/test.md` |
| review | `code-review-and-quality` | `/review` | `commands/review.md` |
| simplify | `code-simplification` | `/code-simplify` | `commands/code-simplify.md` |
| checklist | `shipping-and-launch` | `/ship-checklist` | `commands/ship-checklist.md` |
| open pr | — | `/open-pr` | `commands/open-pr.md` |

"Skill loaded" covers both the Skill tool and a Read of that skill's `SKILL.md`, because the global `CLAUDE.md` tells Claude to read and follow these files directly.

`test-driven-development` loaded while the current step is `build` does not move the band to `test`: `/build` loads both skills.

## Behavior

- No step has fired yet: all eight steps show dimmed, none marked.
- A step fires: it is marked current; earlier steps in the lifecycle that have fired show as done; the rest stay dimmed.
- A step fires out of order (for example `review` with no `spec`): it is still marked current. Skipped steps stay dimmed, not done.
- An earlier step fires again (for example back to `build` after `review`): it becomes current, and every later step loses its done mark until it runs again (changed 2026-12-14 at the person's request). Only a skill load or a command goes back or skips ahead; reading a step's skill or command file moves the band only to the next step, and any other file read changes nothing.
- `/clear` starts over: nothing marked.
- State is per session. Two sessions never share a step.

## Look

On the desktop app the band draws as a centered row of nine SVG slices in the style of `x-ray-dev-tool`'s panel: one for the title, one per step. Slices are full height and have no background, so the band matches the app's.

- Each step has one color, in order (`#f22 #f80 #fe0 #8f0 #0f8 #0ef #08f #c4f`). The slices touch, so the row reads as one strip.
- `ARCFLOW` at the left. Its letters are drawn in the step colors and cycle through all eight, the colors moving left to right, one cycle every 6.4 seconds. With the system's reduce-motion preference on, the letters are still.
- Step names in bold monospace capitals (`Menlo, Consolas, monospace`), each in a hard-edged box.
- Current step: filled with its color, dark text. Done: navy fill, outline in its color, check mark. Not started or skipped: faint outline in its color, dim text.
- The colors are fixed: the step boxes stay navy in light mode, and the app's background shows around them.
- The title's `alt` text names the current step and the done steps. Each step's label names the step and its state (`spec, current`, `plan, done`, `build, not started`).

In a terminal, where there is no SVG, the band falls back to plain text in the app's theme colors: current step bold with a `›` mark, done steps with a check mark, the rest dimmed. No buttons, no animation.

## Step buttons

On the desktop app each step is a button.

- The first press puts the step's command and a trailing space in the prompt box (`/spec `, `/plan `, `/build `, `/test `, `/review `, `/code-simplify `, `/ship-checklist `, `/open-pr `), after any text already there, and shows a toast that says to press again. A first press never sends.
- A second press of the same step, with the box unchanged, sends the box: a box that starts with that step's own command runs it, anything else goes as the person's message. A step never runs any other command.
- A press does not change the band's state. The step is marked when its command runs.

## Tech Stack

- TypeScript and TSX, loaded by the desktop app's plugin engine. No build step, no dependencies.
- Node 24 built-in test runner for the pure logic.

## Commands

```
Test: node --test "band/*.test.ts"
```

## Project Structure

```
.claude-plugin/marketplace.json → marketplace entry, source "./" (same shape as x-ray-dev-tool)
.claude-plugin/plugin.json   → plugin manifest, points at band/band.json
band/band.json               → { "hooks": {}, "modules": ["./register.tsx"] }
band/steps.ts                → pure logic: trigger → step, state transitions
band/steps.test.ts           → tests for steps.ts
band/press.ts                → what a press of a step button does
band/press.test.ts           → tests for press.ts
band/svg.ts                  → pure functions: the title slice and a step slice as SVG strings
band/svg.test.ts             → tests for svg.ts
band/register.tsx            → event handlers and the band's render
spec/                        → this spec
```

## Code Style

Match ponytail's band: small pure functions in one file, the engine-facing code in `register.tsx`, every handler ending in `.catch(($, e, next) => next(e))` so a band error never blocks a turn.

```ts
export const STEPS = ['spec', 'plan', 'build', 'test', 'review', 'simplify', 'checklist', 'open pr'] as const
export type Step = (typeof STEPS)[number]

// The step a skill name starts, or undefined when it is not a lifecycle skill.
export function stepForSkill(name: string): Step | undefined
```

## Testing Strategy

- Unit tests on `svg.ts`: the current step, done steps and dim steps each get their style, the title animates and stops under reduce motion, and the `alt` text matches the state.
- Unit tests on `steps.ts`: every trigger in the table maps to its step, plugin-prefixed skill names (`x:x`) map the same as plain ones, unrelated skills and files map to nothing, and each rule under Behavior holds.
- `register.tsx` is verified by hand in the desktop app: install the plugin, run each step, watch the band.

## Boundaries

- Always: keep a band failure from blocking a turn; keep other bands drawing.
- Ask first: changing `claude/`, `sync.sh`, or anything under `~/.claude`; installing or enabling the plugin on this machine.
- Never: write outside the plugin's own state; send anything over the network; change what a lifecycle step does.

## Success Criteria

1. `node --test "band/*.test.ts"` passes.
2. With the plugin enabled in the desktop app, a new session shows the eight steps with none marked.
3. Typing `/spec` marks `spec`. Loading `planning-and-task-breakdown` then marks `plan` and shows `spec` as done.
4. Ponytail's band still draws, above or below arcflow's.
5. A second open session keeps its own step.
6. Forcing an error in a band handler leaves the turn working.

Not yet checked in the app: the `/clear` reset, 5, and 6.

## Out of Scope (Deferred)

- Verifying a step really finished (spec approved, tests green): needs per-step evidence, not just triggers.
- A press that runs the step's command at once: a stray click would start a turn.
- Buttons in the terminal text form.
- Hover styles on the step boxes: an `Svg` inside a `Button` cannot be interactive.
- Animating the current step (a pulse).
- `/a11y`, `/webperf`, `/constraints` side steps: not part of the main line.
- A history board across sessions, like ponytail's `board.html`.
- Terminal CLI status line.

## Open Questions

1. **Install path.** Ponytail reaches the desktop app as an upload to the claude.ai account. Does the app also load a band from a plugin installed through `~/.claude/settings.json` (a local marketplace pointing at this repo)? If not, arcflow must be uploaded to the account, and every band change needs a new upload. To be settled by a one-file spike before the plan.
2. **Event shapes.** Ponytail's code shows `tool.call` with `e.tool`, `e.file_path`, `e.command`, and `command.run` with a `command` filter. The field that carries a Skill call's name is not shown there. To be confirmed in the same spike.

## Resolved

- **SVG animation.** The app's `Svg` plays CSS animation when drawn with `isInteractive`.
- **Repo shape.** The plugin lives at the repo root, the way `x-ray-dev-tool` is laid out: `.claude-plugin/marketplace.json` with `"source": "./"`.
