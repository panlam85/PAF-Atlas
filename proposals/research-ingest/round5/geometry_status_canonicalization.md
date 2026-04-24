# R5.2 — geometry_status canonicalization

Baseline canonical 9 (Ruling 3): `gazetteer_point, hydrology_line, island_polygon, missing, needs_archaeological_crosscheck, point_anchor, polygon_needed, relation_only, route_corridor`.

Pack values in relations.json: 61 distinct.

| pack_status | n | canonical | confidence | note |
|---|---:|---|---|---|
| `missing` | 52 | `missing` | high | already canonical |
| `route_corridor_needed` | 7 | `route_corridor` | high | same concept — "needed" suffix dropped |
| `island_polygon` | 5 | `island_polygon` | high | already canonical |
| `known_archaeological_site` | 5 | `polygon_needed` | high | known site but geometry not yet drawn |
| `northwest_slope_cave_zone` | 3 | `polygon_needed` | high | cave zone |
| `acropolis_plateau_known_zone` | 2 | `polygon_needed` | high | known plateau zone |
| `hydrology_missing` | 2 | `hydrology_line` | high | hydrology but unmapped |
| `known_agora_feature` | 2 | `point_anchor` | high | feature inside known Agora polygon |
| `known_site_polygon` | 2 | `polygon_needed` | high | same |
| `known_visible_feature_point` | 2 | `point_anchor` | high | visible feature = point anchor |
| `landscape_feature_needed` | 2 | `polygon_needed` | high | landscape = polygon |
| `mining_region_polygon_needed` | 2 | `polygon_needed` | high | mining zone |
| `needs_archaeological_crosscheck` | 2 | `needs_archaeological_crosscheck` | high | already canonical |
| `north_slope_zone_needed` | 2 | `polygon_needed` | high | zone on acropolis north slope |
| `site_internal_feature_needed` | 2 | `polygon_needed` | medium | sub-feature inside known site |
| `cluster_missing` | 1 | `missing` | high | cluster — split needed in R5.3 |
| `event_zone` | 1 | `polygon_needed` | medium | event-zone polygon (battlefield, etc.) |
| `gazetteer_point` | 1 | `gazetteer_point` | high | already canonical |
| `gazetteer_point_or_modern_mountain_polygon` | 1 | `gazetteer_point` | medium | prefer gazetteer point for mountain |
| `gazetteer_point_or_sanctuary_polygon` | 1 | `gazetteer_point` | medium | prefer gazetteer point |
| `gazetteer_point_or_site_zone` | 1 | `gazetteer_point` | medium | prefer gazetteer point |
| `hydrology_line_needed` | 1 | `hydrology_line` | high | hydrology |
| `hydrology_line_or_points_needed` | 1 | `hydrology_line` | high | hydrology |
| `hydrology_source_needed` | 1 | `hydrology_line` | high | hydrology source point/line |
| `known_archaeological_site_or_needs_plan` | 1 | `needs_archaeological_crosscheck` | high |  |
| `known_archaeological_zone` | 1 | `polygon_needed` | high | known zone |
| `known_monument_point_or_polygon` | 1 | `point_anchor` | medium | prefer point for monument |
| `known_or_check_archaeological_plan` | 1 | `needs_archaeological_crosscheck` | high | requires excavation-plan consultation |
| `known_or_check_archaeological_site` | 1 | `needs_archaeological_crosscheck` | high | same |
| `known_or_needs_crosscheck` | 1 | `needs_archaeological_crosscheck` | high |  |
| `known_port_zone` | 1 | `polygon_needed` | high | port zone |
| `known_ruins_polygon` | 1 | `polygon_needed` | high | ruins polygon |
| `known_site_point_or_polygon` | 1 | `point_anchor` | medium | prefer point first |
| `known_site_points_or_polygons` | 1 | `polygon_needed` | medium | multiple features at site |
| `known_site_polygon_or_internal_missing` | 1 | `polygon_needed` | medium | main polygon known, inner feature missing |
| `known_topographic_zone` | 1 | `polygon_needed` | high | topographic zone |
| `known_topographic_zone_needed` | 1 | `polygon_needed` | high | topographic zone |
| `known_tumulus_zone` | 1 | `polygon_needed` | high | tumulus polygon |
| `known_visible_feature_or_identification_uncertain` | 1 | `needs_archaeological_crosscheck` | high | identification uncertain |
| `missing_or_agora_identification_needed` | 1 | `needs_archaeological_crosscheck` | high | Agora ID uncertain |
| `missing_or_archaeological_check` | 1 | `needs_archaeological_crosscheck` | high |  |
| `missing_or_mythic_toponym` | 1 | `missing` | high | mythic → flag |
| `missing_or_site_zone` | 1 | `missing` | medium | defaulted to missing (site zone uncertain) |
| `mountain_polygon` | 1 | `polygon_needed` | high | mountain polygon |
| `mythic_location` | 1 | `missing` | high | mythic — flag to narrative_entities.json |
| `needs_localization` | 1 | `missing` | high | unlocalized |
| `needs_quarry_geometry` | 1 | `polygon_needed` | high | quarry polygon needed |
| `olympieion_zone` | 1 | `polygon_needed` | high | Olympieion precinct zone |
| `olympieion_zone_or_known_site_needed` | 1 | `polygon_needed` | high | Olympieion precinct zone |
| `plain_polygon_needed` | 1 | `polygon_needed` | high | plain polygon |
| `possibly_pompeion_crosscheck` | 1 | `needs_archaeological_crosscheck` | high | identification uncertain (Pompeion) |
| `promontory_point_or_polygon` | 1 | `point_anchor` | high | promontory point |
| `region_polygon` | 1 | `polygon_needed` | high | region polygon |
| `route_corridor_known_but_graves_need_mapping` | 1 | `route_corridor` | high | route OK; grave features = separate R5.3 stubs |
| `sanctuary_polygon_needed` | 1 | `polygon_needed` | high | sanctuary polygon |
| `site_internal_features_needed` | 1 | `polygon_needed` | medium | same (plural) |
| `site_polygon_or_gazetteer` | 1 | `gazetteer_point` | medium | prefer gazetteer point |
| `site_polygon_plus_sanctuary_polygon` | 1 | `polygon_needed` | medium | nested polygons — split on digitization |
| `territory_polygon_needed` | 1 | `polygon_needed` | high | territory polygon |
| `uncertain_or_identification_needed` | 1 | `needs_archaeological_crosscheck` | high |  |
| `zone_needed` | 1 | `polygon_needed` | high | generic zone |

## Scholarly calls

- **`known_archaeological_site` → `polygon_needed`** rather than `point_anchor`: a "known site" is a polygonal footprint (Agora, Brauron, Eleusis), not a single pin. Digitizer will later decide point-vs-polygon representation.
- **`gazetteer_point_or_*` hybrids → `gazetteer_point`**: the pack-author left both options; for an atlas at regional scale, gazetteer points ship first; polygon upgrades later.
- **`mythic_location`, `missing_or_mythic_toponym` → `missing`** and flag these relations for re-classification into `narrative_entities.json` (R5.5).
- **`cluster_missing`, `route_corridor_known_but_graves_need_mapping`**: these are markers that a single relation row is doing work that should be N relation rows after entity-split (see R5.3 compound-ID category).
- **`possibly_pompeion_crosscheck`, `missing_or_agora_identification_needed`, `uncertain_or_identification_needed`** all collapse to `needs_archaeological_crosscheck`. This loses the specific identification hypothesis (Pompeion); preserve in `implementation_note`.
