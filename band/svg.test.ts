import assert from 'node:assert/strict'
import { test } from 'node:test'

import { EMPTY, STEPS, apply } from './steps.ts'
import { kindOf, labelFor, stepSvg, titleSvg } from './svg.ts'

const COLORS = ['#ff2222', '#ff8800', '#ffee00', '#88ff00', '#00ff88', '#00eeff', '#0088ff', '#cc44ff']
const num = (text: string, name: string) => Number(new RegExp(` ${name}="([\\d.]+)"`).exec(text)?.[1])
const sliceWidth = (source: string) => Number(/viewBox="0 0 ([\d.]+) 44"/.exec(source)?.[1])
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

test('every step slice is one svg on navy whose two stripes have its color and its full width', () => {
  STEPS.forEach((step, i) => {
    const source = stepSvg(step, 'dim')
    assert.match(source, /^<svg [^>]*viewBox="0 0 [\d.]+ 44"[^>]*>.*<\/svg>$/, step)
    assert.match(source, /fill="#000011"/, step)
    const width = sliceWidth(source)
    const both = stripes(source)
    assert.equal(both.length, 2, step)
    for (const stripe of both) {
      assert.match(stripe, new RegExp(`data-stripe="${step}"`), step)
      assert.match(stripe, new RegExp(`fill="${COLORS[i]}"`), step)
      assert.equal(num(stripe, 'x'), 0, step)
      assert.equal(num(stripe, 'width'), width, step)
    }
    // The box outline is 2 wide, centered on its edge: it reaches the slice's edges exactly.
    assert.equal(num(box(source), 'x'), 1, step)
    assert.equal(num(box(source), 'width'), Number((width - 2).toFixed(1)), step)
  })
})

test('a slice is the same width in every state, so the row never shifts', () => {
  assert.equal(sliceWidth(stepSvg('spec', 'done')), sliceWidth(stepSvg('spec', 'dim')))
  assert.equal(sliceWidth(stepSvg('spec', 'current')), sliceWidth(stepSvg('spec', 'dim')))
})

test('the title slice has two gray full-width stripes and the name', () => {
  const { source } = titleSvg(EMPTY)
  assert.match(source, /^<svg [^>]*viewBox="0 0 [\d.]+ 44"[^>]*>.*<\/svg>$/)
  assert.match(source, /fill="#000011"/)
  const both = stripes(source)
  assert.equal(both.length, 2)
  for (const stripe of both) {
    assert.match(stripe, /data-stripe="title"[^>]* fill="#8a8aa0"/)
    assert.equal(num(stripe, 'x'), 0)
    assert.equal(num(stripe, 'width'), sliceWidth(source))
  }
})

test('the title letters start on the first seven step colors, and the colors move left to right', () => {
  const { source } = titleSvg(EMPTY)
  const letters = [...source.matchAll(/<tspan fill="(#\w+)" style="animation-delay:(-?[\d.]+)s;animation-iteration-count:([\d.]+)">(\w)<\/tspan>/g)]
  assert.equal(letters.map(m => m[4]).join(''), 'ARCFLOW')
  assert.deepEqual(letters.map(m => m[1]), COLORS.slice(0, 7))
  // 4 s over eight colors, run backwards: a letter takes the color of the letter on its left half a second later.
  assert.deepEqual(letters.map(m => Number(m[2])), [0, -3.5, -3, -2.5, -2, -1.5, -1])
  // The skipped part of the cycle is added back, so every letter shows one full 4 s cycle and stops on its own color.
  assert.deepEqual(letters.map(m => Number(m[3])), [1, 1.875, 1.75, 1.625, 1.5, 1.375, 1.25])
})

test('the title cycles all eight colors once, in 4 s', () => {
  const { source } = titleSvg(EMPTY)
  const frames = /@keyframes arc\{(.*?)\}\}/.exec(source)?.[1] ?? ''
  assert.deepEqual(frames.match(/#\w{6}/g), [...COLORS, COLORS[0]])
  assert.match(source, /text\[data-title\] tspan\{animation:arc 4s linear reverse\}/)
})

test('the title is still under reduce motion', () => {
  assert.match(titleSvg(EMPTY).source, /@media \(prefers-reduced-motion:reduce\)\{text\[data-title\] tspan\{animation:none\}\}/)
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

test('the stripes sit on the top and bottom edges of every slice', () => {
  for (const source of [titleSvg(EMPTY).source, ...STEPS.map(step => stepSvg(step, 'done'))]) {
    const ys = (source.match(/<rect data-stripe="\w+"[^>]*>/g) ?? []).map(s => [num(s, 'y'), num(s, 'height')])
    assert.equal(ys[0]![0], 0)
    assert.ok(ys[0]![1]! > 0)
    assert.equal(ys[1]![0]! + ys[1]![1]!, 44)
  }
})

test('the title alt lists several done steps in lifecycle order and leaves the current one out', () => {
  assert.equal(titleSvg({ current: 'plan', done: ['spec', 'plan', 'review', 'ship'] }).alt, 'arcflow: current step plan; done spec, review, ship')
})

test('a step button is named by its step and state', () => {
  assert.equal(labelFor('spec', 'current'), 'spec, current')
  assert.equal(labelFor('plan', 'done'), 'plan, done')
  assert.equal(labelFor('build', 'dim'), 'build, not started')
})

test('step stripes cycle the rainbow once left to right, starting and ending on their step color, and stop for reduced motion', () => {
  STEPS.forEach((step, i) => {
    const source = stepSvg(step, 'dim')
    assert.match(source, new RegExp(String.raw`rect\[data-stripe="${step}"\]\{animation:arc 4s linear reverse;animation-delay:(-?[\d.]+)s;animation-iteration-count:([\d.]+)\}`), step)
    const skip = ((8 - i) % 8) * 0.5
    assert.equal(Number(/animation-delay:(-?[\d.]+)s/.exec(source)?.[1]), -skip || 0, step)
    assert.equal(Number(/animation-iteration-count:([\d.]+)/.exec(source)?.[1]), 1 + skip / 4, step)
    assert.match(source, new RegExp(String.raw`@media \(prefers-reduced-motion:reduce\)\{rect\[data-stripe="${step}"\]\{animation:none\}\}`), step)
  })
})
