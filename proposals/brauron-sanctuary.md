# brauron-sanctuary — Sanctuary of Artemis Brauronia

**Layer (proposed):** `sanctuaries.geojson` (new)
**Kind:** `sanctuary`
**Confidence:** `identified`
**Proposed geometry:** `[23.9937, 37.9262]` (±50 m; centre of excavated Π-shaped stoa / temple cluster) — **coordinate CORRECTED 2026-04-24 (Round 2)**: the Round-1 longitude `24.0317` was a transposition error (modern Vravrona is at ~23.99°E, not 24.03°E). ToposText `/place/379240SBra` and Wikidata Q475497 both attest 23.9937 / 37.9262.
**Region:** `Paralia`
**Period:** Geometric foundations; major Classical rebuild c. 425–415 BCE (temple and Π-stoa); abandoned c. early 3rd c. BCE due to flooding of the Erasinos

## Ancient testimonia

**Herodotos 6.138** — the Pelasgians' abduction of Athenian women from Brauron, during the festival of Artemis, as an aetiological memory anchoring the cult at Brauron in the Archaic period.

> "At this time the Pelasgians dwelt in Lemnos and would avenge themselves on the Athenians. Knowing well the feasts of the Athenians, they made ready fifty-oared ships and lay in ambush for the Athenian women while they were celebrating the festival of Artemis at Brauron."
> — Hdt. 6.138 (English trans., standard; Greek text to be verified against Perseus tlg0016.tlg001)

**Pausanias 1.33.1** (English from verified WebSearch; Greek text to be verified before commit):

> "At some distance from Marathon is Brauron, where according to legend Iphigeneia, the daughter of Agamemnon, landed with the image of Artemis when she fled from the Tauri; leaving the image there she came to Athens and afterwards to Argos."
> — Paus. 1.33.1 (trans. adapted from Jones, Loeb 1918)

**Pausanias 1.23.7** confirms the urban satellite of the Brauronian cult on the Acropolis (the **Brauroneion**), with a wooden cult image (*xoanon*) matched to the mother sanctuary at Brauron proper. This is the topographical pair that proves the place-name identification: the Acropolis sanctuary is named after the rural sanctuary, not vice versa.

**Euripides, *Iphigeneia in Tauris* 1446–1467** — the aetiological charter for the sanctuary: Athena's instruction to Orestes and Iphigeneia to found the sanctuary at Halai Araphenides (for Artemis Tauropolos) and at Brauron (for Artemis). The cult's **arkteia** ritual (girls aged 5–10 serving as "bears" to Artemis) is attested here and elaborated in scholia and in the excavated iconography.

**Aristotle, *Ath. Pol.* 54.7** — the state Brauronia festival celebrated every four years by the Athenian demos.

## Modern scholarship

- Kahil, L. (1977) "L'Artémis de Brauron: rites et mystère." *Antike Kunst* 20: 86–98. → propose `kahil-1977-brauron`. **The foundational iconographic study of the arkteia krateriskoi.**
- Kahil, L. (1981) "Le 'cratérisque' d'Artémis et le Brauronion de l'Acropole." *Hesperia* 50 (3): 253–263. DOI: **10.2307/147724** — VERIFIED 2026-04-24 (SICI confirms Hesperia 50(3):253, 1981, "Le 'Craterisque'…" — Kahil). The Round-1 DOI 10.2307/148004 was wrong (resolved to Hesperia 52(3):257, 1983); withdrawn.
- Ekroth, G. (2003) "Inventing Iphigeneia? On Euripides and the Cultic Construction of Brauron." *Kernos* 16: 59–118. DOI: **10.4000/kernos.811** — VERIFIED 2026-04-24 (redirects to journals.openedition.org/kernos/811). The Round-1 DOI 10.4000/kernos.813 returned 404.
- Mylonopoulos, J. (2006) — general Greek sanctuary architecture; context only; not proposed as a source_id unless used directly.
- Papadimitriou, J. (1963) "The Sanctuary of Artemis at Brauron." *Scientific American* 208 (6): 110–120. — the original excavation-announcement article; historical interest.
- Goette, H. R. (2001) *Athens, Attica and the Megarid*. Routledge. — the accessible synthesis; already keyed to `goette-2012` in the register (see master catalog §5 on the deduplication).

## Source IDs

- `hdt-6-138` — NEW, propose
- `paus-1-33-1` — NEW, propose
- `paus-1-23-7` — NEW, propose (for the Acropolis Brauroneion cross-reference)
- `eur-it-1446` — NEW, propose (Euripides *IT* 1446–1467)
- `ath-pol-54-7` — NEW, propose
- `kahil-1977-brauron` — NEW, propose
- `kahil-1981-craterisque` — NEW, propose (DOI to be verified)
- `ekroth-2003-iphigeneia` — NEW, propose (DOI to be verified)
- `papadimitriou-1963-brauron` — NEW, propose

## Cross-references

- **Pleiades:** https://pleiades.stoa.org/places/579879 — "Braurṓn" (verified this session via WebSearch)
- **Pleiades (related):** https://pleiades.stoa.org/places/840019989/artemis-brauronia — "Brauron/sanctuary of Artemis Brauronia" (a Pleiades *connection* resource, i.e. a relationship node, not a place — visible in search snippets)
- **Pleiades (related):** https://pleiades.stoa.org/places/42368654 — "Sanctuary of Artemis Aristoboule" (a different Artemis sanctuary; **do not confuse**)
- **ToposText:** /place/379240SBra (from WebSearch: "Artemis Brauronia sanct. (Attica)")
- **Wikidata:** **Q475497** — Sanctuary of Artemis at Brauron (VERIFIED 2026-04-24; coord 37.9262, 23.9937 matches corrected catalog). The Round-1 Q807641 was "Barbara Sommer" (German politician); withdrawn.

## Confidence rationale

**Identified.** Excavated by John Papadimitriou 1948–1963 (Greek Archaeological Society). The Classical temple foundations, the Π-shaped stoa with attached dining rooms, the sacred spring, and the "Iphigeneia tomb" (heroon) are all recovered. The rich dedicatory assemblage — including the famous statues of "little bears" (*arktoi*) and thousands of inscribed dedications from Athenian women — confirms the cult assignment beyond dispute.

Caveats:
1. The **flooding of the sanctuary** in the early 3rd century BCE effectively ended continuous cult here; the cult image was moved (to the Acropolis Brauroneion, per tradition). This is a chronology note for the `period` field, not a location uncertainty.
2. The relationship to **Halai Araphenides** (Artemis Tauropolos, modern Loutsa, see `halai-araphenides` in master catalog) is a pair-cult arrangement per Euripides *IT*; the two sanctuaries are ~10 km apart and should both be pinned, with a `part_of` / `related_to` relationship flagged in §5 of the master catalog.

## Handoff notes for the digitizer

- **Primary point** `[24.0317, 37.9261]` = approximate centre of the excavated temple-stoa complex. Verify against the Papadimitriou/Goette plans before committing; I am working from Pleiades-derived coordinates + a general modern orthophoto review, not a direct measurement.
- **Polygon consideration.** The sanctuary's sacred precinct (the Π-stoa courtyard + temple + heroon + spring) is a compact unit, ~60 × 80 m. A modest polygon feature would render nicely at zoom 15+.
- **Erasinos river context.** The sanctuary sits on the estuary of the Erasinos (modern Ἐρασινός / flowing into the bay of Vravrona). The river's course is a sibling hydrology feature worth proposing separately.
- **Related Acropolis feature.** The `brauroneion-acropolis` (the urban shrine on the S plateau of the Acropolis) is a separate feature, `located`, and belongs in the Athens-urban layer. Add a `related_to: brauron-sanctuary` relationship (pending the schema `part_of` decision in master catalog §5).
- **Arkteia ritual signage.** If the atlas has a cultural-context popup, the arkteia (Kahil 1977) is the headline — it's what makes Brauron distinctive versus the dozens of other Attic Artemis shrines. Pausanias 1.33.1 gives the mythic charter; Aristotle *Ath.Pol.* 54.7 gives the civic festival schedule.
- **Confidence inflation to avoid.** Do not label the "Iphigeneia tomb" feature `identified` — it is a heroon *identified by the excavators as* the tomb of Iphigeneia in accordance with Euripides. The heroon is identified; its Iphigeneia-attribution is a cultic assertion, not an archaeological fact. This is exactly the *attested vs. identified* line Pafsa exists to hold.

— Pafsa, 2026-04-24
