# Implementation Plan: Arcflow Lifecycle Band

Source spec: `spec/SPEC-lifecycle-band.md`

## Overview

A band above the prompt box in the Claude desktop app that shows the current step of the arcflow lifecycle (`spec → plan → build → test → review → simplify → checklist → ship`), drawn in the style of `x-ray-dev-tool`. Arcflow becomes a Claude Code plugin; the `claude/` backup and `sync.sh` are untouched.

## Architecture Decisions

- **Spike first.** Three unknowns can each sink the design: whether the app loads a band from a locally installed plugin, which event field carries a Skill call's name, and whether `Svg` plays animation. One throwaway module answers all three before any real code.
- **Tracking inside the band module.** `tool.call`, `command.run` and `prompt.submit` handlers set the step. No shell hook, no state file.
- **Pure logic apart from engine code.** `steps.ts` (trigger → step, transitions) and `svg.ts` (state → SVG string) take plain values and return plain values, so Node's test runner covers them. `register.tsx` only wires events to them and is checked by hand.
- **State in a plugin atom**, the way ponytail's band keeps its own. The engine scopes it; `/clear` resets it.
- **Plugin at the repo root**, laid out like `x-ray-dev-tool`.

## Dependency Graph

```
Task 1 spike (install path, event shape, Svg animation)
   │
   ├── Task 2 steps.ts ──┐
   │                     ├── Task 4 register.tsx (text band, tracking)
   │                     │        │
   └── Task 3 svg.ts ────┴────────┴── Task 5 X-ray SVG on desktop
                                             │
                                      Task 6 README, sync, final check
```

Tasks 2 and 3 do not depend on each other.

## Task List

### Phase 1: Spike
- [ ] Task 1: Throwaway band proves the install path and event shapes

### Checkpoint: Spike
- [ ] Install path known; Skill event field known; animation answer known
- [ ] Review with human: if a local plugin cannot carry a band, decide between uploading to the account and stopping

### Phase 2: Logic
- [ ] Task 2: Step logic with tests
- [ ] Task 3: SVG builder with tests

### Checkpoint: Logic
- [ ] `node --test "band/*.test.ts"` passes

### Phase 3: Band
- [ ] Task 4: Band tracks steps and draws the text form
- [ ] Task 5: Band draws the X-ray SVG on desktop

### Checkpoint: Band
- [ ] Spec success criteria 2 to 6 hold in the desktop app

### Phase 4: Finish
- [ ] Task 6: README and final check

### Checkpoint: Complete
- [ ] All six success criteria met
- [ ] Ready for review

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| The app loads bands only from account-uploaded plugins | High | Task 1 finds out first. Fallback: upload arcflow as a plugin; every band change then needs a new upload. |
| A Skill call's name is not exposed to `tool.call` | Med | Fall back to the two other triggers (command run, file read), which ponytail's code shows are available. |
| The `claude-code` module API changes | Med | Every handler ends in `.catch(($, e, next) => next(e))`, so a break hides the band and never blocks a turn. |
| Two bands crowd the space above the prompt | Low | One SVG row; stacks with ponytail's the way ponytail stacks with others. |
| Plugin files at the repo root get mixed up with the backup | Low | `sync.sh` only writes inside `claude/`; plugin files live in `.claude-plugin/` and `band/`. |

## Spike Findings (Task 1, 2026-12-13)

- **Install path:** the desktop app loads the band from a plugin enabled through `~/.claude/settings.json` with a `directory` marketplace pointing at this repo. No account upload needed; a band change needs only a new session.
- **Skill event:** `tool.call` carries `{ "tool": "Skill", "skill": "<name>", "args": "..." }`. Plugin skills arrive prefixed (`ponytail:ponytail-review`).
- **Not yet seen:** a `command.run` or `prompt.submit` entry for a lifecycle command, and whether the SVG animates. Neither blocks Tasks 2 and 3.

## Open Questions

- None for the user before Task 1. Task 1 needs one action from them: adding this repo as a local plugin marketplace and enabling the plugin (the spec lists this under "Ask first").

---

# Implementation Plan: Band Buttons and Animation

Source spec: `spec/SPEC-band-buttons-animation.md`. Tasks 7 to 10 in `tasks/todo.md`, after the V1 tasks above.

## Overview

The desktop band goes from one static SVG to a row of nine slices: an animated `ARCFLOW` title and eight step buttons. A press fills the prompt box with the step's command; it never submits.

## Architecture Decisions

- **Layout risk first.** Whether `plain` buttons sit flush, and whether an `isInteractive` `Svg` animates in the band, can each change the design. Task 7 puts the real layout on screen with static slices before any behavior is added.
- **Slices carry their own stripes.** Each SVG is full height with its stripe segments, so stripe and box edges match by construction.
- **CSS animation, not SMIL.** One `@keyframes` in the title's `<style>`, a negative `animation-delay` per letter, and `@media (prefers-reduced-motion: reduce)` to stop it. SMIL cannot read the motion preference.
- **Pure logic stays testable.** `commandFor` in `steps.ts`, `titleSvg` and `stepSvg` in `svg.ts`. `register.tsx` only wires them.
- **Read before fill.** The press handler calls `$.prompt.read()`; any text in the box means toast and stop. `$.prompt.fill` defaults to `replace`, so the check is what keeps a draft safe.

## Dependency Graph

```
Task 7 slices + layout (stepSvg, titleSvg static, Buttons with no handler)
   │
   ├── Task 8 title animation (titleSvg, isInteractive)
   │
   └── Task 9 press fills the prompt (commandFor, handler)
              │
       Task 10 fold into V1 spec, README, final check
```

Tasks 8 and 9 do not depend on each other; both edit `register.tsx`, so they run one after the other.

## Task List

### Phase 5: Layout
- [x] Task 7: Band draws as a title slice and eight step buttons

### Checkpoint: Layout
- [x] Review with human: are gaps between buttons (if any) acceptable?

### Phase 6: Behavior
- [x] Task 8: Title letters cycle the step colors
- [x] Task 9: A step press fills the prompt box

### Checkpoint: Behavior
- [ ] Delta success criteria 1 to 6 hold in the desktop app

### Phase 7: Finish
- [x] Task 10: Fold the delta into the V1 spec and README

## Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| The app pads `plain` buttons, so stripes break between steps | Med | Task 7 shows it first. The user decides at the checkpoint; fallback is one SVG with no buttons plus a separate button row. |
| CSS animation does not run in the sandboxed frame | Med | Fall back to SMIL `<animate>` in Task 8; reduce-motion support is then dropped and noted in the README. |
| A `Button` around an `Svg` is refused or drawn as a label only | High | Task 7 shows it first. Fallback: text-label buttons in a row under the SVG. |
| `$.prompt.read` reports no composer | Low | Treat as "cannot fill": toast, no write. |
| Splitting `bandSvg` breaks the V1 look | Low | The V1 style tests move to `stepSvg` unchanged in what they assert. |

## Open Questions

- None before Task 7.
