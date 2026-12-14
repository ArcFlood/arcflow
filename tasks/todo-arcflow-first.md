# Tasks: Arcflow First

Plan: `tasks/plan-arcflow-first.md`. Spec: `spec/SPEC-arcflow-first.md`.

## Task 1: State the rule in CLAUDE.md and sync it

**Description:** In `~/.claude/CLAUDE.md`, Lifecycle section, replace "Skip a step only when it clearly does not apply, and say so in one line." with the rule: every task goes through the lifecycle by loading each step's skill, a small bug fix included (`debugging-and-error-recovery`, then build and test, then review onward); only the person can skip a step; a step that clearly does not apply is skipped with a one-line note the person can object to. Add the reason in one sentence. Then run `./sync.sh`.

**Acceptance criteria:**
- [x] The rule, the reason, "only the person can skip", and the bug-fix case are in `~/.claude/CLAUDE.md`
- [x] "Advance on your own" and "Stop only where the user is needed" are unchanged
- [x] `claude/CLAUDE.md` matches `~/.claude/CLAUDE.md`

**Verification:**
- [x] `grep -in "only the person\|structured process\|bug fix" claude/CLAUDE.md` finds each
- [x] `diff claude/CLAUDE.md ~/.claude/CLAUDE.md` prints nothing
- [x] `git status --short claude/` shows only `claude/CLAUDE.md`, or the extra files are reported

**Dependencies:** None

**Files likely touched:**
- `~/.claude/CLAUDE.md`
- `claude/CLAUDE.md` (by `./sync.sh`)

**Estimated scope:** XS

## Task 2: Add the setup section to the README

**Description:** Above "Restore on a new machine", add a short section addressed to an AI setting arcflow up: the rule, the reason in one sentence, and that the rule lives in `claude/CLAUDE.md`, which a restore must copy to `~/.claude/CLAUDE.md`.

**Acceptance criteria:**
- [x] The section sits above Restore and has three to five sentences
- [x] It states the rule, the reason, and the `CLAUDE.md` pointer

**Verification:**
- [x] `grep -in "only the person\|structured process" README.md` finds both
- [x] `node --test "band/*.test.ts"` passes, including `band/rule.test.ts`, which checks the rule text in both files

**Dependencies:** Task 1 (the README points to the wording there)

**Files likely touched:**
- `README.md`

**Estimated scope:** XS

## Checkpoint: Complete
- [ ] All acceptance criteria met
- [ ] Manual check by the person: in a new session, a small bug-fix request loads `debugging-and-error-recovery` before any edit, with no reminder
