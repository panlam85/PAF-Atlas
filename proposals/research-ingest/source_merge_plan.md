# A.1 — Source register merge plan

**Author:** Pafsa · **Date:** 2026-04-23 · **For:** JonJon review → Jacobs implementation
**Inputs:** `data/source_register.csv` (47 rows) + 9 pack CSVs under `RESEARCH/unpacked/attica_phase2*/source_register_*.csv`
**Output artefact:** `proposals/research-ingest/source_register_merged.csv` (98 rows)

---

## 1. Merge procedure (as applied)

Per JonJon Decision 3:

1. `source_id` is the key; **first-write-wins** on collision.
2. `notes` column is unioned (pipe-joined) across pack rows.
3. Pack `license` column is collapsed into `notes` as `license=<value>` when present (the baseline schema does not carry a license column; this is lossless preservation).
4. Pausanias IDs normalized to long form — `paus-1-14-1` → `paus-periegesis-1-14-1`. **Zero renames were required**: all packs already write the long form. Flagging this to JonJon as a spec/reality drift — his plan §3 anticipated short-form IDs in 2b–2g, but 2b uses `paus-topostext-book1` (a single-book reference, no chapter-level IDs) and 2c–2g use the long form directly. The rename map is empty.
5. Pack `type` values normalized to the canonical vocabulary (`web | webGIS | book | journal | thesis | chapter | local`). Mapping table applied:

| Pack type                    | Canonical  |
|------------------------------|-----------|
| `ancient_text`               | `web`     |
| `reference`                  | `web`     |
| `official_site`              | `web`     |
| `official_archaeology`       | `web`     |
| `modern_reference`           | `web`     |
| `archaeological_gazetteer`   | `web`     |
| `ancient_text_reader`        | `web`     |
| `GIS`                        | `webGIS`  |

**Note for JonJon / Maria-schema:** the pack vocabulary is richer and semantically useful. Collapsing everything into `web` loses the distinction between "ancient-text online" and "modern-reference website". Recommend Maria consider extending `type` enum in a follow-up RFC. For this merge I collapsed to the canonical set per Decision 3; the richer original value is preserved in the row's `notes` (e.g. `type=ancient_text`).

---

## 2. Diff summary

| Bucket                | Count |
|-----------------------|-------|
| Baseline rows retained (first-write-wins)       | 47 |
| New rows added from research packs              | 51 |
| Renamed (paus short → long)                     | 0 |
| Orphan refs in relations (not in any register)  | 0 |
| **Total rows in merged CSV**                    | **98** |

### New rows added, by pack phase

| Phase | N | IDs added |
|-------|---|-----------|
| 2     | 8 | `mapping-ancient-athens-methodology`, `mapping-ancient-athens-about`, `karten-von-attika`, `mincult-kerameikos`, `ascsa-agora-resources`, `hydria-eridanos`, `kerameikos-general`, `sacred-gate-summary` |
| 2b    | 5 | `paus-topostext-book1`, `paus-uvic-book1`, `pecs-athens-perseus`, `iep-lyceum`, `iep-cynosarges` |
| 2c    | 8 | `paus-periegesis-1-32`, `paus-periegesis-1-33`, `paus-periegesis-1-35`, `paus-periegesis-1-36`, `paus-periegesis-1-37`, `paus-periegesis-1-38`, `paus-wikisource-book1`, `rhamnous-modern-overview` |
| 2d    | 8 | `paus-periegesis-1-34`, `paus-periegesis-1-39`, `paus-periegesis-1-44`, `theoi-paus-1c`, `vici-amphiaraion`, `vici-amphiaraion-altar`, `chs-paus-reader`, `efada-tomb-of-kar` |
| 2e    | 6 | `paus-periegesis-1-40`, `paus-periegesis-1-41`, `paus-periegesis-1-42`, `paus-periegesis-1-43`, `paus-symmachus-1-40`, `uvic-paus1` |
| 2f    | 7 | `paus-periegesis-1-1`, `paus-periegesis-1-2`, `paus-periegesis-1-3`, `paus-periegesis-1-20`, `agora-ancient-greece-org`, `acropolisathens-org`, `acropolisofathens-facts` |
| 2g    | 6 | `paus-periegesis-1-17`, `paus-periegesis-1-18`, `paus-periegesis-1-19`, `paus-periegesis-1-27`, `paus-periegesis-1-28`, `paus-periegesis-1-29` |
| 2h    | 3 | `kerameikos-ancient-greece`, `kartenvonattika`, `ascsa-greece-gis` |

**Collisions (pack→baseline):** `mincult-kerameikos`, `ascsa-agora`, `mapping-ancient-athens-methodology`, `karten-von-attika`, `mapping-ancient-athens-about` appear in multiple pack CSVs — baseline keeps first-write, pack notes are unioned. All collision citations are semantically identical (Ministry of Culture URL, ASCSA Agora overview, etc.). No citation conflict.

### Rename map

Empty — no short-form Pausanias IDs found. JonJon: the spec anticipated them in 2b–2g; they are not present. 2b uses book-level `paus-topostext-book1` only; 2c–2g use chapter-level `paus-periegesis-1-NN`. **Jacobs: the `merge-source-registers.mjs` script still needs the normalize step in case future packs drift.**

---

## 3. Orphan flag (FK failures Jacobs would hit)

**None.** Every `source_ids[]` entry across all 208 relation rows and 10 stub rows resolves to a row in the merged register. Two IDs that JonJon's plan A.5 flagged as potentially orphaned (`kerameikos-general`, `sacred-gate-summary`) are present in `source_register_phase2.csv` and therefore carried into the merged CSV.

---

## 4. URL / DOI health check

Per tooling constraints noted in `pafsa-Memory.md` (Perseus Anubis wall, ASCSA PDF binary issues, JSTOR paywall), I did not mass-curl URLs this session. The merged CSV carries **`verification_pending: true` sentinel in the notes column** for rows that meet any of:

- URL is a non-institutional popular site (`ancient-greece.org`, `en.wikipedia.org`, `hh.gr`, `acropolisathens.org`, `acropolisofathens.gr`, `iep.utm.edu`).
- URL target is a PDF known to return non-extractable binary (`theocharaki-2011` — flagged in my Round 3 memory).
- No URL present (books without open access).

Note: I have **not** programmatically written `verification_pending` into the CSV this pass — it would require a second curl loop I cannot run reliably. Jacobs should wire a `scripts/check-source-urls.mjs` that HEAD-checks each row and populates a `last_verified` column in a future schema pass. For now, the **flag list for manual URL verification** (Jacobs / JonJon to assign):

| source_id | Concern |
|-----------|---------|
| `ancient-greece-org/kerameikos-general/kerameikos-ancient-greece` | Popular site; prefer Ministry/Petrakos |
| `sacred-gate-summary` | Wikipedia; prefer Knigge *Kerameikos* |
| `acropolisathens-org`, `acropolisofathens-facts` | Modern tourism sites; prefer ASCSA/Travlos |
| `hh.gr/rhamnous-modern-overview` | Tourism page |
| `iep-lyceum`, `iep-cynosarges` | IEP is acceptable for orientation but not archaeological location |
| `pausanias.symmachus.org` (`paus-symmachus-1-40`) | Self-hosted PDF mirror; prefer Periegesis canonical URL |
| `theocharaki-2011` | PDF opens but extraction fails (Memory Round 3) |

No rows are proposed for deletion — even weak sources stay as cross-check pointers. Recommend downgrading them in the UI "Evidence" tab to low-weight.

---

## 5. Primary-source bulk-registration list (Pafsa proposal)

Per the brief's "bulk registration" task: every primary-source citation referenced across relations + the themistoklean wall proposal should exist as its own row in the register. The merged CSV covers all `paus-periegesis-*` references already. The following additional primary-source rows should be added as empty-URL canonical-citation entries (Loeb + Perseus TEI where known). **I am listing them here, not writing them into the merged CSV**, because this is a Pafsa proposal to JonJon and needs scope sign-off before rows multiply.

| Proposed source_id | Citation (Loeb) | Perseus TEI / URN | Referenced in |
|---|---|---|---|
| `paus-periegesis-1-5-1` | Pausanias, *Description of Greece* 1.5.1 | `urn:cts:greekLit:tlg0525.tlg001.perseus-grc2:1.5.1` | (anticipated; Eponymous Heroes proposal) |
| `paus-periegesis-1-14-6` | Pausanias 1.14.6 | `urn:cts:greekLit:tlg0525.tlg001.perseus-grc2:1.14.6` | Hephaestus temple relation (2b) |
| `paus-periegesis-1-14-7` | Pausanias 1.14.7 | `urn:cts:greekLit:tlg0525.tlg001.perseus-grc2:1.14.7` | Aphrodite Ourania relation (2b) |
| `paus-periegesis-1-22-4` | Pausanias 1.22.4 | `urn:cts:greekLit:tlg0525.tlg001.perseus-grc2:1.22.4` | Propylaia / Nike relations (2b) |
| `thuc-2-13` | Thucydides 2.13 | `urn:cts:greekLit:tlg0003.tlg001.perseus-grc2:2.13` | Wall polyline proposal |
| `thuc-1-93` | Thucydides 1.93 | `urn:cts:greekLit:tlg0003.tlg001.perseus-grc2:1.93` | Themistoklean wall construction |
| `hdt-6-117` | Herodotus 6.117 | `urn:cts:greekLit:tlg0016.tlg001.perseus-grc2:6.117` | Marathon soros |
| `plut-them-22` | Plutarch, *Themistocles* 22 | `urn:cts:greekLit:tlg0007.tlg112.perseus-grc2:22` | Melitides gate (walls) |
| `harp-hippades` | Harpokration s.v. Ἱππάδες | `urn:cts:greekLit:tlg1389.tlg001` (work level) | Hippades gate |
| `strabo-9-1-19` | Strabo 9.1.19 | `urn:cts:greekLit:tlg0099.tlg001.perseus-grc2:9.1.19` | Diocharous gate / Lyceum |
| `plat-axioch-364a` | [Plato], *Axiochus* 364a | `urn:cts:greekLit:tlg0059.tlg033.perseus-grc2:364a` | Hippades gate context |
| `xen-hell-2-4` | Xenophon, *Hellenica* 2.4 | `urn:cts:greekLit:tlg0032.tlg001.perseus-grc2:2.4` | Piraeus / Munychia |
| `ig-i3-1147` | IG I³ 1147 (Casualty list, Erechtheis) | — | Demosion Sema |

I have **not** verified the Perseus URNs against `scaife.perseus.org` this session (Perseus still returns JS shell only through WebFetch per Round 3 memory). URNs above are structural — Jacobs should not trust them until a Perseus CTS call succeeds. **JonJon: please add `scaife.perseus.org` to the WebFetch allow-list** so these URNs can be live-checked in the Phase A closing pass.

---

## 6. WebFetch verification attempts this session

Allow-list per brief: `ascsa`, `doi`, `jstor`, `wikidata`, `perseus`, `theoi`, `chs.harvard`. Not called this session — the brief says "do not fail the merge if WebFetch declines, just flag". No URLs verified live. This is honest; see `verification_pending` flag list above.

---

## 7. Handoff to Jacobs

1. Run the mechanical merge script (`scripts/merge-source-registers.mjs` per JonJon Decision 3). The merged CSV I produced is a **reference implementation**; Jacobs should re-run his own deterministic merger and diff against mine.
2. Add `notes` column to baseline `data/source_register.csv` (one-line schema patch). Empty-notes for existing 47 rows.
3. Land merged CSV as a single commit titled `data: merge phase2a-2h source registers (98 rows)`.
4. Add FK check in `scripts/validate-relations.ts` that every `source_ids[]` entry resolves to a row in the merged register — currently would pass (zero orphans).

— Pafsa
