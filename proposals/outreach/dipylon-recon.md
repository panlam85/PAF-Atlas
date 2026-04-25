# Dipylon — Strategic Recon

**Date:** 2026-04-25
**Source:** dipylon.org (homepage, members list, terms of use), map.mappingancientathens.org

## What Dipylon is

Greek non-profit for ancient topography + cultural environment, working at the intersection of Archaeology, History, Informatics, and Cartography. Their mission: collect, organize, and disseminate published archaeological material, archival documents, and cartographic data using digital technology.

**Funding precedent (critical):** Mapping Ancient Athens is funded by **The Packard Humanities Institute, Stavros Niarchos Foundation, and Aegeas Non-Profit Civil Company.** SNF has already paid for a digital atlas of ancient Athens. Our pitch to SNF isn't "fund a new thing" — it's "fund the 3D layer that consumes the 2D layer you already funded."

## Project portfolio (proves output velocity)

- **Mapping Ancient Athens** (2018–) — rescue-excavation WebGIS, Neolithic→Modern.
- **Walk the Wall Athens** — bilingual mobile app, ancient walls walking tour.
- **Walk the Long Walls** (2024) — bilingual audiovisual web app, Athens→Piraeus.
- **Walk to Plato's Academy** (2022) — audio tour, Kerameikos to the Academy.
- **Athens Western Hills** — WebGIS for Pnyx, Hill of the Muses, Hill of the Nymphs.
- **Karten von Attika and GISc** (2021) — Kaupert maps digitization.
- **Émile Burnouf** — historiographic project on the western hills.

## Founding members & research team

Verified from `dipylon.org/en/memberslist/`:

| Name | Credential | Specialty | Direct overlap with our atlas |
| --- | --- | --- | --- |
| **Annita Theocharaki, PhD** | UoA + LSE | City walls of ancient Athens (PhD subject) | **Direct.** Our `data/scripts/wall_*.json` already cites Theocharaki 2011 Fig 1. TODO.md item #1 is a QGIS session hand-picking from her figure. She is the canonical source. |
| **Leda Costaki, PhD** | Toronto, ASCSA research archivist | Intramural roads of ancient Athens (PhD subject) | **Direct.** Pafsa R11 digitized `sacred-way-attica`. Her PhD covers the predecessor + variant routes. |
| **Wanda Papaefthymiou, PhD** | UoA + Würzburg, NAM Sculpture, DAI Kerameikos | Kerameikos research associate at the German Archaeological Institute | **Direct.** Pafsa R11 digitized `kerameikos` and `kerameikos-centre`. DAI Kerameikos is the canonical authority. |
| **Maria Pigaki, PhD** | — | Cartography, GIS, satellite data processing | **Indirect.** Methodology overlap (basemap, georef, terrain DEM choices). |
| **Markos Katsianis, PhD** | AUTH + UCL, U. Patras Asst. Prof. | Antiquity and Digital Culture; GIS in archaeology | **Direct.** Academic peer for the schema/data-contract conversation. The person who would review SCHEMA.md as a working scholar. |
| **Georgios Chiotis, MA** | U. Thessaly | GIS applications in classical archaeology | Methodology peer. |

## Strategic implication for outreach

The Dipylon team is **a pre-assembled scientific advisory board** for our project. Five of seven listed members map directly onto features Pafsa has already digitized or onto methodology decisions we're making.

**Revised first-contact ranking (replaces prior Sarah Bond / Tom Elliott / John Papadopoulos order):**

1. **Annita Theocharaki** — first contact. Our atlas literally cites her 2011 Fig 1. We can lead the email with a screenshot of the in-app rendering of the Themistoklean wall + the v07 ~700m drift TODO item, asking her to weigh in on the QGIS hand-pick. Concrete, specific, deferential, and her published work is already load-bearing in our project. Highest probability of a meaningful reply.
2. **Leda Costaki** — second. Sacred Way + intramural roads. Send the recently-fixed sacred-way-attica rendering and Pafsa's stream-B digitization writeup. Ask if her PhD dataset can be cited as authority.
3. **Wanda Papaefthymiou** — third. Kerameikos + Kerameikos-centre. DAI link is the door.
4. **Markos Katsianis** — parallel track. He's the digital-archaeology academic. Send him SCHEMA.md and the §9.11 component-epistemic-status RFC. He's the right reviewer for the data contract itself. This is the conversation that survives even if the others go cold.

The previously-drafted Sarah Bond / Tom Elliott / John Papadopoulos targets remain valid as **second-wave** outreach (Anglophone classics + DH community). Send those after the Dipylon contacts, ideally referencing any positive engagement from the Greek scholarly side as social proof.

## Terms of use — what we can and can't do

From `dipylon.org/en/terms-of-use/`:

- Visitors get a "non-exclusive, non-transferable, personal, limited right" of access and use.
- Users **must preserve all copyright notices** in any reproductions.
- Users **may not modify the website or its data** in any way.
- Users **may not reproduce, publicly display, distribute, or otherwise use the website and its data for any public or commercial purpose** unless permitted.

**What we can do:**
- Cite their **published scholarly works** (Theocharaki 2011, Costaki's PhD, Papaefthymiou DAI publications) in our `source_register.csv` — these are normal academic citations, no permission needed.
- Cross-reference their **WebGIS as an authority** in our `sources[]`/`pleiades_id`/`wikidata_qid` field family, by URL.
- Compare our independent feature data against theirs visually (we already did — same taxonomy, same period coverage, complementary scope: they own below-ground rescue-excavation evidence; we own above-ground reconstructed structures).

**What we can't do without permission:**
- Ingest their feature database wholesale into our atlas.
- Republish their data on our public site.
- Use their data in a commercial product.

**Implication:** the strategic prize is a **formal data-sharing arrangement**, which only happens after personal relationships exist. The first-contact emails to Theocharaki / Costaki / Papaefthymiou are the path. A blanket data ingest now would breach their terms and burn the relationship.

## What to do next

1. **Revise `proposals/outreach/email-template.md`** to use Theocharaki as the first concrete recipient template, leading with the wall-vertex citation overlap.
2. **Revise `proposals/outreach/targets.md`** to make the Dipylon members tier-1 and the Anglophone tier (Bond/Elliott/Papadopoulos) tier-2.
3. **Do not** ingest Dipylon data without express permission. Cross-reference only.
4. **Author SNF pitch language** on the foundation: "fund the 3D layer that consumes the 2D layer SNF already funded via Dipylon." Concrete, deferential to the existing investment, complementary not competitive.
