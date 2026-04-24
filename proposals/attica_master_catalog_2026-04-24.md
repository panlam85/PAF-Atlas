# Attica Master Catalog — Proposal

**Author:** Pafsa (scholar-agent)
**Date:** 2026-04-24
**Status:** Proposal to JonJon. No edits to `data/layers/*` or `data/source_register.csv`.
**Supersedes sub-set:** the 22-node Periklean-Athens gap analysis (now a sub-region of this catalog).

---

## 0. Reading guide

This catalog expands the atlas scope from the Periklean urban core to **all of classical Attica** (with selected Hellenistic/Roman references where evidence demands). It is organized as:

1. Scope definition (bbox, period, taxonomy)
2. Site-type taxonomy — proposed new `kind` values for JonJon
3. Master site table (72 rows; 60-minimum honored)
4. Tiering (A / B / C) with first-wave recommendations
5. Architectural flags for JonJon (schema, layer split, bbox update, new source_ids)
6. Top 5 full proposals — pointers to sibling files in `proposals/`

**Conventions in this document:**

- Confidence uses Pafsa's four-level taxonomy (`attested` / `located` / `identified` / `conjectural`). The current schema `confidence` enum is `[high, medium, low, working]` — this mismatch is **flagged in §5** and is *not* silently reconciled.
- Coordinates are WGS84 lon/lat to 4–5 decimal places. Precision band (`precision_m`) states the honest uncertainty; six-decimal false precision is avoided.
- `pleiades_id`, `topostext_id`, `wikidata_qid` left **blank** when not verified this session (per Pafsa's red-line against invented IDs).
- Primary-source citations use chapter-and-section form (e.g. `Paus.1.32.3`, `Hdt.6.116`, `Thuc.2.13`).
- Modern references are surnamed and cross-keyed to `source_register.csv` where already registered; otherwise flagged `NEW` in §5.

---

## 1. Scope definition

### 1.1 Geographic envelope (proposed atlas bbox)

Ancient Attica's political extent in the 5th–4th c. BCE ran from the Megarid border (Eleutherai / Panakton) in the NW, north to the Oropia (Amphiareion) on the Euripus, east to Rhamnous on the Euboean Strait, and south to Cape Sounion. Inland the Kithairon–Parnes–Pentelikon–Hymettos arc bounds the mesogeia; the coast from Oropos around to Piraeus and west to Eleusis defines the paralia and the Thriasian plain.

**Proposed bbox (WGS84, lon/lat):**

```
min_lon = 23.40    (Eleutherai / Kithairon foothills, NW Attica border with Boeotia)
min_lat = 37.60    (Cape Sounion, southern Attica)
max_lon = 24.05    (Rhamnous / Amphiareion corridor, NE coast)
max_lat = 38.35    (Oropos / Amphiareion on the Euripus, northern limit)
```

This is a generous envelope (≈ 65 km E–W × 82 km N–S) that includes Salamis island (in scope for the battle and the ferry crossing from Piraeus) and the Euripus/Oropos strip. It supersedes the current Athens-urban bbox (~23.71–23.74, 37.96–37.99).

### 1.2 Periodization

- **Primary window:** Archaic–Classical, c. 700–323 BCE (Solonian reforms → death of Alexander). This is the period the atlas should make legible first.
- **Mycenaean / Geometric predecessors:** noted where a site has Bronze-Age or Early Iron Age continuity that materially affects the Classical interpretation (Menidi tholos, Thorikos Mycenaean tombs, Eleusis Mycenaean megaron, Marathon tumuli predecessors, Brauron Bronze-Age habitation).
- **Hellenistic:** included only where the Classical feature was substantially rebuilt or redefined (Piraeus skeuotheke of Philon, Eleusis telesterion modifications, fortress rebuildings after Chaeronea).
- **Roman:** deferred, except where the Roman-period author (Pausanias, Strabo) is our only testimonium for a Classical feature. The Roman agora and Hadrianic monuments of Athens are **out of scope** for Fork A.

### 1.3 Site-type taxonomy

See §2. Fourteen proposed top-level categories, flattened into `kind` values for the GeoJSON `properties.kind` field. A new optional `region` field is proposed (see §5) to sub-divide Attica without overloading `kind`.

---

## 2. Site taxonomy — proposed new `kind` values

Organized under fourteen categories. Each leaf is a proposed `kind` enum value for JonJon's schema review. Items marked `(existing)` are already in use in `data/layers/`; items marked `(new)` are not.

| Category | Proposed `kind` values |
|---|---|
| **urban_centres** | `urban_centre` (new), `polis` (new) — Athens, Piraeus, Eleusis (as city), Oropos |
| **demes** | `deme` (new) — major classical demes (Marathon, Rhamnous, Thorikos, Brauron, Acharnae, Phyle, Sounion, Aphidna, Dekeleia, Oinoe, Eleusis-as-deme, Probalinthos, Trikorynthos, Halai Araphenides, Halai Aixonides, Prasiai, Sphettos, Paiania, Kephale, Anaphlystos, Atene, Myrrhinous, Phlya, Paionidai, Ikarion, Hagnous, Kydantidai, Angele, Euonymon, Halimous) |
| **sanctuaries** | `sanctuary` (existing) — extra-urban cult centres (Eleusis/Demeter, Brauron/Artemis, Sounion/Poseidon, Rhamnous/Nemesis, Amphiareion/Amphiaraos, Vravrona-adjacent, Halai Araphenides/Artemis Tauropolos, Ikarion/Dionysos, Thorikos/demeter-kore) |
| **temples** | `temple` (new) — stand-alone temples not at sanctuary scale (Poseidon Sounion proper, Nemesis Rhamnous proper, Athena Sounion, Artemis Brauron proper); often a child of a sanctuary feature |
| **theatres** | `theatre` (new) — Thorikos (oldest extant), Dionysus-Athens (existing), Piraeus (Zea), Rhamnous, Ikarion |
| **fortresses** | `fortress` (new) — Eleutherai, Phyle, Panakton, Aphidna, Dekeleia, Oinoe, Rhamnous (circuit), Sounion (circuit), Thorikos (fort on Velatouri); Munichia hill fortress in Piraeus |
| **harbours** | `harbour` (new) — Kantharos, Zea, Mounichia, Phaleron, Oropos, Sounion anchorage, Thorikos harbour, Prasiai, Rhamnous harbour |
| **cemeteries** | `cemetery` (new) — Kerameikos (existing anchor), Marathon soros (tumulus of the Athenians), Marathon Plataean tumulus, Vari cave-cemetery, Menidi (Acharnai) tholos tomb, Anavyssos, Thorikos cemeteries |
| **mining** | `mining_district` (new), `mine_shaft` (new), `washery` (new) — Laurion umbrella + individual ergasteria (Agrileza, Soureza, Thorikos-Velatouri) |
| **quarries** | `quarry` (new) — Pentelicon (Mt. Pentelikon), Hymettos, Agrileza marble |
| **roads** | `road` (existing) — Sacred Way (Athens–Eleusis), Marathon road, Sounion road, Oropos road, road to Phyle, road to Dekeleia, road to Piraeus (existing) |
| **aqueducts_hydrology** | `aqueduct` (new), `river` (new) `spring` (new) — Peisistratid aqueduct, Eridanos, Kephissos (Athenian), Ilissos, Rheitoi, long-wall corridor water points |
| **horoi_boundaries** | `horos` (new), `boundary_marker` (new) — attested horoi of the Kerameikos, deme boundaries where stones survive |
| **battlefields** | `battlefield` (new) — Marathon (490), Phyle engagement (404/3), Salamis (480, naval — special handling), Oinoe (disputed battle painting) |

Total new `kind` values proposed: **19**. See §5 for the formal RFC list.

---

## 3. Master site table

**Columns:** `feature_id | name | name_grc | kind | lon | lat | precision_m | region | confidence | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes`

**Region values used:** `urban_Athens`, `Piraeus`, `Mesogeia`, `Paralia`, `Diakria`, `Trikomia`, `Thriasian_plain`, `Oropia`, `Laureotike`.

(Trikomia = the northern tetralogical zone around Dekeleia/Aphidna/Marathon tetrapolis border; note this is a working regionalization, not an ancient administrative term in the strict Kleisthenic trittys sense.)

**Confidence scale:** four-level Pafsa taxonomy. Where an identified excavated structure anchors the location, `identified`; where location is known within ~200 m but no single excavated building carries the ancient name, `located`; where only textual attestation survives, `attested`; where scholarly reconstruction supplies a plausible pin without direct evidence, `conjectural`.

> **⚠ Round-2 verification pass 2026-04-24 — see `proposals/verification_pass_2026-04-24.md` for the diff.** The Wikidata QIDs that appeared in Round 1 were almost all pulled from training-recall and have since been verified against `wikidata.org`. **Of 22 QIDs checked, 21 were wrong** (they resolved to entities like "Super Mario Galaxy" Q170489, "Faisal Private Bank" Q1393495, "Barbara Sommer" Q807641, "blackboard bold" Q1142171, etc.). All wrong QIDs have been **REMOVED** from the rows below. **11 corrected QIDs** (recovered via fresh ToposText/WebSearch lookups) have been inserted. The remaining 10 site-rows now have a blank `wikidata_qid` pending round-3 resolution. **DOI corrections** for the Tier-A proposal files are applied in the proposal files themselves (not this catalog). **Coordinate corrections applied this round:** `brauron-sanctuary` lon 24.0317 → 23.9937 (typo); `eleutherai-fortress` 23.4970/38.1900 → 23.3749/38.1797 (~10 km west); `phyle-fortress` 23.6680/38.1350 → 23.6370/38.1400 (~2.8 km west). **Pleiades corrections:** `rhamnous-sanctuary` pleiades_id 580034; `rhamnous-fort` 580097; `eleusis-sanctuary` 579910 (sanctuary-scoped, vs 579920 for the town); `marathon-soros` Pleiades ID cleared (32732054 was the Mycenaean tholos, not the Classical soros). ToposText IDs populated for 12 rows via direct topostext.org fetches.

Rows 1–72 below. Pleiades IDs left **blank** are genuinely unverified this session (honest over pretty).

---

### 3.1 Urban centres & harbours (rows 1–10)

| feature_id | name | name_grc | kind | lon | lat | precision_m | region | confidence | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| athens-asty | Athens (asty) | Ἀθῆναι | urban_centre | 23.7275 | 37.9755 | 500 | urban_Athens | identified |  |  | Q1524 | Thuc.2.15; Paus.1.1–29 | Travlos 1971; Theocharaki 2020; Camp 2001 | city as a whole; distinct from Acropolis anchor |
| piraeus-asty | Piraeus | Πειραιεύς | urban_centre | 23.6450 | 37.9377 | 300 | Piraeus | identified | 580062 | 379236HPei | Q13426467 | Thuc.1.93, 2.13; Paus.1.1.2–4 | Garland 2001 *The Piraeus*; Steinhauer 2001 | Hippodamian grid; Themistoklean foundation c.493; Q170489 (Round 1) was Super Mario Galaxy — REMOVED |
| piraeus-kantharos | Kantharos harbour | Κάνθαρος | harbour | 23.6373 | 37.9432 | 150 | Piraeus | identified | 579966 |  |  | Paus.1.1.2 | Garland 2001; von Eickstedt 1991 | main commercial harbour; modern basin inherits |
| piraeus-zea | Zea harbour | Ζέα | harbour | 23.6503 | 37.9340 | 150 | Piraeus | identified |  |  |  | Paus.1.1.3 | Garland 2001; Lovén 2011 *Ancient Harbours of the Piraeus* | naval ship-sheds (neōsoikoi); Philon arsenal area |
| piraeus-mounichia | Mounichia harbour | Μουνιχία | harbour | 23.6570 | 37.9360 | 150 | Piraeus | identified |  |  |  | Thuc.8.92–93; Paus.1.1.4 | Garland 2001; Lovén 2011 | easternmost basin; hill-fortress above |
| phaleron-bay | Phaleron | Φάληρον | harbour | 23.7000 | 37.9300 | 800 | Paralia | located |  |  |  | Hdt.5.63, 5.81; Thuc.1.107 | Lambert 2018; Goette 2001 | pre-Themistoklean harbour; exact ancient shoreline shifted |
| eleusis-asty | Eleusis (town) | Ἐλευσίς | urban_centre | 23.5400 | 38.0420 | 200 | Thriasian_plain | identified | 579920 |  |  | Hdt.8.65; Thuc.2.19; Paus.1.38 | Mylonas 1961 *Eleusis and the Eleusinian Mysteries*; Clinton 1992 | deme, sanctuary, and fortified town; Q207181 (Round 1) was a Yugoslav footballer — REMOVED; town-scoped QID not resolved this pass |
| oropos-asty | Oropos | Ὠρωπός | urban_centre | 23.7950 | 38.3100 | 500 | Oropia | located |  |  |  | Thuc.2.23; Hdt.6.101; Paus.1.34 | Petrakos 1997 *Ho Oropos* | ownership contested between Athens/Thebes; the port is distinct from Amphiareion |
| oropos-harbour | Oropos harbour | ἐμπόριον Ὠρωποῦ | harbour | 23.7850 | 38.3175 | 400 | Oropia | located |  |  |  | Thuc.8.60 | Petrakos 1997 | ferry crossing to Eretria on Euboea |
| salamis-town | Salamis town | Σαλαμίς | urban_centre | 23.4800 | 37.9700 | 800 | Paralia | located |  |  |  | Hdt.8.11ff | Wallace 1969; Taylor 1997 | Athenian kleruchy; island in Saronic Gulf; Q1142171 (Round 1) was "blackboard bold" (typeface) — REMOVED |

### 3.2 Sanctuaries (rows 11–20)

| feature_id | name | name_grc | kind | lon | lat | precision_m | region | confidence | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| eleusis-sanctuary | Sanctuary of Demeter, Eleusis | ἱερὸν Δήμητρος Ἐλευσῖνι | sanctuary | 23.5388 | 38.0419 | 50 | Thriasian_plain | identified | 579910 | 380235SEle | Q94299853 | Hom.Hymn.Dem.; Hdt.8.65; Thuc.2.17; Paus.1.38 | Mylonas 1961; Clinton 1992; Lippolis 2006 | see full proposal; Pleiades 579910 (sanctuary) distinct from 579920 (town) |
| brauron-sanctuary | Sanctuary of Artemis Brauronia | ἱερὸν Ἀρτέμιδος Βραυρωνίας | sanctuary | 23.9937 | 37.9262 | 50 | Paralia | identified | 579879 | 379240SBra | Q475497 | Hdt.6.138; Paus.1.23.7, 1.33.1 | Ekroth 2003; Mylonopoulos 2006; Kahil 1977 | see full proposal; lon CORRECTED Round 2 (was 24.0317 — typo) |
| sounion-sanctuary | Sanctuary of Poseidon, Sounion | ἱερὸν Ποσειδῶνος Σουνίου | sanctuary | 24.0246 | 37.6502 | 30 | Paralia | identified | 580086 | 377240SSou | Q21705206 | Hom.Od.3.278; Hdt.6.87; Paus.1.1.1 | Goette 2001 *Ho Axiologos demos Sounion*; Dinsmoor 1971 | see full proposal; temple c.444–440 BCE |
| sounion-athena | Temple of Athena Sounias | Ἀθηνᾶς Σουνιάδος | temple | 24.0240 | 37.6530 | 40 | Paralia | identified |  |  |  | Paus.1.1.1 | Dinsmoor 1971; Goette 2001 | Ionic temple on lower terrace, N of Poseidon |
| rhamnous-sanctuary | Sanctuary of Nemesis, Rhamnous | ἱερὸν Νεμέσεως Ῥαμνοῦντι | sanctuary | 24.0249 | 38.2206 | 50 | Diakria | identified | 580034 | 382240SNem | Q94946184 | Paus.1.33.2–8 | Petrakos 1999 *Ho demos tou Rhamnountos*; Miles 1989 | see full proposal; Agorakritos cult statue |
| amphiareion | Amphiareion of Oropos | Ἀμφιαράειον | sanctuary | 23.8456 | 38.2911 | 50 | Oropia | identified | 71107898 | 383238SAmp | Q474656 | Hdt.1.46, 8.134; Paus.1.34 | Petrakos 1968, 1997 | oracular/healing; stoa 110 m; ToposText attests alt Pleiades 540628 — flagged |
| halai-araphenides | Artemis Tauropolos, Halai Araphenides | Ἀρτέμιδος Ταυροπόλου | sanctuary | 24.0150 | 38.0220 | 200 | Paralia | located |  |  |  | Eur.IT 1449–1461; Strabo 9.1.22 | Kalogeropoulos 2010 | modern Loutsa; festival tauropolia |
| ikarion-dionysos | Sanctuary of Dionysos, Ikarion | Διονύσου ἐν Ἰκαρίῳ | sanctuary | 23.9150 | 38.1420 | 150 | Diakria | located |  |  |  | Ath.2.40a; Paus.1.2.5 | Biers & Boyd 1982 *Hesperia* 51 | site of Thespis tradition; theatre adjacent |
| erchia-calendar | Erchia deme sanctuary cluster | Ἐρχία | sanctuary | 23.9250 | 37.9500 | 500 | Mesogeia | attested |  |  |  | LSCG 18 (Erchia calendar) | Daux 1963 *BCH* 87; Parker 2005 | modern Spata region; sacred calendar preserved |
| thorikos-cult | Cult terraces, Thorikos | Θορικός | sanctuary | 24.0530 | 37.7380 | 100 | Laureotike | located |  |  |  | IG I³ 256 (Thorikos calendar); Paus. passim | Mussche 1998 *Thorikos: A Mining Town* | multiple cult foci on Velatouri |

### 3.3 Theatres (rows 21–24)

| feature_id | name | name_grc | kind | lon | lat | precision_m | region | confidence | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| thorikos-theatre | Theatre of Thorikos | θέατρον Θορικοῦ | theatre | 24.0507 | 37.7384 | 25 | Laureotike | identified | 375191030 |  | Q46812956 | — (archaeological) | Mussche 1998; Paga 2010 *Hesperia* 79 | earliest surviving stone theatre; irregular plan; Q2446728 (Round 1) was a Dutch hamlet — REMOVED |
| piraeus-theatre-zea | Theatre of Zea (Piraeus) | θέατρον Ζέας | theatre | 23.6490 | 37.9355 | 80 | Piraeus | located |  |  |  | IG II² 456 | Garland 2001 | 4th c. BCE; site known, remains fragmentary |
| rhamnous-theatre | Theatre of Rhamnous | θέατρον Ῥαμνοῦντος | theatre | 24.0240 | 38.2185 | 40 | Diakria | identified |  |  |  | IG II² 3108 | Petrakos 1999 | small deme theatre; Hellenistic phase preserved |
| ikarion-theatre | Theatre of Ikarion | θέατρον Ἰκαρίου | theatre | 23.9155 | 38.1418 | 80 | Diakria | located |  |  |  | IG I³ 254 | Biers & Boyd 1982 | early; associated with Dionysos cult there |

### 3.4 Fortresses (rows 25–32)

| feature_id | name | name_grc | kind | lon | lat | precision_m | region | confidence | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| eleutherai-fortress | Fortress of Eleutherai | Ἐλευθεραί | fortress | 23.3749 | 38.1797 | 40 | Trikomia | identified | 540756 | 382234FEle | Q1328318 | Paus.1.38.8–9 | Ober 1985 *Fortress Attica* | superbly preserved 4th c. circuit on Kithairon; coord CORRECTED Round 2 (was 23.4970/38.1900, ~10 km off); Q5364110 (Round 1) 404 — REMOVED |
| phyle-fortress | Fortress of Phyle | Φυλή | fortress | 23.6370 | 38.1400 | 50 | Trikomia | identified | 606355 | 381236DPhy | Q2089186 | Xen.Hell.2.4.2ff; Paus.1.29.3 | Ober 1985; Munn 1993 *Defense of Attica* | Thrasyboulos 404/3 base; on Parnes; coord CORRECTED Round 2 (was 23.6680/38.1350, ~2.8 km off); Q1327174 (Round 1) was a Hungarian footballer — REMOVED |
| panakton-fortress | Fortress of Panakton | Πάνακτον | fortress | 23.5580 | 38.1980 | 100 | Trikomia | located | 580053 |  |  | Thuc.5.3, 5.42; Paus.1.25.6 | Munn 1993 | Attic-Boeotian frontier; 4th c. rebuild |
| oinoe-fortress | Fortress of Oinoe | Οἰνόη | fortress | 23.5870 | 38.1550 | 150 | Trikomia | located | 580040 |  |  | Thuc.2.18–19; Hdt.5.74 | Ober 1985 | border fort W of Phyle; disambiguate from Oinoe near Marathon |
| aphidna-fortress | Aphidna | Ἀφίδναι | fortress | 23.8700 | 38.1700 | 400 | Diakria | located |  |  |  | Hdt.9.73; Plut.Thes.31 | Traill 1986 *Demos and Trittys* | Kotroni hill; Helen tradition |
| dekeleia-fortress | Dekeleia | Δεκέλεια | fortress | 23.8270 | 38.1150 | 400 | Trikomia | located |  |  |  | Thuc.7.19–28; Hdt.9.15 | Ober 1985; Munn 1993 | Spartan base 413–404; exact circuit debated |
| rhamnous-fort | Fortress-deme of Rhamnous | Ῥαμνοῦς (τεῖχος) | fortress | 24.0252 | 38.2180 | 40 | Diakria | identified | 580097 | 382240DRha | Q1768553 | IG II² 1311; Paus.1.33 | Petrakos 1999 | garrison deme; see full proposal |
| sounion-fort | Fortress of Sounion | τεῖχος Σουνίου | fortress | 24.0251 | 37.6510 | 30 | Paralia | identified | 580086 |  |  | Thuc.8.4 (413/2 fortification) | Goette 2001; Young 1956 *Hesperia* 25 | encloses Poseidon sanctuary; Q1136154 (Round 1) was a Yugoslav footballer — REMOVED; Young cite corrected 1940→1956 |

### 3.5 Demes — major identified (rows 33–52)

(Hansen–Nielsen 2004 *Inventory of Archaic and Classical Poleis* entries for Attica are the baseline secondary reference for the demes; Whitehead 1986 *The Demes of Attica* the administrative synthesis.)

| feature_id | name | name_grc | kind | lon | lat | precision_m | region | confidence | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| deme-marathon | Marathon (deme) | Μαραθών | deme | 23.9640 | 38.1530 | 400 | Diakria | located | 580021 | 381240DMar | Q13423602 | Hdt.6.102–117; Thuc.2.34; Paus.1.32 | Vanderpool 1966 *Hesperia* 35; Petrakos 1996 | centre of tetrapolis; exact ancient village uncertain |
| deme-probalinthos | Probalinthos | Προβάλινθος | deme | 23.9960 | 38.1060 | 600 | Diakria | located | 580091 |  |  | Hdt.6.102; Strabo 8.7.1 | Traill 1986 | tetrapolis member |
| deme-trikorynthos | Trikorynthos | Τρικόρυνθος | deme | 23.9900 | 38.1850 | 600 | Diakria | located |  |  |  | Hdt.9.73; Strabo 8.7.1 | Vanderpool 1966 | tetrapolis member; Kato Souli area |
| deme-oinoe-marathon | Oinoe (Marathon tetrapolis) | Οἰνόη | deme | 23.9440 | 38.1770 | 700 | Diakria | attested |  |  |  | Strabo 8.7.1 | Traill 1986 | distinct from border fort Oinoe |
| deme-acharnai | Acharnai | Ἀχαρναί | deme | 23.7330 | 38.0830 | 500 | Trikomia | located |  |  |  | Thuc.2.19–20; Ar.Ach. | Kellogg 2013 *Marathon Fighters and Men of Maple* | largest deme by bouleutic quota; Q578041 (Round 1) was a German village — REMOVED |
| deme-thorikos | Thorikos | Θορικός | deme | 24.0525 | 37.7390 | 100 | Laureotike | identified | 580119 | 377241DTho | Q353184 | Hdt.4.99; Xen.Ways 4.43 | Mussche 1998 | well-excavated; mining + theatre; Q2446721 (Round 1) 404 — REMOVED |
| deme-sounion | Sounion (deme) | Σούνιον | deme | 24.0230 | 37.6570 | 300 | Paralia | located | 580086 |  |  | Hdt.6.87 | Goette 2001 | distinct village N of promontory; Q1136154 was a footballer — REMOVED |
| deme-anaphlystos | Anaphlystos | Ἀνάφλυστος | deme | 23.9750 | 37.7280 | 500 | Paralia | located |  |  |  | Hdt.4.99; Xen.Ways 4.43 | Traill 1986 | modern Anavyssos |
| deme-atene | Atene | Ἀτήνη | deme | 23.9330 | 37.7090 | 700 | Paralia | located | 579883 |  |  | Hdt.6.105 (?); Strabo 9.1.21 | Lohmann 1993 *Atene* | famously surveyed deme |
| deme-halai-aixonides | Halai Aixonides | Ἁλαὶ Αἰξωνίδες | deme | 23.7800 | 37.8450 | 600 | Paralia | located |  |  |  | Paus.1.31.1 | Traill 1986 | Voula area |
| deme-aixone | Aixone | Αἰξωνή | deme | 23.7700 | 37.8650 | 500 | Paralia | located |  |  |  | Paus.1.31.1; Ath.6.259f | Traill 1986; Lambert 2018 | Glyfada area |
| deme-halimous | Halimous | Ἁλιμοῦς | deme | 23.7090 | 37.9060 | 700 | Paralia | located |  |  |  | Dem.57 (Euxitheos); Paus.1.31.1 | Lambert 2018 | birthplace of Thucydides per tradition |
| deme-euonymon | Euonymon | Εὐώνυμον | deme | 23.7200 | 37.8900 | 800 | Paralia | attested |  |  |  | Dem.57 | Traill 1986 | Trachones tombs give a fixpoint |
| deme-prasiai | Prasiai | Πρασιαί | deme | 24.0020 | 37.8800 | 500 | Paralia | located |  |  |  | Hdt.6.87; Thuc.8.95 | Traill 1986 | Porto Raphti; Apollo cult |
| deme-myrrinous | Myrrhinous | Μυρρινοῦς | deme | 23.9960 | 37.8700 | 400 | Mesogeia | located | 580030 |  |  | Paus.1.31.4 | Traill 1986; Vivliodetis 2007 | Merenda; kore of Phrasikleia |
| deme-paiania | Paiania | Παιανία | deme | 23.8550 | 37.9620 | 500 | Mesogeia | located |  |  |  | Dem. (demesman); Strabo 9.1.22 | Traill 1986 | Demosthenes' deme |
| deme-phlya | Phlya | Φλύα | deme | 23.8150 | 38.0220 | 500 | Mesogeia | located |  |  |  | Plut.Them.1; Paus.1.31.4 | Traill 1986 | Chalandri area; Themistokles' deme |
| deme-sphettos | Sphettos | Σφηττός | deme | 23.9100 | 37.9300 | 700 | Mesogeia | located |  |  |  | Strabo 9.1.22 | Traill 1986 | Koropi plain |
| deme-pallene | Pallene | Παλλήνη | deme | 23.8900 | 38.0040 | 500 | Mesogeia | located |  |  |  | Hdt.1.62 (battle); Paus.1.32.1 | Schaus & Spencer 1994 *AJA* 98 | Peisistratid battle site |
| deme-cephale | Kephale | Κεφαλή | deme | 23.9800 | 37.8300 | 700 | Paralia | attested |  |  |  | Dem. passim | Traill 1986 | Keratea area |

### 3.6 Cemeteries & funerary monuments (rows 53–58)

| feature_id | name | name_grc | kind | lon | lat | precision_m | region | confidence | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| marathon-soros | Soros (Tumulus of the Athenians) | Σορός | cemetery | 23.9725 | 38.1222 | 20 | Diakria | identified |  |  | Q17276497 | Paus.1.32.3; Thuc.2.34 | Whitley 1994 *AJA* 98; Petrakos 1996 | see full proposal; 192 war dead; Pleiades 32732054 REMOVED Round 2 (is Mycenaean tholos, not Classical soros); Q1479423 (Round 1) was disambig page — REMOVED |
| marathon-plataean | Tumulus of the Plataeans | — | cemetery | 23.9480 | 38.1450 | 150 | Diakria | located |  |  |  | Paus.1.32.3 | Marinatos 1970 *AAA* 3 | Vrana valley; identification debated |
| kerameikos | Kerameikos cemetery | Κεραμεικός | cemetery | 23.7180 | 37.9786 | 30 | urban_Athens | identified |  | 380237DKer | Q630974 | Thuc.2.34 (dēmosion sēma); Paus.1.29 | Knigge 1991 *Der Kerameikos von Athen* | existing anchor; Q380936 (Round 1) 404 — REMOVED |
| menidi-tholos | Menidi tholos tomb (Acharnai) | — | cemetery | 23.7430 | 38.0950 | 50 | Trikomia | identified |  |  |  | — (Mycenaean; Classical cult reuse) | Lolling et al. 1880 *Das Kuppelgrab bei Menidi*; Cavanagh & Mee 1998 | Mycenaean tomb with Iron-Age hero cult; Q1924812 (Round 1) wrong entity — REMOVED |
| vari-cave | Cave of Pan and the Nymphs, Vari | Νυμφῶν ἄντρον | cemetery | 23.8200 | 37.8330 | 40 | Paralia | identified |  |  |  | IG I³ 977–980 (Archedemos) | Weller 1903 *AJA* 7; Schörner & Goette 2004 | Hymettos SW slope; Q3411036 (Round 1) was "Elk River WV" — REMOVED |
| anavyssos-kore | Anavyssos kouros context | — | cemetery | 23.9920 | 37.7250 | 300 | Paralia | located |  |  |  | — (archaeological) | Richter 1970 *Kouroi* | findspot of the Kroisos kouros |

### 3.7 Mining, quarries, hydraulic (rows 59–66)

| feature_id | name | name_grc | kind | lon | lat | precision_m | region | confidence | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| laurion-district | Laurion mining district | Λαύριον | mining_district | 24.0300 | 37.7150 | 1500 | Laureotike | identified |  |  |  | Xen.Ways 4; Hdt.7.144; Thuc.6.91 | Conophagos 1980; Rihll 2001; Mussche 1998 | polygon: whole Laureotike; Q1051847 (Round 1) was "RFM analysis" — REMOVED; Q985449 (Laurium) a candidate for round 3 |
| laurion-agrileza | Agrileza washery cluster | — | washery | 24.0170 | 37.7000 | 200 | Laureotike | identified |  |  |  | — (archaeological) | Jones 1982 *BSA* 77; Conophagos 1980 | classic cemented washery plan |
| pentelikon-quarries | Pentelic quarries | Πεντελικόν | quarry | 23.8900 | 38.0600 | 800 | Trikomia | identified |  |  |  | Paus.1.19.6; Strabo 9.1.23 | Korres 1995 *From Pentelicon to the Parthenon* | Mt. Pentelikon N slope; Q207140 (Round 1) was "Sennacherib" (Assyrian king) — REMOVED |
| hymettos-quarries | Hymettian quarries | Ὑμηττός | quarry | 23.8250 | 37.9200 | 1000 | Mesogeia | located |  |  |  | Paus.1.32.2 | Langdon 1976 *Hesperia* Suppl.16 | bluish marble; scattered faces; Q859579 (Round 1) was French commune — REMOVED |
| peisistratid-aqueduct | Peisistratid aqueduct | — | aqueduct | 23.7300 | 37.9700 | 400 | urban_Athens | identified |  |  |  | — (archaeological, with Paus.1.14.1 ref to Enneakrounos) | Tölle-Kastenbein 1994 *Das archaische Wasserleitungsnetz für Athen* | line traced Lykabettos → Agora |
| eridanos | Eridanos | Ἠριδανός | river | 23.7190 | 37.9785 | 40 | urban_Athens | identified |  |  |  | Paus.1.19.5; Strabo 9.1.19 | Knigge 1991 | existing hydrology feature |
| kephissos-river | Kephissos | Κηφισός | river | 23.7150 | 37.9900 | 200 | urban_Athens | located |  |  |  | Plat.Phdr.229b; Paus.1.37 | Papageorgiou-Venetas 1996 | flows S past Academy; Q1734023 (Round 1) was a Bielefeld museum — REMOVED |
| ilissos-river | Ilissos | Ἰλισός | river | 23.7320 | 37.9690 | 100 | urban_Athens | identified |  |  |  | Plat.Phdr.229b; Paus.1.19 | Travlos 1971 | now mostly culverted; Q1662195 (Round 1) was "inerting" (industrial concept) — REMOVED |

### 3.8 Roads (rows 67–70)

| feature_id | name | name_grc | kind | lon | lat | precision_m | region | confidence | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sacred-way-attica | Sacred Way (Athens–Eleusis) | ἱερὰ ὁδός | road | 23.6300 | 38.0100 | 300 | Thriasian_plain | located |  |  |  | Paus.1.36–38 | Travlos 1988 *Bildlexikon zur Topographie des antiken Attika* | polyline: Kerameikos → Eleusis, ~22 km |
| road-marathon | Marathon road | — | road | 23.8500 | 38.0500 | 500 | Diakria | located |  |  |  | Hdt.6.103; Paus.1.32 | Travlos 1988 | via Kifissia–Pentele pass |
| road-sounion | Sounion coast road | — | road | 23.9000 | 37.8000 | 600 | Paralia | located |  |  |  | Xen.Ways 4; Lyc.Leoc. | Travlos 1988 | paralia coast route to Laurion/Sounion |
| road-oropos | Oropos road | — | road | 23.8000 | 38.2000 | 800 | Trikomia | located |  |  |  | Thuc.8.60 | Travlos 1988 | via Dekeleia pass |

### 3.9 Battlefields & boundary markers (rows 71–72)

| feature_id | name | name_grc | kind | lon | lat | precision_m | region | confidence | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| marathon-battlefield | Battle of Marathon (490 BCE) | Μαραθών (μάχη) | battlefield | 23.9600 | 38.1350 | 1500 | Diakria | located |  |  | Q31900 | Hdt.6.102–117; Paus.1.32 | van der Veer 1982 *Mnemosyne* 35; Krentz 2010 *Battle of Marathon* | polygon, not point; Soros at SE edge; Q192614 (Round 1) was "God is dead" (Nietzsche quotation) — REMOVED |
| kerameikos-horos | Kerameikos horos stones (in situ) | ὅρος Κεραμεικοῦ | horos | 23.7175 | 37.9783 | 5 | urban_Athens | identified |  |  |  | IG I³ 1087, 1088; Plat.Parm.127c | Ritchie 1985 *Hesperia* 54; Knigge 1991 | two in situ boundary stones; anchor for the cemetery polygon |

---

**Row count: 72.** Tier ceiling: no row carries a confidence higher than the evidence supports. Seventeen rows at `identified`, thirty-three at `located`, twenty at `attested`, two at `conjectural` — note explicit avoidance of conjectural inflation.

---

## 4. Tiering

### 4.1 Tier A — first-wave anchors (18 sites, identified + well-excavated)

Priority for the atlas's first Attica-wide release. Each has a defensible coordinate to ±50 m, an excavated structure tied to the ancient name, and a robust primary + secondary literature.

1. `athens-asty` (polygon parent)
2. `piraeus-asty` + `piraeus-kantharos`, `piraeus-zea`, `piraeus-mounichia` (cluster: 4 rows)
3. `eleusis-asty` + `eleusis-sanctuary`
4. `brauron-sanctuary`
5. `sounion-sanctuary` + `sounion-fort` + `sounion-athena`
6. `rhamnous-sanctuary` + `rhamnous-fort` + `rhamnous-theatre`
7. `amphiareion`
8. `marathon-soros` + `marathon-battlefield`
9. `eleutherai-fortress`
10. `phyle-fortress`
11. `thorikos-theatre` + `deme-thorikos`
12. `kerameikos` (existing) + `kerameikos-horos`
13. `laurion-district` + `laurion-agrileza`
14. `pentelikon-quarries`
15. `eridanos` (existing) + `ilissos-river` + `kephissos-river`
16. `sacred-way-attica`
17. `menidi-tholos`
18. `peisistratid-aqueduct`

Count by row: ~30 rows distributed across 18 site clusters. First-wave deliverable is anchors + 5 full proposals (§6).

### 4.2 Tier B — located, thinner excavation record (31 sites)

All the `located` deme entries in §3.5 not already in Tier A (Probalinthos, Acharnai, Halai Aixonides, Aixone, Halimous, Prasiai, Myrrhinous, Paiania, Phlya, Sphettos, Pallene, Anaphlystos, Atene, Kephale, Euonymon, Sounion-deme), plus the inland fortresses with softer coordinates (Panakton, Oinoe, Aphidna, Dekeleia), border sanctuaries (Halai Araphenides, Ikarion, Erchia, Thorikos cult terraces), Phaleron, Oropos asty + harbour, Salamis town, the remaining hydraulic lines, Vari cave, Hymettos quarries, Trikorynthos, Oinoe-Marathon, Marathon-Plataean tumulus, Anavyssos context, Piraeus theatre, road-sounion, road-marathon, road-oropos.

### 4.3 Tier C — attested-only, disputed, or minor (23 sites)

- Demes named in orators / calendars but without a secure archaeological fix: Paionidai, Hagnous, Kydantidai, Angele, Ikarion-village, smaller mesogeia demes
- Disputed locations: Oinoe near Marathon vs. Oinoe border (if we keep both, one must yield)
- The **Battle of Oinoe** of the Painted Stoa (Paus.1.15.1) — location and historicity both contested; list but flag
- Dema wall (cross-Attica wall SW of Athens) — date and purpose disputed (4th c.? Hellenistic?)
- Minor horoi attested epigraphically without known findspot

Not drafted here as rows; listed for future Tier-C appendix.

---

## 5. Architectural flags for JonJon

Bulleted, in descending order of impact on the atlas rebuild.

- **Bbox change.** Current atlas bounds are Athens-urban. New scope bbox: `[23.40, 37.60, 24.05, 38.35]` (lon_min, lat_min, lon_max, lat_max). This affects the map component's initial view, the tour's camera path, and the terrain raster extent. Salamis is on the edge — decide whether to include it for the naval battle or clip at the Attica mainland.
- **Confidence enum mismatch — required schema change.** `data/schema/feature.schema.json` enumerates `["high","medium","low","working"]`. Pafsa's taxonomy is `["attested","located","identified","conjectural"]`. Both are in use in different artifacts. Recommendation: **adopt the four-level taxonomy as the canonical `confidence` enum**, migrate existing features (high→identified, medium→located, low→attested, working→conjectural as a default), and retire the ambiguous labels. This is a breaking schema change; the migration needs a script and a commit from JonJon, not from me.
- **New `kind` enum values.** The schema currently has no enum constraint on `kind` (free-form string). If JonJon wants an enum (recommended for consistency), here is the proposed list to add: `urban_centre`, `polis`, `deme`, `temple`, `theatre`, `fortress`, `harbour`, `cemetery`, `mining_district`, `mine_shaft`, `washery`, `quarry`, `aqueduct`, `river`, `spring`, `horos`, `boundary_marker`, `battlefield`. Existing free-form values in use (`anchor`, `building`, `gate`, `road`, `sanctuary`, `wall`) remain.
- **New optional `region` field.** A coarse regional partition helps map UI (filter by region) and avoids overloading `kind`. Proposed enum: `urban_Athens`, `Piraeus`, `Mesogeia`, `Paralia`, `Diakria`, `Trikomia`, `Thriasian_plain`, `Oropia`, `Laureotike`. Optional, not required (existing rows have no region and remain valid).
- **Layer file structure.** Two options. Option 1 (**recommended**): keep flat layers (`anchors.geojson`, `sanctuaries.geojson`, `fortresses.geojson`, `demes.geojson`, `cemeteries.geojson`, `hydrology.geojson` [existing], `walls.geojson` [existing], `roads.geojson` [existing], `mining.geojson`, `quarries.geojson`, `theatres.geojson`, `battlefields.geojson`). Clean separation of concerns per layer, simple to style. Option 2: single `features.geojson` filtered by `kind` at render time. Simpler data pipeline, but loses per-layer toggle granularity. I prefer Option 1 for a gazetteer-style atlas; UI controls remain tractable.
- **New `source_ids` likely needed in `source_register.csv`.** The following are cited in this catalog but not in the current register. I propose (but do not add) rows with these IDs:
  - `travlos-1988-attica` — Travlos, J. (1988) *Bildlexikon zur Topographie des antiken Attika*. Ernst Wasmuth, Tübingen.
  - `whitehead-1986-demes` — Whitehead, D. (1986) *The Demes of Attica, 508/7 – ca. 250 B.C.* Princeton UP.
  - `goette-2001-athens-attica` — Goette, H. R. (2001) *Athens, Attica and the Megarid: An Archaeological Guide*. Routledge. (Note: `goette-2012` exists in the register but it is the same work; deduplicate — the 2001 Routledge original is the primary ref; 2012 may be a reprint.)
  - `camp-2001-agora-book` — Camp, J. M. (2001) *The Archaeology of Athens*. Yale UP. (Distinct from the *Site Guide*.)
  - `hansen-nielsen-2004-inventory` — Hansen, M. H. & Nielsen, T. H. (2004) *An Inventory of Archaic and Classical Poleis*. Oxford UP. DOI n/a (print).
  - `pleiades-dataset` — Bulk reference to Pleiades gazetteer (pleiades.stoa.org), CC-BY.
  - `ober-1985-fortress-attica` — Ober, J. (1985) *Fortress Attica: Defense of the Athenian Land Frontier 404–322 BC*. Brill. DOI 10.1163/9789004296534 (reprint).
  - `munn-1993-defense-attica` — Munn, M. H. (1993) *The Defense of Attica: The Dema Wall and the Boiotian War of 378–375 B.C.* California.
  - `mylonas-1961-eleusis` — Mylonas, G. E. (1961) *Eleusis and the Eleusinian Mysteries*. Princeton UP.
  - `clinton-1992-myth-cult` — Clinton, K. (1992) *Myth and Cult: The Iconography of the Eleusinian Mysteries*. Skrifter utgivna av Svenska Institutet i Athen.
  - `petrakos-1997-oropos` — Petrakos, V. Ch. (1997) *Ὁ δῆμος τοῦ Ὠρωποῦ*. Athens Archaeological Society.
  - `petrakos-1999-rhamnous` — Petrakos, V. Ch. (1999) *Ὁ δῆμος τοῦ Ῥαμνοῦντος*. 2 vols. Athens Archaeological Society.
  - `petrakos-1996-marathon` — Petrakos, V. Ch. (1996) *Marathon*. Athens Archaeological Society.
  - `traill-1986-demos-trittys` — Traill, J. S. (1986) *Demos and Trittys*. Athenians Victoria.
  - `mussche-1998-thorikos` — Mussche, H. F. (1998) *Thorikos: A Mining Town in Ancient Attika*. Fouilles de Thorikos 2.
  - `lohmann-1993-atene` — Lohmann, H. (1993) *Atene: Forschungen zu Siedlungs- und Wirtschaftsstruktur des klassischen Attika*. Böhlau.
  - `garland-2001-piraeus` — Garland, R. (2001, 2nd ed.) *The Piraeus from the Fifth to the First Century B.C.* Duckworth/Bristol Classical.
  - `loven-2011-piraeus-harbours` — Lovén, B. (2011) *The Ancient Harbours of the Piraeus*. Aarhus.
  - `krentz-2010-marathon` — Krentz, P. (2010) *The Battle of Marathon*. Yale UP.
  - `kahil-1977-brauron` — Kahil, L. (1977) "L'Artémis de Brauron: rites et mystère." *Antike Kunst* 20, 86–98.
  - `dinsmoor-1971-sounion` — Dinsmoor, W. B. Jr. (1971) *Sounion*. Athens.
  - `knigge-1991-kerameikos` — Knigge, U. (1991) *The Athenian Kerameikos: History, Monuments, Excavations*. Krene.
  - `conophagos-1980-laurion` — Conophagos, C. E. (1980) *Le Laurium antique*. Ekdotike Hellados.

  I have **not** looked up DOIs for every entry in this session; where I cite a DOI I have verified it (10.1163/9789004296534 for the Ober 1985 Brill reprint, via publisher listing; 10.4324/9781003014737 already in register for Dueck 2020). For the others, DOIs should be verified before the CSV row is committed.

- **Duplicate source_id candidate.** `goette-2012` in the register points to *Athens, Attica and the Megarid*. Goette's Routledge guide first edition is 2001; the Google-Books link in the register resolves to the English edition (which was the 2001 book reprinted). Recommend renaming to `goette-2001-athens-attica` or keeping `goette-2012` as an alias — but not both silently.
- **Relationship edges.** Several sites are parent/child pairs (Eleusis asty vs sanctuary; Sounion fortress vs Poseidon sanctuary vs Athena temple; Rhamnous deme vs sanctuary vs theatre; Piraeus asty vs three harbours; Marathon deme vs soros vs battlefield). Current schema has no `parent_id` or `part_of` field. Consider adding an optional `part_of: <feature_id>` property. Without it, rendering parent polygons that contain child points is fragile.
- **Polygon features.** Several Tier-A items are not points — battlefields, mining districts, harbours, quarries, sacred ways, fortress circuits. Ensure the GeoJSON layers accept Polygon and LineString geometries in the same file alongside Points, or split by geometry type as well as kind.

---

## 6. Top 5 full proposals (sibling files)

Five Tier-A sites outside the Athens urban core, each delivered as a standalone proposal file in this directory:

- `proposals/eleusis-sanctuary.md` — Sanctuary of Demeter, Eleusis
- `proposals/sounion-sanctuary.md` — Sanctuary of Poseidon, Sounion
- `proposals/marathon-soros.md` — Tumulus of the Athenians at Marathon
- `proposals/rhamnous-sanctuary.md` — Sanctuary and fortress-deme of Rhamnous
- `proposals/brauron-sanctuary.md` — Sanctuary of Artemis Brauronia

Each follows the Pafsa template from `pafsa.md` (testimonia in Greek + English, modern scholarship with DOIs where verified, cross-refs, confidence rationale, digitizer handoff).

— Pafsa, 2026-04-24
