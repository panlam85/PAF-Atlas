# Periklean Athens — Interactive Atlas (Fork A)

Hand-off build guide for the developer implementing the **scholarly interactive web atlas** of Periklean Athens.

- **Stack**: Vite + React + TypeScript, MapLibre GL JS, deck.gl (optional, Phase 2), PMTiles basemap, static GeoJSON.
- **Hosting**: static (Cloudflare Pages / Netlify / GitHub Pages). No backend.
- **Data source of truth**: the `data/` directory (see §2). Do not hand-edit geometry in the app repo — edit in QGIS, export, commit.
- **Non-negotiable rule**: every rendered feature must carry `confidence` + `source_ids[]`. Any feature that fails schema validation at build time must fail the build.

---

## 0. Deliverables (Definition of Done)

The app ships when all of the following are true:

1. Static site loads a MapLibre map centred on the Kerameikos–Agora–Acropolis bbox.
2. Six thematic layers toggle on/off: **anchors, walls, roads, hydrology, terrain, confidence zones**.
3. Clicking any feature opens a side panel with: name, kind, confidence, and clickable citation links resolved from `source_register.csv`.
4. A "Guided tour" mode plays the camera along `camera_path_line.geojson` at configurable speed.
5. A legend renders confidence as opacity (high = 1.0, medium = 0.6, low/working = 0.3).
6. Build-time JSON-Schema validation passes for every feature in every layer.
7. Lighthouse: perf ≥ 90, a11y ≥ 95.
8. README documents how to add a new layer and how to run schema validation locally.

---

## 1. Proposed repository layout

Reorganize the existing files before the coder starts. Two top-level areas: `data/` (source of truth, owned by the researcher in QGIS) and `app/` (the web app, owned by the coder). Archived outputs go to `archive/`.

```
athens_map/
├── README.md                         # project overview (keep, revise)
├── BUILD_GUIDE.md                    # this file
├── CHANGELOG.md                      # new — record schema + data changes
│
├── data/                             # SINGLE SOURCE OF TRUTH for geometry
│   ├── README.md                     # how to edit + export from QGIS
│   ├── schema/
│   │   ├── feature.schema.json       # JSON Schema (see §3)
│   │   └── source.schema.json
│   ├── source_register.csv           # moved from periklean_athens_gis_basemap/
│   ├── data_dictionary.csv           # moved
│   ├── metadata.json                 # moved
│   ├── qgis/
│   │   └── periklean_athens_basemap.gpkg   # authoring file (EPSG:32634)
│   └── layers/                       # EXPORTED EPSG:4326 GeoJSON consumed by app
│       ├── anchors.geojson
│       ├── walls.geojson
│       ├── roads.geojson
│       ├── hydrology.geojson
│       ├── terrain.geojson
│       ├── confidence_zones.geojson
│       ├── camera_path.geojson
│       └── camera_path_points_1m.geojson
│
├── app/                              # Vite + React web app
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── index.html
│   ├── public/
│   │   ├── tiles/                    # PMTiles basemap (see §4)
│   │   │   └── attica-basemap.pmtiles
│   │   └── data/                     # symlinked or copied from /data/layers at build time
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── map/
│   │   │   ├── MapView.tsx
│   │   │   ├── style.ts              # MapLibre style spec
│   │   │   ├── layers.ts             # layer definitions + paint expressions
│   │   │   └── camera.ts             # guided-tour camera interpolation
│   │   ├── ui/
│   │   │   ├── LayerToggle.tsx
│   │   │   ├── Legend.tsx
│   │   │   ├── FeaturePanel.tsx
│   │   │   ├── CitationLink.tsx
│   │   │   └── TourControls.tsx
│   │   ├── data/
│   │   │   ├── loadLayers.ts
│   │   │   ├── sourceRegister.ts     # parses source_register.csv
│   │   │   └── types.ts
│   │   └── styles/
│   │       └── global.css
│   └── scripts/
│       ├── validate-data.ts          # JSON-Schema validator, fails build on error
│       └── copy-data.ts              # copies /data/layers → app/public/data
│
└── archive/                          # old bundles, superseded exports
    ├── periklean_athens_map_package/          # old 2D package
    ├── periklean_athens_map_package.zip
    ├── periklean_athens_gis_basemap.zip
    ├── athens_periklean_working_map.{svg,png,geojson}
    └── athens_periklean_anchor_points.csv
```

### One-time migration commands

```bash
cd /Users/tiktaknto/athens_map

mkdir -p data/layers data/schema data/qgis archive app

# Promote canonical data
mv periklean_athens_gis_basemap/anchors_points.geojson        data/layers/anchors.geojson
mv periklean_athens_gis_basemap/walls_lines.geojson           data/layers/walls.geojson
mv periklean_athens_gis_basemap/roads_lines.geojson           data/layers/roads.geojson
mv periklean_athens_gis_basemap/hydrology_lines.geojson       data/layers/hydrology.geojson
mv periklean_athens_gis_basemap/terrain_polygons.geojson      data/layers/terrain.geojson
mv periklean_athens_gis_basemap/confidence_zones.geojson      data/layers/confidence_zones.geojson
mv periklean_athens_gis_basemap/camera_path_line.geojson      data/layers/camera_path.geojson
mv periklean_athens_gis_basemap/camera_path_points_1m.geojson data/layers/camera_path_points_1m.geojson
mv periklean_athens_gis_basemap/source_register.csv           data/source_register.csv
mv periklean_athens_gis_basemap/data_dictionary.csv           data/data_dictionary.csv
mv periklean_athens_gis_basemap/metadata.json                 data/metadata.json
mv periklean_athens_gis_basemap/periklean_athens_basemap.gpkg data/qgis/periklean_athens_basemap.gpkg

# Archive everything else
mv periklean_athens_map_package              archive/
mv periklean_athens_map_package.zip          archive/
mv periklean_athens_gis_basemap.zip          archive/
mv periklean_athens_gis_basemap              archive/       # now empty-ish, keep for safety
mv athens_periklean_working_map.geojson      archive/
mv athens_periklean_working_map.png          archive/
mv athens_periklean_working_map.svg          archive/
mv athens_periklean_anchor_points.csv        archive/
mv periklean_athens_basemap.gpkg             archive/
mv periklean_athens_basemap_preview.png      archive/
mv source_notes.md                           data/source_notes.md
```

Commit this migration as its own PR titled `chore: reorganize into data/ + app/ + archive/`.

---

## 2. Data contract

### 2.1 Feature schema (applies to every feature in every layer)

Every GeoJSON feature MUST have these properties:

| Field         | Type                            | Required | Notes |
|---------------|---------------------------------|----------|-------|
| `id`          | `string`                        | yes      | stable, unique within layer; kebab-case |
| `name`        | `string`                        | yes      | display name |
| `kind`        | `string`                        | yes      | layer-specific enum (e.g. `anchor`, `wall`, `road`, `stream`, `terrain`, `zone`) |
| `confidence`  | `"high" \| "medium" \| "low" \| "working"` | yes | renders as opacity |
| `source_ids`  | `string[]`                      | yes      | FK to `source_register.csv`; empty array allowed only for `working` features |
| `notes`       | `string`                        | no       | free text, shown in panel |
| `period`      | `string`                        | no       | default `"Periklean_5C_BCE"` |

**Breaking change from current data**: current files use `source: "ToposText Acropolis"` as a free string. Normalize `source_register.csv` so each row has a stable `source_id` (e.g. `topos-acropolis`, `ascsa-agora`, `theocharaki-2011`), then rewrite every feature's `source` → `source_ids: ["topos-acropolis"]`.

### 2.2 source_register.csv new schema

```
source_id,source_name,citation,url,type
topos-acropolis,ToposText Acropolis,"ToposText — Acropolis entry",https://topostext.org/place/378237UAth,web
ascsa-agora,ASCSA Athenian Agora,"American School overview of the Agora",https://www.ascsa.edu.gr/excavations/athenian-agora,web
theocharaki-2011,Theocharaki 2011 Hesperia,"Theocharaki, A.M. (2011). The Ancient Circuit Wall of Athens. Hesperia 80(1).",https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf,journal
...
```

---

## 3. JSON Schema (`data/schema/feature.schema.json`)

Give the coder this as a starting point; tune enums after Step 1 of §7:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://periklean-athens.local/schema/feature.json",
  "title": "Periklean Athens Feature",
  "type": "object",
  "required": ["type", "geometry", "properties"],
  "properties": {
    "type": { "const": "Feature" },
    "geometry": { "type": "object" },
    "properties": {
      "type": "object",
      "required": ["id", "name", "kind", "confidence", "source_ids"],
      "properties": {
        "id":          { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]*$" },
        "name":        { "type": "string", "minLength": 1 },
        "kind":        { "type": "string" },
        "confidence":  { "enum": ["high", "medium", "low", "working"] },
        "source_ids":  { "type": "array", "items": { "type": "string" } },
        "notes":       { "type": "string" },
        "period":      { "type": "string" }
      },
      "allOf": [
        {
          "if":   { "properties": { "confidence": { "not": { "const": "working" } } } },
          "then": { "properties": { "source_ids": { "minItems": 1 } } }
        }
      ]
    }
  }
}
```

`app/scripts/validate-data.ts` loads every `data/layers/*.geojson`, validates each feature with `ajv`, and exits non-zero on any failure. Wired into `npm run build` as a pre-step.

---

## 4. Basemap tiles (PMTiles)

Use a modern basemap *muted* so archaeological layers pop. Generation is a one-time job; output is committed as a binary:

1. Download OpenStreetMap extract for Attica (Geofabrik → Greece → clip).
2. Install `tippecanoe` + `pmtiles` CLI.
3. Generate: `tippecanoe -o attica-basemap.pmtiles -zg --drop-densest-as-needed attica.geojson`
4. Commit `app/public/tiles/attica-basemap.pmtiles` (use Git LFS if > 50 MB).
5. In MapLibre style, add `pmtiles://./tiles/attica-basemap.pmtiles` with the PMTiles MapLibre protocol plugin.

Alternative for Phase 1: use a hosted raster basemap (Stamen Toner Lite, Carto Positron) via tile URL. Switch to PMTiles later.

---

## 5. MapLibre style — paint rules by confidence

In `app/src/map/layers.ts`, define an opacity expression every paint block reuses:

```ts
export const confidenceOpacity = [
  "match",
  ["get", "confidence"],
  "high", 1.0,
  "medium", 0.6,
  "low", 0.3,
  "working", 0.3,
  0.5
] as const;
```

Layer colours (starting palette, editable):

| Layer             | Geometry | Colour           | Notes |
|-------------------|----------|------------------|-------|
| terrain           | fill     | `#e8e2d3`        | neutral buff |
| hydrology         | line     | `#4a7fb0`        | 2 px |
| walls             | line     | `#6b4423`        | 3 px, dashed where confidence ≤ medium |
| roads             | line     | `#b08a5a`        | 2 px |
| anchors           | circle   | `#a8322c`        | 6 px, white stroke |
| confidence_zones  | fill     | per `kind`       | 0.2 opacity overlay |
| camera_path       | line     | `#2f7a3f`        | 1.5 px, dashed |

---

## 6. Guided tour implementation

- `camera_path.geojson` is one `LineString`.
- `camera_path_points_1m.geojson` is 891 points with `step_m`, `heading_deg` (if present).
- `TourControls.tsx` exposes: play / pause / speed (0.5×, 1×, 2×) / scrub.
- Camera uses `map.easeTo({ center, bearing, duration })` stepping through points. Interpolate bearing from consecutive points if `heading_deg` missing.
- On tour tick, highlight the nearest anchor within 30 m in the side panel.

---

## 7. Step-by-step build plan (week 1–2)

### Day 1 — Migration + schema
1. Run migration commands in §1.
2. Normalize `source_register.csv` to the §2.2 schema; assign `source_id` to every row.
3. Write a one-off Node script `data/scripts/normalize-features.mjs` that walks each `data/layers/*.geojson`, maps old `source` strings → new `source_ids`, and fills missing `id` via slugify(`name`). Commit the rewritten files.
4. Add `data/schema/feature.schema.json` from §3.

### Day 2 — App scaffold
5. `npm create vite@latest app -- --template react-ts`
6. Install: `maplibre-gl pmtiles ajv papaparse zustand`
7. Copy data to `public/data/` at dev start and build start (`scripts/copy-data.ts`).
8. Wire `scripts/validate-data.ts` into `npm run prebuild`.

### Day 3 — Map + layers
9. `MapView.tsx`: MapLibre with Carto Positron basemap (PMTiles later), initial view = bbox of all anchors.
10. Load all 6 layers as separate sources; add paint per §5.
11. `LayerToggle.tsx`: checkbox per layer, toggles `layout.visibility`.

### Day 4 — Interaction
12. Click handler: `map.queryRenderedFeatures`, open `FeaturePanel.tsx` with properties.
13. `CitationLink.tsx`: resolves `source_ids[]` against parsed `source_register.csv`, renders clickable list.
14. `Legend.tsx`: shows layer colour swatches + confidence opacity ramp.

### Day 5 — Guided tour
15. Parse `camera_path_points_1m.geojson`.
16. `TourControls.tsx` + camera stepper per §6.
17. Auto-highlight nearest anchor.

### Day 6 — Polish + deploy
18. A11y pass: keyboard toggles, ARIA labels, focus ring on map.
19. Lighthouse.
20. Deploy to Cloudflare Pages; set cache headers for `/data/*` and `/tiles/*`.

### Day 7 — Docs
21. Update root `README.md` with link to deployed atlas + editing workflow.
22. Write `data/README.md`: "How to add a feature in QGIS → export → validate → PR".
23. Seed `CHANGELOG.md` with the data-schema migration entry.

---

## 8. Out of scope for Fork A (explicitly deferred)

- DEM / elevation rendering (belongs to Fork B, Cesium).
- 3D building extrusions.
- User accounts, edits, comments.
- Server-side anything.
- Multi-period time slider (Archaic / Classical / Roman). Add later as `period` field is already in schema.

---

## 9. Quality gates before merge

- `npm run validate-data` — all features pass schema.
- `npm run typecheck` — no TS errors.
- `npm run build` — succeeds.
- Manual: every layer toggles, every anchor opens a panel with at least one resolvable citation.
- Manual: guided tour completes without throwing.

---

## 10. Open questions for the researcher (resolve before Day 1)

1. Confirm `source_id` slug convention: kebab-case prefix by publisher (`topos-*`, `ascsa-*`, `hesperia-*`)?
2. Any features currently lacking a source that should be promoted to `confidence: "working"` rather than deleted?
3. Preferred deploy target (Cloudflare Pages vs. Netlify vs. GitHub Pages)?
4. Domain name for the atlas?
