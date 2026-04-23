---
name: audit-loop
description: "Meta-orchestration loop that wraps any audit skill (deep-qa-audit, perf-audit, api-audit, production-audit, or a beta-test pass) with a full find-verify-plan-implement-review-commit cycle. Use this skill whenever the user says 'run the work loop', 'audit loop', 'full QA loop', 'run qa loop', 'run perf loop', 'run api loop', 'run beta loop', 'work loop', or asks to run an audit end-to-end (find bugs AND fix them AND review AND commit). The parent orchestrates; this skill is the runbook."
---

# Audit Work Loop

Meta-orchestration for TheaterCRM. Wraps any audit skill with the verify / plan / fix / check / review / commit cycle we've been running manually. Parent (main thread) executes the phases; agents and skills do the heavy lifting.

## Invocation

```
Skill("audit-loop", args: "<type> [pass=N] [scope=<path>]")
```

- `<type>` — one of: `qa`, `perf`, `api`, `production`, `beta`
- `pass=N` — optional, for convergence passes (default: 1)
- `scope=<path>` — optional, restrict to a subdirectory

Examples:

- `Skill("audit-loop", args: "qa")` — full deep-qa-audit loop
- `Skill("audit-loop", args: "perf pass=2")` — second perf convergence pass
- `Skill("audit-loop", args: "beta scope=client/src/pages/ticketing")` — beta test loop scoped to ticketing pages

## Audit type → underlying skill/agent

| type         | findings source               | report path                                  |
| ------------ | ----------------------------- | -------------------------------------------- |
| `qa`         | Skill `deep-qa-audit`         | `.claude/audits/qa-audit-{date}.md`          |
| `perf`       | Skill `perf-audit`            | `.claude/audits/perf-audit-{date}.md`        |
| `api`        | Skill `api-audit`             | `.claude/audits/api-audit-{date}.html`       |
| `production` | Skill `production-audit`      | `.claude/audits/production-audit-{date}.md`  |
| `beta`       | Agent `jane-tester` (browser) | `.claude/audits/beta-test-audit-{date}.html` |

Do not reimplement any of these. Invoke them as-is and then run the loop over their output.

## The 9 phases

Parent executes in order. Skip a phase only if its output is empty.

### 1. Auditor — produce findings

Invoke the skill/agent from the table above. It writes a prioritized P0–P3 report to `.claude/audits/`. Capture the exact report path for later phases.

### 2. Verification — drop false positives

Read each finding, open the referenced file, confirm the bug is real. Mark invalid findings in the report as `FALSE POSITIVE — <reason>` and exclude them from the rest of the loop. Do not delete them; reviewers need the audit trail.

This phase is parent-only. Do not delegate — verification is where the loop's signal-to-noise ratio is set.

### 3. Triage — route each verified finding

Classify every survivor:

- **Trivial** (1–10 line fix, obvious, no design tradeoffs) → parent fixes directly in phase 4
- **Substantial** (multi-file, mechanical, clear spec) → handoff to `jacobs-coder`
- **Architectural** (new patterns, schema changes, cross-cutting concerns) → handoff to `jonjon-architect` for a design doc at `.claude/designs/{topic}-{date}.md`, then `jacobs-coder` implements from the design

Write the triage list into a top-of-report "Loop plan" section so it's auditable.

### 4. Implementation — fix in waves

Run in this order, not in parallel (resource constraint — see CLAUDE.md):

1. Parent fixes trivials first (fast, unblocks review scope)
2. JonJon produces designs for architectural items (sequential, one design at a time)
3. Jacobs implements substantial + architectural items (can batch within one Jacobs invocation; do NOT run two Jacobs agents concurrently on the same area)

If the audit is `beta` and findings are browser-observable, re-invoke `jane-tester` to reproduce after fixes land.

### 5. TS check gate — run ONCE

```
npm run check:fast
```

Resource rule (CLAUDE.md): never run multiple tsc instances in parallel. If it fails, fix compile errors in the main thread before proceeding. Do not proceed to review with a red type check.

### 6. Review — claudia-reviewer

Invoke `claudia-reviewer` agent with the list of changed files and the original audit report. Claudia must check:

- Pattern compliance (CLAUDE.md conventions)
- Semantic correctness, not just mechanical correctness
- False-positive protection (did a "fix" break working code?)
- Regressions in adjacent code paths
- Test coverage for any non-trivial fix

### 7. Fix-on-blockers loop

If Claudia returns blockers:

- **Small blockers (≤3 files):** parent fixes directly, then re-run phase 5 (TS check). Skip re-review unless the blocker was semantic.
- **Large blockers:** send back to Jacobs with Claudia's notes attached. Re-run phases 5 and 6.

Cap this at 2 iterations. If a third review cycle is needed, stop and ask the user — the audit found something that needs human judgment.

### 8. Commit — atomic, structured message

One commit per loop iteration. Message template:

```
<type>: <audit-type> audit pass {N} — <count> fixes

P0 (<n>): <one-line per fix>
P1 (<n>): ...
P2 (<n>): ...

Deferred: <items punted to next pass with reason>
Claudia review: <approved | approved-with-notes | blockers-resolved>
Audit report: .claude/audits/<file>

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>
```

Stage specific files by name. Never `git add -A`. Never amend; always new commits.

### 9. Convergence check — should we run another pass?

Re-invoke the auditor skill from phase 1 with `pass=N+1`. Stop when:

- The new pass returns ≤1 finding, OR
- The new pass returns only items already deferred in a prior pass, OR
- The user says stop

Otherwise, loop back to phase 2 with the new report.

## Resource rules (hard constraints from CLAUDE.md)

- Never run two `npm run check:fast` / `tsc` processes in parallel
- Never run Vitest in watch mode — use `npm run test:run`
- Limit concurrent agents to 2–3 — phases 4 and 6 run sequentially, not parallel
- Never skip the TS check gate (phase 5) — merging a red type check is a hard stop

## What parent does NOT do

- Do not rewrite or duplicate the underlying audit skill's prompt
- Do not skip verification (phase 2) — false positives poison the rest of the loop
- Do not commit mid-phase — one commit per full loop iteration
- Do not run the loop on a dirty working tree without warning the user first

## Quick reference card

```
1. auditor       → .claude/audits/{type}-{date}.md
2. verify        → drop false positives (parent only)
3. triage        → trivial | jacobs | jonjon+jacobs
4. implement     → parent → jonjon → jacobs (sequential)
5. check:fast    → ONE process, must be green
6. claudia       → pattern + semantic review
7. fix blockers  → ≤2 iterations, then ask user
8. commit        → atomic, structured message
9. converge      → re-run auditor, stop at ≤1 finding
```

— JonJon, Chief Architect, Theater OS
