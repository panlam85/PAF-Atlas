# RFC — Component-Level `epistemic_status` for the Renderer-3D Confidence Shader

**Target version:** SCHEMA.md v0.3
**Author:** Pafsa (scholarly agent)
**Date:** 2026-04-25
**Status:** Draft for review by Maria (schema) + JonJon (architect/renderer)
**Resolves:** SCHEMA.md §9.11 (Open Question, raised v0.2)
**Blocks:** renderer-3d Week 5 (confidence-toggle shader)

---

## 0. Summary

Feature-level `epistemic_status` cannot carry the granularity the confidence-toggle shader needs. Within a single Feature like the Parthenon, scholarly confidence varies by **component**: footprint stone is `attested`, the timber roof is `inferred`, the polychromy is `disputed`. Painting the whole entity with one status is dishonest at exactly the moment the shader exists to be honest.

This RFC proposes:

1. A **component taxonomy** for the canonical 432 BCE structures, with default `epistemic_status` per component, each citation-backed.
2. A generalisation showing that **Greek temples, the Erechtheion, and stoas need a shared component vocabulary with type-specific subsets**, not three disjoint taxonomies.
3. A **data-shape recommendation** — option (a), a typed `Reconstruction.components[]` array in the canonical Feature record — and arguments against (b) sidecar manifests and (c) glTF-extras tagging.
4. A **shader spec** keyed off `components[].epistemic_status` with a per-fragment material-lookup approach for mixed-status meshes (no mesh-splitting required).
5. A **migration plan** combining type-template defaults with hand-authored per-instance overrides; the AI-generated Parthenon model in `3D models/Parthenon/` is the worked example for component-level tagging of inferred geometry.

---

## 1. Component taxonomy — the Parthenon as worked example

The Parthenon is the hardest case in the demo: maximally studied, maximally reconstructed, and the AI-generated model already on disk forces the question of which of its parts are scholarly-defensible vs. extrapolated. Each row below proposes a **default status** with a primary scholarly anchor; the shader should consume these defaults unless a per-instance override is set.

| Component | Default status | Justification (citations) |
|---|---|---|
| **Stylobate / krepidoma (three-step base)** | `attested` | Korres, *The Parthenon-Bauwerk* surveys (1983–94, esp. *Topics on the Surfaces of the Parthenon*, Athens 1996) record the stylobate stone-by-stone; subtly curved, but the curvature is measured, not modelled. Travlos 1971, *Pictorial Dictionary of Ancient Athens*, 444–457, fig. 568. Hurwit 2004, *The Acropolis in the Age of Pericles*, 106–110. |
| **Column drums and Doric capitals (peristyle)** | `attested` | The 46 columns are extant or anastylosis-restored from documented drums. Korres' restoration drawings (Korres & Bouras, *Study for the Restoration of the Parthenon*, vols. 1–4, 1983–1994) are the standard reference. Drum diameters, fluting, and capital echinus profile are physically measured. |
| **Architrave block course** | `attested` | Surviving blocks documented in Korres 1994; in situ on north side. |
| **Triglyph–metope frieze (composition; metope sculpture)** | `attested` for the frieze ring's existence and triglyph spacing; **`inferred`** for many individual metope figural compositions where the carving is heavily damaged | South metopes (Centauromachy) are best preserved (Brommer, *Die Metopen des Parthenon*, 1967); north and east metopes survive only in fragments and Carrey drawings (1674). The compositional reconstruction beyond preserved fragments is `inferred`. |
| **Ionic frieze (cella exterior, the "Parthenon Frieze")** | `attested` for the band's existence and most of the procession; `inferred` for the lacunae | Brommer, *Der Parthenonfries*, 1977; Jenkins, *The Parthenon Frieze*, 1994; Neils, *The Parthenon Frieze*, 2001. Block-level documentation is excellent, but ~20% is lost or fragmentary. |
| **East pediment composition (overall scheme)** | `inferred` | Birth of Athena. Carrey 1674 drawings + extant figures (British Museum + Acropolis Museum). The central group is missing entirely; reconstruction follows Palagia, *The Pediments of the Parthenon* (1993). |
| **East pediment central figures (the lost centre)** | `disputed` | Multiple competing reconstructions: Praschniker's seated Zeus enthroned vs. standing Zeus with thunderbolt; see Palagia 1993 for review of the rival positions. The shader should treat the centre as `disputed`. |
| **West pediment composition** | `inferred`; **central scene `disputed`** | Strife of Athena and Poseidon. Carrey drawings preserve more here than for the east. The arrangement of Athena/Poseidon's chariot teams is contested; Palagia 1993 surveys. |
| **West pediment thematic interpretation (re Connelly)** | `disputed` | Connelly 2014, *The Parthenon Enigma*, argues the frieze (not the pediment) depicts the sacrifice of Erechtheus' daughter, displacing the Panathenaic-procession consensus (Robertson, Boardman, Jenkins). The interpretive layer is `disputed` even when the geometric reconstruction is not. *Note: this is an interpretive overlay, not a geometric component — see §3 on whether interpretation gets its own field.* |
| **Cella walls (interior plan, naos + parthenon-room partition)** | `inferred` | Foundations preserved; superstructure not. Interior column arrangement (the U-shaped two-tier Doric inner colonnade around the cult statue) is reconstructed primarily from Pausanias 1.24, ancient descriptions, and the foundation pattern. Korres 1994; Hurwit 2004, 167–173. |
| **Cult statue (Athena Parthenos by Pheidias)** | `inferred` for the Pheidian original; **base footprint `attested`** | The statue is lost. Reconstructions descend from the Roman Varvakeion statuette (NM 129), the Lenormant statuette, gem impressions, and Pausanias 1.24.5–7. Lapatin, *Chryselephantine Statuary in the Ancient Mediterranean World*, 2001, ch. 4. The pedestal foundation is excavated and `attested`. |
| **Roof structure (timber trusses, ridge beam, rafters)** | `inferred` | No timber survives. Reconstruction follows Korres' truss studies (Korres, *From Pentelicon to the Parthenon*, 1995, plus the technical reports in the *Parthenon Restoration Series*). The pitch is constrained by pediment geometry; the internal trussing is plausibly Greek-engineered but not directly evidenced. |
| **Marble roof tiles (Pentelic)** | `attested` for tile type and existence; `inferred` for the full surviving assemblage layout | Pan-tiles and cover-tiles excavated; Korres 1994. |
| **Roof coffering (decorative ceiling panels, lacunaria)** | `inferred` | A handful of coffer fragments survive; the full pattern is reconstructed by analogy with the Propylaea coffers (Dinsmoor, *The Propylaea*, vol. I 1980; vol. II 2004) and from compositional logic. |
| **Acroteria (corner + apex roof finials)** | `inferred`; specific iconography (Nikai? floral?) `disputed` | Acroterion bases survive; the figural sculpture is fragmentary. Despinis has argued for Nikai (Despinis, "Akroter-Skulpturen am Parthenon," 1982); others propose floral. Status: `disputed` for figural identification. |
| **Polychromy / pigment / gilding** | `disputed` | Brinkmann, *Die Polychromie der archaischen und frühklassischen Skulptur* (2003), and Brinkmann & Wünsche, *Bunte Götter*, 2007 (English: *Gods in Color*, 2007/2017), establish that Greek architectural and sculptural polychromy was extensive and pigmented — but specific colour choices for the Parthenon are reconstructed from trace residues, parallels, and analogy. Multiple rival schemes exist. The shader should default Parthenon polychromy to `disputed`. |
| **Cella floor pavement** | `attested` for material (Pentelic marble slabs); `inferred` for joint pattern | Foundation level paving partly preserved. |
| **Pronaos / opisthodomos detailing (inner column heights, ceilings, doors)** | `inferred` | Foundations and threshold blocks preserved; door leaves and superstructure not. Korres 1994. |
| **Hellenistic / Christian / Ottoman alterations** | Out of scope for the 432 BCE snapshot. (Mentioned only because the AI-generated model may include later features that must be flagged or removed.) | — |

**Summary for the Parthenon:** of ~17 components, ~6 default `attested`, ~7 default `inferred`, ~4 default `disputed` (pediment centres, west-pediment Connelly interpretation, polychromy, acroteria iconography). This is roughly the ratio I expect across the Acropolis temples; stoas and altars will skew much more heavily `attested` (mostly footprint).

**Source-register additions required:** `korres-1994-parthenon-restoration`, `korres-1995-pentelikon-parthenon`, `travlos-1971-pictorial-dictionary`, `hurwit-2004-acropolis-pericles`, `connelly-2014-parthenon-enigma`, `palagia-1993-parthenon-pediments`, `brinkmann-wunsche-2007-bunte-gotter`, `lapatin-2001-chryselephantine`, `brommer-1967-metopen`, `brommer-1977-fries`, `jenkins-1994-parthenon-frieze`, `neils-2001-parthenon-frieze`, `dinsmoor-propylaea-vol1-1980`, `dinsmoor-propylaea-vol2-2004`, `despinis-1982-akroter`. Several already exist in `source_register.csv`; I will audit and propose new rows separately.

---

## 2. Generalising the taxonomy

A single fixed taxonomy will not work — but a **single component vocabulary** with **type-template subsets** will. I propose a shared enumerated `component_kind` field (controlled vocabulary) with the following set, drawn from architectural-historical literature (Coulton, *Greek Architects at Work*, 1977; Lawrence, *Greek Architecture*, 5th ed. 1996; Tomlinson, *Greek Architecture*, 1989):

```
foundation, krepidoma, stylobate, column, capital, architrave,
frieze_metope, frieze_ionic, pediment_composition, pediment_figure_central,
pediment_figure_lateral, cella_wall, interior_colonnade, cult_statue,
cult_statue_base, roof_truss, roof_tile, roof_coffer, acroterion,
polychromy, floor_pavement, pronaos_detail, opisthodomos_detail,
back_wall, side_wall, threshold, altar_table, sacred_enclosure,
caryatid, olive_tree_marker, sea_water_basin, tomb_kekrops
```

The last six are Erechtheion-specific; the altar/enclosure pair appear on stoas and open-air altars.

### 2.1 The Erechtheion

Asymmetric, multi-cult, with a unique component set. Defaults below; primary scholarly anchor: Paton et al., *The Erechtheum* (1927); Travlos 1971, 213–227; Hurwit 2004, 200–209; Lesk, *A Diachronic Examination of the Erechtheion and Its Reception* (PhD, Cincinnati, 2004).

| Component | Default | Notes |
|---|---|---|
| Foundation, krepidoma, stylobate (multi-level) | `attested` | Excavated. The split-level platform is the diagnostic. |
| North porch, Ionic columns + capitals | `attested` | Standing/restored. |
| East porch, Ionic columns + capitals | `attested` | Standing/restored. |
| South porch — Caryatids | `attested` (six karyatids, five originals + Elgin's in BM) | Caryatid #6 is at the BM; one is at the Acropolis Museum; the porch is partly anastylotic. |
| Cella partition walls (multiple cult-areas: Athena Polias, Erechtheus, Poseidon, Boutes, Hephaistos) | `disputed` | The internal arrangement of the multiple cults is one of the famous unsolved problems in Greek architectural history. Lesk 2004 surveys the rival reconstructions (Stevens, Caskey, Holland, Travlos, Korres). Status: `disputed`. |
| Cult statue of Athena Polias (the olive-wood xoanon) | `inferred` for placement; `attested` for existence (Pausanias 1.26.6, Plutarch *Numa* 9, IG I³ 474) | Object itself lost; ancient sources unanimous on its existence. |
| Sacred olive tree marker | `inferred` | Pausanias 1.27.2; archaeological correlate uncertain. |
| Salt-water sea (the Erechtheis thalassa) | `disputed` | Herodotus 8.55; Pausanias 1.26.5. Various proposed correlations with cisterns/wells in the building. |
| Tomb of Kekrops | `disputed` | Antechamber identification debated. |
| Roof structure (timber + tiles) | `inferred` | Same logic as Parthenon. |
| Coffering | `inferred` | |
| Polychromy | `disputed` | |

The Erechtheion teaches us that **`disputed` is not rare** — for genuinely multi-hypothesis monuments it is the **modal** status of interior components.

### 2.2 A stoa (Stoa Poikile or generic Agora stoa)

Stoas have a vastly simpler component set. Anchor: Coulton, *The Architectural Development of the Greek Stoa* (1976); Camp, *The Athenian Agora: Site Guide*, 5th ed. 2010. For the Stoa Poikile specifically: Shear Jr., "The Persian Stoa," *Hesperia* (excavation reports, 1980s–1990s); Camp 2010, 70–73.

| Component | Default | Notes |
|---|---|---|
| Foundation | `attested` for footprint where excavated; `inferred` for unexcavated extent | Stoa Poikile is only partially excavated; eastern extent is `inferred`. |
| Stylobate | `attested` (where excavated) | |
| Outer colonnade (Doric, on stylobate) | `inferred` for full elevation | Foundation and a few drums survive; full column count is `inferred`. |
| Inner colonnade (Ionic, typical of two-aisled stoas) | `inferred` | Interior support pattern is templated from comparanda (Stoa of Zeus, Royal Stoa). |
| Back wall | `inferred` | |
| Roof structure | `inferred` | |
| Roof tiles | `inferred` | |
| Pinakes / painted panels (the Polygnotos/Mikon paintings — *the* reason the Poikile is famous) | `attested` for existence (Pausanias 1.15, Pliny *NH* 35.59); not a geometric component | Should be a panel annotation, not rendered geometry. |
| Polychromy | `disputed` / `inferred` | |

A stoa's component count is roughly half a temple's, and the `disputed` rate is much lower (because there's less to dispute — fewer cult specifics, no pediments).

**Recommendation: one shared `component_kind` enum, with type-templates (temple, stoa, altar, fortification) selecting the relevant subset and providing default statuses.** This generalises and avoids three disjoint taxonomies that would silently drift.

---

## 3. Data shape — recommendation: option (a)

Three candidate shapes were proposed. I recommend **(a) — a typed `Reconstruction.components[]` array in the canonical record.**

```ts
interface Reconstruction {
  // ...existing fields per SCHEMA.md §5.1...
  components?: ReconstructionComponent[];  // NEW in v0.3
}

interface ReconstructionComponent {
  id: string;                          // e.g. "parthenon-east-pediment-central"
  kind: ComponentKind;                 // controlled vocab — see §2 enum
  label: string;                       // human display
  geometry_ref: GeometryRef;           // sub-mesh / vertex-group / material-slot selector
  epistemic_status: "attested" | "inferred" | "disputed";
  inference_basis?: string[];          // source_ids — required when status = "inferred"
  sources: SourceCitation[];           // direct anchoring citations
  rival_hypotheses?: RivalHypothesis[]; // populated when status = "disputed"
  notes?: string;
}

interface GeometryRef {
  scheme: "submesh_name" | "vertex_group" | "material_slot" | "node_path";
  selector: string;                    // glTF mesh primitive name, USD path, etc.
}

interface RivalHypothesis {
  id: string;
  label: string;                       // "Praschniker reconstruction"
  attributed_to: SourceCitation[];
  geometry_ref?: GeometryRef;          // if rivals have distinct geometries
  notes?: string;
}
```

**Why (a):**

1. **Single source of truth.** Citations, statuses, and geometry references co-locate with the Feature record. The validator already enforces `inference_basis` when `epistemic_status: inferred`; extending it to component-level is one schema clause, not a new file format.
2. **Round-trips through the cross-tier contract (SCHEMA.md §7).** Atlas, renderer-3d, and Unreal export all read the same JSON. Sidecar manifests (b) double the formats; glTF-extras tagging (c) ties evidence to one 3D format and breaks Unreal interop.
3. **Queryable without loading geometry.** "Show me every `disputed` polychromy assertion" is a JSON-path query; with (c) it's a model-load-and-extract pipeline.
4. **The AI-generated Parthenon model is the proving case.** The model at `3D models/Parthenon/parthenon_corrected_v2_curvature_preserved_textures.zip` is — under SCHEMA.md §0 Principle 1 (Evidence-bounded inference) — `epistemic_status: inferred` at the Reconstruction level, with `inference_basis` citing whichever scholarly works guided Panagiotis' prompts (Korres, Travlos, Hurwit). But within that one inferred model, the **column shapes** are inferred from highly attested geometry; the **pediment central figures** are doubly inferred (AI extrapolating from already-inferred reconstructions). Component-level granularity is what lets the renderer be honest about that.

**Against (b) sidecar manifests.** Adds a second authoritative file; weakens validation (two file formats to keep in sync); the path-pairing convention (`<model>.epistemic.json`) is brittle to renames.

**Against (c) glTF extras.** Locks evidence into one 3D format; Unreal export (SCHEMA.md §7.4) would need a custom extractor; queries require model loading; reviewers can't see citations in a JSON diff.

**Schema cost of (a):** moderate. One new optional field on `Reconstruction`; one new schema file `data/schema/reconstruction_component.schema.json`; one validator clause linking `epistemic_status: inferred` → required `inference_basis`. No grace-list needed because the field is **optional** on existing reconstructions; the renderer falls back to feature-level `epistemic_status` when `components[]` is absent or empty.

---

## 4. Shader-side spec

When the user presses `C`:

- The renderer iterates each rendered Cesium entity and, for each, walks `reconstruction.components[]`.
- If `components[]` is empty/absent, fall back to feature-level `epistemic_status` (current renderer-3d README §4 behaviour). **No regression for un-tagged Features.**
- If `components[]` is populated, the shader keys per-fragment off a **status lookup texture** indexed by `material_slot` or `vertex_group` ID.

**Per-fragment material lookup (no mesh-splitting required):**

The model's mesh is loaded with one material slot per component (or one vertex-group attribute per component). At load time, the data-pipeline writes a small 1D lookup texture:

```
status_lut[material_slot_id] = (status_enum, hypothesis_index)
```

The shader (extending the renderer-3d README §4 pseudocode):

```glsl
uniform sampler1D u_statusLUT;       // status per material slot
uniform bool      u_confidenceOn;
varying float     v_materialSlotId;  // from vertex attribute

vec4 shade(vec4 basePBR) {
  if (!u_confidenceOn) return basePBR;
  vec2 lookup = texture(u_statusLUT, v_materialSlotId).rg;
  int status = int(lookup.r * 255.0);
  int hypIdx = int(lookup.g * 255.0);
  if (status == 0) return basePBR;                                // attested
  if (status == 1) return vec4(basePBR.rgb, 0.3);                 // inferred — translucent
  if (status == 2) return mix(basePBR, hypothesisColor(hypIdx),   // disputed — hypothesis tint
                              0.55 + 0.10 * sin(u_time * 2.0));   // gentle shimmer signals "contested"
  return basePBR;
}
```

**For `disputed`:** I recommend **per-hypothesis tint + slow shimmer** rather than alternating colours. Alternating colours read as a glitch; a steady tint with a 0.5 Hz shimmer reads as "this is a position, not a fact." The hypothesis index allows the click-panel to surface "you are looking at the Praschniker reconstruction; toggle for Palagia."

**The mixed-status-mesh edge case is solved by the lookup texture.** A column-drum mesh that is `attested` for shape but `disputed` for polychromy is **two material slots on one mesh**: slot A (stone surface, `attested`), slot B (paint surface overlay, `disputed`). When polychromy is OFF (default rendering, no `C` press) both render as solid PBR. When `C` is pressed, slot B shimmers; slot A stays solid. **No mesh splitting required**, which is essential for the AI-generated Parthenon model — splitting it programmatically is fragile, but tagging material slots via glTF material names is robust.

---

## 5. Migration plan

I recommend **(iii) — type-templates as defaults, hand-author overrides per instance.**

- (i) hand-authoring everything is honest but slow; the demo ships in 8 weeks.
- (ii) type-templates only would silently flatten interesting cases — the Erechtheion's `disputed` cella partitions would default to `inferred` and lose their scholarly bite.
- (iii) gives us the speed of templates and the honesty of overrides.

### 5.1 Type-templates (`data/reconstructions/_templates/`)

- `temple_doric_classical.template.json` — the Parthenon and Hephaisteion default set (component list + default statuses from §1).
- `temple_ionic_classical.template.json` — the Erechtheion and Athena Nike base set.
- `stoa_classical.template.json` — Stoa Poikile, Royal Stoa default set (§2.2).
- `tholos.template.json` — the Tholos.
- `bouleuterion.template.json` — Old Bouleuterion.
- `altar_open_air.template.json` — Altar of the Twelve Gods.

### 5.2 Per-instance overrides (`data/reconstructions/<feature_id>.json`)

Pafsa-authored, citation-backed. The override file lists only deviations from the template. Examples:

- `parthenon.json` — overrides west-pediment-central to `disputed` with Connelly + Palagia rival hypotheses; overrides polychromy to `disputed` with Brinkmann–Wünsche citations.
- `erechtheion.json` — overrides cella-partition to `disputed` (Lesk 2004 hypothesis survey); overrides cult-statue-placement to `inferred`.
- `stoa-poikile.json` — overrides east-foundation-extent to `inferred` (unexcavated).
- `athena-nike-temple.json` — **special case for 432 BCE**: under construction. Per renderer-3d README §11, recommended rendering is bare foundation; component status `attested` for foundation, components above the foundation excluded from the 432 BCE snapshot rather than ghosted.

### 5.3 Workflow

1. Maria + JonJon approve this RFC; v0.3 schema bump opens.
2. Pafsa drafts the four templates above (1 sprint).
3. Pafsa drafts per-instance overrides for the eleven 432 BCE structures (1–2 sprints).
4. Jacobs wires the data-pipeline to merge template + override at load time.
5. Renderer-3d W5 unblocks; shader keys off the merged component set.

For the **AI-generated Parthenon model**: when the model is registered as `reconstructions[].model_ref` for the Parthenon Feature, the Reconstruction itself is `epistemic_status: inferred` with `inference_basis` listing whichever Korres/Travlos/Hurwit works Panagiotis cited as prompt sources. Within that Reconstruction, `components[]` is populated from the temple-Doric template + the parthenon.json override. Material slots in the glTF must be **named to match** the component-kind enum (e.g. mesh primitives `pediment_east_central`, `polychromy_metopes_south`). Renaming the AI-generated model's material slots is a one-time scholarly chore; it is the operation that converts a pretty render into an evidence-bounded one.

---

## 6. Risks and what could break

- **Material-slot naming discipline.** If the 3D modeller (human or AI) doesn't name slots per the enum, the lookup texture has nothing to key off and the shader silently falls back to feature-level status. Mitigation: a pre-load validator in the data-pipeline that warns when a model's material slots don't match any known component kind.
- **Type-template drift.** Templates will accumulate quiet edits. Mitigation: templates carry their own `version` and `authorship` per SCHEMA.md §6.
- **Reviewer pushback on specific status assignments.** I expect (and welcome) scholarly argument over the defaults in §1. The schema must allow per-instance overrides without re-litigating the template.
- **Performance.** The status-LUT approach is O(slots) per frame, trivially cheap. The shimmer for `disputed` adds one `sin(u_time)` per fragment — also negligible.

---

## 7. What this RFC does *not* decide

- Whether `interpretation` (Connelly's frieze re-reading) is a separate axis from `geometric reconstruction`. Currently I've folded interpretive disputes into `disputed`-status components, but a future v0.4 may want a distinct `interpretation_status` field. Flagging.
- The full `component_kind` enum. The set in §2 is a starting vocabulary; finalisation is part of the v0.3 PR, not this RFC.
- Cross-Reconstruction inheritance. If a Feature has two Reconstructions (e.g. Parthenon-by-Korres and Parthenon-by-Travlos), do they share a component set or each carry their own? Recommend: each carries its own `components[]`. Components are properties of a specific reconstruction, not the Feature.
- Whether `narrative_entity` records (deities) carry components. They do not — narrative entities have no geometry.

---

## 8. Asks of the reviewers

- **Maria:** approve the schema delta in §3 (one optional field on `Reconstruction`, one new sub-schema). Confirm the `inference_basis` validator clause extension is acceptable.
- **JonJon:** approve the shader-side spec in §4 (status-LUT + per-fragment lookup, no mesh-splitting). Confirm this is implementable in renderer-3d W5.
- **Both:** sign off on the migration plan in §5 (templates + overrides) so I can begin authoring the four templates this sprint.

— Pafsa, 2026-04-25

