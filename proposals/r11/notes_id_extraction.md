# R11 — Notes-buried ID extraction sweep

**Date:** 2026-04-24 (Pafsa Round 11, Job 1)
**Scope:** Extract Pleiades / Wikidata IDs that are present in `properties.notes` free text
but missing from the structured `pleiades_id` / `wikidata_qid` fields.
**Read-only** against `data/layers/*`. Output is proposal-only; Jacobs merges via the
companion `notes_id_extraction_backport.json`.

## Methodology

1. Walk every feature in `data/layers/*.geojson` (excluding `camera_path*`).
2. For each feature, regex-scan `properties.notes` for:
   - `pleiades.stoa.org/places/(\d+)` or `Pleiades\s*(?:ID\s*)?[:#]?\s*(\d+)` — candidate
     when `properties.pleiades_id` is null/missing.
   - `wikidata.org/(?:wiki|entity)/(Q\d+)` or bare `\bQ\d{3,9}\b` — candidate when
     `properties.wikidata_qid` is null/missing.
3. For each candidate hit, fetch the authority record:
   - Pleiades JSON: `https://pleiades.stoa.org/places/<id>/json` → `reprPoint`, title.
   - Wikidata JSON: `https://www.wikidata.org/wiki/Special:EntityData/<QID>.json` →
     P625 coord, English label.
4. Verdict = `BACK_PORT` only when **both** hold:
   - Authority label semantically matches the feature (same site, not just nearby).
   - Coord drift between feature centroid and authority coord ≤ 5 km (the Stream-A gate).
5. Otherwise `REJECT`, with reason recorded.

## Candidates found

4 candidates across 4 features.

| feature_id | layer | extracted_id | authority | label match? | coord drift (m) | recommended action |
|---|---|---|---|---|---:|---|
| `sounion-fort` | defense | `580086` | Pleiades | partial — pin = Temple of Poseidon, feature = the 413/12 BCE fortification enclosing it (Thuc. 8.4). Same headland, co-located by intent. | 98 | **BACK_PORT** (with caveat below) |
| `piraeus-kantharos` | infrastructure | `579966` | Pleiades | yes — "Kantharos Limen" = Κάνθαρος λιμέν, the main commercial harbour. | 177 | **BACK_PORT** |
| `laurion-district` | infrastructure | `Q985449` | Wikidata | yes — "Laurium" = Laureotike mining district. Wikidata classifies P31=mountain, but the entity is the named district / mining region; aliases include "Lavrio". Notes already cite this QID. | 734 | **BACK_PORT** |
| `corinth-polis` | settlements | `Q103011` | Wikidata | yes — "Corinth", but Q103011 = **modern** city of Corinth, not the Archaic/Classical polis. Stored coord is on the ancient agora (Archaia Korinthos). | 5374 | **REJECT** — notes already explicitly reject this QID; ancient site is a separate entity (cf. Q102888 Ancient Corinth). |

## Sources fetched (cite per Pafsa rules)

- Pleiades 580086 — Temple of Poseidon at Sounion: <https://pleiades.stoa.org/places/580086/json> (reprPoint `[24.0246, 37.6502]`, placeType `temple-2`).
- Pleiades 579966 — Kantharos Limen: <https://pleiades.stoa.org/places/579966/json> (reprPoint `[23.6370, 37.9416]`).
- Wikidata Q985449 — Laurium: <https://www.wikidata.org/wiki/Special:EntityData/Q985449.json> (P625 `[24.038, 37.7273]`, P31=Q819435 mountain, alias "Lavrio").
- Wikidata Q103011 — Corinth: <https://www.wikidata.org/wiki/Special:EntityData/Q103011.json> (P625 `[22.927222, 37.938611]`, P31=Q515 city; this is the modern city, not the ancient polis).

## Caveats per BACK_PORT row

- **sounion-fort → pleiades 580086.** Pleiades has no distinct place record for the
  fortification circuit; 580086 represents the Doric Temple of Poseidon (444–440 BCE) on
  the same headland. The 413/12 BCE fortress (Thuc. 8.4) was built explicitly to enclose
  the sanctuary, so the temple pin co-locates with the fortress (98 m drift, which is
  within the temple-precinct dimension). Recommend back-porting `pleiades_id="580086"`
  but adding a `notes` clarification on merge that the authority pin = temple within the
  fortified circuit, not the fortification itself. Stored geometry/coord stays.
- **piraeus-kantharos → pleiades 579966.** Clean match. 177 m offset is harbour-basin
  centroid vs Pleiades reprPoint, well within `piraeus-zea` etc. precedent (R11-A MINOR
  list documents the same pattern at ~951 m).
- **laurion-district → wikidata Q985449.** 734 m drift is the polygon-centroid vs
  WD-mountain-pin offset for a ~168 km² polygon — expected. Notes already name the QID;
  this is purely lifting it into the structured field.

## Statistics

| | n |
|---|---:|
| candidates extracted from notes | 4 |
| BACK_PORT (verified) | 3 |
| REJECT | 1 |

## Handoff

Jacobs: see `notes_id_extraction_backport.json` for the merge payload (3 rows). Pafsa
remains read-only against `data/layers/*`; this file is the audit trail and the JSON
is the patch.
