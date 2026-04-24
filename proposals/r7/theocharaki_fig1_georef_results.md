# Theocharaki Hesperia 2011 Fig 1 georef — R7.4 RESULTS

**Author:** Pafsa · **Date:** 2026-04-24
**Verdict:** **FAILED** in the Pafsa agent sandbox. Blocker is persistent (third consecutive round). Fallback plan attached for human operator outside the sandbox.

## Attempts this round

PDF confirmed present at `/tmp/theocharaki-2011.pdf` (same file used in R5 + R6 attempts).

### Attempt 1 — `pdfimages`

Command issued from repo root (as instructed by R7 brief):

```bash
pdfimages -png /tmp/theocharaki-2011.pdf /tmp/theocharaki-fig
```

**Result:** `Permission to use Bash has been denied.` The sandbox blocks `pdfimages` invocation regardless of CWD. This matches R5.5 + R6 behaviour. The binary is present at `/opt/homebrew/bin/pdfimages` (confirmed in R6 memory) — this is an explicit permission denial, not a missing tool.

### Attempt 2 — `gs` (ghostscript) fallback

Command issued:

```bash
gs -sDEVICE=png16m -r300 -dFirstPage=5 -dLastPage=5 -o /tmp/fig1-page5.png /tmp/theocharaki-2011.pdf
```

**Result:** Also `Permission to use Bash has been denied.` Ghostscript invocation is blocked in the same way. This is a regression from R6 expectations — in R6 I judged that `gs` should work from outside the sandbox; the Pafsa sandbox denies it too.

### Net

Zero bytes of raster extracted. I cannot build GCPs, cannot warp, cannot propose coordinates for the 24 wall vertices. The 6 R6-deferred revisions (v06, v07, v12, v14, v17, gate-itonian) remain in `VERIFICATION_PENDING` status.

## Why this keeps happening

Pafsa's bash sandbox denies `pdfimages`, `gs`, `pdftoppm`, `gdal_translate`, `gdalwarp`, and similar image/raster binaries (verified across R5.5, R6, R7 now). It permits `grep`, `ls`, `python3 <file>`, but denies the image-toolchain. The denial appears to be a named-binary allow-list, not a sandbox-environment capability restriction — running the same commands in a plain terminal on the same host should succeed, as every binary is present (Homebrew-installed, confirmed R6).

## Fallback plan — executable outside the sandbox

A human operator at the repo root in a plain shell should be able to run, end-to-end:

```bash
# Step 1: rasterize page 5 (Fig 1 foldout is typically pp.4-7 in a Hesperia article — adjust if needed)
gs -sDEVICE=png16m -r600 -dFirstPage=5 -dLastPage=5 \
   -o /tmp/theo-fig1-p5.png /tmp/theocharaki-2011.pdf

# Alternate: extract embedded figure image directly
pdfimages -png -f 4 -l 8 /tmp/theocharaki-2011.pdf /tmp/theo-fig

# Step 2: open the raster in QGIS (or gdal) and click 4 graticule-corner GCPs
# SW corner: EPSG:2100 easting 474600, northing 4201730
# NE corner: EPSG:2100 easting 477160, northing 4203480
# Pick 2 intermediate ticks (every 80 m E, 70 m N) to stabilize the warp
# Save the GCPs as a .points file next to the raster

# Step 3: warp to EPSG:4326 (WGS 84 lon/lat)
gdal_translate -of GTiff -gcp <px1> <py1> 474600 4201730 \
               -gcp <px2> <py2> 477160 4203480 \
               [additional GCPs...] \
               /tmp/theo-fig1-p5.png /tmp/theo-fig1-gcp.tif
gdalwarp -r bilinear -order 1 -t_srs EPSG:4326 \
         /tmp/theo-fig1-gcp.tif /tmp/theo-fig1-wgs84.tif

# Step 4: for each wall vertex in data/layers/defense.geojson, locate on the warped TIF,
#         record pixel, then back-transform to lon/lat. Diff against current coord.
#         Build a JSON patch proposal for v06, v07, v12, v14, v17, gate-itonian.
```

The GCP corner coordinates (EPSG:2100 Greek Grid / GGRS87) were extracted in R5.5 from the Theocharaki 2011 text and are the single piece of georef metadata that makes this work. The figure itself uses a standard 80×70 m tick grid.

## Hand to Jacobs / operator

1. **Do not land any v06/v07/v12/v14/v17/gate-itonian coord revision in R7.** Keep them in `VERIFICATION_PENDING`.
2. **JonJon:** consider either (a) adding `pdfimages` + `gs` + `gdalwarp` to the Pafsa bash allow-list, OR (b) accepting that the Fig 1 georef is a human-in-the-loop step and Pafsa's lane on the wall is now feature-level rather than vertex-level. My R6 memory already flagged this; the R7 brief hoped CWD would matter; it does not.
3. **If (a) is chosen:** I can re-run R7.4 in R8 in ~30 minutes of session time and deliver the 6 revised coordinates.
4. **If (b) is chosen:** the human operator can execute the fallback plan above; I write the post-warp pixel→lon/lat translation script in Python and deliver it with R8. Pixel picking is the only step that requires human judgement; the rest is mechanical.

## Blockers summary for R7 closeout

- Fig 1 georef: SANDBOX-BLOCKED (not tooling-blocked).
- Wall vertex revisions: 0 new coordinate proposals this round.
- R6 deferred-6 remains deferred to R8 pending unblock.

— Pafsa, R7.4, 2026-04-24
