# Hydrology of Attica — research brief

**Author:** Pafsa
**Date:** 2026-04-25
**Status:** RESEARCH ONLY. No edits to `data/layers/hydrology.geojson` or `data/source_register.csv`. Deliverable for JonJon review.

**Scope.** Periklean Attica (5th c. BCE) hydrology, with awareness of pre-modern (pre-19th c. canalization) regime. Atlas bbox approx 23.4–24.05 / 37.6–38.35.

**Existing layer state.** `data/layers/hydrology.geojson` carries 4 features:
- `eridanos-stream-reconstructed-classical-course-in-target-area` (LineString through Agora/Kerameikos area)
- `eridanos-visible` (LineString, Kerameikos exposed reach, OSM ways concatenated, ~207 m)
- `ilissos-river` (LineString, full ~10 km, OSM-derived)
- `kephissos-river` (LineString, ~27.5 km, OSM-derived)

So the rivers are present; the gaps are (a) springs (Kallirrhoe/Enneakrounos, Klepsydra, Empedo, Asklepieion, Pan, Halirrhothios), (b) Eleusis Kephisos, (c) Erasinos, (d) Charadros + Marathon springs, (e) Kykloboros, (f) the Great Drain, (g) Boeotian-Attic frontier streams (Asopos).

---

## 1. Inventory table

For each: id, ancient name, modern name + status, kind, course, approximate WGS84 source/mouth, confidence, primary testimonia, secondary literature, source_ids needed.

Schema note: existing layer uses `kind: river|stream`. For springs/marshes/aqueduct-channels/drains I am using values that the current schema may not enumerate — flagged as **[Maria RFC]** for any new enum entries. Conservative choice: `kind: spring`, `kind: drain`, `kind: marsh`, `kind: aqueduct_channel`. I do not extend the schema myself.

### A. Athens asty — rivers and streams (already partly mapped)

**A.1 — `kephissos-river-athens` (already mapped — review notes)**
- Ancient: Κηφισ(σ)ός / Kēphis(s)os; Athenian Kephisos to distinguish from Eleusinian Kephisos (B.1) and Boeotian/Phokian Kephisos (out of scope).
- Modern: Kifisos / Κηφισός. Largely culverted under Kifisou Avenue from Nea Filadelfeia south; open reaches in upper Kifisia/Pentelikon foothills.
- Kind: `river`.
- Course: sources on the SW slopes of Pentelikon and the Parnes-Pentelikon saddle (multiple springs above Kifisia, ~38.115 / 23.82 area); flows S-SW through the Athenian plain west of the asty, past the Academy of Plato (Kolonos Hippios), and discharges into Phaleron Bay, traditionally near the modern Faliro delta (~37.94 / 23.68). The ancient mouth is shifted by 19th–20th c. coastline reclamation.
- Source ≈ 23.824 / 38.116; mouth ≈ 23.682 / 37.942 (existing layer endpoints).
- Confidence: **high** (river; identification uncontested). The modern alignment closely tracks the ancient (Travlos 1971 *PDA* fig. 379; Goette 2001).
- Primary testimonia:
  - Plato, *Lysis* 203a (the road παρὰ τὸ τεῖχος ἔξωθεν along the Kephisos to the Academy area).
  - Sophocles, *Oedipus at Colonus* 685–693 (Kephisos waters Kolonos).
  - Strabo 9.1.24 (Athenian plain hydrology).
  - Pausanias 1.37.3 (Kephisos at the bridge on the Sacred Way crossing west of the Academy).
- Secondary: Travlos 1971 *Pictorial Dictionary of Ancient Athens* s.v. Kephisos; Goette 2001 *Athens, Attica and the Megarid*; Costaki 2006 *The Intra Muros Road System of Ancient Athens* (PhD); Theocharaki 2020 *The Ancient City Walls of Athens*.
- source_ids needed: `paus-1-37-3` (NEW), `strabo-9-1-24` (NEW), `plat-lysis-203a` (NEW), `soph-oc-685` (NEW), `travlos-1971-pda` (CHECK), `goette-2001-attica` (CHECK), `costaki-2006-roads` (NEW). Existing layer cites `goette-2012` — verify; possible year-typo of Goette 2001.

**A.2 — `ilissos-river` (already mapped — review notes)**
- Ancient: Ἰλισ(σ)ός / Ilis(s)os.
- Modern: Ilissos / Ιλισός. Almost entirely culverted; small open reaches at Kallimarmaro/Pangrati ravine and at Mets.
- Kind: `river` (in Plato sometimes ποταμός, sometimes ῥεῦμα; modern hydrologically a torrent).
- Course: sources on the W slopes of Hymettos (multiple feeders; principal at the Kaisariani monastery area ~37.97 / 23.79); flows W through Pangrati, S of Olympieion, past the Kallirrhoe/Enneakrounos zone, reaches Phaleron Bay west of Old Faliro.
- Source ≈ 23.767 / 37.988; mouth ≈ 23.682 / 37.942 (existing layer endpoints).
- Confidence: **high** (the river broadly); **medium** for stretch precision; **low** for Phaleron-mouth alignment (heavily disturbed).
- Primary testimonia:
  - Plato, *Phaedrus* 229a–230b (the dialogue's setting on the Ilissos; the πλάτανος; the Kallirrhoe; the altar of Boreas).
  - Pausanias 1.19.5–6.
  - Strabo 9.1.24.
  - Herodotos 6.137; Thuc. 2.15.5.
- Secondary: Travlos 1971 *PDA* s.v. Ilissos; Wycherley 1978 *Stones of Athens*; Greco 2010– *Topografia di Atene* vol. 2.
- source_ids needed: `plat-phaedrus-229` (NEW), `paus-1-19-5` (verify), `paus-1-19-6` (verify), `thuc-2-15` (existing), `hdt-6-137` (NEW), `wycherley-1978-stones` (NEW), `greco-2010-topografia` (NEW).

**A.3 — `eridanos-river` and `eridanos-visible` (already mapped — review notes)**
- Ancient: Ἠριδανός / Ēridanos.
- Modern: nameless; the open Kerameikos reach is signed «Ηριδανός».
- Kind: recommend **stream** uniformly — Strabo 9.1.19 calls it «ποταμίσκος». Current layer is inconsistent (`stream` vs `river`); reconcile.
- Course: rises on NW slopes of Lykabettos / Strefi area; W through what is now Plaka; crosses Roman Agora and Stoa Poikile area; through Athenian Agora (where the Great Drain captures it); through Sacred Gate / Kerameikos; joins Kephisos in the lower plain or discharges toward the bay (after major regrading).
- Source ≈ 23.7401 / 37.9810 (Lykabettos slopes — **conjectural**); Kerameikos exit toward Demosion Sema; downstream junction with Kephisos discussed in Knigge 1991.
- Confidence: **medium** (Kerameikos reach **identified**; upper urban course **located** ±100 m within Agora plate; Lykabettos sources **conjectural**).
- Primary testimonia:
  - Strabo 9.1.19.
  - Pausanias 1.19.5.
  - Hesiod, *Theogony* 338 (mythological Eridanos — note: mythic doublet, *not* the Athenian one; flag for §3).
  - IG II² 2493 (4th c. BCE lease of land «παρὰ τὸν Ἠριδανόν»).
- Secondary: Knigge 1991 *Der Kerameikos von Athen*; Camp 2010 *Athenian Agora: Site Guide*; Agora 19 (Lalonde, Langdon & Walbank 1991) *Inscriptions: Horoi…*; Stroszeck 2014 *Der Kerameikos in Athen*.
- source_ids needed: `strabo-9-1-19` (existing), `paus-1-19-5` (verify), `hes-theog-338` (NEW), `ig-ii2-2493` (NEW), `knigge-1991-kerameikos` (existing — `kerameikos-guide-pdf` per current row), `camp-2010-agora` (CHECK), `agora-19-horoi` (NEW), `stroszeck-2014` (NEW).

**A.4 — `kykloboros-stream` [NEW]**
- Ancient: Κυκλοβόρος / Kykloboros — "the encircling devourer," a torrent.
- Modern: not identified with certainty; conventionally a NW-Athens torrent (Profitis Daniel / Boudouni ravine?), or a Kephisos sub-feeder.
- Kind: `stream` (torrent / wadi).
- Course: NW Athens, draining toward the Kephisos plain; precise alignment unknown.
- Confidence: **attested / working**.
- Primary testimonia:
  - Aristophanes, *Knights* 137 (noise simile).
  - Schol. Ar. *Eq.* 137 (Suda s.v. Κυκλοβόρος, citing Demon FGrH 327 F 2: winter torrent in Attica).
  - Hesychius s.v. Κυκλοβόρος.
- Secondary: Travlos 1971 *PDA* s.v. Kykloboros (treats as unidentified); Wycherley 1978; Threpsiades & Vanderpool 1964 *AAA*; Goette 2001.
- source_ids needed: `ar-eq-137` (NEW), `schol-ar-eq-137` (NEW), `suda-kykloboros` (NEW), `hesych-kykloboros` (NEW). Include only as `confidence: working`.

**A.5 — `great-drain-agora` [NEW]**
- Ancient: no single ancient name; engineered drain (στόμα / ὑπόνομος in generic Greek).
- Modern: archaeological feature, in situ in the Agora excavation.
- Kind: `drain` **[Maria RFC if not in enum]** (else `stream` with `engineered: true`).
- Course: enters the Agora from the SE (collecting Acropolis-N drainage and the Eridanos from the E), runs along the W edge of the Agora square past the Hephaisteion hill, exits NW under the Stoa Basileios area toward the Sacred Gate.
- Source ≈ Eridanos junction near SE Agora (~23.725 / 37.974); outlet ≈ Sacred Gate (~23.7185 / 37.9779).
- Confidence: **identified** (excavated in situ). Periklean date for the W-side run; earlier sections 5th c.; later extensions Hellenistic.
- Primary testimonia: none direct (engineered hydraulic infrastructure not named in surviving texts at this granularity).
- Secondary: Camp 2010 *Athenian Agora: Site Guide* 5th ed.; Thompson & Wycherley 1972 *The Agora of Athens* (Agora 14), pp. 194–198; Shear Jr. 1971 et seq. *Hesperia* preliminary reports.
- source_ids needed: `camp-2010-agora` (CHECK), `agora-14-thompson-wycherley-1972` (NEW), `shear-jr-hesperia-agora-reports` (NEW, generic).
- **Note:** engineered, not natural. Likely belongs in `infrastructure.geojson`; the relationship "Eridanos captured by the Great Drain" should be modeled as a relation, not overlapping geometry.

### B. Western Attica / Thriasian plain

**B.1 — `kephissos-eleusis-river` [NEW]**
- Ancient: Κηφισός (Eleusinian / Thriasian) — second Attic river of this name.
- Modern: Sarantapotamos / Eleusinian Kifisos. Largely seasonal; canalized through the modern Eleusis industrial zone.
- Kind: `river` (seasonal in modern regime; perennial in classical times per Pausanias).
- Course: rises on W slopes of Kithairon / Pateras; flows SE through Thriasian plain past Eleusis, discharges into Bay of Eleusis NW of the sanctuary.
- Source ≈ 23.55 / 38.14 (Pateras foothills); mouth ≈ 23.535 / 38.040 (Eleusis bay shore, modified).
- Confidence: **high** (existence and identification); **medium** for ancient/modern alignment match.
- Primary testimonia:
  - Pausanias 1.38.5 («ῥεῖ δὲ καὶ Κηφισὸς ἐν Ἐλευσῖνι, βιαιότερος ἢ ὁ προτέρου Κηφισοῦ, καὶ παρ' αὐτῷ ἐστιν ὁ καλούμενος Ἐρινεὸς»). Locus classicus: two Attic Kephisoi; the Eleusinian is more violent; the «Ἐρινεός» (wild fig) site is by it.
  - Pausanias 1.38.4–5 broader frame (Sacred Way crossing).
- Secondary: Travlos 1988 *Bildlexikon zur Topographie des antiken Attika* s.v. Eleusis; Mylonas 1961 *Eleusis and the Eleusinian Mysteries*; Clinton 1992; Cosmopoulos 2015 *Bronze Age Eleusis…*.
- source_ids needed: `paus-1-38-5` (CHECK), `paus-1-38-4` (CHECK), `travlos-1988-attika` (CHECK / present per memory), `mylonas-1961-eleusis` (existing per memory), `clinton-1992` (existing per memory).

**B.2 — `rheitoi-springs` [NEW]**
- Ancient: Ῥειτοί / Rheitoi — "Streams," twin saltwater outflows on the Sacred Way between Athens and Eleusis.
- Modern: drained 20th c.; modern oil-refinery zone at Skaramagas.
- Kind: `marsh` or `spring_outflow` **[Maria RFC]**; alternatively two `spring` features connected by a `stream` segment.
- Coords: approx 23.59–23.60 / 38.020 (Skaramagas isthmus).
- Confidence: **identified** (location well known; geomorphology drastically altered).
- Primary testimonia:
  - Pausanias 1.38.1 («Ῥειτοί δὲ καλοῦνται… τὸ μὲν τῆς Κόρης ἱερόν, τὸ δὲ τῆς Δήμητρος»).
  - Thucydides 2.19.2 (Archidamian campaign reaches the Rheitoi).
  - IG I³ 79 (decree of 422/1 BCE on bridging and walling the Rheitoi — key Periklean-era infrastructure inscription).
- Secondary: Travlos 1988; Mylonas 1961; Travlos's *PDA* article on the Sacred Way; *Hesperia* Shear (1973?) on IG I³ 79 — exact citation needs verification.
- source_ids needed: `paus-1-38-1` (CHECK), `thuc-2-19-2` (NEW or CHECK), `ig-i3-79` (NEW — primary inscription), `travlos-1988-attika` (CHECK).

### C. Mesogeia / east coast

**C.1 — `erasinos-river-brauron` [NEW]**
- Ancient: Ἐρασῖνος / Erasinos (Brauronian; not the Argive Erasinos).
- Modern: Erasinos / Ερασίνος. Past Markopoulo and the Brauron archaeological site.
- Kind: `river` (small).
- Course: rises in central Mesogeia (W of Markopoulo, foothills of Hymettos NE flank); flows E past Brauron sanctuary, discharges into bay at Vraona.
- Source ≈ 23.93 / 37.93; mouth ≈ 24.000 / 37.925.
- Confidence: **high** for identification; **medium** for ancient/modern alignment.
- Primary testimonia:
  - Strabo 8.6.8 (lists multiple Erasinoi rivers including the Attic).
  - Pausanias 2.24.6 (Argive Erasinos — note: distinct).
  - Bekker, *Anecdota Graeca* I.444 (lexicographic note on Erasinos at Brauron).
- Secondary: Kahil 1981 (Brauron iconography, DOI verified per memory); Ekroth 2003 (cited per memory); Travlos 1988 s.v. Brauron.
- source_ids needed: `strabo-8-6-8` (NEW), `bekker-anecd-erasinos` (NEW), `kahil-1981` (existing per memory), `travlos-1988-attika` (CHECK).
- Note: river is the topographic anchor for the Artemis Brauronia sanctuary; Euripides *IT* 1462–1467 etiological foundation legend.

**C.2 — `oinoe-spring` and `makaria-spring` — Marathon plain springs [NEW]**
- Ancient: Μακαρία / Makaria — Heraklean spring of the heroic legend.
- Modern: karstic outflows N of Soros, mostly captured by the Marathon Lake / aqueduct system; Mati springs on the coast E of modern town also candidates.
- Kind: `spring` **[Maria RFC if not in enum]**.
- Course: spring → short outflow into Marathon plain marshes → Brexisa marsh → Marathon Bay.
- Coords: **conjectural / working** — multiple candidates (Mati, Vrana, Kato Souli springs).
- Confidence: **attested / working**. Existence of named cult-springs is firm; identification with specific modern outflows is contested.
- Primary testimonia:
  - Pausanias 1.32.6 («πηγὴ ὕδατος Μακαρία») — the Makaria spring at Marathon.
  - Strabo 8.6.19.
  - Euripides, *Heraclidae* 821 (Makaria the maiden, eponym).
- Secondary: Vanderpool 1966 (Marathon monument, DOI verified per memory); van der Veer 1982 (Marathon topography, DOI verified per memory); Petrakos 1996 *Marathon* (in memory list).
- source_ids needed: `paus-1-32-6` (CHECK), `eur-heracleidae-821` (NEW), `vanderpool-1966` (existing), `van-der-veer-1982` (existing), `petrakos-1996-marathon` (existing).

**C.3 — `charadros-marathon` [NEW]**
- Ancient: Χαράδρα / "ravine, torrent" — used as a topographic noun in Herodotos 6.108–117 for the Marathon plain channels. Whether a single river *named* Charadros existed is contested.
- Modern: identified by some scholars with the modern Charadra (Χαράδρα) torrent draining the Vrana valley NW.
- Kind: `stream` (torrent).
- Course: Vrana valley (Pentelikon NE flank) → Marathon plain → Brexisa marsh.
- Source ≈ 23.93 / 38.13; mouth ≈ Brexisa marsh, no clear modern channel.
- Confidence: **working** (descriptive in Herodotos; specific identification a scholarly inference).
- Primary testimonia:
  - Herodotos 6.108–117 passim (torrent and marsh frame the battle topography).
- Secondary: van der Veer 1982; Pritchett 1965 *Studies in Ancient Greek Topography* I (Marathon chapter); Hammond 1968 in *JHS*.
- source_ids needed: `hdt-6-108` (NEW), `hdt-6-117` (existing per memory), `pritchett-1965-topography` (NEW), `hammond-1968-jhs-marathon` (NEW).

### D. Border streams (Boeotian / Megarian frontier)

**D.1 — `asopos-river-attic-stretch` [NEW] — note: marginal scope**
- Ancient: Ἀσωπός / Asopos (Boeotian; river of Plataia).
- Modern: Asopos / Ασωπός. Flows from S Boeotia past Plataia and Tanagra to the Euboean Gulf.
- Kind: `river`.
- Course: forms portion of Attic-Boeotian frontier near Oinoe / Eleutherai; strictly Attic only at fortuitous bends.
- Coords: source ~23.30 / 38.20 (Kithairon S flank); the *Attic* stretch is essentially absent.
- Confidence: **attested**; **inclusion in atlas: working**.
- Primary testimonia:
  - Herodotos 9.31, 9.36, 9.51 (Asopos at Plataia, 479 BCE).
  - Strabo 9.2.24.
  - Pausanias 9.4.4 (Plataia frame).
- Secondary: Fossey 1988 *Topography and Population of Ancient Boiotia*.
- source_ids needed: `hdt-9-31` (NEW), `strabo-9-2-24` (NEW), `paus-9-4-4` (CHECK), `fossey-1988-boiotia` (NEW).
- **Recommendation:** stub, not a feature, until atlas Phase II covers Boeotian frontier.

### E. Springs of the Athenian asty (highest-priority gap)

**E.1 — `kallirrhoe-enneakrounos-spring` [NEW] — and the dispute**
- Ancient: Καλλιρρόη / Kallirrhoe ("fair-flowing"); rebuilt by Peisistratids as the Ἐννεάκρουνος / Enneakrounos ("nine-spouts").
- Modern: location disputed — see §3.
- Kind: `spring` (with associated `fountain_house` infrastructure that properly belongs in `infrastructure.geojson`).
- Confidence: **attested + located**, **identification disputed**.
- Primary testimonia:
  - Thucydides 2.15.5 (Kallirrhoe, later Enneakrounos under the tyrants; near Akropolis; «τὰ πλείστου ἄξια ἐχρῶντο»).
  - Pausanias 1.14.1 (Enneakrounos in the Agora area, before the temple of Demeter Eleusinia).
  - Herodotos 6.137 (Kallirrhoe, archaic frame).
- Secondary: Wycherley 1978; Camp 2010; Costaki 2006; Owens 1982 *BSA* "The Enneakrounos fountain-house"; Tölle-Kastenbein 1994 *Das archaische Wasserleitungsnetz für Athen*.
- source_ids needed: `thuc-2-15-5` (CHECK), `paus-1-14-1` (CHECK), `hdt-6-137` (NEW), `wycherley-1978-stones` (NEW), `owens-1982-bsa-enneakrounos` (NEW), `tolle-kastenbein-1994-wasserleitungsnetz` (NEW).
- See §3 for the dispute.

**E.2 — `klepsydra-spring-acropolis` [NEW]**
- Ancient: Κλεψύδρα / Klepsydra ("water-thief"); on NW slope of the Akropolis, in the cave-and-spring area later associated with Apollo Hypoakraios and the cult of Pan.
- Modern: identified, accessible (constrained); spring chamber a known feature.
- Kind: `spring`.
- Coords: approx **23.7250 / 37.9719** (NW Akropolis slope) — verify on Pleiades.
- Confidence: **identified** (Parsons 1943 *Hesperia*; in continuous bibliography since).
- Primary testimonia:
  - Aristophanes, *Lysistrata* 911–913.
  - Pausanias 1.28.4 (cave of Apollo and Pan, with spring nearby).
  - Plutarch, *Antony* 34.
- Secondary: Parsons 1943 *Hesperia* "Klepsydra and the Paved Court of the Pythion"; Travlos 1971 *PDA* s.v. Klepsydra; Wycherley 1978; Connelly 2014.
- source_ids needed: `ar-lys-911` (NEW), `paus-1-28-4` (NEW), `plut-ant-34` (NEW), `parsons-1943-hesperia-klepsydra` (NEW; DOI 10.2307/146715 — **VERIFY before shipping**).
- **Recommendation:** high-confidence shippable feature. Pleiades likely has an entry; verify.

**E.3 — `empedo-spring-acropolis` [NEW]**
- Ancient: Ἐμπεδώ — pre-Klepsydra name of same spring; lexicographers (Hesychius s.v. Ἐμπεδώ; Suda).
- **Recommendation:** handle as `name_grc_alt` / "former name" attribute on `klepsydra-spring-acropolis`, NOT a separate row.

**E.4 — `pan-cave-spring`**
- Ancient: cave of Pan on NW Akropolis slope, often conflated with Klepsydra.
- Pausanias 1.28.4; Hdt. 6.105 (Pan cave post-Marathon).
- **Recommendation:** stub in `sanctuaries.geojson` not `hydrology.geojson`. Listed for completeness.

**E.5 — `asklepieion-spring` [NEW]**
- Ancient: ἁγία πηγή of the Asklepieion (no fixed proper name; spring integral to cult).
- Modern: spring chamber preserved on S slope of Akropolis at the Asklepieion archaeological precinct.
- Kind: `spring`.
- Coords: approx **23.7271 / 37.9706** — verify against Travlos 1971 plan.
- Confidence: **identified** (standing archaeological feature).
- Primary testimonia: IG II² 4960 etc.; Pausanias 1.21.4 (Asklepieion frame).
- Secondary: Aleshire 1989 *The Athenian Asklepieion*; Riethmüller 2005 *Asklepios*; Travlos 1971 *PDA*.
- source_ids needed: `aleshire-1989-asklepieion` (NEW), `riethmuller-2005-asklepios` (NEW), `paus-1-21-4` (NEW).

**E.6 — `panops-spring` [NEW]**
- Ancient: Πάνοψ / Panops (Plato).
- Plato, *Lysis* 203a–b: the road outside the wall between Academy and Lyceum, by the «πυλίδα ᾗ ἡ Πάνοπος κρήνη».
- Kind: `spring`.
- Coords: **conjectural / working**. Travlos 1971 candidate is in the Academia / Kolonos area.
- Confidence: **attested**; **conjectural** for location.
- Primary: Plato *Lysis* 203a–b.
- Secondary: Travlos 1971 *PDA* s.v. Panops; Costaki 2006; Tölle-Kastenbein 1994.
- source_ids needed: `plat-lysis-203a` (NEW), `travlos-1971-pda` (CHECK), `costaki-2006-roads` (NEW).

**E.7 — `halirrhothios-spring-areopagus` [NEW]**
- Ancient: Ἁλιρρόθιος — spring or watercourse near the Areopagus, in the etiological myth of Ares's trial (Apollodoros 3.14.2; Euripides *Electra* 1258).
- Confidence: **attested / working**. Recommend `working` if mapped at all; could be a narrative entity.
- source_ids: `apollod-3-14-2` (NEW), `eur-electra-1258` (NEW).

### F. Aqueducts (note: not strictly hydrology — flagged for routing)

**F.1 — `peisistratid-aqueduct` (already in `infrastructure.geojson`, R9)**
- Already on atlas; R9 audit flagged Point → LineString upgrade needed.
- Bringing into `hydrology.geojson` would be a category mistake; keep in `infrastructure`.
- Primary: Tölle-Kastenbein 1994; *kollikos-pipe* fragments excavated through Athens.

### G. Hadrianic aqueduct — out of period (note for completeness)

- 2nd c. CE Roman; outside Periklean scope.

---

## 2. Coverage check against the brief's must-cover list

| Brief item | Status |
|---|---|
| Kephisos (Athenian) | A.1 — already in layer |
| Ilissos | A.2 — already in layer |
| Eridanos (Agora/Kerameikos) | A.3 — already in layer (two rows; reconcile) |
| Kykloboros | A.4 — proposed, `working` |
| Kephisos of Eleusis | B.1 — proposed |
| Asopos (Attic stretch) | D.1 — flagged out-of-scope; recommend stub |
| Erasinos (Brauron) | C.1 — proposed |
| Charadros (Marathon) | C.3 — proposed, `working` |
| Oinoe / Makaria spring | C.2 — proposed, `working` (location-uncertain) |
| Kallirrhoe / Enneakrounos | E.1 — proposed; **disputed**, see §3 |
| Klepsydra | E.2 — proposed, **identified** |
| Empedo | E.2 sub-attribute, not separate feature |
| Pan / Klepsydra | E.4 — sanctuary, not hydrology |
| Asklepieion spring | E.5 — proposed |
| Panops | E.6 — proposed, `working` (location-conjectural) |
| Halirrhothios | E.7 — proposed, `working` |
| Wadis/torrents in deme inscriptions | NOT covered systematically — see §4 |
| Great Drain | A.5 — proposed |

**What I am missing or have demoted:**
- Demosion-Sema-area drainage / *bólitos* dump area west of the Dipylon (IG II² 380 etc.) — not a watercourse.
- Rhamnountian springs — cult-springs but no named ancient hydrology feature attested.
- Sounion springs — no testimonia.
- Salamis and Psyttaleia — no Periklean-era named hydrology.
- Anavyssos / Lavrion karst springs — relevant for ore-washing in mines, but unnamed in classical texts. Possible stub set tied to mining infrastructure.

---

## 3. Disputes and uncertainties

### 3.1 The Kallirrhoe / Enneakrounos location dispute (the biggest one)

**The two ancient texts disagree.** One of the most-debated topographic problems in the Athenian asty:

- **Thucydides 2.15.5** locates Kallirrhoe S of the Akropolis (in his archaic-frame description of pre-Theseus Athens), implying the spring on the Ilissos at the Olympieion zone — modern *Kallirrhoe* district. Coords ≈ 23.731 / 37.967.
- **Pausanias 1.14.1** locates Enneakrounos in the Agora area, near the temple of Demeter Eleusinia. Coords ≈ 23.722 / 37.975.

**Three scholarly positions:**

1. **Two-fountain theory** (consensus): Kallirrhoe = natural spring on the Ilissos S of the Akropolis; Peisistratos built a *separate* monumental fountain-house called Enneakrounos in the Agora, fed by the Hymettos aqueduct. Pausanias visits the Agora one; Thucydides describes the older Ilissos spring under its older name. Champions: Wycherley 1978; Owens 1982; Camp 2010.

2. **Single-fountain (Ilissos) theory**: Both names = same Ilissos spring; Pausanias mistaken or describing a different building. Older 19th-c. tradition (Curtius); largely abandoned.

3. **Single-fountain (Agora) theory**: Both refer to SW Agora fountain-house; Thucydides's frame is mythic-archaic. Less common.

**Pafsa's reading:** Two-fountain consensus. Proposal:
- `kallirrhoe-spring-ilissos` — natural spring on the Ilissos, **located**, ~23.731 / 37.967 → goes in `hydrology.geojson`.
- `enneakrounos-fountain-agora` — Peisistratid monumental fountain-house, SW Agora → goes in `infrastructure.geojson` with `fed_by` relation to the Hymettos aqueduct.

### 3.2 Eridanos: real stream vs mythological doublet

Mythological Eridanos (Hes. *Theog.* 338; Hdt. 3.115 sceptical) is separate from the Athenian one. Pausanias 1.19.5, Strabo 9.1.19 («ποταμίσκος»), and IG II² 2493 horos confirm a real stream named Eridanos in Athens. No genuine doubt the Athenian one is real and is the Kerameikos-Agora stream. The mythological doublet should be a narrative entity in `narrative_entities.json`.

### 3.3 Existing layer inconsistency: `kind: river` vs `kind: stream` for the Eridanos

`eridanos-stream-reconstructed-...` is `kind: stream`; `eridanos-visible` is `kind: river`. Same watercourse. **Recommend harmonizing to `kind: stream`** per Strabo's «ποταμίσκος», or merging the two LineStrings.

### 3.4 Charadros at Marathon: name vs feature

Hdt. 6.108–117 uses χαράδρα descriptively. Whether a proper-name *Charadros* stream existed is contested. Pritchett 1965 = descriptive; van der Veer 1982 leans to identification with Vrana valley wash. Confidence: working.

### 3.5 Oinoe at Marathon: which Oinoe?

Two Attic Oinoes exist: (a) Hippothontid, on Boeotian frontier near Eleutherai; (b) Aiantid, near Marathon. The "Oinoe stream" / "Marathon's Oinoe" is the latter; the Battle of Oinoe in the Painted Stoa is the former. Do not conflate.

### 3.6 Halirrhothios: feature or myth?

Myth-etymological. Whether a real Areopagus-foot spring carried this cult name in classical times is uncertain. Recommend `confidence: working` if mapped at all; alternatively quarantine to narrative entities.

---

## 4. Recommended next steps

### 4.1 Ship now (high-confidence; primary-source-grounded)

1. **`kephissos-eleusis-river`** (B.1) — Paus. 1.38.5; identification uncontested. Geometry from OSM Sarantapotamos line, simplified.
2. **`klepsydra-spring-acropolis`** (E.2) — `confidence: high`, `evidence_level: identified`. Single point, ~23.7250 / 37.9719. Verify Pleiades ID first.
3. **`asklepieion-spring`** (E.5) — `confidence: high`, `evidence_level: identified`. Single point.
4. **`great-drain-agora`** (A.5) — `confidence: high`, `evidence_level: identified`. LineString digitized from Camp 2010 / Agora 14 plan. *Provided JonJon approves a `kind: drain` enum or `kind: stream` with `engineered: true` flag.*

### 4.2 Ship as `medium / located`

5. **`erasinos-river-brauron`** (C.1) — well-attested; modern alignment a defensible proxy.
6. **`rheitoi-springs`** (B.2) — well-located but heavily disturbed; ship as two Point springs with note about modern industrial overprint and IG I³ 79.

### 4.3 Ship as `working / attested-only`

7. **`kallirrhoe-spring-ilissos`** (E.1, partial) — two-fountain reading; `confidence: medium`, `evidence_level: located`; note dispute.
8. **`panops-spring`** (E.6) — `confidence: working`, ±300 m precision band, in Academy-Lyceum corridor.
9. **`halirrhothios-spring-areopagus`** (E.7) — `confidence: working`; consider quarantine to narrative entities.
10. **`kykloboros-stream`** (A.4) — `confidence: working`; LineString withheld; consider as narrative-textual entity until topography stabilizes.

### 4.4 Needs raster overlay or field-checking

NOT shippable from this brief. Require Travlos 1971 *PDA* / Judeich 1931 / Curtius–Kaupert plate georeferencing:

- `charadros-marathon-stream` — needs Vrana valley LIDAR or 1:5000 topographic check.
- `makaria-spring` — needs cross-check against Petrakos 1996 *Marathon* plates.
- `eridanos-river` harmonization in the asty — needs Travlos 1971 plan over current OSM trace.
- Asopos Attic-stretch — out of scope; defer to Phase II.

### 4.5 Schema RFCs to JonJon (for Maria)

- Add `kind: spring` to hydrology layer enum (currently only `river`, `stream`).
- Add `kind: drain` (or `kind: aqueduct_channel` + `engineered: true` discriminator) for the Great Drain.
- Add `kind: marsh` for Brexisa marsh and Halai Aixonides salt flats.
- Optional `name_grc_alt: string[]` for name-history (Empedo → Klepsydra).

### 4.6 Source-register additions (preview — Pafsa does NOT edit `source_register.csv` without approval)

**Primary texts (ancient):**
- `paus-1-14-1`, `paus-1-19-5`, `paus-1-19-6`, `paus-1-21-4`, `paus-1-28-4`, `paus-1-32-6`, `paus-1-37-3`, `paus-1-38-1`, `paus-1-38-4`, `paus-1-38-5`, `paus-9-4-4` — verify; backfill with PerseusDL TEI URL.
- `thuc-2-15-5`, `thuc-2-19-2`.
- `hdt-6-105`, `hdt-6-108`, `hdt-6-117`, `hdt-6-137`, `hdt-9-31`, `hdt-9-36`, `hdt-9-51`, `hdt-3-115`.
- `strabo-8-6-8`, `strabo-8-6-19`, `strabo-9-1-19`, `strabo-9-1-24`, `strabo-9-2-24`.
- `plat-lysis-203a`, `plat-phaedrus-229`, `plat-phaedrus-230`.
- `ar-eq-137`, `ar-lys-911`.
- `eur-heracleidae-821`, `eur-electra-1258`, `eur-it-1462`.
- `soph-oc-685`.
- `hes-theog-338`.
- `plut-ant-34`.
- `apollod-3-14-2`.
- `schol-ar-eq-137`, `suda-kykloboros`, `hesych-kykloboros`, `hesych-empedo`, `bekker-anecd-erasinos`.
- `ig-i3-79`, `ig-ii2-2493` — PHI Searchable Greek Inscriptions URL pattern.

**Secondary (peer-reviewed):**
- `parsons-1943-hesperia-klepsydra` — DOI 10.2307/146715 — **VERIFY before shipping**.
- `owens-1982-bsa-enneakrounos`.
- `tolle-kastenbein-1994-wasserleitungsnetz`.
- `aleshire-1989-asklepieion`.
- `riethmuller-2005-asklepios`.
- `wycherley-1978-stones`.
- `costaki-2006-roads`.
- `agora-14-thompson-wycherley-1972`.
- `agora-19-horoi-1991`.
- `stroszeck-2014-kerameikos`.
- `pritchett-1965-topography-i`.
- `hammond-1968-jhs-marathon` — *JHS* 88: 13–57 (1968).
- `fossey-1988-boiotia`.
- `greco-2010-topografia`.

---

## 5. Honest delivery stance

- No live Pleiades / ToposText / Wikidata fetches this session for new features. R2 lesson (95% training-recall QID error rate): **every Pleiades ID and DOI cited is a candidate, not a verification**. JonJon should treat them as audit targets.
- Two highest-leverage moves before any data ingestion: (a) Pleiades verification on the 6 spring features otherwise ready to ship; (b) DOI verification on Parsons 1943, Owens 1982, Hammond 1968 — all training-recall.
- No geometry proposed. LineStrings should be drawn in QGIS by a human against Travlos 1971, OSM, and a 5-m DEM. Coordinates given are scholarly anchor points, not pinning instructions.
- Kallirrhoe/Enneakrounos dispute (§3.1) flagged: map the natural spring in `hydrology.geojson`; route the Peisistratid fountain-house to `infrastructure.geojson` with `fed_by` relation to the Hymettos aqueduct.
- Great Drain is engineered → likely belongs in `infrastructure.geojson`, not `hydrology.geojson`. Schema decision pending.
- Hadrianic aqueduct out of period; not in this brief.
- Source-register cleanup recommended: existing `goette-2012` row used by `kephissos-river` and `ilissos-river` may be a year-typo for Goette 2001 — verify.

---

## Files of interest

- Existing layer (read-only): `data/layers/hydrology.geojson`
- Source register (NOT edited): `data/source_register.csv`
- Schema (read-only): `data/schema/feature.schema.json`
- Pafsa memory: `.claude/agents/pafsa-Memory.md`
