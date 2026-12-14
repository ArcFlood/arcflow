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
