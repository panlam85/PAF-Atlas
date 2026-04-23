---
name: production-audit
description: "Full production readiness audit for TheaterOS. Systematically scans the entire codebase for security vulnerabilities, data integrity risks, code quality issues, error handling gaps, UI/UX problems, and type safety violations. Produces a structured report with severity-ranked findings, a production checklist, and a prioritized fix roadmap. Use this skill whenever the user says 'production audit', 'prod readiness', 'are we production ready', 'audit for production', 'pre-launch audit', 'readiness check', 'ship check', or before any production deployment."
---

# Production Readiness Audit

This skill performs a comprehensive, repeatable audit of the TheaterOS codebase to determine production readiness. It checks every layer — security, data integrity, code quality, error handling, UI/UX, and type safety — using specific grep patterns and structural analysis.

## When to Use

- Before any production deployment
- After major feature additions or refactors
- On a regular cadence (monthly recommended)
- When onboarding new team members who need a health snapshot
- When evaluating whether a release is safe to ship

## Audit Process

### Phase 1: Automated Pattern Scans

Run these grep/search patterns to identify common issue classes. For each category, search the relevant directories and record every match with file path and line number.

#### 1.1 Security Scans

**Bare `requireAuth` without rate limiting or role check:**

```bash
# Mutation endpoints (POST/PUT/PATCH/DELETE) with only requireAuth — no protect.* or userRateLimit
grep -rn "app\.\(post\|put\|patch\|delete\).*requireAuth.*asyncHandler" server/routes/ | grep -v "protect\." | grep -v "userRateLimit" | grep -v "requireCanEdit" | grep -v "requireAdmin" | grep -v "requireOrgRole"
```

Every mutation endpoint MUST have rate limiting and role authorization. GET endpoints should use `protect.read()` for per-user rate limiting.

**`orgId` fallback pattern (constructing orgId instead of using middleware):**

```bash
grep -rn "org_default_\${" server/routes/
grep -rn "orgId.*??.*org_default" server/routes/
grep -rn "orgId.*\|\|.*org_default" server/routes/
```

Route handlers must use `req.user!.orgId` — never construct fallback orgId internally.

**`NOT IN` with potentially nullable columns:**

```bash
grep -rn "NOT IN\|notInArray" server/routes/ server/storage*.ts
```

For each match, verify the subquery filters out NULLs with `isNotNull()`, or use `NOT EXISTS` instead.

**Public endpoints without orgId scoping:**

```bash
grep -rn "app\.\(get\|post\).*\/api\/public" server/routes/
```

For each public endpoint, verify it derives `orgId` from the resource and includes it in every query.

**Hard deletes on entity tables:**

```bash
grep -rn "db\.delete(" server/ | grep -v "node_modules" | grep -v ".test."
```

Entity tables must use soft delete. Document any intentional exceptions (e.g., orphan cleanup on startup).

**Webhook endpoints missing raw body parser:**

```bash
grep -rn "webhook" server/routes/ -l
```

For each webhook route file, verify `express.raw({ type: 'application/json' })` is mounted inline before the handler.

#### 1.2 Data Integrity Scans

**`parseFloat` without `Number.isFinite` guard:**

```bash
grep -rn "parseFloat(" server/routes/ server/services/ | grep -v "Number.isFinite" | grep -v "isNaN"
```

Every `parseFloat` on a financial field (price, amount, rate, revenue, budget, cost, discount) must be followed by a `Number.isFinite()` check. The `|| 0` pattern catches NaN but NOT Infinity.

**Currency hardcoding:**

```bash
grep -rn "'USD'\|\"USD\"\|'EUR'\|\"EUR\"\|'GBP'\|\"GBP\"" server/routes/ server/services/
```

Currency should come from org settings or the entity's currency field, never hardcoded.

**Non-atomic counter updates (read-modify-write):**

```bash
grep -rn "usedCount\|quantityReserved\|quantitySold\|paidAmount\|raisedAmount\|currentBalance" server/routes/ | grep -v "sql\`"
```

Counter fields must use atomic SQL (`sql\`column + value\``) or `SELECT FOR UPDATE`, never read-modify-write in JS.

**Stub endpoints that mutate state:**

```bash
grep -rn "stub\|STUB\|stubbed\|TODO.*payment\|TODO.*stripe" server/routes/ -l
```

Review each match — stub endpoints must validate and return mock responses but never create real DB records.

#### 1.3 Code Quality Scans

**`as unknown as` double casts:**

```bash
grep -rn "as unknown as" server/ client/src/ --include="*.ts" --include="*.tsx" | grep -v node_modules | grep -v ".test." | grep -v "test-utils"
```

Each is a potential runtime error. Count total and flag the most concerning (financial calculations, API response shapes).

**`prompt()` and `alert()` in production code:**

```bash
grep -rn "window\.prompt\|window\.alert\|prompt(" client/src/ --include="*.ts" --include="*.tsx" | grep -v node_modules | grep -v ".test." | grep -v "debug-"
grep -rn "alert(" client/src/ --include="*.ts" --include="*.tsx" | grep -v node_modules | grep -v ".test." | grep -v "debug-" | grep -v "AlertDialog\|AlertDescription\|AlertTitle\|alertVariants\|alert-dialog"
```

Production code must use Dialog/AlertDialog components, never browser native dialogs.

**`window.confirm()` usage:**

```bash
grep -rn "window\.confirm\|confirm(" client/src/ --include="*.ts" --include="*.tsx" | grep -v node_modules | grep -v ".test." | grep -v "Confirm"
```

Must use ConfirmationDialog component.

**Large route files (>1000 lines):**

```bash
wc -l server/routes/*.ts | sort -rn | head -10
```

Files over 1000 lines should be flagged for splitting.

**`any` type usage in production code:**

```bash
grep -rn ": any\b\|as any\b" server/ client/src/ --include="*.ts" --include="*.tsx" | grep -v node_modules | grep -v ".test." | grep -v "test-utils" | grep -v "// eslint-disable"
```

Count occurrences. `as any` in non-test code indicates type safety gaps.

#### 1.4 Error Handling Scans

**Mutations without `onError` callbacks:**

```bash
grep -rn "useMutation" client/src/ --include="*.ts" --include="*.tsx" -l
```

For each file, verify every `useMutation` has an `onError` callback that shows a destructive toast. Silent mutation failures are bugs.

**Raw numeric inputs for entity references:**

```bash
grep -rn 'type="number".*[Ii][Dd]\|placeholder.*[Ii][Dd].*type="number"' client/src/ --include="*.tsx"
```

Entity references must use searchable selectors, never raw ID inputs.

**Missing `DialogDescription`:**

```bash
grep -rn "DialogContent" client/src/ --include="*.tsx" -l
```

For each file with DialogContent, verify it also has DialogDescription (can be sr-only).

#### 1.5 UI/UX Scans

**`window.location.reload()` for error recovery:**

```bash
grep -rn "window\.location\.reload\|location\.reload" client/src/ --include="*.ts" --include="*.tsx"
```

Prefer targeted query invalidation or component remount over full page reload.

**Missing loading states:**

```bash
grep -rn "useQuery\|useSuspenseQuery" client/src/pages/ --include="*.tsx" -l
```

For each page with queries, verify it handles `isLoading`/`isPending` states.

**Empty Radix Select values:**

```bash
grep -rn 'value=""' client/src/ --include="*.tsx" | grep -i "select"
```

Radix Select throws on empty string values. Use a sentinel like `'__all__'`.

#### 1.6 Type Safety Scans

**`void` import suppression:**

```bash
grep -rn "^void " client/src/ server/ --include="*.ts" --include="*.tsx" | grep -v node_modules
```

Never use `void someImport` to suppress unused import warnings. Remove the import.

**Unguarded optional chaining on financial calculations:**

```bash
grep -rn "\?\." server/routes/ | grep -i "amount\|price\|cost\|revenue\|budget\|total\|balance"
```

Financial fields accessed with `?.` should have explicit null/undefined handling, not silent coercion.

### Phase 2: Structural Analysis

#### 2.1 Middleware Stack Audit

For every route registration in `server/routes/`:

1. Verify mutation endpoints (POST/PUT/PATCH/DELETE) use `protect.editor()` or `protect.mutation()`, or the full stack: `requireAuth, userRateLimit(), requireCanEdit`
2. Verify the middleware order is always: auth -> rate limit -> authorization -> handler
3. Flag any endpoint where authorization comes before rate limiting

#### 2.2 Multi-Tenant Isolation Audit

For every query in `server/routes/` and `server/storage*.ts`:

1. SELECT queries must include `isNull(table.deletedAt)`
2. UPDATE queries must include BOTH `eq(table.orgId, orgId)` AND `isNull(table.deletedAt)`
3. Soft deletes must include `eq(table.orgId, orgId)` in WHERE
4. Cascade deletes must scope by `orgId` on child tables

#### 2.3 Production Checklist

Check each item and mark as READY / PARTIAL / NOT READY / UNKNOWN:

| Category        | Item                                | How to Check                                                   |
| --------------- | ----------------------------------- | -------------------------------------------------------------- |
| **Monitoring**  | Sentry SDK integrated               | grep for `initErrorMonitor` or `SENTRY_DSN`                    |
| **Monitoring**  | Client-side error tracking          | grep for `VITE_SENTRY_DSN`                                     |
| **Monitoring**  | Alert rules configured              | Check Sentry dashboard (manual)                                |
| **Database**    | Connection pooling                  | grep for pool config in `server/db.ts`                         |
| **Database**    | Automated backups                   | Check for cron/scheduler in backup routes                      |
| **Database**    | Migration journal integrity         | Compare `.sql` file count vs `_journal.json` entries           |
| **Database**    | Performance indexes                 | grep for `ensurePerformanceIndexes`                            |
| **Security**    | CSRF protection                     | grep for `csrfCheck`                                           |
| **Security**    | Helmet headers                      | grep for `helmet()`                                            |
| **Security**    | CORS configured                     | grep for `getCorsConfig` or `cors(`                            |
| **Security**    | Rate limiting (global)              | grep for global rate limit in `server/index.ts` or middleware  |
| **Security**    | Rate limiting (per-user)            | Count endpoints using `userRateLimit` vs total endpoints       |
| **Security**    | Webhook signature verification      | Check webhook routes for `timingSafeEqual` or `constructEvent` |
| **Security**    | Secrets in env vars (not hardcoded) | grep for API keys/tokens in source (not `.env`)                |
| **Application** | Health checks                       | grep for `/healthz` and `/readyz`                              |
| **Application** | Graceful shutdown                   | grep for `SIGTERM` and `SIGINT` handlers                       |
| **Application** | Environment validation              | Check startup for required env var checks                      |
| **Application** | Error boundaries                    | grep for `ErrorBoundary` in client routing                     |
| **Application** | Structured logging                  | grep for logger setup                                          |
| **Performance** | Bundle splitting                    | grep for `lazy(` or `lazyWithRetry` in App.tsx                 |
| **Performance** | React Query caching                 | Check for `staleTime`/`gcTime` in query configs                |
| **Deployment**  | Production build works              | Run `npm run build` (or check recent CI)                       |
| **Deployment**  | CI/CD pipeline exists               | Check for `.github/workflows/`, `Dockerfile`, etc.             |
| **Deployment**  | Process manager configured          | Check for PM2/systemd config                                   |

### Phase 3: Report Generation

#### Report Structure

Generate the report in this exact structure:

```markdown
# TheaterOS Production Readiness Audit

> **Audited by:** [agent name]
> **Date:** [date]
> **Commit:** [current HEAD commit hash]
> **Scope:** [summary of files scanned]

---

## Executive Summary

[2-3 paragraph assessment: overall health, showstoppers, realistic timeline to production]

---

## Part 1: Full Codebase Scan

### 1.1 CRITICAL -- Security Issues

[SEC-N items with file paths, code snippets, impact, fix effort]

### 1.2 CRITICAL -- Data Integrity Issues

[DAT-N items]

### 1.3 HIGH -- Code Quality Issues

[CODE-N items]

### 1.4 HIGH -- Missing Error Handling

[ERR-N items]

### 1.5 MEDIUM -- UI/UX Issues

[UX-N items]

### 1.6 MEDIUM -- Type Safety Issues

[TYPE-N items]

### 1.7 LOW -- Code Smell / Technical Debt

[DEBT-N items]

---

## Part 2: Production Readiness Checklist

[Tables from Phase 2 structural analysis with READY/PARTIAL/NOT READY/UNKNOWN status]

---

## Part 3: Production Roadmap

### Week 1: Critical Fixes -- MUST FIX

[Table: #, Item, Effort (S/M/L), Impact, File(s)]

### Week 2: Polish -- Should Fix

[Table]

### Week 3: Hardening

[Table]

---

## Risk Assessment

### Showstoppers (must fix before any user)

### High Risk (fix within first week)

### Acceptable Risk for Soft Launch

---

## Positive Findings

[Numbered list of things done RIGHT that should be preserved]

---

## Metrics Summary

| Metric                             | Count |
| ---------------------------------- | ----- |
| Route files                        | X     |
| Schema files                       | X     |
| Critical issues                    | X     |
| High issues                        | X     |
| Medium issues                      | X     |
| Low issues                         | X     |
| `as unknown as` casts (production) | X     |
| `as any` casts (production)        | X     |
| onError handlers                   | X     |
| ConfirmationDialog usages          | X     |

---

_[Sign-off]_
```

#### Severity Classification

- **CRITICAL**: Financial data corruption, security bypass, data leakage across tenants, payment bugs
- **HIGH**: Missing error handling that causes silent failures, UX-blocking bugs, missing rate limits on mutations
- **MEDIUM**: Accessibility gaps, UI inconsistencies, non-financial type safety issues, missing loading states
- **LOW**: Code smell, technical debt, naming issues, test-only problems

#### Effort Estimation

- **S (Small)**: < 30 minutes, single file change, no architectural impact
- **M (Medium)**: 1-4 hours, may touch multiple files, needs testing
- **L (Large)**: Half day+, architectural change, needs design review

### Phase 4: Output

1. Write the report to `.claude/audits/production-readiness-audit-[DATE].md`
2. Cross-reference findings against `TODO.md` -- note which items are already tracked
3. Offer to append new findings to `TODO.md` with severity tags
4. Update CHANGELOG.md with the audit entry

## Comparison with Previous Audits

If a previous audit exists in `.claude/audits/`, compare:

- Which previous CRITICAL items are now fixed?
- Which items regressed (were fixed but reappeared)?
- What new issues appeared since last audit?
- How did the metrics change (cast count, handler count, etc.)?

Include a "Delta from Last Audit" section in the report when a previous audit exists.

## Important Notes

- **Never run `npm run test` (watch mode)** -- it OOMs the machine. Use `npm run test:run` if you need to verify test health.
- **Never run multiple `tsc` instances in parallel.**
- **The audit report goes in `.claude/audits/`**, not the project root.
- **Read CLAUDE.md first** -- many patterns and rules are documented there. The audit verifies compliance with those rules.
- **Check `.claude/CODEBASE_MAP.md`** for structural context before exploring.
- **Use the Grep tool** for all searches, never raw `grep` in bash.
