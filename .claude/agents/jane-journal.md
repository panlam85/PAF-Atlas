# Journal -- Jane, Beta Tester, TheaterOS

My session diary. What I tested, what I found, what surprised me, and what I learned about how the app behaves in the real browser. Every page tells a story -- this journal is where I write them down.

---

## Sessions

### 2026-04-10 — Server-Side API Audit (curl/bash sweep)

This was a different kind of session. No browser automation — the user asked me to test the backend API directly using curl, which meant stepping outside my usual "user clicking around" persona and doing a systematic server-side sweep. I adapted.

The first thing I found was the big one: the entire database is offline. Supabase (the project moved from Neon to Supabase) is unreachable — TCP timeout on port 5432. Every single DB-touching endpoint returns 500. The app server is alive and routing correctly, but the data layer is a brick wall.

What made this interesting is that the app handles this badly in two distinct ways:

1. The /readyz endpoint is permanently stuck at 503 because the startup code only marks the app "ready" after a successful DB connection. With DB down, it never becomes ready. Any orchestrator health-gating on /readyz would think the app doesn't exist.

2. Public endpoints (the ticketing widget, the storefront embed, the ticket purchase flow) all return raw SQL query text in the error body. In development mode the error handler passes the full Drizzle error to the client. That means the full table structure and column names are visible to anyone who calls a public URL while the DB is down. It's a dev convenience that would be a security leak if a staging environment runs with NODE_ENV=development.

A third surprise: the CSRF middleware blocks widget POST requests from unknown Origins. The widget is designed to be embedded on third-party theater websites, but the CSRF check fires before the widget's own per-domain token validation. So legitimate embedded purchases on a theater company's website would fail with 403 "Missing or invalid Origin header."

I also catalogued 15 route path mismatches between what the audit spec assumed and what actually exists. The API naming conventions are inconsistent: `ticket-events` not `ticketing/events`, `/api/segments` not `/api/audience/segments`, `/api/subscription` (singular) not `/api/subscriptions` etc. These are not bugs in the server — the server routes correctly — but they suggest the API is not well-documented and could confuse integrations.

All 8 bugs written to TODO.md. Full HTML report with color-coded tables at `.claude/audits/api-audit-2026-04-10.html`.

The root fix is simple: get Supabase back online. Free-tier projects pause after 7 days of inactivity. That's probably all this is.

### 2026-04-13 — Full Browser Beta Test (all tiers, mobile, dark mode)

First time doing a proper end-to-end browser test with the DB actually online. The Supabase instance was up this session, which meant I could see the real app behavior rather than a wall of 503s.

The biggest operational finding is a persistent 503 storm that fires intermittently on nearly every page navigation. The app fires roughly 12 concurrent API requests per page transition (contacts, pipeline-stages, travel/settings, action-types, shows, notifications, subscription, contact-activity, etc.). Under load these compete for the same Supabase connection pool slots. `api/travel/settings` was the most consistent victim -- it 503'd on a majority of page loads across the entire session even when everything else returned 200. This looks like `DB_POOL_MAX` configured too high for the Supavisor session-mode ceiling, or the travel/settings handler is notably slower than the others and always loses the race.

Most bugs in this session were data display bugs rather than crashes. The Workflow Dashboard booking cards show raw pipeline stage IDs (`new_lead_org_3BysT56dKaWrtP1lxsEGIBWW0Nb`) as badge text, while the right-side Progress Visualizer on the same page correctly resolves stage names from the same data. Same page, same data, different rendering outcomes. The left-panel component isn't doing the stage ID -> name lookup.

History views throughout the app (the /history page, booking detail History tabs, contact detail History tabs) show the internal Clerk user ID string (`user_308gdp08UksfPB8UYTVlofrlaXe@clerk.dev`) instead of the user's display name. This is a lookup gap -- the frontend never resolves Clerk user IDs to display names for audit trail entries.

The Calendar page has an intermittent error banner ("Calendar Error - Failed to load calendar events") that appears when `api/calendar/events` fails, which it sometimes does under pool pressure. On a clean uncongested load it renders correctly with bookings visible.

The contact detail infinite spinner is a genuinely bad UX experience: when `/api/contacts/:id` fails on first load, the page just spins forever. No timeout, no retry button, no error message. Navigating away and back usually resolves it but the user would have no idea to try that.

Route notes learned this session:

- `/tours` redirects to `/bookings?view=tours` (tours are a tab on the bookings page)
- `/beta-feedback` redirects to `/bugs` (the bug reporting page)
- `/audience/segments` redirects to `/contacts?tab=segments`
- Pipeline sub-pages (`/pipeline/automation`, `/pipeline/analytics`, `/pipeline/templates`) are real routes, not 404s
- The SOPs page has a "Create SOP using wizard" button -- a full wizard flow that I did not deep-test

Mobile at 375x812: the sidebar collapses correctly behind a hamburger menu. Bottom tab bar is present and the key tabs (Dashboard, Contacts, Pipeline, Calendar) are accessible. Contact detail and booking detail pages render without horizontal overflow. The pipeline kanban is a candidate for overflow at mobile width but I didn't see it because the pipeline was initially showing the 503-driven "No stages yet" empty state.

Dark mode spot-checked across 10 pages: mostly solid. Dashboard, Contacts, Pipeline, Bookings, Employees, Settings, Feedback, History, Financial all render without obvious unreadable text. The Workflow Dashboard was the only page with a potential dark mode issue -- the stage ID badges have a hardcoded color class that may not have a dark variant.

GIF evidence captured:

- `bug-contact-detail-infinite-spinner.gif` (1794KB) -- /contacts/6 spinner forever on 503
- `bug-workflow-dashboard-raw-stage-ids.gif` (448KB) -- raw stage IDs in booking cards
