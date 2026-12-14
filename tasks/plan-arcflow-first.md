# Implementation Plan: Arcflow First

Source spec: `spec/SPEC-arcflow-first.md`. Tasks: `tasks/todo-arcflow-first.md`.

## Overview

Put the rule "every task goes through the arcflow lifecycle skills; only the person can skip a step" and its reason where an AI reads it: `~/.claude/CLAUDE.md` (every session, backed up to `claude/CLAUDE.md`) and the README (while setting arcflow up). Text only, no code.

## Architecture Decisions

- **`CLAUDE.md` first, README second.** `CLAUDE.md` is what binds every later session; the README points to it. Writing the rule once there and summarizing it in the README keeps one source of truth.
- **Edit the live file, then sync.** `~/.claude/CLAUDE.md` is the source; `./sync.sh` copies it to `claude/CLAUDE.md`. Editing the backup alone would be overwritten by the next sync.
- **Replace one sentence, keep the rest.** In Lifecycle, "Skip a step only when it clearly does not apply, and say so in one line." becomes the stricter rule. "Advance on your own" and "Stop only where the user is needed" stay word for word.
- **Text checks are the tests.** `grep` for the rule and reason in both files, and `diff` for the sync. The behaviour check is manual, in a new session.

## Task List

### Phase 1: The rule
- [x] Task 1: State the rule in `~/.claude/CLAUDE.md` and sync it to `claude/CLAUDE.md`

### Phase 2: Setup
- [x] Task 2: Add the "For an AI setting arcflow up" section to `README.md`

### Checkpoint: Complete
- [ ] `grep` finds the rule and reason in `README.md` and `claude/CLAUDE.md`
- [ ] `diff claude/CLAUDE.md ~/.claude/CLAUDE.md` is empty
- [ ] Band tests still pass: `node --test "band/*.test.ts"`
- [ ] Review with the person before the manual new-session check

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| `./sync.sh` also copies other changed files from `~/.claude` (skills, hooks, settings) into the diff | Med | Run `git status --short claude/` after sync; commit only `claude/CLAUDE.md` with this change and report anything else |
| Stricter wording makes the AI ask about every step that does not apply | Low | Keep the one-line skip note; the person objects if needed (spec, Open Question 2) |
| Text alone does not stop an AI that ignores it | Med | Accepted for V1; enforcement is deferred in the spec |

## Open Questions

None.
