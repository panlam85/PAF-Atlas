# kind → geometry.type Dispatch Table (v0.2)

Every enum value in `feature.schema.v0.2.json` `properties.kind`, with its required geometry class and rationale.

## LINEAR → `LineString` | `MultiLineString`

| kind | note |
|---|---|
| `road` | per JonJon brief: collapse `road` to LineString always; no `road_corridor` split. |
| `street` | urban road segment. |
| `aqueduct` | hydraulic line. |
| `river` | extended watercourse. |
| `stream` | smaller watercourse. |
| `spring-channel` | channelled spring outflow (new kind). |
| `camera_path` | tour/fly-through route. |

## LINEAR or AREAL → `LineString` | `MultiLineString` | `Polygon`

| kind | note |
|---|---|
| `wall` | circuit walls close to a polygon; segmental walls remain lines. Both legal. |

## AREAL → `Polygon` | `MultiPolygon`

| kind | note |
|---|---|
| `battlefield` | e.g. `marathon-battlefield` — extent, not pin. Currently Point; needs R10 digitization or grace-list extension. |
| `confidence_zone` | confidence overlays (new kind; currently encoded as `zone`). |
| `terrain_region` | named terrain extent (new kind). |
| `terrain` | kept for backward compat with `terrain.geojson`. |
| `zone` | kept for backward compat with `terrain.geojson` `zone` layer. |
| `mining_district` | e.g. `laurion-district`. |
| `sanctuary_district` | multi-building sacred extent. |
| `quarter` | urban district. |
| `region` | Attic-9 or wider region extent. |
| `cemetery` | e.g. Kerameikos extent. |
| `landscape` | cultural landscape. |
| `quarry` | extraction area. |

## POINT (default) → `Point`

`anchor, building, gate, sanctuary, urban_centre, polis, deme, temple, theatre, odeon, gymnasium, palaistra, fortress, harbour, mine_shaft, washery, spring, horos, boundary_marker, camera_point, civic_space, altar, civic_building, fountain, hill, island, landmark, monument, mountain, ritual_object, settlement, shrine, tomb.`

## Hard calls

- **`boundary_marker` vs `horos`**: kept as Point. A `horos` is an inscribed stone (point); a line of horoi is an aggregate, not a geometry. If a boundary needs a line, use `wall` or a new `boundary_line` kind (not added now).
- **`hill`, `mountain`, `island`**: kept as Point despite having real extents, because the atlas convention pins them as summits/centroids (e.g., `akrocorinth-acropolis`, `minoa-islet`). Promoting to Polygon would force every existing entry to fail v0.2.
- **`harbour`**: kept as Point. Harbours have extent, but every current harbour (`piraeus-zea`, `piraeus-kantharos`, `piraeus-mounichia`, `pagai-port`, `nisaia-harbour`, `lechaion-harbour`, `kenchreai-harbour`) is stored as Point and is not on the UNVERIFIABLE list. Do not expand the grace list for aesthetics.
- **`battlefield`**: flagged as AREAL despite `marathon-battlefield` currently being a Point. JonJon's brief puts it in the polygon tier. Add `marathon-battlefield` to the grace list seed — R9 already caught this one at 2474 m from the Q31900 event-point; polygonizing the plain is the right fix anyway.
- **`quarry`**: AREAL (extraction areas like Pentelikon cover hundreds of hectares). `pentelikon-quarries` is currently Point; add to grace list.
