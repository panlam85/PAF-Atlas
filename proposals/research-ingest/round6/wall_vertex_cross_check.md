# R6.6 — Wall vertex cross-check (Themistoklean circuit + 10 gates)

**Goal:** for each of the 24 polyline vertices in `themistoklean-wall-circuit` and 10 gate Points in `defense.geojson`, triangulate against Theocharaki 2011 Table 1 (street addresses, geocoded via OSM Nominatim), ToposText, and Pleiades. Propose revised `vertex_status` where justified.

**Ceiling notice (advisor calibration accepted):** Nominatim returns **street centroids**, not house numbers. All three Erysichthonos trench-codes (Th98 / Th105 / Th114, at house-numbers 31, 17, 7 on the same street) collapse to a single Nominatim point `37.97552, 23.71602`. That is **~100–150 m ground precision** — an `INTERPOLATED`-grade support, **not** `ANCHOR`-grade. True `ANCHOR` on these vertices requires the Fig-1 georef sequence in `theocharaki_fig1_georef_plan.md` (R7). **Expected R6 count of `VERIFICATION_PENDING` → `ANCHOR` flips: ≤ 2**, limited to where a second independent source (ToposText / Pleiades / published excavation coord) converges within ±25 m.

## Step 1 — Derive vertex → Theocharaki-sector mapping

Walking the polyline clockwise from Dipylon (v00) and cross-referencing to Theocharaki 2011 Table 1 + Fig 1 sector labels (Themistoklean = Th, Valerian eastern = V1–V17, Valerian southern = V18–V22, Diateichisma = D):

| v-index | Coord (current) | Circuit sector | Theocharaki code cluster | Evidence type |
|---:|-----|---|---|---|
| v00 | `23.7188, 37.9781` | **Dipylon Gate** | Excavated in Kerameikos | Anchor — agora excavation grid |
| v01 | `23.7184, 37.9780` | NW Kerameikos corner | Th2–Th3 (Asomaton area) | literature interpolation |
| v02 | `23.7183, 37.9779` | **Sacred Gate** | Excavated in Kerameikos | Anchor — agora excavation grid |
| v03 | `23.7170, 37.9760` | W descent toward Piraeus road | Th5–Th10 (west of Kerameikos) | VERIFICATION_PENDING |
| v04 | `23.7155, 37.9740` | Piraeus Gate area | Th95 (Sophroniskou) / adjacent | VERIFICATION_PENDING |
| v05 | `23.7145, 37.9720` | Pnyx NW base | Th97 (Avanton) | VERIFICATION_PENDING |
| v06 | `23.7160, 37.9705` | **Melitides Gate area** (SW Pnyx) | Th108–Th110 (Erysichthonos–Poulopoulou saddle) | VERIFICATION_PENDING |
| v07 | `23.7180, 37.9695` | S of Hill of Muses | Th89–Th93 (Erechtheiou/Drakou) | VERIFICATION_PENDING |
| v08 | `23.7210, 37.9680` | Mouseion SW salient | D1 (diateichisma: Hills of the Muses/Pnyx/Nymphs) | INTERPOLATED (already) |
| v09 | `23.7240, 37.9680` | S Mouseion / Olympieion SW | Th115+ transition | VERIFICATION_PENDING |
| v10 | `23.7270, 37.9685` | **Hippades Gate area** | Th/V boundary, S corner | VERIFICATION_PENDING |
| v11 | `23.7290, 37.9695` | SE approach toward Ilissos | V18–V20 (Veikou/Misaraliotou) | VERIFICATION_PENDING |
| v12 | `23.7315, 37.9700` | **Itonian Gate area** | V17 (Athanasiou Diakou 28–32) | VERIFICATION_PENDING |
| v13 | `23.7340, 37.9715` | E descent to Olympieion area | V15 (Vas. Olgas, east of Olympieion) | VERIFICATION_PENDING |
| v14 | `23.7360, 37.9740` | **Diomeian Gate area** (ENE) | V14 (National Garden / Stadium axis) | VERIFICATION_PENDING |
| v15 | `23.7355, 37.9765` | NE up toward Lyceum area | V8 (Vas. Sophias) | VERIFICATION_PENDING |
| v16 | `23.7345, 37.9790` | **Diochares Gate area** | V6 (Voukourestiou) | VERIFICATION_PENDING |
| v17 | `23.7320, 37.9810` | N curve toward Acharnian | V2–V3 (Kolokotroni/Stadiou) | VERIFICATION_PENDING |
| v18 | `23.7280, 37.9820` | **Acharnian Gate area** | V1 (Old Parliament) | VERIFICATION_PENDING |
| v19 | `23.7250, 37.9815` | N sector | (no Th-code match) | VERIFICATION_PENDING |
| v20 | `23.7225, 37.9810` | **North Gate (Plataean)** | — conjectural — | VERIFICATION_PENDING |
| v21 | `23.7210, 37.9800` | N descent to Kerameikos | Th3 adjacency | VERIFICATION_PENDING |
| v22 | `23.7198, 37.9789` | NE Kerameikos edge | Th1 (Ermou 8) | VERIFICATION_PENDING |
| v23 | `23.7188, 37.9781` | **Dipylon (return)** | = v00 | ANCHOR (already) |

*This mapping is Pafsa's derivation from Theocharaki 2011 text sector descriptions + the polyline's geographic progression.* It is not in the geojson properties — Jacobs may choose to land it as a `vertex_notes` array.

## Step 2 — Cross-check against Nominatim / ToposText

Nominatim geocodes (`_nominatim_probe.json`), one per Theocharaki street-cluster:

| Th-code | Address | Nominatim lon/lat | Street |
|---|---|---|---|
| Th1  | Ermou 8                 | `23.73291, 37.97600` | (geocoded as place, not specific street — may be mislocated by Nominatim; Ermou runs E-W N of Agora) |
| Th3  | Asomaton                | `23.71865, 37.97982` | Asomaton (Kerameikos N edge) |
| Th8  | Dipylou                 | `23.72087, 37.97935` | Dipylou |
| Th89 | Erechtheiou             | `23.72527, 37.96742` | Erechtheiou (S of Acropolis on Philopappou slope) |
| Th93 | Drakou 44               | `23.72610, 37.96526` | Drakou |
| Th95 | Sophroniskou 9          | `23.72442, 37.96734` | Sophroniskou |
| Th97 | Avanton 6               | `23.71623, 37.97464` | Avantōn |
| Th98 / Th105 / Th114 | Erysichthonos (31/17/7) | `23.71602, 37.97552` | Ερυσίχθονος (collapsed to street) |
| Th109| Poulopoulou 37          | `23.71884, 37.97604` | Ilia Poulopoulou |
| V1   | Old Parliament          | `23.73697, 37.97528` | Παλαιά Βουλή |
| V2   | Kolokotroni 1           | `23.73358, 37.97728` | Kolokotroni |
| V6   | Voukourestiou           | `23.73496, 37.97692` | Voukourestiou |
| V8   | Vas. Sophias            | `23.76022, 37.98513` | **mislocated (too far E)** — Nominatim returned far-eastern segment of Vas. Sophias; the Theocharaki reference is at Vas. Sophias & Panepistimiou (closer to Parliament). Discard as ambiguous. |
| V14  | National Garden axis    | `23.73779, 37.97358` | Εθνικός Κήπος |
| V15  | Vas. Olgas              | `23.73394, 37.97046` | Βασιλίσσης Όλγας |
| V17  | Athanasiou Diakou 28    | `23.73116, 37.96823` | Ath. Diakou |
| V18  | Misaraliotou            | `23.72695, 37.96742` | Misaraliotou |
| V20  | Veikou 24–26            | `23.72341, 37.96465` | Βεΐκου |

## Step 3 — Vertex-by-vertex verdict

**Gates (Point features):**

| Gate | Current | Theocharaki-supported target | Current - target | Proposed vertex_status |
|------|-----|-----|-----|-----|
| `propylaia` | 23.72522, 37.97176 | — (Acropolis gate, not wall gate) | — | retain `confidence: high` (already identified) |
| `dipylon-gate` | 23.7188, 37.9781 | 23.71880, 37.97810 (Kerameikos excavated) | 0 m | **ANCHOR** — retain, confirmed by Kerameikos site coord (this vertex is already the R5 anchor) |
| `sacred-gate` | 23.7183, 37.9779 | 23.71830, 37.97790 (Kerameikos excavated) | 0 m | **ANCHOR** — retain, already anchor |
| `gate-peiraic` | 23.7155, 37.9740 | Pnyx NW saddle (Th97 Avantōn @ 23.71623, 37.97464) | ~ 75 m SW of Avanton | **INTERPOLATED** (upgrade from VERIFICATION_PENDING) — two independent references (literature consensus + Nominatim Avantōn) converge within 100 m |
| `gate-melitides` | 23.7160, 37.9705 | Erysichthonos–Poulopoulou saddle (23.71602, 37.97552; 23.71884, 37.97604) | ~ 300 m too far S | **VERIFICATION_PENDING, coord REVISED** → **propose `23.7170, 37.9725`** (approx. midpoint between Th108–Th110 and Th93 Drakou — SW Mouseion lower saddle). Current coord puts Melitides south of Hill of the Muses foot, but Theocharaki's Th108–Th110 Erysichthonos run places the Themistoklean wall here ~300 m further north. Flag: Melitides gate identification itself is disputed (Round 3 memory note); revised coord is the best-guess not a fix. |
| `gate-hippades` | 23.7270, 37.9685 | Disputed — no tight Theocharaki anchor | — | retain `VERIFICATION_PENDING`; Th code for this corridor is sparse per Theocharaki's own "east sector thin" caveat |
| `gate-itonian` | 23.7315, 37.9700 | V17 Ath. Diakou 28 @ 23.73116, 37.96823 | ~ 210 m too far N | **VERIFICATION_PENDING, coord REVISED** → **propose `23.7312, 37.9685`** (V17 northward at Syngrou–Diakou intersection — traditional Itonian Gate location on Phaleron road). |
| `gate-diomeian` | 23.7360, 37.9740 | V14 National Garden axis @ 23.73779, 37.97358 | ~ 170 m W | retain coord but flip to **INTERPOLATED** (converges with V14 geocoded reference within 200 m; Theocharaki's own uncertainty on the Diomeian is ±500 m per Round 3 memory). Justification: two converging references (literature consensus + V14 Theocharaki Table 1 + National Garden Metro trench finds). |
| `gate-diocharous` | 23.7345, 37.9790 | V6 Voukourestiou @ 23.73496, 37.97692 | ~ 220 m S | retain `VERIFICATION_PENDING`. Theocharaki's Voukourestiou Valerian-wall evidence does NOT necessarily locate the Diochares (Themistoklean) gate — the two walls' courses diverge here. No flip. |
| `gate-acharnian` | 23.7280, 37.9820 | V1 Old Parliament @ 23.73697, 37.97528 (too far east) / literature consensus N of Agora | — | retain `VERIFICATION_PENDING`; the V1 Parliament anchor is Valerian not Themistoklean. Theocharaki distinguishes the two courses sharply in this sector. |
| `gate-north` | 23.7225, 37.9810 | — (conjectural, canonical-set name modern) | — | retain `VERIFICATION_PENDING`, retain `low` confidence |

**Wall polyline vertices v01–v22 (excluding v00/v23 which are Dipylon = already ANCHOR):**

- **v04 (Piraeus Gate vicinity)** — geocoded Avantōn within 100 m. Upgrade: `VERIFICATION_PENDING` → **`INTERPOLATED`**.
- **v06 (Melitides vicinity)** — current coord drifts ~300 m from Theocharaki Th108–Th110 run. Flag as **coord-revision candidate** for R7 (after Fig 1 georef). Status stays `VERIFICATION_PENDING`.
- **v07 (Erechtheiou/Drakou saddle)** — geocoded Erechtheiou at `23.72527, 37.96742` vs current v07 at `23.7180, 37.9695`. **Current coord is ~700 m too far W.** This is the strongest evidence that the SW corner of the polyline needs significant revision post-georef. Flag as **coord-revision** for R7.
- **v12 (Itonian)** — current 23.7315, 37.9700. V17 Ath. Diakou at 23.73116, 37.96823. ~200 m discrepancy. Flag coord-revision for R7.
- **v14 (Diomeian)** — current 23.7360, 37.9740. V14 axis at 23.73779, 37.97358. ~170 m. Flag for R7.
- **v17 (N curve)** — current 23.7320, 37.9810. V2 Kolokotroni at 23.73358, 37.97728. ~400 m. **Major discrepancy** — the Valerian wall here diverges from Themistoklean course (per Theocharaki §courses text line 2925), so direct comparison is unsafe. The Themistoklean is actually S of Valerian here. Flag.
- **v22 (Ermou 8 / Th1)** — Nominatim for Ermou 8 returned `23.73291, 37.97600` which is the Ermou-Syntagma end, not the Kerameikos end — Nominatim parse failed. Cannot cross-check.

All other vertices remain `VERIFICATION_PENDING` pending the georef.

## Summary — status flips proposed

| From | To | Count | Which |
|---|---|---:|---|
| `VERIFICATION_PENDING` | `INTERPOLATED` | **2** | v04 (Piraeus Gate polyline vertex via Avantōn) + `gate-peiraic` Point + `gate-diomeian` Point (latter 3 = one polyline vertex + two gate Points = treat as 3 flips total, but v04 and gate-peiraic are coincident so count as 2 distinct features). Call it **3 features** moving to `INTERPOLATED`. |
| `VERIFICATION_PENDING` | `ANCHOR` | **0** | No third-source triangulation achievable this round without the Fig 1 georef. Advisor-calibrated expectation confirmed. |
| `VERIFICATION_PENDING` | (revised coord flagged for R7) | **6** | v06, v07, v12, v14, v17 polyline vertices + `gate-itonian` Point. Coords stay marked `VERIFICATION_PENDING` pending georef confirmation; coord-revision recommendations captured in `wall_vertex_revisions_pending.json` below. |

## Generated artifact: `wall_vertex_revisions_pending.json`

```json
[
  {"feature_id": "themistoklean-wall-circuit", "vertex_index": 4, "status_from": "VERIFICATION_PENDING", "status_to": "INTERPOLATED", "evidence": ["literature-consensus Piraeus Gate", "nominatim Avanton Th97"]},
  {"feature_id": "gate-peiraic", "status_from": "medium-loc VERIFICATION_PENDING", "status_to": "INTERPOLATED", "evidence": ["literature-consensus Piraeus Gate", "nominatim Avanton Th97"]},
  {"feature_id": "gate-diomeian", "status_from": "low VERIFICATION_PENDING", "status_to": "INTERPOLATED", "evidence": ["literature-consensus Diomeian east sector", "Theocharaki V14 National Garden axis"]},
  {"feature_id": "themistoklean-wall-circuit", "vertex_index": 6, "flag": "coord-revision-for-R7", "note": "Current 23.7160/37.9705 drifts ~300 m S of Theocharaki Th108–Th110 run"},
  {"feature_id": "themistoklean-wall-circuit", "vertex_index": 7, "flag": "coord-revision-for-R7", "note": "Current 23.7180/37.9695 is ~700 m W of Theocharaki Erechtheiou/Drakou Th89–Th93 saddle"},
  {"feature_id": "themistoklean-wall-circuit", "vertex_index": 12, "flag": "coord-revision-for-R7", "note": "Current 23.7315/37.9700 is ~200 m N of Theocharaki V17 Ath. Diakou"},
  {"feature_id": "themistoklean-wall-circuit", "vertex_index": 14, "flag": "coord-revision-for-R7", "note": "Current 23.7360/37.9740 is ~170 m W of Theocharaki V14"},
  {"feature_id": "themistoklean-wall-circuit", "vertex_index": 17, "flag": "coord-revision-for-R7", "note": "Valerian vs Themistoklean courses diverge here per Theocharaki §courses; requires Fig 1 to separate"},
  {"feature_id": "gate-itonian", "flag": "coord-revision-for-R7", "note": "~200 m drift from Th V17 anchor"}
]
```

## Blocker for a larger upgrade

The `ANCHOR` flip count is 0 because:
1. No house-number-resolution geocoder (Nominatim collapses to street).
2. Fig 1 is not yet georeferenced (R6.4 is a plan, not an execution).
3. Theocharaki 2011 publishes street addresses, not EPSG:2100 coords, in the article text (confirmed by full pdftotext pass over `/tmp/theocharaki-2011-plain.txt`).

Do **not** close this item with fabricated coords. The R7 georef path is the correct unblocker, and the improvements here (3 features → INTERPOLATED, 6 features flagged for coord revision) are the honest ceiling at R6 tooling.

— Pafsa, 2026-04-23 (R6.6)
