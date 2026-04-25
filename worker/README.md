# Athens Atlas Worker

Cloudflare Worker that powers the in-app "Open PR" button in the Atlas editor.

`POST /api/propose` accepts the editor's draft export payload, commits it to the
atlas repo under `proposals/drafts/`, and opens a GitHub Pull Request for review.

## Architecture

- Auth: GitHub App (App ID 3497714), RS256 JWT signed with `jose` (Workers-compatible).
  Installation tokens are cached in `caches.default` for 55 minutes.
- No database, no KV, no Durable Objects. Pure HTTP edge function.

---

## Setup

### 1. Install dependencies

```bash
cd worker
npm install
```

### 2. Populate local secrets

Copy `.dev.vars.example` to `.dev.vars` and fill in real values:

```bash
cp .dev.vars.example .dev.vars
```

The values come from `GITHUB APP CREDENTIALS/` at the repo root (gitignored):

| Variable | Source |
|---|---|
| `GITHUB_APP_ID` | `3497714` (fixed) |
| `GITHUB_APP_PRIVATE_KEY` | PEM contents from `GITHUB APP CREDENTIALS/*.pem` |
| `GITHUB_APP_INSTALLATION_ID` | See below |
| `ATLAS_REPO` | `panlam85/athens_map` |
| `ATLAS_ORIGIN` | `http://localhost:5173` for local dev; your GitHub Pages URL for prod |

### Finding the Installation ID

1. Go to <https://github.com/settings/installations>
2. Click **Configure** next to the `athens-atlas-worker` app on `panlam85/athens_map`
3. The URL becomes `.../installations/<NUMBER>` — that number is `GITHUB_APP_INSTALLATION_ID`

### 3. Run local dev server

```bash
npm run dev
# wrangler dev starts on http://localhost:8787
```

The app (`cd app && npm run dev`) runs on port 5173, which is pre-approved in the CORS allowlist.

---

## Running tests

```bash
npm test
```

Tests cover slug generation, timestamp formats, feature count cap, and CORS allowlist.
They do not hit GitHub.

---

## Typecheck

```bash
npm run typecheck
```

---

## Deploy

**Panlam85 deploys manually:**

```bash
# Set secrets first (one-time, then stored in Cloudflare)
wrangler secret put GITHUB_APP_PRIVATE_KEY   # paste PEM contents
wrangler secret put GITHUB_APP_INSTALLATION_ID
wrangler secret put ATLAS_REPO

# Deploy
npm run deploy
```

After deploying, set the atlas client env var:

```
# In app/.env or Cloudflare Pages env settings:
VITE_PROPOSE_ENDPOINT=https://athens-atlas-worker.<your-subdomain>.workers.dev
```

---

## Secrets summary

| Secret | Where to get it | Never commit |
|---|---|---|
| `GITHUB_APP_ID` | Fixed: `3497714` | — |
| `GITHUB_APP_PRIVATE_KEY` | `GITHUB APP CREDENTIALS/*.pem` | Yes |
| `GITHUB_APP_INSTALLATION_ID` | GitHub settings URL | Yes |
| `ATLAS_REPO` | `panlam85/athens_map` | No (not secret) |
| `ATLAS_ORIGIN` | Your deployed atlas URL | No (not secret) |

---

## Phase 3.0 vs 3.1

**Phase 3.0 (current):** The GitHub App acts as the commit author. Commits show
`<author> via Atlas Editor <editor@dipylon-atlas.local>`. GitHub will show these
as unverified/unknown contributor — expected, not a bug. The per-editor author
name comes from the `atlas_author_v1` localStorage key.

**Phase 3.1 (deferred):** Per-scholar OAuth flow. Each editor authenticates with
their own GitHub account; the PR author and commit author are their actual GitHub
identity. Requires adding OAuth to the editor UI and a token-exchange endpoint in
this Worker.
