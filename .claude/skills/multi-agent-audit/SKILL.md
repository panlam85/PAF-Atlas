---
name: multi-agent-audit
description: "Orchestrate a full 7-specialist × 3-wave audit of TheaterCRM (Claudia/XX/Flash/Jacobs/Drake/JonJon/Mark). Use this skill when the user says 'run all audits', 'multi-agent audit', 'full audit with all agents', 'run every specialist', '7-agent sweep', or asks for comprehensive audit coverage across code quality + security + performance + broken features + legal + architecture + revenue in parallel. Returns consolidated findings organized by severity. Use audit-loop skill instead if the user wants the find-verify-fix-commit cycle; use this skill when the user wants breadth of discovery from specialist perspectives."
---

# Multi-Agent Audit

Orchestrates a 7-specialist parallel audit across 3 waves, producing a consolidated findings document in `.claude/audits/` and filing findings as rows in the `bug_reports` table via Supabase MCP. Each specialist looks for a different bug class — the combined coverage catches bugs no single lens would see.

**Important — bug tracking location:** This project's TODO.md header explicitly says "Bugs go to the bug reporting system" (the `bug_reports` + `bug_report_events` tables defined in `shared/schemas/bug-reports.ts`). Do NOT append concrete bug findings to TODO.md — file them via `POST /api/bugs` at runtime, or via Supabase MCP `execute_sql` when the server is not running. TODO.md is for manual verification checklists only. See §"Filing findings to the DB" below.

## Why This Skill Exists

Different specialists find different bug classes. Claudia catches CLAUDE.md pattern violations; XX catches tenant isolation holes; Flash catches N+1 queries; Jacobs catches broken features; Drake catches GDPR violations; JonJon catches architectural drift; Mark catches revenue-blocking UX gaps. Running them in parallel waves produces wide coverage in a single session, and the **convergence signal** (2+ specialists flagging the same line from different angles) is almost always a real bug.

This skill is the runbook the parent (main thread) executes. Agents do the heavy lifting; the parent dispatches, synthesizes, and writes findings.

## Invocation

```
Skill("multi-agent-audit", args: "<options>")
```

Options (all optional, space-separated):

- `waves=N` — number of audit waves (default 3, use 1 for a quick discovery-only run)
- `agents=<list>` — comma-separated agent list, default `all` which expands to `claudia,xx,flash,jacobs,drake,jonjon,mark`
- `scope=<path>` — restrict audit to a subdirectory (default: whole repo)
- `output=<path>` — where to write consolidated report (default: `.claude/audits/multi-agent-audit-{YYYY-MM-DD}.md`)
- `file-to-db=true|false` — whether to insert findings into the `bug_reports` table (default: `true`). File-to-DB uses Supabase MCP `execute_sql` via a CTE that inserts bug rows + matching `bug_report_events` atomically.
- `append-todo=true|false` — **default `false`** on TheaterCRM. TODO.md is reserved for manual verification checklists per its own header; bug findings go to `bug_reports` (`file-to-db`). Only flip to `true` if the user explicitly asks for a TODO.md snapshot alongside the DB rows.

Examples:

- `Skill("multi-agent-audit")` — full 7-agent × 3-wave sweep
- `Skill("multi-agent-audit", args: "waves=1")` — quick discovery only, one round per agent
- `Skill("multi-agent-audit", args: "agents=xx,drake,claudia")` — security + legal + quality only
- `Skill("multi-agent-audit", args: "scope=client/src/pages/ticketing waves=2")` — ticketing module, 2 waves

## Resource Rules (CRITICAL — Read First)

CLAUDE.md says "limit parallel agents to 2-3" because 5+ running `check:fast` simultaneously causes 30GB memory pressure. However, this rule is specifically about `check:fast` (tsc). **Audit agents doing code review don't spawn tsc — 7 parallel is survivable.** Brief each agent explicitly:

- DO NOT run `npm run test`, `test:run`, or `test:coverage`
- DO NOT run `npm run check:fast` (type-check) — other agents may be running it
- Use `npm run lint` for verification, once, not in parallel
- Read-only: do not modify code during the audit (fix work comes after via `audit-loop` skill)

Include these rules verbatim in every agent prompt.

## Agent Roster

Seven specialists. Drake is NOT in the `subagent_type` registry — dispatch him via `general-purpose` with persona loaded.

| Agent   | subagent_type                      | Domain                                                              | Round 1 focus                                                                         |
| ------- | ---------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Claudia | `claudia-reviewer`                 | Code quality, CLAUDE.md pattern compliance, multi-tenant discipline | Pattern violations, missing DialogDescription, mutation deps, insert schema omissions |
| XX      | `xx-security`                      | Adversarial security, tenant isolation, IDOR                        | Cross-tenant leaks, auth bypass, webhook forgery, TOCTOU                              |
| Flash   | `flash-optimizer`                  | Performance, DB queries, React re-renders, bundle                   | N+1 queries, collection-loading for dropdowns, missing staleTime                      |
| Jacobs  | `jacobs-coder` (READ-ONLY)         | Broken features, incomplete code, silent failures                   | Stubs returning success, missing onError, client/server field mismatches              |
| Drake   | `general-purpose` (persona loaded) | GDPR, privacy, legal compliance, Greek law                          | PII disclosures, consent gating, subprocessor DPAs, pixel consent                     |
| JonJon  | `jonjon-architect`                 | Architecture, cross-cutting concerns, CODEBASE_MAP drift            | Map staleness, dead code, frozen entities, route naming                               |
| Mark    | `mark-sales`                       | Revenue, positioning, first-paying-customer blockers                | Pricing inconsistency, missing public pages, activation friction                      |

### Drake's Persona Load

Drake has no registered subagent_type. Every dispatch to Drake must:

1. Use `subagent_type: general-purpose`
2. Open the prompt with: `"You are acting as Drake, Legal Counsel for TheaterOS. Adopt Drake's persona exactly as defined in '.claude/agents/drake-legal.md' — precise, conservative, citation-heavy, GDPR-focused, every deliverable carries the 'Not legal advice' disclaimer."`
3. Instruct him to execute his Session-Start Protocol (read soul/journal/memory + CODEBASE_MAP + CLAUDE.md) before the audit proper
4. End with: `"End with Drake's sign-off: '— Drake, Legal Counsel (AI), TheaterOS'"`

## The 3 Waves

### Wave 1 — Broad Discovery (parallel, all 7 agents)

Each agent does a breadth-first sweep in their domain. Goal: 10-15 findings per agent across different bug classes, not 50 findings in one area. Key prompt elements:

- `"ROUND 1 of 3 — BROAD DISCOVERY AUDIT"`
- Explicit specialty focus list (pattern violations for Claudia, IDOR/auth bypass for XX, etc.)
- Instruct breadth over depth: "target ~12-15 findings across different bug classes"
- Ask for severity-bucketed output (CRITICAL/HIGH/MEDIUM/LOW) with file:line refs
- Ask each agent to name their **top 3 priority targets for Round 2 deep-dive**
- Word cap: 1200-1500 words per agent

Dispatch all 7 in a single message with 7 parallel Agent tool calls so they run concurrently.

### Wave 2 — Deep Dive (parallel, all 7 agents, fresh contexts)

Each agent picks up their Round 1 top 3 priorities and goes deep. Fresh context per agent (new Agent call, not SendMessage) produces better results than one agent doing 3 passes in one run. Key prompt elements:

- `"ROUND 2 of 3 — DEEP DIVE AUDIT (you completed Round 1 earlier; continue)"`
- Restate their Round 1 top-3 priorities verbatim
- **Hunt the bug class, not the instance**: "if legal.ts:89 has `protect.read()` on a POST, what other POST routes do?"
- Cross-reference: "which of [other agent]'s findings can you now evaluate from your angle?"
- Ask each to name Round 3 targets

### Wave 3 — Cross-Verification & Blind Spots (parallel, all 7 agents)

Each agent verifies the other specialists' findings from their own lens, and hunts for what all 6 others missed. Key prompt elements:

- `"ROUND 3 of 3 — CROSS-VERIFICATION & BLIND SPOTS"`
- Provide a compact summary of the other 6 agents' top findings
- For each, ask: "confirm, revise, or close as false positive?"
- Hunt for blind spots: what bug class would all 6 other specialists miss?
- Also verify fixes have not regressed (if any fixes shipped between waves)

## Convergence Signal Interpretation

When 2+ specialists independently flag the same line or bug, weight it heavily. In the 2026-04-14 reference run:

- **Claudia H1 + XX XX-036** both flagged `server/routes/legal.ts:89` — `protect.read()` on a POST. A pattern-compliance specialist and an attack specialist agreeing from different angles = real bug worth fixing immediately.
- **Flash R1-2 + Drake DRAKE-006** both touched the legal acceptance hook. Flash's staleTime fix is load-bearing for Drake's compliance posture.
- **Claudia H1 (rate limit gap) + Drake DRAKE-054 (Art. 7(1) evidentiary integrity)** escalated the same finding from a scalability issue to a legal issue — the fix is the same, but the justification becomes non-negotiable.

When synthesizing, surface convergences in the executive summary. A CRITICAL from one agent backed by a MEDIUM from another is stronger than an unsupported CRITICAL.

## False Positive Patterns (Known)

Learned from the reference runs. Flag these in agent briefs to reduce noise:

1. **Grep artifacts on `: any`** — the word "any" in prose comments matches `:any` searches. JonJon Round 1 (2026-04-14) reported "4 `: any` leaks" in public ticketing routes; Round 2 re-read the files and found zero actual `: any` types. **Fix**: always open-and-read the file, don't trust grep hit counts on short substrings.
2. **`useForm()` in deps** — react-hook-form's `form` object is stable; it is NOT a bug to include it in a useEffect dep array. This was the #1 false positive in prior QA audits.
3. **React Query v5 hook-level `onError`** — if `useMutation({ onError })` defines a hook-level handler, it fires even when `.mutate()` has no inline `onError`. Only report missing `onError` when the HOOK DEFINITION lacks it.
4. **Skip-list tables for orgId** — `users`, `pipelineStages`, `contactOrganizations`, `showCast`, `rehearsalCast`, `actionTypes`, `pushSubscriptions`, `travelSettings`, employee management tables intentionally lack `orgId`. Do NOT report them.
5. **`user_acceptances` has no `deletedAt`** — intentionally (immutable GDPR audit log). Do NOT flag as missing soft-delete.
6. **"Component fires pixels/effects unconditionally"** — before claiming a component creates live risk, verify it is actually imported/rendered somewhere. The 2026-04-17 run had Drake claim `PixelScripts.tsx:124-138` "fires pixels in unconditional useEffect" — CRITICAL. Jacobs + JonJon + Flash independently verified the component is NEVER imported or rendered. The risk is latent (CRITICAL IF wired in), not active. **Brief Wave 1 agents to check with `Grep "<PixelScripts"` or `Grep "from.*pixel-scripts"` before escalating severity on "fires on mount" claims.**
7. **"`protect.admin()` class bug across N routes"** — JonJon Wave 1 (2026-04-17) listed 7 routes with `protect.admin()` as suspected cross-tenant leaks. XX Wave 3 + Jacobs Wave 3 verified 5 of 7 correctly scope to `req.user!.orgId` (tenant-admin doing self-service on their own data is the correct gate — `requirePlatformAdmin` would be a UX regression). Only **`admin-retention.ts`** (iterates all orgs) and **`bug-reports.ts`** (over-gates customer bug filing) are true misuses. **Brief agents: never batch-flag routes on middleware names alone — read each handler end-to-end to confirm data scope.**
8. **"`deletedBy: 'system'` violates FK"** — CLAUDE.md's rule is canonical, but the FK exists only where `.references(() => users.id)` is declared. `calendarSyncMappings.deletedBy` is `text('deleted_by')` without `.references()` — so the 4 sentinel-string occurrences in google-/outlook-calendar-service are convention violations per the CLAUDE.md rule, not runtime FK crashes. **Brief agents to check the schema declaration before escalating from MEDIUM (convention) to CRITICAL (runtime crash).**
9. **"`formatCurrency` hardcodes locale, breaks all monetary displays"** — Jacobs Wave 2 flagged `shared/schemas/utils.ts::formatCurrency` as `'el-GR'`-hardcoded. Flash Wave 3 narrowed scope: the only consumer is `ExportService.ts` (export paths — CSV/PDF/Excel). The UI uses `client/src/lib/utils.ts` + `client/src/lib/locale-utils.ts` (different functions) via `useCurrency().formatAmount()`. **Brief Wave 2/3 agents to trace consumers before declaring UI-wide breakage on shared-util findings.**
10. **"PII in logs on hot path"** — Drake Wave 1 flagged `email-cleaning.service.ts` + peers as 6+ modules logging PII on "hot paths." Jacobs Wave 3 verified: `phone-cleaning.service.ts` and `name-cleaning.service.ts` AS USED by the live contact CRUD routes use `standardizeGreekPhoneNumber` — not the bulk-log PII pattern. Only the admin-triggered data-cleaning tool exhibits the bulk-log behaviour. Still HIGH (admin UI, not dead), but not contact-CRUD hot path. **Brief agents to trace the caller chain from the flagged function back to where users trigger it.**

## Kill-Resilience

Long-running agents can be killed mid-run (seen 3× in the reference run: Claudia/Flash/Jacobs Wave 2). The skill must handle this gracefully:

- When dispatching, note each agent's agentId in a local map
- If a task-notification with `<status>killed</status>` arrives, parse its `<result>` fragment — the agent had partial signal worth recording
- Mark those findings `- [-]` (in-progress) in TODO.md with a "killed mid-run" note
- Do NOT redispatch automatically — ask the user whether to redispatch, proceed with partial data, or skip that agent

## Commit-subject discipline rule (added after 2026-04-17 over-shipping incident)

When briefing Jacobs (or any code-authoring agent) to produce multi-file commits, ALWAYS include this line verbatim in the prompt:

> Each commit subject MUST name every bug ID fixed in that commit. If a utility commit also bundles a bug fix, the subject must include BOTH — e.g., `feat(server): add validateEntityOwnership helper + fix(integrations): resolve #72`. Do not bundle a bug fix into a utility commit under a utility-only subject — it breaks audit trail and commit history.

Why: in the 2026-04-17 run, Jacobs-A shipped 5 utility commits whose subjects claimed utility-only scope but which also contained complete fixes for bugs #72 and #76. DB provenance was correct (commit_hash pointed to the right SHA) but the commit history was misleading — Claudia Wave-2 review took substantial extra time to reconcile, and the orchestrator mistakenly reverted a correct DB record before running `git show --stat`. Prevent at dispatch time with the rule above.

Complementary safety rule for the orchestrator (this skill's parent):

> Before reverting any bug_report DB record based on an apparent SHA mismatch, run `git show <sha> --stat` to inspect the actual commit contents. Commit subjects can be misleading — the diff is authoritative.

## Standard Prompt Skeleton Per Agent

Every Round N prompt should include:

```
ROUND N of {waves} — {WAVE_NAME}

This is a coordinated {N}-agent audit (Claudia, XX, Flash, Jacobs, Drake, JonJon, Mark in parallel). You are {AgentName} — {role}. Do your session-start protocol (soul/journal/memory + CODEBASE_MAP + CLAUDE.md).

FOCUS FOR ROUND N — {BREADTH_OR_DEPTH_OR_VERIFICATION}:
- {specialty-specific focus bullets}

RESOURCE RULES:
- NO npm run test / test:run / test:coverage
- NO npm run check:fast (other agents active)
- npm run lint is OK once
- Read-only audit, do not modify code

OUTPUT FORMAT (under {WORD_CAP} words):
1. Executive summary
2. Findings grouped by severity (CRITICAL/HIGH/MEDIUM/LOW), each with file:line + symptom + fix
3. Cross-agent validation (Round 2+): which of {other agents}'s findings do you confirm/revise/close?
4. Top 3 priority targets for Round N+1

File CRITICAL/HIGH findings via POST /api/bugs per your agent contract. Primary deliverable is the report text returned to the parent for cross-agent synthesis.
```

## Synthesis Phase

After all 3 waves complete (21 agent runs total, minus any killed), the parent synthesizes:

### 1. Convergence pass

Grep/scan all 21 reports for repeated file:line hits. Any file:line flagged by ≥2 agents is a convergence finding — surface in the executive summary.

### 2. Severity reconciliation

When agents disagree on severity for the same finding (e.g., Claudia says MEDIUM, Drake says CRITICAL), use the highest severity and note the reasoning. Legal/security escalations trump code-quality downgrades.

### 3. Deduplication

Multiple agents often flag the same bug from different angles. Consolidate into one entry, list all reporting agents, keep the most specific file:line.

### 4. Write artifacts

Two outputs:

**A. Full report** at `.claude/audits/multi-agent-audit-{YYYY-MM-DD}.md`:

- Executive summary with convergence callouts
- Findings by severity with all agent attributions
- False positives closed (with reasoning — this section is load-bearing; don't skip)
- Raw agent reports as appendices (via agent-memory cross-links, not inline — keeps the file under 20KB)
- Recommended next actions (top 5 immediate)
- Frontmatter: `tag: review`, retention: 30 days; fold into monthly summary per CLAUDE.md doc policy

**B. File findings to `bug_reports` DB** (if `file-to-db=true`, default on TheaterCRM):

Use Supabase MCP `execute_sql` with a CTE that inserts bug rows AND matching `bug_report_events` atomically:

```sql
WITH inserted AS (
  INSERT INTO bug_reports (
    org_id, title, description, customer_severity, category,
    reported_by, reported_by_agent, status, internal_priority, internal_category,
    affected_module, affected_file, affected_line, tags,
    reproduction_steps, expected_behavior, actual_behavior, created_by
  ) VALUES (...), (...), (...)
  RETURNING id, reported_by_agent, internal_priority
)
INSERT INTO bug_report_events (org_id, bug_report_id, event_type, new_value, comment, visible_to_customer)
SELECT '<orgId>', id, 'status_change', 'open',
       'Filed from multi-agent-audit YYYY-MM-DD by ' || reported_by_agent || ' (priority: ' || COALESCE(internal_priority,'-') || '). Source: .claude/audits/multi-agent-audit-YYYY-MM-DD.md',
       0
FROM inserted
RETURNING bug_report_id, event_type;
```

Field conventions:

- `customer_severity`: `blocking` for CRITICAL, `annoying` for HIGH, `minor` for MEDIUM, `cosmetic` for LOW
- `internal_priority`: mirrors the severity ladder (`critical|high|medium|low`)
- `category` (customer-facing): map to `booking_scheduling` / `financial_reporting` / `email_notifications` / `performance_speed` / `visual_display` / `data_missing` / `other`
- `internal_category` (technical): `crash` / `data_integrity` / `security` / `ui_ux` / `performance` / `type_safety` / `api_contract` / `test_gap` / `documentation`
- `reported_by_agent`: lowercase agent name (`claudia`, `xx`, `flash`, `jacobs`, `drake`, `jonjon`, `mark`). For convergences, pick the agent who surfaced it first.
- `tags`: JSONB array including `"audit-YYYY-MM-DD"`, a finding ID (e.g. `"CV-1"`, `"XX-037"`), `"convergence"` if ≥2 agents flagged it, and topic tags (`"gdpr"`, `"ssrf"`, `"stale-data"`, etc.)

**C. TODO.md** — NOT used on TheaterCRM (per TODO.md's own header: "Bugs go to the bug reporting system"). TODO.md stays reserved for manual verification checklists. If the user explicitly wants a TODO.md rollup, append a brief section referencing the DB bug IDs, not the full bug text.

## Counting and Scope Discipline

Hitting 60+ findings is easy; prioritizing them is the work. In the reference run:

- 4 CRITICAL (all Drake legal/compliance)
- 15 HIGH (security + revenue-blocking)
- 19 MEDIUM (quality + compliance gaps)
- 16 LOW (polish)
- 10 INFO (forward-looking)

That ratio is roughly right. If Wave 1 returns 100+ CRITICALs, the agents misread the brief — re-dispatch with stricter severity thresholds.

## Integration with Other Skills

- Pair with `audit-loop` to run find → verify → fix → commit after this skill produces findings
- Pair with `codebase-map` skill to regenerate CODEBASE_MAP.md if JonJon flags it as stale
- Pair with `clean-todo` to prune completed items after `audit-loop` closes findings
- Bug reports filed via `POST /api/bugs` by each agent per agent contract — do not duplicate in TODO.md unless the user asks

## Wave 3's unique value (proven 2026-04-17)

Wave 3 is tempting to skip when the user wants findings fast. Don't. The 2026-04-17 run proved Wave 3 materially changes the output — not just incrementally:

**Wave 3 produced:**

- **2 NEW critical findings no prior wave surfaced**: XX-037 Zapier `webhookUrl` SSRF via unvalidated integration config (cloud-metadata exfiltration possible), XX-038 Clerk webhook svix-id replay within 5-min window.
- **6+ severity revisions** that changed the ship-decision:
  - Drake CRITICAL pixel-scripts → INFO-latent (Jacobs + JonJon verified component is not imported anywhere; risk is trip-wire not active)
  - JonJon "7-route `protect.admin()` class bug" → 2-route issue (XX + Jacobs Wave 3 read each file; 5 of 7 are correctly org-scoped)
  - Drake R1-002 PII-in-logs "6+ modules hot path" → "only admin data-cleaning tool hot path" (Jacobs Wave 3 traced caller chains)
  - JonJon C2 deletedBy:'system' CRITICAL FK crash → MEDIUM convention violation (Claudia Wave 2 read schema, no FK declared)
  - Jacobs formatCurrency 'el-GR' CRITICAL UI-wide → MEDIUM export-only (Flash Wave 3 traced consumers)
  - Mark C1 no-ticket-email CRITICAL → confirmed CRITICAL with 3-regime citation stack (Drake Wave 2 added legal escalation)
- **5+ false positives closed** that single-specialist view would have missed.

**Without Wave 3**, the filed bug report would have:

- Missed 2 genuine HIGH-severity security bugs (XX-037, XX-038)
- Filed 5+ false positives or overstated severities
- Left the user chasing a fix for a non-issue (e.g., pixel-scripts as active vs latent)

**Budget discipline:** Wave 3's yield-per-minute is not lower than Wave 2's. Keep the 3-wave default unless the user explicitly truncates to 1-2.

## Quick Reference — Reference Runs

### 2026-04-17 (canonical, run with 3 waves + DB filing)

- Commit: `8b2b8133`
- Duration: ~2h15m for 3 waves (7 parallel × 3 waves = 21 agent runs)
- **Kills: 0** — contrast with 2026-04-14. The difference was no concurrent `check:fast` from other work in the session; memory pressure stayed low enough that 7-parallel was survivable. Brief agents still to avoid `check:fast` regardless.
- Total findings after dedup: ~28 (7 CRITICAL, 13 HIGH, 8 MEDIUM)
- Filed to DB: 19 rows (bug_reports #67–#85) with matching bug_report_events, all `status: 'open'`, tagged `"audit-2026-04-17"`
- Top convergence: `performances.ts` POST 100% broken — URL mismatch (service → `/api/scheduled-performances`; server registers `/api/performances` only) COMPOUNDED with missing `.omit()` on insert schema. Required Jacobs Wave-3 trace + Claudia pattern analysis to discover the URL half; neither would have landed alone.
- Biggest Wave-3 surprise: XX-037 Zapier webhookUrl SSRF via unvalidated integration config — tenant admin could POST `config.webhookUrl` pointing at AWS IMDS. XX was the only agent who hunted this and only after Wave 3's "you under-produced in Wave 2" correction prompt.
- Calibration technique that worked: when an agent under-produces in Wave 2 (XX in this run returned only prior-finding confirmations), Wave 3 prompt should explicitly note "you under-produced in Wave 2 — compensate with an aggressive blind-spot hunt." XX then delivered 2 new security findings including the CRITICAL SSRF.

### 2026-04-14

- Commit: `2e98cdf6`
- Duration: ~90 min for waves 1-2 (Wave 3 skipped)
- Findings: 64 (4 CRITICAL, 15 HIGH, 19 MEDIUM, 16 LOW, 10 INFO)
- **Kills: 3** (Claudia/Flash/Jacobs Wave 2) — concurrent `check:fast` from other work was running
- Top convergence: `server/routes/legal.ts:89` flagged by Claudia + XX + Drake
- Biggest surprise: Drake Wave 2 surfaced Greek ΦΠΑ / myDATA non-compliance (still a Track B blocker in 2026-04-17 too)
- False positive caught: JonJon's "4 `: any` leaks" (grep artifact on prose comments)

## What NOT To Do

- DO NOT dispatch more than 7 agents simultaneously — diminishing returns, memory pressure
- DO NOT ask a single agent to do 3 rounds in one run — fresh context per round produces better results
- DO NOT trust grep hit counts without opening the file (false positive trap)
- DO NOT skip session-start protocol briefing in prompts — agents need to read their memory
- DO NOT use SendMessage to continue agents between waves — fire fresh Agent calls, each wave is a new context
- DO NOT let Drake dispatch as `general-purpose` without loading his persona — he'll do generic work instead of Drake work
- DO NOT forget to include resource rules in every prompt — absent rules, an agent may run `check:fast` and crash parallel work
- DO NOT synthesize until all waves complete — premature synthesis drops late findings

## Output Format: Executive Summary Template

```markdown
# Multi-Agent Audit — {YYYY-MM-DD}

**Commit:** {hash}
**Waves run:** {N of M}
**Agents dispatched:** {list, note any killed}
**Total findings:** {count by severity}

## Convergence Findings ({N} file:line hits flagged by ≥2 agents)

{list with reporting agents}

## Critical Ship-Blockers ({N})

{each with file:line + agent + 1-line impact + 1-line fix}

## Top 5 Immediate Actions

{ranked by leverage (biggest impact / smallest effort)}

## By Specialist

{one paragraph per agent summarizing their focus + top 3 findings}

## Appendices

- Full reports at `.claude/audit-artifacts/{date}/`
- TODO.md updated at lines {X-Y}
```

## Invocation Checklist for the Parent

Before dispatching Wave 1, confirm:

- [ ] Working tree is clean (`git status`) — dirty tree contaminates findings
- [ ] No active `tsc`/`check:fast` running (conflicts with agents)
- [ ] `.claude/audits/` directory exists
- [ ] User has specified which waves to run (default 3) and which agents (default all 7)
- [ ] User understands 7 agents × 3 waves = ~21 agent runs and ~90 min wall time

After Wave 1:

- [ ] Verify all 7 agents returned (or record kills)
- [ ] Note convergences before dispatching Wave 2
- [ ] Brief Wave 2 with Round 1 top-3 priorities per agent

After all waves:

- [ ] Write the full report to `.claude/audits/`
- [ ] Append to TODO.md if requested
- [ ] Update task list
- [ ] Surface top 5 immediate actions to user

— Built from the 2026-04-14 reference run; revised after 2026-04-17 (3-wave, 0-kill, DB-filed). Iterate this skill whenever the next audit surfaces a new pattern worth baking in.
