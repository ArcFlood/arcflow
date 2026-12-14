import assert from 'node:assert/strict'
import { test } from 'node:test'

import { EMPTY, STEPS, apply } from './steps.ts'
import { STRIP, kindOf, labelFor, stepSvg, stripSvg, titleSvg } from './svg.ts'

const COLORS = ['#ff2222', '#ff8800', '#ffee00', '#88ff00', '#00ff88', '#00eeff', '#0088ff', '#cc44ff']
const num = (text: string, name: string) => Number(new RegExp(` ${name}="([\\d.]+)"`).exec(text)?.[1])
const sliceWidth = (source: string) => Number(/viewBox="0 0 ([\d.]+) 36"/.exec(source)?.[1])
const stripes = (source: string) => source.match(/<rect data-stripe="\w+"[^>]*>/g) ?? []
const box = (source: string) => /<g data-step[^>]*>(.*?)<\/g>/.exec(source)?.[1] ?? ''

test('kindOf: no step started, all eight dim', () => {
  assert.deepEqual(STEPS.map(step => kindOf(EMPTY, step)), Array(8).fill('dim'))
})

test('kindOf: current, done and not started', () => {
  const state = apply(apply(EMPTY, { kind: 'command', value: 'spec' }), { kind: 'command', value: 'plan' })
  assert.equal(kindOf(state, 'plan'), 'current')
  assert.equal(kindOf(state, 'spec'), 'done')
  assert.equal(kindOf(state, 'build'), 'dim')
})

test('kindOf: a skipped step stays dim and a later step stays done after going back', () => {
  assert.equal(kindOf({ current: 'review', done: ['review'] }, 'spec'), 'dim')
  assert.equal(kindOf({ current: 'build', done: ['build', 'review'] }, 'build'), 'current')
  assert.equal(kindOf({ current: 'build', done: ['build', 'review'] }, 'review'), 'done')
})

test('a current step is filled with its color and has no check', () => {
  const source = stepSvg('plan', 'current')
  assert.match(source, /data-step="plan" data-state="current"/)
  assert.match(box(source), /<rect[^>]* fill="#ff8800"/)
  assert.doesNotMatch(box(source), /✓/)
})

test('a done step has its color as outline and a check', () => {
  const source = stepSvg('spec', 'done')
  assert.match(box(source), /stroke="#ff2222"/)
  assert.doesNotMatch(box(source), /stroke-opacity/)
  assert.match(box(source), /✓ SPEC/)
})

test('a dim step has a faint outline in its color', () => {
  const source = stepSvg('build', 'dim')
  assert.match(box(source), /stroke="#ffee00" stroke-opacity="0.8"/)
  assert.match(box(source), />BUILD</)
})

test('every step slice is one still svg on navy with no stripes of its own', () => {
  STEPS.forEach(step => {
    const source = stepSvg(step, 'dim')
    assert.match(source, /^<svg [^>]*viewBox="0 0 [\d.]+ 36"[^>]*>.*<\/svg>$/, step)
    assert.match(source, /fill="#000011"/, step)
    const width = sliceWidth(source)
    assert.equal(stripes(source).length, 0, step)
    // A Button in the app holds only a still image.
    assert.doesNotMatch(source, /animation|<style/, step)
    // The box outline is 2 wide, centered on its edge: it reaches the slice's edges exactly.
    assert.equal(num(box(source), 'x'), 1, step)
    assert.equal(num(box(source), 'width'), Number((width - 2).toFixed(1)), step)
  })
})

test('a slice is the same width in every state, so the row never shifts', () => {
  assert.equal(sliceWidth(stepSvg('spec', 'done')), sliceWidth(stepSvg('spec', 'dim')))
  assert.equal(sliceWidth(stepSvg('spec', 'current')), sliceWidth(stepSvg('spec', 'dim')))
})

test('the title slice is navy with no stripes of its own', () => {
  const { source } = titleSvg(EMPTY)
  assert.match(source, /^<svg [^>]*viewBox="0 0 [\d.]+ 36"[^>]*>.*<\/svg>$/)
  assert.match(source, /fill="#000011"/)
  assert.equal(stripes(source).length, 0)
})

test('the strip has a gray segment over the title, then each step in its color over its slice', () => {
  const strip = stripSvg()
  const slices = [titleSvg(EMPTY).source, ...STEPS.map(step => stepSvg(step, 'dim'))]
  assert.match(strip, /^<svg [^>]*viewBox="0 0 [\d.]+ 4"[^>]*>.*<\/svg>$/)
  const segments = stripes(strip)
  assert.deepEqual(segments.map(r => /data-stripe="(\w+)"/.exec(r)?.[1]), ['title', ...STEPS])
  assert.deepEqual(segments.map(r => /fill="(#\w+)"/.exec(r)?.[1]), ['#8a8aa0', ...COLORS])
  let x = 0
  segments.forEach((r, i) => {
    assert.equal(num(r, 'x'), Number(x.toFixed(1)), String(i))
    assert.equal(num(r, 'y'), 0)
    assert.equal(num(r, 'height'), 4)
    assert.equal(num(r, 'width'), sliceWidth(slices[i]!), String(i))
    x += sliceWidth(slices[i]!)
  })
  assert.equal(Number(/viewBox="0 0 ([\d.]+) 4"/.exec(strip)?.[1]), Number(x.toFixed(1)))
  // The size register.tsx gives the strip's frame is the strip's own.
  assert.equal(STRIP.width.toFixed(1), x.toFixed(1))
  assert.equal(STRIP.height, 4)
})

test('the title letters start on the first seven step colors, and the colors move left to right', () => {
  const { source } = titleSvg(EMPTY)
  const letters = [...source.matchAll(/<tspan fill="(#\w+)" style="animation-delay:(-?[\d.]+)s">(\w)<\/tspan>/g)]
  assert.equal(letters.map(m => m[3]).join(''), 'ARCFLOW')
  assert.deepEqual(letters.map(m => m[1]), COLORS.slice(0, 7))
  // 6.4 s over eight colors, run backwards: a letter takes the color of the letter on its left 0.8 s later.
  assert.deepEqual(letters.map(m => Number(m[2])), [0, -5.6, -4.8, -4, -3.2, -2.4, -1.6])
})

test('the title cycles all eight colors every 6.4 s, forever', () => {
  const { source } = titleSvg(EMPTY)
  const frames = /@keyframes arc\{(.*?)\}\}/.exec(source)?.[1] ?? ''
  assert.deepEqual(frames.match(/#\w{6}/g), [...COLORS, COLORS[0]])
  assert.match(source, /tspan\[style\]\{animation:arc 6.4s linear infinite reverse\}/)
})

test('the title is still under reduce motion', () => {
  assert.match(titleSvg(EMPTY).source, /@media \(prefers-reduced-motion:reduce\)\{tspan\[style\]\{animation:none\}\}/)
})

test('the title alt names the current step and the done steps', () => {
  assert.equal(titleSvg(EMPTY).alt, 'arcflow: no step started')
  const state = apply(apply(EMPTY, { kind: 'command', value: 'spec' }), { kind: 'command', value: 'review' })
  assert.equal(titleSvg(state).alt, 'arcflow: current step review; done spec')
  assert.equal(titleSvg(apply(EMPTY, { kind: 'command', value: 'spec' })).alt, 'arcflow: current step spec')
})

test('current has dark text on its color, done white text on navy, dim dim text on navy', () => {
  assert.match(box(stepSvg('plan', 'current')), /<text[^>]* fill="#000011"/)
  assert.match(box(stepSvg('plan', 'done')), /<rect[^>]* fill="#0a0a33"/)
  assert.match(box(stepSvg('plan', 'done')), /<text[^>]* fill="#ffffff"/)
  assert.match(box(stepSvg('plan', 'dim')), /<rect[^>]* fill="#0a0a33"/)
  assert.match(box(stepSvg('plan', 'dim')), /<text[^>]* fill="#7a7ab8"/)
  assert.doesNotMatch(box(stepSvg('plan', 'dim')), /✓/)
  assert.doesNotMatch(box(stepSvg('plan', 'current')), /stroke-opacity/)
  for (const kind of ['current', 'done', 'dim'] as const) assert.doesNotMatch(stepSvg('plan', kind), / rx=|prefers-color-scheme|currentColor|var\(/)
})

test('the title alt lists several done steps in lifecycle order and leaves the current one out', () => {
  assert.equal(titleSvg({ current: 'plan', done: ['spec', 'plan', 'review', 'ship'] }).alt, 'arcflow: current step plan; done spec, review, ship')
})

test('a step button is named by its step and state', () => {
  assert.equal(labelFor('spec', 'current'), 'spec, current')
  assert.equal(labelFor('plan', 'done'), 'plan, done')
  assert.equal(labelFor('build', 'dim'), 'build, not started')
})

test('the step segments of the strip loop the rainbow left to right from their own colors; the title segment stays gray', () => {
  const strip = stripSvg()
  assert.match(strip, /rect\[style\]\{animation:arc 6.4s linear infinite reverse\}/)
  assert.match(strip, /@media \(prefers-reduced-motion:reduce\)\{rect\[style\]\{animation:none\}\}/)
  const segments = stripes(strip)
  assert.doesNotMatch(segments[0]!, /style=/)
  assert.deepEqual(
    segments.slice(1).map(r => Number(/animation-delay:(-?[\d.]+)s/.exec(r)?.[1])),
    STEPS.map((_, i) => +(-((8 - i) % 8) * 0.8).toFixed(2) || 0),
  )
})
