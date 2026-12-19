# Spec Delta: Band Buttons and Animation

Status: implemented (2026-12-13). Folded into `SPEC-lifecycle-band.md` V2.

Original: `spec/SPEC-lifecycle-band.md` (V1). Everything not named here is inherited from it.

## Objective

First run of the V1 band in the desktop app read as broken: nothing moves, and the step boxes look like buttons but do nothing. This change:

1. Animates the `ARCFLOW` title. Settles V1 open question 3.
2. Makes each step a button that puts the step's command in the prompt box. Promotes the deferred item "Buttons that run the next step".

The dim look of steps that have not started does not change: that is state, not a fault.

## Current Behavior

- The desktop band is one static `Svg`, drawn as an image (`band/register.tsx`, `band/svg.ts`).
- `ARCFLOW` is gray, under a gray stripe segment. (V1, Look)
- "The steps are not clickable in either form." (V1, Look)

## New Behavior

### Animation

- The seven letters of `ARCFLOW` are drawn in the step colors and cycle through all eight, each letter one color behind the next, one full cycle every 4 seconds, forever.
- The stripe segment above and below the title stays gray (`#8a8aa0`). Gray was only ever meant for the bars.
- Only the title letters move. Step boxes and stripes stay still.
- With the system's reduce-motion preference on, the letters are still: the first seven step colors, in order.
- The title is drawn with `isInteractive` on its `Svg`: the plugin API plays SVG animation on desktop only in that mode.

### Buttons

- Each of the eight steps is a `Button` on the desktop band. It looks the same as the V1 box for its state (current, done, dim), with its stripe segments.
- A press puts the step's command and a trailing space in the prompt box (`/spec `, `/plan `, `/build `, `/test `, `/review `, `/code-simplify `, `/ship-checklist `, `/open-pr `) with `$.prompt.fill`. The person presses Enter to run it. The band never submits a prompt on its own.
- The prompt box already holds text: the press changes nothing and shows the toast `arcflow: clear the prompt box first`.
- A press does not change the band's state. The step is marked current when the command runs, by the V1 triggers.
- Each button's label for assistive technology is the step and its state: `spec, current`, `plan, done`, `build, not started`.

### Layout

The band is no longer one SVG, because a `Button` cannot sit inside an `Svg` and an interactive `Svg` cannot sit inside a `Button`. It becomes a row of nine full-height slices with no gap, on a navy background:

```
Box row, gap 0, navy
├── Svg     title slice: gray stripes top and bottom, animated ARCFLOW   (isInteractive)
└── 8 × Button plain { Svg step slice: the step's stripes top and bottom, its box }
```

Each slice carries its own stripe segments, so a stripe always starts and ends at its box's edges, whatever space the app puts between buttons.

`svg.ts` goes from `bandSvg(state)` to two pure functions: `titleSvg(state)` (its `alt` is the band's V1 `alt` text) and `stepSvg(step, kind)`.

The terminal text form is unchanged: no buttons, no animation.

## Project Structure

```
band/svg.ts          → titleSvg, stepSvg replace bandSvg
band/svg.test.ts     → tests follow the split
band/steps.ts        → adds commandFor(step): the command a step's button fills
band/steps.test.ts   → test for commandFor
band/register.tsx    → new layout, press handler
```

## Testing Strategy

- Unit: `stepSvg` gives each state its V1 style and stripe segments as wide as the slice; `titleSvg` has gray stripes, seven colored letters, an animation, and a `prefers-reduced-motion` rule that stops it; `commandFor` returns the command for all eight steps, and each one maps back to its step through `apply`.
- By hand in the desktop app: the success criteria below.

## Success Criteria

1. `node --test "band/*.test.ts"` passes.
2. In a new desktop session the title's letter colors move. With reduce motion on in macOS settings, they do not.
3. Pressing `PLAN` with an empty prompt box leaves `/plan ` in it and the band unchanged. Enter then marks `plan` current.
4. Pressing a step with a draft in the prompt box leaves the draft untouched and shows the toast.
5. The band still reads as one navy panel between two stripes: no light gaps between slices, each stripe segment exactly over its box.
6. Ponytail's band still draws. An error in the press handler leaves the turn working.
7. Must not change: the V1 triggers and state rules, the step colors and box styles, the terminal text form, per-session state.

## Boundaries

Deltas only.

- Never: submit a prompt from the band, or overwrite text the person has typed.

## Out of Scope (Deferred)

- A press that runs the command at once: a stray click would start a turn.
- Buttons in the terminal text form.
- Hover styles on the step boxes: an `Svg` inside a `Button` cannot be interactive.
- Animating the current step (a pulse).

## Outcome

- **Space between buttons.** None with `gap={0}` on the row: the slices touch.
- **Row background.** Dropped: a navy `Box` background ran past the last step to the band's right edge. Each slice paints its own navy.
- **Toast.** The app puts the plugin's name before a toast, so the code sends `clear the prompt box first`.
- **Reduce motion.** The rule is in the SVG; not checked with the macOS setting on.
