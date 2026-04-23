---
name: api-audit
description: "Systematic API endpoint audit for TheaterOS. Curls all registered API routes, checks for 500s, slow responses, missing routes, SQL leaks in error bodies, CSRF issues, and health check degradation behavior. Produces an HTML report in .claude/audits/ and appends actionable bugs to TODO.md. Use this skill when the user says 'api audit', 'endpoint sweep', 'curl all routes', 'api health check', 'check all endpoints', or 'test all APIs'."
---

# API Endpoint Audit

This skill performs a systematic curl-based sweep of all registered TheaterOS API endpoints, checking for runtime errors, information leaks, auth enforcement, and resilience behavior under degraded conditions (e.g., DB outage).

## When to Use

- After infrastructure changes (DB provider switch, new middleware, CORS changes)
- Before production deployments to verify all endpoints respond correctly
- After adding new route files to verify registration
- When debugging "everything is broken" reports
- Periodic health checks (weekly recommended)

## Parameters

- `BASE_URL` (optional, default: `http://localhost:3000`) — the server URL to test against
- `OUTPUT_DIR` (optional, default: `.claude/audits/`) — where to write the HTML report

## Prerequisites

- The dev server must be running (`npm run dev` or `npm run start`)
- `curl` must be available on the system
- No authentication tokens are needed — the audit tests both public and auth-gated endpoints

## Audit Process

### Restart-Tolerant curl Helper (USE FOR ALL PHASES)

Dev environments with `tsx watch` restart the server whenever any `.ts` file
changes. If parallel agents are editing source files during the audit, the
server will cycle through brief (~2-5s) windows where port 3000 has no listener
and curl returns HTTP code `000`. This produces false negatives that look like
the server crashed, when in reality it's just restarting.

Define this shell helper at the start of every audit session and use it
instead of raw `curl` for all endpoint tests. It retries up to 5 times with
1-second backoff whenever it encounters HTTP 000 (connection refused).

```bash
# Restart-tolerant curl — retries on ECONNREFUSED (HTTP 000) up to 5 times.
# Returns the final HTTP code + time in the usual curl format. Always use this
# helper instead of raw curl so a brief tsx watch restart window doesn't
# produce a false "server crashed" result.
#
# Usage: curl_safe <URL> [extra curl args...]
# Example: curl_safe "$BASE_URL/api/health" -X GET -H "Accept: application/json"
curl_safe() {
  local url="$1"
  shift
  for attempt in 1 2 3 4 5; do
    local resp
    resp=$(curl -s -m 10 -w "\n__CODE__%{http_code}__TIME__%{time_total}" "$url" "$@" 2>/dev/null)
    local code
    code=$(echo "$resp" | grep -o '__CODE__[0-9]*' | sed 's/__CODE__//')
    if [ "$code" != "000" ] && [ -n "$code" ]; then
      # Strip the trailing sentinel line and return the body + status
      echo "$resp" | sed 's/__CODE__.*$//'
      echo "$resp" | grep -o '__CODE__.*$' | sed 's/__CODE__/HTTP /; s/__TIME__/ in /; s/$/s/'
      return 0
    fi
    # Connection refused — server is probably restarting. Wait and retry.
    if [ "$attempt" -lt 5 ]; then
      sleep 1
    fi
  done
  echo "HTTP 000 in 0s  (unreachable after 5 attempts — server may be crashed or not started)"
  return 1
}
```

**When to use this helper vs plain curl:**

- Use `curl_safe` for **every endpoint test** in a dev environment where the
  server auto-restarts (tsx watch, nodemon, vite-node). This is the default.
- Use raw `curl` only in production audits where the server is not expected
  to restart mid-audit — in that case, HTTP 000 really does mean "crashed"
  and retrying would mask a real problem.
- When `curl_safe` returns 000 after 5 attempts, the server is genuinely
  unreachable. Check `pgrep -fl 'tsx.*server/index.ts'` and `lsof -i :3000`
  to diagnose.

### Phase 0: Stale Process Preflight (MANDATORY — run FIRST)

Before testing any endpoint, verify the running server process actually contains
the code you think it does. Skipping this step has historically caused entire
audit cycles to chase phantom bugs that were already fixed on disk.

```bash
# Query the version/freshness probe (using curl_safe from the helper above)
STALE_CHECK=$(curl_safe "$BASE_URL/api/health/version")
# Strip the trailing status line before parsing JSON
echo "$STALE_CHECK" | sed '$d' | python3 -m json.tool
```

**Check the response for:**

- `stale: true` — **STOP. ABORT THE AUDIT.** One or more source files have been
  modified after the server process started. Any code-level bugs you find may
  already be fixed on disk but not running in memory. Tell the user:
  > "The dev server is stale — `server/utils/error-handler.ts` was modified
  > after process start. Restart with `pkill -f 'tsx.*server/index.ts' && npm run dev`
  > and re-run the audit."
- `stale: false` — safe to proceed with Phase 1

**Cross-check manually if /api/health/version is unavailable** (older server build):

```bash
# Compare server process start time against critical file mtimes
PROC_START=$(ps -o lstart= -p $(pgrep -f 'tsx.*server/index.ts' | head -1) 2>/dev/null)
echo "Server process started: $PROC_START"
ls -la --time-style=full-iso server/utils/error-handler.ts server/health-check.ts server/db.ts server/connection-manager.ts 2>/dev/null || \
  stat -f "%Sm %N" server/utils/error-handler.ts server/health-check.ts server/db.ts server/connection-manager.ts
# If any file mtime is AFTER process start → STALE → restart required
```

### Phase 1: Infrastructure Endpoints

Test these first — they indicate overall system health:

```bash
# Liveness probe (should always be 200)
curl -s -o /dev/null -w "%{http_code} %{time_total}s" $BASE_URL/healthz

# Readiness probe (200 = ready, 503 = initializing or degraded)
curl -s -o /dev/null -w "%{http_code} %{time_total}s" $BASE_URL/readyz

# Health check with DB status (should be 200 with database: connected)
curl -s -w "\n%{http_code} %{time_total}s" $BASE_URL/api/health
```

**Check for:**

- `/healthz` must always return 200 (liveness)
- `/readyz` should return 200 after startup (even if DB is down — degraded mode)
- `/api/health` should respond in under 500ms even during DB outage
- No raw SQL or parameter values in any error response body

### Phase 2: Public Endpoints (No Auth)

These are customer-facing — failures here directly impact revenue:

```bash
# Storefront
curl -s -w "\n%{http_code} %{time_total}s" "$BASE_URL/api/public/org/test-org"
curl -s -w "\n%{http_code} %{time_total}s" "$BASE_URL/api/public/org/test-org/events"
curl -s -w "\n%{http_code} %{time_total}s" "$BASE_URL/api/public/events/test-event"
curl -s -w "\n%{http_code} %{time_total}s" "$BASE_URL/api/public/events/test-event/seats"
curl -s -w "\n%{http_code} %{time_total}s" "$BASE_URL/api/public/season-packages/test-package"

# Order lookup (requires params)
curl -s -w "\n%{http_code} %{time_total}s" "$BASE_URL/api/public/orders/TEST-001?email=test@test.com&eventSlug=test"

# Widget
curl -s -w "\n%{http_code} %{time_total}s" "$BASE_URL/api/widget/test-token"

# CSRF check: POST without Origin header (should NOT be blocked by CSRF)
curl -s -w "\n%{http_code} %{time_total}s" -X POST -H "Content-Type: application/json" -d '{"code":"TEST"}' "$BASE_URL/api/public/promo-codes/validate"

# CSRF check: Widget POST without Origin header
curl -s -w "\n%{http_code} %{time_total}s" -X POST -H "Content-Type: application/json" -d '{}' "$BASE_URL/api/widget/test-token/checkout"
```

**Check for:**

- No 500s should contain raw SQL query text or parameter values
- POST requests to public/widget endpoints should NOT return 403 CSRF errors
- Response times under 1 second (even during DB outage)
- 404 or 400 for invalid slugs/tokens (not 500)

### Phase 3: Authenticated Endpoints (Expect 401)

All of these should return 401 when called without auth. A 500 or 200 is a bug:

```bash
# Core CRM
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/contacts"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/contacts/search?q=test"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/organizations"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/bookings"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/shows"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/calendar/events"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/pipeline-stages"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/employees"

# Ticketing
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/ticket-events"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/ticket-orders"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/venue-layouts"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/season-packages"

# Financial
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/budgets"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/fundraising/campaigns"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/fundraising/donations"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/fundraising/pledges"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/fundraising/funds"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/fundraising/grants"

# Operations
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/tours"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/travel/settings"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/rentals"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/schedules"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/sops"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/performances"

# Communication
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/notifications"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/email/templates"

# Analytics
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/analytics"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/analytics/stats"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/analytics/performance"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/analytics/cashflow"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/analytics/revenue-by-show"

# Settings & Admin
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/settings"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/audit/logs"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/monitoring/status"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/subscription"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/ai/usage/summary"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/onboarding/progress"

# Other
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/search?q=test"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/todos"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/actions"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/seasons"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/segments"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/booking-templates"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/pricing-policies"
curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/integrations"
```

**Check for:**

- Every endpoint must return 401 (auth enforced)
- 404 means the route doesn't exist — cross-reference with CODEBASE_MAP.md
- 500 means the route crashes before auth check — critical bug

### Phase 4: Error Body Inspection

For any endpoint that returns 500, capture the full response body and check for SQL leaks:

```bash
# Pattern: check if error body contains SQL indicators
RESPONSE=$(curl -s "$BASE_URL/api/public/org/test-org")
echo "$RESPONSE" | grep -iE "(SELECT|INSERT|UPDATE|DELETE|FROM|WHERE|JOIN|params:|query:)" && echo "SQL LEAK DETECTED"
```

**SQL leak indicators to grep for in error bodies:**

- `SELECT`, `INSERT`, `UPDATE`, `DELETE` (SQL keywords)
- `FROM "table_name"` (Drizzle-style quoted identifiers)
- `params:` or `parameters:` (query parameter values)
- `$1`, `$2` (PostgreSQL parameter placeholders)
- Column names like `org_id`, `deleted_at`, `created_by`

### Phase 5: Response Time Analysis

For health check and public endpoints, flag any response over 1 second:

```bash
TIME=$(curl -s -o /dev/null -w "%{time_total}" "$BASE_URL/api/health")
echo "Health check: ${TIME}s"
# Flag if > 0.5 seconds
```

**Thresholds:**

- Health check: must respond in < 500ms
- Public endpoints: should respond in < 1s (even during DB outage with circuit breaker)
- Auth endpoints: should return 401 in < 50ms

## Report Generation

Generate an HTML report with:

1. **Executive summary** — counts by severity (P0/P1/P2/P3), total endpoints tested, pass rate
2. **Infrastructure table** — healthz, readyz, /api/health results
3. **Public endpoints table** — status code, response time, SQL leak check, CSRF check
4. **Authenticated endpoints table** — status code (expect 401), any anomalies
5. **Findings by severity** — detailed bug descriptions with file paths and fix instructions
6. **Recommendations** — prioritized fix list

Save to: `.claude/audits/api-audit-YYYY-MM-DD.html`

## Post-Audit Actions

1. Append any new bugs to `TODO.md` under `## API Audit Bugs (YYYY-MM-DD)`
2. Include the infrastructure context (is DB reachable? which provider?)
3. Cross-reference against CODEBASE_MAP.md for route naming accuracy
4. Flag any endpoints that were added since the last audit but not in the skill's endpoint list

## Route Name Reference

Use these actual API paths (not frontend page names):

| Module            | Actual API Path                                                                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Contacts          | `/api/contacts`, `/api/contacts/search`                                                                                             |
| Organizations     | `/api/organizations`                                                                                                                |
| Bookings          | `/api/bookings`                                                                                                                     |
| Shows             | `/api/shows`                                                                                                                        |
| Calendar          | `/api/calendar/events`                                                                                                              |
| Pipeline          | `/api/pipeline-stages`                                                                                                              |
| Ticketing Events  | `/api/ticket-events`                                                                                                                |
| Ticketing Orders  | `/api/ticket-orders`                                                                                                                |
| Venue Layouts     | `/api/venue-layouts`                                                                                                                |
| Season Packages   | `/api/season-packages`                                                                                                              |
| Fundraising       | `/api/fundraising/{campaigns,donations,pledges,funds,grants}`                                                                       |
| Analytics         | `/api/analytics`, `/api/analytics/stats`, `/api/analytics/performance`, `/api/analytics/cashflow`, `/api/analytics/revenue-by-show` |
| Tours             | `/api/tours`                                                                                                                        |
| Travel            | `/api/travel/settings`                                                                                                              |
| Rentals           | `/api/rentals`                                                                                                                      |
| Schedules         | `/api/schedules`                                                                                                                    |
| SOPs              | `/api/sops`                                                                                                                         |
| Performances      | `/api/performances`                                                                                                                 |
| Notifications     | `/api/notifications`                                                                                                                |
| Email             | `/api/email/templates`                                                                                                              |
| Settings          | `/api/settings`                                                                                                                     |
| Audit Log         | `/api/audit/logs`                                                                                                                   |
| Monitoring        | `/api/monitoring/status`                                                                                                            |
| Subscription      | `/api/subscription`                                                                                                                 |
| AI Usage          | `/api/ai/usage/summary`                                                                                                             |
| Onboarding        | `/api/onboarding/progress`                                                                                                          |
| Todos             | `/api/todos`                                                                                                                        |
| Actions           | `/api/actions`                                                                                                                      |
| Search            | `/api/search`                                                                                                                       |
| Seasons           | `/api/seasons`                                                                                                                      |
| Segments          | `/api/segments`                                                                                                                     |
| Booking Templates | `/api/booking-templates`                                                                                                            |
| Pricing Policies  | `/api/pricing-policies`                                                                                                             |
| Integrations      | `/api/integrations`                                                                                                                 |
| Public Storefront | `/api/public/org/:slug`, `/api/public/org/:slug/events`                                                                             |
| Public Events     | `/api/public/events/:slug`, `/api/public/events/:slug/seats`                                                                        |
| Public Orders     | `/api/public/orders/:orderNumber`                                                                                                   |
| Public Packages   | `/api/public/season-packages/:slug`                                                                                                 |
| Widget            | `/api/widget/:token`, `/api/widget/:token/checkout`, `/api/widget/:token/confirmation`                                              |
| Promo Codes       | `/api/public/promo-codes/validate`                                                                                                  |
| Health            | `/healthz`, `/readyz`, `/api/health`, `/api/health/version`                                                                         |

## Maintenance

When new routes are added to `server/routes.ts`, update the endpoint list in this skill file. Check the CODEBASE_MAP.md route section for the latest additions.
