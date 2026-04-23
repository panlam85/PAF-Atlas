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
  key: ThematicLayerKey | "camera_path";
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
    key: "walls",
    sourceId: "walls",
    layerId: "walls-line",
    type: "line",
    paint: {
      "line-color": "#6b4423",
      "line-width": 3,
      "line-opacity": confidenceOpacity,
      "line-dasharray": ["match", ["get", "confidence"], "high", [1, 0], [2, 2]]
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
    key: "anchors",
    sourceId: "anchors",
    layerId: "anchors-circle",
    type: "circle",
    paint: {
      "circle-color": "#a8322c",
      "circle-radius": 6,
      "circle-opacity": confidenceOpacity,
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 1.5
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

export const interactiveLayerIds = [
  "anchors-circle",
  "walls-line",
  "roads-line",
  "hydrology-line",
  "terrain-fill",
  "confidence-zones-fill"
];

export const selectedFeatureLayerId = "selected-feature-outline";
export const highlightedAnchorLayerId = "highlighted-anchor-circle";

function upsertSource(map: Map, sourceId: string, data: FeatureCollection) {
  const existing = map.getSource(sourceId);
  if (existing && "setData" in (existing as object)) {
    (existing as unknown as { setData: (input: FeatureCollection) => void }).setData(data);
    return;
  }
  map.addSource(sourceId, {
    type: "geojson",
    data
  });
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

function ensureHighlightLayers(map: Map) {
  if (!map.getLayer(selectedFeatureLayerId)) {
    map.addLayer(
      {
        id: selectedFeatureLayerId,
        source: "anchors",
        type: "circle",
        paint: {
          "circle-radius": 10,
          "circle-color": "rgba(0,0,0,0)",
          "circle-stroke-color": "#ffe8a3",
          "circle-stroke-width": 3
        },
        filter: ["==", ["get", "id"], ""]
      } as never,
      "anchors-circle"
    );
  }

  if (!map.getLayer(highlightedAnchorLayerId)) {
    map.addLayer(
      {
        id: highlightedAnchorLayerId,
        source: "anchors",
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
  upsertSource(map, "anchors", layers.anchors);
  upsertSource(map, "walls", layers.walls);
  upsertSource(map, "roads", layers.roads);
  upsertSource(map, "hydrology", layers.hydrology);
  upsertSource(map, "terrain", layers.terrain);
  upsertSource(map, "confidence_zones", layers.confidence_zones);
  upsertSource(map, "camera_path", layers.camera_path);

  layerConfigs.forEach((config) => addLayerIfMissing(map, config));
  ensureHighlightLayers(map);

  (Object.keys(visibility) as ThematicLayerKey[]).forEach((key) => {
    const config = layerConfigs.find((item) => item.key === key);
    if (!config || !map.getLayer(config.layerId)) {
      return;
    }
    map.setLayoutProperty(config.layerId, "visibility", visibility[key] ? "visible" : "none");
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
