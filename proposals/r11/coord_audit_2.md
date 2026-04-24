# R11 Stream A — coord_audit_2

**Date:** 2026-04-24 (Pafsa Round 11, Stream A only)
**Scope:** Re-run of R9 `proposals/verification_sweep_2026-04-24/coord_audit.md` against features that now carry back-ported authority IDs from R10 (`proposals/r10/id_backport.json`).
**Read-only** against `data/layers/*`. No schema, validator, or data changes.

## Methodology

1. Walk every feature in `data/layers/*.geojson` (excluding `camera_path*`) whose properties include `wikidata_qid` OR `pleiades_id`. Features without either were covered by R9 and are skipped this pass.
2. ID-first authority fetch — no label-search, no Nominatim fallback:
   - Wikidata: `https://www.wikidata.org/wiki/Special:EntityData/<QID>.json` → `claims.P625[0].mainsnak.datavalue.value`.
   - Pleiades: `https://pleiades.stoa.org/places/<id>/json` → `reprPoint`.
   - Primary authority = Wikidata when present; Pleiades as fallback. Both fetched when both IDs are set (for cross-check log in raw JSON).
3. Stored coord = feature geometry centroid (for non-Point features — LineString / Polygon / MultiPolygon). For the Kerameikos trio (`kerameikos`, `kerameikos-centre`, `rundbau-tumulus`) and other Points, centroid equals the stored coord.
4. Haversine distance in metres.
5. Bucket thresholds (per the R11-A brief, 5 km gate):
   - `OK` < 500 m
   - `MINOR` 500 m – 5 km
   - `MAJOR` > 5 km
   - `UNVERIFIABLE` — authority fetch failed, no coord returned, or no stored coord.
6. Rate discipline: 1 req/s per authority, 3 attempts with 1.5 s backoff, give up silently to UNVERIFIABLE on the third failure. UA string identifies the audit.

Raw machine output: `/tmp/r11_coord_audit_2.json` (same shape as `proposals/r10/id_backport.json`).

## Coverage

60 features carry a back-ported authority ID and were audited this pass:

| layer | n |
|---|---:|
| battlefields | 1 |
| confidence_zones | 3 |
| culture | 4 |
| defense | 8 |
| funerary | 5 |
| infrastructure | 7 |
| sanctuaries | 9 |
| settlements | 19 |
| terrain | 4 |
| **total** | **60** |

Features without `wikidata_qid` and without `pleiades_id` are out-of-scope for R11-A (they were the R9 long-tail of wall circuits, sub-features, extended hydrology, conjectural gates, etc. — to be revisited in a later stream once geometries or IDs stabilise).

## Summary — R9 → R11 comparison

R9 used finer-grained thresholds (`OK<50`, `MINOR 50–200`, `MAJOR 200–1000`, `CRITICAL>1000`, `UNVERIFIABLE`). R11-A uses the coarser 5 km gate prescribed in the brief. For a like-for-like comparison I restate both under the R11 bucket scheme:

| bucket (R11 thresholds) | R9 (83 feats, all layer pts) | R11-A (60 feats, ID-bearing only) |
|---|---:|---:|
| OK (<500 m) | 43 | 49 |
| MINOR (500 m – 5 km) | 14 | 11 |
| MAJOR (>5 km) | 3 | **0** |
| UNVERIFIABLE | 23 | **0** |
| **total** | **83** | **60** |

Headline: **MAJOR dropped from 3 (R11-threshold reading of R9) / 20 (R9 native >200 m reading) → 0.** UNVERIFIABLE dropped from 23 → 0 — every ID-bearing feature resolved on its stored QID or Pleiades ID.

The R9 MAJOR-distance offenders that were in-scope (CRITICAL rows >5 km in the original report) have all been corrected by R10's back-port and subsequent coord-resolution commits (`d6e3f69` styra-polis, plus the coord fixes bundled into `2e010b5`). The layer coordinates now agree with the authority P625 / reprPoint for those features.

## MAJOR + UNVERIFIABLE

**None.** 0 MAJOR, 0 UNVERIFIABLE in the ID-bearing subset.

## MINOR rows (500 m – 5 km) — documented scholarly disagreements

All 11 MINOR rows were already flagged in R9 §"Do NOT auto-apply (scholarly judgement calls)" and §"Systemic patterns". They are ancient-site vs modern-toponym disagreements where the stored atlas coord is the defensible pin. Listed here for completeness, not for action:

| feature_id | layer | dist (m) | authority | note |
|---|---|---:|---|---|
| `sacred-way-attica` | infrastructure | 4263 | wikidata:Q16737685 | LineString (~22 km long); centroid vs WD point. Expected offset; not an error. |
| `marathon-battlefield` | battlefields | 2474 | wikidata:Q31900 | Q31900 is the event; P625 is WD's event pin, not ours. Keep stored. |
| `athens-asty` | settlements | 965 | wikidata:Q1524 | Acropolis/asty centre vs modern Athens centroid. Keep stored. |
| `haliartos-polis` | settlements | 963 | wikidata:Q359627 | ancient acropolis vs modern village. Keep stored. |
| `piraeus-zea` | infrastructure | 951 | wikidata:Q15940472 | Zea harbour basin vs WD port pin. Keep stored. |
| `eretria-polis` | settlements | 915 | wikidata:Q320367 | ancient agora vs modern town centre. Keep stored. |
| `orchomenos-boeotia` | settlements | 853 | wikidata:Q543895 | ancient acropolis. Keep stored. |
| `lechaion-harbour` | infrastructure | 809 | wikidata:Q57961021 | harbour basin centroid. Keep stored. |
| `thespiai-polis` | settlements | 731 | wikidata:Q12877906 | ancient site vs modern village. Keep stored. |
| `phyle-fortress` | defense | 579 | wikidata:Q2089186 | fortress acropolis vs WD generic. Keep stored. |
| `plataia-polis` | settlements | 535 | wikidata:Q742538 | ancient Plataia. Keep stored. |

## Honest assessment

The brief's success criterion was "MAJOR count ≤ 5." R11-A achieves 0. Nothing surprised me on the downside.

One mild surprise on the *upside*: several former R9 CRITICAL rows now register 0 m distance (`pagai-port`, `nisaia-harbour`, `akraiphia-ptoion`, `geraistos-sanctuary`, `kopai-settlement`, `tanagra-polis`, `styra-polis`). This means R10 did more than back-port IDs — it also applied the recommended coord corrections for several poleis where there was no ancient-vs-modern ambiguity. Commit log confirms: `d6e3f69 fix(data): styra-polis coord resolution`, and the coords visible in today's `data/layers/settlements.geojson` for the above features match the WD P625 to six-decimal precision. Good.

## Authority-side changes discovered

- **None verified as drift.** Every QID and Pleiades ID fetched returned the same coordinate R9 / R10 recorded (within floating-point precision).
- No P625 deprecations encountered; no Pleiades `reprPoint` changes on the 15 pleiades_id-bearing features re-checked.
- All 60 authority fetches returned 200 on the first attempt; zero retries, zero 404s.

## Out-of-scope reminder (not touched this pass)

The following classes remain unverified by any authority and are documented in R9 as requiring other instruments than a Wikidata/Pleiades ping:

- Themistoclean wall gates without Wikidata entities (`gate-peiraic`, `gate-hippades`, `gate-itonian`, `gate-diomeian`, `gate-diocharous`) — require Theocharaki georef (Pafsa R8 pipeline).
- Extended-geometry features mispinned as Points (rivers, aqueducts, Laurion district).
- Sub-features inside parent polygons (`south-stoa-agora`, `southeast-temple-agora`, `sounion-athena`, etc.).

These remain candidates for future streams (R11-B/C/D, not this one).

— Pafsa, R11 Stream A, 2026-04-24
