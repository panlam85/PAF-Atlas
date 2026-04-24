# Data Workflow

`data/` is the canonical source for geometry and evidence metadata.

## QGIS -> Export -> Validate -> PR

1. Open `data/qgis/periklean_athens_basemap.gpkg` in QGIS.
2. Edit the relevant layer(s) with evidence-backed geometry updates.
3. Export updated layer(s) to `data/layers/*.geojson` in EPSG:4326.
4. Confirm required properties on every feature:
   - `id`
   - `name`
   - `kind`
   - `confidence` (`high | medium | low | working`)
   - `source_ids` (non-empty unless `confidence = working`)
5. If you used new references, add them to `data/source_register.csv` with stable `source_id`.
6. Validate locally:

```bash
cd app
npm run validate-data
```

7. If needed, copy data for local preview:

```bash
cd app
npm run copy-data
npm run dev
```

8. Open PR with:
   - short summary of data changes
   - confidence/evidence rationale
   - note of any new `source_id` values

## Schemas

- `schema/feature.schema.json`: required feature contract.
- `schema/source.schema.json`: source register row schema.

## Kind → Layer dispatch table

When landing new features (Pafsa rounds), write geometry to the GeoJSON file matching the feature's `kind`. There is no runtime dispatch code — the layer assignment is determined at ingest time.

| `kind` value(s) | Target layer file |
|---|---|
| `polis`, `settlement`, `quarter`, `urban_centre`, `deme` | `settlements.geojson` |
| `harbour`, `street`, `aqueduct`, `bridge` | `infrastructure.geojson` |
| `fountain` | `infrastructure.geojson` |
| `hill`, `mountain`, `landscape`, `landmark`, `island`, `terrain` | `terrain.geojson` (accepts Point or Polygon) |
| `spring`, `river`, `stream` | `hydrology.geojson` |
| `cemetery`, `tomb` | `funerary.geojson` |
| `sanctuary_district`, `shrine`, `altar`, `ritual_object` | `sanctuaries.geojson` |
| `sanctuary`, `temple` | `sanctuaries.geojson` |
| `civic_building`, `monument`, `civic_space`, `building`, `gymnasium`, `palaistra`, `theatre`, `odeon` | `culture.geojson` |
| `road` | `roads.geojson` |
| `gate`, `wall`, `fortress` | `defense.geojson` |
| `quarry`, `mine_shaft`, `washery`, `mining_district` | `culture.geojson` |
| `battlefield` | `battlefields.geojson` |
| `region` | stubs only (Phase I; no geometry layer) |
| `anchor`, `camera_path`, `camera_point`, `horos`, `boundary_marker`, `zone` | special layers (see `copy-data.ts`) |

**R6 additions (2026-04-24):** `altar, civic_building, fountain, hill, island, landmark, landscape, monument, mountain, quarter, region, ritual_object, sanctuary_district, settlement, shrine, street, tomb` dispatched per table above. `harbor` normalised to `harbour` at ingest; do not use `harbor` in new data.

## Notes

- Do not hand-edit geometry in app source files.
- Keep superseded exports and legacy assets in `archive/`.
- `data/relations/quarantined_relations.json` holds dropped relation rows with audit trail; not FK-validated.
