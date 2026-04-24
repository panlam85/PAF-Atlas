# rhamnous-sanctuary — Sanctuary of Nemesis and Fortress-Deme of Rhamnous

**Layer (proposed):** `sanctuaries.geojson` (new) + sibling features `rhamnous-fort` (fortress circuit, `fortresses.geojson`) and `rhamnous-theatre`
**Kind:** `sanctuary` (primary feature); sibling `fortress`; sibling `theatre`
**Confidence:** `identified`
**Proposed geometry:** `[24.0249, 38.2206]` (±50 m; preserved Doric temple of Nemesis on the upper terrace)
**Region:** `Diakria`
**Period:** Archaic sanctuary (small poros temple c. 550 BCE; larger Doric temple of Nemesis c. 430–420 BCE, unfinished); fortress circuit 5th–4th c. BCE

## Ancient testimonia

**Pausanias 1.33.2–3** (English from verified WebSearch; Greek to be verified against Perseus tlg0525.tlg001):

> "About sixty stades from Marathon, as you go along the road by the sea to Oropos, stands Rhamnous. The dwelling-houses are on the coast, but a little way inland is a sanctuary of Nemesis, the most implacable deity to men of violence. It is thought that the wrath of this goddess fell also upon the foreigners who landed at Marathon. For thinking in their pride that nothing stood in the way of their taking Athens, they were bringing a piece of Parian marble to make a trophy, convinced that their task was already finished. Pheidias made from this marble a statue of Nemesis."
> — Paus. 1.33.2–3 (trans. adapted from Jones, Loeb 1918)

**Note on authorship of the cult statue.** Pausanias attributes the cult statue to Pheidias; modern scholarship (following Despinis's restudy and the Agorakritos signature on related bases) attributes it to **Agorakritos of Paros**, Pheidias's pupil. This is a well-known author-attribution dispute; Pausanias's identification is secondary tradition, not contemporary testimony.

**Epigraphic testimonia (fortress-deme):**

- IG II² 1311 — decree of the garrison and demesmen of Rhamnous (4th c. BCE), honouring a general.
- IG I³ 248 — 5th-c. accounts of the Treasurers of the Other Gods, referencing the Rhamnousian Nemesis sanctuary's finances.

**Stadia distance check.** Pausanias says 60 stadia from Marathon (1.33.2). At the standard Attic stadion of c. 177.5 m, 60 stadia = 10.65 km. Modern distance from the Soros (`marathon-soros`, `[23.9725, 38.1222]`) to the Rhamnous temple (`[24.0249, 38.2206]`) is roughly 11.5 km overland (a little longer by the coast road). **The ancient figure is consistent with the identified site** — a minor confirmatory note.

## Modern scholarship

- Petrakos, V. Ch. (1999) *Ὁ Δῆμος τοῦ Ῥαμνοῦντος: Σύνοψις τῶν ἀνασκαφῶν καὶ τῶν ἐρευνῶν (1813–1998)*. 2 vols. Athens: Archaeological Society. → propose `petrakos-1999-rhamnous`. **The synthetic reference.**
- Miles, M. M. (1989) "A Reconstruction of the Temple of Nemesis at Rhamnous." *Hesperia* 58 (2): 133–249. **DOI not publicly confirmed this session**; JSTOR issue URL https://www.jstor.org/stable/i207796. The Round-1 DOI 10.2307/148327 was wrong (resolved to Hesperia 57(2):146, 1988); withdrawn. Article exists; widely cited.
- Despinis, G. I. (1971) *Συμβολὴ στὴ μελέτη τοῦ ἔργου τοῦ Ἀγορακρίτου*. Athens. — the restudy establishing the Agorakritos attribution for the cult statue.
- Ajootian, A. (2007) "Praxiteles and Fourth-Century Athenian Portraiture" (general Attic sculpture context). DOI not applicable / not verified.
- Stafford, E. (2013) "From the Gymnasium to the Wedding: Eros in Athenian Art and Cult" — for the Nemesis cult context (not essential for topography; not proposed).
- Ober, J. (1985) *Fortress Attica*. Brill. DOI: 10.1163/9789004296534 (Brill reprint; not verified against Brill catalogue this session). → propose `ober-1985-fortress-attica`. **Essential for the fortress circuit.**

## Source IDs

- `paus-1-33-2` — NEW, propose
- `ig-ii2-1311` — NEW, propose (as an epigraphic source_id)
- `ig-i3-248` — NEW, propose
- `petrakos-1999-rhamnous` — NEW, propose
- `miles-1989-rhamnous` — NEW, propose (DOI to be verified)
- `despinis-1971-agorakritos` — NEW, propose
- `ober-1985-fortress-attica` — NEW, propose

## Cross-references

- **Pleiades (sanctuary/Nemesis temple):** https://pleiades.stoa.org/places/**580034** — "Temple of Nemesis at Rhamnous" (RESOLVED 2026-04-24 via ToposText→Pleiades cross-walk; ToposText coords 38.2176, 24.0268).
- **Pleiades (deme/fortress):** https://pleiades.stoa.org/places/**580097** — "Rhamnous deme" (ToposText coords 38.2220, 24.0270).
- **ToposText (sanctuary):** /place/382240SNem — VERIFIED via direct fetch 2026-04-24.
- **ToposText (deme/fortress):** /place/382240DRha — VERIFIED via direct fetch 2026-04-24.
- **Wikidata (sanctuary):** **Q94946184** — Nemesis temple at Rhamnous (VERIFIED; Pleiades P1584 = 580034).
- **Wikidata (deme):** **Q1768553** — Rhamnous, ancient Athenian deme (VERIFIED; coord 38.2194, 24.0268).
- The Round-1 Q1393495 was "Faisal Private Bank" (a Swiss bank) and is withdrawn.

## Confidence rationale

**Identified.** The sanctuary was excavated by Staïs (1890s) and extensively by Petrakos from the 1970s; the Nemesis temple foundations, cella, and fragments of the cult statue are published. The fortress circuit is preserved, well-mapped, and has a dated building sequence. The deme inscriptions (IG II² 1311 and others) confirm the site identification by ancient name. No serious modern dispute on location.

Sub-feature confidences:
- `rhamnous-sanctuary` (Nemesis temple + precinct): **identified** ±50 m
- `rhamnous-fort` (circuit wall enclosing the lower settlement by the sea): **identified** ±40 m (polygon, perimeter c. 800 m)
- `rhamnous-theatre` (small theatre within the settlement): **identified** ±40 m

The cluster is roughly 1 km of terrain — the sanctuary sits on the upper plateau, the settlement + theatre + harbour down-slope NE toward the coast. Do not collapse all three into one point.

## Handoff notes for the digitizer

- **Primary point** `[24.0249, 38.2206]` = Nemesis temple, on the upper sanctuary terrace. The smaller Archaic poros temple is ~10 m W of the Classical Doric temple; if rendering both, place the Archaic sub-point ~10 m W but note the precision (±15 m).
- **Sibling polygon** `rhamnous-fort` = the fortified acropolis + town walls, covering ~2.2 ha on the hill overlooking the bay. Trace from Petrakos 1999 plan or a modern orthophoto of the preserved circuit.
- **Sibling point** `rhamnous-theatre` = `[24.0240, 38.2185]` ±40 m (within the fort circuit, NE of the main gate). Verify against Petrakos's published plan.
- **Road connection.** The ancient road from Marathon enters from the S (the "road by the sea to Oropos" of Paus. 1.33.2). A LineString feature `road-oropos` should pass through the Rhamnous area. The road does **not** pass through the temple itself; it approaches the lower town.
- **Do not conflate** the temple location (upper plateau) with the fort location (lower hill toward the sea). In orthophotos they look close; on the ground they are distinct.
- **Popup testimonium choice:** Paus. 1.33.2 (the distance from Marathon + the "implacable deity" characterization) is the strongest single-sentence primary-source pin. The Pheidias/Agorakritos attribution dispute deserves a footnote but not the headline.

— Pafsa, 2026-04-24
