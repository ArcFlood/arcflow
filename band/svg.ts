// The band as SVG slices in the style of x-ray-dev-tool's panel: one for the title, one per step.
// Each slice is full height and carries its own stripe segments. Pure: values in, strings out.

import { STEPS } from './steps.ts'
import type { State, Step } from './steps.ts'

// One color per step, in lifecycle order. The stripe segment above and below a step has its color.
const RAINBOW = ['#ff2222', '#ff8800', '#ffee00', '#88ff00', '#00ff88', '#00eeff', '#0088ff', '#cc44ff']
const GRAY = '#8a8aa0'
const NAVY = '#000011'
const FONT = 'font-family="Menlo, Consolas, monospace" font-weight="900"'
// Menlo is 0.6em wide; other monospace fonts are close enough for a box.
const CHAR = 7.2
const STRIPE = 4
const HEIGHT = 44
const BOX = { y: 11, height: 22, pad: 8 }
// Seconds for a title letter or stripe to pass through all eight colors. It runs once: under 5 s, motion
// that starts on its own needs no pause control (WCAG 2.2.2).
const CYCLE = 4
const TITLE = { x: 12, width: 7 * 8.4, gap: 13 }
// The rainbow cycle on `selector`, shared by the title letters and the step stripes. CSS, not SMIL: only
// CSS can stop for prefers-reduced-motion, where each element keeps its own fill.
const cycle = (selector: string, rule = '') =>
  `<style>@keyframes arc{${[...RAINBOW, RAINBOW[0]].map((c, i) => `${i * 12.5}%{fill:${c}}`).join('')}}` +
  `${selector}{animation:arc ${CYCLE}s linear reverse${rule}}` +
  `@media (prefers-reduced-motion:reduce){${selector}{animation:none}}</style>`
// The cycle runs backwards, so the colors move left to right. A negative delay starts color i on itself:
// in a reversed cycle, color i comes up (8 - i) eighths in. The skipped part is added to the iteration
// count, so every element shows one full cycle and stops back on its own fill.
function start(i: number): string {
  const skip = (((8 - i) % 8) * CYCLE) / 8
  return `animation-delay:${-skip}s;animation-iteration-count:${1 + skip / CYCLE}`
}

export type Kind = 'current' | 'done' | 'dim'

export const kindOf = (state: State, step: Step): Kind =>
  step === state.current ? 'current' : state.done.includes(step) ? 'done' : 'dim'

// A step button's name for assistive technology.
export const labelFor = (step: Step, kind: Kind): string => `${step}, ${kind === 'dim' ? 'not started' : kind}`

// A slice: navy, a stripe along the top and bottom edges, and `body` between them.
function slice(width: number, stripe: string, color: string, body: string): string {
  const w = width.toFixed(1)
  const bar = (y: number) => `<rect data-stripe="${stripe}" x="0" y="${y}" width="${w}" height="${STRIPE}" fill="${color}"/>`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${HEIGHT}" width="${w}" height="${HEIGHT}">` +
    `<rect width="${w}" height="${HEIGHT}" fill="${NAVY}"/>` +
    bar(0) +
    bar(HEIGHT - STRIPE) +
    body +
    `</svg>`
  )
}

export function stepSvg(step: Step, kind: Kind): string {
  const i = STEPS.indexOf(step)
  const color = RAINBOW[i]!
  // Every box leaves room for the check mark, so the row never shifts as steps finish.
  const box = (step.length + 2) * CHAR + BOX.pad * 2
  // current: filled with the step's color. done: its outline and a check. dim: a fainter outline, still
  // at least 3:1 on the box for every step color (WCAG 1.4.11).
  const rect =
    kind === 'current'
      ? `fill="${color}" stroke="#ffffff"`
      : `fill="#0a0a33" stroke="${color}"${kind === 'dim' ? ' stroke-opacity="0.8"' : ''}`
  const text = kind === 'current' ? NAVY : kind === 'done' ? '#ffffff' : '#7a7ab8'
  // The outline is 2 wide, centered on the box edge: x 1 and width + 2 put it flush with the slice.
  return slice(
    box + 2,
    step,
    color,
    // The stripes flow through the rainbow like the title, starting on the step's own color.
    cycle(`rect[data-stripe="${step}"]`, `;${start(i)}`) +
      `<g data-step="${step}" data-state="${kind}">` +
      `<rect x="1" y="${BOX.y}" width="${box.toFixed(1)}" height="${BOX.height}" ${rect} stroke-width="2"/>` +
      `<text x="${(1 + box / 2).toFixed(1)}" y="26" font-size="12" text-anchor="middle" fill="${text}" ${FONT}>` +
      `${kind === 'done' ? '✓ ' : ''}${step.toUpperCase()}</text>` +
      `</g>`,
  )
}

export function titleSvg(state: State): { source: string; alt: string } {
  const source = slice(
    TITLE.x + TITLE.width + TITLE.gap,
    'title',
    GRAY,
    cycle('text[data-title] tspan') +
      `<text data-title="" x="${TITLE.x}" y="27" font-size="14" ${FONT}>` +
      [...'ARCFLOW'].map((ch, i) => `<tspan fill="${RAINBOW[i]}" style="${start(i)}">${ch}</tspan>`).join('') +
      `</text>`,
  )
  const earlier = state.done.filter(s => s !== state.current)
  const alt =
    state.current === undefined
      ? 'arcflow: no step started'
      : `arcflow: current step ${state.current}${earlier.length > 0 ? `; done ${earlier.join(', ')}` : ''}`
  return { source, alt }
}
