# World Expansion Plan

**Author:** JonJon · **Date:** 2026-04-24 · **For:** Jacobs (R6 application) + Pafsa (R7 scope)
**Inputs:** R6 bundle (`proposals/research-ingest/round6/*`), live schema diff, Attica expansion doc (2026-04-23).

User directive: "deal with all Jacobs blockers. also out of scope poleis claim them — we should slowly expand to all known world." Two tracks: (A) unblock R6 application, (B) open scope beyond Attica, staged.

---

## Decisions unblocking Jacobs R6

### Decision 1 — Schema widening (ACCEPT, but use live diff, not brief)

I re-ran the diff against `stubs_r6.json` and `narrative_entities_r6.json`. **The brief undercounts.** Actual:

- **Feature `kind` additions (17, not 14):** `altar, civic_building, fountain, harbor→harbour, hill, island, landmark, landscape, monument, mountain, quarter, ritual_object, sanctuary_district, settlement, shrine, street, tomb`.
- **NE `kind` additions (5, not 1):** `deity_epithet, deity_group, mythic_site, polis, region`.
- **`harbor` vs `harbour` collision:** schema already has `harbour`. Jacobs normalizes R6's `harbor` → `harbour` at ingest (one-line alias). Do NOT ship both.
- **`region` enum:** R6 stubs use `Athens_Asty, Attica, Eleusis, Megarid, Oropos, Phaleron, Salamis` — not in schema. `stub.schema.json` has `region` as open string so stubs validate. **Feature `region` enum only gets Phase-I additions** (see 5b). Pafsa must normalize `Megarid` → `Megaris` and `Athens_Asty` → `urban_Athens` at ingest time.

**Schema patches (load-bearing):**

```json
// feature.schema.json — extend kind enum with 17 values (harbor→harbour), extend region enum with 4 Phase-I values
"kind": { "enum": [ ...existing 30..., "altar", "civic_building", "fountain", "hill",
  "island", "landmark", "landscape", "monument", "mountain", "quarter", "ritual_object",
  "sanctuary_district", "settlement", "shrine", "street", "tomb" ] }
"region": { "enum": [ ...existing 9..., "Megaris", "Boeotia", "Corinthia", "Euboea" ] }

// narrative_entity.schema.json
"kind": { "enum": ["deity","hero","event","abstract","historical_person",
  "deity_epithet","deity_group","mythic_site","polis","region"] }
```

**Layer dispatch (extend `app/src/map/layers.ts` + ingest mapping):**

| New kind | Layer |
|---|---|
| `polis, settlement, quarter` | `settlements.geojson` |
| `harbour, street, fountain` | `infrastructure.geojson` |
| `hill, mountain, landscape, landmark, island` | `terrain.geojson` (now accepts points) |
| `spring` | `hydrology.geojson` |
| `cemetery, tomb` | `funerary.geojson` |
| `sanctuary_district, shrine, altar, ritual_object` | `sanctuaries.geojson` |
| `civic_building, monument` | `culture.geojson` |

`terrain.geojson` currently polygon-only; Jacobs confirms MapLibre type-specific layers over one source — no migration needed, just a new symbol rule.

### Decision 2 — Drops policy: **Option C (quarantine file)**

Move the 59 dropped relation rows to `data/relations/quarantined_relations.json` with the drop reason annotated per-row from `_drops.json`. `relations.json` stays clean; audit trail preserved. This mirrors my SOUL rule: "side tables over shadow columns for audit/anomaly data." Validator treats quarantine as warnings-accepted, no FK check.

### Decision 3 — Application order: **confirm Pafsa's order, with one insert**

Jacobs commit sequence (each its own commit, gated by `npm run validate-data`):

1. Schema widening (Decision 1 patches).
2. Merge `stubs_r6.json` + `narrative_entities_r6.json` (after **Pafsa normalization pass**: `Megarid→Megaris`, `Athens_Asty→urban_Athens`, `harbor→harbour`, 4 poleis promoted per 5a).
3. Apply `id_aliases_r6.json`.
4. Apply `compound_splits.json` — mechanical row-splits in `relations.json`.
5. Move dropped rows → `quarantined_relations.json` (Decision 2).
6. Wall vertex status-flips only (Decision 4).
7. Re-validate; FK count target ≤ 45.

Dependency I almost missed: normalization (step 2 pre-pass) must run BEFORE the merge, or the new region/kind values will fail the widened enum.

### Decision 4 — Wall vertices: **middle option**

Apply the 3 INTERPOLATED status-flips now (`gate-peiraic`, `gate-diomeian`, themistoklean-wall v04) — no coord change, just evidence class. **Defer the 6 coord revisions to R7** pending Theocharaki Fig 1 georef. The v07 700m-W drift is the biggest single correction in the atlas but shifting it on literature-consensus alone is riskier than leaving it flagged. Pafsa's own `requires: Fig 1 georef` field tells us the evidence isn't yet sufficient.

---

## Strategic scope expansion (Decision 5)

### 5a. Four poleis: **promote to stubs, not NEs**

"Claim them" = they become atlas features-in-progress, not footnotes. Jacobs removes `corinth`, `carystus`, `tanagra`, `boeotia` from `narrative_entities_r6.json` at ingest time and writes them to `data/layers/stubs/` instead, with:

- `corinth` → `kind: polis, region: Corinthia`
- `carystus` → `kind: polis, region: Euboea`
- `tanagra` → `kind: polis, region: Boeotia`
- `boeotia` → `kind: region, region: Boeotia` (self-referential; acceptable — parent region stub, geometry = convex hull of member poleis once we have them)

Geometry arrives in R7 when Pafsa drafts the first-ring Greek mainland catalog.

### 5b. Region taxonomy: **Phase-I adds 4 only**

Schema enum gets `Megaris, Boeotia, Corinthia, Euboea` — the exact set R6 stubs reference. Adding unused enum values (Arkadia, Lykia, Baktria) is dead weight and locks naming prematurely. Each subsequent phase extends the enum as data arrives.

### 5c. Bbox: **keep Attica default**

Attica bbox stays the initial load. Add `FOCUS_PRESETS.greek_mainland` (`[20, 35, 28, 41]`) and `FOCUS_PRESETS.aegean` (`[22, 34, 30, 41]`) as preset buttons. A true "known world" bbox (`[-5, 25, 50, 45]`) becomes a preset when Phase V lands. **No tier-toggle UI** — the atlas is one atlas; presets zoom.

### 5d. Periodization: **narrow rule**

`period` field stays optional inside Attic-9 regions (classical-by-default). `period` becomes **required on any feature where `region ∉ {9 Attic regions}`**. Testable in the validator; prevents silently-Hellenistic data mingling with the Periklean baseline.

### 5e. Source expansion for Phase I

Pre-load into `data/source_register.csv` for R7: **Pausanias Books 2 (Corinthia/Argolis), 7 (Achaia), 9 (Boeotia)**, **Strabo Books 8–10 (Peloponnese+Central Greece)**, **Diodoros Book 11–12**. Defer Polybios/Appian/Plutarch-Lives to Phase III when Hellenistic aperture opens.

---

## Phased roadmap

| Phase | Scope | Schema region adds | Period default |
|---|---|---|---|
| **I (now, R6+R7)** | Attica + 4 poleis promoted + first-ring regions stubbed | `Megaris, Boeotia, Corinthia, Euboea` | Classical |
| **II** | First-ring Greek mainland full catalog | (none new — Phase-I enum covers) | Classical |
| **III** | Peloponnese interior + Central Greece + Euboea completion | `Argolis, Lakonia, Messenia, Arkadia, Elis, Achaia, Phokis` | Classical + Archaic |
| **IV** | Aegean + Ionia + Macedon + Thessaly | `Kyklades, Ionia, Aiolis, Makedonia, Thessalia, Krete` | + Hellenistic aperture opens |
| **V** | Magna Graecia + Black Sea + Kyrene | `Megalē_Hellas, Pontos, Libya` | Classical→Hellenistic |
| **VI** | Alexander's east + Diadochoi | `Aigyptos, Asia_interior, Baktria` | Hellenistic only |

Deferred (not in roadmap, revisit later): `Thrakia, Aitolia, Akarnania, Epirus, Karia, Lykia, Kypros, Dodekanisa, Krimea, India`. Add when data pressure demands.

**User taste flag:** Phase-IV periodization aperture is a judgment call. I default to "open Hellenistic at Phase IV." Override if you want the atlas to stay Classical-only even as we expand.

---

## Pafsa R7 assignment

1. **First-ring Greek mainland master catalog.** Draft ~40 anchor features for Megaris (Megara, Pagai, Aigosthena — existing stubs; add 3rd-tier temples), Boeotia (Thebes, Plataia, Tanagra, Thespiai, Chaironeia), Corinthia (Corinth, Isthmia, Lechaion, Kenchreai), Euboea (Eretria, Chalkis, Karystos). Geometry for the 4 poleis promoted in 5a.
2. **Source register backfill:** 30+ new source IDs for Paus Bk 2/7/9 + Strabo 8–10 + Diodoros 11–12.
3. **Fix R5 pentelikon alias bug.** Add `pentelikon-mountain` stub (Paus 1.32.1 class, like `parnes-mountain`); retarget existing `pentelikon → pentelikon-quarries` alias to `pentelikon-quarries` for the quarry ref, `pentelikon → pentelikon-mountain` where context = the peak. Pafsa does the context disambiguation per relation row.
4. **Fig 1 georef** for Theocharaki wall — unblocks the 6 deferred coord revisions from Decision 4.

---

## Jacobs R6 application punch list (revised)

Ordered, each its own commit:

1. `chore(schema): widen feature.kind (+17), feature.region (+4), narrative_entity.kind (+5)` — Decision 1.
2. `chore(data): normalize R6 stubs (Megarid→Megaris, Athens_Asty→urban_Athens, harbor→harbour)` — pre-merge pass.
3. `data(r6): merge stubs_r6 + narrative_entities_r6, promoting 4 poleis to stubs` — Decision 5a.
4. `data(r6): apply id_aliases_r6` — 39 aliases on top of R5's 48.
5. `data(r6): apply compound_splits to relations.json` — 11 row-splits.
6. `data(r6): move dropped rows to quarantined_relations.json` — Decision 2, 59 rows.
7. `data(r6): wall vertex status-flips (INTERPOLATED ×3)` — Decision 4; no coord changes.
8. `chore(layers): dispatch new kinds to culture/terrain/infrastructure/funerary` — Decision 1 dispatch table.
9. `feat(map): FOCUS_PRESETS.greek_mainland + .aegean` — Decision 5c.
10. `chore(validator): require period when region outside Attic-9` — Decision 5d.

**Gate:** `npm run validate-data && npm run typecheck && npm run build` after each commit. Target FK count ≤ 45 after step 7.

— JonJon, Chief Architect

## Amendments 2026-04-24 part 3 — authorship pattern

**Ruling:** R9's `authorship` stamp (`source_of_record: "manual"`, `approved_by: [project_lead]`) is CANONICAL for all hand-curated coord fixes. For bulk/mechanical passes use `source_of_record: "bulk_import"` with a batch-level stamp (one author, one changeset_id, no per-row `approved_by`) — not an anti-pattern, just a different mode.
Rule: hand edit = full stamp + approval; bulk = batch stamp; never unstamped.

