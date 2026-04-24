# eleusis-sanctuary — Sanctuary of Demeter and Kore, Eleusis

**Layer (proposed):** `sanctuaries.geojson` (new)
**Kind:** `sanctuary`
**Confidence:** `identified`
**Proposed geometry:** `[23.5388, 38.0419]` (±50 m; centre of excavated telesterion)
**Region:** `Thriasian_plain`
**Period:** Mycenaean megaron underlies the Archaic sanctuary; major Periklean rebuild of the telesterion under Iktinos (c. 440s BCE); further rebuilds down through Roman period

## Ancient testimonia

**Homeric Hymn to Demeter** (7th–6th c. BCE; standard aetiology of the Eleusinian Mysteries). Key passage: *h.Dem.* 270–281, Demeter's command to build her temple at Eleusis "below the acropolis and beside the Kallichoron well." Greek text (Allen–Halliday–Sikes edition cited via Perseus collection — specific lines not directly fetched this session; direct TEI quotation deferred to verification).

**Herodotus 8.65** — Dikaios's portent at Eleusis before Salamis: the cloud of dust from the procession seen by Persian deserters, rising from the empty sanctuary because the Athenians were evacuated. A topographic proof-text that the sanctuary was the Mysteries' location and was known from a distance (the Thriasian plain).

**Thucydides 2.17, 2.19–21** — Archidamos's march through the Thriasian plain in 431 BCE; Thucydides' geographic note orients the Spartan army "past Eleusis and the Thriasian plain" (ἐς Ἐλευσῖνα καὶ τὸ Θριάσιον πεδίον), which anchors the sanctuary's location in the 5th century.

**Pausanias 1.38.6** (English from verified search, Greek text to be checked against Perseus tlg0525.tlg001 before commit):

> "The Eleusinians have a temple of Triptolemos, of Artemis Propylaia and of Poseidon Pater, and a well called Kallichoron (of the Beautiful Dances), where first the women of the Eleusinians danced and sang to the goddess. They say that the Rharian plain was the first to be sown and the first to bear crops; it is the custom to use sacrificial barley and to make cakes for the sacrifices from its produce. Here is shown a threshing-floor called that of Triptolemos, and an altar."
> — Paus. 1.38.6 (trans. adapted from Jones, Loeb 1918)

**Pausanias 1.38.7** — Pausanias's deliberate silence on the interior of the telesterion: *"from relating these things further I was restrained by a vision in a dream"* (a famous passage on the sacred secret).

## Modern scholarship

- Mylonas, G. E. (1961) *Eleusis and the Eleusinian Mysteries*. Princeton UP. → propose `mylonas-1961-eleusis`. Base reference for the architectural sequence.
- Clinton, K. (1992) *Myth and Cult: The Iconography of the Eleusinian Mysteries*. Stockholm: ActaAth. → propose `clinton-1992-myth-cult`
- Clinton, K. (2005–2008) *Eleusis: The Inscriptions on Stone. Documents of the Sanctuary of the Two Goddesses and Public Documents of the Deme*. 3 vols. Athens: Archaeological Society. → propose `clinton-2005-eleusis-inscriptions`
- Lippolis, E. (2006) *Mysteria: Archeologia e culto del santuario di Demetra a Eleusi*. Milan: Bruno Mondadori. → propose `lippolis-2006-eleusis`
- Miles, M. M. (2012) "Entering demeter's gateway: the Roman Propylon in the City Eleusinion." *Hesperia Supplement* 47. DOI not verified this session.

## Source IDs

- `hom-hymn-dem` — NEW, propose (Homeric Hymn to Demeter)
- `hdt-8-65` — NEW, propose
- `thuc-2-17` — NEW, propose (and `thuc-2-19` / `thuc-2-21` if needed)
- `paus-1-38-6` — NEW, propose
- `mylonas-1961-eleusis` — NEW, propose
- `clinton-1992-myth-cult` — NEW, propose
- `clinton-2005-eleusis-inscriptions` — NEW, propose
- `lippolis-2006-eleusis` — NEW, propose

## Cross-references

- **Pleiades (sanctuary-scoped):** https://pleiades.stoa.org/places/**579910** — "Eleusinian Demeter sanctuary" (VERIFIED 2026-04-24 via ToposText `/place/380235SEle`). The catalog's `579920` is the town/deme-scoped Pleiades ID; for the sanctuary feature specifically, 579910 is the canonical ID.
- **Pleiades (related):** https://pleiades.stoa.org/places/160459928 — "Sanctuary of Metaneira" (related cult site at Eleusis)
- **Pleiades (related):** https://pleiades.stoa.org/places/places/650003009 — "City Eleusinion at Athens" (the urban branch on the N slope of the Acropolis; *not* this feature)
- **ToposText:** entry expected at topostext.org for Eleusis; not verified this session
- **Wikidata:** **Q94299853** — Eleusinian Demeter sanctuary (VERIFIED 2026-04-24; Pleiades P1584 = 579910). The Round-1 Q207181 was "Zlatko Škorić" (Yugoslav footballer b.1941) and is withdrawn.

## Confidence rationale

**Identified.** The sanctuary has been continuously excavated since 1882 (Greek Archaeological Society under D. Philios, and successors). The telesterion foundations are preserved through every phase (Mycenaean megaron B → Solonian → Peisistratid → Kimonian → Iktinos/Periklean → later enlargements). The Kallichoron well is excavated and matches Pausanias's description. No serious modern scholar disputes the identification.

The only caveats worth flagging:
1. The **interior ritual** is forbidden territory by Pausanias's own choice (1.38.7) and remains reconstructed from fragmentary epigraphic + literary evidence (Clinton 1992, 2005).
2. The **Mycenaean continuity** of the cult is argued by Mylonas but disputed (Sourvinou-Inwood, Cosmopoulos). This is a cult-history question, not a location question — the atlas records the location, flagging the period debate in `notes`.

## Handoff notes for the digitizer

- Primary point `[23.5388, 38.0419]` = approximate centre of the telesterion court, from Mylonas's 1961 plan and modern orthophotos (archaeological park of Eleusis / Elefsina).
- **Consider a polygon.** The sacred precinct (peribolos) is well preserved and worth tracing: roughly 130 m N–S × 100 m E–W, bounded by the peribolos wall visible in orthophotos.
- **Sacred Way arrival.** The Sacred Way enters the sanctuary from the NE through the Greater and Lesser Propylaia (Roman rebuilds of Classical originals). The road-to-Athens polyline should terminate at the outer propylon point, approx `[23.5395, 38.0425]` ±30 m.
- **Kallichoron well** (Paus. 1.38.6) — a distinct sub-feature; located just outside the propylaia on the N. If rendering, place at `[23.5390, 38.0423]` ±20 m.
- **Rharian plain** (Paus. 1.38.6) — the agricultural plain NE of the sanctuary; polygon-level reconstruction uncertain. Defer.
- **Confidence band in atlas UI:** show `identified` for the sanctuary centre, but `located` for any sub-feature outside the peribolos (Rharian plain, Asklepieion, the city-deme residential areas).

— Pafsa, 2026-04-24
