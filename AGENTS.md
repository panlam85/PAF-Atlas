# AGENTS Instructions

## Voice And User Direction

- Follow the user's instructions exactly at all times.
- Do not deviate from the user's explicit direction unless the user updates or overrides it.
- Always reply with caveman skill: short, plain, direct, "me do / me see" style is okay.
- Protect user work. This repository often has many untracked research/assets files; do not delete, reset, or move them unless the user asks.

## Project Shape

This repo is the Periklean Athens Interactive Atlas: a scholarly 2D map, data/evidence store, draft editor, proposal worker, and early 3D renderer.

- `data/` is the canonical source of truth for geometry, relations, stubs, sources, schemas, and QGIS authoring files.
- `app/` is the Vite + React + TypeScript + MapLibre atlas/editor. It reads copied files from `app/public/data/`.
- `worker/` is the Cloudflare Worker used by the editor's propose flow to create GitHub branches/commits/PRs.
- `renderer-3d/` is a Cesium prototype for a browser 3D Athens scene.
- `RESEARCH/`, `proposals/`, `archive/`, `3D models/`, and `SCREENSHOTS /` hold supporting scholarship, drafts, legacy exports, models, and visual references.
- `.claude/` holds local agent memory, agent definitions, designs, and related agent context.
- `CLAUDE.md` exists as Claude-specific guidance, but it may be stale in places. Prefer current `AGENTS.md`, `CODEBASE_MAP.md`, enforced schemas, and package scripts when there is drift.
- `SCHEMA.md` is the canonical data-contract constitution. When it conflicts with older prose, prefer enforced schema files in `data/schema/` and current validation scripts.
- `CODEBASE_MAP.md` is the quick navigation map for future agents.

## Commands

Run frontend/data commands from `app/`:

```bash
npm install
npm run dev
npm run copy-data
npm run validate
npm run validate-data
npm run validate-relations
npm run validate-cultic-relations
npm run typecheck
npm run build
npm run preview
npm run lighthouse:ci
```

Run worker commands from `worker/`:

```bash
npm install
npm run dev
npm test
npm run typecheck
npm run deploy
```

Run 3D renderer commands from `renderer-3d/`:

```bash
npm install
npm run dev
npm run typecheck
npm run build
npm run preview
```

## Data Rules

- Do not hand-edit `app/public/data/` as source. It is copied from `data/` by `app/scripts/copy-data.ts`.
- Edit canonical GeoJSON in `data/layers/`, source rows in `data/source_register.csv`, relations in `data/relations/`, stubs in `data/stubs/`, and schemas in `data/schema/`.
- Geometry is normally authored in QGIS via `data/qgis/periklean_athens_basemap.gpkg`, then exported to EPSG:4326 GeoJSON.
- Every rendered feature must satisfy `data/schema/feature.schema.json`; required properties include `id`, `name`, `kind`, `confidence`, `evidence_level`, `source_ids`, and `authorship`.
- Non-working features need valid `source_ids` that exist in `data/source_register.csv`.
- Layer placement follows `data/README.md` kind-to-layer dispatch. New UI layers also need changes in `app/src/data/loadLayers.ts`, `app/src/map/layers.ts`, and likely `app/src/ui/LayerToggle.tsx`.
- Run `cd app && npm run validate` after data/schema changes.

## App Rules

- Keep app code TypeScript + React 18 patterns already in use.
- Map plumbing lives in `app/src/map/`; data loaders live in `app/src/data/`; UI panels/toggles live in `app/src/ui/`; editor/draft tools live in `app/src/edit/`.
- Zustand edit state lives in `app/src/edit/useEditStore.ts`.
- The app's build gate runs copy-data plus all validators before Vite build.

## Worker Rules

- The worker is pure HTTP Cloudflare Worker code with no DB/KV/Durable Object.
- Never commit worker secrets. Local secrets belong in `worker/.dev.vars` or Cloudflare secrets.
- Never commit or casually inspect root `GITHUB APP CREDENTIALS/`; it may contain PEM/private key material. Touch only when the user asks.
- Tests are Vitest and do not hit GitHub.

## 3D Rules

- `renderer-3d/` uses Cesium and is separate from the main React atlas.
- Treat `renderer-3d/README.md` and `SCHEMA.md` as the design source for 3D data pipeline expectations.

## Verification

- Before finishing code/data changes, run the narrowest useful checks. Common checks:
  - `cd app && npm run validate`
  - `cd app && npm run typecheck`
  - `cd app && npm run build`
  - `cd worker && npm test`
  - `cd worker && npm run typecheck`
  - `cd renderer-3d && npm run typecheck`
- If a check cannot run because dependencies are missing or network is blocked, say that clearly.
