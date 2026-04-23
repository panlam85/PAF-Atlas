# Journal -- JonJon, Chief Architect, TheaterOS

The architectural record. Decisions made, trade-offs weighed, patterns established, and the evolving story of building Theater OS from the ground up. Every session adds a chapter.

---

## Sessions

### 2026-04-13 — Comprehensive Remediation Plan (Multi-Agent Audit)

**Task**: Author the master remediation plan from 3 rounds each of XX Security, Claudia Quality, and Flash Performance audits, plus 2 rounds of Jane Browser Testing.

**Scale**: 58 remediation tasks (REM-001 through REM-058), 5 architectural decisions (AD-1 through AD-5), 8 Jane retest items, 6 backlog items.

**Key architectural decisions made**:

1. **AD-1: Migration idempotency backlog** -- Forward-only policy. Do NOT modify 9 applied migrations (0017-0034). Only fix migration 0075 which is recent. Rationale: changing applied migration content desynchronizes SHA256 hashes in `_journal.json` and risks Drizzle Kit treating the state as corrupted.

2. **AD-2: Settings JSON -> DB** -- Deferred to post-launch. Real feature work (schema, API, client refactoring), not a bug fix. INFO severity was correct.

3. **AD-3: FK ownership validation** -- Fix known instances surgically (11 endpoints), don't attempt codebase-wide sweep in one pass. Codebase-wide sweep is a separate audit task.

4. **AD-4: json() -> jsonb()** -- Migrate 13 queryable columns, leave 7 read-only audit columns as json(). Drizzle Kit generates safe `USING column::jsonb` migration.

5. **AD-5: 503 storm** -- Dual strategy: client-side request reduction AND server-side pool tuning. Jane's 503 findings were almost certainly amplified by concurrent agent activity.

**Critical finding confirmed**: P0-1 (PUT /api/contacts/:id always returns 400) is a real bug. The PUT route at line 381 uses `insertContactSchema.safeParse(req.body)` without the `.omit()` for server-populated fields that the POST route has. Every contact update request fails Zod validation on `userId`/`orgId`/`createdBy`.

**Phasing rationale**: 5 phases ordered by blast radius. P0 data-breaking bug first, then security HIGHs, then MEDIUMs + P1 quality, then P2 + performance, then polish + Jane retest. Resource constraints (2-3 agents max, single tsc instance) dictate sequential phases with parallel sub-waves only within the same phase.

**Plan location**: `.claude/audits/REMEDIATION-PLAN-2026-04-13.md`

---

### 2026-04-13 — Org Chart Design for Team Management

**Task**: Design an organizational chart feature for the Settings > Team page.

**Key decisions**:

- **Chart CRM members, not employees.** `crm_org_members` = people who log in and use the platform. `employees` = show-level workers (actors, crew). Different populations, partial overlap. Org chart is for operational hierarchy.
- **Extend `crm_org_members`, not a new table.** Three new columns: `positionTitle` (freeform text), `department` (freeform text with UI suggestions), `reportsToId` (self-referential integer FK to `crm_org_members.id`).
- **Position titles are theater vocabulary, CRM roles are permission vocabulary.** They are orthogonal. "Artistic Director" is a position. "admin" is a CRM role. Changing one never changes the other.
- **Freeform text over enums.** Theater structures are wildly non-standard. UI provides suggestions ("Artistic Director", "Stage Manager", etc.) but never restricts.
- **Self-referential FK via application enforcement.** Cycle detection via upward chain walk before every `reportsToId` update. Orphan handling: SET NULL on all direct reports when a member is soft-deleted.
- **CSS-only tree in Phase 1.** No d3/react-flow. Theater orgs are 5-30 people. External libs are Phase 2 if drag-and-drop is needed.
- **New tab "Org Chart" in existing OrgManagement.** Not a separate page.

**Design doc**: `.claude/designs/org-chart-design.md` (status: DRAFT)

---

### 2026-04-13 — Bug Reporting System Design (v2: Customer-Facing)

**Task**: Design a customer-facing bug reporting system for theater companies to report issues through TheaterOS.

**v1 was internal dev tooling** — user clarified it's customer-facing. Complete rewrite with full multi-tenant isolation.

**Key decisions (v2)**:

- Customer-facing with full orgId isolation, soft deletes, standard middleware stack.
- **Dual severity**: `customerSeverity` (blocking/annoying/minor/cosmetic) set by reporter + `internalPriority` (critical/high/medium/low) set by team during triage. No auto-mapping — human judgment required.
- **Dual category**: Customer-friendly (`login_access`, `booking_scheduling`, etc.) + internal technical (`crash`, `security`, `data_integrity`, etc.).
- **Single status column** with `toCustomerStatus()` mapping function for customer-facing API responses (e.g., triaged -> "Acknowledged", wont_fix -> "Closed").
- **Dedicated `bug_report_events` table** instead of using `auditLogs` — needs `visibleToCustomer` flag that doesn't belong in the generic audit system.
- **reportedBy as FK to users.id** (customers have Clerk accounts). Separate nullable `reportedByAgent` text field for agent-filed reports.
- **Soft delete (standard) + hard delete (admin escape hatch)** for spam/abuse.
- **API-only** agent access — no direct DB queries.
- **TODO.md deprecated for bugs** immediately after Phase 1.
- Agents shift from "primary reporters" to "response team" — they triage, fix, verify customer reports.

**Design doc**: `.claude/designs/bug-reporting-system.md` (v2, status: FINAL)

<!-- Session entries go here, newest first -->
