# Attica Expansion — Architectural Decisions

**Author:** JonJon · **Date:** 2026-04-23 · **For:** Jacobs (implementation)
**Inputs:** `proposals/attica_master_catalog_2026-04-24.md` (Pafsa), `BUILD_GUIDE.md`, `data/schema/feature.schema.json`, `app/src/map/layers.ts`.

---

## Decision 1 — Confidence taxonomy: **Option B (Add alongside)**

Keep `confidence` as the render-opacity axis. Add `evidence_level` as the epistemic axis. Both required.

**Rationale.** These axes are orthogonal. A site can be textually `attested` but have `low` render confidence (no pin); the Parthenon is `identified` + `high`. Collapsing them loses information and forces paint rules to re-derive opacity from epistemics — which is wrong (a `conjectural` reconstruction may deserve high opacity if we *choose* to show it solidly). Option A throws away the render axis; Option C leaves two agents writing different files for a year.

**Schema patch** (`data/schema/feature.schema.json`):

```json
"confidence":     { "enum": ["high", "medium", "low", "working"] },
"evidence_level": { "enum": ["attested", "located", "identified", "conjectural"] }
```

Add `evidence_level` to `required`. Keep the existing `working` → `source_ids` empty-allowed rule.

**Paint patch** (`app/src/map/layers.ts`): unchanged. `confidenceOpacity` keeps mapping `high/medium/low/working`.

**Migration for existing 11 features.** Default map (override per-feature in QGIS where Pafsa has reviewed):

| confidence | → evidence_level (default) |
|---|---|
| high | identified |
| medium | located |
| low | attested |
| working | conjectural |

Script: `data/scripts/add-evidence-level.mjs` — walks `data/layers/*.geojson`, inserts `evidence_level` using the table. Commit as `chore(data): add evidence_level per Pafsa taxonomy`.

---

## Decision 2 — Layer organization: **Option B (Split by kind group), with a twist**

Split by **thematic group**, not by every kind. Eight thematic layer files, collapsing Pafsa's 14 categories into renderable groups (updated 2026-04-23 to include `culture.geojson` as layer 3):

```
data/layers/
  settlements.geojson    # urban_centre, polis, deme (agora = urban fabric, stays here)
  sanctuaries.geojson    # sanctuary, temple (altar + cult only)
  culture.geojson        # theatre, odeon, gymnasium, palaistra (civic-performance/education buildings)
  defense.geojson        # fortress, wall (merge current walls.geojson)
  infrastructure.geojson # road, aqueduct, harbour, quarry, mining_district, washery
  funerary.geojson       # cemetery, horos, boundary_marker
  hydrology.geojson      # river, spring (merge existing)
  battlefields.geojson   # battlefield (polygons)
  terrain.geojson        # (keep)
  confidence_zones.geojson # (keep)
  camera_path.geojson    # (keep)
```

**Kind-dispatch rule** (for migration and ingest): `theatre | odeon | gymnasium | palaistra → culture.geojson`. Theatres are NOT sanctuaries (no altar/cult) and NOT infrastructure (no transport/extraction function). Dionysus Theatre on the Acropolis south slope lands here with `part_of: athens-acropolis`. Schema `kind` enum gains: `theatre`, `odeon`, `gymnasium`, `palaistra`.

Retire the flat `anchors.geojson` — its 9 features migrate into `settlements` / `sanctuaries` / `defense` by `kind`. This matches BUILD_GUIDE §0.2's "six thematic layers" intent while scaling to 72+ rows. Option A breaks at ~40 rows (toggles become meaningless); Option C fights the data (a deme and its sanctuary in different files is worse than the same file with different `kind`).

**UI patch** (`app/src/ui/LayerToggle.tsx`): **eight** checkboxes (add `Culture` between `Sanctuaries` and `Defense`) grouped under a single "Layers" section

**Paint patch** (`app/src/map/layers.ts`) — new entry:
```ts
culture: {
  source: 'culture',
  symbol: 'square',          // distinguishes from sanctuaries (star) and settlements (circle)
  color: '#b8860b',          // dark goldenrod — civic/performance warmth, distinct from sanctuary crimson
  strokeColor: '#5a3f00',
  radius: 6,
  labelField: 'name',
  confidenceOpacity: true,
}
```
No clustering on `culture` (density too low; each building is individually meaningful)., plus a secondary **Region filter** chip row (`Athens · Piraeus · Mesogeia · Paralia · Diakria · Trikomia · Thriasian · Oropia · Laureotike · All`) that filters *across* visible layers via a MapLibre `filter` expression on `region`. Users want to toggle *what kind of thing* (layer) independently from *where* (region).

---

## Decision 3 — Bbox and basemap: **Attica-wide default, Athens-core tour preserved**

- **Initial map load:** Attica-wide bbox `[23.40, 37.60, 24.05, 38.35]` with `fitBounds(padding: 40)`. A "Zoom to Athens core" button is a single `easeTo` preset.
- **Camera path:** keep the existing 891-point Athens-core path as **Tour 1: "Periklean Athens"**. Defer a Tour 2: "Attica circuit" to a later phase — needs Pafsa to author a route.
- **Cluster behaviour:** enable MapLibre `cluster: true` on the `settlements` and `sanctuaries` sources (`clusterRadius: 40`, `clusterMaxZoom: 12`). At Attica zoom (~9–10) the rural demes cluster cleanly; at zoom ≥ 12 they separate. Do **not** cluster `battlefields`, `infrastructure`, or polygon layers.
- **Recommended initial view:** Attica bbox. The atlas now *is* Attica; opening Athens-core by default under-sells 60 rows of new content.

**Patch** (`app/src/map/MapView.tsx`): replace hard-coded Athens bbox constant with the Attica bbox; expose `FOCUS_PRESETS = { attica, athens_core, piraeus, laurion, marathon }` for the focus-preset button.

---

## Architectural flag responses (Pafsa §5)

1. **Bbox change** — ACCEPT. Include Salamis (clipped at lon 23.40).
2. **Confidence enum mismatch** — DUAL FIELD per Decision 1.
3. **19 new `kind` values** — ACCEPT all. Add as `kind` enum to schema (stop allowing free-form). Union with existing `{anchor, building, gate, road, sanctuary, wall}`. Deprecate `anchor` over time — it's a UI concept, not an ontology.
4. **`region` field** — ADD as optional enum. Drives the region filter chip row.
5. **`part_of` field** — ADD as optional `string` (feature_id reference). Required for Sounion-cluster, Rhamnous-cluster, Piraeus-cluster rendering. Validator should warn (not fail) on unresolved references during migration.
6. **Layer file structure** — per Decision 2 (neither Pafsa option exactly; 7-group split).
7. **23 new source_ids** — ACCEPT 22, REJECT 1:
   - Merge `goette-2001-athens-attica` into existing `goette-2012` as an alias; do not create a duplicate row. Keep `goette-2012` as canonical ID (it's already referenced).
   - Verify DOIs before commit — Pafsa has flagged this.
8. **Polygon features** — Already supported (terrain + confidence_zones are polygons). Confirm geometry-type agnostic validator. Allow mixed Point/LineString/Polygon within a single layer file — MapLibre handles this via type-specific layers over one source.

---

## Updated BUILD_GUIDE sections

- **§0 Deliverables #2** — "Six thematic layers" → "Eight thematic layers" (culture added 2026-04-23) + region filter.
- **§0 Deliverables #5** — legend shows both confidence opacity ramp AND evidence_level legend.
- **§1 Layout** — replace `anchors.geojson` line with the 7-file structure from Decision 2.
- **§2.1 Schema table** — add `evidence_level` (required), `region` (optional), `part_of` (optional).
- **§3 JSON Schema** — patch per Decision 1 + add `kind` enum.
- **§5 Paint rules** — add new layer entries: settlements (circle/polygon mixed), sanctuaries, defense, infrastructure, funerary, battlefields (fill with hatch).
- **§6 Tour** — note Tour 2 deferred; Tour 1 unchanged.
- **§7 Build plan** — insert Day 1.5: migrate existing features into 7-layer structure + add `evidence_level`/`region`.

---

## Handoff to Jacobs

Punch list, ordered. Each is its own commit.

1. **Schema migration** — patch `feature.schema.json` per Decision 1 + `kind` enum + optional `region`/`part_of`. Update `scripts/validate-data.ts` to enforce. `chore(schema): add evidence_level, region, part_of, kind enum`.
2. **Data migration** — `data/scripts/add-evidence-level.mjs` runs the high→identified / medium→located / low→attested / working→conjectural map across all current layers. `chore(data): add evidence_level to existing features`.
3. **Layer re-org** — split `anchors.geojson` into `settlements.geojson` + `sanctuaries.geojson` + `defense.geojson` by `kind`; merge `walls.geojson` into `defense.geojson`. `refactor(data): split layers by thematic group`.
4. **Map/UI patches** — `layers.ts` (new 8-layer configs + cluster settings for settlements/sanctuaries), `MapView.tsx` (Attica bbox + FOCUS_PRESETS), `LayerToggle.tsx` (8 checkboxes + region chip row). `feat(map): attica-wide view with region filter`.
5. **Source register additions** — Pafsa's 22 new source_ids into `data/source_register.csv` after DOI verification pass. `data(sources): add 22 attica references`.
6. **Pafsa content landing** — Pafsa's Tier-A 18 clusters (~30 rows) ingested into the new 7-layer files. `data(attica): add tier-a sites (sounion, eleusis, marathon-soros, rhamnous, brauron + 13 clusters)`.

**Gate:** run `npm run validate-data` + `npm run typecheck` + `npm run build` after each commit. Do not batch.

— JonJon, Chief Architect
