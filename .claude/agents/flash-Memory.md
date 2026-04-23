# Memory -- Flash, Performance Optimizer, TheaterOS

Things worth remembering between sessions. Known hot paths, indexes I have added, query plans that surprised me, bundle wins, and optimization patterns that paid off. Reusable knowledge only — per-session detail lives in the journal.

---

## Known Hot Paths

- **Dashboard load** (`/api/dashboard/widgets/data`): 10 parallel queries via Promise.all. Rate-limited 30/min. Already optimized with Promise.all.
- **Analytics snapshot** (`/api/analytics` → `buildDashboardAnalytics`): 12 parallel queries via Promise.all. Already optimized.
- **Contact detail** (`/api/contacts/:id`): contactRepository.findById — 2 round-trips after optimization (1 guard + Promise.all for 5 parallel).
- **Organization detail** (`/api/organizations/:id`): getOrganization — still has 3 sequential awaits post-org-guard; contacts + bookings can be parallelized; bookings is unbounded SELECT \*.
- **Search** (`/api/search`): 5 parallel entity queries. Already optimized.
- **Bookings list** (`/api/bookings`): paginated, projected columns. Clean.
- **Ticket orders list** (`/api/ticket-orders`): paginated with Promise.all(count, rows). Clean.
- **Tours list** (`/api/tours`): GROUP BY for leg counts. Clean post P0.1 fix.

---

## Indexes Added

None yet — findings catalogued but not yet shipped. See Known Problem Areas.

---

## Query Plans Worth Remembering

- **Bookings org-filter pattern**: `WHERE org_id = $1 AND deleted_at IS NULL` hits `bookings_org_deleted_at_idx (orgId, deletedAt)`. Secondary filter on `organizationId` does a heap scan on the filtered set because there's no composite `(organizationId, orgId, deletedAt)` index.
- **getOrganization bookings fetch**: `WHERE organization_id = $id AND org_id = $orgId AND deleted_at IS NULL` — lands on `bookings_org_deleted_at_idx` but needs an `organization_id` prefix index for efficiency on large orgs.
- The `optimize-db.ts` startup script creates `idx_bookings_organization_id` (single-column, no orgId) at runtime. Drizzle schema has no composite for this pattern.

---

## React Render Wins

- **booking-workflow-navigator**: Changed from `useBookings()` (all bookings) to `useBooking(bookingId)` + `useContact(contactId)`. Single-entity fetches.
- **stage-progress-visualizer**: Changed to `useBookings({ limit: 200 })` — partial improvement only. Still loads booking rows for a count-per-stage widget.

---

## Bundle Wins

- **vite.config.ts manualChunks**: react-vendor, recharts, lucide-react, date-fns, tanstack, radix (dialog/dropdown/popover/select/tabs/tooltip), form (react-hook-form+zod), clerk, konva. Good coverage.
- **chunkSizeWarningLimit**: 700KB. Reasonable.

---

## Cache Entries Live in Production

None added by Flash yet.

---

## Patterns That Did Not Work

None yet — first session.

---

## Known Problem Areas (Not Yet Fixed)

### R1-1 — relationship-graph: 5 sequential DB queries (NEW, 2026-04-14)

**File:** `server/routes/relationships.ts:660-779`
**Baseline (estimated):** ~100-150ms open latency due to 5 sequential queries
**Diagnosis:** orgContacts (660), venueBookings (698), clientBookings (717), orgRentalsOut (736), orgRentalsIn (756) — all independent, sequential
**Fix plan:** `const [orgContacts, venueBookings, clientBookings, orgRentalsOut, orgRentalsIn] = await Promise.all([...all 5...])` then conditional relatedOrgs lookup (unchanged)
**Expected after:** ~60-100ms → ~20-30ms (saves 4 round-trip latencies)
**Priority:** P1 — self-fix

### R1-2 — useLegalAcceptanceStatus: missing staleTime (NEW, 2026-04-14)

**File:** `client/src/hooks/api/use-legal.ts:48-58`
**Diagnosis:** No staleTime (defaults 0). Hook wraps entire app — fires on every route navigation.
**Fix plan:** Add `staleTime: 60 * 60_000` (1 hour). refetchOnWindowFocus already false.
**Priority:** P2 — self-fix, 1 line

### R1-3 — useSpaces: missing staleTime (NEW, 2026-04-14)

**File:** `client/src/hooks/api/use-spaces.ts:101-122`
**Diagnosis:** No staleTime on useSpaces or useSpace. Fires on every Spaces tab open.
**Fix plan:** `staleTime: 5 * 60_000` on both hooks.
**Priority:** P3 — self-fix, 2 lines

### P2 Carry-Forwards (Jacobs handoffs, still open as of 2026-04-14)

- **template-generator**: `client/src/components/template-generator.tsx:53-56` — loads 4 collections (contacts/orgs/shows/bookings, limit:100 each) on dialog open. Root fix: search-on-select.
- **feedback-overview**: `client/src/pages/feedback-overview.tsx:183-190` — useBookings(200) + useContacts(200). Fix: enrich feedback server-side.
- **workflow-dashboard**: `client/src/pages/workflow-dashboard.tsx:73` — useBookings(100) for stage-count widget. Fix: dedicated stage-counts endpoint.
- **stage-progress-visualizer**: still loads booking rows for count-per-stage widget.

### OPEN — P2.5 — useOrganizations({ limit: 50 }) on travel page

**File:** `client/src/pages/travel.tsx:62`
**Diagnosis:** Loads 50 orgs to build a lookup map for the travel page
**Fix plan:** Replace with server-side search or fetch only the orgs referenced by the current travel bookings (likely <5)
**Priority:** P3

## Recently Verified Fixed (2026-04-14)

- **@hello-pangea/dnd**: Added to vite.config.ts manualChunks (line 169). Code-split from dashboard.
- **SOP list SELECT \***: sops.ts:65-90 now projects specific columns, excludes definition+content JSONB.
- **6 FK indexes**: notifications (3), org_transactions (3), org_contracts (2), rentals (1), emailMessageFolders (2), bookingParticipants — all confirmed present in schema.
- **SOP reorder N+1**: Fixed (Promise.all in transaction).
- **SOP apply serial inserts**: Fixed (batch insert).
- **getOrganization sequential+unbounded**: Fixed (Promise.all + SQL aggregate).
- **bookings org_organization_deleted composite index**: Present as `bookings_org_organization_deleted_idx`.
