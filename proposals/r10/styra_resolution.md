# Styra-polis coordinate resolution — Pafsa R10

**Feature:** `styra-polis` (`data/layers/settlements.geojson`)
**Status:** PROPOSAL — no write to `data/` without JonJon approval.
**Date:** 2026-04-24 (R10)

## The problem (inherited from R9)

R9 coord audit flagged `styra-polis` CRITICAL at 7241 m from the R9 authority.
Three candidate pins were in play:

| # | coord (lon, lat) | what it represents | source |
|---:|---|---|---|
| A | (24.2450, 38.1680) | R7 bulk catalog — unclear ancestry | `settlements.geojson` current |
| B | (24.1622, 38.1689) | modern Styra village, Nominatim OSM | R9 fallback |
| C | (24.2618, 38.1458) | Pleiades reprPoint — acropolis "Kastro Armeno" on Agios Nikolaos peak | Pleiades 541117 |

A vs. C distance: ~2.9 km NW. B vs. C distance: ~10 km WNW. A vs. B: 7.2 km.

## Which pin is right for a Periklean-atlas feature?

**The atlas convention is "ancient polis site," not modern toponym.** This is the same convention as for Athens, Megara, Thebes — we pin the ancient centre, not the modern municipality. R9's `batch_update.json` flagged `corinth-polis`, `megara-polis`, `thebes-polis`, `eleusis-asty` as ancient/modern defers for exactly this reason; Styra belongs in that category.

**The ancient polis of Styra** is securely located on the small coastal plain on the SW coast of Euboea, with its *acropolis* on the hill now called Agios Nikolaos / "Kastro Armeno," above the modern village of Nea Styra.

- **Sackett et al. 1966 (BSA 61)** "Prehistoric Euboea: Contributions Toward a Survey" locates the polis nucleus on the coast with the fortified height above.
- **Reber / Knoepfler / Karapaschalidou** — Euboea survey publications (Eretria volumes, SEG) — place the classical polis centre with the acropolis at Agios Nikolaos and the lower town on the shore plain. The Dragon Houses (drakospita) are on the plateau above the polis territory, not in the polis itself.
- **Pleiades 541117** ("Styra") reprPoint = (24.2617647, 38.1458429), attested archaic–classical–hellenistic, explicitly "OSM location of Akropolis of Styra - Kastro Armeno." This is the hand-curated ancient-polis anchor.
- **ToposText** entry for Styra (381242PStr) — the direct topostext fetch was Anubis-blocked this session, but ToposText's coord convention follows Pleiades.

The modern village of Nea Styra (pin B) is a 19th-century foundation on the coast plain below the ancient town, ~10 km west of the Pleiades acropolis pin. It is not the ancient polis.

The R7 pin A (24.2450, 38.1680) sits in open hillside 2.9 km NW of the acropolis and 1.9 km N of modern Nea Styra — it matches no identifiable ancient feature and was likely picked from a degree-minute grid error or a candidate Pleiades lookup that never landed.

## Proposed resolution

- **Adopt Pleiades 541117 reprPoint as the feature's coord.**
  - New coord: `[24.2618, 38.1458]`, precision ±200 m (single-point reprPoint over an acropolis + lower-town polis; tighter pin would need a published excavation plan).
  - `authorship.source_of_record: "manual"` (hand-picked by Pafsa from Pleiades acropolis anchor).
  - `source_ids`: add `pleiades-541117` (new row in `source_register.csv`) and `sackett-1966-euboea` (already in register per R7 memory; confirm).
  - `vertex_status: ["scholar_review_pending"]` — the R10 brief mandates this stamp for the manual pick.
  - `pleiades_id: "541117"`
  - `wikidata_qid: "Q2389533"` (Styra ancient polis — verify in back-port sweep; if Wikidata conflates polis and modern village leave null).

## Honest ambiguity note

**There is no genuine scholarly dispute between "ancient polis" and "modern town":** archaeologists agree the ancient polis was at Agios Nikolaos acropolis. The ambiguity is only in *which map service* we trust — Nominatim returns the modern village centroid by default. The atlas convention favours the ancient centre, so we pick Pleiades.

**There IS a secondary ambiguity:** the polis territory included the lower town on the coast plain and the acropolis above. The Pleiades reprPoint picks the acropolis. An alternative honest pin would be the midpoint of the lower town + acropolis (~24.2550, 38.1500). The difference is ~400 m — within our precision band. I prefer the Pleiades anchor because it matches an identifiable archaeological feature (Kastro Armeno walls).

## Handoff

- Jacobs: apply the coord edit to `settlements.geojson` feature `styra-polis`, stamp authorship + vertex_status + IDs as above. Single-line patch.
- Future `coord_audit_2.md` (R11): this row will verify at distance 0 against Pleiades 541117 and remove the 7.2 km CRITICAL offender from the top of the table.

— Pafsa, 2026-04-24 (R10)
