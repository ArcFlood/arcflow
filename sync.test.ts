import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import type { TestContext } from 'node:test'

const DIRS = ['agents', 'commands', 'skills']

// A complete home and a repo whose backup holds one older skill. Never touches ~/.claude or this repo.
function setup(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'arcflow-sync-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const home = join(root, 'home')
  const repo = join(root, 'repo')
  for (const dir of [...DIRS, 'plugins']) mkdirSync(join(home, dir), { recursive: true })
  for (const dir of DIRS) writeFileSync(join(home, dir, 'new.md'), dir)
  writeFileSync(join(home, 'CLAUDE.md'), 'rules')
  writeFileSync(join(home, 'settings.json'), '{"enabledPlugins":{}}')
  writeFileSync(join(home, 'plugins/installed_plugins.json'), '{}')
  writeFileSync(join(home, 'plugins/known_marketplaces.json'), '{"a":{"source":{"url":"https://github.com/a/b.git"}}}')
  mkdirSync(join(repo, 'claude/skills'), { recursive: true })
  writeFileSync(join(repo, 'claude/skills/old.md'), 'old')
  cpSync(new URL('sync.sh', import.meta.url), join(repo, 'sync.sh'))
  spawnSync('git', ['init', '-q', repo])
  const sync = () => spawnSync('bash', [join(repo, 'sync.sh')], { encoding: 'utf8', env: { ...process.env, CLAUDE_HOME: home } })
  // A refused sync fails, says why, and leaves the backup exactly as it was.
  const refuses = (why: RegExp) => {
    const ran = sync()
    assert.notEqual(ran.status, 0)
    assert.match(ran.stderr, why)
    assert.doesNotMatch(ran.stdout, /Synced/)
    assert.ok(existsSync(join(repo, 'claude/skills/old.md')))
    assert.ok(!existsSync(join(repo, 'claude/settings.json')))
    assert.ok(!existsSync(join(repo, 'claude/agents')))
    return ran
  }
  return { home, repo, sync, refuses }
}

test('a complete home is copied and deletions are mirrored', t => {
  const { repo, sync } = setup(t)
  const ran = sync()
  assert.equal(ran.status, 0, ran.stderr)
  for (const dir of DIRS) assert.equal(readFileSync(join(repo, 'claude', dir, 'new.md'), 'utf8'), dir)
  for (const file of ['CLAUDE.md', 'settings.json', 'plugins/installed_plugins.json', 'plugins/known_marketplaces.json'])
    assert.ok(existsSync(join(repo, 'claude', file)), file)
  assert.ok(!existsSync(join(repo, 'claude/skills/old.md')))
})

for (const [name, file, text] of [
  ['an env block', 'settings.json', '{"env":{"TOKEN":"dummy-value"}}'],
  ['an env block with odd spacing', 'settings.json', '{\n  "env" : {"TOKEN":"dummy-value"}}'],
  ['an apiKeyHelper', 'settings.json', '{"apiKeyHelper":"echo dummy-value"}'],
  ['marketplace headers', 'settings.json', '{"source":{"headers":{"Authorization":"dummy-value"}}}'],
  ['a marketplace URL with a token', 'plugins/known_marketplaces.json', '{"url":"https://dummy-value@github.com/a/b.git"}'],
  ['a login in a URL', 'plugins/installed_plugins.json', '{"url":"https://x-access-token:dummy-value@github.com/a/b.git"}'],
  ['an otelHeadersHelper', 'settings.json', '{"otelHeadersHelper":"echo dummy-value"}'],
  ['plugin options', 'settings.json', '{"pluginConfigs":{"a":{"options":{"api_token":"dummy-value"}}}}'],
  ['a bearer token in an allow rule', 'settings.json', '{"permissions":{"allow":["Bash(curl -H \\"Authorization: Bearer dummy-value\\")"]}}'],
  ['an API key header in a hook', 'settings.json', '{"hooks":{"Stop":[{"hooks":[{"command":"curl -H \'X-Api-Key: dummy-value\'"}]}]}}'],
  ['a webhook URL', 'settings.json', '{"hooks":{"Stop":[{"hooks":[{"url":"https://hooks.slack.com/services/dummy-value"}]}]}}'],
  ['a token in a query', 'plugins/known_marketplaces.json', '{"url":"https://a.test/m.json?v=1&access_token=dummy-value"}'],
  ['a GitHub token', 'settings.json', '{"permissions":{"allow":["Bash(x ghp_dummy-value)"]}}'],
  ['an Anthropic key', 'settings.json', '{"permissions":{"allow":["Bash(x sk-ant-dummy-value)"]}}'],
] as const) {
  test(`${name} in ${file} stops the sync without printing the value`, t => {
    const { home, refuses } = setup(t)
    writeFileSync(join(home, file), text)
    const ran = refuses(new RegExp(`${file}.*secret`))
    assert.doesNotMatch(ran.stdout + ran.stderr, /dummy-value/)
  })
}

for (const dir of DIRS) {
  test(`an empty or missing ${dir} folder stops the sync`, t => {
    const { home, refuses } = setup(t)
    rmSync(join(home, dir, 'new.md'))
    writeFileSync(join(home, dir, '.DS_Store'), '')
    refuses(new RegExp(`${dir} is missing or empty`))
    rmSync(join(home, dir), { recursive: true })
    refuses(new RegExp(`${dir} is missing or empty`))
  })
}

for (const file of ['CLAUDE.md', 'settings.json']) {
  test(`a missing, empty or unreadable ${file} stops the sync`, t => {
    const { home, refuses } = setup(t)
    const why = new RegExp(`${file.replace('.', '\\.')} is missing, empty or unreadable`)
    // Root reads any file, so there is no unreadable case to check.
    if (process.getuid?.() !== 0) {
      chmodSync(join(home, file), 0)
      refuses(why)
      chmodSync(join(home, file), 0o600)
    }
    writeFileSync(join(home, file), '')
    refuses(why)
    rmSync(join(home, file))
    refuses(why)
  })
}

test('a home with no plugin lists still syncs', t => {
  const { home, repo, sync } = setup(t)
  rmSync(join(home, 'plugins'), { recursive: true })
  const ran = sync()
  assert.equal(ran.status, 0, ran.stderr)
  assert.match(ran.stdout, /Synced/)
  assert.ok(existsSync(join(repo, 'claude/settings.json')))
})

test('ordinary settings, hooks and marketplace URLs are not mistaken for secrets', t => {
  const { home, sync } = setup(t)
  writeFileSync(join(home, 'settings.json'), '{"permissions":{"deny":["Skill(a:b)"]},"hooks":{"Stop":[{"hooks":[{"command":"say done"}]}]},"skipWorkflowUsageWarning":true}')
  const ran = sync()
  assert.equal(ran.status, 0, ran.stderr)
})

test('a plugin list that cannot be read stops the sync', { skip: process.getuid?.() === 0 }, t => {
  const { home, refuses } = setup(t)
  chmodSync(join(home, 'plugins/installed_plugins.json'), 0)
  refuses(/installed_plugins\.json cannot be checked/)
})

test('a copy that fails never reports success', { skip: process.getuid?.() === 0 }, t => {
  const { home, sync } = setup(t)
  chmodSync(join(home, 'skills/new.md'), 0)
  const ran = sync()
  assert.notEqual(ran.status, 0)
  assert.doesNotMatch(ran.stdout, /Synced/)
})

test('a hooks folder with a script in it stops the sync, which does not copy hooks', t => {
  const { home, sync, refuses } = setup(t)
  mkdirSync(join(home, 'hooks'))
  writeFileSync(join(home, 'hooks/x.sh'), 'echo hi')
  refuses(/hooks holds scripts/)
  rmSync(join(home, 'hooks/x.sh'))
  symlinkSync(join(home, 'CLAUDE.md'), join(home, 'hooks/x.sh'))
  refuses(/hooks holds scripts/)
  rmSync(join(home, 'hooks/x.sh'))
  writeFileSync(join(home, 'hooks/.DS_Store'), '')
  assert.equal(sync().status, 0)
})

test('a linked skill is backed up as its files, not as a link', t => {
  const { home, repo, sync } = setup(t)
  const real = join(home, 'elsewhere')
  mkdirSync(real)
  writeFileSync(join(real, 'SKILL.md'), 'body')
  // A linked clone: with its .git in the backup, git would commit a pointer and not the files.
  mkdirSync(join(real, '.git'))
  writeFileSync(join(real, '.git/HEAD'), 'ref')
  // The only skill: the check for an empty folder must follow links too.
  rmSync(join(home, 'skills/new.md'))
  symlinkSync(real, join(home, 'skills/linked'))
  const ran = sync()
  assert.equal(ran.status, 0, ran.stderr)
  rmSync(real, { recursive: true })
  assert.equal(readFileSync(join(repo, 'claude/skills/linked/SKILL.md'), 'utf8'), 'body')
  assert.ok(!existsSync(join(repo, 'claude/skills/linked/.git')))
})

test('a broken link stops the sync before it copies anything', t => {
  const { home, refuses } = setup(t)
  mkdirSync(join(home, 'skills/a'))
  symlinkSync(join(home, 'gone'), join(home, 'skills/a/broken'))
  refuses(/skills\/a\/broken is a broken link/)
})

test('a .env file in a linked skill stops the sync, and an .env.example does not', t => {
  const { home, sync, refuses } = setup(t)
  const real = join(home, 'elsewhere')
  mkdirSync(real)
  symlinkSync(real, join(home, 'skills/linked'))
  for (const name of ['.env', '.env.local']) {
    writeFileSync(join(real, name), 'TOKEN=dummy-value')
    const ran = refuses(/linked\/\.env\S* may hold a secret/)
    assert.doesNotMatch(ran.stdout + ran.stderr, /dummy-value/)
    rmSync(join(real, name))
  }
  writeFileSync(join(real, '.env.example'), 'TOKEN=')
  assert.equal(sync().status, 0)
})
