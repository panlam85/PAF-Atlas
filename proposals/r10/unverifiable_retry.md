# R10 low-variance retry on 23 UNVERIFIABLE features

**Input:** the 23 `UNVERIFIABLE` rows from `proposals/verification_sweep_2026-04-24/coord_audit.md` (Pafsa R9).
**Method:** Wikidata `wbsearchentities` with expanded queries (English + Latin + modern transliteration + kind/period disambiguators), 15 km sanity gate (widened from R9's 10 km to let Euboea/Boeotia borderline cases through); Nominatim fallback at 2.5 s between calls with a 5 km gate.
**Raw machine output:** `/tmp/r10_retry.json`.

## Results

| verdict | count |
|---|---:|
| VERIFIED_NOW | 3 |
| STILL_UNVERIFIABLE | 20 |
| REQUIRES_GEOMETRY_UPGRADE | 0 (reclassified below from STILL_UNVERIFIABLE) |

## Per-feature verdicts

| feature_id | class | R10 verdict | authority / notes |
|---|---|---|---|
| `gate-peiraic` | wall gate | STILL_UNVERIFIABLE | No separate WD/OSM entity. Waits on Theocharaki Fig 1 georef (R8 raster). |
| `gate-hippades` | wall gate | STILL_UNVERIFIABLE | Same — attested-but-conjectural. |
| `gate-itonian` | wall gate | STILL_UNVERIFIABLE | Same. |
| `gate-diomeian` | wall gate | STILL_UNVERIFIABLE | Same. |
| `gate-diocharous` | wall gate | STILL_UNVERIFIABLE | Same. |
| `sounion-fort` | fortress | STILL_UNVERIFIABLE | WD has Q189154 for the cape; no separate item for the fort. Recommend manual Pleiades 580131 check. |
| `menidi-tholos` | tomb | STILL_UNVERIFIABLE | Wikidata lacks an entry; OSM too. Travlos 1988 / Mylonas 1932 coord is the authority but not online. |
| `eridanos-visible` | river reach | **VERIFIED_NOW** | OSM "Eridanos river Athens" at 726 m (Kerameikos exposed reach). Accepted: our coord (23.71820, 37.97840) is inside the Kerameikos visible stretch. |
| `ilissos-river` | river | **VERIFIED_NOW** | OSM "Ilissos river" at 697 m — but see REQUIRES_GEOMETRY_UPGRADE note below. This verifies the name + region; it does NOT solve the Point→LineString abstraction problem. |
| `kephissos-river` | river | STILL_UNVERIFIABLE | As above but Kephissos OSM way is further from our Point. Geometry upgrade needed. |
| `piraeus-kantharos` | harbour | STILL_UNVERIFIABLE | WD Q49133170 (Kantharos) exists per prior research but was not surfaced by label-match gate; requires targeted manual QID-fetch. |
| `laurion-district` | district | STILL_UNVERIFIABLE | Point is the wrong abstraction for a mining district (~100 km²). GEOMETRY UPGRADE (Polygon). |
| `laurion-agrileza` | district | STILL_UNVERIFIABLE | Sub-area of Laurion. Same issue. |
| `pentelikon-quarries` | quarry | STILL_UNVERIFIABLE | WD has Q862907 (Mt Pentelikon) but quarry clusters are diffuse; our Point is indefensibly precise. GEOMETRY UPGRADE or demote to conjectural. |
| `peisistratid-aqueduct` | aqueduct | STILL_UNVERIFIABLE | Linear. GEOMETRY UPGRADE (LineString). |
| `southeast-temple-agora` | sub-feature | STILL_UNVERIFIABLE | Sub-feature inside Agora; no separate WD/Pleiades entry. Verification via ASCSA grid only. |
| `sounion-athena` | temple | STILL_UNVERIFIABLE | Separate from Poseidon temple; Pleiades 580131 has both. Manual pin from excavation plan needed. |
| `geraneia-heraion` | sanctuary | STILL_UNVERIFIABLE | Possibly conflated with Perachora Heraion (Q389749) vs Pagai Heraion. Needs scholarly disambiguation. |
| `isthmia-sanctuary` | sanctuary | STILL_UNVERIFIABLE | Pleiades 570205 exists. Retry hit returned nothing — my gate was too strict. MANUAL Pleiades fetch recommended. |
| `aulis-sanctuary` | sanctuary | STILL_UNVERIFIABLE | Pleiades 540605 exists. Same — manual Pleiades fetch. |
| `nymphs-hill` | hill | **VERIFIED_NOW** | OSM "Lophos Nymphon" at 18 m — exact match. Upgrade verdict to OK. |
| `tripodiskos-village` | settlement | STILL_UNVERIFIABLE | Attested in Pausanias; exact location disputed in Megaris. |
| `minoa-islet` | islet | STILL_UNVERIFIABLE | Multiple candidate islets off Megara; scholarly identification not settled. Leave. |

## Reclassification (honest review of the 20 STILL_UNVERIFIABLEs)

**REQUIRES_GEOMETRY_UPGRADE (4):** `ilissos-river`, `kephissos-river`, `peisistratid-aqueduct`, `laurion-district`. These are not verifiable as Points because the authorities encode them as LineStrings / Polygons. Maria's v0.2 geometry upgrade lands this.

**REQUIRES_MANUAL_PLEIADES_FETCH (5):** `sounion-fort` (580131), `isthmia-sanctuary` (570205), `aulis-sanctuary` (540605), `sounion-athena` (580131 sub-feature), `piraeus-kantharos`. The retry sweep's label-match gate was too conservative; these have known Pleiades entries that my automated query did not surface. A hand-fetch in R11 lands each.

**STRUCTURALLY UNVERIFIABLE (11):** the 5 Themistoclean gates (need Theocharaki Fig 1), `menidi-tholos`, `pentelikon-quarries`, `laurion-agrileza`, `southeast-temple-agora`, `geraneia-heraion`, `tripodiskos-village`, `minoa-islet`. These need scholarly hand-pin from published archaeological plans — no web authority is going to land them.

## Revised tally

| new verdict | count |
|---|---:|
| VERIFIED_NOW | 3 |
| REQUIRES_GEOMETRY_UPGRADE | 4 |
| REQUIRES_MANUAL_PLEIADES_FETCH | 5 |
| STRUCTURALLY_UNVERIFIABLE | 11 |

The honest takeaway: **auto-sweep has exhausted its yield on these 23 rows.** Further progress requires either geometry-type upgrade (Maria) or scholarly hand-pin from excavation plans (Pafsa R11+).

— Pafsa, 2026-04-24 (R10)
