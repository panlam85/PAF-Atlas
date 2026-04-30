# CODEBASE_MAP.md

Quick cave map for agents working in `/Users/tiktaknto/athens_map`.

## What This Repo Is

Periklean Athens Interactive Atlas: a scholarly web atlas for ancient Athens/Attica with evidence-backed GeoJSON layers, a React MapLibre editor, a Cloudflare Worker PR backend, and a Cesium 3D renderer prototype.

## Top-Level Map

| Path | Purpose | Agent Notes |
|---|---|---|
| `AGENTS.md` | Agent rules for this repo | Follow voice and workflow here first. |
| `README.md` | Project overview and quick start | Good first read for app/data basics. |
| `BUILD_GUIDE.md` | Original implementation handoff | Useful context, but some details are older than current schema/app state. |
| `CLAUDE.md` | Claude-specific repo guidance | Useful context, but may be stale; prefer AGENTS/CODEBASE_MAP/current schemas/package scripts on drift. |
| `SCHEMA.md` | Canonical data contract | Use for feature/source/reconstruction semantics. Check `data/schema/` for enforced shape. |
| `CHANGELOG.md` | Schema/data change history | Update when user asks for release/history work. |
| `TODO.md` | Project task notes | Treat as planning context, not executable truth. |
| `data/` | Canonical atlas data and schemas | Source of truth. Do not replace with `app/public/data/`. |
| `app/` | Vite React MapLibre atlas/editor | Main user-facing 2D app. |
| `worker/` | Cloudflare Worker proposal backend | Handles editor draft submission to GitHub PRs. |
| `renderer-3d/` | Cesium 3D renderer prototype | Separate app for 3D public experience. |
| `.claude/` | Local agent memory, agents, designs, and related context | Read only if task needs agent/design history. |
| `GITHUB APP CREDENTIALS/` | GitHub App private credential area | Secret material. Do not commit or touch unless user asks. |
| `RESEARCH/` | Source packs, PDFs, unpacked research data | Use for scholarship context; many files are large. |
| `proposals/` | Draft audits, migrations, research proposals | Mostly planning and candidate changes. |
| `archive/` | Superseded assets and legacy packages | Do not revive unless asked. |
| `3D models/` | OBJ/MTL/texture model assets | Paths contain spaces; quote paths in shell. |
| `SCREENSHOTS /` | Screenshot references | Directory name includes a trailing space before slash in listings. |

## Main App: `app/`

Stack: Vite, React 18, TypeScript, MapLibre GL, Zustand, AJV, PapaParse.

Important files:

| Path | Purpose |
|---|---|
| `app/package.json` | Scripts and dependencies. |
| `app/vite.config.ts` | Vite config. |
| `app/src/main.tsx` | React entry. |
| `app/src/App.tsx` | Main app state, data loading, editor orchestration. |
| `app/src/map/MapView.tsx` | MapLibre map component and feature interaction. |
| `app/src/map/layers.ts` | MapLibre sources/layers, styling, opacity by confidence. |
| `app/src/map/style.ts` | Basemap style. |
| `app/src/map/camera.ts` | Guided tour camera helpers. |
| `app/src/data/loadLayers.ts` | Public data layer file map and loader. |
| `app/src/data/sourceRegister.ts` | CSV source register parser. |
| `app/src/data/loadRelations.ts` | Relations/stubs loaders. |
| `app/src/data/loadNarrativeEntities.ts` | Narrative entity loader. |
| `app/src/data/types.ts` | Shared app data types. |
| `app/src/ui/` | Feature panels, citation links, layer toggles, legend, tour controls, stubs panel. |
| `app/src/edit/` | Draft editor, geometry tools, raster georef overlays, relations editor, export/propose flow. |
| `app/src/edit/useEditStore.ts` | Zustand edit-state store. |
| `app/src/styles/global.css` | Global app styling. |
| `app/public/data/` | Copied artifact consumed by browser. Do not edit as canonical data; stale files can remain here. |
| `app/scripts/copy-data.ts` | Copies canonical `data/` files into `app/public/data/`. |
| `app/scripts/validate-data.ts` | Validates sources, features, source ID FKs, component rules, and warns on unresolved `part_of` refs. |
| `app/scripts/validate-relations.ts` | Validates relation JSON. |
| `app/scripts/validate-cultic-relations.ts` | Validates cultic relation JSON. |

Common commands from `app/`:

```bash
npm run dev
npm run copy-data
npm run validate
npm run typecheck
npm run build
npm run preview
npm run lighthouse:ci
```

Build behavior:

- `predev` runs `copy-data`.
- `prebuild` runs `copy-data`, `validate-data`, `validate-relations`, and `validate-cultic-relations`.
- Browser fetches `/data/...` from `app/public/data/`.

## Canonical Data: `data/`

Important files/directories:

| Path | Purpose |
|---|---|
| `data/layers/*.geojson` | Canonical GeoJSON layers exported in EPSG:4326. |
| `data/source_register.csv` | Canonical citation/source registry. |
| `data/relations/relations.json` | Canonical feature relations. |
| `data/relations/quarantined_relations.json` | Dropped/quarantined relation rows with audit trail. |
| `data/cultic/cultic_relations.json` | Cultic relation data. |
| `data/stubs/stubs.json` | Known features without full geometry/reconstruction. |
| `data/narrative_entities.json` | Mythic/divine/human narrative entities for relation autocomplete. |
| `data/schema/*.schema.json` | Enforced JSON Schemas. |
| `data/qgis/periklean_athens_basemap.gpkg` | QGIS authoring file. |
| `data/scripts/*.mjs` | Migration/normalization/backfill scripts. |
| `data/README.md` | Data editing workflow and kind-to-layer dispatch. |
| `data/periklean_athens_reference.md` | Scholarly reference notes. |

Current layer files:

- `battlefields.geojson`
- `camera_path.geojson`
- `camera_path_points_1m.geojson`
- `confidence_zones.geojson`
- `culture.geojson`
- `defense.geojson`
- `funerary.geojson`
- `hydrology.geojson`
- `infrastructure.geojson`
- `roads.geojson`
- `sanctuaries.geojson`
- `settlements.geojson`
- `terrain.geojson`

Data workflow:

1. Edit/author geometry in QGIS when geometry changes are substantial.
2. Export GeoJSON into `data/layers/`.
3. Add new source rows to `data/source_register.csv` before using new `source_ids`.
4. Respect kind-to-layer dispatch in `data/README.md`.
5. Run `cd app && npm run validate`.
6. Run `cd app && npm run copy-data` or `npm run dev/build` to refresh app artifacts.

## Worker: `worker/`

Stack: Cloudflare Workers, TypeScript, Wrangler, Vitest, `jose`.

Important files:

| Path | Purpose |
|---|---|
| `worker/src/index.ts` | Routes `GET /api/health`, `POST /api/propose`, and CORS preflight. |
| `worker/src/propose.ts` | Draft payload validation, branch/commit/PR creation flow. |
| `worker/src/auth.ts` | GitHub App auth/token logic. |
| `worker/src/cors.ts` | CORS allowlist helpers. |
| `worker/src/health.ts` | Health endpoint. |
| `worker/src/index.test.ts` | Vitest tests. |
| `worker/wrangler.toml` | Wrangler config. |
| `worker/README.md` | Setup, secrets, deploy notes. |

Commands from `worker/`:

```bash
npm run dev
npm test
npm run typecheck
npm run deploy
```

Secrets:

- Keep secrets out of git.
- Local worker secrets belong in `worker/.dev.vars`.
- Production secrets are set with Wrangler/Cloudflare.

## 3D Renderer: `renderer-3d/`

Stack: Cesium, Vite, TypeScript.

Important files:

| Path | Purpose |
|---|---|
| `renderer-3d/README.md` | 3D product/data-pipeline design. |
| `renderer-3d/src/main.ts` | Cesium app entry. |
| `renderer-3d/src/viewer.ts` | Viewer initialization. |
| `renderer-3d/src/terrain.ts` | Terrain helpers. |
| `renderer-3d/src/camera.ts` | Camera helpers. |
| `renderer-3d/package.json` | Scripts/dependencies. |

Commands from `renderer-3d/`:

```bash
npm run dev
npm run typecheck
npm run build
npm run preview
```

## Research And Proposal Areas

- `RESEARCH/unpacked/` contains unpacked relation/source packs from research rounds.
- `proposals/research-ingest/` contains ingest plans, merged relation work, and round data.
- `proposals/r*` directories contain audit rounds and geometry/source upgrade candidates.
- Treat proposals as context or candidate inputs. Canonical applied data lives under `data/`.

## Change Recipes

Add or change a rendered GeoJSON feature:

1. Edit the right file in `data/layers/`.
2. Ensure `properties` satisfies `data/schema/feature.schema.json`, including required `evidence_level` and `authorship`.
3. Ensure every non-working `source_id` exists in `data/source_register.csv`.
4. Run `cd app && npm run validate`.
5. Run `cd app && npm run copy-data` if local preview needs updated public data.

Add a new data layer to the app:

1. Add canonical GeoJSON under `data/layers/`.
2. Add the layer key/type in `app/src/data/types.ts`.
3. Add file mapping in `app/src/data/loadLayers.ts`.
4. Add source/layers/paint in `app/src/map/layers.ts`.
5. Add toggle/default visibility in `app/src/App.tsx` and `app/src/ui/LayerToggle.tsx`.
6. Run `cd app && npm run validate && npm run typecheck`.

Edit frontend UI:

1. Find component in `app/src/ui/` or `app/src/edit/`.
2. Keep state shape consistent with `App.tsx` and `useEditStore.ts`.
3. Run `cd app && npm run typecheck`.
4. Run `cd app && npm run build` for larger changes.

Edit proposal backend:

1. Work in `worker/src/`.
2. Keep GitHub App behavior and CORS behavior covered.
3. Run `cd worker && npm test && npm run typecheck`.

Edit 3D renderer:

1. Work in `renderer-3d/src/`.
2. Check `renderer-3d/README.md` and `SCHEMA.md` for intended data semantics.
3. Run `cd renderer-3d && npm run typecheck`.

## Gotchas

- `app/public/data/` is copied output.
- `copy-data` copies current canonical files but does not clean stale public data; trust `data/layers/` plus `app/src/data/loadLayers.ts` for live canonical layer set.
- `data/schema/feature.schema.json` enforces geometry-type dispatch by `kind`; do not infer allowed geometry from old docs.
- Source register parsing/validation is strict enough to catch unknown `source_ids`.
- Directory names with spaces exist, especially `3D models/` and `SCREENSHOTS /`; quote paths.
- Many repo files may be untracked. Avoid broad cleanup.
- Network-dependent commands may fail in sandbox. Say so and request approval only when needed.
