# In-App Editing — Architectural Decisions

**Author:** JonJon · **Date:** 2026-04-24 · **For:** Jacobs (implementation)
**Inputs:** `BUILD_GUIDE.md`, `.claude/designs/attica-expansion-decisions-2026-04-24.md`, `.claude/designs/research-ingest-plan-2026-04-24.md`, `data/schema/{feature,relation,stub}.schema.json`, `app/src/map/{MapView,layers}.tsx`.

Framing: this atlas is scholarly, not Waze. Authorship, citations, and review matter more than friction-free clicking. Every decision below favors *capture cheaply, commit rigorously*.

---

## Decision 1 — Phase 1 edit scope: **(a) Add point + (f) Edit properties only**

Ship the minimum that unblocks the Goette-figure workflow the user actually asked for. Click-to-add a point, fill the feature form (name, kind, confidence, evidence_level, source_ids, notes, region, part_of), save to draft layer. Edit-properties on any draft or canonical feature, but edits to canonical features become *override drafts* — they never mutate the underlying GeoJSON in memory.

Deferred with explicit labels:
- **(b) Move point** — Phase 4. Drag-move silently rewrites authored geometry with no diff footprint; high risk for a scholarly atlas.
- **(c) Polyline / (d) Polygon** — Phase 4 (walls/roads/terrain authoring).
- **(e) Delete** — Phase 4, and only as "propose removal" (soft flag `proposed_delete: true`), never a destructive button.
- **(g) Relation proposal** — Phase 4 (separate relations editor, mirrors `relation.schema.json`).

**Patch pointer:** new `app/src/edit/` folder; `EditToolbar.tsx`, `FeatureForm.tsx`, `useEditStore.ts`.

---

## Decision 2 — Persistence: **Option D (hybrid), but Phase 1 is A-only**

Phase 1 = localStorage draft + "Download proposal" button. Phase 3 = add GitHub App PR path for authenticated users. **Do not build Option B** (Supabase/CMS backend) — for 1–5 contributors it's infra debt the atlas doesn't need, and it breaks the static-site story.

Precedent: Observable / Datasette "export-and-PR," not OSM iD (which serves thousands of editors).

**Export contract** (blocks Phase 1 without it): one combined file per session, `proposals/drafts/YYYY-MM-DD-HHmm-<author-slug>.geojson`, FeatureCollection where each feature carries a `target_layer` property (`settlements` | `sanctuaries` | `culture` | `defense` | `infrastructure` | `funerary` | `hydrology` | `battlefields`). Jacobs' ingest script splits by `target_layer` and appends to the matching `data/layers/*.geojson`, then deletes `target_layer` from the committed features. One file to review per session.

localStorage key: `atlas_drafts_v1`. Shape: `{ author: string, sessionStartedAt: ISO8601, features: AtlasFeature[] }`.

---

## Decision 3 — Raster overlay: **Phase 1 = side-by-side PDF panel; Phase 2 = Option C (4-corner + 2-point affine)**

The user said "point by point from a PDF." That does **not** require a georeferenced overlay — it requires the PDF visible next to the map while they click coordinates. Phase 1 ships this week with zero warp code:

- **Phase 1: split pane.** Right-hand drawer hosts a pdf.js viewer (or plain `<img>` for PNG/JPG). User picks a landmark on the PDF, spots the corresponding point on the map, clicks "Add point" on the map. No georeferencing math. Solves Goette Fig 2 today.
- **Phase 2: Option C.** User uploads image + types 4 corner lat/lons (or picks 2 control points on both image and map for an affine transform). Rendered as a MapLibre `image` source with opacity slider.
- **Option A (in-browser warp)** is a rabbit hole — deferred indefinitely.
- **Option B (GeoTIFF-only)** defeats "in-app." Rejected.

**Patch pointer:** `app/src/edit/ReferencePanel.tsx` (Phase 1); `app/src/edit/RasterOverlay.tsx` (Phase 2).

---

## Decision 4 — UI + state: **Floating toolbar, extend Zustand, no undo Phase 1**

- Floating toolbar, top-right, below layer toggles. Buttons: `Edit off` (default) | `Add point` | `Edit properties`. Keyboard: `E` toggles edit mode, `Esc` cancels current tool.
- Extend existing Zustand store with an `editMode` slice: `{ mode: 'off' | 'add' | 'edit', activeDraftId: string | null, drafts: AtlasFeature[], author: string }`.
- Author name captured once on first edit via a modal, persisted to localStorage `atlas_author_v1`. No auth Phase 1.
- **No undo/redo Phase 1.** The draft log is append-only + each entry has `draft_created_at` — that is the audit trail. Matches the atlas ethos better than a transient undo stack.
- Drafts render as a distinct ninth source/layer (`drafts` — dashed ring + bright magenta `#d946ef`) so they are visually unmistakable vs canonical features.

---

## Decision 5 — Validation: **Ship Ajv in the client (C), save is free, export is strict**

- **C is the enabling tech** — bundle the same `feature.schema.json` Ajv validator the build uses, in the client.
- **Save to draft is permissive**: anything with a geometry + name saves. This keeps capture cheap mid-session.
- **Export button is strict**: runs Ajv over every draft; if any fail, the button is disabled and the form panel highlights the offending drafts with the Ajv error path. User must fix or delete before the `.geojson` emits.
- `confidence: "working"` features are allowed to export with empty `source_ids` (existing schema rule). That's the intentional relief valve for mid-research captures.

---

## Decision 6 — Sequencing: **Editor branch opens now; editor PR blocks on Round 5 + Theocharaki merge**

Editor code only *reads* `data/layers/*.geojson` at runtime; export is manual and never writes them. So the editor branch (`feat/in-app-editing`) develops in parallel with Pafsa Round 5 (canonicalization, stub expansion, primary-source bulk reg) and Theocharaki PDF extraction (wall vertex upgrade).

**Merge order:**
1. Round 5 lands on main (canonical source IDs, expanded stubs).
2. Theocharaki coords land on main (walls.geojson → defense.geojson vertices).
3. Editor Phase 1 PR lands — schema dropdowns and source_id autocomplete now reflect the post-canonicalization register.
4. Phase 2 (raster overlay) — independent PR, any time after #3.
5. Phase 3 (GitHub App auth + PR) — requires #3.
6. Phase 4 (move/delete/lines/polygons/relations) — requires #3.

Rationale: if editor merges first, every draft emitted mid-migration embeds stale `source_ids` and the ingest script has to rewrite them. Serializing this one step avoids that.

---

## Phased punch list for Jacobs

### Phase 1 — Shippable (week of 2026-04-27, blocks on Round 5 + Theocharaki)
- [ ] `app/src/edit/useEditStore.ts` — Zustand slice, localStorage persistence (`atlas_drafts_v1`, `atlas_author_v1`).
- [ ] `app/src/edit/EditToolbar.tsx` — floating toolbar, 3 modes, keyboard shortcuts.
- [ ] `app/src/edit/FeatureForm.tsx` — form bound to `feature.schema.json`; source_id autocomplete from `source_register.csv`; kind/confidence/evidence_level/region as selects; `target_layer` required select.
- [ ] `app/src/edit/ReferencePanel.tsx` — right-hand drawer, pdf.js viewer + image viewer, opacity slider on the panel (not the map), resizable.
- [ ] `app/src/edit/validateDraft.ts` — Ajv instance reusing `data/schema/feature.schema.json`.
- [ ] `app/src/edit/exportDrafts.ts` — validates → emits `proposals/drafts/YYYY-MM-DD-HHmm-<author-slug>.geojson` via `Blob` + download.
- [ ] `app/src/map/layers.ts` — add `drafts` source + layer (magenta, dashed ring).
- [ ] `app/src/map/MapView.tsx` — add-mode click handler → `useEditStore.addDraftPoint(lngLat)`.
- [ ] `data/scripts/ingest-drafts.mjs` — CLI: reads a `proposals/drafts/*.geojson`, splits by `target_layer`, appends to `data/layers/*.geojson`, strips `target_layer`, runs schema validation.

### Phase 2 — Raster overlay
- [ ] `app/src/edit/RasterOverlay.tsx` — upload image, 4-corner coord input OR 2-point affine picker, MapLibre `image` source, opacity slider, toggle.
- [ ] Persist the last-used overlay to localStorage for session continuity.
- [ ] Pre-render PDF page → PNG via pdf.js `getViewport` + `canvas` for overlay mode (separate from Phase 1's side-by-side mode).

### Phase 3 — Auth + GitHub PR
- [ ] Cloudflare Worker + GitHub App (installable on the atlas repo).
- [ ] Worker endpoint: `POST /api/propose` — accepts the draft geojson, opens a branch `drafts/<author>/<timestamp>`, runs the ingest script, opens a PR, returns PR URL.
- [ ] Client: "Open PR" button alongside "Download proposal"; appears only when authenticated.

### Phase 4 — Geometry + relations editing
- [ ] Move point (drag) — with a mandatory "Reason for relocation" note field and a visible `geometry_changed_from: [lng, lat]` in the draft.
- [ ] Polyline editor (walls, roads, hydrology).
- [ ] Polygon editor (terrain, battlefields, confidence_zones).
- [ ] Soft-delete proposal (`proposed_delete: true`).
- [ ] Relations editor — form for `relation.schema.json` (subject/predicate/object), with feature-picker autocomplete against current layers.

---

## Data-model additions

**None to `feature.schema.json` for Phase 1.** Draft-only fields (`draft: true`, `draft_created_at`, `draft_author`, `target_layer`) are runtime-only; the ingest script strips them before writing to `data/layers/`.

For Phase 4, add an optional `geometry_history[]` to `feature.schema.json` to preserve prior coordinates when a move edit lands — required if we ever support drag-move. Spec that in the Phase 4 design doc, not now.

— JonJon

---

## Phase 3 deployment (added 2026-04-24 by Jacobs)

### Worker location

`worker/` at the repo root — a sibling project to `app/`. TypeScript + Cloudflare Workers. JWT signing via `jose` (Workers-compatible; `@octokit/auth-app` is Node-only and was rejected).

### The 4 secrets to populate

Before deploying (or running `wrangler dev`), populate these. Real values are in `GITHUB APP CREDENTIALS/` at the repo root (gitignored).

| Secret name | Description |
|---|---|
| `GITHUB_APP_ID` | `3497714` (the registered GitHub App) |
| `GITHUB_APP_PRIVATE_KEY` | Full PEM contents of the private key |
| `GITHUB_APP_INSTALLATION_ID` | Numeric installation ID — see below |
| `ATLAS_REPO` | `panlam85/athens_map` |

**Finding the Installation ID:** go to <https://github.com/settings/installations>, click Configure next to the app installation on `panlam85/athens_map`. The URL becomes `.../installations/<NUMBER>`. That number is `GITHUB_APP_INSTALLATION_ID`.

### Local dev

```bash
cd worker
cp .dev.vars.example .dev.vars   # fill in real values
npm install
npm run dev                       # starts on http://localhost:8787
```

Do NOT run `wrangler dev` if it prompts for Cloudflare login — use `npm run typecheck && npm test` to verify correctness without deploying.

### Deploy command

```bash
cd worker
wrangler secret put GITHUB_APP_PRIVATE_KEY        # paste PEM
wrangler secret put GITHUB_APP_INSTALLATION_ID    # paste number
wrangler secret put ATLAS_REPO                    # panlam85/athens_map
npm run deploy
```

### Client env var to set on the deployed atlas

After deploying the Worker, set `VITE_PROPOSE_ENDPOINT` in Cloudflare Pages (or your hosting env):

```
VITE_PROPOSE_ENDPOINT=https://athens-atlas-worker.<subdomain>.workers.dev
```

The "Open PR" button in the editor is gated on this variable — it is invisible when unset.

### Phase 3.0 vs 3.1 split

**Phase 3.0 (shipped):** The GitHub App acts as the commit author. Commits appear as
`<editor-handle> via Atlas Editor <editor@dipylon-atlas.local>`. GitHub marks these commits as
unverified/unknown contributor — expected trade-off. Per-editor identity is captured only by
the author string in the commit message and PR title.

**Phase 3.1 (deferred):** Per-scholar OAuth. Each editor authenticates with their own GitHub
account; the PR and commit author become their real GitHub identity. Requires adding an OAuth
flow to the editor UI and a token-exchange endpoint in the Worker. Out of scope for 3.0.
