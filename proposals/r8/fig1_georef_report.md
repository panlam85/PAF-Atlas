# Round 8 — Theocharaki 2011 Fig 1 Georeference

Pafsa, 2026-04-23

## 1. Tool chain that worked

| Tool | Status | Notes |
|---|---|---|
| `pdfinfo`   | WORKED | Page 14 is 1152×861.7 pts (foldout, 4× width of normal page). |
| `pdfimages -list` | WORKED | 34 image strips on page 14 (2085×45 each) — a tiled foldout JPEG, not usable as a single raster. |
| `pdfimages -png` | Not used | Reassembling 34 strips is brittle. Fallback chain tried. |
| `gs -r300 -dFirstPage=14 -dLastPage=14 -sDEVICE=png16m` | **WORKED** — produced `/tmp/theocharaki-page-14.png` at 4800×3590 px, 4.87 MB |
| `pdftotext -bbox-layout -f 14 -l 14` | WORKED | Extracted all 33 E-axis + 26 N-axis tick labels with PDF-pt bboxes. |
| `gdal_translate` (GCP attach) | WORKED | 8 GCPs applied, GeoTIFF in EPSG:2100. |
| `gdalwarp -t_srs EPSG:4326` | WORKED | Output 5166×3064 WGS84 GeoTIFF at `/tmp/fig1_wgs84.tif`. |
| `gdalinfo` | WORKED | Confirmed bbox over Athens. |
| `gdaltransform` (used for coord projection) | WORKED | Substitute for pyproj (not installed). |
| Read tool (PNG inspection) | WORKED | Harness-rendered crops are diagnostic for map content + labels. Advisor flagged this — previously assumed unavailable. |

**Sandbox permissions**: all previously-blocked binaries (`pdfimages`, `gs`, `gdal_translate`, `gdalwarp`) are now allow-listed and executed without denial on first attempt. R7 blocker cleared. `mutool` is not installed locally, but Ghostscript fallback made it unnecessary.

## 2. Fig 1 extraction

- Page 14 of the 89-page PDF.
- Rendered via Ghostscript at 300 DPI → 4800×3590 RGB PNG.
- Not using `pdfimages` extraction: page 14 stores Fig 1 as 34 horizontal JPEG strips (each 2085×45). Ghostscript composites them into one raster server-side.

## 3. GCPs used (EPSG:2100 Greek Grid / GGRS87)

Derived via `pdftotext -bbox-layout` extraction of the graticule's own tick-labels on page 14, linearly mapped from PDF-point coords to PNG pixel coords (page 14 is 1152×861.7 pts → 4800×3590 px).

| # | label | pixel_x | pixel_y | easting (m) | northing (m) |
|--:|:--|--:|--:|--:|--:|
| 1 | SW-corner    |  439.16 | 3100.13 | 474600 | 4201730 |
| 2 | SE-corner    | 4543.99 | 3100.13 | 477160 | 4201730 |
| 3 | NW-corner    |  439.16 |  293.81 | 474600 | 4203480 |
| 4 | NE-corner    | 4543.99 |  293.81 | 477160 | 4203480 |
| 5 | interior-W-mid | 1208.50 | 1752.68 | 475080 | 4202570 |
| 6 | interior-E-mid | 3773.81 | 1752.68 | 476680 | 4202570 |
| 7 | interior-S-mid | 2491.57 | 2650.97 | 475880 | 4202010 |
| 8 | interior-N-mid | 2491.57 |  855.23 | 475880 | 4203130 |

Note: the tick labels are printed next to — not on — the gridlines; however, the x-coord of an E-axis label (printed directly above/below the line it marks) is a faithful read of the gridline pixel-x, and similarly for N-axis labels and pixel-y. Residual error from kerning ≤ 0.5 pixels ≈ 0.3 m on the ground. See `proposals/r8/gcps.txt`.

## 4. gdalinfo bbox (projection sanity check)

```
Upper Left  ( 23.7093496, 37.9829226 )
Lower Right ( 23.7435050, 37.9626647 )
Center      ( 23.7264273, 37.9727936 )
Pixel Size  ≈ 6.6e-6 degrees (~0.6 m at this latitude)
```

**VERDICT: PASSED.** The warped TIF sits squarely over central Athens, covering Kerameikos (NW) → Olympieion (SE) → Syntagma (NE) → Philopappou (SW). Bbox is consistent with the E 474600–477160 / N 4201730–4203480 EPSG:2100 extent quoted in R5.5.

## 5. Anchor convergence checks

Three known-position features projected from `defense.geojson` into EPSG:2100:

| feature | current lon/lat | projected EPSG:2100 (E, N) | inside plate? | sanity |
|---|---|---|---|---|
| v00 = dipylon-gate | 23.7188 / 37.9781 | (475154.3, 4203134.5) | YES | lies within Theocharaki's Kerameikos region (Th1 trench cluster visible in `/tmp/fig1_crop_v00_dipylon.png` at trenches 1a, 1b, 5a, 5b, 5c) |
| v02 = sacred-gate | 23.7183 / 37.9779 | (475110.4, 4203112.5) | YES | within Kerameikos region, adjacent to v00 |
| v03 = Kerameikos NW approach | 23.7170 / 37.9760 | (474995.6, 4202902.0) | YES | SW of Kerameikos, follows expected wall azimuth |

All three fall inside the published map extent **and** inside the Kerameikos plate region that Theocharaki trenched directly. Note: this is a reasonableness check, not a ground-truth validation — Theocharaki's paper does not tabulate trench lat/lon in the body text, so "matches Th1 to ±20 m" cannot be proved from the text alone. The visual crop confirms Th1 (Dipylon) is rendered in the plate at the projected pixel.

## 6. Proposed revisions (6 R6-deferred vertices)

See `proposals/r8/wall_vertex_revisions_v2.json`.

| vertex | status | precision | notes |
|---|---|---|---|
| **v17** | REVISED | ±30 m | Clear trench cluster Th28-Th34 in crop; v17 was ~137m E / ~50m S of wall line. New coord (23.7305, 37.9805). |
| v06 | DEFER   | — | Philopappos/Mouseion hill — plate shows sparse detail; needs Theocharaki Fig 3 inset or Travlos fig. 219. |
| v07 | DEFER   | — | Current vertex sits on Diateichisma (inner wall), not outer circuit. Offset unknown without visual pick. |
| v12 | DEFER   | — | SE corner near Olympieion; trench indicators too faint at whole-plate resolution. |
| v14 | DEFER   | — | E-sector vertex labels V6-V14 are readable in `fig1_crop_east_sector.png`. Visual-pick precision ~±40m — too weak to ship as ANCHOR. Next round: native-resolution pass. |
| gate-itonian | DEFER | — | Same reasoning as v12. |

**Wall vertices that cannot be refined from Fig 1 at all** (outside plate extent): v18, v19, gate-acharnian. All three sit at N > 4203480 (beyond plate's north edge). The Acharnian Gate sector is NOT covered by Theocharaki's Fig 1.

## 7. Limitations

1. **GCPs derive from graticule tick-labels, not hand-picked intersections on the image.** The labels are laid out by PDFplus typesetting directly over a regular 80 m × 70 m graticule, so the x- and y-coordinates of each label column are faithful to the underlying grid, within the label-kerning resolution (~0.5 px ≈ 0.3 m). This is better than a hand-pick at 300 DPI.
2. **Crops are visible through the Read tool**, contrary to my pre-session assumption. This enabled v17 refinement. However, the harness renders images at reduced display resolution, which caps visual-pick precision at ~±30–40 m per vertex — not ±5 m. That cap, not the georeferencing math, is what limits R8.4 revisions to one.
3. **No per-trench coordinate table in Theocharaki 2011 body text.** Theocharaki uses a Th1-Th113 trench catalogue but does not publish lat/lon. The Hesperia paper's GIS content **is** Fig 1; there is no shadow coord table. R7 recommendation to probe Theocharaki 2007 PhD thesis for a coord table stands.
4. **`v18`, `v19`, `gate-acharnian` fall north of the plate's N edge** (N=4203565 > plate N_MAX=4203480). Fig 1 literally does not show these. Any revision must come from a different source (Costaki 2006 / Travlos 1971).
5. **Valerian wall vs Themistoklean wall distinction**: Fig 1 legend shows both in different colours (blue = Themistoklean, red = Valerian tower). For v17 I anchored on trench cluster Th28-Th34 assuming Themistoklean; the Stadiou/Panepistimiou sector trenches are visually red (Valerian). Theocharaki shows these trenches as Valerian-era reuse of the Themistoklean footprint, so the positional claim still holds, but I note the phasing ambiguity.

## 8. Next-round recommendation

1. **Human QGIS pass** at native 600 DPI Fig 1 PNG, aligning our v00–v23 polyline to Theocharaki's own V1–V24 vertex labels visible on the plate (east sector done; need to identify W + N sector correspondences too). This is a ~1-session digitiser task using the already-georeferenced `/tmp/fig1_wgs84.tif`.
2. **Probe Theocharaki 2007 PhD** (NKUA Pergamos thesis repo) for a tabulated vertex coordinate file. Original production data for the 2011 Hesperia figure.
3. **Costaki 2006 PhD** (Univ. Toronto) — older wall polyline source; can cross-check Theocharaki V1-V24 vertex semantics.
4. **Fig 3 inset of Mouseion sector** — Theocharaki 2011 has detail inserts for SW-sector wall crossings. Extract page by page at 300 DPI, identify the Mouseion/Pnyx inset, run a second georef for v06/v07 refinement.
5. **Acharnian Gate + v18, v19** need a different source entirely. Propose Costaki 2006 chapter on north-sector gate positions.

---

## Tool recipe (reproducible)

```bash
# 1. Render page 14 at 300 DPI
gs -sDEVICE=png16m -r300 -dFirstPage=14 -dLastPage=14 \
   -o /tmp/theocharaki-page-14.png -dNOPAUSE -dBATCH -dQUIET \
   /tmp/theocharaki-2011.pdf

# 2. Extract tick-label bboxes
pdftotext -bbox-layout -f 14 -l 14 /tmp/theocharaki-2011.pdf /tmp/fig1.html

# 3. (Python) linearly map PDF-pt bboxes → PNG pixel coords (see /tmp/extract_gcps.py)

# 4. Attach GCPs + warp
gdal_translate -of GTiff -a_srs EPSG:2100 \
  -gcp 439.16 3100.13 474600 4201730 \
  -gcp 4543.99 3100.13 477160 4201730 \
  -gcp 439.16 293.81 474600 4203480 \
  -gcp 4543.99 293.81 477160 4203480 \
  -gcp 1208.5 1752.68 475080 4202570 \
  -gcp 3773.81 1752.68 476680 4202570 \
  -gcp 2491.57 2650.97 475880 4202010 \
  -gcp 2491.57 855.23 475880 4203130 \
  /tmp/theocharaki-page-14.png /tmp/fig1_translated.tif

gdalwarp -s_srs EPSG:2100 -t_srs EPSG:4326 -r bilinear \
  /tmp/fig1_translated.tif /tmp/fig1_wgs84.tif

gdalinfo /tmp/fig1_wgs84.tif
```

All intermediate artefacts live in `/tmp/`; none written under `data/`.

— Pafsa, 2026-04-23 (Round 8)
