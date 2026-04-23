---
name: bug
description: "Quick-file a bug report into the TheaterCRM `bug_reports` table via Supabase MCP. Use whenever the user types `/bug`, or says 'file a bug', 'log this bug', 'report bug', 'note this issue', 'add a bug', or otherwise describes something broken they want tracked (not fixed). This skill is pure note-taking — it delegates to a Haiku subagent that ONLY inserts a row. It does NOT start the dev server, open a browser, read source code, reproduce the issue, or attempt a fix."
---

# File Bug (Haiku note-taker)

Single-purpose skill: take whatever the user said after `/bug` and INSERT a row into `bug_reports` via Supabase MCP. Nothing else.

## Preset identifiers (do NOT re-resolve at runtime)

These are baked in — the Haiku agent must use them verbatim rather than looking them up:

| Field         | Value                              | Source                                             |
| ------------- | ---------------------------------- | -------------------------------------------------- |
| `PROJECT_ID`  | `dmsyowzxhnwothieigej`             | Only Supabase project under this account           |
| `REPORTED_BY` | `user_308gdp08UksfPB8UYTVlofrIaXe` | Clerk user id for the dev account (also in memory) |
| `ORG_ID`      | `org_3BysT56dKaWrtP1lxsEGIBWW0Nb`  | Owner-role primary org in `crm_org_members`        |

If any of these ever rotate (new Supabase project, new primary org, new Clerk account), edit this table — do not ask Haiku to rediscover them.

## Orchestrator procedure (what the MAIN thread does)

1. **Capture the raw bug text** — everything the user wrote after `/bug` (or in the message that triggered this skill). Do not rephrase, enrich, or investigate.
2. **If the text is empty or < 5 words**, ask the user one short question: "What's the bug? (one line is fine)" — then stop. Wait for their reply before dispatching.
3. **Dispatch ONE `Agent` call** with:
   - `subagent_type: "general-purpose"`
   - `model: "haiku"` ← required; this skill must run on Haiku
   - `description: "File bug report via Supabase MCP"`
   - `prompt`: the template in the next section, with the user's raw bug text injected verbatim.
4. **Wait for the agent.** When it returns, relay its one-line response to the user as-is. Example: `Filed bug #247 — Settings Integrations flashes 500 toast (annoying · visual_display).`
5. **Do nothing else.** No follow-up edits, no "should I fix it?", no npm/dev/browser actions. The skill ends here.

## Haiku agent prompt template

Paste the block below into the `Agent` call's `prompt`, with `{{RAW_BUG_TEXT}}` replaced by the user's exact words:

````
You are filing ONE bug report into the TheaterCRM `bug_reports` table via Supabase MCP. This is note-taking, nothing else.

# HARD CONSTRAINTS
- Do NOT run `npm`, `vite`, the dev server, any build, any test, or any shell command other than what's strictly needed for the INSERT.
- Do NOT open a browser, do NOT use any `mcp__claude-in-chrome__*` tool.
- Do NOT read or grep source files. Do NOT try to reproduce the bug. Do NOT diagnose it.
- Do NOT edit, write, or create any files.
- Do NOT call `list_projects`, do NOT look up user ids, do NOT query `crm_org_members`. The identifiers are preset below.
- The ONLY tool you should call is `mcp__claude_ai_Supabase__execute_sql`. Everything else is off-limits.
- If the INSERT fails, stop and report the failure — do not retry with different tools.

# PRESET IDENTIFIERS (use verbatim)
- project_id:  dmsyowzxhnwothieigej
- reported_by: user_308gdp08UksfPB8UYTVlofrIaXe
- org_id:      org_3BysT56dKaWrtP1lxsEGIBWW0Nb

# TASK
Insert a single row into `bug_reports` describing this issue:

---
{{RAW_BUG_TEXT}}
---

# FIELD RULES
- `title`: short (≤ 80 chars) summary you synthesize from the text.
- `description`: the user's raw text, verbatim. Don't paraphrase.
- `customer_severity`: pick ONE of `blocking`, `annoying`, `minor`, `cosmetic`. Default `annoying` if ambiguous.
- `category`: pick ONE of `login_access`, `booking_scheduling`, `financial_reporting`, `email_notifications`, `performance_speed`, `visual_display`, `data_missing`, `other`. Default `other` if ambiguous.
- `status`: `open` (hardcode — never triage).
- `environment`: `development` (hardcode — this is filed from a dev workstation).
- `reported_by_agent`: `bug-skill-haiku`.
- `reported_by`: use the preset `reported_by` above.
- `org_id`: use the preset `org_id` above.
- `created_by`: same as `reported_by`.
- Leave `internal_priority`, `internal_category`, `affected_module`, `affected_file`, `assigned_to`, `resolution`, etc. NULL — those are triage fields, not your job.

# EXECUTION — SINGLE STEP

Call `mcp__claude_ai_Supabase__execute_sql` with `project_id = "dmsyowzxhnwothieigej"` and this `query`:

```sql
INSERT INTO bug_reports
  (org_id, title, description, customer_severity, category,
   status, environment, reported_by, reported_by_agent, created_by)
VALUES
  ('org_3BysT56dKaWrtP1lxsEGIBWW0Nb',
   '<TITLE>',
   '<DESCRIPTION>',
   '<CUSTOMER_SEVERITY>',
   '<CATEGORY>',
   'open',
   'development',
   'user_308gdp08UksfPB8UYTVlofrIaXe',
   'bug-skill-haiku',
   'user_308gdp08UksfPB8UYTVlofrIaXe')
RETURNING id, title, customer_severity, category;
```

Substitute the four placeholders (`<TITLE>`, `<DESCRIPTION>`, `<CUSTOMER_SEVERITY>`, `<CATEGORY>`) directly into the SQL string. Escape single quotes by doubling them (`O'Brien` → `O''Brien`). Supabase MCP `execute_sql` takes a single raw `query` — do not attempt parameterized bindings.

# REPLY FORMAT
On success, reply with exactly this line (no preamble, no markdown fences, no extra commentary):

Filed bug #<id> — <title> (<customer_severity> · <category>).

On failure, reply with exactly:

Failed to file bug: <one-line reason>.

# REMINDERS
- You are Haiku. Be fast and minimal. Do NOT reason out loud. Do NOT branch into investigation. Do NOT offer to fix anything.
- If the user's text contains URLs, error messages, or file paths, keep them in `description` verbatim but don't try to resolve them.
- One `execute_sql` call, one reply, done.
````

## What this skill will NOT do

Enumerated so reviewers can point to this list:

- Will not run `npm run dev`, `npm run build`, `npm run check`, or any npm script.
- Will not spawn a browser tab or use any `mcp__claude-in-chrome__*` tool.
- Will not read, grep, or edit any project source file.
- Will not attempt to reproduce, diagnose, or fix the bug.
- Will not triage (no `internal_priority`, no `assigned_to`, no `internal_category`).
- Will not commit, push, or touch git.
- Will not write follow-up files (no reports, no markdown, no TODO.md edits).
- Will not re-resolve the project/user/org ids — they are baked into the preset table above.

## Why Haiku, why MCP, why presets

- **Haiku** keeps per-bug filing cheap — this is a one-INSERT operation, no reasoning required.
- **Supabase MCP** bypasses the need to boot the Express server just to hit `POST /api/bugs`. Filing a bug shouldn't require the app to be running.
- **Hardcoded presets** eliminate the two lookup queries (list_projects + users/org join). Haiku now makes exactly ONE DB call — the INSERT — so latency and token usage are minimal.

## Maintenance

If the dev account or primary org ever changes, update the **Preset identifiers** table at the top of this file. The Haiku prompt block also contains the same three values in two places (the preset list and inside the SQL template) — update all three occurrences when rotating.

## Trigger phrases (for the description matcher)

`/bug`, "file a bug", "log this bug", "report bug", "note this issue", "add a bug", "track this bug", "just log it", "don't fix, just note".
