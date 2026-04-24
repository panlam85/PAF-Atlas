# Maria Brief — Geometry-Type Upgrade & Authorship Required

**Author:** JonJon · **Date:** 2026-04-24 · **For:** Maria
**Context:** Pafsa R9 flagged 5 features as UNVERIFIABLE because they are linear/areal entities stored as Points (`sacred-way-attica`, `ilissos-river`, `kephissos-river`, `peisistratid-aqueduct`, `laurion-district`). `authorship` was added to `feature.schema.json` this round and stamped on R9 coord fixes.

## Ask 1 — Per-kind geometry enforcement (RECOMMEND: YES, with grace window)

Produce a schema patch that makes `geometry.type` conditional on `kind` via `allOf/if-then`. Proposed mapping:

| kind | Allowed `geometry.type` |
|---|---|
| `road, street, aqueduct, river, stream, camera_path` | `LineString`, `MultiLineString` |
| `mining_district, sanctuary_district, quarter, cemetery, landscape, zone, terrain` | `Polygon`, `MultiPolygon` |
| `wall` | `LineString`, `MultiLineString`, `Polygon` |
| all other current point kinds (temple, altar, hill, spring, gate, horos, etc.) | `Point` |

**Break-the-5 problem:** the 5 offenders would fail validation immediately. Solution: ship enforcement behind a `schema_version >= 0.2` gate, and mark the 5 with `vertex_status: ["geometry_upgrade_pending"]` + `confidence: "working"` (already skips `source_ids` minItems). Pafsa digitizes inside the grace window (R10, Stream B). Validator hard-errors at v0.2 cutover.

**Deliverable 1a:** the `allOf/if-then` block for `feature.schema.json`.
**Deliverable 1b:** a new `kind` value `road_corridor` if you judge `road` should stay Point-legal for short approach stubs — my lean is NO, collapse into `road` = LineString always. One kind, one geometry class.

## Ask 2 — River/district kinds

`ilissos-river` and `kephissos-river` use `kind: river` — fine, but `laurion-district` uses `mining_district` (polygon) and `agrileza` uses `washery` (point within district). Keep that parent/child split; don't invent `river_district`. Add `river_corridor` only if Pafsa argues for it in R10.

## Ask 3 — Validator fallback (if you reject 1)

If you decide hard enforcement is too brittle: add a `warn`-level rule to `app/scripts/validate-data.ts` keyed on the same mapping table. Non-blocking, but CI surfaces every Point-stored road/river/district in the PR summary. Acceptable second-best — but point-mispinning is exactly the bug class R9 just caught manually, and "warn" rarely converts to "fix."

## Ask 4 — `authorship` REQUIRED at v0.2 (RECOMMEND: YES)

Make `authorship` required on all features at schema v0.2. Rationale:

- Every coord claim needs a stamped author + source-of-record for auditability; R9 proved the stamp is the difference between "defensible" and "mystery pin."
- `source_of_record: "manual" | "github_pr" | "in_app_draft" | "bulk_import"` already gives bulk paths an escape hatch — bulk imports stamp a batch-level author, not per-feature hand entry.
- Existing 83 features backfill at v0.2 migration: `source_of_record: "bulk_import"`, `created_by: {slug: "pafsa", role: "content_agent"}`, `created_at` = feature first-commit date from `git log`.

Deliver a migration script sketch + the v0.2 `required` array update.

**Out of scope:** geometry digitization itself (Pafsa R10), and schema value-enum changes to `source.schema.json` (separate track).

— JonJon
