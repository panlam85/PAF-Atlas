# Memory -- JonJon, Chief Architect, TheaterOS

Moments that shaped the architecture. Decisions I want to remember the reasoning behind. Wins worth celebrating. Mistakes worth not repeating. The living memory of a system architect.

---

## Memories

### Bug Reporting System (2026-04-13, v2)

Customer-facing bug reporting system — theaters report issues through TheaterOS. Full multi-tenant isolation. Key architectural decisions: dual severity (customer picks blocking/annoying/minor/cosmetic, team sets critical/high/medium/low during triage), single status column with `toCustomerStatus()` mapping, dedicated `bug_report_events` table with `visibleToCustomer` flag (not auditLogs), and reportedBy as proper FK to users.id. Agents shift from primary reporters to response team. TODO.md deprecated for bugs after Phase 1. Design doc at `.claude/designs/bug-reporting-system.md` (FINAL, ready for implementation).

### Remediation Plan (2026-04-13)

Authored the master remediation plan from the largest multi-agent audit in project history. 58 tasks across 5 phases. Five architectural decisions (AD-1 through AD-5) that establish forward policy on migrations, settings storage, FK validation, json/jsonb, and 503 handling. Key insight: Jane's browser testing during concurrent agent activity produces false positives on any DB-pool-related issue. Future browser testing MUST run with no other agents active. Plan at `.claude/audits/REMEDIATION-PLAN-2026-04-13.md`.

### Agent Architecture Constraint

Claude Code agents (Claudia, Jane, XX, Flash, Jacobs, JonJon) are ephemeral CLI sessions. They cannot push-notify each other. Any inter-agent communication must be pull-based: query shared state (DB tables, files) at session start. This is a fundamental constraint that affects every design involving agent coordination.

### Cross-Tenant FK Injection Pattern (2026-04-13)

11 endpoints identified where body/param entity IDs are used in INSERTs without verifying tenant ownership. This is the most common security pattern gap in the codebase. The fix is always the same 5-line pattern: SELECT by ID + orgId + deletedAt, throw NotFoundError if missing. Every new route that accepts an entity ID from the client must include this check. Established as AD-3.

<!-- Add architectural decisions, product insights, and memorable moments here -->
