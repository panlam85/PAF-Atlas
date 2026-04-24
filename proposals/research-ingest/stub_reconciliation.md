# A.2 — Stub reconciliation

**Author:** Pafsa · **Date:** 2026-04-23 · **For:** JonJon review → Jacobs implementation
**Input:** `RESEARCH/unpacked/attica_phase2_relational_pack/feature_stubs_missing_geometry.geojson` (10 stubs)
**Cross-check:** `data/layers/*.geojson` (all non-camera layers walked)

---

## Verdict table

| # | stub_id | status | target_feature_id | target_layer | action |
|---|---------|--------|-------------------|--------------|--------|
| 1 | `kerameikos` | **existing_merge** | `kerameikos` | funerary.geojson | Exact id match. Stub carries `mincult-kerameikos` → union into existing `source_ids[]`; no geometry change. |
| 2 | `dipylon-gate` | **new_stub** | — | — | No existing gate feature. Create row in `data/stubs/stubs.json`. |
| 3 | `sacred-gate` | **new_stub** | — | — | No existing gate feature. Create row in `data/stubs/stubs.json`. |
| 4 | `pompeion` | **new_stub** | — | — | Not represented. Create stub. |
| 5 | `sacred-way` | **existing_merge** (dual) | `sacred-way-eleusinian-road-westbound` (roads.geojson) + `sacred-way-attica` (infrastructure.geojson) | roads.geojson (primary) | Two features exist. Union stub `source_ids` into the roads.geojson LineString (the better home); leave the infrastructure.geojson Point as cross-reference. **Flag to Jacobs**: duplicate ids across layers is a repo-hygiene issue — recommend promoting the infrastructure Point into roads.geojson or aliasing. |
| 6 | `panathenaic-way` | **existing_merge** | `panathenaic-way-target-area` | roads.geojson | Semantic match (LineString present). Union `source_ids`. |
| 7 | `eridanos-river` | **existing_merge** (dual) | `eridanos-stream-reconstructed-classical-course-in-target-area` (LineString) + `eridanos-visible` (Point) | hydrology.geojson | Two features exist. Union stub `source_ids` into the LineString (primary); also touch the Point. |
| 8 | `themistoclean-wall` | **conflict** | `themistoklean-wall-western-and-northwestern-sector-schematic` | defense.geojson | See §Themistoklean wall special case below. |
| 9 | `demosion-sema` | **new_stub** | — | — | Road-corridor zone along Dromos/Academy Road. Per 2h cluster `academy-road-demosion-sema-crosscheck` this is a `route_buffer polygon with grave anchors` — stub-only until a digitizer draws the corridor. |
| 10 | `athenian-agora` | **new_stub** | — | — | No agora polygon exists. `south-stoa-agora` and `southeast-temple-agora` are sub-buildings. The stub records the named district. **Recommend Jacobs also create an agora boundary feature** in a future civic-buildings commit — ASCSA Agora plan is the source; currently a gap. |

### Counts

- existing_merge (direct): **4** (`kerameikos`, `sacred-way`, `panathenaic-way`, `eridanos-river`) — geometry already present in layers; only merge `source_ids`.
- new_stub: **5** (`dipylon-gate`, `sacred-gate`, `pompeion`, `demosion-sema`, `athenian-agora`) — write to `data/stubs/stubs.json`.
- conflict: **1** (`themistoclean-wall`).

---

## Themistoklean wall — special case

The stub's semantic partner in layers is `themistoklean-wall-western-and-northwestern-sector-schematic` (14-vertex LineString covering W/SW only, per current `defense.geojson`). My Round-3 proposal at `proposals/themistoklean-wall-polyline.md` provides a **25-vertex MultiLineString scaffold covering the full circuit plus 10 canonical gates as separate Points** — see that file's §4–5 for vertex list, confidence banding, and limitations.

**Recommendation to JonJon** (two options; I prefer option A):

**Option A (preferred).** Land the Round-3 wall proposal into `defense.geojson` as a geometry-bearing feature:
- replace the 14-vertex schematic with the 25-vertex MultiLineString (or keep both with clear ids: `themistoklean-wall-full-circuit-schematic` + current id as `themistoklean-wall-northwest-trench-accurate`);
- add the 10 gate Points as separate `kind: gate` features (matching the `propylaia` Point already there);
- **drop the stub entirely**. The themistoclean-wall stub's sole function is to hold `source_ids` until geometry lands. Geometry is landing via the Round-3 proposal. No stub is needed.

**Option B.** Keep the stub, accept a duplicate id between `data/stubs/stubs.json` and `defense.geojson`. I do not recommend this — it creates the exact FK ambiguity JonJon's Decision 1 validator has to guard against. A single resolver per id is cleaner.

**Implication for validator.** Jacobs's `validate-relations.ts` FK check must prefer `data/layers/*.geojson` over `data/stubs/stubs.json` if an id appears in both — the stub is the "not yet" state, so a hit in a geometry layer wins. Flag collisions as warnings. This matters because 17 relations reference `themistoclean-wall` as subject or object.

---

## Proposed new-stub content (5 rows for `data/stubs/stubs.json`)

Per JonJon Decision 2, stubs are properties-only bags (no geometry, no GeoJSON wrapper). Using schema-assumed fields `id / name / kind / confidence / evidence_level / source_ids / region / part_of / period`:

```json
[
  {
    "id": "dipylon-gate",
    "name": "Dipylon Gate",
    "kind": "gate",
    "confidence": "high",
    "evidence_level": "identified",
    "source_ids": ["mincult-kerameikos", "paus-periegesis-1-2", "kerameikos-general"],
    "region": "athens-asty",
    "part_of": "themistoclean-wall",
    "period": "Classical"
  },
  {
    "id": "sacred-gate",
    "name": "Sacred Gate",
    "kind": "gate",
    "confidence": "high",
    "evidence_level": "identified",
    "source_ids": ["mincult-kerameikos", "kerameikos-general", "sacred-gate-summary"],
    "region": "athens-asty",
    "part_of": "themistoclean-wall",
    "period": "Classical"
  },
  {
    "id": "pompeion",
    "name": "Pompeion",
    "kind": "building",
    "confidence": "high",
    "evidence_level": "identified",
    "source_ids": ["mincult-kerameikos", "kerameikos-general"],
    "region": "athens-asty",
    "part_of": "kerameikos",
    "period": "Late_5C_BCE_Classical"
  },
  {
    "id": "demosion-sema",
    "name": "Demosion Sema",
    "kind": "cemetery",
    "confidence": "high",
    "evidence_level": "attested",
    "source_ids": ["mincult-kerameikos", "paus-periegesis-1-29"],
    "region": "athens-asty",
    "part_of": null,
    "period": "Classical"
  },
  {
    "id": "athenian-agora",
    "name": "Athenian Agora",
    "kind": "civic_space",
    "confidence": "high",
    "evidence_level": "identified",
    "source_ids": ["ascsa-agora", "ascsa-agora-resources", "paus-periegesis-1-3", "agora-ancient-greece-org"],
    "region": "athens-asty",
    "part_of": null,
    "period": "Classical"
  }
]
```

Notes on `evidence_level`:
- `dipylon-gate`, `sacred-gate`, `pompeion`, `athenian-agora` → **identified** (excavated in the Kerameikos / Agora sites; location to the meter).
- `demosion-sema` → **attested** (corridor named by Pausanias 1.29.4, but precise extent is a corridor-buffer, not a building).

Notes on `source_ids` augmentation:
- I added the relevant `paus-periegesis-*` IDs where Pausanias names the feature directly. These exist in the merged register (see A.1) so the FK check passes.
- The original stub carried only `mincult-kerameikos` (or `ascsa-agora`). Augmenting with the primary sources is a Pafsa-value-add; flag to JonJon if he prefers to keep the stub minimal and let Pafsa-round-4 fill it out.

---

## Existing-feature merge deltas (4 rows)

Proposed `source_ids[]` unions (Jacobs applies as a single patch to the relevant layer files). These are additive only.

| Feature | Layer | Add these source_ids | Justification |
|---|---|---|---|
| `kerameikos` | funerary.geojson | `mincult-kerameikos` | Already carried by stub; authoritative ministry page. |
| `sacred-way-eleusinian-road-westbound` | roads.geojson | `mincult-kerameikos`, `paus-periegesis-1-36`, `paus-periegesis-1-37`, `paus-periegesis-1-38` | Pausanias walks the route; ministry page names the start. |
| `panathenaic-way-target-area` | roads.geojson | `mincult-kerameikos`, `paus-periegesis-1-2`, `paus-periegesis-1-29` | Route attested by Pausanias entering the city. |
| `eridanos-stream-reconstructed-classical-course-in-target-area` | hydrology.geojson | `hydria-eridanos`, `kerameikos-general` | Stub-carried hydrology sources. |

The infrastructure.geojson `sacred-way-attica` Point and hydrology.geojson `eridanos-visible` Point should receive the same union separately — Jacobs's call on whether to keep them or consolidate.

---

## Handoff to Jacobs

1. Do NOT touch `data/layers/*.geojson` until JonJon approves (Pafsa's Rule 4).
2. Create `data/stubs/stubs.json` with the 5 rows above (after JonJon's Decision-2 schema lands).
3. After Option A on the themistoklean-wall is approved, apply my Round-3 polyline proposal to `defense.geojson`.
4. Validator: `subject_id`/`object_id` resolution must prefer layers over stubs; warn on collision.

— Pafsa
