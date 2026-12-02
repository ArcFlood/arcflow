# Global workflow routing

Three layers stack. Each owns one job. Do not mix their jobs.

1. **caveman** — reply voice only. Always on via SessionStart hook. Never changes code, commits, docs, or PRs.
2. **ponytail** — code size. Always on via hook. Smallest complete change; skip features nobody asked for.
3. **agent-skills** (`~/.claude/skills`, unprefixed names) — process for the task. Load the matching skill from its description; do not wait for a slash command.

When a skill's process and ponytail conflict: follow the skill's steps (spec, plan, tests, review), but keep the code ponytail-sized. Never let ponytail cut tests, validation, security, or error handling.

## One tool per job

| Job | Use | Do not use |
|---|---|---|
| Vague request / new feature | `spec-driven-development`, then `planning-and-task-breakdown` | `engineering:system-design`, `idea-refine` (unless user asks to ideate) |
| Implement | `incremental-implementation` + `test-driven-development` | — |
| Bug, failing test, error | `debugging-and-error-recovery` | `engineering:debug`, `caveman:investigate-first`, `debug-zoom*` (non-Zoom) |
| Review a diff | `code-review-and-quality` (`/review`) | `ponytail-review`, `caveman-review`, `engineering:code-review`, built-in `/code-review` (unless user asks) |
| Simplify working code | `code-simplification` (`/code-simplify`) | built-in `/simplify` |
| Whole-repo audit | `ponytail-audit` | — |
| Security-sensitive change | `security-and-hardening`; `security-auditor` agent for review | — |
| Pre-launch go/no-go | `/ship-checklist` | — |
| Commit, push, PR, watch CI | built-in `/ship` (user types it) or `git-workflow-and-versioning` | `caveman-commit` |
| Docs / ADR | `documentation-and-adrs` | `engineering:documentation`, `engineering:architecture` |

If a skill exists under several names (`agent-skills:x`, `x:x`, plain `x`), use the plain `x` from `~/.claude/skills`.

## Lifecycle commands (manual entry points)

`/spec` → `/plan` → `/build` → `/test` → `/review` → `/code-simplify` → `/ship-checklist` → `/ship`

Extra: `/a11y`, `/webperf`, `/constraints`.

## Subagents (`~/.claude/agents`)

`code-reviewer`, `security-auditor`, `test-engineer`, `accessibility-auditor`, `web-performance-auditor`. Spawn only when the user asks or a command (`/ship-checklist`, `/webperf`) calls for it.
