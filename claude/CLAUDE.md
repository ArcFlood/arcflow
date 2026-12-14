# Global workflow routing

Three layers stack. Each owns one job. Do not mix their jobs.

1. **caveman** — Always on via SessionStart hook. Never changes code functionality.
2. **ponytail** — code size. Always on via SessionStart hook. Smallest complete change; skip features nobody asked for.
3. **agent-skills** (`~/.claude/skills`, unprefixed names) — process for the task. Load the matching skill from its description; do not wait for a slash command.

When a skill's process and ponytail conflict: follow the skill's steps (spec, plan, tests, review), but keep the code ponytail-sized. Never let ponytail cut tests, validation, security, or error handling.

## One tool per job

| Job | Use | Do not use |
|---|---|---|
| Vague request / new feature | `spec-driven-development`, then `planning-and-task-breakdown` | `idea-refine` (unless user asks to ideate) |
| Implement | `incremental-implementation` + `test-driven-development` | — |
| Bug, failing test, error | `debugging-and-error-recovery` | `debug-zoom*` (non-Zoom) |
| Review a diff | `code-review-and-quality` (`/review`) | built-in `/code-review` (unless user asks) |
| Simplify working code | `code-simplification` (`/code-simplify`) | built-in `/simplify` |
| Whole-repo audit | `ponytail-audit` | — |
| Security-sensitive change | `security-and-hardening`; `security-auditor` agent for review | — |
| Pre-launch go/no-go | `/ship-checklist` | — |
| Commit, push, PR, watch CI | built-in `/ship` (user types it) or `git-workflow-and-versioning` | — |
| Docs / ADR | `documentation-and-adrs` | — |

Skills that must never fire are hard-blocked in `~/.claude/settings.json` under `permissions.deny` (`Skill(name)`), not listed here.

If a skill exists under several names (`agent-skills:x`, `x:x`, plain `x`), use the plain `x` from `~/.claude/skills`.

## Lifecycle

`/spec` → `/plan` → `/build` → `/test` → `/review` → `/code-simplify` → `/ship-checklist` → `/ship`

Extra: `/a11y` (UI changes), `/webperf` (page-load changes), `/constraints`.

**Every task that changes files goes through arcflow.** Questions and read-only requests do not start it. Do the work by loading each step's skill, never by doing the same work by hand. A structured process is what ensures quality output: its steps catch what hand work skips (a test seen failing first, a review, a security pass), and the arcflow band shows only steps whose skill or command ran. A small bug fix is a task too: `debugging-and-error-recovery`, then build and test, then review onward. Only the person can skip one of the eight steps above, by asking. `/ship`, and any commit, push or merge, waits for the person. An extra (`/a11y`, `/webperf`, `/constraints`) that does not apply is skipped with one line saying so, which the person can overrule.

**Advance on your own.** When a step finishes, start the next one in the same turn: load its skill, or follow its file in `~/.claude/commands/` (those files cannot be invoked as commands by you; read and follow them). Run `/a11y` before `/ship-checklist` when the change touches UI.

**Stop only where the user is needed**, and end that message with the exact next thing to type or do:
- Spec written: approve it or ask for changes.
- Plan written: approve it.
- A finding needs a decision (fix now or accept the risk).
- `/ship-checklist` says GO: type `/ship`, or merge the PR yourself.
- Anything the permission rules block.

After every finished task, name where it is in the lifecycle and what comes next, even when nothing is left ("Lifecycle done: merge PR #N.").

## Subagents (`~/.claude/agents`)

`code-reviewer`, `security-auditor`, `test-engineer`, `accessibility-auditor`, `web-performance-auditor`. Spawn only when the user asks or a lifecycle step (`/ship-checklist`, `/a11y`, `/webperf`) calls for it.
