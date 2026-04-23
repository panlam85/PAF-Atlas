import type { AtlasFeatureCollection, LayerKey, LayersByKey } from "./types";

const layerFiles: Record<LayerKey, string> = {
  settlements: "settlements.geojson",
  sanctuaries: "sanctuaries.geojson",
  culture: "culture.geojson",
  defense: "defense.geojson",
  infrastructure: "infrastructure.geojson",
  funerary: "funerary.geojson",
  hydrology: "hydrology.geojson",
  battlefields: "battlefields.geojson",
  roads: "roads.geojson",
  terrain: "terrain.geojson",
  confidence_zones: "confidence_zones.geojson",
  camera_path: "camera_path.geojson",
  camera_path_points_1m: "camera_path_points_1m.geojson"
};

export async function loadLayers(): Promise<LayersByKey> {
  const entries = await Promise.all(
    (Object.entries(layerFiles) as Array<[LayerKey, string]>).map(async ([layer, fileName]) => {
      const response = await fetch(`/data/${fileName}`);
      if (!response.ok) {
        throw new Error(`Failed loading ${fileName}: ${response.status}`);
      }
      const data = (await response.json()) as AtlasFeatureCollection;
      return [layer, data] as const;
    })
  );

  return Object.fromEntries(entries) as LayersByKey;
}
