# Periklean Athens GIS Basemap

This package is a reusable **working GIS basemap** for image continuity and reconstruction work focused on **Periklean Athens (~5th century BCE)**, especially the **Kerameikos–Eridanos–Agora–Acropolis approach**.

## Included files
- `periklean_athens_basemap.gpkg` — main multi-layer GIS package in **EPSG:32634**
- `*_geojson` — per-layer exports in **EPSG:4326**
- `camera_path_points_1m.csv` — generated one-meter camera steps
- `source_register.csv` — source log
- `data_dictionary.csv` — layer definitions
- `metadata.json` — package metadata
- `periklean_athens_basemap_preview.png` — quick visual overview

## Design rules
- **Acropolis** remains the dominant high point.
- **Eridanos** is treated as a **small stream/valley feature**, not a broad river.
- **Walls** are kept as a **schematic archaeological working line** unless trench-level evidence is imported later.
- **Camera path** is metric and reproducible.

## Limits
This package is **not** a definitive parcel-by-parcel reconstruction of Athens ca. 450 BCE.
It is an evidence-based working basemap with explicit confidence coding.

## Recommended workflow
1. Open the GeoPackage in QGIS.
2. Keep `camera_path_points_1m` as the master sequence.
3. For each image frame, lock:
   - step_m
   - heading_deg
   - camera_height_m
   - lens_mm
4. Add later layers only if they are anchored to this basemap.

## Package stats
- Camera path length: ~890.0 m
- Camera points generated: 891
