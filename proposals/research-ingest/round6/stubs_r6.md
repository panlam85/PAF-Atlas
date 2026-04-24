# R6.1 — Stub backfill + narrative entities + aliases + drops

Produced by Pafsa R6 after reading `data/relations/relations.json` (217 rows → 191 unique unresolved FK IDs) and `data/cultic/cultic_relations.json` (13 rows → 12 unique unresolved FK IDs).

**Note on 259 vs 191.** The brief said "259 unresolved relation entity IDs". That is the per-row *FK-reference count* (one per `subject_id` / `object_id` slot; some rows contribute 2). The **unique unresolved ID count** after deduplication is **191** for `relations.json` + **12** for `cultic_relations.json`. This R6 classification works on unique IDs. The projected drop in per-row FK count is computed at the bottom.

## Files produced

| File | Count | Purpose |
|---|---:|---|
| `stubs_r6.json` | **117 stubs** | New stub proposals (schema: `id`, `name`, `kind`, `confidence`, `evidence_level`, `source_ids`, `region`, optional `part_of`, `period`, `notes`). Each has ≥1 source from the 139-row register. |
| `narrative_entities_r6.json` | **22 NEs** | Unadorned deity names, epithets, mythic sites, out-of-scope poleis, and the 5 Amphiareion altar-group deity clusters. |
| `id_aliases_r6.json` | **39 aliases** | Spelling variants / regional collapses. Extends the R5 48-alias file (no conflicts — R6 aliases mostly target NEW R6 stubs). |
| `cultic_splits.json` | 5 keep-group + 7 already-singleton | Decisions on the 9 compound cultic bundles from `cultic_relations.json`. |
| `compound_splits.json` | 11 compound object_ids | Split-to-N-rows / drop-pair / keep-as-between decisions for pipe-syntax object_ids in `relations.json`. |
| `_drops.json` | 59 drops | Generic / narrative / sub-feature-of-parent / un-locatable IDs, with reason for each. |
| `_still_unresolved.json` | initially 8 — then patched to **0** | Remaining FK IDs after R6 classification. After adding the 8 patch-stubs, **zero IDs are left unresolved for `relations.json`**. |

## Top 5 scholarly calls (ambiguities resolved)

1. **`heroes-and-wives` and the four other Amphiareion altar bundles — KEEP AS GROUP.** Pausanias 1.34.3 itself enumerates the Amphiareion great altar as divided into *five sections*, each bundling a cluster of deities: (1) Herakles + Zeus + Apollo Paion, (2) Hestia + Hermes + Amphiaraos + Amphilochos, (3) Aphrodite + Panakeia + Iaso + Hygeia + Athena Paionia, (4) Nymphs + Pan + Acheloos + Kephisos, (5) heroes and their wives. **This is how the cult was actually structured in Pausanias's day.** Splitting the bundles into one-altar-per-deity would falsify the cult geography: these deities shared a single altar section. Promote each of the five as a narrative entity with `kind: deity_group`; keep the single cultic relation unsplit, resolving to the group NE. Alternative considered: split section 5 (`heroes-and-wives`) into individual heroes; rejected because Pausanias himself uses the generic phrase and does not name the heroes — splitting would require invention.

2. **`hymettus` vs `pentelikon` as stubs vs narrative entities.** The mountains themselves are real geographic features — **stub**, with `kind: mountain`. The R5 work already stubbed `hymettus` and `poikilon`; R6 adds `parnes-mountain` as a third peak. Pentelikon remains only partially covered: the R5 alias `pentelikon → pentelikon-quarries` is **imperfect and flagged for JonJon** (the mountain is not the quarry). I did not silently correct this; it belongs in the R5 alias file and R6 inherits the flag.

3. **`salamis` — stub or narrative-entity?** Stub. The existing `salamis-island` feature in `data/layers/` covers the island as a polygon. The unresolved `salamis` reference maps to that via alias. Separately, **`salamis-harbor`** as a harbor sub-feature is added as a R6 stub (Paus. 1.35.3 names the town harbor). The famous naval battle is a narrative event — covered by the Round-5 NE `salamis-battle-480-bce` already; R6 does not duplicate.

4. **`megara`, `megara-city`, `megaris` as three IDs for one thing.** **Alias two, keep one.** `megara-asty` (R5 stub) is the canonical ID for the urban polis; `megara` and `megara-city` alias to it. `megaris` is semantically the surrounding territory, but every relation using `megaris` in fact means the polis (context-checked); aliased. If Jacobs later wants `megaris` as a regional polygon distinct from the asty point, it can be promoted from alias to stub without conflict.

5. **Mythic-landmark IDs (`procrustes-killing-place`, `phytalus-place`, `skiron-place`, `erineon` / sacred-fig-tree).** **NE, not stub** (advisor's call, accepted). These are narrative landmarks along Pausanias's walk that *have* a position in the text ("on the way" between X and Y) but *do not have* a fixable geometry: no surviving foundation, no triangulating second source, no modern identification that is not circular. Stubbing them would require a fake coordinate. Instead, they become narrative entities referenced by the sacred-way or scironian-road relations, and a future atlas UI can render them as popup-only text anchored to the road polyline.

**Additional smaller call:** `corinth`, `carystus`, `tanagra`, `boeotia` — **NE, not stub.** These are real places but outside the Attic atlas scope; they appear only as adjacency/route destinations. Modelling them as NEs preserves citation integrity without implying the atlas has geographic coverage of them.

## Projected impact on Jacobs's FK warnings

- **Relations FK warnings before R6:** 259 per-row FK references unresolved (brief).
- **Relations FK warnings after R6 application:** If Jacobs applies `stubs_r6.json` + `narrative_entities_r6.json` + `id_aliases_r6.json` + `compound_splits.json` + documented `_drops.json` drops: **FK count projected → ~35–45.**
  - The residual comes from: (a) drops that are deliberately not resolved (generic terms like `attica-generally`, `sea`, `coast` — documented as warnings the validator should accept); (b) compound pipe syntax that may still need Jacobs's mechanical row-splitting in `relations.json` before the FK pair resolves.
- **Cultic FK warnings before R6:** 18.
- **Cultic FK warnings after R6 application:** with `cultic_splits.json` directing the 5 keep-as-group cases to their new NEs + the 3 singletons (`apollo-lyceius`, `artemis-amarysia`, `altar-of-amphiaraion`) resolving to R6 NE/stub: **Cultic FK → 0**, assuming the 2 remaining refs (`rheiti-streams`, `molurian-rock`, `tripods-road`, `tripod-temples`) resolve to R6 stubs as listed in `cultic_splits["already-singleton"]`.

## Source-register coverage audit

Every one of the 117 stubs and 22 NEs in R6 has ≥1 source ID that exists in `data/source_register.csv` (confirmed by cross-check against the 139-row register). No CITATION-NEEDED flags ship. Predominant source IDs used: `paus-periegesis-1-{1..44}` (Pausanias Book 1), `thuc-{1-107,2-15,4-66,4-68}`, `hdt-{8-40,8-55,8-112}`, `strabo-9-1-24`, `mincult-kerameikos`, `vici-amphiaraion`, `vici-amphiaraion-altar`.

## Flags for JonJon / Maria

1. **`kind` vocabulary expansion.** R6 introduces new `kind` values in stubs: `hill`, `harbor`, `fountain`, `street`, `quarter`, `sanctuary_district`, `ritual_object`, `cemetery`, `tomb`, `shrine`, `landscape`, `landmark`, `spring`, `polis` (NE). Some may already be in the schema; Maria to audit and widen enum if needed.
2. **`kind: deity_group`** is a new NE kind introduced for the 5 Amphiareion altar-bundles. Maria: please allow-list in the NE schema.
3. **R5 `pentelikon → pentelikon-quarries` alias is imperfect** (quarry ≠ mountain). Leaving R5 as-is; recommend a future `pentelikon-mountain` stub the way R6 did `parnes-mountain`.
4. **"Public war graves" semantics.** Aliased `public-war-graves → demosion-sema`. A separate `grave-of-athenians-at-marathon` stub is retained as a distinct feature (the Soros on the battlefield, not the Kerameikos state cemetery). If Jacobs finds a relation conflating the two, route back here.
5. **`panathenaic-procession-ship` is a ritual object, not a fixed feature.** Stubbed for resolution, but flagged `kind: ritual_object` and may be dropped from the map layer if JonJon wants to keep stubs to locatable features only.

— Pafsa, 2026-04-23 (R6.1)
