# Schema v0.2 Migration Plan

**Author:** Maria · **Date:** 2026-04-24 · **Target schema:** `feature.v0.2.json`

## The break-the-5 problem

Under v0.2, these 5 features fail the kind↔geometry dispatch immediately:

| id | kind | current geometry | required |
|---|---|---|---|
| `sacred-way-attica` | road | Point | LineString / MultiLineString |
| `ilissos-river` | river | Point | LineString / MultiLineString |
| `kephissos-river` | river | Point | LineString / MultiLineString |
| `peisistratid-aqueduct` | aqueduct | Point | LineString / MultiLineString |
| `laurion-district` | mining_district | Point | Polygon / MultiPolygon |

**Decision:** ship a **grace-list** at `data/schema/grace-list.json` seeded with these 5 IDs. The validator hard-enforces the dispatch for every other feature but demotes violations to `WARN` for IDs on the list. Pafsa R10 digitizes real line/polygon geometries; after each feature lands, its ID is removed from the grace list. When the list is empty, v0.2 is fully enforced and the grace-list branch is deleted.

I considered two alternatives and rejected both:

- *Per-feature `schema_version` field.* Heavier: every feature must carry the field, and the validator must branch on it. The grace list is a single file with 5 lines that shrinks to zero.
- *`vertex_status: ["geometry_upgrade_pending"]` gate (JonJon's suggestion).* Same idea, but the status array is also load-bearing for other concerns; conflating them makes removal harder. A dedicated grace list is explicit and auditable.

**Additional grace-list seeds found during live review of `data/layers/*.geojson`:**

- `eridanos-visible` (`kind: river`, `Point`) — same bug class as the R9 UNVERIFIABLE 5.
- `marathon-battlefield` (`kind: battlefield`, `Point`) — JonJon's brief classes `battlefield` as AREAL; the feature is currently a Point. R9 already flagged it at 2474 m from Wikidata Q31900.
- `pentelikon-quarries` (`kind: quarry`, `Point`) — quarry kinds are AREAL in v0.2.

These three join the original five in the grace list. Total seed size: 8.

## Authorship backfill (one-shot)

Add `scripts/backfill-authorship.ts` (Node/TS, mirrors `validate-data.ts` style). For every feature in every `data/layers/*.geojson` that lacks an `authorship` block, stamp:

```json
{
  "created_by": {
    "slug": "pre-audit",
    "role": "content_agent",
    "display_name": "Pre-audit bulk import"
  },
  "created_at": "<feature's earliest git-log commit date for its layer file, ISO 8601, or '2026-04-24T00:00:00Z' if git-log lookup fails>",
  "version": 1,
  "source_of_record": "bulk_import",
  "changeset_id": "pre-audit-backfill-2026-04-24"
}
```

The script is idempotent: if `authorship` already exists (Pafsa R9 stamped some), leave it. Run once, commit the resulting diff as a single mechanical commit before `required: ["authorship"]` lands in the live schema — otherwise the validator fails on `main`.

## Validator grace window

`app/scripts/validate-data.ts` reads `data/schema/grace-list.json`:

```json
{
  "$comment": "v0.2 kind↔geometry dispatch exemptions. Remove an entry when Pafsa R10 digitizes the real geometry. When this array is empty, delete this file and the grace-list branch in validate-data.ts.",
  "geometry_upgrade_pending": [
    "sacred-way-attica",
    "ilissos-river",
    "kephissos-river",
    "peisistratid-aqueduct",
    "laurion-district",
    "eridanos-visible",
    "marathon-battlefield",
    "pentelikon-quarries"
  ]
}
```

For each validator error whose `instancePath` points at `/geometry/type` and whose `feature.properties.id` is on the list: emit `WARN` and do not set `hasErrors`. All other violations remain hard errors. See `validator-patch.md`.

## Rollout order

1. **Jacobs:** land `scripts/backfill-authorship.ts` + run it + commit the layer diffs. (Live schema still v0.1 — no validator break.)
2. **Jacobs:** land `data/schema/grace-list.json` with the 6 seeded IDs.
3. **Jacobs:** replace `data/schema/feature.schema.json` with `feature.v0.2.json` contents (keeping the file path so `validate-data.ts` picks it up); land `validate-data.ts` grace-window patch. CI should go green.
4. **Pafsa R10:** digitize the 8 features as LineStrings / Polygons per Stream B.
5. **Jacobs:** remove each digitized ID from the grace list as it lands. When empty, delete the file and the grace-list branch.
6. **v0.2 fully enforced.** No more Point-mispinned linear/areal features possible.
