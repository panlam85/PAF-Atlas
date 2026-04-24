# R5.3 — Stub expansion + unresolved-reference triage

Starting unresolved refs (from `data/relations/relations.json` minus `data/layers/*` minus existing stubs): **259**

Stubs promoted (→ `stubs_proposed.json`): **52**
Narrative entities (→ `narrative_entities.json`): **32**
ID aliases (→ `id_aliases.json`): **48**
Compound pipe-IDs (→ Jacobs: relation-split-needed): **30**
Drop / sub-feature (below a promoted parent): **150**

## Classification categories

### Promoted to stub (historical/archaeological, citable)

See `stubs_proposed.json`. Every stub cites at least one source already in — or queued for — the register.

Stub IDs (52): `academy-of-plato, lyceum, cynosarges, bouleuterion, tholos, metroon, royal-stoa, eponymous-heroes, stoa-poikile, altar-of-twelve-gods, temple-of-hephaestus, prytaneum-athens, odeion-of-pericles, panathenaic-stadium, monument-of-lysikrates, monument-of-miltiades, olympieion, temple-artemis-agrotera, temple-aphrodite-in-gardens, sanctuary-apollo-delphinius, sanctuary-dionysus-eleuthereus, parthenon, erechtheion, temple-of-athena-polias, temple-athena-nike, propylaia, phlya, athmonia, lakiadai, lamptrae, myrrhinous, prasiae, potami, hymettus, cithaeron, poikilon, colias-promontory, colonus-hippius, cephissus-athens, cephissus-eleusis, phaleron, salamis-island, psyttaleia, patroclus-island, oropos, megara-asty, nisaia, pagae, aegosthena, eleutherae-boundary, marathon-plain, alcathous-acropolis`.

### Aliased to existing feature (feature-ID-alias map)

Jacobs: apply `id_aliases.json` to `relations.json` so FKs resolve without renaming existing features.

| relation-ref | existing-feature | note |
|---|---|---|
| `acropolis` | `acropolis-centre` | |
| `acropolis-wall` | `acropolis-centre` | |
| `aglaurus-enclosure` | `acropolis-centre` | |
| `alcathous-acropolis` | `acropolis-centre` | |
| `amphiaraion-of-oropus` | `amphiareion` | |
| `athens` | `athens-asty` | |
| `athens-city` | `athens-asty` | |
| `brauron` | `brauron-sanctuary` | |
| `cave-of-pan-athens` | `acropolis-centre` | |
| `cave-sanctuary-apollo-beneath-propylaia` | `acropolis-centre` | |
| `central-athens` | `athens-asty` | |
| `city-gate-entry-to-kerameikos` | `dipylon-gate` | |
| `deme-marathon` | `marathon-battlefield` | |
| `eleusis` | `eleusis-asty` | |
| `eleutherae` | `eleutherai-fortress` | |
| `erechtheion` | `acropolis-centre` | |
| `eridanos-river` | `eridanos-stream-reconstructed-classical-course-in-target-area` | |
| `gate-to-kerameikos-route` | `kerameikos` | |
| `ilissos-river-bank` | `ilissos-river` | |
| `inner-kerameikos` | `kerameikos` | |
| `kerameikos-entry-route` | `kerameikos` | |
| `kerameikos-horos` | `kerameikos` | |
| `kerameikos-route` | `kerameikos` | |
| `laurium` | `laurion-district` | |
| `marathon` | `marathon-battlefield` | |
| `munychia` | `piraeus-mounichia` | |
| `oropus-city` | `amphiareion` | |
| `oropus-territory` | `amphiareion` | |
| `outer-kerameikos` | `kerameikos` | |
| `panathenaic-way` | `sacred-way-attica` | |
| `parthenon` | `acropolis-centre` | |
| `pentelikon` | `pentelikon-quarries` | |
| `phalerum` | `piraeus-asty` | |
| `propylaia-entry` | `acropolis-centre` | |
| `prytaneum` | `prytaneum-athens` | |
| `rhamnous` | `rhamnous-fort` | |
| `rhamnous-coastal-settlement` | `rhamnous-fort` | |
| `route-gate-to-kerameikos` | `kerameikos` | |
| `sacred-olive-of-athena` | `acropolis-centre` | |
| `sacred-way` | `sacred-way-attica` | |
| `silver-mines` | `laurion-district` | |
| `sounion` | `sounion-sanctuary` | |
| `sounion-promontory` | `sounion-fort` | |
| `spring-beneath-propylaia` | `acropolis-centre` | |
| `steep-acropolis-side-near-aglaurus` | `acropolis-centre` | |
| `temple-of-athena-polias` | `acropolis-centre` | |
| `temple-of-pandrosus` | `acropolis-centre` | |
| `theater-of-dionysus` | `dionysus-theatre` | |

### Narrative / mythic quarantine

See `narrative_entities.json` (32 entries) + `narrative_entities_schema.json`. These are not loci; they should NOT be stubs. Jacobs: propose new file at `data/narrative_entities.json`.

### Compound pipe-ID refs (relation-split-needed)

These relation rows have pipe-delimited multi-entity object strings. Jacobs: these should be **split into N relation rows**, one per entity, rather than promoted as single stubs. Categorize each pipe-component separately (promote/alias/narrative/drop).

- `aesymnium|hero-shrine-alcathous` → split into 2 rows, each referencing: `aesymnium`, `hero-shrine-alcathous`.
- `agora-remains|temple-of-ajax|statue-of-ajax` → split into 3 rows, each referencing: `agora-remains`, `temple-of-ajax`, `statue-of-ajax`.
- `altar-zephyr|sanctuary-demeter-kore|athena|poseidon` → split into 4 rows, each referencing: `altar-zephyr`, `sanctuary-demeter-kore`, `athena`, `poseidon`.
- `apollo-dionysodotus|artemis-selasphoros|dionysus-anthios|ismenid-nymphs|earth-great-goddess` → split into 5 rows, each referencing: `apollo-dionysodotus`, `artemis-selasphoros`, `dionysus-anthios`, `ismenid-nymphs`, `earth-great-goddess`.
- `athens|carystus` → split into 2 rows, each referencing: `athens`, `carystus`.
- `athens|eleusis` → split into 2 rows, each referencing: `athens`, `eleusis`.
- `attica|tanagra` → split into 2 rows, each referencing: `attica`, `tanagra`.
- `boeotia|attica` → split into 2 rows, each referencing: `boeotia`, `attica`.
- `coastal-houses|inland-sanctuary-of-nemesis` → split into 2 rows, each referencing: `coastal-houses`, `inland-sanctuary-of-nemesis`.
- `demeter|kore` → split into 2 rows, each referencing: `demeter`, `kore`.
- `eleusinian-land|athenian-land` → split into 2 rows, each referencing: `eleusinian-land`, `athenian-land`.
- `eleusis|megara` → split into 2 rows, each referencing: `eleusis`, `megara`.
- `euippus|ischepolis` → split into 2 rows, each referencing: `euippus`, `ischepolis`.
- `grave-of-astycratea|grave-of-manto` → split into 2 rows, each referencing: `grave-of-astycratea`, `grave-of-manto`.
- `heracles-zeus-apollo-healer|heroes-and-wives|hestia-hermes-amphiaraus-amphilochus|aphrodite-panacea-iaso-hygeia-athena-healer|nymphs-pan-achelous-cephisus` → split into 5 rows, each referencing: `heracles-zeus-apollo-healer`, `heroes-and-wives`, `hestia-hermes-amphiaraus-amphilochus`, `aphrodite-panacea-iaso-hygeia-athena-healer`, `nymphs-pan-achelous-cephisus`.
- `kerameikos|royal-stoa` → split into 2 rows, each referencing: `kerameikos`, `royal-stoa`.
- `leucothea|palaemon` → split into 2 rows, each referencing: `leucothea`, `palaemon`.
- `megara-city-graves|hero-shrine-alcathous` → split into 2 rows, each referencing: `megara-city-graves`, `hero-shrine-alcathous`.
- `megara|corinth` → split into 2 rows, each referencing: `megara`, `corinth`.
- `pagae|aegosthena` → split into 2 rows, each referencing: `pagae`, `aegosthena`.
- `pentelikon|parnes|hymettus` → split into 3 rows, each referencing: `pentelikon`, `parnes`, `hymettus`.
- `propylaia-entry|parthenon` → split into 2 rows, each referencing: `propylaia-entry`, `parthenon`.
- `sacred-gate|dipylon-gate` → split into 2 rows, each referencing: `sacred-gate`, `dipylon-gate`.
- `sanctuary-athena-nike-megara|sanctuary-athena-aeantis` → split into 2 rows, each referencing: `sanctuary-athena-nike-megara`, `sanctuary-athena-aeantis`.
- `sanctuary-demeter-phalerum|temple-athena-sciras` → split into 2 rows, each referencing: `sanctuary-demeter-phalerum`, `temple-athena-sciras`.
- `sanctuary-demeter-phalerum|temple-athena-sciras|temple-zeus-phalerum|unknown-gods-altars|heroes-altars|androgeos-altar` → split into 6 rows, each referencing: `sanctuary-demeter-phalerum`, `temple-athena-sciras`, `temple-zeus-phalerum`, `unknown-gods-altars`, `heroes-altars`, `androgeos-altar`.
- `statue-mnesimache|statue-boy-hair-offering` → split into 2 rows, each referencing: `statue-mnesimache`, `statue-boy-hair-offering`.
- `stoas|bronze-statues` → split into 2 rows, each referencing: `stoas`, `bronze-statues`.
- `temple-of-amphiaraus|white-marble-statue-of-amphiaraus` → split into 2 rows, each referencing: `temple-of-amphiaraus`, `white-marble-statue-of-amphiaraus`.
- `tomb-of-pyrgo|tomb-of-iphinoe` → split into 2 rows, each referencing: `tomb-of-pyrgo`, `tomb-of-iphinoe`.

### Drop or treat as sub-feature

Refs that are either:
- **sub-features of a promoted parent** (e.g. sanctuaries inside the Athenian Agora, tombs in the Kerameikos) — track via parent, do not promote as standalone stubs this round;
- **too vague to cite** (`the-sea`, `coast`, broad-region refs); or
- **generic feature-class tokens** (`dromos-road`, `altar-of-love`, `public-war-graves`) where no identifiable primary-source citation locates a single structure. Left unresolved so the epistemic gap is visible in the relations file.

Jacobs: the validator should emit these as warnings, not errors (per Round 4 Decision 1 — relations are a permanent epistemic layer).

Count: 150.

### Scholarly calls (top 5)

1. **`acropolis` → `acropolis-centre` alias vs promoting Parthenon/Erechtheion/Athena Nike/Propylaia as separate stubs.** I did both: the alias absorbs generic references to "the Acropolis", while the four named Periclean monuments get their own stubs because Pausanias distinguishes them and any future Acropolis polygon-subfeature layer will need these IDs. Downstream risk: relation rows that say "X inside acropolis" may be intended for the plateau, not a single monument; digitizer resolves.
2. **`marathon` → `marathon-battlefield` alias vs `marathon-plain` stub.** The battlefield *feature* is in `battlefields.geojson`; `marathon-plain` is the topographic landscape that contains it. I promoted the plain as a stub and aliased bare `marathon` to the battlefield. Pausanias's routes (1.32) and Hdt. 6.102–117 speak of both; this preserves the distinction.
3. **`pentelikon` (mountain) vs `pentelikon-quarries` (infrastructure feature).** The existing feature is the quarries, not the mountain. I aliased `pentelikon` to `pentelikon-quarries` with a FLAG for JonJon: the mountain itself probably deserves its own gazetteer_point or polygon. Marked imperfect.
4. **Oropos split: `oropos` (settlement, promoted) vs `amphiareion` (sanctuary, exists).** Pack refs `oropus-city` and `oropus-territory` were aliased to `amphiareion` provisionally, but the sanctuary is 6 km E of the classical town. FLAG: `oropus-city` should become a separate settlement stub if/when a coordinate is secured.
5. **`phalerum` → `piraeus-asty` alias: WRONG, promoting as stub.** Phaleron is a distinct harbour ~3 km E of Piraeus, pre-Themistoklean. Initially aliased; reversed — promoted as stub `phaleron` with its own citations.
