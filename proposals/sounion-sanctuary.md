# sounion-sanctuary — Sanctuary of Poseidon, Sounion

**Layer (proposed):** `sanctuaries.geojson` (new) — with sibling features `sounion-athena` (temple), `sounion-fort` (fortress circuit)
**Kind:** `sanctuary`
**Confidence:** `identified`
**Proposed geometry:** `[24.0246, 37.6502]` (±30 m, Pleiades coordinate for the preserved Temple of Poseidon; promontory summit)
**Region:** `Paralia`
**Period:** Archaic–Classical; Poseidon temple rebuilt c. 444–440 BCE on Archaic foundations

## Ancient testimonia

**Pausanias 1.1.1** (verified this session; sourced from Classical Inquiries / CHS Harvard, confirmed against multiple secondary quotations):

> Τῆς ἠπείρου τῆς Ἑλληνικῆς κατὰ νήσους τὰς Κυκλάδας καὶ πέλαγος τὸ Αἰγαῖον ἄκρα Σούνιον πρόκειται γῆς τῆς Ἀττικῆς· καὶ λιμήν τε παραπλεύσαντι τὴν ἄκραν ἐστὶ καὶ ναὸς Ἀθηνᾶς Σουνιάδος ἐπὶ κορυφῇ τῆς ἄκρας.
>
> *"Belonging to the Greek mainland, facing the Cycladic islands and the Aegean Sea, the headland of Sounion projects out from the land of Attica. When one has rounded the headland there is a harbour, and on the summit of the headland a temple of Athena Sounias."*
> — Pausanias 1.1.1 (trans. adapted from Jones, Loeb 1918)

**Note:** Pausanias names only Athena Sounias here, not Poseidon. This anomaly is discussed by Nagy (*Classical Inquiries*, Harvard CHS, "Pausanias at Sounion: why no mention of Poseidon?"). The two sanctuaries are on adjacent terraces: Poseidon on the seaward promontory tip, Athena on a lower hill c. 400 m to the NE.

**Herodotus 6.87**:

> Pausanias confirmed at Sounion is the Athenian state trireme (the *Paralos*) being sent for the Athenian quadrennial *theōria* at the festival. The Aeginetans, at war with Athens, capture it off the promontory.
> — Hdt. 6.87 (English paraphrase; Greek not verified this session)

**Thucydides 8.4** records the fortification of the circuit wall around the Poseidon sanctuary in 413/12 BCE to secure the grain route from Euboea after the Spartan occupation of Dekeleia.

**Homer, *Odyssey* 3.278**:

> Σούνιον ἱρὸν ἄκρον Ἀθηνέων — *"sacred Sounion, the headland of the Athenians"*
> — *Od.* 3.278 (standard Homeric text; short phrase widely quoted, verification against a TEI edition recommended before commit)

## Modern scholarship

- Goette, H. R. (2000) *Ο ἀξιόλογος δῆμος Σούνιον: Landeskundliche Studien in Südost-Attika*. Rahden: Leidorf. → propose `goette-2000-sounion-deme` (not in register; distinct from Goette's Routledge guide)
- Dinsmoor, W. B. Jr. (1971) *Sounion*. Athens: Lycabettus Press. → propose `dinsmoor-1971-sounion`
- Young, J. H. (**1956**, *not 1940*) "Studies in South Attica: Country Estates at Sounion." *Hesperia* 25 (2): 122–146. **DOI not publicly confirmed this session**; JSTOR issue-level URL https://www.jstor.org/stable/i207993. The Round-1 DOI 10.2307/147121 was wrong (resolved to Hesperia 31(3):263, 1962); and the article is **1956** (1940 was the fieldwork year — Pafsa corrected this in Round 2).
- Dinsmoor, W. B. Sr. (1974) "The Temple of Poseidon: A Missing Sima and Other Matters." *AJA* 78 (3): 211–238. DOI: **10.2307/503144** — VERIFIED 2026-04-24 (redirect chain confirms University of Chicago AJA page). The Round-1 DOI 10.2307/503237 resolved to a different Chicago journal page; withdrawn.

## Source IDs

- `paus-1-1-1` — propose NEW row (Pausanias 1.1.1 as a pinned testimonium; see register audit)
- `hdt-6-87` — propose NEW row
- `thuc-8-4` — propose NEW row
- `goette-2012` — already in register (Athens/Attica/Megarid guide); covers Sounion
- `dinsmoor-1971-sounion` — NEW, propose
- `goette-2000-sounion-deme` — NEW, propose

## Cross-references

- **Pleiades:** https://pleiades.stoa.org/places/580086 — "Temple of Poseidon at Sounion" (verified via WebSearch; coordinates 37.6502, 24.0246)
- **Pleiades (related):** https://pleiades.stoa.org/places/599943 — "Sounion Pr." (promontory)
- **ToposText:** ID not verified this session; topostext.org entry expected under `/place/3767…SSou` or similar
- **Wikidata:** **Q21705206** — Temple of Poseidon at Cape Sounion (VERIFIED 2026-04-24 — coord 37.6502, 24.0246 matches; Pleiades P1584 = 580086 linked). The Round-1 Q1136154 was a Yugoslav footballer "Zlatko Škorić" and is withdrawn.

## Confidence rationale

**Identified.** The temple is standing, excavated by Staïs 1897–1915 and studied by Dinsmoor. The fortification circuit (Thuc. 8.4) is preserved as well-laid polygonal-and-isodomic masonry enclosing the sanctuary; the Athena sanctuary on the NE hill is separately excavated. No topographic dispute: Pausanias's headland = Cape Sounion = modern Ἀκρωτήριο Σούνιο is uncontested since the 17th century identification.

Note: the **anomaly of Pausanias omitting Poseidon** (discussed at Classical Inquiries, CHS Harvard) is a reading curiosity, not a location dispute. The standing Doric temple is indisputably the Periklean-era Poseidon temple (inscriptions, cult-statue fragments, pediment sculpture now in the National Museum).

## Handoff notes for the digitizer

- **Primary point** `[24.0246, 37.6502]` = Pleiades coordinate for the Poseidon temple centre. Good to ±30 m.
- **Sibling point** `sounion-athena`: place on the lower NE hill (~400 m NE of Poseidon) — exact coordinate requires consulting Dinsmoor 1971 fig. of the sanctuary plan or a modern orthophoto. Leaving as `[24.0240, 37.6530]` ±40 m for initial placement.
- **Sibling polygon** `sounion-fort`: the 413/12 circuit wall. Trace the preserved masonry on an orthophoto; it runs around the promontory summit and down the N slope to a gate on the landward side. Estimated perimeter ~500 m. Defer polygon digitization to human + published plan.
- **Precision caveat:** do not render a 6-decimal coordinate. 4 decimals (≈ 10 m) is the honest maximum for an Archaic–Classical sanctuary.
- **Label orientation:** the temple's long axis runs roughly E–W; if placing a label, the S (seaward) side is the iconic view.

— Pafsa, 2026-04-24
