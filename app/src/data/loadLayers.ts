import type { AtlasFeature, AtlasFeatureCollection, LayerKey, LayersByKey } from "./types";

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
  camera_path: "camera_path.geojson"
};

const EMPTY_COLLECTION: AtlasFeatureCollection = { type: "FeatureCollection", features: [] };

export async function loadLayers(signal?: AbortSignal): Promise<LayersByKey> {
  const results = await Promise.allSettled(
    (Object.entries(layerFiles) as Array<[LayerKey, string]>).map(async ([layer, fileName]) => {
      const response = await fetch(`/data/${fileName}`, { signal });
      if (!response.ok) {
        throw new Error(`Failed loading ${fileName}: ${response.status}`);
      }
      const data = (await response.json()) as AtlasFeatureCollection;
      return [layer, data] as const;
    })
  );

  const entries: Array<[LayerKey, AtlasFeatureCollection]> = results.map((result, i) => {
    const layer = (Object.keys(layerFiles) as LayerKey[])[i];
    if (result.status === "fulfilled") {
      return result.value;
    }
    // Log a warning but degrade gracefully — don't let one 404 kill all layers.
    console.warn(`[loadLayers] Layer "${layer}" failed to load:`, result.reason);
    return [layer, EMPTY_COLLECTION];
  });

  const layersByKey = Object.fromEntries(entries) as LayersByKey;

  return layersByKey;
}

/**
 * Build a Map<featureId, layerKey> index across all loaded layers.
 * Used by App.tsx to resolve the correct target_layer for canonical features
 * when they do not carry a target_layer property themselves.
 */
export function buildFeatureLayerIndex(layers: LayersByKey): Map<string, string> {
  const index = new Map<string, string>();
  for (const [layerKey, collection] of Object.entries(layers) as Array<[LayerKey, AtlasFeatureCollection]>) {
    for (const feature of collection.features) {
      const id = feature.properties?.id;
      if (id) {
        index.set(String(id), layerKey);
      }
    }
  }
  return index;
}

/**
 * Low-priority fetch for the camera tour path points (899 KB).
 * Called after the map is interactive so it does not block TTI.
 * Returns the points sorted by step_m ascending.
 */
export async function loadTourPoints(signal?: AbortSignal): Promise<AtlasFeature[]> {
  const response = await fetch("/data/camera_path_points_1m.geojson", { signal });
  if (!response.ok) {
    if (response.status === 404) return [];
    throw new Error(`Failed loading camera_path_points_1m.geojson: ${response.status}`);
  }
  const data = (await response.json()) as AtlasFeatureCollection;
  return [...data.features]
    .filter((f): f is AtlasFeature => f.geometry.type === "Point")
    .sort(
      (a, b) =>
        Number(a.properties.step_m ?? Number.POSITIVE_INFINITY) -
        Number(b.properties.step_m ?? Number.POSITIVE_INFINITY)
    );
}
