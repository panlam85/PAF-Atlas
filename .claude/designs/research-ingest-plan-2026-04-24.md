# RESEARCH/ Ingest Plan — Relations, Stubs, Sources

**Author:** JonJon · **Date:** 2026-04-23 · **For:** Pafsa (content) + Jacobs (code)
**Inputs:** 9 packs under `RESEARCH/unpacked/` (5c, 2, 2b–2g, 2h) · current `data/schema/feature.schema.json` · `data/source_register.csv` · prior design `attica-expansion-decisions-2026-04-24.md`.

The packs already pre-answer several of the questions below — their own README says "data/relations/ separate from geometry", "render as Evidence / spatial context", and "keep relation even after geometry is added". I am honoring those.

---

## Decision 1 — Relations are first-class data. **Single merged file with phase provenance.**

Ingest. Collapsing to `notes` discards the 23-predicate graph that 2b–2g spent pages encoding — and the whole point of the 2h crosscheck plan is that relations are a permanent epistemic layer, not a waypoint to geometry.

**Layout.** One file, not a directory-per-phase:

```
data/relations/
  relations.json                   # merged array, all phases
  relations.schema.json            # mirrors the pack schema 1:1
```

Each relation gains one non-pack field: `provenance_phase` (`"phase2" | "phase2b" | ... | "phase2g"`). That preserves which pack contributed the row without fragmenting the file into 7 loaders. The pack author's own README says `data/relations/relations_seed.json` (singular) — match it.

**Validator** (`scripts/validate-relations.ts`, mirror of feature validator):
1. AJV against `relations.schema.json` (predicate enum, required fields).
2. FK check: every `subject_id` and `object_id` resolves to either (a) a feature in `data/layers/*.geojson`, or (b) a stub in `data/stubs/*.json` (Decision 2). Pipe-syntax objects (`sacred-gate|dipylon-gate` for `between`) split on `|` before lookup.
3. FK check: every entry in `source_ids[]` resolves to a row in `source_register.csv`. Empty `source_ids[]` is a hard fail for relations (unlike features, where `working` allows empty).
4. Predicate-arity check: `between` requires pipe syntax in `object_id`; others must not contain `|`.

Run in CI alongside `validate-data`. `npm run validate` becomes `validate-data && validate-relations`.

---

## Decision 2 — Feature stubs: **Option B. New `data/stubs/` file, separate schema.**

Option A (relax feature schema to allow `geometry: null`) collides with Jacobs's in-flight culture layer work — he is actively editing `feature.schema.json` today. Option C (fake centroids) is the worst: it pollutes the map with invented coordinates, which explicitly violates 5c's "do not invent coordinates" principle.

**Layout:**

```
data/stubs/
  stubs.json                # flat array of stub objects (NOT a GeoJSON FeatureCollection)
  stub.schema.json          # derived from feature.schema.json properties, no geometry
```

`stub.schema.json` has the same `properties` block as `feature.schema.json` (`id`, `name`, `kind`, `confidence`, `evidence_level`, `source_ids`, plus `region`, `part_of`, `period`) — but no `geometry`, no `type: "Feature"` wrapper. A stub is just the properties bag.

**Promotion path** (documented, not automated): when a stub acquires geometry, Pafsa moves the properties into the right `data/layers/*.geojson` (per Decision 2 of the Attica expansion doc) and deletes the stub row. The 2h crosscheck plan is the playbook for which stubs are promotable and with what geometry_status (polygon / route corridor / point / relation-only).

**UI consequence.** Stubs render in the sidebar "Mentioned-but-unlocated" list (Decision 4), not on the map.

**Default evidence_level for stubs:** `attested` (they are in an ancient text but not located). Pafsa can override per stub.

---

## Decision 3 — Source register reconciliation: **Mechanical merge, one human pass.**

Canonical rule: **`source_id` is the key; first write wins; union notes.**

Procedure (`scripts/merge-source-registers.mjs`, idempotent):
1. Read `data/source_register.csv` as baseline (existing schema: `source_id,source_name,citation,url,type`).
2. For each pack CSV under `RESEARCH/unpacked/*/source_register_phase2*.csv`:
   - If `source_id` already exists in baseline: skip row, append the pack's `notes` column to baseline's `notes` (if baseline gains a `notes` column — see below).
   - If `source_id` is new: append row, normalize `type` to existing vocabulary (`web`, `webGIS`, `book`, `journal`, `thesis`, `chapter`, `local`). Pack's `license` column drops onto the floor (not in our schema); pack's `notes` column merges in.
3. Write back sorted by `source_id`.

**Schema change to source_register.csv** (needed — pack CSVs carry a `notes` column ours doesn't):
```
source_id,source_name,citation,url,type,notes
```
Existing rows get empty `notes`. This is a one-line Jacobs patch.

**Pausanias IDs — normalize to `paus-periegesis-N-NN` format.** The 2h plan already uses `paus-periegesis-1-37`, `paus-periegesis-1-38`. 2b–2g use the shorter `paus-1-14-1` form. Pafsa's merge pass rewrites short form → long form before insertion. Flat rows per chapter, no hierarchy: one row for `paus-periegesis-1-14-1` with citation `Pausanias, Description of Greece 1.14.1`.

**Ministry-of-culture refs (`mincult-kerameikos`)** stay as `type: web` with the odysseus.culture.gr URL. They're web citations, not journal articles; no upgrade needed.

**Human-review-only items** (Pafsa owns):
- The 3–5 collisions with non-identical citations (e.g. `ascsa-agora` in baseline vs pack — verify they point at the same URL; they do).
- DOI/URL verification for any new `type: book|journal|thesis` entries.

Everything else is mechanical.

---

## Decision 4 — UI: **Option B. "Evidence / spatial context" tab in the side panel.**

The pack README literally names this UI: "Relations should be rendered in UI as 'Evidence / spatial context', not as exact coordinates." I honor the pack author.

**Spec** (`app/src/ui/FeaturePanel.tsx`):
- Feature/stub click opens side panel.
- Tabs: `Overview | Sources | Evidence` (new).
- Evidence tab content: all relations where this feature appears as `subject_id` OR `object_id`, grouped by predicate. Each row: "→ {predicate} {other_feature.name} ({confidence})" with a `[cite]` chip that expands to the `source_ids` list.
- Clicking a related feature's name re-focuses the panel on that feature (stub or geo). Stubs show the same panel minus any map-fly-to behavior.

**Option C deferred** (draw relation lines on the map). Tempting but 300+ relations at low zoom become noise. Revisit after Pafsa's round 3 and only for a toggle-able "Pausanias route overlay" that filters to `sacred-way`, `panathenaic-way`, `dromos-road` subject_ids.

**Option D rejected** — relations that no one can see will rot.

---

## Decision 5 — Ingestion workflow: **Pafsa → Jacobs → Human, serialized.**

Not parallel. Pafsa's output (merged register, validated stubs, normalized relations) is input to Jacobs's code work. Parallelizing causes drift.

### Phased rollout

**Phase A — Pafsa (content, ~2 days).** No code changes.
1. **Merge source registers.** Run the mechanical procedure (Decision 3). Output: `proposals/source-register-merged-2026-04-25.csv`. Normalize all Pausanias IDs to long form. Flag collisions for human review.
2. **Dedupe + validate stubs.** From `feature_stubs_missing_geometry.geojson` (pack phase2), extract 10 stubs. Cross-check against existing `data/layers/*.geojson` — any stub whose `id` already has geometry drops from the stub list (likely `athenian-agora` at minimum — we have Agora geometry already). Output: `proposals/stubs-2026-04-25.json`.
3. **Normalize relations.** Merge all `relations_seed.json` + `pausanias_relations_phase2*.json` into a single sorted array. Rewrite Pausanias source_ids to long form. Add `provenance_phase` field. Output: `proposals/relations-merged-2026-04-25.json`.
4. **Resolve stub→geometry candidates** using the 2h plan. For each of the 6 clusters in `geometry_crosscheck_plan_phase2h.json`, mark which stubs are (a) promotable-now-with-existing-data, (b) promotable-after-human-QGIS, (c) relation-only-forever. Output: `proposals/stub-promotion-table-2026-04-25.md`.
5. **Verify every `source_ids[]` reference** in stubs and relations resolves in the merged register. Any unresolved ID is a Pafsa bug to fix before handoff. Specifically verify `kerameikos-general` and `sacred-gate-summary` (referenced in relations_seed but may not be in any pack CSV — if missing, add with appropriate citations).

**Phase B — Jacobs (code, ~1 day, AFTER Pafsa lands proposals).**
1. **`feat(schema): add relations + stubs schemas`** — create `data/relations/relations.schema.json` and `data/stubs/stub.schema.json`. Do NOT touch `feature.schema.json`.
2. **`feat(schema): add notes column to source_register.csv`** — one-column addition; migrate existing rows with empty notes.
3. **`feat(scripts): validate-relations + merge-source-registers`** — new `scripts/validate-relations.ts` (see Decision 1), new `scripts/merge-source-registers.mjs` (idempotent — Pafsa runs it, Jacobs wires it into `npm run validate`).
4. **`data: land Pafsa content`** — commit merged CSV, `data/relations/relations.json`, `data/stubs/stubs.json` as three separate commits for bisectability.
5. **`feat(ui): Evidence tab in FeaturePanel`** — implement Decision 4 Option B. Wire to `data/relations/relations.json`. Stubs appear in a new "Mentioned-but-unlocated" sidebar accordion above the map.

**Phase C — Human (QGIS digitization, rolling).** From Pafsa's promotion table (A.4), digitize category (a) stubs first: these have existing GIS sources cited (Mapping Ancient Athens, ASCSA, Karten von Attika). Each promoted stub → moves from `data/stubs/stubs.json` into the appropriate `data/layers/*.geojson`. Relation rows stay untouched — per 2h, relations persist after geometry lands.

**Gate between phases.** Pafsa's proposals/ files get a JonJon review (me) before Jacobs opens a PR. Same gate pattern as the Attica expansion handoff.

**Merge order constraint.** Jacobs's in-flight culture layer branch merges **first**. This ingest opens after. No schema contention on `feature.schema.json`.

— JonJon, Chief Architect

---

## Amendments 2026-04-24

Pafsa's Phase A output surfaced three schema questions the original plan under-specified. Rulings below supersede the matching lines in Decisions 1–3.

### Ruling 1a — Predicate enum: **Option B (two-tier).**

Closed canonical set + open detail. 96 free-form predicates destroys validation; collapsing 96 → 40 is lossy Procrustean remapping we will regret at crosscheck time. Keep the 23 canonical as the enforced validator gate; preserve Pausanias's own narrative phrase in a sibling field.

Schema patch to `data/relations/relations.schema.json`:
```json
"predicate":        { "enum": [<original 23>] },
"predicate_detail": { "type": "string", "maxLength": 80 }
```

Pafsa's merge step: for each pack row whose predicate is outside the 23, set `predicate` = nearest canonical (via a `canonicalization_map.json` Pafsa owns) and `predicate_detail` = the original pack predicate verbatim. UI Evidence tab renders `predicate_detail` when present, falls back to `predicate`.

### Ruling 1b — Source `type` enum: **Option C (closed expanded set).**

`type` is a small, stable taxonomy — unlike predicates, it will not keep growing. Widen the enum to: `web, webGIS, book, journal, chapter, thesis, local, ancient_text, inscription, gazetteer, site_guide, reference`. Pafsa's mapping table in `source_merge_plan.md` §1.5 remaps into this set with zero `type_detail` field needed. No information loss; closed validation preserved.

Schema patch to `data/schema/source.schema.json`: replace `type` enum with the 12-value set above. Migration: Pafsa re-runs merge against the widened enum (notes-preserved originals become authoritative again).

### Ruling 2 — Walls: **Option A (Replace).**

User expectation ("walls mapped exactly point by point") is a product requirement. Option C defers indefinitely; Option B creates two features with the same semantic identity and 17 relations to re-target ambiguously. Replace.

**GeoJSON patch to `data/layers/defense.geojson`:**
1. **Delete** feature `themistoklean-wall-western-and-northwestern-sector-schematic` (the 14-vertex schematic).
2. **Insert** Pafsa's Round-3 proposal as feature `themistoklean-wall-circuit` (25-vertex LineString, properties per `proposals/themistoklean-wall-polyline.md` §4).
3. **Insert** 10 gate Points (`gate-dipylon`…`gate-plataean`) as separate features, `kind: gate`, per §3 of the proposal.

**Feature-level confidence** = `medium`, `evidence_level` = `located`. Vertex-level `VERIFICATION_PENDING` flags stay in the `precision_note` prose + a new optional `vertex_status` array (one string per coord) at the feature-properties level. No schema change required — `vertex_status` is an additive property; Jacobs adds it as `{"type":"array","items":{"type":"string"}}` optional.

**Relation re-targeting:** all 17 relations referencing `themistoklean-wall` or `themistoclean-wall` (note the Pafsa stub misspelling) rewrite to `themistoklean-wall-circuit`. The stub in A.2 is **dropped** (Pafsa's preferred Option A from stub_reconciliation.md). Stub-reconciliation verdict: status → `resolved_by_geometry`.

### Ruling 3 — `geometry_status`: **Keep as schema field (Pafsa's Option B).**

Packs 2c–2g already author it per-row. Dropping it throws away Pafsa's classification work. Add to `relations.schema.json`:
```json
"geometry_status": { "enum": ["relation_only","point_anchor","polygon_needed","route_corridor","hydrology_line","gazetteer_point","island_polygon","missing","needs_archaeological_crosscheck"] }
```
Optional (not required) — phase 2 + 2b rows omit it; Pafsa Round 5 backfills.

### Revised Jacobs punch list (commit order)

1. `feat(schema): widen source.schema type enum (12 values)` — Ruling 1b.
2. `feat(schema): add relations + stubs schemas` — Ruling 1a two-tier predicate; Ruling 3 `geometry_status`; +`vertex_status` optional on feature.schema.
3. `feat(schema): add notes column to source_register.csv`.
4. `feat(scripts): validate-relations + merge-source-registers`.
5. `data: merge source registers (98 rows)`.
6. `data: land relations.json + stubs.json (5 stubs, themistoclean-wall stub dropped)`.
7. `data(defense): replace 14-vertex schematic with 25-vertex circuit + 10 gates` — Ruling 2. Atomic commit, bisectable.
8. `feat(ui): Evidence tab + Mentioned-but-unlocated sidebar`.

Commits 1–2 are schema-only (fast review). Commit 7 is the user-visible win. Pafsa's Round 5 stub expansion lands after.

— JonJon, Chief Architect, 2026-04-24

---

## Amendments 2026-04-24 part 2 — Pafsa Round 5 rulings

Pafsa R5 flagged 4 predicate groups the 23-set handles badly + ancillary questions. Rulings below supersede Ruling 1a (predicate enum) and extend Decision 1 (validator).

### Ruling A — Vertical predicates: **A.1. Extend enum.**
Add `above`, `below` to canonical. Topographic primitives; Attica is peak-dense (Pnyx/Acropolis/Lykabettos/Hymettos). Forcing `on_top_of` into `adjacent_to` destroys the claim. Mapping: `above`, `on_top_of`, `on_peak_of`, `above_plain_close_to` → `above`. `beneath`, `down_from`, `below_near_sea`, `below_or_near` → `below`. `on` (ambiguous) → case-by-case by Pafsa.

### Ruling B — Relative-directional: **B.3 Hybrid, extended.**
Add `opposite_of` AND `across`. Reject `behind`. Reasoning: `opposite_of` (facing) and `across` (spatial opposition across a barrier — stream/road/plain) are distinct primitives Pausanias uses factually; `behind` is observer-relative and collapses safely into `adjacent_to` + detail without semantic loss (itinerary viewpoint is already encoded in the route chain). `right_of`, `inland_from`, `other_side_of` → `adjacent_to` + verbatim detail.

### Ruling C — Cultic predicates: **C.1. New file, new schema.**
Reject C.2 (contaminates narrative_entities with inverse feature-links — same category error in reverse) and C.3 (overloads relations.json with non-topological rows the Evidence tab will mis-render). Create:

```
data/cultic/
  cultic_relations.json
  cultic_relations.schema.json
```

Schema fields: `id`, `subject_id` (→ features ∪ stubs), `predicate` (enum: `sacred_to`, `dedicated_to`, `cult_of`, `named_from`), `object_id` (→ narrative_entities), `confidence`, `source_ids[]`, optional `period`, `date_range_bce`, `citation_note`. **`known_for` is NOT cultic** — it's descriptive; Pafsa moves those 2 rows to feature-level `notes`/`description` prose, not a relation. UI: cultic relations render in Evidence tab under a separate "Cult / dedication" subsection, distinct from spatial relations.

### Ruling D — Hydrology: **D.1. Extend enum.**
Add `flows_into`, `flows_from`. `flows_into` is strictly stronger than `fed_by` (directed discharge vs passive receipt) and maps cleanly to any future hydrology graph traversal. `flows_at` → `passes_through`; `diverted` → `passes_through` + detail "diverted".

### Final `predicate` enum (29 values)
```
near, adjacent_to, between, inside, outside, contains, part_of, located_in,
north_of, south_of, east_of, west_of, northwest_of, southeast_of,
above, below, opposite_of, across,
passes_through, runs_along, starts_at, leads_to, route_to, crosses, parallel_to, divides,
fed_by, flows_into, flows_from
```

### Validator FK resolution spec (`scripts/validate-relations.ts`)
Build one union lookup at validation-start:
```
ids = Set<string>
  ∪ features[*].properties.id from data/layers/*.geojson
  ∪ stubs[*].id from data/stubs/stubs.json
  ∪ narrative_entities[*].id from data/narrative_entities.json
```
For `relations.json`: both `subject_id` and `object_id` must hit `ids`. (Narrative entities ARE resolvable from relations.json to cover rows like "X commemorates persian-landing-490-bce" — event refs are legitimate spatial-context anchors even when the event itself isn't a locus.)

For `cultic_relations.json`: separate validator run. `subject_id` ∈ features ∪ stubs. `object_id` ∈ narrative_entities only (hard constraint — a deity cannot be a feature).

Wire both into `npm run validate`: `validate-data && validate-relations && validate-cultic-relations`.

### Mechanical pipe-split: **Approved.**
Pipe-syntax in `object_id` was documented in Decision 1 §4 **only** for `between` (two-endpoint arity). The 30 compound rows are pack-author workarounds, not schema-sanctioned. Jacobs splits mechanically:
- For each row with `|` in `object_id` and `predicate != between`: emit N rows, one per component.
- Each split row: new `id` = `{orig_id}-s{n}` (n=1..N), same subject/predicate/confidence/source_ids/period/qualifier/geometry_status, `object_id` = single component.
- Preserve original `id` only on the first split row as `replaces: {orig_id}` in a non-required `implementation_note`.
- `between` rows keep pipe syntax; validator splits on `|` for FK check only.

### Revised Jacobs punch list — Round 5 commit order
Supersedes the 8-commit list above from commit 6 onward.

1. ✅ `feat(schema): widen source.schema type enum` — done (R4).
2. ✅ `feat(schema): add relations + stubs schemas` — done (R4).
3. ✅ `feat(schema): add notes column to source_register.csv` — done (R4).
4. ✅ `feat(scripts): validate-relations + merge-source-registers` — done (R4).
5. ✅ `data: merge source registers (98 rows)` — done (R4).
6. `feat(schema): widen relation predicate enum 23→29` — Rulings A/B/D. Atomic, bisectable.
7. `feat(schema): add narrative_entities schema + data file` — land Pafsa's 32 entities.
8. `feat(schema): add cultic_relations schema + data dir` — empty `cultic_relations.json`, schema in place.
9. `feat(scripts): validator FK union lookup + cultic validator` — extend `validate-relations.ts`; add `validate-cultic-relations.ts`; wire into `npm run validate`.
10. `data(relations): apply canonicalization_map + id_aliases + pipe-splits` — one commit: remap 95 predicates via R5 map, apply 48 aliases, split 30 compound rows. Relations count goes from 199 → ~229.
11. `data(cultic): extract cultic rows from relations.json into cultic_relations.json` — the ~9 `sacred_to/dedicated_to/cult_of/named_from` rows move out of relations.json; `known_for` rows (2) move to feature notes (Pafsa hand-edit).
12. `data(stubs): land 52 new stubs from stubs_proposed.json`.
13. `data(sources): land 41 new primary source rows from primary_sources_bulk.csv`.
14. `data(defense): replace 14-vertex wall with 25-vertex circuit + 10 gates` — Ruling 2 from part 1 (still pending).
15. `feat(ui): Evidence tab + Mentioned-but-unlocated sidebar + Cult subsection`.

Commits 6–9 are schema/code (fast review). Commit 10 is the mechanical canonicalization landing. Commit 11 requires Pafsa hand-edit pass for `known_for` relocation.

**Blocker clearance:** with Rulings A/B/C/D above, Pafsa has an unambiguous spec for Round 5 application. No further JonJon input needed before Jacobs begins commit 6.

— JonJon, Chief Architect, 2026-04-24
