// Writes band/banner.svg, the README's picture of the band: every slice side by side, as the app lays them out.
// Run: node band/banner.ts
import { writeFileSync } from 'node:fs'

import { STEPS } from './steps.ts'
import type { State } from './steps.ts'
import { kindOf, stepSvg, stripSvg, titleSvg } from './svg.ts'

export const BANNER = new URL('banner.svg', import.meta.url)

export function bannerSvg(): string {
  // Mid-lifecycle, so the banner shows all three looks: done, current and not started.
  const state: State = { current: 'build', done: ['spec', 'plan', 'build'] }
  const slices = [titleSvg(state).source, ...STEPS.map(step => stepSvg(step, kindOf(state, step)))]
  const at = (source: string, x: number, y: number) => source.replace('<svg ', `<svg x="${x.toFixed(1)}" y="${y}" `)
  const size = (source: string, name: string) => Number(new RegExp(`${name}="([\\d.]+)"`).exec(source)![1])

  // A strip, the slices side by side under it, and the strip again.
  const strip = stripSvg()
  const stripe = size(strip, 'height')
  let x = 0
  const placed = slices.map(source => {
    const svg = at(source, x, stripe)
    x += size(source, 'width')
    return svg
  })
  const height = stripe * 2 + size(slices[0]!, 'height')
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x.toFixed(1)} ${height}" width="${x.toFixed(1)}" height="${height}">` +
    `<title>${titleSvg(state).alt}</title>${at(strip, 0, 0)}${placed.join('')}${at(strip, 0, height - stripe)}</svg>\n`
  )
}

if (import.meta.main) writeFileSync(BANNER, bannerSvg())
