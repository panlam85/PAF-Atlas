# Renderer 3D — README v0.2 — 2026-04-25, post-SCHEMA-v0.2 sync

This directory contains the 3D renderer that consumes SCHEMA.md `Feature` records and produces a walkable 432 BCE Athens snapshot in Cesium. It is the bridge between the evidence substrate (SCHEMA.md, `source_register.csv`, the GeoJSON layers in `app/public/data/`) and a public-facing, browser-native 3D product. The 2D atlas persists as the scholar/editor tool; this renderer is the headline public experience.

---

## 1. Stack decision: Cesium

- **Geospatially accurate, planet-scale terrain.** Matches the long-horizon ambition (pre-2500 BCE → 1453 CE, eventually global). No re-platform when we leave the Athens basin.
- **WebGL-native, runs in the browser, no install.** Preserves the "open a URL" promise of Layers 1 and 2.
- **3D Tiles is an open spec and Unreal-importable.** When Layer 3 (game-engine fidelity) lands in Year 2, assets flow forward — no fork.
- **Strong community in cultural heritage and digital humanities.** Smithsonian, CyArk, and several EU heritage projects ship on Cesium; we get battle-tested patterns and alumni networks.
- **Honest tradeoff.** Cesium is a GIS engine, not a game engine. First-person walking will feel clinical — flat lighting, no crowd AI, no character locomotion — until we layer three.js or a WebGL character system on top in Year 2. Acceptable for the 8-week demo; the signature experience here is the evidence-shader and the time slider, not immersive walking.

---

## 2. What we're building in 8 weeks (Track A demo)

**One scene.** Acropolis + Agora + the slope between them.
**Period.** 432 BCE.
**Camera.** Free-fly orbit (default) + walk mode (eye-height ground constraint, ~1.7m).
**Buildings in scope:**

- Parthenon (built 447–438 BCE, sculptural program 437–432 BCE — the 432 BCE date is on the **near edge** of completion; see note in §4)
- Erechtheion (under construction in 432 BCE — flag)
- Propylaea (completed 432 BCE — on-edge case)
- Old Temple of Athena (still standing in 432 BCE)
- Temple of Athena Nike (under construction in 432 BCE — see §11 open question)
- Stoa Poikile
- Tholos
- Old Bouleuterion
- Royal Stoa (Stoa Basileios)
- Hephaisteion
- Altar of the Twelve Gods

Each Feature is pulled from existing GeoJSON (`app/public/data/sanctuaries.geojson`, `culture.geojson`, `defense.geojson`, etc.) with reconstructed roof/wall geometry stored as `Reconstruction` records per SCHEMA.md §1. Per SCHEMA.md v0.2, `authorship` is a **required** ingest field on every Feature — see §3 hard-error guards.

**Interaction.** Click any structure → side panel:

- `names[]` (multi-script, per SCHEMA.md §1)
- `epistemic_status`
- Citation chain (`sources[]` joined against `source_register.csv`)
- Competing reconstructions (if `reconstructions.length > 1`)
- `valid_from` / `valid_to`
- Attribution

**Confidence toggle.** Keypress `C` ghosts speculative geometry to wireframe and leaves only attested stone solid. This is the **signature visual** of the product — the thing that separates us from every pretty-render competitor.

**Shareable URL.** Camera state (lon/lat/alt/heading/pitch/roll) encoded in query string.

**Out of scope for W1–W8.** Textures beyond PBR base colors. Crowds. Interiors. Sky-accurate astronomy. Acoustic simulation. VR.

---

## 3. The data pipeline: `Feature` → Cesium entity

The `data-pipeline/` adapter is the load-bearing bridge. It reads canonical `Feature` records (SCHEMA.md §1) and emits Cesium entities. Geometry-type is dispatched by `Feature.kind` per SCHEMA.md §1.6: the pipeline reads `Feature.kind` first, then expects the matching `geometry.type` on the Feature footprint and the matching shape inside `Reconstruction.geometry`. A `kind`/`geometry.type` mismatch is a hard error at ingest, same severity as missing `epistemic_status`.

```ts
// data-pipeline/feature-to-entity.ts
import type { Feature, Reconstruction } from "../../SCHEMA";
import { Cartesian3, Entity, PolygonHierarchy } from "cesium";

export interface RenderContext {
  epochBCE: number;              // e.g. 432
  activeReconstructionId?: Record<string, string>; // featureId -> chosen reconstruction
  confidenceShaderOn: boolean;
}

export function featureToEntity(
  feature: Feature,
  ctx: RenderContext
): Entity | null {
  // Hard error — see §7 Scholarly Verification
  if (!feature.epistemic_status) {
    throw new Error(`Feature ${feature.id}: missing epistemic_status`);
  }
  if (!feature.reconstructions || feature.reconstructions.length === 0) {
    throw new Error(`Feature ${feature.id}: reconstructions[] empty`);
  }
  if (!feature.authorship) {
    // Required ingest field as of SCHEMA.md v0.2
    throw new Error(`Feature ${feature.id}: missing authorship`);
  }
  // Dispatch check — SCHEMA.md §1.6
  if (!kindMatchesGeometry(feature.kind, feature.geometry.type)) {
    throw new Error(`Feature ${feature.id}: kind ${feature.kind} ↔ geometry.type ${feature.geometry.type} mismatch`);
  }

  // Time filter (see §1 Feature model: valid_from, valid_to)
  if (!existsAt(feature, ctx.epochBCE)) return null;

  // Footprint: use existing 2D GeoJSON polygon
  const footprint: PolygonHierarchy = polygonFromGeoJSON(feature.geometry);

  // Height + wall + roof: from active Reconstruction
  const recon: Reconstruction = pickReconstruction(feature, ctx);

  // Material driven by epistemic_status (see §5 confidence shader)
  const material = materialFor(feature.epistemic_status, ctx.confidenceShaderOn, recon);

  return new Entity({
    id: feature.id,
    name: feature.names[0]?.value ?? feature.id,
    polygon: {
      hierarchy: footprint,
      height: recon.geometry.baseElevation ?? 0,
      extrudedHeight: recon.geometry.wallHeight,
      material,
      outline: true,
    },
    properties: {
      feature,             // full record for click-panel
      reconstruction: recon,
    },
  });
}
```

**Time model.** `valid_from` / `valid_to` in SCHEMA.md §1 are stored as distributions (point, range, or fuzzy). `existsAt(feature, 432)` returns `true` when the CDF of construction-complete ≤ 432 BCE and CDF of destruction/obsolete ≥ 432 BCE. For the Parthenon in 432 BCE this is a **near-edge case**: structure complete by 438 BCE, but sculptural program finishing in 432 BCE itself. We render it solid and annotate the panel accordingly. Document the rule in `docs/time-model.md`.

**Reconstruction switching.** If a Feature has multiple competing `reconstructions[]`, the default is `reconstructions[0]` unless `ctx.activeReconstructionId[featureId]` overrides. The UI offers a dropdown per building when `> 1` exists.

**Scene rebuild.** When the time slider moves, we re-run `featureToEntity` for every Feature in the snapshot's feature set. For a scene of ~50 entities this is cheap; when we scale to the full city we switch to filter-in-place.

---

## 4. The confidence-toggle shader spec

Three epistemic states drive three materials:

- `attested` — solid PBR at material's base color. Never ghosted.
- `inferred` — normal PBR when toggle OFF; wireframe at 0.3 opacity when toggle ON.
- `disputed` — normal PBR when toggle OFF; alternating hypothesis colors (per-reconstruction) when toggle ON.

**Granularity — component-level epistemic_status (v0.2).** Per Pafsa's RFC at `proposals/v0.3/component-epistemic-status-rfc.md` and SCHEMA.md §9.11, epistemic_status is now expressible at the *component* level, not just the Feature level. We accept Pafsa's recommended **shape (a)**: a `Reconstruction.components[]` array on the Feature, where each component carries `{ kind, geometry_ref, epistemic_status, sources[], inference_basis[], rival_hypotheses[] }`. The Parthenon, for example, can mix `attested` block-stone walls with `inferred` roof timbers and `disputed` polychromy — all under one Feature, one Reconstruction, three components.

The shader **keys off `Reconstruction.components[].epistemic_status` when `components[]` is non-empty**, and falls back to `Feature.epistemic_status` when it is empty. This is the graceful path: pre-v0.2 Features (no components[]) render exactly as before — no regression for W1–W4 buildings already on disk.

**Implementation commitment — per-fragment material lookup, not mesh-splitting.** Pafsa flagged the open question: do we have to split the mesh by component_id (one primitive per component) to get per-component status, or can we keep one mesh and do a per-fragment material lookup keyed by `component_id` (carried as a vertex attribute or texture-indexed lookup)? **We commit in this README to the per-fragment-lookup approach.** It is cheaper at draw-call cost, preserves the single-Entity-per-Feature mental model in the click-panel, and avoids re-tessellating geometry every time the component taxonomy is edited. Escape hatch: if the W5 implementation proves per-fragment lookup impossible in Cesium primitives (e.g., custom material APIs are too restrictive), we fall back to mesh-splitting and document the regression in §11. This is the only architectural concession we accept here.

```glsl
// pseudocode — expanded in docs/evidence-shader.md
uniform bool u_confidenceOn;
uniform int  u_featureStatus;       // 0 attested, 1 inferred, 2 disputed (fallback)
uniform sampler2D u_componentLUT;   // component_id -> {status, hypothesisIndex}
uniform bool u_useComponents;       // true when Reconstruction.components[].length > 0

varying float v_componentId;        // per-fragment component_id from vertex attr

vec4 shade(vec4 basePBR) {
  if (!u_confidenceOn) return basePBR;
  int status = u_useComponents
    ? lookupStatus(u_componentLUT, v_componentId)
    : u_featureStatus;
  int hypIdx = u_useComponents
    ? lookupHypothesis(u_componentLUT, v_componentId)
    : 0;
  if (status == 0) return basePBR;                                   // attested stays solid
  if (status == 1) return vec4(basePBR.rgb, 0.3);                    // inferred ghosted
  if (status == 2) return mix(basePBR, hypothesisColor(hypIdx), 0.6); // disputed tinted
  return basePBR;
}
```

Wireframe on `inferred` is emulated via a Cesium `PolylineGeometry` overlay when primitives don't support true line-mode. See `docs/evidence-shader.md` for the primitive-level implementation notes and the component_id LUT-encoding scheme.

---

## 5. Folder structure

```
renderer-3d/
├── README.md                     # this file
├── src/                          # renderer code, TBD
├── data-pipeline/                # Feature → Cesium entity adapter (load-bearing)
├── assets/                       # placeholder for textures, materials, models
├── snapshots/
│   └── 432_bce/                  # curated scene: feature set, active reconstructions,
│                                 # camera presets, lighting config
└── docs/
    ├── evidence-shader.md        # confidence-toggle spec, expanded
    └── time-model.md             # valid_from/valid_to ↔ time slider interaction
```

---

## 6. Ground truth: exists / build / source elsewhere

**Exists (in this repo):**

- `SCHEMA.md` — canonical Feature model.
- `app/public/data/*.geojson` — settlements, sanctuaries, defense, culture, infrastructure, funerary, battlefields, hydrology, roads, terrain, etc.
- `app/public/data/source_register.csv` — citation registry.
- The in-app 2D editor (scholar tool).

**We build:**

- The `data-pipeline/` adapter.
- The Cesium scene loader + snapshot config format.
- The confidence-toggle shader.
- The click-panel UI (names, sources, reconstructions, attribution).
- The time slider + snapshot registry.
- Shareable-URL encoder/decoder.

**We source from elsewhere:**

- **Terrain DEM.** SRTM 1-arcsec or Copernicus GLO-30. Open. Cesium ingests natively.
- **Basemap raster.** Probably none for the period — a modern road network under 432 BCE geometry is a lie. Leave bare terrain.
- **Sky / lighting.** Procedural atmosphere; period-plausible solar position per Cesium's built-in sun model.
- **Reference photogrammetry of surviving monuments.** Cultural Heritage Imaging, ASCSA archives, BSA digital archive. **Flag as a Pafsa research task, not a W1–W8 build task.**

---

## 7. Scholarly verification principle

Every building's reconstruction must trace to at least one entry in `source_register.csv`. Pafsa owns this. No building ships in the 432 BCE scene without the reconstruction's geometry being signed off against published archaeological literature.

**Enforcement, in code:** the `data-pipeline` adapter will **refuse** to load any Feature whose `epistemic_status` is missing or whose `reconstructions[]` is empty. Hard error, thrown at ingest time, not a warning. See the guard clauses in §3.

This is the principle that earns us scholarly trust. It is non-negotiable.

---

## 8. Interop with the 2D atlas

3D and 2D are two windows on the same canonical data. Shared Feature IDs; shared SCHEMA.md contract.

In the 3D click-panel, an **"Open in atlas →"** link deep-links to the 2D editor focused on the same Feature. A scholar who spots a geometry or sourcing error in the 3D view can correct it in the 2D editor, and the 3D scene picks up the change on next load.

Deep link format:

```
/atlas?featureId=<id>&focus=true
```

---

## 9. 8-week sprint plan

- **W1** — Cesium scaffold. Terrain DEM imported (SRTM or Copernicus). Athens basin geolocated. A camera that flies around the Acropolis rock over bare terrain, no buildings.
- **W2** — `data-pipeline` v0. Read existing GeoJSON + SCHEMA.md. Emit one Cesium entity: the Parthenon, using `reconstructions[0]` (Travlos 1971 or Korres, pending Pafsa).
- **W3** — Extend pipeline to all 11 structures in §2. Default reconstructions chosen and cited (Travlos 1971 for general Agora; Korres for Parthenon; Camp 2010 for Agora buildings — Pafsa confirms).
- **W4** — Click panel, source display, multi-script names rendered. **End of W4: send scholar-preview build to Papadopoulos-lead group.**
- **W5** — Confidence-toggle shader (§4) implemented end-to-end.
- **W6** — Camera modes: orbit + walk-mode ground constraint. Shareable URL encode/decode.
- **W7** — Time-slider scaffolding. Even if 480 BCE isn't populated, the slider architecture must prove the dual-snapshot design.
- **W8** — Polish. Lighting, sky, screen-capture demo video for (a) scholar email round 2, (b) first public X/Bluesky clip per Mark's 30-day plan.

---

## 10. Open questions / deferred decisions

- **Pre-modern Athenian topography.** Hand-edit the DEM to reflect free-flowing Eridanos and Ilissos, less-eroded Pnyx, differently-shaped Phaleron harbor? Probably yes. **Year 2.**
- **Sea level at 432 BCE.** ~1–2m below present depending on isostatic model. Footnote in the scene, not a terrain edit, for v0.1.
- **Texturing.** PBR base colors only in W1–W8. AI-generated textures — only under the evidence-bounded inference rule — are a Year 2 question.
- **VR export.** WebXR via Cesium works but is rough. Defer to Year 2.
- **Athena Nike temple in 432 BCE.** Under construction. Options: (a) render scaffolding, (b) render bare foundation, (c) render completed form with `epistemic_status: inferred` and a panel note. **Decision needed by W3.** Recommended: (b), with a scaffolding flourish in W8 polish if time permits.
- **Pafsa §9.11 RFC — contentious component-status assignments.** Cross-ref `proposals/v0.3/component-epistemic-status-rfc.md`. The RFC's most contentious assignment is the **Parthenon polychromy as `disputed`** — Brinkmann–Wünsche maximalists will argue the polychrome reconstruction is well-enough evidenced (pigment traces, UV-fluorescence imaging) to merit `inferred` rather than `disputed`. Runner-up: the **Erechtheion cella partition walls** — Lesk 2004 surveys five rival reconstructions, and a reviewer may insist each be materialized as a competing top-level `Reconstruction` rather than collapsed into `rival_hypotheses[]` on a single component. Both questions are deferred to W5 review with Papadopoulos-lead group.
- **Per-fragment material lookup vs. mesh-splitting (W5).** Confirmed in §4 we ship per-fragment lookup. Open question is whether Cesium's `Material` API can be coerced into reading a per-vertex `component_id` attribute through a custom `fabric` definition, or whether we need to drop to raw `Primitive` + `ShaderProgram`. Track in `docs/evidence-shader.md` once W5 starts.

---

## 11. Versioning

Same rule as SCHEMA.md: PRs against this README, dated decisions, immutable changelog at the bottom. Breaking changes to the pipeline contract bump the minor version; snapshot-config format changes bump the patch.

### Changelog

- **v0.2 — 2026-04-25** — Section-pointer fixes (SCHEMA.md §1, not §2); kind↔geometry dispatch acknowledged (SCHEMA.md §1.6); component-level epistemic_status (§9.11 RFC) integrated into the W5 shader spec; authorship promoted to required ingest field. Per-fragment material lookup committed; mesh-splitting documented as escape hatch.
- **v0.1 — 2026-04-25** — Initial architecture. Cesium stack locked. 432 BCE snapshot scoped. 8-week Track A plan committed.
