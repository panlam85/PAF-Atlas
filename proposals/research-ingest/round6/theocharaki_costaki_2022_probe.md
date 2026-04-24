# R6.3 — Theocharaki & Costaki 2022 *Mapping Ancient Athens* — probe

**Verdict: NO published coordinate-table book found; the 2022 deliverable is a web GIS platform, not a monograph.**

## What I tested

### 1. Google Books `id=F8SdEAAAQBAJ` — WRONG VOLUME

The R3-memory flag pointed at this Google Books ID as the "2022 book". Fetching `https://books.google.com/books?id=F8SdEAAAQBAJ` (HTTP 200, 53.9 KB) returns:

> **Trandisciplinary Multispectral Modelling and Cooperation for the Preservation of Cultural Heritage** (Springer / CCIS 1574; editors: Moropoulou, Korres, Georgopoulos, Spyrakos, Mouzakis; proceedings of TMM_CH 2021, held Athens Dec 2021; 17 full + 6 short papers).

This is a multi-author conference volume. It is **not** a Theocharaki-Costaki monograph and it does **not** publish the wall-coordinate table. The R3 memory pointer was a misattribution — likely confused by a Theocharaki chapter contribution somewhere in Springer CCIS series. No evidence the paper contains the Fig-1 coordinate table either; the TMM_CH volume topics are multispectral imaging + cultural heritage digitization, not archaeological topography of a specific circuit.

### 2. `mappingancientathens.org` — the real 2022 deliverable

Fetching `https://www.mappingancientathens.org/` (HTTP 200) and `/about/` (HTTP 200) confirms:

- **Project: "Mapping Ancient Athens"** — digital platform, first phase 2018–2022.
- **Contributors listed:** *Leda Costaki* (archaeologist), *Vanda Papaefthymiou* (archaeologist), *Maria Pigaki* (cartographer), and *Anna Maria Theocharaki* (archaeologist). This is exactly the Theocharaki-Costaki collaboration the R3 memory was attempting to track.
- **Scope:** "6.7 sq. km of urban space within the boundaries of the Municipality of Athens. This area corresponded to the part of the ancient city enclosed by the Themistoklean and Valerian Walls, along with a 500-meter-wide outer zone."
- **Product type:** webGIS platform. No printed "2022 book" announced on the site.
- **Attempted deep pages:** `/publications/` and `/bibliography/` — both 404. The site does not expose a publications list at standard slugs; a bibliography section may exist in the Greek subtree or behind nav I did not enumerate.

### 3. WorldCat / Google search fallback

- `worldcat.org/search?q=mapping+ancient+athens+theocharaki+costaki` — HTTP 200 but JS-rendered; no usable titles extracted.
- `google.com/search?q=...` — HTTP 200 but consent-wall / JS-only; only surname fragments extracted. No ISBN captured.

I did not find evidence of a printed Theocharaki-Costaki 2022 monograph that publishes the Theocharaki 2011 Fig-1 coordinate table in tabular form.

## What this means for the wall geometry

**The Fig-1 coordinate table is not separately published — it lives only in the ArcGIS project behind the 2011 Hesperia paper and in the `mappingancientathens.org` webGIS.** Access paths:

1. **Theocharaki 2011 Fig 1 foldout** (our `/tmp/theocharaki-2011.pdf`, already in hand). This is the published, citable, full-resolution source. **Georeferencing this raster is the unblocked path to coords** — see `theocharaki_fig1_georef_plan.md` (R6.4).
2. **Mapping Ancient Athens webGIS** (`mappingancientathens.org`) — likely carries the same geometry at higher resolution and with metadata. No API or bulk-export endpoint documented on the public site. A human user could inspect the map, note coordinates by click, and transcribe; this is plausibly more accurate than our georef but is an out-of-agent action.
3. **The `theocharaki-2007` PhD appendix** (Theocharaki 2011 fn. 30: "For further details on the production of the map, see Theocharaki 2007, pp. 575–577 [appendix]"). This is her doctoral dissertation at NKUA — the true archival home of the GIS production workflow. Access path: NKUA *Pergamos* / *Dionysos* thesis repository. Not verified this round.

## Recommendation

- **Retire** the `theocharaki-costaki-2022` source_id placeholder if it referenced the printed-book-with-coord-table hypothesis; the label is retained legitimately for the **webGIS platform** citation, which is the correct 2022 rank-2 reference. Update its `citation` field:
  > Theocharaki, A. M., Costaki, L., Papaefthymiou, V., Pigaki, M. (2018–2022). *Mapping Ancient Athens* [webGIS platform]. URL: https://www.mappingancientathens.org/
- **Stop searching** for a Theocharaki-Costaki 2022 monograph book; pursuing it further is low value.
- **Proceed with Fig-1 georeferencing** (R6.4) as the operationally superior path to vertex coords.
- **Optional R7 probe:** chase Theocharaki 2007 PhD thesis on NKUA *Pergamos* for the appendix / coord methodology — that is where the primary coord data was born.

— Pafsa, 2026-04-23 (R6.3)
