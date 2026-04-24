# Theocharaki 2011 Coordinate Extraction — Research Pass

**Date:** 2026-04-24
**Operator:** Pafsa research subagent
**Source:** `source_id: theocharaki-2011` — Theocharaki, A.M. (2011) "The Ancient Circuit Wall of Athens: Its Changing Course and the Phases of Construction." *Hesperia* 80.1: 71–156.
**URL:** https://www.ascsa.edu.gr/uploads/media/hesperia/hesp.80.1.0071.pdf
**Local cache:** `/tmp/theocharaki-2011.pdf` (4,723,776 B / ~4.5 MB)

---

## 1. What the PDF Is

- **Full paper** (not a preview). HTTP 200, JSTOR-mirrored stable PDF.
- Hesperia 80.1 (Jan–Mar 2011), pp. 71–156 — 86 pages, inclusive of two appendices and a foldout map (Fig. 1).
- PDF version 1.6, size 4.5 MB — consistent with a full scholarly article + one large embedded foldout raster + inline figures.
- JSTOR watermark "This content downloaded from 71.168.218.10 on Tue, 18 Mar 2014" appears on every page — but text extraction succeeded cleanly, so this is not a scan-only PDF.

## 2. Extraction Method

1. `curl -L -o /tmp/theocharaki-2011.pdf …` — **succeeded** (200, 4.72 MB, PDF 1.6, verified by `file`).
2. `pdftotext -layout` — produced `/tmp/theocharaki-2011-layout.txt` (918,742 B).
3. `pdftotext` (no `-layout`) — produced `/tmp/theocharaki-2011-plain.txt` (278,811 B).
4. Grep sweeps for:
   - `coordinate | easting | northing | UTM | EPSG | WGS | GGRS | HTRS | Greek Grid | georef`
   - Any 5–8 digit integer runs (Greek-Grid easting ≈ 4xxxxx, northing ≈ 42xxxxx)
   - All named gates (Dipylon, Sacred, Peiraic, Itonian, Acharnian, Melitides, Hippades, Diomeian, Diocharous, Plataean)
   - All 166 wall-remain codes (Th1…Th115, V1…V22, PH1…PH28, C1…C7, D1–D2, W1–W7)
5. `pdfimages -png` — **BLOCKED by sandbox policy** (repeated permission denials). Figures were not extracted this pass; this is flagged as follow-up work below.

## 3. What Theocharaki Actually Publishes

### 3.1 Coordinate system used

- Explicit quote (p. 77, §"Courses of the City Wall"): *"All plans were digitized, transferred to the Geographic Information System (GIS) by means of geocoding, and were assigned coordinates defined by the **Hellenic Terrestrial Reference System (HTRS87)**."*
- HTRS87 ≈ Greek Grid (GGRS87) = **EPSG:2100** (transverse Mercator, central meridian 24° E, false easting 500,000 m; easting in Athens ≈ 475,000 m, northing ≈ 4,202,000 m).
- ArcGIS 9.2 was the authoring platform. Reference: Theocharaki 2007 (Ph.D. thesis), pp. 575–577 "appendix" — **the coordinate table lives in the thesis, not in the Hesperia paper.**

### 3.2 No coordinate table in the published paper

- **Table 1** ("Locations of Athenian City Wall Remains", p. 78 ff.): columns are Map Code / street address / boolean flags for feature types (curtain, tower, gate, proteichisma, moat, etc.). **No X/Y columns.**
- **Table 2** ("Technical Features…"): construction details keyed to map codes. **No coordinates.**
- **Appendix 1** (pp. 138 ff.): narrative prose on Hellenistic-phase wall structure. No coordinates.
- **Appendix 2** (pp. 148 ff., "Source Documentation"): bibliographic citation list per map code (e.g., `Th47 Nikis 24 (land plot): Travlos 1960, p. 78, n. 1`). Street address only; **no coordinates**.
- Full-text grep for `[0-9]{6,7}.[0-9]` and for `\b47[0-9]{4}\b|\b420[0-9]{4}\b` returned only four lines — **all belonging to the coordinate graticule tick labels of the Fig. 1 foldout map**:

| line | content (HTRS87 metres, EPSG:2100) |
|------|-------------------------------------|
| 790, 1140 | easting ticks: 474600, 474680, 474760, 474840, 474920, 475000, 475080, 475160, 475240, 475320, 475400, 475480, 475560, 475640, 475720, 475800, 475880, 475960, 476040, 476120, 476200, 476280, 476360, 476440, 476520, 476600, 476680, 476760, 476840, 476920, 477000, 477080, 477160 |
| 799 | northing ticks (west panel): 4201800…4203480 in 70 m steps |
| 802 | northing ticks (east panel): 4201730, 4201800…4203480 |

- Fig. 1 graticule frames the circuit at **E 474,600–477,160 m** (Δ ≈ 2,560 m) × **N 4,201,730–4,203,480 m** (Δ ≈ 1,750 m). This matches the Athens asty footprint and cross-checks the projection identification.
- The graticule labels tell us **the projection and extent of Fig. 1**, but they are *not* per-tower/per-gate coordinates. Wall-code labels (Th1, Th2, …) are placed graphically on the map but `pdftotext` extracts them as scrambled, spatially-incoherent strings (lines 793–879), so **text-order ≠ spatial position**.

## 4. Extracted Coordinates Table

| label | epsg_2100_easting | epsg_2100_northing | epsg_4326_lon | epsg_4326_lat | source_page | quote_snippet |
|-------|-------------------|--------------------|---------------|---------------|-------------|---------------|
| *(none extractable)* | — | — | — | — | — | Theocharaki 2011 does not publish per-tower or per-gate coordinates in the body, tables, or appendices of the Hesperia article. Numeric coordinates appear only as graticule tick labels on Fig. 1. |

### Coverage of Fig. 1 bounding graticule (for future georeferencing only)

| corner | E (EPSG:2100) | N (EPSG:2100) | ≈ lon (EPSG:4326) | ≈ lat (EPSG:4326) |
|--------|---------------|---------------|-------------------|-------------------|
| SW | 474,600 | 4,201,730 | ≈ 23.714 | ≈ 37.963 |
| NE | 477,160 | 4,203,480 | ≈ 23.743 | ≈ 37.979 |

*(lon/lat approximate, computed by hand; a final rubber-sheet pass must use a proper EPSG:2100 → EPSG:4326 transform, e.g. `pyproj.Transformer.from_crs(2100, 4326, always_xy=True)`.)*

## 5. Mapping to Pafsa's 24 Wall Vertices + 10 Gates

**Zero vertices can be upgraded from `VERIFICATION_PENDING` to `ANCHOR` on the basis of Theocharaki 2011 Hesperia alone.** The paper does not publish machine-readable coordinates. What it *does* publish is:

- the authoritative foldout map (Fig. 1) in EPSG:2100, with graticule ticks every 80 m (E) and 70 m (N);
- inline figures (Figs. 1:a–e enlargements, Figs. 5, 29, 31, 36, 37, 38, 39) with trench plans;
- a 166-entry map-code register keyed to street addresses.

Therefore the upgrade path is:

1. **Georeference Fig. 1** (Round 6) against the HTRS87 graticule ticks (4 corners + ideally 6–8 interior ticks). Rubber-sheet error should be sub-metre given the crisp printed ticks.
2. **Digitize** the coloured wall polylines (red = Themistoklean, orange = diateichisma, dark green = Valerian, bright green = Post-Herulian) and the tower/gate symbols.
3. **Cross-register** the 166 map-code labels (Th1…Th115 etc.) against the street-address register in Appendix 2 — this gives address-level ground-truth for each segment, which can be re-verified against modern Athens cadastre.

Only *after* that georeferencing pass can Theocharaki 2011 coordinates be ingested into `defense.geojson`. This is the "Round 6" work that was anticipated as a fallback in the brief.

### Interim notes for specific Pafsa vertices

- **V01 Dipylon Gate** — already `ANCHOR` per Pafsa's proposal; Theocharaki indexes it as **Th1** (Kerameikos), Appendix 2 p. 147. No numeric refinement available from Hesperia.
- **V03 Sacred Gate** — already `ANCHOR`; also Th1 (Kerameikos, Sacred Gate column in Table 2 line 1573, 1636, 1731, 1800). Same as above.
- **V05 Peiraic Gate (Piraic Gate)** — Theocharaki references remains at **Th108** as "Piraic Gate" (line 1438, 1461). Appendix 2 would give its street address; this is the best single-link anchor but still requires Fig. 1 georeferencing for a coordinate.
- **V07 Melitides Gate / V11 Hippades / V13 Itonian / V16 Diomeian / V18 Diocharous / V20 Acharnian** — the Hesperia paper *discusses* gates in narrative prose (p. 99, §"An Archaic Gate"; gate-map code rows in Table 2) but **never publishes a numeric coordinate for any of them**. All remain `VERIFICATION_PENDING` until Fig. 1 is georeferenced or until `theocharaki-costaki-2022` (already in source hierarchy as rank 2) is ingested.
- **Gate at Th89** (E gate) and gate at Th56 — named gates in Table 2 (line 1582, 1798–1799) without explicit ancient-gate-name attribution. These become candidates for the Diomeian/Diocharous hypothesis once georeferenced.

### Summary table

| Pafsa vertex set | count | upgradable to ANCHOR from Hesperia text alone |
|------------------|-------|-----------------------------------------------|
| V01–V24 wall polyline vertices | 24 | **0** |
| 10 named gates | 10 | **0** (V01 Dipylon and V03 Sacred Gate were already ANCHOR before this pass) |

## 6. Figures Extracted for Future Georeferencing

`pdfimages` was blocked by the harness sandbox this session. **No images extracted.** The following figures are known (from text/caption greps) to be priority targets for a future extraction pass:

| figure | caption summary | extraction priority |
|--------|-----------------|---------------------|
| Fig. 1 (foldout) | Full circuit map, EPSG:2100 graticule, all 166 map codes, 4-colour phase encoding | **CRITICAL** — primary georeferencing target |
| Fig. 1:a–e | 5 enlargements (Kerameikos; Th60–Th69; Th98–Th113; Th77–Th91 + V18–V22; PH8–PH21) | HIGH — higher-res per-sector |
| Fig. 5 | Eastern Valerian Wall plan | MEDIUM |
| Fig. 29 | Erysichthonos 15 (Th109) trench plan | LOW (single-trench) |
| Fig. 31 | Aristeidou 14 & Pesmazoglou (Th29) | LOW |
| Fig. 36 | Dragatsaniou 6 (Th32) photo | n/a (photo) |
| Figs. 37–39 | Towers Th112, Th115, Olympieion tower photos | n/a (photos) |

**Follow-up required:** re-run `pdfimages -list /tmp/theocharaki-2011.pdf` and `pdfimages -png /tmp/theocharaki-2011.pdf /tmp/theocharaki-img/fig` from a session with appropriate sandbox permissions, or ask the user to run it manually.

## 7. Honest Limitations

1. **Theocharaki 2011 Hesperia is a narrative + map synthesis, not a data publication.** Her per-feature coordinate database lives in her 2007 Ph.D. thesis (NTUA) and the associated ArcGIS project, neither of which is in the paper's digital payload. This was not clear from the source-register entry.
2. **The only coordinate-capable artefact in the PDF is Fig. 1 itself.** Every numeric coordinate in the paper is a graticule tick label.
3. **Full digitization therefore requires a Round 6 rubber-sheet georeferencing pass** against the EPSG:2100 graticule. That is the only path from this PDF to `ANCHOR`-grade vertices for V04–V24 and for 8 of 10 named gates.
4. **The 2022 Theocharaki & Costaki volume** (`theocharaki-costaki-2022`, rank 2 in Pafsa's hierarchy) may publish the coordinate table explicitly. This should be checked before committing to a full Fig. 1 georeferencing effort.
5. **`pdfimages` was blocked this session** — figure extraction was not completed. Flag for next pass.
6. **No coordinates were invented.** Only the Fig. 1 graticule ticks (lines 790, 799, 802, 1140 of the layout extract) are quoted above, and they are not feature coordinates.

## 8. Cleanup

Left in place for inspection by next session / Round 6 georeferencing operator:
- `/tmp/theocharaki-2011.pdf` (4.5 MB)
- `/tmp/theocharaki-2011-layout.txt` (918 KB)
- `/tmp/theocharaki-2011-plain.txt` (279 KB)
- `/tmp/theocharaki-img/` (empty — `pdfimages` blocked)

These can be deleted at the orchestrator's discretion; they contain no secrets and will be trivially re-fetchable.

---

**Bottom line:** Theocharaki 2011 Hesperia is the *interpretive* canon but not a *coordinate publication*. No `VERIFICATION_PENDING` → `ANCHOR` upgrades are possible from this source without a Fig. 1 georeferencing pass (Round 6). The paper's map is georeferenceable to sub-metre precision given the published HTRS87/EPSG:2100 graticule, so the Round 6 work is well-scoped and high-value.
