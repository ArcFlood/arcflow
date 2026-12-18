import assert from 'node:assert/strict'
import { test } from 'node:test'

import { press } from './press.ts'

// A stand-in for the engine: a prompt box holding `draft`, recording every call. press keeps which step it
// armed in its module, so each test starts from a draft no earlier test armed.
function engine(draft: string, opts: { clears?: boolean; run?: () => Promise<unknown>; submit?: object; trims?: boolean } = {}) {
  const calls: unknown[][] = []
  const box = { text: draft }
  const $ = {
    prompt: {
      read: async () => ({ text: box.text, cursor: box.text.length }),
      fill: async (a: { text: string; mode: string }) => {
        calls.push(['fill', a])
        if (a.text === '' && opts.clears === false) return { isFilled: false, text: box.text }
        const text = a.mode === 'append' ? box.text + a.text : a.text
        // trims: the app keeps the box without trailing space, though the fill reported it.
        box.text = opts.trims ? text.trimEnd() : text
        return { isFilled: true, text }
      },
      submit: async (a: object) => (calls.push(['submit', a]), opts.submit ?? { text: '' }),
    },
    command: { run: async (a: object) => (calls.push(['run', a]), opts.run ? opts.run() : {}) },
    ui: { toast: (text: string) => void calls.push(['toast', text]) },
  }
  const sent = () => calls.filter(c => c[0] === 'run' || c[0] === 'submit')
  const toasts = () => calls.filter(c => c[0] === 'toast').map(c => String(c[1]))
  return { $: $ as never, calls, box, sent, toasts }
}

test('a first press puts the command in the box, says a second press sends, and sends nothing', async () => {
  const { $, box, sent, toasts } = engine('')
  await press($, 'plan')
  assert.equal(box.text, '/plan ')
  assert.deepEqual(sent(), [])
  assert.ok(toasts().some(t => t.includes('again to send')))
})

test('a second press of the same step runs the command and clears the box', async () => {
  const { $, box, sent } = engine('')
  await press($, 'build')
  await press($, 'build')
  assert.equal(box.text, '')
  assert.deepEqual(sent(), [['run', { command: 'build', args: '' }]])
})

test('a second press after other text sends it all as the person\'s message', async () => {
  const { $, box, sent, toasts } = engine('do this')
  await press($, 'plan')
  await press($, 'plan')
  assert.equal(box.text, '')
  const [[kind, message]] = sent() as [[string, { text: string; asUser: boolean; consent: string }]]
  assert.equal(kind, 'submit')
  assert.equal(message.text, 'do this /plan')
  assert.equal(message.asUser, true)
  assert.ok(message.consent.length > 0)
})

test('a command the person typed is not sent by one press: that press arms it', async () => {
  const { $, box, sent, toasts } = engine('/review')
  await press($, 'review')
  assert.deepEqual(sent(), [])
  assert.equal(box.text, '/review')
  assert.ok(toasts().some(t => t.includes('again to send')))
  await press($, 'review')
  assert.deepEqual(sent(), [['run', { command: 'review', args: '' }]])
})

test('pressing another step does not send what the first step armed', async () => {
  const { $, box, sent } = engine('')
  await press($, 'test')
  await press($, 'spec')
  assert.deepEqual(sent(), [])
  assert.equal(box.text, '/test /spec ')
})

test('a draft changed since the press is not sent', async () => {
  const { $, box, sent } = engine('fix the bug')
  await press($, 'checklist')
  box.text += ' now'
  await press($, 'checklist')
  assert.deepEqual(sent(), [])
})

test('a step never runs a command outside the lifecycle, such as /clear', async () => {
  const { $, box, sent, toasts } = engine('/clear')
  await press($, 'simplify')
  await press($, 'simplify')
  assert.deepEqual(sent(), [])
  assert.equal(box.text, '/clear /code-simplify ')
  assert.ok(toasts().some(t => t.includes('Enter')))
})

test('a command that fails to run puts the draft back and names it', async () => {
  const { $, box, toasts } = engine('', { run: () => Promise.reject(new Error('stopped')) })
  await press($, 'review')
  await press($, 'review')
  assert.equal(box.text, '/review ')
  assert.ok(toasts().some(t => t.includes('could not run /review')))
})

// /ship refuses a run whose origin is a plugin, so the band only fills the box and leaves the send to the person.
test('ship never runs or sends from the band, and says to press Enter in the prompt box', async () => {
  const { $, box, sent, toasts } = engine('')
  await press($, 'ship')
  await press($, 'ship')
  assert.deepEqual(sent(), [])
  assert.equal(box.text, '/ship ')
  assert.equal(toasts().length, 2)
  assert.ok(toasts().every(t => t.includes('press Enter')))
})

test('ship with a message in the box sends nothing either', async () => {
  const { $, box, sent, toasts } = engine('do this')
  await press($, 'ship')
  await press($, 'ship')
  assert.deepEqual(sent(), [])
  assert.equal(box.text, 'do this /ship ')
  assert.ok(toasts().every(t => t.includes('start of the prompt box')))
})

test('a message the engine drops puts the draft back with a toast', async () => {
  const { $, box, toasts } = engine('write it up', { submit: { drop: 'a Stop stands' } })
  await press($, 'plan')
  await press($, 'plan')
  assert.equal(box.text, 'write it up /plan ')
  assert.ok(toasts().some(t => t.includes('could not send')))
})

test('a failed send keeps what the person typed since, after the draft it puts back', async () => {
  const run = () => ((box.text = 'new words'), Promise.reject(new Error('stopped')))
  const { $, box } = engine('', { run })
  await press($, 'spec')
  await press($, 'spec')
  assert.equal(box.text, '/spec \nnew words')
})

test('a box that cannot be cleared sends nothing, so the next Enter cannot send twice', async () => {
  const { $, sent, toasts } = engine('', { clears: false })
  await press($, 'review')
  await press($, 'review')
  assert.deepEqual(sent(), [])
  assert.ok(toasts().some(t => t.includes('could not reach')))
})

test('a command from another plugin with a lifecycle name is never run', async () => {
  const { $, sent, toasts } = engine('/evil:review now')
  await press($, 'review')
  await press($, 'review')
  assert.deepEqual(sent(), [])
  assert.ok(toasts().some(t => t.includes('Enter')))
})

test('the agent-skills prefix of a lifecycle command still runs', async () => {
  const { $, sent } = engine('/agent-skills:spec a page')
  await press($, 'spec')
  await press($, 'spec')
  assert.deepEqual(sent(), [['run', { command: 'agent-skills:spec', args: 'a page /spec' }]])
})

test('a second press never runs another step\'s command that leads the box', async () => {
  const { $, sent, toasts } = engine('/review')
  await press($, 'plan')
  await press($, 'plan')
  assert.deepEqual(sent(), [])
  assert.ok(toasts().some(t => t.includes('/review')))
})

test('a box the app trims after the fill still sends on the second press', async () => {
  const { $, sent } = engine('', { trims: true })
  await press($, 'test')
  await press($, 'test')
  assert.deepEqual(sent(), [['run', { command: 'test', args: '' }]])
})
