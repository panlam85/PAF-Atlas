# SCHEMA.md — Canonical Data Contract for the Ancient-World Atlas

**Version:** v0.2 — 2026-04-25, doc-sync to enforced schema state
**Authors:** JonJon (Chief Architect, v0.1); Maria (schema surveillance, v0.2 doc-sync)
**Audience:** Panagiotis (project lead), Pafsa (scholarly agent), Jacobs (implementation agent), future invited scholars.
**Status:** Constitution. Every new feature, migration, and cross-tier export must be consistent with this document. Supersedes drift in prior design docs *on matters of schema shape only*; procedural decisions in `.claude/designs/*` remain authoritative for rollout.

---

## 0. Preamble — The Vision and the Five Principles

> A historically rigorous, evidence-bounded, time-aware virtual reconstruction of the ancient world, beginning with Athens — in which every inference is cited, and every competing scholarly interpretation is visible.

Five load-bearing principles — the constitution. Every field in this document exists to serve one or more of them.

1. **Evidence-bounded inference.** AI and tooling may *infer* but must never *invent*. Archaeology outranks text for spatial claims. Every inference carries its citation and is user-overridable. Every feature records `epistemic_status ∈ { attested, inferred, disputed }` and, when inferred, `inference_basis: source_id[]`.
2. **Feature identity is decoupled from geometry.** One `Feature` is a scholarly *concept* (the Temple of Athena Nike, the city-wall of Themistokles, the Battle of Marathon). It may carry **N competing geometries** as siblings — each attributed to a scholar/publication, each toggleable in the UI. Geometry is never identity.
3. **One canonical contract bridges three tiers.** The same feature must round-trip, lossless-enough, through the browser atlas (2D MapLibre), the browser diorama (3D tiles / three.js), and the Unreal engine export. Projections differ; the canonical model does not.
4. **Temporal model is distribution-valued.** Dates are distributions over a time axis, not single scalars. Century precision is the default, year precision is an override, ranges are uniform distributions, point events are deltas. The project envelope runs pre-2500 BCE → 1453 CE and is global-capable from day one.
5. **Design today as if Phase 2 authorship were live.** Even before scholar PRs go live, every feature, reconstruction, relation, and source carries `created_by`, `approved_by`, `version`, `changeset_id`, `supersedes`. The review machinery is dormant, not absent.

---

## 1. Feature Model

The `Feature` is the atomic scholarly unit. It represents a *concept* — a thing people wrote about, dug up, or argued over — not a specific rendering of that thing on a map.

### 1.1 TypeScript-shaped canonical form

```ts
interface Feature {
  // Identity
  id: string;                          // stable slug, e.g. "themistoklean-wall-circuit"
  type: FeatureType;                   // see §1.2
  culture: CultureTag[];               // see §1.3 — multi-valued; a site can be both Archaic and Classical
  names: LocalizedName[];              // see §1.4 — multi-script

  // Epistemic
  epistemic_status: "attested" | "inferred" | "disputed";
  inference_basis?: string[];          // source_ids used to infer (required when status = "inferred")
  sources: SourceCitation[];           // see §4 — all sources anchoring the feature itself
  stub: boolean;                       // true = concept exists but no reconstructions yet (see §1.6)

  // Geometry is NOT on the feature. It lives in reconstructions[].
  reconstructions: Reconstruction[];   // see §5 — N competing geometries
  preferred_reconstruction_id?: string; // UI default; absent = "show all"

  // Temporal
  valid_from: TemporalExtent;          // see §3 — when this thing came into being (distribution)
  valid_to:   TemporalExtent;          // when it ceased (distribution). For still-extant: { kind: "open" }
  successor_of?: string[];             // feature ids this one replaced (e.g. Parthenon → Old Parthenon)
  predecessor_of?: string[];           // inverse, for query convenience

  // Authorship — REQUIRED at v0.2 (was optional at v0.1).
  // All 1203 pre-existing features were stamped via scripts/backfill-authorship.ts
  // with source_of_record='bulk_import', changeset_id='pre-audit-backfill-2026-04-24'.
  authorship: Authorship;              // see §6 — REQUIRED

  // Optional external-gazetteer cross-references (added v0.2; Pafsa R10 back-port,
  // commit 5b76446). Useful for Dipylon / Pleiades / Wikidata interop.
  pleiades_id?: string;                // Pleiades gazetteer ID, e.g. "579885" for Athens. Pattern ^[0-9]+$
  wikidata_qid?: string;               // Wikidata QID, e.g. "Q1524" for Athens. Pattern ^Q[0-9]+$

  // Project-local extensions (non-schema-breaking)
  notes?: string;                      // scholarly prose, markdown allowed
  region?: string;                     // controlled vocab, see world-expansion-plan §5b
  part_of?: string;                    // parent feature id (acropolis-centre part_of athens-asty)
  tags?: string[];                     // free-form, UI-surfaced filters
}
```

### 1.2 `FeatureType` — the controlled vocabulary for "what kind of thing is this?"

The existing `feature.schema.json` `kind` enum (expanded to ~47 values in world-expansion-plan Decision 1) is retained verbatim and renamed `type` at the canonical layer. Examples: `polis, settlement, quarter, sanctuary, sanctuary_district, shrine, altar, temple, fountain, street, harbour, hill, mountain, island, landmark, landscape, monument, quarter, ritual_object, tomb, cemetery, civic_building, region, route, gate, wall, battlefield, spring, river`. The atlas-tier `kind` field is the *projection* of `type` — see §7.

### 1.3 `CultureTag` — civilization as first-class

```ts
type CultureTag =
  | "Minoan" | "Mycenaean" | "Geometric" | "Archaic" | "Classical" | "Hellenistic"
  | "Roman_Republic" | "Roman_Imperial" | "LateAntique"
  | "Byzantine_Early" | "Byzantine_Middle" | "Byzantine_Late"
  | "Frankish" | "Ottoman" | "Venetian"
  // Non-Hellenic — added as phases open globally:
  | "Persian_Achaemenid" | "Persian_Sasanian" | "Egyptian_Pharaonic" | "Egyptian_Ptolemaic"
  | "Punic" | "Etruscan" | "Phoenician" | "Assyrian" | "Babylonian"
  | "Celtic" | "Germanic" | "Scythian" | "Nabataean"
  | "Indic_Mauryan" | "Indic_Gupta" | "Han" | "Tang"
  // Extensible per-phase; additions require a SCHEMA.md PR.
  ;
```

A feature may carry multiple tags: the Acropolis is `["Mycenaean","Archaic","Classical","Roman_Imperial","Byzantine_Middle","Ottoman"]`. The UI filters by culture × time jointly.

### 1.4 `LocalizedName` — multi-script names

```ts
interface LocalizedName {
  value: string;               // the name as written in that script
  lang: string;                // BCP-47 when possible: "grc", "grc-Linear_B", "la", "ar", "ota", "tr"
  script: string;              // ISO 15924: "Grek", "Linb", "Latn", "Arab", "Cyrl", ...
  period?: TemporalExtent;     // optional — "called X during this window"
  attested_by?: string[];      // source_ids — how we know it was called this
  romanization?: string;       // canonical Latin-script display when the script isn't Latin
  is_preferred_display?: boolean; // UI default label for this feature
}
```

Examples the schema must support:

```json
[
  { "value": "𐀀𐀴𐀙", "lang": "gmy", "script": "Linb", "romanization": "a-ti-na", "attested_by": ["pylos-tn316"] },
  { "value": "Ἀθῆναι", "lang": "grc", "script": "Grek", "romanization": "Athēnai", "is_preferred_display": true },
  { "value": "Athenae", "lang": "la",  "script": "Latn" },
  { "value": "أثينا",    "lang": "ar",  "script": "Arab", "romanization": "Athīnā" },
  { "value": "آتينا",    "lang": "ota", "script": "Arab", "romanization": "Atina", "period": { "kind": "range", "from": "1456-01-01", "to": "1833-01-01" } }
]
```

### 1.5 Controlled vocabulary escape hatches

Any `type`, `culture`, or `region` value must be in the enum at validation time. Additions to enums land via a SCHEMA.md PR and simultaneously in the relevant `*.schema.json`. Rationale: Pafsa has repeatedly proposed one-off values (`Megarid`, `harbor`) that collide with canonical forms; the enum is the gate that prevents drift.

### 1.6 `kind` ↔ `geometry.type` dispatch (v0.2)

`feature.schema.json` (v0.2) enforces a `kind` ↔ `geometry.type` dispatch via top-level `allOf` / `if-then` clauses. The canonical contract: a feature's `kind` (canonical `type`, see §1.2) determines the permitted GeoJSON `geometry.type`. The dispatch lives in `data/schema/feature.schema.json`; see that file for the full enumerated bins.

Shape:

```jsonc
"allOf": [
  { "if": { "...kind ∈ LINEAR..." },  "then": { "geometry.type ∈ [LineString, MultiLineString]" } },
  { "if": { "kind == wall" },          "then": { "geometry.type ∈ [LineString, MultiLineString, Polygon]" } },
  { "if": { "...kind ∈ AREAL..." },   "then": { "geometry.type ∈ [Polygon, MultiPolygon]" } },
  { "if": { "...kind ∈ POINT..." },   "then": { "geometry.type == Point" } }
]
```

Bins (verbatim from the schema):

- **LINEAR:** `road, street, aqueduct, river, stream, spring-channel, camera_path` → `LineString | MultiLineString`.
- **`wall`:** `LineString | MultiLineString | Polygon` (closed circuit walls are legal polygons).
- **AREAL:** `battlefield, confidence_zone, terrain_region, terrain, zone, mining_district, sanctuary_district, quarter, region, cemetery, landscape, quarry` → `Polygon | MultiPolygon`.
- **POINT:** all remaining kinds (temple, altar, hill, spring, gate, horos, harbour, polis, deme, etc.) → `Point`.

The dispatch is the authoritative answer to "can this kind be a Polygon?" — never derive it from prose.

### 1.7 Stubs are features too

A stub is a `Feature` with `stub: true` and `reconstructions: []`. It lives in the same logical table (even if physically separated per `research-ingest-plan` Decision 2 — that's an *implementation* split, not a schema split). A stub promotes to a full feature by adding a reconstruction; no id change, no re-targeting of relations.

---

## 2. Evidence Model

### 2.1 Source types

Per the interview, source *type* controls default confidence and display behavior. Extends the existing 12-value enum from research-ingest-plan Ruling 1b:

```ts
type SourceType =
  | "primary_text"        // Herodotos, Pausanias, Thucydides, Pliny — ancient author
  | "archaeology"         // excavation report, site guide, field report
  | "inscription"         // epigraphic — IG, SEG, funerary stelae, decrees
  | "iconography"         // vase painting, relief, coinage
  | "later_testimony"     // Byzantine, medieval, early-modern observer (Spon, Wheler, Chandler)
  | "mythographic"        // Apollodoros, Hyginus — myth as source about space
  | "modern_scholarship"  // book, journal, chapter, thesis
  | "gazetteer"           // Barrington, Pleiades, ToposText, Kiepert
  | "webGIS"              // Mapping Ancient Athens, ASCSA webGIS
  | "reference"           // encyclopedia, lexicon (RE, OCD, LSJ, Suda)
  | "web"                 // general web citation
  | "local"               // site signage, in-person field note
  ;
```

Default epistemic behavior per type (overridable per-citation):

| type | location claim strength | text claim strength |
|---|---|---|
| `archaeology` | highest | medium |
| `inscription` | high (when found in situ) | highest |
| `primary_text` | medium (text > location) | highest |
| `gazetteer` / `webGIS` | derived — inherits from its cited source | n/a |
| `later_testimony` | medium (post-abandonment observer) | medium |
| `mythographic` | low for location | high for myth |
| `modern_scholarship` | derived | derived |

### 2.2 Citation shape

```ts
interface SourceCitation {
  source_id: string;                  // FK to source_register.csv
  locus?: string;                     // "1.14.3", "fr. 73", "Inv. A12", "p. 47 fig. 2"
  page_ref?: string;                  // for modern scholarship
  supports?: "location" | "identification" | "attestation" | "dating" | "function";
  strength?: "decisive" | "strong" | "suggestive" | "contested";
  notes?: string;
}
```

### 2.3 `source_register.csv` — extension, not replacement

The existing file at `app/public/data/source_register.csv` (headers: `source_id,source_name,citation,url,type,notes`) remains canonical storage. The `type` enum widens to the 12 values above. No column is removed. One column is optionally added:

```
source_id,source_name,citation,url,type,notes,canonical_author_id,canonical_work_id
```

`canonical_author_id` and `canonical_work_id` are *optional* and enable future joining (multiple loci in Pausanias share an author/work). Null for non-textual sources.

### 2.4 `epistemic_status` taxonomy

- **`attested`** — at least one `primary_text` / `archaeology` / `inscription` source directly supports the claim.
- **`inferred`** — derivation from one or more sources. `inference_basis[]` **must** be populated. Typical case: feature `X` has no direct citation but is inferred from a relation ("near Y, which is attested").
- **`disputed`** — multiple scholarly sources disagree materially. At least two citations with opposing claims; the `Reconstruction`s should carry the disagreement (see §5).

> **Forward-pointer (v0.3):** feature-level `epistemic_status` is a coarse signal. The Parthenon's footprint is `attested`, its roof coffering `inferred`, its polychromy `disputed`. The renderer's confidence-toggle shader (renderer-3d README §4) will need *component-level* epistemic_status — likely a v0.3 question, possibly per-`Reconstruction.geometry`-component. Tracked as Open Question §9.11.

---

## 3. Temporal Model

### 3.1 The `TemporalExtent` object

Dates are distributions. Every temporal field in the schema accepts one of four kinds:

```ts
type TemporalExtent =
  | { kind: "point";    at: CalendarDate; precision: Precision; confidence?: number }    // Battle of Marathon
  | { kind: "range";    from: CalendarDate; to: CalendarDate; distribution?: "uniform" | "normal" | "triangular"; confidence?: number }
  | { kind: "century";  century: number; half?: "early" | "mid" | "late"; confidence?: number } // default
  | { kind: "open";     direction: "before" | "after"; bound?: CalendarDate }              // "still extant", "since prehistory"
  ;

type Precision = "day" | "month" | "year" | "decade" | "quarter_century" | "half_century" | "century";

interface CalendarDate {
  // Proleptic Gregorian, ISO 8601 with BCE negative years, is the internal storage.
  // Display conversions (Julian, regnal, Olympiad, AH, AUC) are a render-layer concern.
  iso: string;                // "-0489-09-12", "1456-06-04"
  display_calendar?: "gregorian" | "julian" | "olympiad" | "ab_urbe_condita" | "seleucid" | "hijri" | "regnal";
  display_string?: string;    // "12 September 490 BCE" or "Ol. 72.3"
}
```

Century is the **default** when a scholar hasn't committed to finer precision. Year is used when a primary text anchors the event. Ranges are uniform distributions unless otherwise stated; a `normal` distribution carries an implicit `mean = midpoint, stddev = (to - from) / 4`.

### 3.2 Project envelope

`-2500-01-01` (proleptic Gregorian) through `1453-05-29`. Any `CalendarDate` outside this envelope fails validation at the canonical layer. The UI time-slider spans this range; the atlas at any viewed moment `t*` applies the rendering rules in §3.3.

### 3.3 Rendering rules for uncertain dates at viewed moment `t*`

A feature's `valid_from` and `valid_to` together define its *existence probability* `P(exists | t*)`. Rendering at `t*` applies:

| case | P(exists) | render |
|---|---|---|
| `t* ∈ [valid_from, valid_to]` with both `point` | 1.0 | full opacity, solid |
| `t* ∈ [valid_from, valid_to]` with either `range/century/open` | computed from distribution | opacity = `P`, solid when `P > 0.75` |
| `t*` inside only one of `[from, to]` (ambiguous endpoint) | 0.5 default | 50% opacity, dashed outline |
| `t*` outside both with no overlap | 0.0 | hidden (unless user toggles "show all epochs") |

This is a **soft cutoff** — no binary hide at the nominal date. Opacity-as-probability is the default; a dashed outline signals "this is plausibly here but we don't know when it appeared/disappeared." The user may override to a hard cutoff in settings.

### 3.4 Calendar handling

Internal storage is proleptic Gregorian. Display-layer converters (client-side, `app/src/time/calendars.ts` — future) render Julian / Olympiad / regnal / Hijri / uncertainty-string on demand. A date's `display_calendar` is advisory — storage is always Gregorian ISO. Conversion tables live in `data/calendars/` (deferred — see §9).

---

## 4. (Reserved — see §2)

*(Intentionally merged into Evidence Model. Section 2 handles sources and citations end-to-end.)*

---

## 5. Geometry / Reconstruction Model

One feature, N competing geometries. Each geometry is a `Reconstruction`.

### 5.1 Shape

```ts
interface Reconstruction {
  id: string;                          // e.g. "themistoklean-wall-circuit@theocharaki-2020"
  feature_id: string;                  // FK back to Feature.id
  label: string;                       // human display: "Theocharaki 2020 circuit"
  attributed_to: SourceCitation[];     // the scholar(s) / publication(s) this geometry is from
  hypothesis_id?: string;              // groups related reconstructions across features (e.g. "dörpfeld-agora-hypothesis")

  geometry: GeoJSONGeometry;           // Point | LineString | Polygon | Multi*
  geometry_precision?: string;         // "±5m", "schematic", "digitized from Fig 2"
  vertex_status?: VertexStatus[];      // per-vertex annotation, see §5.3

  epistemic_status: "attested" | "inferred" | "disputed";
  confidence: "high" | "medium" | "low" | "working";
  evidence_level: "identified" | "located" | "estimated" | "hypothetical";

  valid_from?: TemporalExtent;         // if this reconstruction captures a *specific* phase
  valid_to?: TemporalExtent;           // (e.g. Parthenon-phase-I geometry vs Parthenon-phase-II)

  authorship: Authorship;
  proposed_delete?: boolean;           // soft-delete flag, per in-app-editing Decision 1(e)
  supersedes?: string;                 // prior reconstruction id this replaces; both remain in history
}
```

### 5.2 Why reconstructions are first-class

A classic case: the *temple of Aphrodite Ourania in the Athenian Agora*. Shear (1984) puts it at location A. Greco (2001) argues for location B. The canonical model stores one `Feature` with two `Reconstruction` siblings; the UI offers a toggle; a scholar defending a third position opens a PR adding `Reconstruction` #3, not a new feature.

Merging competing positions into one "averaged" point — the failure mode of pre-schema atlases — is forbidden by construction.

### 5.3 `VertexStatus` — per-vertex epistemic state

Per `research-ingest-plan` Ruling 2, walls (and other vertex-rich geometries) need per-vertex flags:

```ts
interface VertexStatus {
  index: number;                       // 0-based index into the coordinate array
  status: "verified" | "interpolated" | "pending" | "conjectural";
  source_id?: string;                  // evidence supporting this vertex specifically
  precision?: string;                  // "±2m from excavation plan"
}
```

---

## 6. Authorship & Versioning

Phase 2 (invited scholars authoring via PR review) is not live yet, but the schema is shaped as if it were. Every `Feature`, `Reconstruction`, relation, and source row carries:

```ts
interface Authorship {
  created_by: AuthorRef;               // slug + role + (when live) scholar_id
  created_at: string;                  // ISO 8601
  version: number;                     // monotonic integer, increments on every commit that touches this record
  changeset_id?: string;               // groups edits committed together (matches git commit SHA when applicable)
  approved_by?: AuthorRef[];           // Phase 2: reviewers who signed off
  approved_at?: string;
  supersedes?: string;                 // prior record id this one replaces
  source_of_record?: "github_pr" | "in_app_draft" | "bulk_import" | "manual";
}

interface AuthorRef {
  slug: string;                        // "panlam", "pafsa", "jacobs", future scholar handles
  role: "project_lead" | "architect" | "content_agent" | "implementer" | "invited_scholar";
  scholar_id?: string;                 // ORCID or equivalent (Phase 2)
  display_name?: string;
}
```

During Phase 1, `created_by` is populated from the agent that produced the record (`pafsa` for content rounds, `jacobs` for code-driven migrations, `panlam` for in-app drafts). `approved_by` can remain empty. The field shape is the contract; enforcement tightens in Phase 2.

---

## 6a. Narrative Entities and Cultic Relations (v0.2)

Two schemas land in the canonical contract at v0.2 that v0.1 did not address:

### 6a.1 `narrative_entity` (`data/schema/narrative_entity.schema.json`)

A lightweight, **geometry-less** record for deities, heroes, mythic events, and historical persons referenced by relations. Examples: Athena Polias, Theseus, the Battle of Marathon as an *event-concept* (distinct from the battlefield Feature), Solon, Kleisthenes.

Why split from `Feature`: a `Feature` is anchored to space. Athena Polias is not. Forcing geometry-less concepts into the Feature table either pollutes geometry tooling (renderers must filter them out) or produces fake "0,0" geometries that lie about location. The narrative-entity table is the relief valve.

### 6a.2 `cultic_relation` (`data/schema/cultic_relation.schema.json`)

Subject-predicate-object triples for **dedications, cult links, and sacred-naming**. Examples: `(parthenon, dedicated_to, athena_polias)`, `(theseion, named_for, theseus)`, `(eleusis, mystery_cult_of, demeter_persephone)`.

Predicate vocabulary is **distinct** from the spatial-relation predicate set in `relations.json` (which carries `near`, `part_of`, `connects_to`, etc.). Why distinct: the predicate `dedicated_to` is a religious-cultural assertion; `connects_to` is a spatial assertion. Sharing one vocabulary would produce category-error queries ("which sanctuaries are `connects_to` Athena?").

### 6a.3 Why two new schemas, not one

- Geometry-less entities (narrative_entity) and spatial entities (Feature) need different validators (Feature requires `geometry.type`; narrative_entity has none).
- Cultic predicates and spatial predicates need separate enums to keep query semantics honest.
- v0.3 may unify under a `ScholarlyEntity` superclass (Open Question §9.6), but the v0.2 split is the safe interim.

---

## 6b. The Grace-List Migration Pattern (v0.2)

A reusable tool for `v0.x → v0.y` schema bumps where a stricter constraint would break N existing records. Documented here so future migrations adopt it deliberately.

**Mechanism.** The schema bump ships with `data/schema/grace-list.json` enumerating the offenders. The validator emits **WARN** (not ERROR) for graced records; non-graced records held to the new contract.

**Lifecycle.**

1. Author the new constraint in the `*.schema.json`.
2. Run validation; identify N offenders.
3. Add their ids to `data/schema/grace-list.json` with the constraint they violate and the migration ticket.
4. Migrate offenders one at a time; remove each from the grace list as it passes.
5. When the grace list is empty, the new schema is **fully enforced** — and the file should be left as `[]` (not deleted) to make the next bump's intent visible.

**v0.2 case.** The kind↔geometry dispatch was added in commit `f08a08f`. Five offenders were graced: `sacred-way-attica`, `ilissos-river`, `kephissos-river`, `peisistratid-aqueduct`, `laurion-district` (all non-Point geometries claimed by Point-default kinds, awaiting Pafsa R11 line/polygon digitization). The grace list drained to empty in commit `ce57c52` over the Pafsa R11 digitization sprint of 2026-04-24/25. v0.2 is now fully enforced.

**When to use.** Any constraint tightening that would break ≥1 existing record. Do *not* use grace-list to defer authoring of a new required field — that's what bulk-backfill scripts are for (see §6 on `source_of_record='bulk_import'`).

---

## 7. Cross-Tier Contract

Three consumers, one canonical model. (At v0.2, the **3D consumer materialized**: Cesium-based `renderer-3d/`, started 2026-04-25. The 2D atlas `app/` keeps running as the editor/scholar tool; 3D becomes the public face. Same canonical Feature feeds both — projections may drop fields, never add.)

### 7.1 Canonical (source of truth)

JSON per-feature, stored per-layer in `data/layers/*.geojson` (GeoJSON `FeatureCollection` wrappers around the canonical `Feature`). Fields that don't fit GeoJSON's geometry-per-feature assumption — specifically the N `reconstructions` — are stored as `properties.reconstructions[]`, with the feature's own `geometry` populated from `reconstructions[preferred_reconstruction_id].geometry` for legacy-tool compatibility.

### 7.2 Browser atlas (MapLibre, 2D)

Consumes GeoJSON per-layer directly. The atlas projection rules:

- `properties.geometry_from_reconstruction` — the id currently rendered.
- The atlas UI exposes a "competing reconstructions" toggle per feature; switching re-materializes `geometry` from a different `reconstructions[]` entry client-side without a server round-trip.
- Existing flat fields (`name`, `kind`, `confidence`, `evidence_level`, `source_ids`, `region`, `period`, `part_of`, `notes`) remain at `properties.*` for backward compatibility with today's MapLibre layer styling. They are **projections** of the canonical record (`name = names[is_preferred_display].value`, `kind = type`, `period` derived from `valid_from.century`, etc.).

### 7.3 Browser diorama (3D)

Consumes the same `Feature` records but reads `reconstructions[].model_ref` (extension field, §9 open question) pointing to glTF/3D-tiles assets when present. Features without 3D assets render as billboarded 2D projections. Time slider shares state with the atlas.

### 7.4 Unreal engine

Consumes an export bundle (format TBD, §9 open question), likely:

- `features.json` — the canonical `Feature[]` stripped to Unreal-relevant fields.
- `reconstructions.json` — with `geometry` normalized to Cartesian coordinates relative to a project origin.
- `assets/` — glTF models referenced by `reconstructions[].model_ref`.
- `timeline.json` — `TemporalExtent` values flattened to engine-time floats.

The canonical model does not change to accommodate Unreal; Unreal's importer is a *projection*, written once, re-run per export.

### 7.5 Rule — projections may drop fields, never add them

If the atlas needs a field, it goes in the canonical model and the atlas projects it out. Projection-only fields (like `geometry_from_reconstruction`) are computed at projection time and never written back to the canonical store.

---

## 8. Migration Guidance — Mapping Existing Files Forward

The migration is **additive**. No existing field is removed; every existing feature validates against the new schema as `{ stub: false, reconstructions: [<derived from current geometry>], epistemic_status: <derived>, ... }`. Jacobs can run this migration as a single idempotent script.

### 8.1 Per-file migration

| existing file | current shape (today) | v0.1 migration |
|---|---|---|
| `app/public/data/settlements.geojson` | `Feature` with flat props + `geometry` | Wrap current geometry as `reconstructions[0]`; populate `epistemic_status` from `confidence + evidence_level` via table below; `names = [{value: name, lang:'en', script:'Latn'}, ...grc if present]`. |
| `sanctuaries.geojson`, `culture.geojson`, `defense.geojson`, `infrastructure.geojson`, `funerary.geojson`, `hydrology.geojson`, `battlefields.geojson`, `terrain.geojson`, `roads.geojson`, `walls.geojson` | same as above | identical transform |
| `confidence_zones.geojson` | polygons | stays polygonal; `type: "landscape"`, `reconstructions[0]` is the zone geometry. |
| `camera_path.geojson`, `camera_path_points_1m.geojson` | non-scholarly | **out of scope** — these are UI artifacts. Not migrated. |
| `source_register.csv` | `source_id,source_name,citation,url,type,notes` | widen `type` enum to 12 values (§2.1); optionally add `canonical_author_id`, `canonical_work_id` (null-filled). |
| `relations.json`, `quarantined_relations.json` | pack-defined shape | carries forward unchanged; add `authorship` per row on next Pafsa pass. |
| `narrative_entities.json` | ~32 entities | carries forward; merge `authorship` on next pass. |
| `stubs.json` | properties-only | materializes as `Feature` with `stub: true, reconstructions: []`. |

### 8.2 `confidence + evidence_level` → `epistemic_status` derivation

| evidence_level | confidence | epistemic_status |
|---|---|---|
| `identified` | `high` | `attested` |
| `identified` | `medium` / `low` | `attested` |
| `located` | `high` / `medium` | `attested` |
| `located` | `low` / `working` | `inferred` |
| `estimated` | any | `inferred` |
| `hypothetical` | any | `inferred` (flag for review — many of these are actually `disputed`) |

`disputed` is **not auto-derived** — a feature becomes `disputed` when it acquires ≥2 reconstructions with conflicting `attributed_to` sources, or when a human editor flips the flag explicitly.

### 8.3 Non-breaking rollout

1. Ship §2.1 source-type widening + §6 `Authorship` optional fields — zero reads break.
2. Ship `reconstructions[]` as an *additional* `properties` field alongside the existing flat `geometry`. Both populated. Renderers ignore the new field until updated.
3. Flip the atlas to read `reconstructions[preferred_reconstruction_id].geometry`.
4. Once all tiers read the new path, the flat `properties.geometry_from_feature_root` becomes a derived mirror maintained by a pre-commit hook.

No GeoJSON file is rewritten from scratch. Diffs stay reviewable.

### 8.4 v0.1 → v0.2 schema-file deltas

What landed in each `*.schema.json` between v0.1 and v0.2:

| schema file | v0.1 → v0.2 change |
|---|---|
| `feature.schema.json` | `$id` bumped to `feature.v0.2.json`. `authorship` promoted from optional to **required** (1203 features bulk-backfilled via `scripts/backfill-authorship.ts` with `source_of_record='bulk_import'`, `changeset_id='pre-audit-backfill-2026-04-24'`). `kind` ↔ `geometry.type` dispatch added (top-level `allOf/if-then`, four bins — see §1.6). Optional `pleiades_id` and `wikidata_qid` added (Pafsa R10 back-port, commit `5b76446`). Grace-list mechanism shipped with 5 entries (`f08a08f`), drained to empty (`ce57c52`). |
| `source.schema.json` | `type` enum widened to the 12 canonical values (§2.1). No `$id` bump on the file itself; contract-level v0.1 → v0.2 alignment. |
| `narrative_entity.schema.json` | **Net-new** in v0.2. Geometry-less records for deities / heroes / events / historical persons. See §6a.1. |
| `cultic_relation.schema.json` | **Net-new** in v0.2. Subject-predicate-object cult triples; predicate set distinct from `relations.json`. See §6a.2. |
| `relation.schema.json`, `stub.schema.json` | Already shipped at v0.1; unchanged in v0.2. |

---

## 9. Open Questions / Deferred Decisions

These must be resolved before implementation hits any layer that persists them, but can wait until Jacobs begins the §8 migration.

1. **Unreal export format.** glTF + JSON manifest is the leading candidate; USD is the alternative. Decide before §7.4 ships.
2. **`Reconstruction.model_ref` URI scheme.** `gltf://` local? S3 bucket paths? Object-storage indirection? Blocks §7.3 diorama asset loading.
3. **Calendar conversion tables.** Where do Olympiad / regnal / AH tables live — `data/calendars/*.json`, or computed client-side? Blocks §3.4 display layer.
4. **Confidence as number vs enum.** Current enum is `high/medium/low/working`. Distribution-valued dates imply numeric confidence. Reconcile: keep enum as UI projection; add optional numeric `confidence_p ∈ [0,1]` at the reconstruction level.
5. **Stubs table vs stubs inline.** Current split (`data/stubs/stubs.json` separate from `data/layers/*.geojson`) is an implementation optimization. Do we unify at v1.0? Deferred — works as-is.
6. **Narrative-entity schema.** Narrative entities (deities, heroes, events) share `Authorship` and `sources` shape with features. Unify behind a `ScholarlyEntity` superclass, or leave separate? Deferred — R5 has decided separate for now.
7. **Cultic relations schema alignment.** `cultic_relations.json` uses a different predicate set from `relations.json`. Both need `authorship` added. Uncontroversial — just schedule it.
8. **Multi-valued geometry precision.** A polyline can be precise at vertices A–C and schematic at D–F. `vertex_status[]` (§5.3) handles this; confirm Pafsa's Round 5 output populates it.
9. **Disputed flag auto-escalation.** When should a feature auto-flip to `epistemic_status: "disputed"`? Proposal: ≥2 reconstructions with non-overlapping geometries AND distinct `attributed_to.source_id` sets. Needs a validator rule.
10. **Localized names — period-scoping when the source itself is undated.** Mycenaean Linear B attestations date themselves; Ottoman toponyms often don't. Do we require `period` on `LocalizedName`? Soft no for now — optional.
11. **Component-level `epistemic_status`.** (v0.2-raised; **v0.3 candidate now drafted, opt-in until v0.3 ships.**) Feature-level `epistemic_status` is too coarse for the renderer-3d confidence shader (renderer-3d README §4). The Parthenon's footprint is `attested`, its roof coffering `inferred`, its polychromy `disputed` — all on the same Feature. **Resolution under review:** Pafsa's RFC at `proposals/v0.3/component-epistemic-status-rfc.md` (2026-04-25) recommends shape (a) — a typed `Reconstruction.components[]` array with per-component `epistemic_status`, `sources[]`, `inference_basis[]`, `rival_hypotheses[]`, and `geometry_ref` (sub_mesh / vertex_group / material_slot / glb_node / glb_primitive selectors). The candidate sub-schema is at `data/schema/reconstruction_component.schema.json`. The validator clause that enforces `inference_basis ⊆ sources` at the component level is in `app/scripts/validate-data.ts`. The renderer falls back to feature-level `epistemic_status` when `components[]` is empty or absent — **no regression for un-tagged Features**. The field is opt-in until v0.3 lands; tracked under `proposals/v0.3/`.
12. **`narrative_entity.authorship` at v0.3.** Currently optional / absent on the ~50 narrative_entity records. Probably should be required on new records, with bulk-backfill for old (mirror the v0.2 Feature playbook). Decide before next narrative-entity authoring round.
13. **Cultic vs spatial predicate vocabulary.** Should `cultic_relation` predicates and `relations.json` spatial predicates formally diverge into two sealed namespaces, or unify under a tagged predicate-namespace (`cult:dedicated_to`, `space:near`)? Tagged namespacing keeps single-table querying open; sealed split keeps validators simple. v0.3 decision.

---

## 10. How to Evolve This Document

SCHEMA.md is the stone tablet. Tablets crack when you chisel them impulsively.

**To propose a change:**

1. Open a PR against `SCHEMA.md` on the `main` branch. Changes to schema text ALWAYS ship with the corresponding `*.schema.json` patch in the same PR.
2. Title: `schema: <one-line summary>` — e.g. `schema: add "disputed" auto-escalation rule`.
3. Body: (a) motivating case, (b) the change, (c) migration impact, (d) the principle from §0 it serves.
4. Every accepted change updates the version line at the top (`v0.1 → v0.2 → ...`) and appends a row to the changelog below.

**Decisions in this document are tagged inline** with `— <who>, YYYY-MM-DD` when contested or when future readers will want to know which agent signed off. Silent edits (typos, formatting) don't need tagging; semantic changes always do.

**Reviewer gates:**
- `culture`, `type`, `region` enum additions: JonJon (architect) review.
- Temporal model changes: JonJon + Panagiotis (the vision owner).
- Evidence model / source-type changes: JonJon + Pafsa (scholarly).
- Cross-tier projection changes: JonJon + Jacobs (implementer).

**Never:**
- Introduce a breaking change without a v-bump and a migration script in the same PR.
- Remove a field. Mark it `@deprecated` and stop projecting it; remove in a later major version.
- Tighten an enum without a data-pass first confirming every existing row validates.

---

## Changelog

| version | date | author | change |
|---|---|---|---|
| v0.1 | 2026-04-24 | JonJon | Initial canonical draft following the vision interview with Panagiotis. Five principles, full Feature/Temporal/Evidence/Reconstruction/Authorship models, cross-tier contract, additive migration for existing GeoJSON layers. |
| v0.2 | 2026-04-25 | Maria | Doc-sync to enforced schema state. `authorship` required (was optional). `kind` ↔ `geometry.type` dispatch documented (§1.6). Optional `pleiades_id` / `wikidata_qid` cross-reference fields added (§1.1). `narrative_entity` and `cultic_relation` schemas brought into the contract (§6a). Grace-list pattern documented as a reusable migration tool (§6b). renderer-3d (Cesium) added to cross-tier consumers (§7). v0.1 → v0.2 schema-file delta table (§8.4). Open questions §9.11–§9.13 added. |
| v0.2.1 | 2026-04-25 | Maria | Opened v0.3 RFC track: `reconstruction_component` sub-schema added (opt-in); `Reconstruction.components[]` field added optionally to Feature; component-level `inference_basis` validator clause added. Tracked under `proposals/v0.3/`. |

— JonJon, Chief Architect (v0.1); Maria, Schema Surveillance (v0.2, v0.2.1)
