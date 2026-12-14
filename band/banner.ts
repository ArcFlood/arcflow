// Writes band/banner.svg, the README's picture of the band: every slice side by side, as the app lays them out.
// Run: node band/banner.ts
import { writeFileSync } from 'node:fs'

import { STEPS } from './steps.ts'
import type { State } from './steps.ts'
import { kindOf, stepSvg, titleSvg } from './svg.ts'

export const BANNER = new URL('banner.svg', import.meta.url)

export function bannerSvg(): string {
  // Mid-lifecycle, so the banner shows all three looks: done, current and not started.
  const state: State = { current: 'build', done: ['spec', 'plan', 'build'] }
  const slices = [titleSvg(state).source, ...STEPS.map(step => stepSvg(step, kindOf(state, step)))]

  let x = 0
  const placed = slices.map(source => {
    const svg = source.replace('<svg ', `<svg x="${x.toFixed(1)}" `)
    x += Number(/width="([\d.]+)"/.exec(source)![1])
    return svg
  })
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x.toFixed(1)} 44" width="${x.toFixed(1)}" height="44">` +
    `<title>${titleSvg(state).alt}</title>${placed.join('')}</svg>\n`
  )
}

if (import.meta.main) writeFileSync(BANNER, bannerSvg())
