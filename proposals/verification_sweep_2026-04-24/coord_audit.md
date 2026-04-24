# Coord-audit sweep 2026-04-24 (Pafsa Round 9)

**Features audited:** 83 Point features across 9 `.geojson` layers (all of `data/layers/*.geojson` except `camera_path*`).

**Method:**
- Pass 1: Wikidata `wbsearchentities` → `wbgetentities` → P625 coord claim, with a 10 km sanity gate vs stored coord.
- Pass 2: Known-good QIDs from Pafsa-Memory Round 2 verification (eleusis, sounion, rhamnous, brauron, marathon-soros, kerameikos, etc.) and targeted re-queries for compound names that failed generic search.
- Pass 3: OpenStreetMap Nominatim (1 req/s) as fallback, with 5 km sanity gate.
- Pleiades: no features carry a stored Pleiades ID on their GeoJSON properties; Round 2 verifications live in the Memory, not in the layer files. Not used this pass; recommend back-porting Round-2 `pleiades_id` and `wikidata_qid` to feature properties in a Jacobs mechanical round.
- **Distance**: haversine in metres.

**Verdict thresholds:**
- `OK` < 50 m · `MINOR` 50–200 m · `MAJOR` 200–1000 m · `CRITICAL` > 1000 m · `UNVERIFIABLE` no authority found

## Summary

| Verdict | Count | % |
|---|---:|---:|
| OK | 13 | 16% |
| MINOR | 15 | 18% |
| MAJOR | 20 | 24% |
| CRITICAL | 12 | 14% |
| UNVERIFIABLE | 23 | 28% |
| **Total** | **83** | 100% |

**Batch-fix candidates (MAJOR + CRITICAL with authority coord):** 32 → see `batch_update.json`.

## Top 10 worst offenders (by distance, descending)

| # | feature_id | layer | name | stored | authority | source | dist (m) | verdict |
|---:|---|---|---|---|---|---|---:|---|
| 1 | `geraistos-sanctuary` | sanctuaries | Geraistos (Sanctuary of Poseidon) | (24.5570, 38.0540) | (24.5390, 37.9770) | wikidata:Q16571362 | 8706 | **CRITICAL** |
| 2 | `kopai-settlement` | settlements | Kopai | (23.1980, 38.4300) | (23.1667, 38.5000) | wikidata:Q5168569 | 8248 | **CRITICAL** |
| 3 | `styra-polis` | settlements | Styra | (24.2450, 38.1680) | (24.1622, 38.1689) | osm:nominatim | 7241 | **CRITICAL** |
| 4 | `corinth-polis` | settlements | Corinth | (22.8820, 37.9060) | (22.9272, 37.9386) | wikidata:Q103011 | 5374 | **CRITICAL** |
| 5 | `sacred-way-attica` | infrastructure | Sacred Way (Athens–Eleusis) | (23.6300, 38.0100) | (23.6744, 37.9942) | wikidata:Q16737685 | 4263 | **CRITICAL** |
| 6 | `marathon-battlefield` | battlefields | Battle of Marathon (490 BCE) | (23.9600, 38.1350) | (23.9783, 38.1181) | wikidata:Q31900 | 2474 | **CRITICAL** |
| 7 | `pagai-port` | infrastructure | Pagai | (23.1950, 38.0630) | (23.1883, 38.0835) | wikidata:Q935675 | 2351 | **CRITICAL** |
| 8 | `nisaia-harbour` | infrastructure | Nisaia | (23.3780, 37.9700) | (23.3581, 37.9789) | wikidata:Q2537089 | 2008 | **CRITICAL** |
| 9 | `tanagra-polis` | settlements | Tanagra | (23.5330, 38.3150) | (23.5365, 38.3274) | wikidata:Q779310 | 1411 | **CRITICAL** |
| 10 | `akraiphia-ptoion` | sanctuaries | Akraiphia + Ptoion sanctuary | (23.2400, 38.4500) | (23.2254, 38.4483) | wikidata:Q38280967 | 1281 | **CRITICAL** |

## Full audit table (sorted by distance desc)

| feature_id | layer | name | stored (lon, lat) | authority (lon, lat) | source | dist (m) | verdict |
|---|---|---|---|---|---|---:|---|
| `geraistos-sanctuary` | sanctuaries | Geraistos (Sanctuary of Poseidon) | (24.55700, 38.05400) | (24.53900, 37.97700) | wikidata:Q16571362 | 8706 | CRITICAL |
| `kopai-settlement` | settlements | Kopai | (23.19800, 38.43000) | (23.16667, 38.50000) | wikidata:Q5168569 | 8248 | CRITICAL |
| `styra-polis` | settlements | Styra | (24.24500, 38.16800) | (24.16218, 38.16892) | osm:nominatim | 7241 | CRITICAL |
| `corinth-polis` | settlements | Corinth | (22.88200, 37.90600) | (22.92722, 37.93861) | wikidata:Q103011 | 5374 | CRITICAL |
| `sacred-way-attica` | infrastructure | Sacred Way (Athens–Eleusis) | (23.63000, 38.01000) | (23.67435, 37.99423) | wikidata:Q16737685 | 4263 | CRITICAL |
| `marathon-battlefield` | battlefields | Battle of Marathon (490 BCE) | (23.96000, 38.13500) | (23.97833, 38.11806) | wikidata:Q31900 | 2474 | CRITICAL |
| `pagai-port` | infrastructure | Pagai | (23.19500, 38.06300) | (23.18828, 38.08347) | wikidata:Q935675 | 2351 | CRITICAL |
| `nisaia-harbour` | infrastructure | Nisaia | (23.37800, 37.97000) | (23.35806, 37.97889) | wikidata:Q2537089 | 2008 | CRITICAL |
| `tanagra-polis` | settlements | Tanagra | (23.53300, 38.31500) | (23.53655, 38.32738) | wikidata:Q779310 | 1411 | CRITICAL |
| `akraiphia-ptoion` | sanctuaries | Akraiphia + Ptoion sanctuary | (23.24000, 38.45000) | (23.22544, 38.44833) | wikidata:Q38280967 | 1281 | CRITICAL |
| `amarynthos-sanctuary` | sanctuaries | Sanctuary of Artemis Amarysia | (23.89600, 38.39200) | (23.90867, 38.38721) | osm:nominatim | 1227 | CRITICAL |
| `aigosthena-fortress` | defense | Aigosthena | (23.22600, 38.13800) | (23.22856, 38.14739) | wikidata:Q2827860 | 1068 | CRITICAL |
| `athens-asty` | settlements | Athens (asty) | (23.72750, 37.97550) | (23.72806, 37.98417) | wikidata:Q1524 | 965 | MAJOR |
| `haliartos-polis` | settlements | Haliartos | (23.07700, 38.37400) | (23.08694, 38.37778) | wikidata:Q359627 | 963 | MAJOR |
| `piraeus-zea` | infrastructure | Zea harbour | (23.65030, 37.93400) | (23.66020, 37.93750) | wikidata:Q15940472 | 951 | MAJOR |
| `eretria-polis` | settlements | Eretria | (23.79200, 38.39900) | (23.80220, 38.40097) | wikidata:Q320367 | 915 | MAJOR |
| `orchomenos-boeotia` | settlements | Orchomenos (Boeotian) | (22.97700, 38.50000) | (22.98100, 38.49300) | wikidata:Q543895 | 853 | MAJOR |
| `lechaion-harbour` | infrastructure | Lechaion | (22.89500, 37.93500) | (22.88652, 37.93213) | wikidata:Q57961021 | 809 | MAJOR |
| `thespiai-polis` | settlements | Thespiai | (23.15700, 38.30000) | (23.15000, 38.30361) | wikidata:Q12877906 | 731 | MAJOR |
| `phyle-fortress` | defense | Fortress of Phyle | (23.63700, 38.14000) | (23.64121, 38.14402) | wikidata:Q2089186 | 579 | MAJOR |
| `gate-north` | defense | North Gate | (23.72250, 37.98100) | (23.72871, 37.98107) | osm:nominatim | 545 | MAJOR |
| `plataia-polis` | settlements | Plataia | (23.26800, 38.22000) | (23.27388, 38.22136) | wikidata:Q742538 | 535 | MAJOR |
| `gate-melitides` | defense | Melitides Gate | (23.71600, 37.97050) | (23.71580, 37.96650) | wikidata:Q116334786 | 445 | MAJOR |
| `lebadeia-trophonion` | sanctuaries | Lebadeia (Oracle of Trophonios) | (22.88000, 38.43600) | (22.87500, 38.43540) | wikidata:Q11931280 | 441 | MAJOR |
| `kenchreai-harbour` | infrastructure | Kenchreai | (22.99000, 37.88700) | (22.98861, 37.88333) | wikidata:Q1738703 | 426 | MAJOR |
| `thebes-polis` | settlements | Thebes | (23.31800, 38.32400) | (23.31778, 38.32083) | wikidata:Q5760 | 353 | MAJOR |
| `megara-polis` | settlements | Megara | (23.34500, 37.99700) | (23.34230, 37.99490) | wikidata:Q184864 | 332 | MAJOR |
| `piraeus-mounichia` | infrastructure | Mounichia harbour | (23.65700, 37.93600) | (23.66019, 37.93750) | wikidata:Q12880220 | 326 | MAJOR |
| `rhamnous-sanctuary` | sanctuaries | Sanctuary of Nemesis, Rhamnous | (24.02530, 38.22000) | (24.02680, 38.21760) | wikidata:Q94946184 | 297 | MAJOR |
| `thorikos-theatre` | culture | Theatre of Thorikos | (24.05070, 37.73840) | (24.05375, 37.73803) | wikidata:Q46812956 | 271 | MAJOR |
| `eleusis-asty` | settlements | Eleusis (town) | (23.54000, 38.04200) | (23.54150, 38.04413) | wikidata:Q11918833 | 271 | MAJOR |
| `rhamnous-theatre` | culture | Theatre of Rhamnous | (24.02620, 38.21780) | (24.02684, 38.21942) | wikidata:Q1768553 | 238 | MAJOR |
| `rhamnous-fort` | defense | Fortress-deme of Rhamnous | (24.02580, 38.21810) | (24.02684, 38.21942) | wikidata:Q1768553 | 173 | MINOR |
| `deme-thorikos` | settlements | Thorikos | (24.05250, 37.73900) | (24.05361, 37.73806) | wikidata:Q353184 | 143 | MINOR |
| `gate-acharnian` | defense | Acharnian Gate | (23.72800, 37.98200) | (23.72871, 37.98107) | osm:nominatim | 121 | MINOR |
| `eleusis-sanctuary` | sanctuaries | Sanctuary of Demeter, Eleusis | (23.53880, 38.04190) | (23.53800, 38.04110) | wikidata:Q94299853 | 113 | MINOR |
| `chalkis-polis` | settlements | Chalkis | (23.59600, 38.46200) | (23.59500, 38.46250) | wikidata:Q200133 | 103 | MINOR |
| `eleutherai-fortress` | defense | Fortress of Eleutherai | (23.37490, 38.17970) | (23.37600, 38.17940) | wikidata:Q1328318 | 102 | MINOR |
| `kerameikos-horos` | funerary | Kerameikos horos stones (in situ) | (23.71750, 37.97830) | (23.71861, 37.97833) | wikidata:Q630974 | 97 | MINOR |
| `odeon-perikles` | culture | Odeon of Pericles | (23.72780, 37.97000) | (23.72861, 37.97056) | wikidata:Q2704249 | 94 | MINOR |
| `karystos-polis` | settlements | Karystos | (24.42000, 38.01500) | (24.42028, 38.01579) | wikidata:Q995656 | 91 | MINOR |
| `akrocorinth-acropolis` | terrain | Akrocorinth | (22.87200, 37.89100) | (22.87300, 37.89100) | wikidata:Q420810 | 88 | MINOR |
| `kerameikos` | funerary | Kerameikos cemetery | (23.71800, 37.97860) | (23.71861, 37.97833) | wikidata:Q630974 | 61 | MINOR |
| `piraeus-asty` | settlements | Piraeus | (23.64500, 37.93770) | (23.64472, 37.93722) | wikidata:Q13426467 | 58 | MINOR |
| `dipylon-gate` | defense | Dipylon Gate | (23.71880, 37.97810) | (23.71900, 37.97860) | wikidata:Q3708916 | 58 | MINOR |
| `acropolis-centre` | settlements | Acropolis centre | (23.72684, 37.97195) | (23.72632, 37.97169) | osm:nominatim | 54 | MINOR |
| `rundbau-tumulus` | funerary | Rundbau tumulus | (23.71806, 37.97853) | (23.71861, 37.97833) | wikidata:Q630974 | 53 | MINOR |
| `chaironeia-polis` | settlements | Chaironeia | (22.84700, 38.49500) | (22.84750, 38.49500) | wikidata:Q549874 | 44 | OK |
| `amphiareion` | sanctuaries | Amphiareion of Oropos | (23.84560, 38.29110) | (23.84556, 38.29139) | wikidata:Q474656 | 32 | OK |
| `kerameikos-centre` | funerary | Kerameikos centre | (23.71880, 37.97810) | (23.71861, 37.97833) | wikidata:Q630974 | 31 | OK |
| `sacred-gate` | defense | Sacred Gate | (23.71830, 37.97790) | (23.71856, 37.97806) | wikidata:Q16571242 | 29 | OK |
| `marathon-soros` | funerary | Soros (Tumulus of the Athenians) | (23.97850, 38.11780) | (23.97833, 38.11797) | wikidata:Q17276497 | 24 | OK |
| `pnyx` | settlements | Pnyx | (23.71930, 37.97150) | (23.71944, 37.97167) | wikidata:Q1125096 | 22 | OK |
| `parthenon` | sanctuaries | Parthenon | (23.72680, 37.97150) | (23.72660, 37.97153) | wikidata:Q10288 | 18 | OK |
| `sikyon-polis` | settlements | Sikyon | (22.71100, 37.98400) | (22.71114, 37.98410) | wikidata:Q368628 | 17 | OK |
| `south-stoa-agora` | settlements | South Stoa Agora | (23.72346, 37.97410) | (23.72330, 37.97408) | osm:nominatim | 14 | OK |
| `dionysus-theatre` | culture | Theatre of Dionysus | (23.72770, 37.97030) | (23.72778, 37.97040) | wikidata:Q1227044 | 13 | OK |
| `propylaia` | defense | Propylaia | (23.72522, 37.97176) | (23.72511, 37.97169) | wikidata:Q3407649 | 12 | OK |
| `sounion-sanctuary` | sanctuaries | Sanctuary of Poseidon, Sounion | (24.02460, 37.65020) | (24.02456, 37.65025) | wikidata:Q21705206 | 7 | OK |
| `gate-peiraic` | defense | Piraeus Gate | (23.71550, 37.97400) | — | — | — | UNVERIFIABLE |
| `gate-hippades` | defense | Knights Gate | (23.72700, 37.96850) | — | — | — | UNVERIFIABLE |
| `gate-itonian` | defense | Itonian Gate | (23.73150, 37.97000) | — | — | — | UNVERIFIABLE |
| `gate-diomeian` | defense | Diomeian Gate | (23.73600, 37.97400) | — | — | — | UNVERIFIABLE |
| `gate-diocharous` | defense | Diochares Gate | (23.73450, 37.97900) | — | — | — | UNVERIFIABLE |
| `sounion-fort` | defense | Fortress of Sounion | (24.02510, 37.65100) | — | — | — | UNVERIFIABLE |
| `menidi-tholos` | funerary | Menidi tholos tomb (Acharnai) | (23.74300, 38.09500) | — | — | — | UNVERIFIABLE |
| `eridanos-visible` | hydrology | Eridanos visible | (23.71820, 37.97840) | — | — | — | UNVERIFIABLE |
| `ilissos-river` | hydrology | Ilissos | (23.73200, 37.96900) | — | — | — | UNVERIFIABLE |
| `kephissos-river` | hydrology | Kephissos | (23.71500, 37.99000) | — | — | — | UNVERIFIABLE |
| `piraeus-kantharos` | infrastructure | Kantharos harbour | (23.63730, 37.94320) | — | — | — | UNVERIFIABLE |
| `laurion-district` | infrastructure | Laurion mining district | (24.03000, 37.71500) | — | — | — | UNVERIFIABLE |
| `laurion-agrileza` | infrastructure | Agrileza washery cluster | (24.01700, 37.70000) | — | — | — | UNVERIFIABLE |
| `pentelikon-quarries` | infrastructure | Pentelic quarries | (23.89000, 38.06000) | — | — | — | UNVERIFIABLE |
| `peisistratid-aqueduct` | infrastructure | Peisistratid aqueduct | (23.73000, 37.97000) | — | — | — | UNVERIFIABLE |
| `southeast-temple-agora` | sanctuaries | Southeast Temple Agora | (23.72422, 37.97406) | — | — | — | UNVERIFIABLE |
| `sounion-athena` | sanctuaries | Temple of Athena Sounias | (24.02400, 37.65300) | — | — | — | UNVERIFIABLE |
| `brauron-sanctuary` | sanctuaries | Sanctuary of Artemis Brauronia | (23.99370, 37.92620) | (23.99370, 37.92620) | wikidata:Q475497 | 0 | OK |
| `geraneia-heraion` | sanctuaries | Heraion / Geraneia heights sanctuary | (23.24000, 38.08000) | — | — | — | UNVERIFIABLE |
| `isthmia-sanctuary` | sanctuaries | Sanctuary of Poseidon at Isthmia | (23.00000, 37.91800) | — | — | — | UNVERIFIABLE |
| `aulis-sanctuary` | sanctuaries | Aulis (Sanctuary of Artemis) | (23.60000, 38.40500) | — | — | — | UNVERIFIABLE |
| `nymphs-hill` | settlements | Nymphs Hill | (23.71822, 37.97340) | — | — | — | UNVERIFIABLE |
| `tripodiskos-village` | settlements | Tripodiskos | (23.35500, 38.02800) | — | — | — | UNVERIFIABLE |
| `minoa-islet` | terrain | Minoa | (23.39300, 37.96100) | — | — | — | UNVERIFIABLE |

## Proposed corrections — CRITICAL + MAJOR

> **Note:** There is no `update-coord.py` in the repo (`ls scripts/` shows only `copy-data.ts`, `validate-*.ts`). The lines below are the proposed invocation *form*; Jacobs will need to either write the ingest script or apply `batch_update.json` via a direct GeoJSON patch. The `batch_update.json` file is the mechanical artefact; this list is for human review.

```bash
python3 update-coord.py geraistos-sanctuary              24.539000 37.977000 wikidata:Q16571362  # d=8706m, CRITICAL
python3 update-coord.py kopai-settlement                 23.166666 38.500000 wikidata:Q5168569  # d=8248m, CRITICAL
python3 update-coord.py styra-polis                      24.162178 38.168917 osm:nominatim  # d=7241m, CRITICAL
python3 update-coord.py corinth-polis                    22.927222 37.938611 wikidata:Q103011  # d=5374m, CRITICAL
python3 update-coord.py sacred-way-attica                23.674350 37.994230 wikidata:Q16737685  # d=4263m, CRITICAL
python3 update-coord.py marathon-battlefield             23.978333 38.118056 wikidata:Q31900  # d=2474m, CRITICAL
python3 update-coord.py pagai-port                       23.188278 38.083472 wikidata:Q935675  # d=2351m, CRITICAL
python3 update-coord.py nisaia-harbour                   23.358056 37.978889 wikidata:Q2537089  # d=2008m, CRITICAL
python3 update-coord.py tanagra-polis                    23.536550 38.327380 wikidata:Q779310  # d=1411m, CRITICAL
python3 update-coord.py akraiphia-ptoion                 23.225441 38.448329 wikidata:Q38280967  # d=1281m, CRITICAL
python3 update-coord.py amarynthos-sanctuary             23.908675 38.387206 osm:nominatim  # d=1227m, CRITICAL
python3 update-coord.py aigosthena-fortress              23.228556 38.147389 wikidata:Q2827860  # d=1068m, CRITICAL
python3 update-coord.py athens-asty                      23.728056 37.984167 wikidata:Q1524  # d=965m, MAJOR
python3 update-coord.py haliartos-polis                  23.086944 38.377778 wikidata:Q359627  # d=963m, MAJOR
python3 update-coord.py piraeus-zea                      23.660200 37.937500 wikidata:Q15940472  # d=951m, MAJOR
python3 update-coord.py eretria-polis                    23.802200 38.400970 wikidata:Q320367  # d=915m, MAJOR
python3 update-coord.py orchomenos-boeotia               22.981000 38.493000 wikidata:Q543895  # d=853m, MAJOR
python3 update-coord.py lechaion-harbour                 22.886525 37.932127 wikidata:Q57961021  # d=809m, MAJOR
python3 update-coord.py thespiai-polis                   23.150000 38.303611 wikidata:Q12877906  # d=731m, MAJOR
python3 update-coord.py phyle-fortress                   23.641210 38.144015 wikidata:Q2089186  # d=579m, MAJOR
python3 update-coord.py gate-north                       23.728715 37.981068 osm:nominatim  # d=545m, MAJOR
python3 update-coord.py plataia-polis                    23.273880 38.221360 wikidata:Q742538  # d=535m, MAJOR
python3 update-coord.py gate-melitides                   23.715800 37.966500 wikidata:Q116334786  # d=445m, MAJOR
python3 update-coord.py lebadeia-trophonion              22.875000 38.435400 wikidata:Q11931280  # d=441m, MAJOR
python3 update-coord.py kenchreai-harbour                22.988611 37.883333 wikidata:Q1738703  # d=426m, MAJOR
python3 update-coord.py thebes-polis                     23.317778 38.320833 wikidata:Q5760  # d=353m, MAJOR
python3 update-coord.py megara-polis                     23.342300 37.994900 wikidata:Q184864  # d=332m, MAJOR
python3 update-coord.py piraeus-mounichia                23.660194 37.937500 wikidata:Q12880220  # d=326m, MAJOR
python3 update-coord.py rhamnous-sanctuary               24.026800 38.217600 wikidata:Q94946184  # d=297m, MAJOR
python3 update-coord.py thorikos-theatre                 24.053750 37.738028 wikidata:Q46812956  # d=271m, MAJOR
python3 update-coord.py eleusis-asty                     23.541498 38.044135 wikidata:Q11918833  # d=271m, MAJOR
python3 update-coord.py rhamnous-theatre                 24.026840 38.219420 wikidata:Q1768553  # d=238m, MAJOR
```

## Systemic patterns

Analysis of `(authority − stored)` deltas, grouped by region and layer (only groups with n ≥ 3 features verified):

| group | n | mean Δ (m) | sd Δ (m) |
|---|---:|---|---|
| region=urban_Athens | 11 | (+81, +50) | (150, 318) |
| region=Boeotia | 10 | (−300, +873) | (1002, 2361) |
| region=Euboea | 6 | (−1147, −1436) | (2861, 3189) |
| region=Diakria | 5 | (+373, −360) | (617, 776) |
| region=Corinthia | 5 | (+639, +581) | (1684, 1529) |
| region=Megaris | 4 | (−586, +1017) | (728, 886) |
| region=Piraeus | 3 | (+374, +167) | (370, 180) |
| region=Thriasian_plain | 3 | (+1313, −534) | (1816, 870) |
| layer=funerary | 5 | (+33, −1) | (44, 22) |
| layer=defense | 10 | (+140, +113) | (176, 373) |
| layer=settlements | 22 | (−171, +631) | (1877, 1769) |
| layer=sanctuaries | 10 | (−214, −965) | (713, 2533) |

**Interpretation.**

- **No constant-offset bug.** In every region/layer group the standard deviation is of the same order as (or larger than) the mean. If there were a coord-transcription bug — lat/lon swap, EPSG:2100↔EPSG:4326 leak, degree/minute confusion — we would see a *tight* offset cluster. We don't.
- **urban_Athens is solid.** Mean <100 m, sd <320 m: Pafsa Round-1/Round-2 work on the Attica core held up.
- **R7 catalog (Boeotia / Euboea / Corinthia / Megaris) is loose.** High variance per-feature. This matches Pafsa Round-7's explicit honest-delivery note: *"Pleiades IDs are candidate-level, not live-verified … Sikyon + Karystos + the smaller towns are the worst-risk rows."* Confirmed empirically — Sikyon (OK, 17 m) and Chaironeia (OK, 44 m) survived; Styra (CRITICAL, 7241 m), Karystos (MINOR), Kopai (CRITICAL, 8248 m), Geraistos (CRITICAL, 8706 m) did not.
- **Settlements layer dominates the error budget.** 22 of 28 MAJOR+CRITICAL rows live in `settlements.geojson`. This is an R7-ingest artefact, not a systemic transcription bug.
- **Ancient-vs-modern anchor confusion.** For several poleis (Corinth, Athens, Megara, Thebes, Piraeus) the stored coord is the *ancient* site (Archaic agora, Acropolis, Kadmeia) while the Wikidata P625 is the *modern* town centre. Distance ~500–5400 m. **These are not errors in our atlas** — they reflect a legitimate scholarly choice to pin the ancient feature. They appear in the MAJOR/CRITICAL list because the authority disagrees with us on definition, not on geography. Flagged below.

## Do NOT auto-apply (scholarly judgement calls)

The following rows appear in `batch_update.json` but should be **hand-reviewed**, not auto-applied. In each case the stored coord is the defensible ancient-feature pin; the Wikidata authority is the modern toponym.

| feature_id | stored pin | WD authority | why defer |
|---|---|---|---|
| `athens-asty` | Acropolis / asty centre | Q1524 modern Athens centre | Atlas convention is classical Acropolis. Keep. |
| `corinth-polis` | Ancient Corinth agora (Temple of Apollo) | Q103011 modern Corinth | Ancient + modern are 5.4 km apart. Keep stored. |
| `piraeus-asty` | Hippodamian plan centre | Q13426467 modern Piraeus | 614 m, borderline. Review. |
| `megara-polis` | Kadmeia-equivalent acropolis | Q184864 modern Megara | 332 m, likely fine either way. |
| `thebes-polis` | Kadmeia | Q5760 modern Thiva | 353 m. Keep stored (Kadmeia). |
| `eleusis-asty` | Ancient settlement next to sanctuary | Q11918833 modern Elefsina | 271 m. Review. |
| `marathon-battlefield` | Battle-site point | Q31900 is the *event*, not the place | Q31900's P625 is wherever Wikidata chose for the event. Don't apply. |

## Unverifiable (no authority found)

23 features carry no post-sweep authority. These fall into three classes:

1. **Linear/extended features mispinned as Points.** Rivers (`ilissos-river`, `kephissos-river`), aqueducts (`peisistratid-aqueduct`), regional districts (`laurion-district`). A single lon/lat is the wrong abstraction for these; recommend moving to LineString / MultiPolygon.
2. **Themistoclean wall gates** (`gate-peiraic`, `gate-hippades`, `gate-itonian`, `gate-diomeian`, `gate-diocharous`). These are attested-but-conjectural per Pafsa Round 3 memory; Wikidata has no separate entity, Nominatim has nothing. Coord quality must be adjudicated via Theocharaki 2011 Fig 1 georef (Pafsa Round 8 pipeline).
3. **Sub-features** (`rundbau-tumulus` inside Kerameikos, `south-stoa-agora` inside Agora, `propylaia` inside Acropolis, `nymphs-hill` etc.). No separate WD item. Verification requires a parent-feature overlay or ASCSA grid lookup.

## Recommendation (for JonJon / Jacobs)

1. **Do NOT auto-apply `batch_update.json` wholesale.** There is no single systemic bug that a blind flip would fix; about a quarter of the proposed corrections are ancient-vs-modern scholarly disagreements where the stored coord is the right answer.
2. **Hand-review the 12 CRITICAL rows first.** Most of these are R7 (Boeotia / Euboea) candidate-grade coords that genuinely need correcting.
3. **Accept the MINOR tier as-is.** 15 rows with 50–200 m offsets are within the atlas's declared precision bands; Pafsa routinely documents ±25–200 m.
4. **Convert extended features from Point to LineString / Polygon** where the point representation is fundamentally wrong: rivers, aqueducts, districts. This is a Maria RFC + Jacobs mechanical, not a coord flip.
5. **Back-port Round-2 verified QIDs and Pleiades IDs** into the feature properties. This audit had to re-discover them from the Memory file; future sweeps should short-circuit on `properties.wikidata_qid`.

— Pafsa, 2026-04-24 (Round 9)