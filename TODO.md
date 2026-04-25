# TODO

Current atlas state: **990 features, 168 relations, 13 cultic, 173 stubs, 50 narrative entities, 298 sources, 54 quarantined.** Attica complete + first-ring Greek mainland (Megaris, Boeotia, Corinthia, Euboea). 8 FK warnings remaining. Editor ships with full power tools.

---

## 🙋 Things only you can do (human-only)

These cannot be agent-delegated. They block specific downstream work.

### 1. QGIS wall-vertex precision session (~45 min)
**Blocks:** anchor-grade geometry for 5 named wall vertices + 1 large error correction.

- Install QGIS 3.34+ if not present
- Open new project, CRS = EPSG:4326
- Load `/tmp/fig1_wgs84.tif` (warped Theocharaki 2011 Fig 1, already on disk)
- Load `data/layers/defense.geojson` on top, apply ~40% raster transparency
- Hover-pick real wall coordinates for:
  - `v06` (currently off attested line)
  - `v07` (~700m W drift — single biggest error in atlas)
  - `v12` (approximate interpolation)
  - `v14` (approximate interpolation)
  - `gate-itonian` (point placement questionable)
- Write revised coords to `proposals/r9/wall_vertex_revisions_qgis.json` in same shape as Pafsa's R8 output
- Hand to Jacobs to land in a single commit

### 2. GitHub App registration ✅ DONE 2026-04-25
**Was blocking:** Editor Phase 3 (auth + in-app PR creation).

- App is registered. Panagiotis to confirm path of `.pem` private key + client ID before Jacobs can wire up Editor Phase 3.

### 3. NTUA / library request for Theocharaki 2007 PhD (optional, research-scope)
**Blocks:** machine-readable coord table for the full Themistoklean circuit (not just Fig 1 coverage).

- Theocharaki's 2007 NTUA doctoral thesis contains the full HTRS87 coordinate database. Not publicly archived; needs a NTUA library request or order through Acropolis Publications.
- Alternative: live with street-address geocoding via OSM Nominatim (~100 m precision; Pafsa attempted in R6).

### 4. Review + decide on scope expansion cadence
**Blocks:** Pafsa R8+ research sprints for Phase II–VI world expansion.

- `.claude/designs/world-expansion-plan-2026-04-24.md` has 6 phases mapped (Greek mainland → Peloponnese → Aegean → Magna Graecia → Alexander's east)
- Decide: bundled sprints (Phase II–III together) or one-region-at-a-time
- Flag any regions to reorder or drop (e.g. skip Thrakia/Epirus if out of scope)
- Pafsa R9+ assignments depend on this

### 5. Decide on deployment + hosting
**Blocks:** public access to the atlas.

- Atlas is static Vite build. Target: Cloudflare Pages / Netlify / GitHub Pages?
- Custom domain?
- CI: automated build on push to main?

---

## 🤖 Agent-delegable — ready to queue

These only need "go" from you.

### Research (Pafsa)

- **R9: Fix the 5 deferred wall vertices via on-screen raster inspection.** Pafsa has Read-tool image display now; can propose ±40m revisions without full QGIS. Less precise than your session but better than current VERIFICATION_PENDING.
- **R9: Wikidata + Pleiades verification of 30 R7 features.** Pafsa shipped candidate IDs; needs live-URL verification per R2 discipline. Filter out hallucinated or stale IDs.
- **R10: Pafsa Greek mainland Phase II — complete catalog.** R7 shipped 30; Phase II completion needs another ~40 across Megaris/Boeotia/Corinthia/Euboea.
- **R11: Pafsa Phase III — Peloponnese interior.** Argolis (Argos, Mycenae, Tiryns, Epidauros, Nemea), Lakonia (Sparta), Messenia, Arkadia, Elis (Olympia), Achaia, Phokis (Delphi).
- **R8 carryover: NE sector wall (v18, v19, gate-acharnian).** Not in Theocharaki Fig 1. Pafsa to propose geocoding from Appendix 2 street addresses via OSM Nominatim.

### Architecture (JonJon)

- **In-app editor Phase 3 spec.** Blocked on task #2 above (GitHub App credentials).
- **Hellenistic aperture ruling** for Phase IV world expansion. JonJon's plan currently says "open Hellenistic at Phase IV" as a user-taste flag — confirm or override.
- **Atlas public-view design.** What does the non-editor reader see? Landing page? Guided tours through the camera path? Regional filters?

### Implementation (Jacobs)

- **Editor Phase 6 polish** (deferred from Phase 5): segment-vs-vertex snap indicator differentiation, per-vertex revert in DraftsPanel, `drawing-add-part-btn` CSS, MultiPoint render test, client-side min-vertex guard.
- **Bundle optimization.** `maplibre-OUCoSHhL.js` is 803 kB, `pdf.worker` 2.2 MB. Lazy-load pdf.worker only when reference panel opens. Code-split maplibre.
- **Atlas landing page.** Static welcome + feature-count stats + tour launcher.
- **Mobile layout pass.** Editor on mobile is currently unusable (form drawer covers whole viewport). Phase-6 candidate.

### Code quality / debt

- **6 unresolved relation FK warnings** (marathon-to-oropus-coastal-road, attica-generally, public-war-graves, tripods-road, tripod-temples, +1). All pre-stub-expansion debt. Either promote to stubs or drop to `_drops.json`.
- **pre-existing `src/edit/` typecheck cleanliness confirmed** but `known_for` drop on `hymettus` awaits a hymettus stub (Pafsa R9 candidate).
- **Editor `_draft_id`/`target_layer` stripping in ingest-drafts.mjs** — only handles known draft kinds; add a defensive drop for unknown metadata fields when schema evolves.

---

## 📊 Data gaps (for Pafsa R9+)

Ordered by scholarly impact.

1. **Wall coverage N sector** — v18, v19, gate-acharnian — needs source outside Theocharaki 2011
2. **Pleiades/Wikidata ID verification** on all 30 R7 features (ship candidates, need live-URL confirmation)
3. **Greek testimonia verbatim verification** — still unverified across 40+ primary-source citations; PerseusDL GitHub TEI mirror works now, needs a pass
4. **DOI verification on 9+ R4 modern references** that Pafsa flagged "verify before commit"
5. **Hymettus stub** — missing, blocks `known_for` relation that was dropped
6. **Attica road network** — only 4 roads authored; attested primary routes (Sacred Way, Panathenaic Way, to-Marathon, to-Sounion) need polyline geometry
7. **5C BCE wells + fountains** — Nine Spouts / Enneakrounos, Klepsydra, etc. — attested, unlocated in atlas
8. **Demes** — 139 classical demes; we have ~4 (Thorikos, Piraeus, Eleusis, Brauron as demes). Target: 30+ major identified demes in Pafsa R10

---

## 🧭 Scope roadmap (world expansion)

From `.claude/designs/world-expansion-plan-2026-04-24.md`:

| Phase | Status | Scope |
|---|---|---|
| I | ✅ shipped | Attica + first-ring regions stubbed (Megaris, Boeotia, Corinthia, Euboea: 4 regions, 30 anchors) |
| II | 🔜 ready | First-ring completion (~40 more anchors) |
| III | queued | Peloponnese interior + Phokis (Delphi) + Euboea completion |
| IV | deferred | Aegean + Ionia + Macedon + Thessaly (+ Hellenistic aperture opens) |
| V | deferred | Magna Graecia + Black Sea + Kyrene |
| VI | deferred | Alexander's east + Diadochoi |

Deferred (no roadmap slot yet): Thrakia, Aitolia, Akarnania, Epirus, Karia, Lykia, Kypros, Dodekanisa, Krimea, India.

---

## 🟢 Shipped, audit trail

- Attica atlas complete (Periklean 5C BCE)
- 8 thematic map layers (settlements, sanctuaries, defense, infrastructure, funerary, hydrology, battlefields, culture) + terrain + confidence_zones + camera_path
- Themistoklean wall circuit 24 vertices + 10 canonical gates (v17 now ANCHOR-grade per Theocharaki 2011 georef)
- 199 → 168 relations + 13 cultic across 29-predicate canonical enum, 54 quarantined
- 50 narrative entities (deities, events, mythic sites)
- 298 sources (139 modern + 116 R7 primary + 34 R7 supplemental + 9 Pafsa-verified DOIs)
- Full in-app editor: add / move / propose-delete / draw-line / draw-polygon / edit-geometry / relations / multi-part / snapping / PDF reference panel / raster overlay (4-corner + 2-point affine) / draft export / ingest script
- JSON Schema validators (feature, stub, relation, cultic_relation, narrative_entity, source)
- Pafsa's 4-level confidence taxonomy + JonJon's 4-level confidence ramp (dual-axis)
- Evidence tab in feature panel + "mentioned-but-unlocated" sidebar
- FOCUS_PRESETS: Attica, Athens core, Piraeus, Laurion, Marathon, Greek mainland, Aegean
