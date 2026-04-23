# Periklean Athens Working Map Package

This package is a reusable base map for scene-building in Classical Athens, focused on the **Acropolis / Agora / Kerameikos / Pnyx** zone.

## What is inside
- `athens_periklean_working_map.svg` — editable vector map
- `athens_periklean_working_map.png` — rendered preview
- `athens_periklean_working_map.geojson` — GIS-friendly features
- `athens_periklean_anchor_points.csv` — key anchor points
- `source_notes.md` — source and confidence notes

## Method
This is **not** a fantasy illustration. It is a layered working map built from:
1. high-confidence archaeological anchor points,
2. published site plans for the Agora and Kerameikos,
3. published reconstruction of the city-wall course,
4. conservative schematic reconstruction where the evidence is less exact.

## Confidence model
- **High**: directly anchored to published coordinates or named archaeological locations.
- **Medium**: reconstructed from site plans or clearly described relationships.
- **Low / working**: generalized lines intended for scene continuity, not trench-level precision.

## Use rules
Use this package for:
- positioning a camera path,
- keeping Acropolis / Agora / Kerameikos geometry stable,
- placing the Eridanos realistically as a small stream in the NW zone,
- keeping the Sacred Way / Dipylon / Acropolis approach coherent.

Do **not** use it as:
- a cadastral or legal survey,
- a building-by-building definitive reconstruction of all 5th c. Athens,
- proof of exact house lines or exact wall trenches at every meter.

## Suggested visual corrections for future renders
- Houses: mudbrick + rough plaster, not pristine white modern island architecture.
- Streets: narrower, less regular, dustier.
- Eridanos: much smaller than a picturesque river; stream/torrent behavior.
- Density: tighter urban fabric around Agora/Kerameikos approaches.
