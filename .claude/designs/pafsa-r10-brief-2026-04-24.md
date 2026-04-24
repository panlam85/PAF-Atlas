# Pafsa R10 Brief — DEFERs, ID Back-port, Low-Variance Pass, Non-Point Audit

**Author:** JonJon · **Date:** 2026-04-24 · **For:** Pafsa
**Inputs:** R9 results (`proposals/verification_sweep_2026-04-24/coord_audit.md`), R9 notes (`.claude/agents/pafsa-Memory.md`), R2/R7/R9 external-ID sweep artifacts.

## Scope (ordered by dependency)

### 1. Back-port Pleiades + Wikidata IDs (DO FIRST — unblocks everything else)

Add two optional fields to `feature.properties` in `feature.schema.json`:

```json
"pleiades_id":  { "type": "string", "pattern": "^[0-9]+$" },
"wikidata_qid": { "type": "string", "pattern": "^Q[0-9]+$" }
```

Populate from R2/R7/R9 sweep data already gathered. Expected coverage: ~60–70 of 83 Points. Ship as one commit (`chore(data): back-port external IDs from R2/R7/R9 sweeps`). Every future audit skips the search step — 10× speedup claim holds.

### 2. Resolve DEFERs

**Styra-polis (CRITICAL, 7.2 km split).** Read Sackett (BSA 1966) on Styra topography and Reber's Euboea survey. The Nominatim pin (24.162, 38.169) is the modern village; the ancient polis is on the Kastri acropolis nearby. Pick the archaeological coord, stamp `authorship.source_of_record: "manual"`, cite the publication in `source_ids`, and stamp `vertex_status: ["scholar_review_pending"]`.

**Sacred-way-attica (DEFER, geometry upgrade).** Land AFTER Maria rules on geometry enforcement (likely LineString mandate). Digitize Dipylon → Eleusis per Paus 1.36–1.38 itinerary, 10–20 vertices, each with a per-vertex confidence in `vertex_status`. Anchor vertices: Dipylon, Kerameikos boundary, Rheitoi crossing, Eleusis Telesterion approach. Use OSM way relations where modern road still overlies ancient route as a check.

### 3. Re-run audit with back-ported IDs → `coord_audit_2.md`

Run MAJOR + MINOR tier through the same verdict workflow. Expected: MAJOR drops from 20 → ≤5. Ship `coord_audit_2.md` with the delta table (R9 verdict → R10 verdict per feature). Any new CRITICALs get the batch-update.json treatment.

### 4. Non-Point audit (LineString + Polygon)

Once R10 digitization lands Sacred Way + the rivers (post-Maria), extend the audit harness to non-Points:

- **LineString:** compute bounding-box centroid + Hausdorff distance from authority (OSM way relation, Wikidata P625 for endpoints, Pleiades location polygon). Flag if Hausdorff > 500 m.
- **Polygon:** IoU (intersection-over-union) with authority polygon. Flag IoU < 0.5.
- Harder cases (authority only has a point for a linear entity): skip with `UNVERIFIABLE` verdict — don't force-fit.

### 5. Low-variance pass on remaining 23 UNVERIFIABLE Points

Many of these (gates, Sounion fort, Menidi tholos, Nymphs Hill) have named-feature Wikidata/Pleiades entries — the R9 sweep may have missed them. Do one targeted pass: each UNVERIFIABLE gets a 2-minute retry with expanded search terms (Greek + Latin + modern names). Promote to OK/MAJOR/CRITICAL where an authority turns up.

## Deliverables

1. Commit: ID back-port (schema + data).
2. Commit: Styra resolution with manual authorship.
3. Branch (block on Maria): Sacred Way LineString.
4. `proposals/verification_sweep_2026-04-24/coord_audit_2.md`.
5. Updated `.claude/agents/pafsa-Memory.md` with R10 notes.

Every coord edit stamps `authorship` (see JonJon's ruling in world-expansion-plan-2026-04-24.md §Amendments part 3).

— JonJon
