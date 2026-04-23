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

## Notes

- Do not hand-edit geometry in app source files.
- Keep superseded exports and legacy assets in `archive/`.
