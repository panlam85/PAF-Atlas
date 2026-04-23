# XX — Journal

## Audit Log

## 2026-04-13 — Audit: Full Sweep (Wave 12)

Commit: 6febd467 (plus uncommitted SOP/notes/feedback schema additions)
Scope: Full adversarial sweep — all 8 attack categories. Verification of Wave 11 fixes.
Findings: 0 critical, 1 high, 2 medium, 1 low, 2 info

- XX-018 (HIGH): bookingId in POST /api/performance-feedback not ownership-validated — user can create feedback referencing another org's booking. The DB INSERT succeeds because the FK only enforces the booking exists, not that it belongs to the caller's org. When queries join performanceFeedback back to bookings without full orgId scoping, cross-tenant booking data could leak.
- XX-019 (MEDIUM): POST /api/feedback/import-sheets missing userRateLimit middleware. Has requireAuth + requireFeature but no rate limiter. Currently throws IntegrationNotConfiguredError (not yet implemented) but will be exploitable when Google Sheets is configured.
- XX-020 (MEDIUM): SOP executeActionNow move_stage with direct action.stageId (not stageName lookup) — the stageId integer from stored JSONB is applied to the UPDATE without an orgId check on the pipelineStages table. Exploitability is low (SOP definition must be crafted, stageId must collide, booking must belong to caller's org) but violates CLAUDE.md principle.
- XX-021 (LOW): Content-Disposition filename sanitization uses `[^a-z0-9\s\-_]` regex which is sufficient — no active vulnerability, INFO notation.
- XX-022 (INFO): /api/feedback/_ routes use raw requireAuth pattern instead of protect._ helpers — middleware ordering inconsistency, not exploitable now but a maintenance risk.

Verified fixes from Wave 11:

- XX-010 (season package payment bypass): CONFIRMED FIXED — TICKETING_PAYMENTS_ENABLED guard, Stripe PI verify, db.transaction() all present in ticketing-season-packages.ts
- XX-011 (webhook safety-net missing ticket generation): CONFIRMED FIXED — subscriptions.ts safety-net now generates tickets inside transaction when existingTickets.length === 0
- XX-013 (db.delete on seasonPackageEvents): CONFIRMED FIXED — replaced with soft-replace (replacedAt timestamp)
- XX-014 (season package subscribe outside transaction): CONFIRMED FIXED — full db.transaction() wrapper present
- XX-016 (rate limit LRU O(n log n)): CONFIRMED FIXED — Map iteration O(k) at lines 75-82 of user-rate-limit.ts

Not yet verified (need Jacobs to fix first): XX-012 (monitoring endpoint leaks integration secrets — JonJon policy decision)

Handoff: Jacobs (fix XX-018 critical, XX-019, XX-020)
Claudia (verify all fixes)
Status: findings-reported

## 2026-04-12 — Audit: Full Sweep (Wave 11)

Commit: 5d775374
Scope: Full adversarial sweep — all 8 attack categories, verification of Wave 1-10 fixes
Findings: 0 critical, 3 high, 5 medium, 4 low, 3 info
Key discoveries:

- XX-010 (HIGH): Season package public subscribe creates real orders+tickets without payment — TICKETING_PAYMENTS_ENABLED guard is absent on POST /api/public/org/:orgSlug/season-packages/:slug/subscribe
- XX-011 (HIGH): Stripe webhook `payment_intent.succeeded` confirms orders but does NOT generate tickets — GA orders confirmed via webhook safety-net have no scannable barcodes
- XX-012 (HIGH): Monitoring endpoint leaks integration presence (STRIPE_SECRET_KEY, CLERK_SECRET_KEY, SENTRY_DSN) even when dev-bypass path is used — attacker on same-machine localhost can enumerate which secrets are configured
- XX-013 (MEDIUM): `db.delete(seasonPackageEvents)` at season-packages.ts:457 is a hard delete on a junction table — violates CLAUDE.md soft-delete rule, breaks audit trail
- XX-014 (MEDIUM): Season package subscribe (when payments enabled) creates order+subscription+tickets across 4+ sequential writes without db.transaction() wrapper
- XX-015 (MEDIUM): sessionId in hold-seats and confirm is attacker-supplied client string — no server-side session binding, allowing cross-session seat theft if attacker knows another session's ID string
- XX-016 (MEDIUM): Rate limit in-memory store LRU eviction uses O(n log n) sort on every insertion when store is full — under sustained load this creates DoS by exhausting Node event loop
- XX-017 (MEDIUM): Email template variables use `{{variable}}` syntax — if a variable key name contains a regex special character and is ever passed to RegExp-based replace (currently mitigated by split/join — verify stays that way)

Verified fixes from prior audits:

- XX-001 (Stripe PI verification): CONFIRMED FIXED — stripe.paymentIntents.retrieve() called, status/amount/currency checked
- XX-002 (postMessage wildcard): CONFIRMED FIXED — targetOriginJs uses allowedDomains[0] or window.location.origin
- XX-003 (Clerk webhook AND): CONFIRMED FIXED — both NODE_ENV=test AND PLAYWRIGHT_TEST=true required
- XX-005 (promo code oracle): CONFIRMED FIXED — all invalid states return { valid: false } with no reason
- XX-006 (stub quantityReserved): CONFIRMED FIXED — stub path now decrements quantityReserved
- XX-007 (venueSeats orgId): STATUS: the venueSeats query in /seats endpoint now has eq(venueSeats.orgId, event.orgId) in WHERE — confirmed fixed
- XX-009 (rate limit key normalization): CONFIRMED FIXED — /\\/\\d+/g → /:id normalization at line 136 of user-rate-limit.ts
- Claudia-H1 (travel.ts UPDATE missing deletedAt): CONFIRMED FIXED — isNull(travelSettings.deletedAt) present in UPDATE WHERE at line 450

Handoff: Jacobs (fix XX-010, XX-011, XX-013, XX-014, XX-015, XX-016)
Claudia (verify all fixes)
JonJon (review XX-012 — policy decision on what monitoring leaks in dev mode)
Status: findings-reported
