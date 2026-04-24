# A.3 — Relations merge

**Author:** Pafsa · **Date:** 2026-04-23 · **For:** JonJon review → Jacobs implementation
**Inputs:** `relations_seed.json` (phase 2) + `pausanias_relations_phase2{b,c,d,e,f,g}.json` (6 files)
**Output artefact:** `proposals/research-ingest/relations_merged.json` (199 relations)

---

## 1. Merge procedure (as applied)

Per JonJon Decision 1:

1. Read all 7 relation files in phase order (2, 2b–2g).
2. Normalize every `source_ids[]` entry via the Pausanias-short→long rewrite (no-op: zero short-form IDs present).
3. Add `provenance_phase` to every relation (`"2" | "2b" | ... | "2g"`).
4. Dedupe on `(subject_id, predicate, object_id)`. On collision: union `source_ids`; keep stricter `confidence` (order: `high > medium > low > working`); `provenance_phase` becomes an array listing every contributing phase.
5. Tag each relation with `geometry_status_cluster` iff its `id` is listed in `geometry_crosscheck_plan_phase2h.json`. See §5.
6. Cross-check every `subject_id` and every pipe-split `object_id` against (a) feature ids in `data/layers/*.geojson`, (b) stub ids from A.2 — attach `_unresolved` list per relation when it fails.

---

## 2. Summary stats

| Metric | Value |
|---|---|
| Total relations read across 7 files | 208 |
| After dedup | **199** |
| Duplicates collapsed | 9 |
| Orphan `source_ids[]` references | **0** |
| Unique entity references (subject/object) | 291 |
| Entity refs unresolved against layers+stubs | 277 |
| Entity refs resolved | 14 |

### Per-phase counts

| Phase | Read | Kept |
|---|---|---|
| 2    | 16 | 16 (some join rows from 2b/2c/etc via dedup) |
| 2b   | 45 |  — |
| 2c   | 33 |  — |
| 2d   | 18 |  — |
| 2e   | 45 |  — |
| 2f   | 31 |  — |
| 2g   | 20 |  — |

Dedup cross-phase (9 collapses) is primarily 2e↔2d (shared Megara chapter boundary at Paus. 1.39, 1.44), 2b↔2c (Sacred Way Cephisus crossing), 2b↔2f (Piraeus/Phalerum cluster). Full cross-phase collapse list in `relations_merged.json` via any relation whose `provenance_phase` is an array.

### Per-predicate counts (top 15)

| Predicate | Count |
|---|---|
| `near` | 37 |
| `contains` | 17 |
| `located_in` | 12 |
| `after_on_route` | 6 |
| `sacred_to` | 5 |
| `behind` | 4 |
| `on_route` | 4 |
| `between` | 4 |
| `located_at` | 4 |
| `down_from` | 4 |
| `right_of` | 3 |
| `above` | 3 |
| `beside` | 3 |
| `route_between` | 3 |
| `not_far_from` | 3 |

**Predicate-vocabulary drift flag to JonJon / Maria.** The pack `relations.schema.json` (phase 2) defined a closed enum of 23 predicates. The Pausanias packs (2b–2g) use **96 predicates** total — mostly topographic phrases taken directly from Pausanias's narrative (`descends_to`, `before_crossing`, `equidistant_from`, `on_route_after_distance`, `first_on_right`, `near_region_of`, `extends_toward`, etc.). This is **expected and good** — the pack authors added the vocabulary the text requires. But the phase-2 `relations.schema.json` enum will fail validation on any 2b–2g row.

**Recommendation.** Maria should open the enum into either (a) an open string with a predicate-registry CSV, or (b) an expanded enum of ~100 predicates covering all observed values. I prefer (a) — the predicate taxonomy is still under construction, and an open string + advisory registry lets Pafsa add without a schema PR. Concrete list of all predicates is in `relations_merged.json`.

---

## 3. Orphan source_ids — zero

Every `source_ids[]` entry in every relation resolves to a row in the merged source register (see A.1). FK check passes cleanly.

---

## 4. Unresolved entity references (277)

277 of 291 unique subject/object IDs do not currently resolve to any feature in `data/layers/*.geojson` or stub in A.2. This is the **expected state** after Phase A — the whole point of relations-as-first-class-data is that we record the Pausanias graph *before* all named entities have geometry.

Per JonJon Decision 1 §2 FK check: Jacobs's validator must resolve to **layers OR stubs**. Of the 277, roughly:

- ~100 are named cult-objects and statues inside known sanctuaries (`temple-artemis-munychia`, `statue-of-ajax`, `altar-of-love`). These will never get their own geometry; they should become **stub rows** or be collapsed into `part_of` relations on parent features.
- ~60 are Megara internal-feature ids (`prytaneion-megara`, `sanctuary-tyche-megara`, `straight-street-megara`) introduced by 2e. Megara is outside my priority Attica bbox; **recommend deferring their resolution** until a Megara-pack geometry round.
- ~40 are toponyms that should become low-priority stubs (`rhamnous`, `brauron`, `athens`, `eleusis`, `salamis`, `marathon`) — note several of these conflict with existing layer ids (`athens-asty`, `eleusis-asty`, `marathon-battlefield`). **ID-alias decision needed from JonJon/Maria.**
- ~30 are narrative/mythic entities that should not be features (`persian-landing-490-bce`, `procrustes-killing-place`, `heracles`, `demeter`). These are Pausanias's mythological framing, not map features; relations referencing them are "narrative context" not "spatial fact". **Recommendation: drop these relations or quarantine them in a `narrative_relations.json` file distinct from `relations.json`.**
- ~50 are legitimate geometry candidates that belong in the Phase-2 stub list but were not captured (e.g. `academy-of-plato`, `lyceum`, `cynosarges`, `panathenaic-stadium`, `olympieion-athens`, `theater-of-dionysus`, `temple-of-hephaestus`, `royal-stoa`, `bouleuterion-of-five-hundred`, `metroon`, `tholos`). **Recommendation: Pafsa Round 5 expands `data/stubs/stubs.json` from 5 (A.2) to ~55 entries.** For this ingest pass, they remain `_unresolved` in the merged JSON.

Full unresolved list is embedded in `relations_merged.json` as the `_unresolved` field per relation. I did not write a separate table because 277 rows is noise; the merged JSON is the canonical artefact.

### Recommended handoff workflow

1. JonJon reviews and decides whether relations with `_unresolved` subject/object are (a) kept with a stub-promotion TODO, (b) dropped, or (c) quarantined. My recommendation: (a) — keep them, because the relations **are the epistemic layer** per Decision 1, and stubs are cheap.
2. Pafsa Round 5 generates ~50 new stubs from the unresolved list (category 4 above).
3. Pafsa Round 5 drops the ~30 narrative/mythic ones (category 3).
4. Remaining Megara-internal unresolved items await a future Megara pack.

---

## 5. `geometry_status` field (proposed schema extension)

Phase 2h's `geometry_crosscheck_plan_phase2h.json` classifies relations into six clusters (`kerameikos-gate-hydrology-crosscheck`, `agora-public-buildings-crosscheck`, `ilissos-east-south-athens-crosscheck`, `academy-road-demosion-sema-crosscheck`, `piraeus-phalerum-coastal-crosscheck`, `sacred-way-eleusis-crosscheck`). Each cluster defines a `geometry_plan` + `risk` + `required_action` narrative.

I have tagged each merged relation whose `id` appears in a cluster with `geometry_status_cluster: <cluster name>`. This is a lightweight implementation — the richer "relation-only | route corridor | polygon | point" categorization the brief mentions is **not** present as a single field in the 2h plan; it is embedded in the `geometry_plan` prose per cluster. Two options:

**Option A (minimal).** Ship `geometry_status_cluster` only (as I have done). Jacobs reads cluster→plan from the 2h JSON at load time.

**Option B (richer).** Extend the relations schema with:
```json
"geometry_status": {"enum": ["relation_only", "point_anchor", "polygon_needed", "route_corridor", "hydrology_line", "gazetteer_point", "island_polygon", "missing"]}
```
And pre-populate it from the `geometry_status` field that **already exists** in phase 2c, 2d, 2e, 2f, 2g rows (each pack author wrote it directly on the relation — see e.g. 2c's `"geometry_status": "needs_archaeological_crosscheck"`). Phase 2, 2b have no such field.

**Recommendation.** Option B. The pack authors already did the classification work per relation; we should preserve it rather than re-derive from cluster heuristics. I have **retained every `geometry_status` value that was on a pack row** in the merged JSON (it survives unchanged through the dedup). Only phase 2 and 2b relations lack it; those can be filled from the 2h cluster map.

**Flag to JonJon**: this is a schema addition. Route to Maria.

---

## 6. Handoff to Jacobs

1. Validate the merged JSON against a **relaxed** `relations.schema.json` (open predicate enum, optional `geometry_status`, required `provenance_phase`). See flag in §2.
2. Run FK check against the merged source register (A.1) — will pass.
3. Run FK check against layers + stubs (A.2) — will show 277 unresolved. Treat as warnings until Pafsa Round 5 lands more stubs.
4. Land as `data/relations/relations.json` per Decision 1 filepath.

— Pafsa
