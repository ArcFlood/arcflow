import assert from 'node:assert/strict'
import { test } from 'node:test'

import { COMMAND_NAMES, EMPTY, STEPS, apply, commandFor, fillFor, sendFor, promptTrigger, toolTrigger } from './steps.ts'
import type { State } from './steps.ts'
import { kindOf } from './svg.ts'

const run = (...triggers: Parameters<typeof apply>[1][]) => triggers.reduce(apply, EMPTY)
const skill = (value: string) => ({ kind: 'skill' as const, value })
const command = (value: string) => ({ kind: 'command' as const, value })
const file = (value: string) => ({ kind: 'file' as const, value })

test('every skill in the table starts its step', () => {
  const table = {
    'spec-driven-development': 'spec',
    'planning-and-task-breakdown': 'plan',
    'incremental-implementation': 'build',
    'test-driven-development': 'test',
    'code-review-and-quality': 'review',
    'code-simplification': 'simplify',
    'shipping-and-launch': 'checklist',
    'ship-local': 'ship',
  }
  for (const [name, step] of Object.entries(table)) assert.equal(run(skill(name)).current, step, name)
})

test('every command in the table starts its step, with or without slash and arguments', () => {
  const table = { spec: 'spec', plan: 'plan', build: 'build', test: 'test', review: 'review', 'code-simplify': 'simplify', 'ship-checklist': 'checklist', ship: 'ship' }
  for (const [name, step] of Object.entries(table)) {
    assert.equal(run(command(name)).current, step, name)
    assert.equal(run(command(`/${name} auto`)).current, step, `/${name} auto`)
  }
})

test('a plugin-prefixed skill maps like the plain one', () => {
  assert.equal(run(skill('code-review-and-quality:code-review-and-quality')).current, 'review')
})

test('reading a skill or command file starts its step', () => {
  assert.equal(run(file('/Users/x/.claude/skills/planning-and-task-breakdown/SKILL.md')).current, 'plan')
  assert.equal(run(file('/Users/x/.claude/commands/ship-checklist.md')).current, 'checklist')
})

test('unrelated names and files change nothing', () => {
  assert.deepEqual(run(skill('ponytail:ponytail-review')), EMPTY)
  assert.deepEqual(run(skill('constructor')), EMPTY)
  assert.deepEqual(run(command('/clear')), EMPTY)
  assert.deepEqual(run(file('/repo/src/spec.md')), EMPTY)
  assert.deepEqual(run(file('/repo/arcflow/claude/commands/review.md')), EMPTY)
  assert.deepEqual(run(file('/repo/arcflow/claude/skills/spec-driven-development/SKILL.md')), EMPTY)
  assert.deepEqual(run(file('/Users/x/.claude/skills/spec-driven-development/notes.md')), EMPTY)
})

test('earlier steps show as done once a later one starts', () => {
  const s = run(command('spec'), skill('planning-and-task-breakdown'))
  assert.equal(s.current, 'plan')
  assert.deepEqual(s.done, ['spec', 'plan'])
})

test('a step out of order becomes current and skipped steps stay not done', () => {
  const s = run(command('review'))
  assert.equal(s.current, 'review')
  assert.deepEqual(s.done, ['review'])
})

test('going back unchecks every later step and keeps earlier ones', () => {
  const s = run(command('spec'), command('plan'), command('build'), command('review'), command('plan'))
  assert.equal(s.current, 'plan')
  assert.deepEqual(s.done, ['spec', 'plan'])
})

test('going back by a skill load unchecks later steps too', () => {
  const s = run(command('spec'), command('plan'), command('build'), command('test'), command('review'), skill('test-driven-development'))
  assert.deepEqual(s, { current: 'test', done: ['spec', 'plan', 'build', 'test'] })
})

test('reading an earlier step\'s skill or command file never moves the band back', () => {
  const at = run(command('spec'), command('plan'), command('review'))
  assert.deepEqual(apply(at, file('/Users/x/.claude/skills/spec-driven-development/SKILL.md')), at)
  assert.deepEqual(apply(at, file('/Users/x/.claude/commands/plan.md')), at)
})

test('reading a later step\'s command file still moves the band forward', () => {
  const s = apply(run(command('review')), file('/Users/x/.claude/commands/code-simplify.md'))
  assert.equal(s.current, 'simplify')
})

test('a file read never jumps past the next step', () => {
  const at = run(command('build'))
  assert.deepEqual(apply(at, file('/Users/x/.claude/commands/ship.md')), at)
})

test('after a stray read is ignored, the next step\'s file still moves the band', () => {
  const s = [file('/Users/x/.claude/commands/ship.md'), file('/Users/x/.claude/commands/test.md')].reduce(apply, run(command('build')))
  assert.equal(s.current, 'test')
})

test('going back to the first step leaves only it done', () => {
  const s = run(command('spec'), command('build'), command('review'), command('spec'))
  assert.deepEqual(s, { current: 'spec', done: ['spec'] })
})

test('test-driven-development during build stays on build', () => {
  const building = run(command('build'))
  assert.equal(apply(building, skill('test-driven-development')).current, 'build')
  assert.equal(apply(building, file('/Users/x/.claude/skills/test-driven-development/SKILL.md')).current, 'build')
  assert.equal(apply(building, command('/test')).current, 'test')
})

test('done is kept in lifecycle order', () => {
  // A hand-made state apply never produces: done out of order.
  const unordered = { current: 'review', done: ['review', 'spec'] } as State
  assert.deepEqual(apply(unordered, command('ship')).done, ['spec', 'review', 'ship'])
  assert.equal(STEPS.length, 8)
})

test('test-driven-development after build is no longer current starts test', () => {
  assert.equal(run(command('build'), command('review'), skill('test-driven-development')).current, 'test')
})

test('commandFor names the command that starts each step', () => {
  assert.deepEqual(STEPS.map(commandFor), ['spec', 'plan', 'build', 'test', 'review', 'code-simplify', 'ship-checklist', 'ship'])
  for (const step of STEPS) assert.equal(apply(EMPTY, command(`/${commandFor(step)} `)).current, step)
})

test('a press fills an empty prompt box and appends after a draft, never over it', () => {
  assert.deepEqual(fillFor('plan', ''), { text: '/plan ', mode: 'append' })
  assert.deepEqual(fillFor('simplify', '  \n'), { text: '/code-simplify ', mode: 'replace' })
  assert.deepEqual(fillFor('plan', 'half a thought'), { text: ' /plan ', mode: 'append' })
  assert.deepEqual(fillFor('plan', 'half a thought\n'), { text: '/plan ', mode: 'append' })
  assert.deepEqual(fillFor('plan', '/spec '), { text: '/plan ', mode: 'append' })
})

test('a press again (Enter on the focused button) does not add the command twice', () => {
  assert.equal(fillFor('plan', '/plan '), undefined)
  assert.equal(fillFor('plan', 'do this /plan '), undefined)
})

test('a draft that ends in a path with the command\'s name still gets the command', () => {
  assert.deepEqual(fillFor('plan', 'read docs/plan'), { text: ' /plan ', mode: 'append' })
})

test('only the command as the draft\'s last word counts as a repeat press', () => {
  assert.deepEqual(fillFor('ship', 'do /ship-checklist'), { text: ' /ship ', mode: 'append' })
  assert.deepEqual(fillFor('checklist', 'do /ship'), { text: ' /ship-checklist ', mode: 'append' })
  assert.deepEqual(fillFor('plan', '/plan more'), { text: ' /plan ', mode: 'append' })
  assert.equal(fillFor('plan', '/plan'), undefined)
  assert.equal(fillFor('simplify', 'x /code-simplify'), undefined)
})

test('any whitespace separates the command: tabs and Windows line ends too', () => {
  assert.deepEqual(fillFor('plan', 'x\r\n'), { text: '/plan ', mode: 'append' })
  assert.deepEqual(fillFor('plan', 'x\t'), { text: '/plan ', mode: 'append' })
  assert.equal(fillFor('plan', 'x /plan\r\n'), undefined)
  assert.equal(fillFor('plan', 'x\t/plan'), undefined)
})

test('a repeat press sends a draft that starts with a command as that command run', () => {
  assert.deepEqual(sendFor('/plan '), { command: 'plan', args: '' })
  assert.deepEqual(sendFor('/code-simplify'), { command: 'code-simplify', args: '' })
  assert.deepEqual(sendFor('/agent-skills:spec a page'), { command: 'agent-skills:spec', args: 'a page' })
  assert.deepEqual(sendFor('/spec a login page\n/plan '), { command: 'spec', args: 'a login page\n/plan' })
})

test('a command run reads its name and args across any whitespace', () => {
  assert.deepEqual(sendFor('  /plan x'), { command: 'plan', args: 'x' })
  assert.deepEqual(sendFor('\n/spec a'), { command: 'spec', args: 'a' })
  assert.deepEqual(sendFor('/a:b:c x'), { command: 'a:b:c', args: 'x' })
  assert.deepEqual(sendFor('/spec  two  spaces'), { command: 'spec', args: 'two  spaces' })
  assert.deepEqual(sendFor('/plan\targs'), { command: 'plan', args: 'args' })
  assert.deepEqual(sendFor('/plan\r\n'), { command: 'plan', args: '' })
})

test('a bare slash or a slash then a space is a message, not a command', () => {
  assert.deepEqual(sendFor('/'), { text: '/' })
  assert.deepEqual(sendFor('/ plan'), { text: '/ plan' })
})

test('a repeat press sends any other draft as the person\'s message', () => {
  assert.deepEqual(sendFor('do this /plan '), { text: 'do this /plan' })
  assert.deepEqual(sendFor('/Users/me/notes /plan'), { text: '/Users/me/notes /plan' })
})

test('a prompt that starts with a path is not a command, even when the path holds a colon', () => {
  assert.deepEqual(run(command('/tmp/a:build fails')), EMPTY)
  assert.deepEqual(run(command('/Users/x/.claude/commands/spec.md is broken')), EMPTY)
})

test('a plugin-prefixed command maps like the plain one, whatever follows it', () => {
  assert.equal(run(command('/arcflow:review')).current, 'review')
  assert.equal(run(command('/spec\nthe rest of the prompt')).current, 'spec')
  assert.equal(run(command('/spec\targs')).current, 'spec')
  assert.equal(run(command('  /plan  ')).current, 'plan')
})

test('command text that only looks like a lifecycle command changes nothing', () => {
  for (const text of ['', '/', '   ', '/ spec', '//spec', '/shipping', '/review.', '/plan:', '/simplify', '/checklist', '/spec-driven-development', '/toString', '/__proto__', '/a11y', '/webperf', '/constraints', '/clear'])
    assert.deepEqual(run(command(text)), EMPTY, JSON.stringify(text))
})

test('a path that almost matches a skill or command file changes nothing', () => {
  for (const path of [
    '/Users/x/.claude/skills/spec-driven-development/SKILL.md.bak',
    '/Users/x/.claude/commands/review.md.bak',
    '/Users/x/.claude/commands/archive/review.md',
    '/Users/x/.claude/skills/old/spec-driven-development/SKILL.md',
    '/Users/x/my.claude/commands/review.md',
    '/Users/x/my.claude/skills/spec-driven-development/SKILL.md',
    '.claude/commands/review.md',
    '/Users/x/.claude/skills/spec/SKILL.md',
    '/Users/x/.claude/commands/spec-driven-development.md',
    '/Users/x/.claude/commands/.md',
    '',
  ])
    assert.deepEqual(run(file(path)), EMPTY, path)
})

test('every command file and every skill file in the table starts its step', () => {
  for (const step of STEPS.filter(s => s !== 'ship'))
    assert.equal(run(file(`/Users/x/.claude/commands/${commandFor(step)}.md`)).current, step)
  const skills = ['spec-driven-development', 'planning-and-task-breakdown', 'incremental-implementation', 'test-driven-development', 'code-review-and-quality', 'code-simplification', 'shipping-and-launch', 'ship-local']
  skills.forEach((name, i) => assert.equal(run(file(`/Users/x/.claude/skills/${name}/SKILL.md`)).current, STEPS[i], name))
})

test('the command.run filter is the eight lifecycle commands and the name /ship resolves to', () => {
  assert.deepEqual(COMMAND_NAMES, ['spec', 'plan', 'build', 'test', 'review', 'code-simplify', 'ship-checklist', 'ship', 'ship-local'])
  assert.equal(run(command('ship-local')).current, 'ship')
  assert.equal(commandFor('ship'), 'ship')
})

test('a skill name is never read as a command name, nor a command name as a skill', () => {
  for (const name of ['spec', 'review', 'ship', 'code-simplify', '', ':', 'x:']) assert.deepEqual(run(skill(name)), EMPTY, name)
})

test('a step that fires twice leaves the state as it was', () => {
  const once = run(command('spec'), command('build'))
  assert.deepEqual(apply(once, command('/build')), once)
  assert.deepEqual(apply(once, skill('incremental-implementation')), once)
})

test('apply never changes the state it was given', () => {
  const before: State = { current: 'spec', done: ['spec'] }
  Object.freeze(before.done)
  apply(Object.freeze(before), command('plan'))
  run(command('ship'))
  assert.deepEqual(EMPTY, { done: [] })
})

test('stored state with unknown or repeated steps is cleaned by the next step', () => {
  const stale = { current: 'bogus', done: ['bogus', 'spec', 'spec'] } as unknown as State
  assert.deepEqual(apply(stale, command('plan')), { current: 'plan', done: ['spec', 'plan'] })
})

test('a full run in order ends with ship current and all eight done', () => {
  const s = STEPS.reduce((state, step) => apply(state, command(commandFor(step))), EMPTY)
  assert.equal(s.current, 'ship')
  assert.deepEqual(s.done, [...STEPS])
  assert.deepEqual(STEPS.map(step => kindOf(s, step)), [...Array(7).fill('done'), 'current'])
})

test('a slash prompt from the person is a command trigger', () => {
  for (const origin of ['composer', 'bridge', 'sdk'])
    assert.deepEqual(promptTrigger('  /plan the next bit', origin), { kind: 'command', value: '/plan the next bit' }, origin)
})

test('a prompt that is not the person\'s, or not a slash prompt, is no trigger', () => {
  for (const origin of ['plugin', 'channel', 'peer', 'peer-send-message', 'task-notification', 'scheduled-trigger', 'projects-relay', 'coordinator', 'observer', 'unclassified'])
    assert.equal(promptTrigger('/ship', origin), undefined, origin)
  assert.equal(promptTrigger('ship it', 'composer'), undefined)
  assert.equal(promptTrigger('', 'composer'), undefined)
})

test('a Skill or Read call in the main loop is a trigger', () => {
  assert.deepEqual(toolTrigger({ tool: 'Skill', skill: 'code-review-and-quality' }), { kind: 'skill', value: 'code-review-and-quality' })
  assert.deepEqual(toolTrigger({ tool: 'Read', file_path: '/Users/x/.claude/commands/plan.md' }), { kind: 'file', value: '/Users/x/.claude/commands/plan.md' })
})

test('a subagent\'s call, another tool, or a call with no name is no trigger', () => {
  assert.equal(toolTrigger({ tool: 'Skill', skill: 'test-driven-development', agentId: 'a1' }), undefined)
  assert.equal(toolTrigger({ tool: 'Read', file_path: '/Users/x/.claude/commands/plan.md', agentId: 'a1' }), undefined)
  assert.equal(toolTrigger({ tool: 'Bash', file_path: '/Users/x/.claude/commands/plan.md' }), undefined)
  assert.equal(toolTrigger({ tool: 'Skill' }), undefined)
  assert.equal(toolTrigger({ tool: 'Read', file_path: 42 }), undefined)
})
