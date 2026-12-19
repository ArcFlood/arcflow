// The band as SVG in the style of x-ray-dev-tool's panel: a slice for the title and one per step.
// Only the title moves: a step slice sits in a Button, where the app draws only a still image. Pure: values
// in, strings out.

import { STEPS } from './steps.ts'
import type { State, Step } from './steps.ts'

// One color per step, in lifecycle order.
const RAINBOW = ['#ff2222', '#ff8800', '#ffee00', '#88ff00', '#00ff88', '#00eeff', '#0088ff', '#cc44ff']
const NAVY = '#000011'
const FONT = 'font-family="Menlo, Consolas, monospace" font-weight="900"'
// Menlo is 0.6em wide; other monospace fonts are close enough for a box.
const CHAR = 7.2
// A slice's height, which is the band's.
const HEIGHT = 36
const BOX = { y: 7, height: 22, pad: 8 }
// Seconds for a title letter to pass through all eight colors. It loops for as long as the band shows.
const CYCLE = 6.4
const TITLE = { x: 12, width: 7 * 8.4, gap: 13 }
// The title letters' rainbow cycle. CSS, not SMIL: only CSS can stop for prefers-reduced-motion, where each
// letter keeps its own fill. tspan[style], not a data- attribute: the app's frame drops data- attributes.
const TITLE_STYLE =
  `<style>@keyframes arc{${[...RAINBOW, RAINBOW[0]].map((c, i) => `${i * 12.5}%{fill:${c}}`).join('')}}` +
  `tspan[style]{animation:arc ${CYCLE}s linear infinite reverse}` +
  `@media (prefers-reduced-motion:reduce){tspan[style]{animation:none}}</style>`
// The cycle runs backwards, so the colors move left to right. A negative delay starts color i on itself:
// in a reversed cycle, color i comes up (8 - i) eighths in.
const start = (i: number) => `animation-delay:${+((-((8 - i) % 8) * CYCLE) / 8).toFixed(2) || 0}s`

const titleWidth = TITLE.x + TITLE.width + TITLE.gap
// Every box leaves room for the check mark, so the row never shifts as steps finish.
const boxWidth = (step: Step) => (step.length + 2) * CHAR + BOX.pad * 2

// The title's size in CSS pixels. The app draws an animated Svg in a frame, which needs it given.
export const TITLE_SIZE = { width: titleWidth, height: HEIGHT }

export type Kind = 'current' | 'done' | 'dim'

export const kindOf = (state: State, step: Step): Kind =>
  step === state.current ? 'current' : state.done.includes(step) ? 'done' : 'dim'

// A step button's name for assistive technology.
export const labelFor = (step: Step, kind: Kind): string => `${step}, ${kind === 'dim' ? 'not started' : kind}`

const svg = (width: number, height: number, body: string) => {
  const w = width.toFixed(1)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${height}" width="${w}" height="${height}">${body}</svg>`
}

// A slice has no background: the app's own shows through.
const slice = (width: number, body: string) => svg(width, HEIGHT, body)

export function stepSvg(step: Step, kind: Kind): string {
  const color = RAINBOW[STEPS.indexOf(step)]!
  const box = boxWidth(step)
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
    `<g data-step="${step}" data-state="${kind}">` +
      `<rect x="1" y="${BOX.y}" width="${box.toFixed(1)}" height="${BOX.height}" ${rect} stroke-width="2"/>` +
      `<text x="${(1 + box / 2).toFixed(1)}" y="22" font-size="12" text-anchor="middle" fill="${text}" ${FONT}>` +
      `${kind === 'done' ? '✓ ' : ''}${step.toUpperCase()}</text>` +
      `</g>`,
  )
}

export function titleSvg(state: State): { source: string; alt: string } {
  const source = slice(
    titleWidth,
    TITLE_STYLE +
      `<text x="${TITLE.x}" y="23" font-size="14" ${FONT}>` +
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
