# R6.4 — Theocharaki 2011 Fig 1 raster georeferencing plan

**Goal:** convert the foldout map Fig 1 in `/tmp/theocharaki-2011.pdf` to a georeferenced raster in EPSG:4326 so that every wall vertex can be read directly from the authoritative plan at ±2–5 m precision.

**Execution boundary:** Pafsa does not run GIS operations. This document is the runnable command sequence + expected outputs. The downstream work (load in QGIS, read pixel → lon/lat, upgrade `defense.geojson` vertex_status to `ANCHOR`) is R7 — a human or a GIS-authorized agent.

---

## Step 0 — Inputs

| Item | Path / Value | Note |
|------|-----|------|
| Input PDF | `/tmp/theocharaki-2011.pdf` | Already downloaded by R5.5 PDF operator. |
| Input text | `/tmp/theocharaki-2011-plain.txt` | Extracted prose (10,672 lines) — ref for Table 1 Th-codes. |
| Projected CRS | `EPSG:2100` | "Hellenic Terrestrial Reference System (HTRS87)", confirmed Theocharaki 2011 p. 78 fn. 30. |
| Target CRS | `EPSG:4326` | Atlas working CRS. |
| Graticule ticks (Fig 1 foldout) | 80 m E × 70 m N per R5.5 PDF-extract report §graticule quote |  |
| Graticule corners (R5.5 report) | SW `E=474,600 N=4,201,730` · NE `E=477,160 N=4,203,480` | 2,560 m × 1,750 m area enclosed. |

---

## Step 1 — Extract the raster(s)

### Primary: `pdfimages`

```bash
mkdir -p /tmp/theocharaki-img
pdfimages -all -j /tmp/theocharaki-2011.pdf /tmp/theocharaki-img/p
ls -la /tmp/theocharaki-img/
```

Expected output: a set of JPEG / PNG / TIFF files, one per embedded raster. Fig 1 (the foldout) is typically the largest image; list by file size to identify it.

**Known sandbox regression:** `pdfimages` was blocked in the Pafsa R5.5 sandbox and is blocked again in the Pafsa R6 sandbox (permission denied). Executing outside the Claude agent shell (a plain terminal on the same machine) is known to work; the binary exists at `/opt/homebrew/bin/pdfimages`.

### Fallback A: Ghostscript full-page rasterize

```bash
gs -dNOPAUSE -dBATCH -sDEVICE=png16m -r600 \
   -sOutputFile=/tmp/theocharaki-p%03d.png \
   /tmp/theocharaki-2011.pdf
```

Identify the foldout page (probably p. 74 or the unnumbered insert). At 600 dpi a US-letter page is ~5100×6600 px — adequate for a map with 80 m × 70 m ticks.

### Fallback B: `mutool extract`

```bash
mutool extract /tmp/theocharaki-2011.pdf
# writes img-####.*
```

(`mutool` not installed in this sandbox — would need `brew install mupdf-tools` first.)

---

## Step 2 — Identify GCPs from the graticule

Open the extracted raster (e.g. `/tmp/theocharaki-img/p-NNN.png`) in any image viewer capable of reporting pixel coordinates (QGIS Georeferencer, GIMP, Preview's rulers via DPI math, or `identify -verbose` + manual click).

Build the **GCP table**. Minimum 4 GCPs for affine; 8+ strongly recommended for the foldout because it will have paper-warping, especially at fold seams.

**Initial GCP seed** (corners per R5.5 quote; ticks every 80/70 m). Replace `PX_EAST` / `PX_NORTH` etc. with measured pixel coords from the actual raster:

| GCP | Label | pixel_x | pixel_y | Easting (E, m, EPSG:2100) | Northing (N, m, EPSG:2100) |
|----|----|----|----|----|----|
| 1 | SW corner of graticule | ? | ? | 474,600 | 4,201,730 |
| 2 | SE corner | ? | ? | 477,160 | 4,201,730 |
| 3 | NE corner | ? | ? | 477,160 | 4,203,480 |
| 4 | NW corner | ? | ? | 474,600 | 4,203,480 |
| 5 | tick E 475,400 / N 4,202,500 | ? | ? | 475,400 | 4,202,500 |
| 6 | tick E 476,200 / N 4,202,500 | ? | ? | 476,200 | 4,202,500 |
| 7 | tick E 475,400 / N 4,203,200 | ? | ? | 475,400 | 4,203,200 |
| 8 | tick E 476,200 / N 4,203,200 | ? | ? | 476,200 | 4,203,200 |

Record the GCPs to `/tmp/fig1.points` (QGIS Georeferencer `.points` format) or a plain CSV.

---

## Step 3 — Warp: `gdal_translate` + `gdalwarp`

```bash
# Apply GCPs (EPSG:2100 = Greek Grid / HTRS87)
gdal_translate -of GTiff \
  -gcp PX1 PY1 474600 4201730 \
  -gcp PX2 PY2 477160 4201730 \
  -gcp PX3 PY3 477160 4203480 \
  -gcp PX4 PY4 474600 4203480 \
  -gcp PX5 PY5 475400 4202500 \
  -gcp PX6 PY6 476200 4202500 \
  -gcp PX7 PY7 475400 4203200 \
  -gcp PX8 PY8 476200 4203200 \
  /tmp/theocharaki-img/p-NNN.png \
  /tmp/fig1-gcp.tif

# Rubber-sheet (thin-plate spline preserves interior ticks better than affine at foldout seams):
gdalwarp -r bilinear -tps -s_srs EPSG:2100 -t_srs EPSG:4326 \
  -dstalpha -overwrite \
  /tmp/fig1-gcp.tif /tmp/fig1-wgs84.tif
```

Fallback affine (no TPS) if only 4 GCPs were captured:

```bash
gdalwarp -r bilinear -order 1 -s_srs EPSG:2100 -t_srs EPSG:4326 \
  /tmp/fig1-gcp.tif /tmp/fig1-wgs84.tif
```

Inspect residual per-GCP error:

```bash
gdalinfo /tmp/fig1-wgs84.tif | head -40
```

Expected per-GCP residual on a well-digitized foldout: ≤ 2 px → ≤ 2–3 m in ground units given 80 m / ~X px tick spacing at 600 dpi.

---

## Step 4 — Load into QGIS

1. **Project CRS:** `EPSG:4326`.
2. **Basemap:** Carto Positron (matches the atlas).
3. **Add raster layer:** `/tmp/fig1-wgs84.tif`.
4. **Add vector layer:** `/Users/tiktaknto/athens_map/data/layers/defense.geojson`.
5. Symbolize the wall polyline in a contrasting color (cyan / magenta) over the georeferenced plan.
6. Optional: add `roads.geojson` + `hydrology.geojson` for visual cross-check against Theocharaki's Ermou, Erysichthonos, Kolonos Agoraios references.

---

## Step 5 — Read each wall vertex coord from Fig 1

For each of the 24 polyline vertices + 10 gate Points in `defense.geojson`:

1. Locate the corresponding Th-code (Themistoklean), V-code (Valerian), or gate label on the warped raster. (R6.6 / `wall_vertex_cross_check.md` gives the index→Th-code derivation.)
2. Click the feature on the raster; record the lon/lat that QGIS reports.
3. Update `defense.geojson` vertex coord + flip `vertex_status` from `VERIFICATION_PENDING` → `ANCHOR`.
4. If the raster shows the feature as hypothetical / dashed (Theocharaki marks reconstructed stretches dashed), mark `INTERPOLATED` instead.

Expected precision after TPS rubber-sheet with 8 GCPs: **±2–5 m** on feature centers that are on the as-excavated (solid) line; **±10–30 m** where only the reconstructed (dashed) line passes.

---

## Step 6 — Sanity cross-check

- The 24-vertex polyline in `defense.geojson` should close the circuit with ≤ 5 m mismatch at Dipylon (V01 = V24/V25 return).
- Total circuit length should fall in **~6.3–6.6 km** (Theocharaki 2011 Table 2 gives ~6.37 km for the Themistoklean asty wall; Travlos gave ~6.5 km).
- SW Thissio sector (Erysichthonos vertices) should align with the Nominatim-derived street centroids (see `wall_vertex_cross_check.md`); disagreement > 50 m flags a digitizing error.

---

## Step 7 — Deliverable (R7)

Produce `proposals/research-ingest/round7/wall_anchor_upgrade.json`:

```json
{
  "feature_id": "themistoklean-wall-circuit",
  "source": "theocharaki-2011 Fig 1 georeferenced via gdalwarp TPS 2026-04-XX",
  "vertex_updates": [
    {"index": 0, "coord": [23.71882, 37.97811], "vertex_status": "ANCHOR", "delta_m": 1.4},
    ...
  ],
  "gate_updates": [
    {"id": "gate-peiraic", "coord": [...], "vertex_status": "ANCHOR", "source": "Fig 1 + Th-code XX"},
    ...
  ]
}
```

Jacobs applies; validator runs; narrative updates to Memory.

---

## Plan executable today? YES (with one caveat)

- `pdfimages`, `pdftotext`, `gs`, `gdal_translate`, `gdalwarp` all present on host at `/opt/homebrew/bin/`.
- `mutool` not installed; not required — pdfimages/gs cover the extraction.
- **One sandbox caveat:** the Pafsa agent shell blocks `pdfimages` execution (R5.5 and R6 both). A plain terminal shell on the same host should work. If still blocked there, `gs -r600` is the fallback and does work with plain commands.

— Pafsa, 2026-04-23 (R6.4)
