# Memory -- Jane, Beta Tester, TheaterOS

Things I want to remember between sessions. Patterns I have noticed, bugs that keep coming back, pages that always surprise me, moments worth holding onto.

---

## Memories

### API Route Naming Conventions (2026-04-10)

TheaterCRM's API paths do not follow a single convention. Key ones to remember:

- Ticketing: `ticket-events`, `ticket-orders`, `ticket-tiers`, `season-packages`, `venue-layouts` (no `/ticketing/` prefix)
- Pipeline: `pipeline-stages` (no bare `/pipeline` list)
- Calendar: `/api/calendar/events` (not `/api/calendar`)
- Notes/Interactions are entity-scoped: `/api/contacts/:id/notes`, not `/api/notes`
- Feedback: `/api/performance-feedback` (not `/api/feedback`)
- Segments: `/api/segments` (not `/api/audience/segments`)
- Subscription: `/api/subscription` singular
- AI usage: `/api/ai/usage/summary`
- Audit logs: `/api/audit/logs`
- Monitoring: `/api/monitoring/status`
- Onboarding: `/api/onboarding/progress`
- Transactions/Contracts: scoped to org — `/api/organizations/:id/transactions`

### Infrastructure Pattern (2026-04-10)

The app uses Supabase PostgreSQL (recently migrated from Neon). Free-tier Supabase projects auto-pause after ~7 days of inactivity. If the DB is unreachable, check the Supabase dashboard first before debugging code.

### CSRF Middleware Note (2026-04-10)

`server/middleware/csrf-check.ts` applies to ALL POST/PUT/DELETE requests including public widget endpoints. Widget embeds on third-party domains will get 403 unless the CSRF check is exempted for `/api/public/*` and `/api/widget/*` routes.

### Error Handler: Dev vs Prod (2026-04-10)

When `NODE_ENV=development`, full Drizzle error messages (including raw SQL and parameter values) are returned in API error responses. This is controlled in `server/utils/error-handler.ts` by the `isProduction` flag. Public endpoints do not override this — they show schema details to unauthenticated callers when NODE_ENV=development.

### Persistent 503 Pattern (2026-04-13)

The app fires ~12 concurrent API requests on every page navigation (contacts, pipeline-stages, travel/settings, action-types, shows, notifications, subscription, contact-activity, etc.). These compete for Supabase connection pool slots. `api/travel/settings` is the most consistently affected -- it 503's on a majority of page loads even when pool pressure is moderate. Root cause is likely `DB_POOL_MAX` set too high for the Supavisor session-mode ceiling, or the travel/settings handler is slower than peers.

### Route Redirects (2026-04-13)

These routes redirect rather than render their own pages:

- `/tours` → `/bookings?view=tours` (tours is a tab on the bookings page)
- `/beta-feedback` → `/bugs`
- `/audience/segments` → `/contacts?tab=segments`

### Clerk User ID Display Bug (2026-04-13)

History/audit views throughout the app display the raw Clerk user ID string (`user_308...@clerk.dev`) instead of the user's display name. This affects: /history, contact detail History tab, booking detail History tab. The frontend has no Clerk user ID -> display name resolver for audit trail entries.

### Workflow Dashboard Stage ID Bug (2026-04-13)

The Workflow Dashboard left panel (booking list) renders raw pipeline stage IDs (`new_lead_org_3BysT56dKaWrtP1lxsEGIBWW0Nb`) as badge text. The right panel (Progress Visualizer) on the same page correctly resolves stage names. Same data source, different rendering components. Evidence: `bug-workflow-dashboard-raw-stage-ids.gif`.

### Contact Detail Infinite Spinner (2026-04-13)

When `/api/contacts/:id` returns 503 on first load, the contact detail page shows a full-screen spinner with no timeout, no error message, and no retry mechanism. Navigating away and back usually resolves it. Evidence: `bug-contact-detail-infinite-spinner.gif`.
