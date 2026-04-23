# Periklean Athens — Spatial Reference

Canonical node list, spatial model, and scope rules for the atlas. Used by the researcher (authoring in QGIS) and the coder (feature binding and layer styling). This document is descriptive context — the authoritative geometry lives in `data/layers/*.geojson` and the authoritative citations in `data/source_register.csv`.

---

## 1. Spatial character of Classical Athens

Athens ca. 450 BCE was a **multi-nodal, terrain-following** city — not a planned grid. Key contrasts:

- **Athens**: organic, terrain-driven, mixed-use fabric. Dominated by the Acropolis as visual anchor; lower city organized around the Agora basin.
- **Piraeus**: planned Hippodamian grid, distinct urban logic. Belongs on the extended map (Long Walls corridor) but should read visually differently.

Topography matters more than planning (Piccoli 2018; Nevett 2011).

---

## 2. Core nodes (canonical coordinate list)

Coordinates are modern WGS84 lat/lon for mapping. Confidence reflects how precisely the *Periklean-era* feature can be anchored to the modern location, not the modern location itself.

| id                         | name                     | lon       | lat       | kind      | confidence | primary source_ids                         |
|----------------------------|--------------------------|-----------|-----------|-----------|------------|--------------------------------------------|
| acropolis-centre           | Acropolis                | 23.72684   | 37.97195   | anchor    | high       | rhodes-1995, topos-acropolis               |
| parthenon                  | Parthenon                | 23.7266   | 37.9715   | building  | high       | rhodes-1995                                |
| propylaia                  | Propylaia                | 23.7252   | 37.9718   | building  | high       | rhodes-1995, topos-propylaia               |
| athena-nike                | Temple of Athena Nike    | 23.7248   | 37.9713   | building  | high       | rhodes-1995                                |
| erechtheion                | Erechtheion              | 23.7262   | 37.9719   | building  | high       | rhodes-1995                                |
| agora-centre               | Agora (Altar of the 12)  | 23.7225   | 37.9755   | anchor    | high       | ascsa-agora, alexander-2006                |
| stoa-zeus-eleutherios      | Stoa of Zeus Eleutherios | 23.7222   | 37.9757   | building  | medium     | ascsa-agora                                |
| stoa-poikile               | Stoa Poikile             | 23.7227   | 37.9762   | building  | medium     | ascsa-agora                                |
| old-bouleuterion           | Old Bouleuterion         | 23.7220   | 37.9753   | building  | medium     | ascsa-agora                                |
| tholos                     | Tholos                   | 23.7219   | 37.9751   | building  | high       | ascsa-agora                                |
| heliaia                    | Heliaia                  | 23.7228   | 37.9748   | building  | low        | ascsa-agora                                |
| temple-hephaestus          | Temple of Hephaestus     | 23.7214   | 37.9757   | building  | high       | ascsa-agora                                |
| pnyx                       | Pnyx                     | 23.7200   | 37.9722   | anchor    | high       | martin-mcauliffe-2012, topos-pnyx          |
| areopagus                  | Areopagus                | 23.7235   | 37.9740   | anchor    | high       | alexander-2006                             |
| kerameikos-centre          | Kerameikos               | 23.7180   | 37.9786   | anchor    | high       | kerameikos-guide-pdf                       |
| dipylon-gate               | Dipylon Gate             | 23.7188   | 37.9781   | gate      | high       | kerameikos-guide-pdf, theocharaki-2011     |
| sacred-gate                | Sacred Gate              | 23.7183   | 37.9779   | gate      | high       | kerameikos-guide-pdf                       |
| sanctuary-dionysus         | Sanctuary of Dionysus    | 23.7278   | 37.9703   | sanctuary | high       | goette-2012                                |
| odeon-perikles             | Odeon of Pericles        | 23.7286   | 37.9706   | building  | medium     | goette-2012                                |
| eleusinion                 | Eleusinion               | 23.7244   | 37.9729   | sanctuary | medium     | goette-2012                                |
| academy                    | Academy (extra-urban NW) | 23.7106   | 37.9916   | anchor    | medium     | goette-2012                                |
| lyceum                     | Lyceum (extra-urban E)   | 23.7430   | 37.9750   | anchor    | low        | goette-2012                                |

> **Reconciliation note**: the current `data/layers/anchors.geojson` has Acropolis at `23.72684, 37.97195` (essentially Parthenon) and Agora references near 37.974. The table above follows Theocharaki & Costaki (2022) and ASCSA conventions. Before editing, compare and decide: re-anchor to these or keep current. Either way, document the choice in the `notes` field.

---

## 3. Primary routes

| id                      | name                           | kind | confidence | notes                                                        |
|-------------------------|--------------------------------|------|------------|--------------------------------------------------------------|
| panathenaic-way         | Panathenaic Way                | road | high       | Dipylon Gate → Agora diagonal → Propylaia. **Primary spine.**|
| sacred-way              | Sacred Way (to Eleusis)        | road | high       | exits Sacred Gate NW                                         |
| road-to-piraeus         | Road to Piraeus                | road | medium     | exits Peiraic Gate SW, parallels Long Walls                  |
| road-to-academy         | Road to Academy                | road | medium     | exits Dipylon Gate NW                                        |

---

## 4. Boundaries

| id                      | name                           | kind | confidence | notes                                                        |
|-------------------------|--------------------------------|------|------------|--------------------------------------------------------------|
| themistoklean-wall      | Themistoklean city wall        | wall | medium     | irregular circuit, terrain-following (Theocharaki 2011)      |
| long-walls-corridor     | Long Walls corridor            | wall | medium     | two parallel walls, ~6 km to Piraeus                         |
| dipylon-gate            | Dipylon Gate                   | gate | high       | main NW gate                                                 |
| sacred-gate             | Sacred Gate                    | gate | high       | NW, to Eleusis                                               |
| acharnian-gate          | Acharnian Gate                 | gate | medium     | N                                                            |
| peiraic-gate            | Peiraic Gate                   | gate | medium     | SW, toward port                                              |

---

## 5. Districts (for `confidence_zones.geojson` categorical fill)

| zone_kind   | description                                                  |
|-------------|--------------------------------------------------------------|
| civic       | Agora basin + adjacent administrative buildings              |
| sacred      | Acropolis + south/north slopes, Eleusinion, sanctuaries      |
| residential | diffuse zones north and west of Acropolis, mixed-use         |
| funerary    | Kerameikos, extra-urban cemeteries                           |
| assembly    | Pnyx, Areopagus                                              |
| extra-urban | Academy, Lyceum, road corridors beyond the wall              |

---

## 6. 5-layer conceptual model (maps to our GeoJSON layers)

| Conceptual layer  | Physical layer (`data/layers/`)       |
|-------------------|---------------------------------------|
| Terrain           | `terrain.geojson`                     |
| Core nodes        | `anchors.geojson`                     |
| Routes            | `roads.geojson` + `hydrology.geojson` |
| Boundaries        | `walls.geojson`                       |
| Districts         | `confidence_zones.geojson`            |

The camera path (`camera_path.geojson`) cross-cuts all layers and drives the guided tour.

---

## 7. Scope

**In scope for Fork A atlas (Periklean, 5th c. BCE):**
- Acropolis / Agora / Kerameikos / Pnyx / Areopagus core
- Themistoklean wall and major gates
- Primary routes (Panathenaic Way, Sacred Way)
- Named sanctuaries with firm anchoring

**Deferred (mark with `period` ≠ `"Periklean_5C_BCE"` or exclude):**
- Piraeus grid + Long Walls full corridor (extended map, Phase 2)
- Hellenistic / Roman additions
- House-by-house residential reconstruction

---

## 8. Citation hygiene

Every feature in `data/layers/` must reference at least one `source_id` from `data/source_register.csv`. New sources added to the register MUST include a resolvable URL. When a feature is reconstructed (confidence `medium` or `low`), cite both the primary archaeological source AND the interpretive synthesis (e.g. Theocharaki 2011 for wall course + Piccoli 2018 for method).
