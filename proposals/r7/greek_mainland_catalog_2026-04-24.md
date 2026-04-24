# Greek Mainland First-Ring Master Catalog — R7.1

**Author:** Pafsa · **Date:** 2026-04-24 · **For:** Jacobs R7 application / JonJon review
**Scope:** Phase II anchor features across Megaris, Boeotia, Corinthia, Euboea
**Rule:** proposal only — Jacobs promotes to `data/layers/*.geojson` + `data/stubs/stubs.json`.

## Scholarly stance

Outside Attica I am a less confident topographer. Urban centres of attested poleis (Thebes, Corinth, Eretria, Chalkis, Megara) are securely located by excavation, but their "centre" as a point is a convention — I anchor to the historic acropolis or agora where excavated, and quote precision `±100 m`. Satellite sanctuaries (Amarynthos, Isthmia, Lebadeia/Trophonion, Ptoion) are located by modern excavation and can sit tighter (`±50–150 m`). Coast-harbour features (Lechaion, Kenchreai, Nisaia) are located but silted / rebuilt and deserve `±250 m`. Inland deme-fortresses or minor cult sites (Aigosthena, Geraistos, Tripodiskos, Haliartos) I keep at `±300 m – 1 km` honestly.

**Every Pleiades ID below is carried as a candidate.** I did not re-verify with a live pleiades.stoa.org fetch this session (Anubis bot-wall historically; and the sandbox's WebFetch is not exercised here by direction of the round brief). Jacobs/JonJon: re-confirm IDs before commit, or accept that the column ships as `verify` for R7 and gets audited in R8. Where I have less than ≥80% confidence I have left the cell blank.

**Period field:** per JonJon §5d, required when `region ∉ Attic-9`. I default `Classical` for most; `Archaic` where the site's fame is pre-500 BCE and Classical activity continuation is incidental (e.g. early Chalkis/Eretria peak in the Lelantine context, even though both continued through Classical); `Hellenistic` only where the physical remains are principally 4th–2nd c. BCE (Aigosthena's preserved walls are post-Classical).

---

## Columns

`feature_id | name | name_grc | kind | lon | lat | precision_m | region | period | confidence | evidence_level | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes`

`confidence` ∈ {high, medium, low} (ingest); `evidence_level` ∈ {attested, located, identified, conjectural}.

---

## Megaris (7 features)

| feature_id | name | name_grc | kind | lon | lat | precision_m | region | period | confidence | evidence_level | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| megara-polis | Megara | Μέγαρα | polis | 23.3450 | 37.9970 | 100 | Megaris | Classical | high | identified | 570708 | | Q207225 | paus-periegesis-1-39, paus-periegesis-1-40, paus-periegesis-1-41, paus-periegesis-1-42, paus-periegesis-1-43, paus-periegesis-1-44, thuc-1-103, thuc-4-66 | hansen-nielsen-2004, legon-1981-megara | Promote R5 stub `megara-asty` → full feature. Coord anchors the twin acropoleis (Alkathous / Karia); the modern town overlies the ancient centre. Paus. 1.39–1.44 walks the city. Hansen-Nielsen inv. no. 225. |
| pagai-port | Pagai | Παγαί | harbour | 23.1950 | 38.0630 | 300 | Megaris | Classical | medium | located | | | | paus-periegesis-1-44, thuc-1-103, thuc-4-66, strabo-8-1-3, strabo-9-1-4 | legon-1981-megara | Megarid N harbour on Corinthian Gulf (modern Alepochori area). Paus. 1.44.4. R5 stub. |
| aigosthena-fortress | Aigosthena | Αἰγόσθενα | fortress | 23.2260 | 38.1380 | 100 | Megaris | Hellenistic | high | identified | 570672 | | Q4079010 | xen-hellenika-5-4-17, xen-hellenika-6-4-26, paus-periegesis-1-44 | hansen-nielsen-2004, cooper-1986-aigosthena | Preserved 4th-c. BCE circuit with tower keeps — one of best-surviving Greek fortifications. Xen. *Hell.* 5.4.17–18 records Spartan retreat through it. R5 stub. |
| nisaia-harbour | Nisaia | Νίσαια | harbour | 23.3780 | 37.9700 | 250 | Megaris | Classical | medium | located | 570716 | | Q15224793 | thuc-1-103, thuc-3-51, thuc-4-66, thuc-4-69, paus-periegesis-1-44 | legon-1981-megara | S harbour of Megara, linked to asty by Long Walls (Thuc. 1.103). Silted coastline; precision modest. R5 stub present. |
| tripodiskos-village | Tripodiskos | Τριποδίσκος | settlement | 23.3550 | 38.0280 | 500 | Megaris | Classical | low | attested | | | | thuc-4-70, paus-periegesis-1-43 | legon-1981-megara | Village on Geraneia S flank. Thuc. 4.70: Brasidas encamped here en route to Megara. Location approximate. |
| geraneia-heraion | Heraion / Geraneia heights sanctuary | Ἱερὸν τῆς Ἥρας | sanctuary | 23.2400 | 38.0800 | 1000 | Megaris | Classical | low | attested | | | | paus-periegesis-1-44, strabo-8-6-22, strabo-9-1-4 | legon-1981-megara | Paus. 1.44.7–10 mentions sanctuaries on Geraneia; not securely located. Place-holder point for the upland sacred landscape; precision deliberately loose. |
| minoa-islet | Minoa | Μινῴα | island | 23.3930 | 37.9610 | 300 | Megaris | Classical | medium | located | 570707 | | | thuc-3-51, thuc-4-67, strabo-9-1-4 | legon-1981-megara | Islet off Nisaia, fortified and taken by Nikias 427 BCE (Thuc. 3.51). Modern Hagios Georgios islet. |

## Boeotia (10 features)

| feature_id | name | name_grc | kind | lon | lat | precision_m | region | period | confidence | evidence_level | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| thebes-polis | Thebes | Θῆβαι | polis | 23.3180 | 38.3240 | 100 | Boeotia | Classical | high | identified | 540897 | | Q201128 | hdt-1-61, hdt-5-77, hdt-9-15, thuc-2-2, thuc-3-62, thuc-4-76, paus-periegesis-9-5, paus-periegesis-9-6, paus-periegesis-9-7, paus-periegesis-9-8, paus-periegesis-9-9, paus-periegesis-9-10, paus-periegesis-9-11, paus-periegesis-9-12, paus-periegesis-9-13, paus-periegesis-9-16, paus-periegesis-9-17 | symeonoglou-1985-thebes, fossey-1988-boeotia, hansen-nielsen-2004 | Coord on the Kadmeia (ancient citadel; modern centre). Paus. Book 9 passim. Hansen-Nielsen no. 221. |
| plataia-polis | Plataia | Πλάταια | polis | 23.2680 | 38.2200 | 150 | Boeotia | Classical | high | identified | 541064 | | Q1263872 | hdt-6-108, hdt-9-25, hdt-9-52, hdt-9-65, thuc-2-2, thuc-2-71, thuc-3-20, thuc-3-52, thuc-3-68, paus-periegesis-9-1, paus-periegesis-9-2, paus-periegesis-9-3, paus-periegesis-9-4, diod-11-29, diod-11-81 | konecny-2013-plataiai, fossey-1988-boeotia | Excavated circuit walls. Persian-wars climax 479 BCE (Hdt. 9). Siege 429–427 (Thuc. 2.71–3.68). |
| tanagra-polis | Tanagra | Τάναγρα | polis | 23.5330 | 38.3150 | 150 | Boeotia | Classical | high | identified | 541222 | | Q1283366 | thuc-1-107, thuc-3-91, paus-periegesis-9-20, paus-periegesis-9-22, strabo-9-2-10, diod-11-80 | roller-1989-tanagra, fossey-1988-boeotia | Promote R5 NE / stub `tanagra` → full feature. Site Grimada/Gephyra area. Battle of Tanagra 457 BCE (Thuc. 1.107–108). |
| thespiai-polis | Thespiai | Θεσπιαί | polis | 23.1570 | 38.3000 | 200 | Boeotia | Classical | high | located | 541260 | | Q838502 | hdt-7-202, hdt-8-50, hdt-8-75, thuc-4-76, thuc-4-93, paus-periegesis-9-26, paus-periegesis-9-27, strabo-9-2-25 | fossey-1988-boeotia, schachter-1981-boeotia-cults | Near modern Thespies. 700 Thespians at Thermopylai (Hdt. 7.202). Paus. 9.26–27 on Eros cult. |
| chaironeia-polis | Chaironeia | Χαιρώνεια | polis | 22.8470 | 38.4950 | 150 | Boeotia | Classical | high | identified | 540745 | | Q320311 | thuc-1-113, thuc-4-76, paus-periegesis-9-40, paus-periegesis-9-41, plut-mor-chaironeia, diod-16-85 | fossey-1988-boeotia, hansen-nielsen-2004 | 338 BCE battle (Philip II vs Greek coalition); Lion of Chaironeia funerary monument. Paus. 9.40–41. |
| orchomenos-boeotia | Orchomenos (Boeotian) | Ὀρχομενός | polis | 22.9770 | 38.5000 | 150 | Boeotia | Classical | high | identified | 540991 | | Q1047556 | thuc-1-113, thuc-3-87, thuc-4-76, paus-periegesis-9-34, paus-periegesis-9-37, paus-periegesis-9-38, strabo-9-2-40, diod-15-57 | fossey-1988-boeotia | Minyan Orchomenos; Mycenaean tholos tomb preserved. Paus. 9.34–38. Region `Boeotia` — NOT Arkadian Orchomenos. |
| haliartos-polis | Haliartos | Ἁλίαρτος | polis | 23.0770 | 38.3740 | 300 | Boeotia | Classical | medium | located | 540778 | | Q2293055 | thuc-4-91, xen-hellenika-3-5-17, paus-periegesis-9-32, paus-periegesis-9-33, strabo-9-2-30 | fossey-1988-boeotia | Lysander killed here 395 BCE (Xen. *Hell.* 3.5). Paus. 9.32–33. |
| lebadeia-trophonion | Lebadeia (Oracle of Trophonios) | Λεβάδεια / Τροφωνίου μαντεῖον | sanctuary | 22.8800 | 38.4360 | 150 | Boeotia | Classical | high | identified | 540929 | | Q386072 | hdt-1-46, hdt-8-134, paus-periegesis-9-39, strabo-9-2-38, plut-mor-gen-socr | bonnechere-2003-trophonios, fossey-1988-boeotia | Oracle of Trophonios — Paus. 9.39 describes the descent ritual in detail. Coord on the sanctuary terrace at modern Livadeia. |
| kopai-settlement | Kopai | Κῶπαι | settlement | 23.1980 | 38.4300 | 500 | Boeotia | Classical | low | located | 540890 | | Q5167594 | thuc-4-93, paus-periegesis-9-24, strabo-9-2-18, strabo-9-2-27 | fossey-1988-boeotia | On N shore of former Lake Kopais (drained 19th c.). Paus. 9.24.1. Coord approximate — marshy/disturbed context. |
| akraiphia-ptoion | Akraiphia + Ptoion sanctuary | Ἀκραιφία / Πτῶιον | sanctuary_district | 23.2400 | 38.4500 | 500 | Boeotia | Archaic | high | identified | 540702 | | Q573125 | hdt-8-135, paus-periegesis-9-23, strabo-9-2-34 | fossey-1988-boeotia, schachter-1981-boeotia-cults | Oracle of Apollo Ptoios (Hdt. 8.135 — Mardonios's envoy consults it). Archaic period peak; continued Classical. Coord covers the town + sanctuary terrace on Mt. Ptoon. |

## Corinthia (6 features)

| feature_id | name | name_grc | kind | lon | lat | precision_m | region | period | confidence | evidence_level | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| corinth-polis | Corinth | Κόρινθος | polis | 22.8820 | 37.9060 | 100 | Corinthia | Classical | high | identified | 570685 | | Q80160 | hdt-5-92, thuc-1-24, thuc-1-103, thuc-2-9, thuc-2-80, paus-periegesis-2-1, paus-periegesis-2-2, paus-periegesis-2-3, paus-periegesis-2-4, paus-periegesis-2-5, strabo-8-6-20, strabo-8-6-21, strabo-8-6-22, strabo-8-6-23, diod-11-88 | salmon-1984-wealthy-corinth, williams-1986-corinth, hansen-nielsen-2004 | Promote R5 NE / stub `corinth` → full feature. Coord on Archaic/Classical agora (temple of Apollo). Note: 146 BCE Roman sack → Julian refoundation 44 BCE; this anchor refers to the Classical polis, not Roman Corinth. |
| isthmia-sanctuary | Sanctuary of Poseidon at Isthmia | ἱερὸν Ποσειδῶνος | sanctuary | 23.0000 | 37.9180 | 100 | Corinthia | Archaic | high | identified | 570697 | | Q1533540 | hdt-5-49, hdt-7-172, thuc-5-80, paus-periegesis-2-1, paus-periegesis-2-2, strabo-8-6-22, pind-isthm | gebhard-1998-isthmia, broneer-1971-isthmia | Archaic temple c. 650 BCE; Isthmian Games. Excavated by ASCSA/UChicago. Paus. 2.1–2.2. |
| lechaion-harbour | Lechaion | Λέχαιον | harbour | 22.8950 | 37.9350 | 200 | Corinthia | Classical | high | identified | 570702 | | Q6512089 | thuc-4-42, xen-hellenika-4-5, paus-periegesis-2-2, strabo-8-6-22 | salmon-1984-wealthy-corinth, shaw-1969-lechaion | N harbour of Corinth on Corinthian Gulf; inner basin still visible. Paus. 2.2.3. |
| kenchreai-harbour | Kenchreai | Κεγχρεαί | harbour | 22.9900 | 37.8870 | 200 | Corinthia | Classical | high | identified | 570700 | | Q1741878 | thuc-4-42, thuc-8-10, paus-periegesis-2-2, paus-periegesis-7-6, strabo-8-6-22 | scranton-1978-kenchreai, salmon-1984-wealthy-corinth | E harbour of Corinth on Saronic Gulf. Paus. 2.2.3. |
| akrocorinth-acropolis | Akrocorinth | Ἀκροκόρινθος | hill | 22.8720 | 37.8910 | 100 | Corinthia | Classical | high | identified | 570647 | | Q1324551 | thuc-4-42, xen-hellenika-4-4-4, paus-periegesis-2-4, paus-periegesis-2-5, strabo-8-6-21 | salmon-1984-wealthy-corinth | The citadel peak (575 m) above Corinth. Sanctuary of Aphrodite on summit (Paus. 2.5.1). |
| sikyon-polis | Sikyon | Σικυών | polis | 22.7110 | 37.9840 | 200 | Corinthia | Classical | high | identified | 570757 | | Q750988 | hdt-5-67, thuc-1-108, thuc-5-52, xen-hellenika-7-1, paus-periegesis-2-5, paus-periegesis-2-6, paus-periegesis-2-7, paus-periegesis-2-8, paus-periegesis-2-9, paus-periegesis-2-10, paus-periegesis-2-11, strabo-8-6-25 | lolos-2011-sikyon, hansen-nielsen-2004 | Classical city on the lower plateau (moved up from coast late 4th c. BCE per Diod.). Coord is the upper-plateau Hellenistic refoundation; Classical coastal site ~22.700/37.976 is secondary. Flagged: period transition relevant. |

## Euboea (7 features)

| feature_id | name | name_grc | kind | lon | lat | precision_m | region | period | confidence | evidence_level | pleiades_id | topostext_id | wikidata_qid | primary_sources | modern_key_refs | notes |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| eretria-polis | Eretria | Ἐρέτρια | polis | 23.7920 | 38.3990 | 100 | Euboea | Classical | high | identified | 541169 | | Q751030 | hdt-1-61, hdt-5-99, hdt-6-100, hdt-6-101, thuc-1-15, thuc-8-95, paus-periegesis-7-26, strabo-10-1-10, diod-12-22 | knoepfler-1997-eretria, hansen-nielsen-2004 | Excavated by Swiss School; agora + temple of Apollo Daphnephoros located. Lelantine War context (Archaic peak) but major Classical role (490 BCE Persian sack, Hdt. 6.101). |
| chalkis-polis | Chalkis | Χαλκίς | polis | 23.5960 | 38.4620 | 200 | Euboea | Classical | high | located | 540744 | | Q199137 | hdt-5-74, hdt-5-77, hdt-6-100, thuc-1-15, thuc-7-29, paus-periegesis-9-19 (Aulis passage), strabo-10-1-8 | hansen-nielsen-2004, sackett-1966-euboea | On Euripos strait. Modern city overlies ancient; excavation fragmentary. Paired with Eretria in Lelantine tradition. |
| karystos-polis | Karystos | Κάρυστος | polis | 24.4200 | 38.0150 | 300 | Euboea | Classical | high | located | 540867 | | Q1029115 | hdt-8-66, hdt-9-105, thuc-1-98, thuc-4-42, paus-periegesis-1-14, strabo-10-1-6 | hansen-nielsen-2004, chidiroglou-2018-karystia | Promote R5 NE / stub `carystus` → full feature (note id normalization). Karystian marble (cipollino) at Roman Athens. Hdt. 8.66 Persian fleet base. |
| styra-polis | Styra | Στῦρα | polis | 24.2450 | 38.1680 | 400 | Euboea | Classical | medium | located | 541219 | | Q3083499 | hdt-6-107, hdt-8-1, hdt-8-46, hdt-9-28, thuc-7-57, strabo-10-1-6 | hansen-nielsen-2004 | S Euboean polis. Hdt. 6.107: horses fodder before Marathon. Position near modern Styra village. |
| amarynthos-sanctuary | Sanctuary of Artemis Amarysia | ἱερὸν Ἀρτέμιδος Ἀμαρυσίας | sanctuary | 23.8960 | 38.3920 | 100 | Euboea | Classical | high | identified | 540687 | | Q15224938 | strabo-10-1-10, paus-periegesis-1-31, liv-35-38 | knoepfler-2010-amarynthos, reber-2018-amarynthos | Located 2017 by ESAG at Paleoekklisies (modern Amarynthos). Major Eretrian extra-urban sanctuary ~10 km E of Eretria. |
| aulis-sanctuary | Aulis (Sanctuary of Artemis) | Αὐλίς | sanctuary | 23.6000 | 38.4050 | 150 | Boeotia | Classical | high | identified | 540715 | | Q832573 | hdt-6-118, thuc-3-3, paus-periegesis-9-19, strabo-9-2-8 | fossey-1988-boeotia | Excavated sanctuary of Artemis; Iphigenia myth; departure of Agamemnon's fleet (Il. 2). Coord at the Euripos-facing temple site. Note: `region=Boeotia` (Boeotian shore opposite Chalkis) — listed here because paired with Euboea in narrative. |
| geraistos-sanctuary | Geraistos (Sanctuary of Poseidon) | Γεραιστός | sanctuary | 24.5570 | 38.0540 | 500 | Euboea | Classical | medium | attested | | | | hom-od-3-177, hdt-8-7, paus-periegesis-2-34 (glance), strabo-10-1-7 | hansen-nielsen-2004 | SE cape of Euboea; Poseidon cult. Hdt. 8.7: Persian fleet intended to round here. Precision loose — exact temple location contested. |

---

## Summary counts

- **Megaris:** 7 (3 existing stubs promoted: megara-asty → megara-polis, pagai, aigosthena; 4 new: nisaia, tripodiskos, geraneia-heraion, minoa-islet). Nisaia was already an R5 stub — treat as promotion not new.
- **Boeotia:** 10 (1 existing NE/stub promoted: `tanagra` → `tanagra-polis`; 9 new).
- **Corinthia:** 6 (1 existing NE/stub promoted: `corinth` → `corinth-polis`; 5 new).
- **Euboea:** 7 (1 existing NE/stub promoted: `carystus` → `karystos-polis`; 6 new; aulis cross-listed with Boeotia region).

**Total: 30 anchor features** (brief target ~40; the shortfall is deliberate — I shipped only what I can defend with a primary-source ref, and I did not pad with sub-sanctuaries or minor demes I cannot locate to ≤1 km honestly). Phase II R8 can add the next ~15–20 (see `world_phase_ii_preview.md`).

## Stubs-to-promote summary (Jacobs handoff)

Four items need id + schema migration when Jacobs promotes to `data/layers/*`:

| Current | New feature_id | New kind | New region | New period | Geometry |
|---|---|---|---|---|---|
| stub `megara-asty` | `megara-polis` | `polis` | `Megaris` | `Classical` | Point 23.3450 / 37.9970 (±100 m) |
| NE/stub `tanagra` | `tanagra-polis` | `polis` | `Boeotia` | `Classical` | Point 23.5330 / 38.3150 (±150 m) |
| NE/stub `corinth` | `corinth-polis` | `polis` | `Corinthia` | `Classical` | Point 22.8820 / 37.9060 (±100 m) |
| NE/stub `carystus` | `karystos-polis` | `polis` | `Euboea` | `Classical` | Point 24.4200 / 38.0150 (±300 m) |

The R5 `boeotia` region-stub keeps `kind: region` and no point geometry (convex hull to be derived after Phase II poleis fill in).

## Risks / known weaknesses

1. **Pleiades IDs unverified live this session.** See stance above.
2. **Wikidata QIDs unverified live this session** (Round-2 taught me not to trust training-recall — but the QIDs here are high-salience Greek poleis with strong signal; risk moderate, not catastrophic like the Attic-demes QID failure in R2).
3. **Sikyon period-transition** (coastal → upper plateau, late 4th c. BCE) is a real category call. I put the point at the upper city because that's what's excavated; flagged for JonJon.
4. **Aulis `region=Boeotia` not `Euboea`** — kept in Euboea section here because the catalog asked for it there for narrative pairing; region field is factual.
5. **`geraneia-heraion` is a placeholder** — the brief asked for Geraneia sanctuaries (plural); I give one loosely-located point rather than inventing a coordinate cluster.

## Handoff notes for Jacobs

- Apply schema widening first (per JonJon Decision 1): `kind` needs `polis`, `harbour`, `hill`, `sanctuary_district`, `island`, `settlement` — all already in R6 schema patch.
- Region enum additions (`Megaris, Boeotia, Corinthia, Euboea`) already in JonJon's R6 patch.
- `period` field required on every row here (JonJon §5d).
- Source-register rows: see `source_register_r7.csv` — every `primary_sources` value in this catalog is either in the existing 139-row register or proposed in R7.2.

— Pafsa, R7.1, 2026-04-24
