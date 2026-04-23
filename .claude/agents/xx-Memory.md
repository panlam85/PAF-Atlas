# XX — Memory

## Known Attack Surface

### Public endpoints (no auth, highest exposure)

- `/api/public/org/:orgSlug/events/:slug` — event page
- `/api/public/org/:orgSlug/events/:slug/seats` — seat map
- `/api/public/org/:orgSlug/events/:slug/orders` — checkout
- `/api/public/org/:orgSlug/events/:slug/hold-seats` — seat holds
- `/api/public/org/:orgSlug/events/:slug/confirm` — payment confirm
- `/api/public/org/:orgSlug/promo-codes/validate` — promo validation
- `/api/public/orders/:orderNumber` — order lookup (requires email + orgSlug + eventSlug)
- `/api/public/orders/:orderNumber/tickets-pdf` — PDF download
- `/api/public/org/:orgSlug/season-packages/:slug` — package detail
- `/api/public/org/:orgSlug/season-packages/:slug/subscribe` — subscribe (VULNERABILITY SITE)
- `/api/public/stream/:accessCode` — streaming gate
- `/api/widget/:token` — widget HTML
- `/api/widget/:token/checkout` — widget checkout
- `/api/widget/:token/confirmation` — widget confirmation
- `/api/public/org/:orgSlug` — org profile
- `/api/public/org/:orgSlug/events` — event listing
- `/api/public/org/:orgSlug/season-packages` — package listing

### Webhook endpoints (no Clerk auth, signature-verified)

- `POST /api/webhooks/clerk` — Clerk events (svix HMAC)
- `POST /api/webhooks/stripe` — Stripe events (stripe.webhooks.constructEvent)

### Admin-only endpoints with sensitive data

- `GET /api/monitoring/status` — system health, integration presence, audit log
- `GET /api/audit/*` — full audit trail
- `GET /api/ticket-events/:id/access-codes` — streaming codes

## Recurring Vulnerability Patterns

### Pattern 1: Junction-table hard deletes

`seasonPackageEvents` uses `db.delete()` at ticketing-season-packages.ts:457. Junction tables
(tables without orgId that are owned through FK to a parent) are the consistent gap in the
soft-delete discipline. These won't expose cross-tenant data but break audit trail.
Watch: any `db.delete()` call in route files — should be rare and only on non-entity junction tables
with no audit requirement.

### Pattern 2: Public stub endpoints that create real records when PAYMENTS_ENABLED flips

Season package subscribe creates orders/subscriptions/tickets when TICKETING_PAYMENTS_ENABLED=true,
but does so WITHOUT Stripe payment verification. The confirm endpoint for events uses Stripe PI verify,
but the season package subscribe endpoint has no equivalent guard. This is the same class of bug
as XX-001 was for event orders — payment verification as an afterthought.

### Pattern 3: Multi-step writes without db.transaction()

Observed in season package subscribe (when payments enabled): creates order, subscription, order items,
and tickets across 4+ sequential inserts without a transaction. Partial failure leaves orphaned records.
Compare to event checkout which correctly uses db.transaction().

### Pattern 4: sessionId is attacker-controlled

The hold-seats and confirm flows use `body.sessionId` (client-supplied) for session scoping.
This is a semantic session, not a cryptographic one. An attacker who knows another user's sessionId
string can release or steal their seat holds. The string is generated client-side (nanoid in the
browser) — there is no server-side session binding or HMAC verification.

### Pattern 5: Rate limiter LRU sort performance

In-memory rate limit LRU eviction at user-rate-limit.ts:74 uses Array.sort() on the entire store
when store hits MAX_STORE_SIZE (10,000). Under sustained load with unique userIds, this O(n log n)
sort runs on every new request when store is full.

## Defense Strengths

### Stripe PI verification (XX-001) — SOLID

The confirm endpoint verifies PI status, amount in cents, and currency before any DB mutation.
PI replay check runs before the Stripe API call. All within the TICKETING_PAYMENTS_ENABLED gate.

### postMessage target origin (XX-002) — SOLID

Widget uses `allowedDomains[0]` when configured, `window.location.origin` as fallback. No `'*'`.
Confirmation page sends only non-sensitive `{ type: 'theateros-widget-complete' }` signal.

### Clerk webhook HMAC (XX-003) — SOLID

Both NODE_ENV=test AND PLAYWRIGHT_TEST=true required for bypass. Replay protection (5-min window).
timingSafeEqual with length pre-check. Buffer-level comparison.

### Promo code validation (XX-005) — SOLID

All invalid states (not found, expired, exhausted, wrong event) return `{ valid: false }` with no reason field.

### Tenant isolation (general) — STRONG

orgId flows from req.user!.orgId (never from req.body). resolveOrgIdBySlug() for public endpoints.
All SELECT queries include eq(table.orgId, orgId) + isNull(table.deletedAt). Good consistency.

### Rate limit key normalization (XX-009) — SOLID

Numeric IDs in paths replaced with /:id. Redis backing when available, in-memory fallback.

### Financial parseFloat guards — SOLID

Every parseFloat on money fields followed by Number.isFinite() guard. Consistent across
ticketing-public.ts, ticketing-orders.ts, ticketing-reservations.ts, ticketing-season-packages.ts.

### TOCTOU capacity checks — SOLID

Capacity constraint in UPDATE WHERE clause throughout: ticketing-public.ts (GA and reserved paths),
ticketing-orders.ts (box office), ticketing-reservations.ts, season-packages.ts.

### HTML escaping — SOLID

escapeHtml() present in widget renderer, email service (split/join replaceVariables), PDF service,
and confirmation HTML. CSS color values validated with hex regex in widget schema.

### Error message sanitization — SOLID

globalErrorHandler sanitizes raw DB errors via sanitizeDbError() before any response.
Public routes get stripped constraint errors regardless of NODE_ENV. ZodError details only in dev+non-public.

## Open Findings

### XX-035 — HIGH: Admin retention endpoint leaks all-tenant orgIds (2026-04-14)

File: `server/routes/admin-retention.ts:29-38`
`POST /api/admin/retention/cleanup-contacts` calls `cleanupInactiveContacts()` which iterates ALL
orgs and returns `byOrg: [{ orgId, contactsProcessed }]` for every tenant. `protect.admin()` is
org-level only — any theater admin can enumerate all tenant org IDs in the system.

### XX-036 — MEDIUM: POST /api/legal/accept uses protect.read() (no rate limit) (2026-04-14)

File: `server/routes/legal.ts:87-127`
`POST /api/legal/accept` uses `protect.read()` (no rate limit by default). Authenticated user can
flood the DB with acceptance records, corrupting legal audit history.

### XX-020 — MEDIUM: SOP automation move_stage stageId not org-validated (2026-04-13, still open)

File: `server/automation-engine.ts:1075-1088`
`action.config.stageId` from stored JSONB applied directly to booking UPDATE. No check that the
stageId integer belongs to the caller's org (pipelineStages has no orgId — skip-list table).

## Verified Fixes (Wave 15 — 2026-04-14)

### XX-018 — bookingId cross-tenant FK in performance-feedback (2026-04-13)

Confirmed FIXED: ownership-validate SELECT at performance-feedback.ts:339-350.

### XX-031 — showId unvalidated in rehearsals create (2026-04-13)

Confirmed FIXED: ownership check at rehearsals.ts:86-95.

### XX-032 — showId/eventId unvalidated in attendance create (2026-04-13)

Confirmed FIXED: ownership check at audience.ts:785-807.

## Verified Fixes

### XX-001 — Stripe PI verification (2026-04-12)

Confirmed: stripe.paymentIntents.retrieve() called, status/amount_cents/currency verified, replay
check runs before Stripe call. Fixed in Wave 1.

### XX-002 — postMessage wildcard (2026-04-12)

Confirmed: targetOriginJs computed from allowedDomains[0] or window.location.origin. Fixed in Wave 10c.

### XX-003 — Clerk webhook bypass OR→AND (2026-04-12)

Confirmed: both NODE_ENV=test && PLAYWRIGHT_TEST=true required. Fixed in Wave 2.

### XX-005 — Promo code enumeration oracle (2026-04-12)

Confirmed: all branches return { valid: false } with no reason field. Fixed in Wave 2.

### XX-006 — Stub quantityReserved not decremented (2026-04-12)

Confirmed: stub path now mirrors paid path: GREATEST(0, quantityReserved - qty) + quantitySold + qty. Fixed in Wave 2.

### XX-007 — venueSeats query missing orgId (2026-04-12)

Confirmed: eq(venueSeats.orgId, event.orgId) present in WHERE at seats endpoint. Fixed in Wave 2.

### XX-009 — Rate limit key allows per-entity circumvention (2026-04-12)

Confirmed: rawPath.replace(/\\/\\d+/g, '/:id') at user-rate-limit.ts:136. Fixed in Wave 2.

### Claudia-H1 — travel.ts UPDATE missing isNull(deletedAt) (2026-04-12)

Confirmed: isNull(travelSettings.deletedAt) at line 450 in WHERE. Fixed in Wave (unknown, present in current state).
