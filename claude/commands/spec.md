---
description: Start spec-driven development — write a structured specification before writing code
disable-model-invocation: true
---

Invoke the spec-driven-development skill.

First look for an existing spec: `SPEC.md` in the project root, `docs/SPEC.md`, or a file under `spec/`. Whether one covers the request decides which flow applies.

**New spec** (no spec exists, or the request is unrelated to what the existing ones describe): Begin by understanding what the user wants to build. Ask clarifying questions about:
1. The objective and target users
2. Core features and acceptance criteria
3. Tech stack preferences and constraints
4. Known boundaries (what to always do, ask first about, and never do)

Then generate a structured spec covering all six core areas: objective, commands, project structure, code style, testing strategy, and boundaries.

If the request bundles several independently testable capabilities, first propose a capability map (module ids, dependency direction, build order) per the skill's Phase 0 and get it approved, then spec each module in dependency order.

Save the spec as `spec/SPEC-<name>.md` if the project keeps its specs in `spec/`, otherwise as `SPEC.md` in the project root, and confirm with the user before proceeding.

**Delta spec** (an existing spec describes what this request changes): do not overwrite it — write a delta spec (e.g. `SPEC-<change-slug>.md`) next to the spec it changes, covering only the change, per the skill's Spec Evolution section, and confirm with the user before proceeding.
