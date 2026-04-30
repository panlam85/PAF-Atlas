# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Periklean Athens Interactive Atlas — a static scholarly web atlas. Two top-level areas:

- `data/` — canonical source of truth for geometry + evidence metadata. Authored in QGIS (`data/qgis/periklean_athens_basemap.gpkg`, EPSG:32634) and exported to `data/layers/*.geojson` (EPSG:4326).
- `app/` — Vite + React 18 + TypeScript + MapLibre GL frontend. No backend.

`archive/` holds superseded assets. `proposals/` and `RESEARCH/` hold scholarly drafts. `BUILD_GUIDE.md` is the canonical implementation spec.

## Commands

All dev commands run from `app/`:

```bash
npm install
npm run dev           # predev runs copy-data automatically
npm run build         # prebuild runs copy-data + all validators; build fails if any fail
npm run typecheck     # tsc --noEmit
npm run preview
npm run lighthouse:ci
```

Data pipeline scripts (Node with `--experimental-strip-types`, so `.ts` runs directly):

- `npm run copy-data` — copies `data/layers/*.geojson`, `source_register.csv`, relations, stubs, narrative entities into `app/public/data/`. The app reads from `public/data`, not from `../data`.
- `npm run validate-data` — AJV-validates every feature in `data/layers/*.geojson` against `data/schema/feature.schema.json`.
- `npm run validate-relations` + `npm run validate-cultic-relations` — validate `data/relations/*.json` and `data/cultic/*.json`.
- `npm run validate` — runs all three validators.

There is no test runner configured. Validation + typecheck are the gates.

## Non-negotiable data contract

Every feature in every `data/layers/*.geojson` must carry: `id` (kebab-case, unique within layer), `name`, `kind` (enum in `feature.schema.json`), `confidence` (`high | medium | low | working`), `evidence_level`, `source_ids` (`string[]`; may be empty only when `confidence === "working"`). Build fails on schema violation — do not bypass.

`source_ids` must resolve against stable `source_id` values in `data/source_register.csv`. New sources are added there first.

## Workflow for adding / editing data

1. Edit geometry in QGIS (`data/qgis/...gpkg`). Do NOT hand-edit geometry in `app/` — `app/public/data/` is a copied artifact and gets overwritten by `copy-data`.
2. Export to `data/layers/<layer>.geojson` in EPSG:4326.
3. If new sources are cited, append rows to `data/source_register.csv` before validation.
4. Run `npm run validate` from `app/`.
5. To surface a new thematic layer in the UI, wire three files:
   - `app/src/data/loadLayers.ts` (filename → layer id mapping)
   - `app/src/map/layers.ts` (MapLibre source + style layers)
   - `app/src/ui/LayerToggle.tsx` (toggle UI)

## App architecture

- `app/src/main.tsx` → `App.tsx` boots a MapLibre map (`src/map/MapView.tsx`) centred on the Kerameikos–Agora–Acropolis bbox; basemap is hosted Carto Positron (PMTiles deferred).
- `src/map/` — map plumbing: `style.ts` (basemap style), `layers.ts` (source + layer declarations per thematic layer), `camera.ts` (guided-tour flyTo along `camera_path.geojson`).
- `src/data/` — data loaders: `loadLayers.ts`, `loadRelations.ts`, `loadNarrativeEntities.ts`, `sourceRegister.ts` (parses `source_register.csv` via papaparse), `types.ts`.
- `src/ui/` — React side-panel UI: `FeaturePanel`, `CitationLink` (resolves `source_ids` via `sourceRegister`), `LayerToggle`, `Legend` (confidence → opacity: high=1.0, medium=0.6, low/working=0.3), `TourControls`, `StubsPanel`.
- `src/edit/` — in-app editing surface (drafts, drawing, raster georeferencing overlays, relations editor). State lives in `useEditStore.ts` (Zustand). Drafts are client-side only; `exportDrafts.ts` produces GeoJSON to round-trip back into `data/` via QGIS. `validateDraft.ts` mirrors the schema client-side.
- State: Zustand (`zustand`) for edit state; otherwise component-local React state.
- Styling: plain CSS in `src/styles/`.

## Deploy

Static hosting (Netlify config at `app/netlify.toml`, Cloudflare Pages also supported). Build command `npm run build`, publish `app/dist`. `app/public/_headers` configures cache-control for `/data/*` and `/tiles/*` and must be included in the build output.

## Conventions from AGENTS.md

`AGENTS.md` specifies: follow user instructions exactly; do not deviate without explicit override.
