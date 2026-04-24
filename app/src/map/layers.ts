import type { FeatureCollection } from "geojson";
import type { Map } from "maplibre-gl";
import type { LayerVisibility, LayersByKey, ThematicLayerKey } from "../data/types";

export const confidenceOpacity: unknown[] = [
  "match",
  ["get", "confidence"],
  "high",
  1.0,
  "medium",
  0.6,
  "low",
  0.3,
  "working",
  0.3,
  0.5
];

const confidenceZoneColor: unknown[] = [
  "match",
  ["get", "kind"],
  "zone-high",
  "#3d7b3f",
  "zone-medium",
  "#c08d45",
  "zone-low",
  "#a85c44",
  "#d6925a"
];

type LayerConfig = {
  key: ThematicLayerKey | "roads" | "camera_path";
  sourceId: string;
  layerId: string;
  type: "line" | "fill" | "circle";
  paint: Record<string, unknown>;
};

const layerConfigs: LayerConfig[] = [
  {
    key: "terrain",
    sourceId: "terrain",
    layerId: "terrain-fill",
    type: "fill",
    paint: {
      "fill-color": "#e8e2d3",
      "fill-opacity": confidenceOpacity
    }
  },
  {
    key: "confidence_zones",
    sourceId: "confidence_zones",
    layerId: "confidence-zones-fill",
    type: "fill",
    paint: {
      "fill-color": confidenceZoneColor,
      "fill-opacity": 0.2
    }
  },
  {
    key: "hydrology",
    sourceId: "hydrology",
    layerId: "hydrology-line",
    type: "line",
    paint: {
      "line-color": "#4a7fb0",
      "line-width": 2,
      "line-opacity": confidenceOpacity
    }
  },
  {
    key: "roads",
    sourceId: "roads",
    layerId: "roads-line",
    type: "line",
    paint: {
      "line-color": "#b08a5a",
      "line-width": 2,
      "line-opacity": confidenceOpacity
    }
  },
  {
    key: "defense",
    sourceId: "defense",
    layerId: "defense-line",
    type: "line",
    paint: {
      "line-color": "#6b4423",
      "line-width": 3,
      "line-opacity": confidenceOpacity,
      "line-dasharray": ["match", ["get", "confidence"], "high", [1, 0], [2, 2]]
    }
  },
  {
    key: "funerary",
    sourceId: "funerary",
    layerId: "funerary-circle",
    type: "circle",
    paint: {
      "circle-color": "#7a5c8a",
      "circle-radius": 6,
      "circle-opacity": confidenceOpacity,
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 1.5
    }
  },
  {
    key: "infrastructure",
    sourceId: "infrastructure",
    layerId: "infrastructure-circle",
    type: "circle",
    paint: {
      "circle-color": "#8a7a3a",
      "circle-radius": 6,
      "circle-opacity": confidenceOpacity,
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 1.5
    }
  },
  {
    key: "culture",
    sourceId: "culture",
    layerId: "culture-circle",
    type: "circle",
    paint: {
      "circle-color": "#b8860b",
      "circle-radius": 6,
      "circle-opacity": confidenceOpacity,
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 1.5
    }
  },
  {
    key: "battlefields",
    sourceId: "battlefields",
    layerId: "battlefields-fill",
    type: "fill",
    paint: {
      "fill-color": "#c04040",
      "fill-opacity": 0.25
    }
  },
  {
    key: "camera_path",
    sourceId: "camera_path",
    layerId: "camera-path-line",
    type: "line",
    paint: {
      "line-color": "#2f7a3f",
      "line-width": 1.5,
      "line-opacity": 0.8,
      "line-dasharray": [2, 2]
    }
  }
];

// Clustered sources: settlements and sanctuaries get cluster: true
const clusteredSources: ReadonlySet<string> = new Set(["settlements", "sanctuaries"]);

// Layer IDs for clustered unclustered points
const SETTLEMENTS_LAYER = "settlements-circle";
const SETTLEMENTS_CLUSTER_LAYER = "settlements-cluster-circle";
const SETTLEMENTS_CLUSTER_COUNT_LAYER = "settlements-cluster-count";
const SANCTUARIES_LAYER = "sanctuaries-circle";
const SANCTUARIES_CLUSTER_LAYER = "sanctuaries-cluster-circle";
const SANCTUARIES_CLUSTER_COUNT_LAYER = "sanctuaries-cluster-count";

// Draft layer IDs (add-point drafts rendered as magenta dashed circles)
export const DRAFTS_LAYER = "drafts-circle";
const DRAFTS_SOURCE = "drafts";

export const interactiveLayerIds = [
  SETTLEMENTS_LAYER,
  SANCTUARIES_LAYER,
  "culture-circle",
  "defense-line",
  "funerary-circle",
  "infrastructure-circle",
  "hydrology-line",
  "roads-line",
  "terrain-fill",
  "confidence-zones-fill",
  DRAFTS_LAYER
];

export const selectedFeatureLayerId = "selected-feature-outline";
export const highlightedAnchorLayerId = "highlighted-anchor-circle";

function upsertSource(map: Map, sourceId: string, data: FeatureCollection, clustered = false) {
  const existing = map.getSource(sourceId);
  if (existing && "setData" in (existing as object)) {
    (existing as unknown as { setData: (input: FeatureCollection) => void }).setData(data);
    return;
  }

  if (clustered) {
    map.addSource(sourceId, {
      type: "geojson",
      data,
      cluster: true,
      clusterRadius: 40,
      clusterMaxZoom: 12
    });
  } else {
    map.addSource(sourceId, {
      type: "geojson",
      data
    });
  }
}

function addLayerIfMissing(map: Map, config: LayerConfig) {
  if (map.getLayer(config.layerId)) {
    return;
  }
  map.addLayer({
    id: config.layerId,
    source: config.sourceId,
    type: config.type,
    paint: config.paint
  } as never);
}

function ensureSettlementsLayers(map: Map) {
  // Unclustered points
  if (!map.getLayer(SETTLEMENTS_LAYER)) {
    map.addLayer({
      id: SETTLEMENTS_LAYER,
      source: "settlements",
      type: "circle",
      filter: ["!", ["has", "point_count"]],
      paint: {
        "circle-color": "#a8322c",
        "circle-radius": 6,
        "circle-opacity": confidenceOpacity,
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 1.5
      }
    } as never);
  }

  // Cluster circles
  if (!map.getLayer(SETTLEMENTS_CLUSTER_LAYER)) {
    map.addLayer({
      id: SETTLEMENTS_CLUSTER_LAYER,
      source: "settlements",
      type: "circle",
      filter: ["has", "point_count"],
      paint: {
        "circle-color": "#a8322c",
        "circle-radius": ["step", ["get", "point_count"], 15, 10, 20, 30, 25],
        "circle-opacity": 0.8,
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 2
      }
    } as never);
  }

  // Cluster count labels
  if (!map.getLayer(SETTLEMENTS_CLUSTER_COUNT_LAYER)) {
    map.addLayer({
      id: SETTLEMENTS_CLUSTER_COUNT_LAYER,
      source: "settlements",
      type: "symbol",
      filter: ["has", "point_count"],
      layout: {
        "text-field": "{point_count_abbreviated}",
        "text-size": 12,
        "text-font": ["Open Sans Bold", "Arial Unicode MS Bold"]
      },
      paint: {
        "text-color": "#ffffff"
      }
    } as never);
  }
}

function ensureSanctuariesLayers(map: Map) {
  // Unclustered points
  if (!map.getLayer(SANCTUARIES_LAYER)) {
    map.addLayer({
      id: SANCTUARIES_LAYER,
      source: "sanctuaries",
      type: "circle",
      filter: ["!", ["has", "point_count"]],
      paint: {
        "circle-color": "#d4a843",
        "circle-radius": 7,
        "circle-opacity": confidenceOpacity,
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 1.5
      }
    } as never);
  }

  // Cluster circles
  if (!map.getLayer(SANCTUARIES_CLUSTER_LAYER)) {
    map.addLayer({
      id: SANCTUARIES_CLUSTER_LAYER,
      source: "sanctuaries",
      type: "circle",
      filter: ["has", "point_count"],
      paint: {
        "circle-color": "#d4a843",
        "circle-radius": ["step", ["get", "point_count"], 15, 10, 20, 30, 25],
        "circle-opacity": 0.8,
        "circle-stroke-color": "#ffffff",
        "circle-stroke-width": 2
      }
    } as never);
  }

  // Cluster count labels
  if (!map.getLayer(SANCTUARIES_CLUSTER_COUNT_LAYER)) {
    map.addLayer({
      id: SANCTUARIES_CLUSTER_COUNT_LAYER,
      source: "sanctuaries",
      type: "symbol",
      filter: ["has", "point_count"],
      layout: {
        "text-field": "{point_count_abbreviated}",
        "text-size": 12,
        "text-font": ["Open Sans Bold", "Arial Unicode MS Bold"]
      },
      paint: {
        "text-color": "#ffffff"
      }
    } as never);
  }
}

export function ensureDraftsLayer(map: Map, data: FeatureCollection) {
  upsertSource(map, DRAFTS_SOURCE, data);
  if (!map.getLayer(DRAFTS_LAYER)) {
    map.addLayer({
      id: DRAFTS_LAYER,
      source: DRAFTS_SOURCE,
      type: "circle",
      paint: {
        "circle-color": "rgba(0,0,0,0)",
        "circle-radius": 10,
        "circle-stroke-color": "#d9534f",
        "circle-stroke-width": 2,
        // Dashed appearance via stroke-dasharray not available in MapLibre circle layers;
        // we achieve the "dashed ring" look with a semi-transparent fill and thick stroke.
        "circle-stroke-opacity": 0.9,
        "circle-opacity": 0.15
      }
    } as never);
  }
}

function ensureHighlightLayers(map: Map) {
  if (!map.getLayer(selectedFeatureLayerId)) {
    map.addLayer(
      {
        id: selectedFeatureLayerId,
        source: "settlements",
        type: "circle",
        paint: {
          "circle-radius": 10,
          "circle-color": "rgba(0,0,0,0)",
          "circle-stroke-color": "#ffe8a3",
          "circle-stroke-width": 3
        },
        filter: ["==", ["get", "id"], ""]
      } as never,
      SETTLEMENTS_LAYER
    );
  }

  if (!map.getLayer(highlightedAnchorLayerId)) {
    map.addLayer(
      {
        id: highlightedAnchorLayerId,
        source: "settlements",
        type: "circle",
        paint: {
          "circle-radius": 8,
          "circle-color": "#ffe8a3",
          "circle-stroke-color": "#684114",
          "circle-stroke-width": 2
        },
        filter: ["==", ["get", "id"], ""]
      } as never
    );
  }
}

export function syncSourcesAndLayers(map: Map, layers: LayersByKey, visibility: LayerVisibility) {
  // Clustered sources
  upsertSource(map, "settlements", layers.settlements, true);
  upsertSource(map, "sanctuaries", layers.sanctuaries, true);

  // Non-clustered thematic sources
  upsertSource(map, "culture", layers.culture);
  upsertSource(map, "defense", layers.defense);
  upsertSource(map, "infrastructure", layers.infrastructure);
  upsertSource(map, "funerary", layers.funerary);
  upsertSource(map, "battlefields", layers.battlefields);
  upsertSource(map, "hydrology", layers.hydrology);
  upsertSource(map, "roads", layers.roads);
  upsertSource(map, "terrain", layers.terrain);
  upsertSource(map, "confidence_zones", layers.confidence_zones);
  upsertSource(map, "camera_path", layers.camera_path);

  // Add clustered layers first (they need to be below highlight layers)
  ensureSettlementsLayers(map);
  ensureSanctuariesLayers(map);

  // Add remaining thematic layers
  layerConfigs.forEach((config) => addLayerIfMissing(map, config));

  // Add highlight overlays
  ensureHighlightLayers(map);

  // Sync visibility for all ThematicLayerKeys
  const clusteredLayerGroups: Record<string, string[]> = {
    settlements: [SETTLEMENTS_LAYER, SETTLEMENTS_CLUSTER_LAYER, SETTLEMENTS_CLUSTER_COUNT_LAYER],
    sanctuaries: [SANCTUARIES_LAYER, SANCTUARIES_CLUSTER_LAYER, SANCTUARIES_CLUSTER_COUNT_LAYER]
  };

  (Object.keys(visibility) as ThematicLayerKey[]).forEach((key) => {
    const vis = visibility[key] ? "visible" : "none";

    if (key in clusteredLayerGroups) {
      for (const layerId of clusteredLayerGroups[key]) {
        if (map.getLayer(layerId)) {
          map.setLayoutProperty(layerId, "visibility", vis);
        }
      }
      return;
    }

    const config = layerConfigs.find((item) => item.key === key);
    if (!config || !map.getLayer(config.layerId)) {
      return;
    }
    map.setLayoutProperty(config.layerId, "visibility", vis);
  });
}

export function setSelectedFeatureFilter(map: Map, featureId: string | null) {
  if (!map.getLayer(selectedFeatureLayerId)) {
    return;
  }
  map.setFilter(selectedFeatureLayerId, ["==", ["get", "id"], featureId ?? ""]);
}

export function setHighlightedAnchorFilter(map: Map, anchorId: string | null) {
  if (!map.getLayer(highlightedAnchorLayerId)) {
    return;
  }
  map.setFilter(highlightedAnchorLayerId, ["==", ["get", "id"], anchorId ?? ""]);
}

// Apply a region filter expression across all toggled thematic layers
export function setRegionFilter(map: Map, region: string | null) {
  const layerIds = [
    ...interactiveLayerIds,
    SETTLEMENTS_CLUSTER_LAYER,
    SETTLEMENTS_CLUSTER_COUNT_LAYER,
    SANCTUARIES_CLUSTER_LAYER,
    SANCTUARIES_CLUSTER_COUNT_LAYER
  ];

  const filterExpr =
    region === null
      ? null
      : ["any", ["!", ["has", "region"]], ["==", ["get", "region"], region]];

  for (const layerId of layerIds) {
    if (map.getLayer(layerId)) {
      map.setFilter(layerId, filterExpr as never);
    }
  }
}

// Re-export for use by non-clustered source checking
export function isClusteredSource(sourceId: string): boolean {
  return clusteredSources.has(sourceId);
}
