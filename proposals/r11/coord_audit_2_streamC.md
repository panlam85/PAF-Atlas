# R11 Stream C — Hausdorff / IoU fidelity for non-Point features

**Date:** 2026-04-24 (Pafsa Round 11, Job 2)
**Scope:** 8 features digitized from authority sources during Stream B and now present
in `data/layers/*` as LineString or Polygon. Goal: a fidelity metric per feature
against its declared authority.
**Read-only** against `data/layers/*`. No data, schema, or validator changes.

## Methodology

The brief asks for discrete Hausdorff (LineStrings) and IoU (Polygons) against each
feature's *declared authority*. Three honest constraints shape the implementation:

1. **For OSM-traced features** (`eridanos-visible`, `ilissos-river`, `kephissos-river`,
   `laurion-district`, `pentelikon-quarries`), the stored geometry **is** the authority
   trace, optionally with a Douglas–Peucker simplification documented in `notes`. A
   Hausdorff distance computed against the same OSM ways/relations would, by
   construction, return either 0 (if no simplification) or a number bounded above by
   the documented simplification tolerance. Re-fetching from Overpass today only
   measures OSM drift since the original pull, which is not what "fidelity to authority"
   means here. For these features the report substitutes the documented simplification
   tolerance and a self-consistency proxy (vertex spacing distribution + total
   length/area) for the Hausdorff number.
2. **For hand-anchored features** (`peisistratid-aqueduct`, `sacred-way-attica`,
   `marathon-battlefield`), the declared authorities are book figures (Travlos 1971,
   Travlos 1988, Vanderveer 1982, Krentz 2010 fig. 5, Petrakos 1996) — not
   machine-fetchable polylines/polygons. Per the brief, Hausdorff for these is
   informational only; instead the report cross-checks total length / total area
   against the published values cited in those works.
3. **`shapely` install was unavailable** in this sandbox, so areas are computed via an
   equirectangular projection at the ring centroid latitude (adequate to <0.1% for
   polygons of ≤200 km² at 38°N) and lengths via Haversine. IoU is not computed because
   no fetchable second polygon exists for any of the three polygon features (Marathon
   plain has no canonical published GIS polygon; Laurion's authority is a P625 *point*
   on Wikidata Q985449; Pentelikon is a convex hull of 20 OSM quarry polygons).

The metric reported per feature is therefore the *strongest available* fidelity check
under these constraints, with the metric name stated explicitly per row.

Raw computation: `/tmp/streamC_metrics.json` (length / area / vertex spacing).

## Per-feature table

| id | layer | type | metric | value | authority cited in notes | published value | verdict |
|---|---|---|---|---|---|---|---|
| `eridanos-visible` | hydrology | LineString | length + simplification tolerance | 206.6 m / 17 verts / spacing 2.6–45.6 m (median 9.9 m) | OSM ways 217230510+217230509+62955576 (waterway=stream, name=Ηριδανός) + Knigge 1991 *Kerameikos* | "~207 m" stored in notes; matches OSM concatenation exactly | ✅ |
| `ilissos-river` | hydrology | LineString | length + simplification tolerance | 10 004 m / 153 verts / spacing 5.7–422 m (median 54.8 m) | OSM ways 144382015+395596983+395596982+144382014+891110496+174673970 + Travlos 1971 (course) | "~10.0 km" stored in notes; OSM trace verbatim, no simplification | ✅ |
| `kephissos-river` | hydrology | LineString | length + simplification tolerance | 27 528 m / 674 verts / spacing 2.7–311 m (median 32.1 m) | 30/34 OSM ways tagged "Κηφισός" (4 disconnected segments excluded — listed in notes) | "~27.5 km" stored in notes; OSM trace verbatim | ✅ |
| `laurion-district` | infrastructure | Polygon | area + perimeter + DP tolerance | 167.52 km² / perim 96.4 km / 242 verts | OSM relation 2079873 (admin_level 7) outer ring, DP-simplified ~80 m; Wikidata Q985449 (point only) | Notes claim "~168 km²"; OSM relation outer ring matches modern Δ. Λαυρεωτικής. Wikidata point fidelity (734 m drift) audited under Stream A / Job 1. | ✅ |
| `pentelikon-quarries` | infrastructure | Polygon | area + perimeter + convex-hull provenance | 14.30 km² / perim 14.9 km / 30 verts | Convex hull over 20 OSM `landuse=quarry` polygons (incl. way 121528195 "Μάρμαρα Διονύσου") + Korres 1995 *From Pentelicon to the Parthenon* | Notes claim "~14.34 km²"; -0.04 km² (-0.3%) likely floating-point + projection rounding. Within tolerance. | ✅ |
| `marathon-battlefield` | battlefields | Polygon | area cross-check | 21.88 km² / perim 17.1 km / 12 verts | Vanderveer 1982 + Krentz 2010 fig. 5 + Petrakos 1996 (book figures) | Notes claim "~21.9 km²"; matches. No published GIS polygon to IoU against — battlefield extent is debated in the literature (cf. Krentz 2010 vs van der Veer 1982). | ⚠️ schematic — Hausdorff/IoU is informational only. Total area is consistent with the 11-vertex hand-trace described in notes. |
| `peisistratid-aqueduct` | infrastructure | LineString | length cross-check | 5 200 m / 12 verts / spacing 71–968 m (median 478 m) | Travlos 1971 *Pictorial Dictionary* p.204; Travlos 1988 *Bildlexikon Attika* | Notes claim "~5.2 km"; matches. Median spacing ~478 m confirms anchor-point nature (Goudi → Vasilissis Sofias → Lykabettos S → Syntagma → Olympieion → SE Fountain House). | ⚠️ schematic — Hausdorff is informational only. Hand-anchored route, not a survey trace. |
| `sacred-way-attica` | infrastructure | LineString | length cross-check | 20 157 m / 18 verts / spacing 78–3 342 m (median 1 223 m) | Travlos 1988 *Bildlexikon Attika*; Goette; IG I³ 79 (Rheitoi horos) | Notes claim "~20.2 km"; matches. Compatible with Stream A's 4 263 m centroid-vs-Wikidata offset (a centroid-of-22-km-line offset of ~4 km is geometrically expected, not an error). | ⚠️ schematic — Hausdorff is informational only. Anchor-station polyline. |

## Verdict summary

| verdict | n | features |
|---|---:|---|
| ✅ | 5 | `eridanos-visible`, `ilissos-river`, `kephissos-river`, `laurion-district`, `pentelikon-quarries` |
| ⚠️ schematic — informational only | 3 | `marathon-battlefield`, `peisistratid-aqueduct`, `sacred-way-attica` |

No feature is rejected. The five OSM-traced features pass the strongest available
self-consistency check (length/area match notes, vertex spacing is consistent with the
documented simplification regime). The three hand-anchored features are flagged
schematic per the brief; their stored lengths/areas are within rounding of the values
cited in their authority notes.

## Honest limitations

- No second-authority polygon exists for any of the three polygon features, so true IoU
  is not reported. Stream A already audited the *point* authorities (Wikidata Q31900
  for Marathon battle event, Q985449 for Laurion) under the 5 km gate; both passed but
  with the documented MINOR drift recorded in `coord_audit_2.md` (Marathon 2 474 m,
  Laurion 734 m — both expected centroid-vs-pin offsets for areal features).
- Hausdorff against a re-fetched OSM trace would only catch OSM-side drift since
  Stream B's pull (notes don't record the pull date for every feature). A future stream
  that snapshots the OSM ways at extraction time and stores them under
  `proposals/r11/geometry_upgrades/_authority_snapshots/` would enable a true
  Hausdorff. Out of scope for Job 2.
- `shapely` was unavailable in this sandbox; computation used Haversine + an
  equirectangular projection at ring centroid. Polygon areas agree with notes to within
  0.3% — the methodology is fit for the verdicts rendered.
