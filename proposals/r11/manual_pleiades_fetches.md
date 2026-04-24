# R11 Stream D — Manual Authority Fetches (Pafsa)

**Scope:** 5 features flagged `REQUIRES_MANUAL_PLEIADES_FETCH` in `proposals/r10/unverifiable_retry.md`. Task: fetch each nominated authority ID, compute Haversine delta vs stored coord, issue verdict.

**Headline result:** All 5 nominated authority IDs from the R10 retry proposal are WRONG — they resolve to unrelated places (or, for the Wikidata QID, to a biology article). Every primary verdict is therefore **STILL_UNVERIFIABLE (fetch returned wrong entity)**.

I did additional lookups to identify the *correct* authority IDs where possible; those are captured as **bonus recommendations** per feature. Jacobs should treat the bonus IDs as the actual back-port candidates; the R10-proposal IDs should be struck from `unverifiable_retry.md`.

Distances below computed by Haversine (equirectangular approximation with cos(mean-lat)); values rounded to nearest 100 m.

---

## 1. `sounion-fort`  (defense.geojson)

- **R10-proposed ID:** Pleiades 580131 "fort sub-feature"
- **URL fetched:** https://pleiades.stoa.org/places/580131/json
- **Authority title returned:** "Velatouri" (an ancient fort — but in Boeotia, near Oropos, not at Sounion)
- **Authority reprPoint:** [23.474286, 38.139454]
- **Stored coord:** [24.0251, 37.651]
- **Distance:** ~72.9 km
- **Verdict:** **STILL_UNVERIFIABLE** — authority ID does not correspond to Sounion; it is a different fort.
- **Bonus:** The feature's own `notes` field already cites "Pleiades 580086" which is correct. However 580086 is titled "Temple of Poseidon at Sounion" (reprPoint [24.024590, 37.650212], 150 m from stored — well within <2 km). A dedicated Pleiades entry for the *fortification wall* as a distinct place does not appear to exist; the fort is subsumed under the Poseidon-sanctuary place record. **Recommended back-port:** `pleiades_id: 580086` on `sounion-fort` with a note that 580086 is the umbrella Poseidon-sanctuary+fort record. No coord change (150 m < MINOR threshold).

---

## 2. `isthmia-sanctuary`  (sanctuaries.geojson)

- **R10-proposed ID:** Pleiades 570205
- **URL fetched:** https://pleiades.stoa.org/places/570205/json
- **Authority title returned:** "Dyme" (city in Achaea, ~130 km WSW of Isthmia)
- **Authority reprPoint:** [21.551425, 38.144625]
- **Stored coord:** [23.0, 37.918]
- **Distance:** ~129 km
- **Verdict:** **STILL_UNVERIFIABLE** — wrong place entirely.
- **Bonus:** Correct authority is Pleiades **107524051** "Temple of Poseidon at Isthmia" (https://pleiades.stoa.org/places/107524051/json), reprPoint [22.993014, 37.915733]. Distance to stored [23.0, 37.918]: ~640 m. **Recommended back-port:** `pleiades_id: 107524051`, optional MINOR coord tighten to [22.993014, 37.915733] (within the 500 m–2 km band; acceptable either way given the feature's sanctuary footprint).

---

## 3. `aulis-sanctuary`  (sanctuaries.geojson)

- **R10-proposed ID:** Pleiades 540605
- **URL fetched:** https://pleiades.stoa.org/places/540605/json
- **Authority title returned:** "Aigilia? (island)" — an island mapped between Euboea and Attika, NOT the Boeotian shore sanctuary of Artemis.
- **Authority reprPoint:** [24.168868, 38.172056]
- **Stored coord:** [23.6, 38.405]
- **Distance:** ~56.3 km
- **Verdict:** **STILL_UNVERIFIABLE** — wrong place.
- **Bonus:** I could not confirm a canonical Pleiades ID for Aulis-sanctuary-of-Artemis within this session (searches surface Trismegistos place 33343 and topostext `384236UAul` as more decisive gazetteer refs; Pleiades coverage of Aulis is uneven). **Recommended action:** leave `pleiades_id` blank on this feature until a follow-up stream can resolve it directly against Pleiades' Boeotia regional browser. Do NOT accept 540605 under any circumstances.

---

## 4. `sounion-athena`  (sanctuaries.geojson)

- **R10-proposed ID:** Pleiades 580131 "Athena temple sub-feature" (same parent as sounion-fort in the R10 proposal)
- **URL fetched:** https://pleiades.stoa.org/places/580131/json
- **Authority title returned:** "Velatouri" (Boeotian fort — no Athena-temple sub-location exists inside this record; the locations array is a single DARMC representative point)
- **Authority reprPoint:** [23.474286, 38.139454]
- **Stored coord:** [24.024, 37.653]
- **Distance:** ~72.5 km
- **Verdict:** **STILL_UNVERIFIABLE** — wrong place; R10 proposal assumed 580131 was a multi-location Sounion umbrella record, it is not.
- **Bonus:** Correct authority is Pleiades **579884** "Temple of Athena at Sounion" (https://pleiades.stoa.org/places/579884/json), reprPoint [24.027083, 37.652925]. Distance to stored [24.024, 37.653]: ~275 m. **Recommended back-port:** `pleiades_id: 579884`, no coord change (<500 m, well inside VERIFIED-unchanged band).

---

## 5. `piraeus-kantharos`  (infrastructure.geojson)

- **R10-proposed ID:** Wikidata Q49133170
- **URL fetched:** https://www.wikidata.org/wiki/Special:EntityData/Q49133170.json
- **Authority label returned:** "Molecular biology of cadherins. Preface" — a 2013 scientific review article (PubMed 23481207). No P625; the entity is not a place.
- **Stored coord:** [23.6373, 37.9432]
- **Distance:** n/a — authority entity has no coordinate.
- **Verdict:** **STILL_UNVERIFIABLE (fetch failure — QID resolves to an unrelated scholarly article, not a geographic entity).**
- **Bonus:** The feature's own `notes` field already cites "Pleiades 579966", which is correct: https://pleiades.stoa.org/places/579966/json returns title "Kantharos Limen", coord [23.636990, 37.941630]. Distance to stored [23.6373, 37.9432]: ~135 m. For Wikidata, the closest live entity is **Q82310** "Port of Piraeus" (coord [23.636127, 37.941896]) — but Q82310 is the modern port of Piraeus as a whole, not specifically the ancient Kantharos basin, so it's a coarser match; flag for scholar review before back-porting as `wikidata_id`. **Recommended back-port:** `pleiades_id: 579966` (certain). Hold `wikidata_id` pending scholar decision on Q82310 fit.

---

## Summary table

| feature_id | R10-proposed authority | fetched title | distance to stored | primary verdict | correct authority (bonus) | back-port recommendation |
|---|---|---|---|---|---|---|
| `sounion-fort` | Pleiades 580131 | "Velatouri" | ~72.9 km | STILL_UNVERIFIABLE | Pleiades 580086 (Temple of Poseidon at Sounion, 150 m) | back-port `pleiades_id: 580086`, no coord change |
| `isthmia-sanctuary` | Pleiades 570205 | "Dyme" | ~129 km | STILL_UNVERIFIABLE | Pleiades 107524051 (640 m) | back-port `pleiades_id: 107524051`, optional MINOR coord tighten to [22.993014, 37.915733] |
| `aulis-sanctuary` | Pleiades 540605 | "Aigilia? (island)" | ~56.3 km | STILL_UNVERIFIABLE | not resolved this session | leave `pleiades_id` blank; re-queue for Pleiades Boeotia browser sweep |
| `sounion-athena` | Pleiades 580131 | "Velatouri" | ~72.5 km | STILL_UNVERIFIABLE | Pleiades 579884 (Temple of Athena at Sounion, 275 m) | back-port `pleiades_id: 579884`, no coord change |
| `piraeus-kantharos` | Wikidata Q49133170 | (biology article) | n/a | STILL_UNVERIFIABLE (fetch failure) | Pleiades 579966 (Kantharos Limen, 135 m); Q82310 = Port of Piraeus (coarser, review) | back-port `pleiades_id: 579966`; hold `wikidata_id: Q82310` for scholar sign-off |

## Meta

The R10 auto-sweep's proposed IDs in this batch were generated by some ID-guessing or near-neighbour heuristic that mis-fired — 4 of 5 are valid Pleiades records but for unrelated places, and the 5th is not a geographic entity at all. R10's `unverifiable_retry.md` should be updated to strike these 5 nominations and adopt the bonus IDs recorded here (except `aulis-sanctuary`, which needs a follow-up sweep).

Also note: three of the five features (`sounion-fort`, `piraeus-kantharos`, and by inheritance the two other Sounion entries) already carry the correct Pleiades IDs inside their `notes` string — a future stream should lift `/Pleiades\s+(\d+)/` matches out of `notes` and promote them to structured `pleiades_id` fields before any further external guessing.
