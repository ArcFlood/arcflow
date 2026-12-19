# Spec: Arcflow First — V1

Status: approved (2026-12-14). Open questions: band-plugin system-prompt rule stays deferred; only an extra (`/a11y`, `/webperf`, `/constraints`) that does not apply is skipped, with a one-line note the person can object to; the rule covers tasks that change files.

## Objective

Any AI that sets arcflow up, or works on a machine where it is set up, must know that every task goes through the arcflow lifecycle (`spec → plan → build → test → review → simplify → checklist → open pr`) by loading each step's skill. It skips a step only when the person asks it to.

Why: a structured process is what makes the output good. Doing "the same work" by hand skips the parts that catch problems: a test seen failing before the fix, a review, an accessibility and security pass. It also leaves the band dark, so the person cannot see where the work stands.

Users:
- The person, who wants every session to follow arcflow without having to repeat it.
- An AI restoring or installing arcflow on a new machine, which reads this repo's README first.
- An AI working in any session after setup, which reads `~/.claude/CLAUDE.md`.

## Assumptions

1. "Sets arcflow up" means following the README's Restore or Install steps, usually by an AI agent.
2. The rule belongs in two places an AI reads: the README (read while setting up) and `CLAUDE.md` (loaded in every session after).
3. `claude/CLAUDE.md` is a backup of `~/.claude/CLAUDE.md`. The live file is edited first and `./sync.sh` copies it, as the README says.
4. The rule is instruction text, not enforcement. Nothing blocks an AI that ignores it.

## Requirements

1. **README, before Restore:** a short section addressed to an AI setting arcflow up. It states:
   - the rule: every task goes through the lifecycle skills; skip a step only when the person asks;
   - the reason, in one sentence;
   - that the rule lives in `CLAUDE.md`, and a restore must keep it.
2. **`CLAUDE.md`, at the top of Lifecycle:** the same rule and reason, stated as mandatory. Today it says "Advance on your own" and "Skip a step only when it clearly does not apply", which leaves the AI to decide. The new text makes the person the only one who can skip, and keeps the existing one-line note for each step skipped.
3. **A bug fix is still a task.** `CLAUDE.md` says outright that a small fix goes through `debugging-and-error-recovery`, then build and test, then review onward. This is the case that was skipped in practice.
4. Wording is plain and short: three to five sentences in each place, no new terms.

## Commands

- Sync the backup after editing the live file: `./sync.sh`
- Tests (unchanged; no code changes in this spec): `node --test "band/*.test.ts"`

## Project Structure

- `README.md`: the new setup section.
- `~/.claude/CLAUDE.md`, copied to `claude/CLAUDE.md` by `./sync.sh`: the rule.
- `spec/SPEC-arcflow-first.md`: this spec.

## Testing Strategy

The change is text only, so tests check the text, not behaviour:
- `grep` confirms the rule and its reason appear in both `README.md` and `claude/CLAUDE.md`.
- `diff claude/CLAUDE.md ~/.claude/CLAUDE.md` is empty after sync.
- Manual check: in a new session, ask for a small bug fix and confirm the AI loads `debugging-and-error-recovery` first without being told.

## Boundaries

- Always: edit `~/.claude/CLAUDE.md` first, then sync; keep the existing routing table and lifecycle text that still holds.
- Ask first: changing other skills, hooks or `settings.json`; adding any enforcement code.
- Never: weaken the person's ability to skip a step by asking; delete existing instructions in `CLAUDE.md` that this spec does not replace.

## Success Criteria

- `README.md` has a section, above Restore, telling an AI setting arcflow up that every task goes through the lifecycle unless the person says to skip, and why.
- `claude/CLAUDE.md` and `~/.claude/CLAUDE.md` are identical and both state the rule, its reason, that only the person can skip a step, and that bug fixes are included.
- The existing "Advance on your own" and "Stop only where the user is needed" rules are unchanged, except that the old skip sentence moves out of "Advance on your own" into the new rule.
- `/open-pr`, commit, push and merge still wait for the person.
- The rule covers every task that changes files; questions and read-only requests do not start the lifecycle (decided 2026-12-14).
- `band/rule.test.ts` fails if the rule leaves `README.md` or `claude/CLAUDE.md`.
- In a new session, a small bug-fix request loads `debugging-and-error-recovery` before any edit, with no reminder from the person.

## Out of Scope (Deferred)

- Enforcement in the band plugin: a `prompt.compose` hook that adds the rule to every session's system prompt, so it holds even where `CLAUDE.md` was not restored. Deferred: it changes the plugin, and text may be enough.
- A hook that blocks file edits until a lifecycle skill has loaded. Deferred: heavy, and it would get in the way of the person's own quick edits.
- Rewording the routing table in `CLAUDE.md`. Deferred: it still works.

## Open Questions

1. Should the band plugin also add the rule to the system prompt (the first deferred item), so it holds on a machine that installs only the plugin and not `CLAUDE.md`?
2. Is "skip only when the person asks" right for steps that clearly do not apply, such as `/a11y` for a change with no UI? Proposed: the AI still says in one line that it skips it and why, and the person can object.
