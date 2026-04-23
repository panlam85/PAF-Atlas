# Changelog

## 2026-04-23

- chore(data): normalize `data/source_register.csv` to stable `source_id` schema.
- chore(data): add `data/scripts/normalize-features.mjs` and rewrite all `data/layers/*.geojson` to include required `id`, `name`, `kind`, `confidence`, and `source_ids`.
- feat(schema): add `data/schema/feature.schema.json` and `data/schema/source.schema.json`.
- feat(app): add MapLibre atlas scaffold with thematic layers, citations panel, confidence legend, and guided-tour controls.
- chore(app): add build-time `copy-data` + schema validation scripts and wire into prebuild.
- feat(a11y): add map skip-link, keyboard-friendly control labels, focus treatments, and selected/highlighted anchor overlays.
- chore(deploy): add static cache headers and Netlify deploy defaults.
