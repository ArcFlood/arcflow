import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

// The arcflow-first rule (spec/SPEC-arcflow-first.md). Repo files only, never ~/.claude: a sync that copies a
// live CLAUDE.md which lost the rule fails here.
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

for (const path of ['README.md', 'claude/CLAUDE.md']) {
  test(`${path} says every task goes through arcflow, why, and that only the person can skip a step`, () => {
    const text = read(path)
    assert.match(text, /only the person can skip/i)
    assert.match(text, /structured process/i)
    // Questions and read-only requests do not start the lifecycle.
    assert.match(text, /every task that changes files/i)
  })
}

test('claude/CLAUDE.md counts a bug fix as a task that starts with debugging-and-error-recovery', () => {
  assert.match(read('claude/CLAUDE.md'), /bug fix[^\n]*debugging-and-error-recovery/i)
})

test('the README states the rule above the restore steps', () => {
  const text = read('README.md')
  const rule = text.indexOf('## For an AI setting arcflow up')
  assert.ok(rule !== -1 && rule < text.indexOf('## Restore on a new machine'))
})

// The personal rules (spec/SPEC-personal-rules.html).
test('claude/CLAUDE.md holds the personal rules without the conflicts they came with', () => {
  const text = read('claude/CLAUDE.md')
  for (const heading of ['Response format', 'External content', 'Engineering rules']) {
    assert.ok(text.includes(`\n## ${heading}\n`), heading)
  }
  assert.match(text, /`ANSWER:`/)
  assert.match(text, /`NEXT:`/)
  assert.match(text, /`ACTIONS:`[^\n]*only when[^\n]*asks/i)
  assert.doesNotMatch(text, /SUMMARY:/)
  assert.match(text, /PRD[^\n]*only for new features/i)
  assert.match(text, /PR description in HTML[^\n]*plain prose/i)
  assert.match(text, /questions only during `\/spec`/i)
  assert.match(text, /advance on your own/i)
})

test('the README gives small changes the same starting point as claude/CLAUDE.md', () => {
  for (const path of ['README.md', 'claude/CLAUDE.md']) {
    const rule = read(path).split('\n').find(line => /small change[^\n]*starts? at `\/build`/i.test(line)) ?? ''
    for (const scope of ['new feature', 'schemas', 'APIs', 'data flow', 'permissions']) assert.ok(rule.includes(scope), `${path}: ${scope}`)
  }
})

test('the design rules are a skill that claude/CLAUDE.md points to for UI work', () => {
  assert.match(read('claude/skills/design-rules/SKILL.md'), /^---\nname: design-rules\ndescription: .*UI/)
  assert.match(read('claude/CLAUDE.md'), /UI[^\n]*`design-rules`/)
})

test('claude/CLAUDE.md says a bug fix needs no PRD and a permanent rule needs approval first', () => {
  const text = read('claude/CLAUDE.md')
  assert.match(text, /bug fix never needs a PRD/i)
  assert.match(text, /permanent rule[^\n]*approv[^\n]*first/i)
})

test('every step that writes or reads the plan uses tasks/plan.html', () => {
  for (const path of [
    'claude/commands/plan.md',
    'claude/commands/build.md',
    'claude/skills/planning-and-task-breakdown/SKILL.md',
    'claude/skills/spec-driven-development/SKILL.md',
  ]) {
    const text = read(path)
    assert.ok(text.includes('tasks/plan.html'), path)
    // Plans written before the switch are still found, never orphaned.
    assert.doesNotMatch(text.replaceAll('older `tasks/plan.md`', ''), /tasks\/plan\.md/, path)
  }
})

test('claude/CLAUDE.md keeps the shortcut: comments ponytail writes', () => {
  assert.match(read('claude/CLAUDE.md'), /justify a workaround[^\n]*keep `shortcut:` comments/i)
})

test('/open-pr replaces the built-in /ship and keeps its guards', () => {
  const command = read('claude/commands/open-pr.md')
  // Only the person starts it: typing it is the approval to commit, push and open the pull request.
  assert.match(command, /^disable-model-invocation: true$/m)
  for (const guard of [/never merge/i, /never force-push/i, /never commit secrets/i, /tests fail[^\n]*stop/i]) assert.match(command, guard)
  for (const path of ['README.md', 'claude/CLAUDE.md']) assert.ok(read(path).includes('`/open-pr`'), path)
  assert.match(read('claude/CLAUDE.md'), /`\/open-pr`, and any commit, push or merge, waits for the person/)
})
