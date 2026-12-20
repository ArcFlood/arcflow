import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

import { STEPS } from './steps.ts'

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

test('only an approved /build auto plan commits without the person asking', () => {
  assert.match(read('claude/CLAUDE.md'), /approving a `\/build auto` plan approves its commits: one for the plan and one per task/i)
  const [single, auto] = read('claude/commands/build.md').split('## Autonomous')
  assert.doesNotMatch(single!, /^\d+\. Commit/m)
  assert.match(auto!, /one commit per task/)
  assert.match(auto!, /commit in place of step 7/)
  assert.match(read('claude/skills/spec-driven-development/SKILL.md'), /Keep the spec in version control[^\n]*once the person approves commits/)
  assert.match(read('claude/skills/performance-optimization/SKILL.md'), /\*\*Keep\.\*\* Once commits are approved/)
  assert.match(read('claude/skills/incremental-implementation/SKILL.md'), /\*\*Commit\*\*[^\n]*only when the person/)
  assert.match(read('claude/skills/git-workflow-and-versioning/SKILL.md'), /Once the person has approved commits[^\n]*each successful increment gets its own commit/)
  assert.match(read('claude/skills/code-simplification/SKILL.md'), /If tests pass → continue/)
})

test('claude/CLAUDE.md starts the test step from its command file, which moves the band off build', () => {
  assert.match(read('claude/CLAUDE.md'), /start the test step by reading `~\/\.claude\/commands\/test\.md`/i)
})

test('every file a command or an agent points to is in the backup', () => {
  for (const dir of ['commands', 'agents']) {
    for (const name of readdirSync(new URL(`../claude/${dir}/`, import.meta.url))) {
      const text = read(`claude/${dir}/${name}`)
      assert.doesNotMatch(text, /`references\//, `${dir}/${name}: write the full ~/.claude/skills/... path`)
      for (const [, path] of text.matchAll(/`~\/\.claude\/([\w./-]+\.md)`/g))
        assert.ok(existsSync(new URL(`../claude/${path}`, import.meta.url)), `${dir}/${name}: ${path}`)
      for (const [, path] of text.matchAll(/\]\((?!https?:|#)([^)#]+)/g))
        assert.ok(existsSync(new URL(path!, new URL(`../claude/${dir}/${name}`, import.meta.url))), `${dir}/${name}: ${path}`)
    }
  }
})

test('the restore steps install each plugin in use, from the marketplace address settings.json lists', () => {
  const steps = read('README.md').split('## Restore on a new machine')[1]!.split('\n## ')[0]!
  const { enabledPlugins, extraKnownMarketplaces } = JSON.parse(read('claude/settings.json'))
  // The desktop app supplies caveman, so settings.json need not list it as enabled.
  const inUse = new Set(['caveman@caveman', ...Object.keys(enabledPlugins).filter(id => enabledPlugins[id])])
  const installed = [...steps.matchAll(/^ *claude plugin install (\S+)/gm)].map(m => m[1])
  // Installing a plugin turns it on, so one that settings.json turns off must not be here.
  assert.deepEqual(new Set(installed), inUse)
  const added = [...steps.matchAll(/^ *claude plugin marketplace add (\S+)$/gm)].map(m => m[1])
  for (const id of inUse) {
    const { source, url, repo } = extraKnownMarketplaces[id.split('@')[1]!].source
    // The app refuses an address that differs from the one in settings.json. A folder differs per machine.
    const address = source === 'directory' ? '/path/to/arcflow' : (url ?? repo)
    assert.ok(added.includes(address), `${id}: ${address}`)
  }
})

test('a new decision record is an HTML file, as claude/CLAUDE.md says', () => {
  assert.match(read('claude/CLAUDE.md'), /ADRs\) as `\.html` files/)
  assert.match(read('claude/skills/documentation-and-adrs/SKILL.md'), /Store ADRs in `docs\/decisions\/` as `\.html` files/)
})

test('the plugin type contract stands alone and names the steps the band draws', () => {
  // `claude plugin validate` refuses a contract that reaches outside its file.
  const types = read('band/types.d.ts')
  assert.doesNotMatch(types, /^\s*import\b|\bimport\(|\bfrom\s*['"]/m)
  const union = types.match(/export type Step = (.+)/)?.[1] ?? ''
  assert.deepEqual([...union.matchAll(/'([^']+)'/g)].map(m => m[1]), [...STEPS])
})

test('/spec finds and saves specs where /build looks for them', () => {
  const spec = read('claude/commands/spec.md')
  const build = read('claude/commands/build.md').split('\n').find(line => line.includes('**Require a spec.**')) ?? ''
  for (const place of ['`SPEC.md`', '`docs/SPEC.md`', '`spec/`']) {
    assert.ok(spec.split('**New spec**')[0]!.includes(place), `spec.md: ${place}`)
    assert.ok(build.includes(place), `build.md: ${place}`)
  }
  assert.match(spec, /Delta spec[^\n]*next to the spec it changes/)
  assert.match(build, /`SPEC-<change>\.md` delta spec at the repo root or under `docs\/` or `spec\/`/)
  assert.match(spec, /Save the spec as `spec\/SPEC-<name>\.md`[^\n]*otherwise as `SPEC\.md`/)
  assert.ok(read('claude/commands/build.md').includes('`docs/SPEC-*.md`'))
})

const backedUp = ['skills', 'commands', 'agents'].flatMap(dir =>
  readdirSync(new URL(`../claude/${dir}/`, import.meta.url), { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name !== '.DS_Store')
    .map(entry => `${entry.parentPath}/${entry.name}`.replaceAll('//', '/')),
)

test('no skill, command or agent sends the person to the built-in /ship', () => {
  for (const path of backedUp)
    assert.doesNotMatch(readFileSync(path, 'utf8'), /(?<![\w./-])\/ship(?![\w/-])/, `${path}: write /ship-checklist`)
})

test('copies of a shared checklist are identical in every skill', () => {
  const seen = new Map<string, string>()
  for (const path of backedUp.filter(path => path.includes('/references/shared/'))) {
    const name = path.split('/references/shared/')[1]!
    const text = readFileSync(path, 'utf8')
    assert.equal(text, seen.get(name) ?? text, `${path} differs from another copy: make the same edit in every copy`)
    seen.set(name, text)
  }
  assert.ok(seen.has('security-checklist.md'))
})
