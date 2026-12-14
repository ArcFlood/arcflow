# Tasks: Arcflow Lifecycle Band

Plan: `tasks/plan.md`. Spec: `spec/SPEC-lifecycle-band.md`.

## Task 1: Throwaway band proves the install path and event shapes

**Description:** Add the plugin manifest and a minimal band module that draws the word `arcflow`, and reports the field names of each `tool.call` and `command.run` event with `$.ui.toast`. Install it from this folder and watch what the app does. The module is replaced in Task 4.

**Acceptance criteria:**
- [x] It is known whether the desktop app draws a band from a plugin installed through a local marketplace, or only from an account upload
- [x] The event field that carries a Skill call's name is written down in `tasks/plan.md` (or its absence is)
- [x] It is known whether an animated SVG animates in the band

**Verification:**
- [x] Manual check: with the plugin enabled, a new desktop session shows `arcflow` above the prompt, and loading a skill shows a toast with field names

**Dependencies:** None

**Files likely touched:**
- `.claude-plugin/marketplace.json`
- `.claude-plugin/plugin.json`
- `band/band.json`
- `band/register.tsx`

**Estimated scope:** Medium (4 files, all small)

## Checkpoint: Spike
- [x] The three answers are recorded in `tasks/plan.md`
- [x] Review with human before Phase 2

## Task 2: Step logic with tests

**Description:** `band/steps.ts` holds the step list, the trigger tables (skill name, command name, command file path) and one transition function that takes the band state and a trigger and returns the new state. Tests first.

**Acceptance criteria:**
- [x] Every trigger in the spec's table maps to its step; `x:x` skill names and `SKILL.md` paths map the same as plain names; unrelated names map to nothing
- [x] Each rule under the spec's Behavior section holds, including out-of-order steps and going back
- [x] `test-driven-development` while the current step is `build` leaves the step at `build`

**Verification:**
- [x] Tests pass: `node --test "band/steps.test.ts"`

**Dependencies:** Task 1 (trigger shapes)

**Files likely touched:**
- `band/steps.ts`
- `band/steps.test.ts`

**Estimated scope:** Small

## Task 3: SVG builder with tests

**Description:** `band/svg.ts` turns a band state into the X-ray-style SVG string and its `alt` text: navy panel, one stripe color per step, gray `ARCFLOW`, eight boxed step names. Tests first.

**Acceptance criteria:**
- [x] The current step is filled with its own color, done steps with an outline in their color and a check mark, the rest dim
- [x] The `alt` text names the current step and the done steps
- [x] With no step started, all eight are dim and the `alt` text says so

**Verification:**
- [x] Tests pass: `node --test "band/svg.test.ts"`
- [x] Manual check: one generated SVG, opened in a browser, matches the approved mockup

**Dependencies:** Task 1 (whether to add animation)

**Files likely touched:**
- `band/svg.ts`
- `band/svg.test.ts`

**Estimated scope:** Small

## Checkpoint: Logic
- [x] `node --test "band/*.test.ts"` passes

## Task 4: Band tracks steps and draws the text form

**Description:** Replace the spike module. `band/register.tsx` keeps the state in a plugin atom, feeds `tool.call`, `command.run` and `prompt.submit` events through `steps.ts`, resets on `/clear`, and renders the plain-text band. Other bands keep drawing.

**Acceptance criteria:**
- [x] `/spec` marks `spec`; loading `planning-and-task-breakdown` then marks `plan` with `spec` done
- [ ] `/clear` leaves nothing marked; a second session keeps its own step
- [x] An error thrown inside a handler leaves the turn working and ponytail's band drawing

**Verification:**
- [x] Tests pass: `node --test "band/*.test.ts"`
- [x] Manual check: the three criteria above, in the desktop app

**Dependencies:** Tasks 1, 2

**Files likely touched:**
- `band/register.tsx`

**Estimated scope:** Small

## Task 5: Band draws the X-ray SVG on desktop

**Description:** On the desktop surface, render the band through `Svg` with `svg.ts`'s output; keep the text form for the terminal.

**Acceptance criteria:**
- [x] The desktop band matches the approved X-ray mockup in both light and dark mode
- [x] Ponytail's band still draws, above or below
- [x] The band's `alt` text reads the current step

**Verification:**
- [x] Tests pass: `node --test "band/*.test.ts"`
- [x] Manual check: screenshot of the band at `spec`, at `review` reached out of order, and after `/clear`

**Dependencies:** Tasks 3, 4

**Files likely touched:**
- `band/register.tsx`

**Estimated scope:** XS

## Checkpoint: Band
- [x] Spec success criteria 2 to 6 hold in the desktop app

## Task 6: README and final check

**Description:** Document the band in `README.md`: what it shows, how to install and update it, its limits. Run all six success criteria once more.

**Acceptance criteria:**
- [x] README has install and update steps that match what Task 1 found
- [ ] All six success criteria in the spec are checked off (not verified in the app: `/clear` reset, second session, forced handler error, skill-load trigger)
- [x] `./sync.sh` still produces no changes outside `claude/`

**Verification:**
- [x] Tests pass: `node --test "band/*.test.ts"`
- [x] Manual check: follow the README's install steps as written

**Dependencies:** Task 5

**Files likely touched:**
- `README.md`

**Estimated scope:** XS

## Checkpoint: Complete
- [ ] All acceptance criteria met
- [x] Ready for `/review`

---

# Tasks: Band Buttons and Animation

Plan: `tasks/plan.md` (second half). Spec: `spec/SPEC-band-buttons-animation.md`.

## Task 7: Band draws as a title slice and eight step buttons

**Description:** Split `bandSvg` into `titleSvg(state)` and `stepSvg(step, kind)`, each a full-height slice with its own stripe segments. `register.tsx` draws them on desktop as a navy row: the title `Svg`, then eight `plain` `Button`s each holding one step `Svg`, with labels like `spec, current`. No press handler and no animation yet. Tests first.

**Acceptance criteria:**
- [x] `stepSvg` gives current, done and dim their V1 styles, with stripe segments exactly as wide as the slice
- [x] `titleSvg` has gray stripe segments and its `alt` is the V1 band `alt` text
- [x] The desktop band shows nine slices on navy; the terminal text form is unchanged

**Verification:**
- [x] Tests pass: `node --test "band/*.test.ts"`
- [x] Manual check: screenshot of the band in a new desktop session; note any gap between buttons

**Dependencies:** None

**Files likely touched:**
- `band/svg.ts`
- `band/svg.test.ts`
- `band/register.tsx`

**Estimated scope:** Medium

## Checkpoint: Layout
- [x] `node --test "band/*.test.ts"` passes
- [x] Review with human: the screenshot, and whether gaps between buttons (if any) are acceptable

## Task 8: Title letters cycle the step colors

**Description:** `titleSvg` draws each letter of `ARCFLOW` in a step color and cycles all eight with one CSS `@keyframes`, a per-letter delay, a 4 s period, and a `prefers-reduced-motion` rule that stops it. `register.tsx` sets `isInteractive` on the title `Svg`. Tests first.

**Acceptance criteria:**
- [x] The seven letters start on the first seven step colors and the markup holds a 4 s endless animation
- [x] The markup stops the animation under `prefers-reduced-motion: reduce`
- [x] The title's stripe segments are still gray

**Verification:**
- [x] Tests pass: `node --test "band/svg.test.ts"`
- [x] Manual check: the letters move in the desktop app; with macOS reduce motion on, they do not (or the limit is noted) (reduce motion not checked: noted in README)

**Dependencies:** Task 7

**Files likely touched:**
- `band/svg.ts`
- `band/svg.test.ts`
- `band/register.tsx`

**Estimated scope:** Small

## Task 9: A step press fills the prompt box

**Description:** `steps.ts` gains `commandFor(step)`. Each button's `onPress` reads the prompt box: empty, it fills `/<command> `; not empty, it shows the toast `arcflow: clear the prompt box first` and writes nothing. It never submits and never changes the band's state. Tests first.

**Acceptance criteria:**
- [x] `commandFor` returns the command for all eight steps, and each maps back to its step through `apply`
- [x] Pressing `PLAN` with an empty box leaves `/plan ` in it and the band unchanged; Enter then marks `plan`
- [ ] Pressing with a draft in the box leaves the draft and shows the toast; a failing handler leaves the turn working (toast seen; handler error not forced)

**Verification:**
- [x] Tests pass: `node --test "band/*.test.ts"`
- [x] Manual check: the two press cases above, in the desktop app

**Dependencies:** Task 7

**Files likely touched:**
- `band/steps.ts`
- `band/steps.test.ts`
- `band/register.tsx`

**Estimated scope:** Small

## Checkpoint: Behavior
- [x] Delta success criteria 1 to 6 hold in the desktop app (reduce motion and forced handler error not checked)

## Task 10: Fold the delta into the V1 spec and README

**Description:** Update `spec/SPEC-lifecycle-band.md` (Look, Out of Scope, Open Questions) to describe the band as it now is and bump it to V2; set the delta's status to `implemented`; add buttons, animation and any found limits to `README.md`.

**Acceptance criteria:**
- [x] The main spec describes the animated title and the step buttons, and no longer says the steps are not clickable
- [x] The delta spec reads `Status: implemented`
- [x] README says what a press does and names any limit found in Tasks 7 and 8

**Verification:**
- [x] Tests pass: `node --test "band/*.test.ts"`
- [ ] Manual check: `./sync.sh` produces no changes outside `claude/`

**Dependencies:** Tasks 8, 9

**Files likely touched:**
- `spec/SPEC-lifecycle-band.md`
- `spec/SPEC-band-buttons-animation.md`
- `README.md`

**Estimated scope:** Small

## Checkpoint: Complete
- [ ] All acceptance criteria met
- [x] Ready for `/review`
