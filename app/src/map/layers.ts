import type { FeatureCollection } from "geojson";
import type { Map } from "maplibre-gl";
import type { LayerVisibility, LayersByKey, ThematicLayerKey } from "../data/types";
import type { RasterOverlay } from "../edit/useEditStore";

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

/**
 * Period-dimming factor for the default (Periklean-focus) view.
 *
 * Periklean_5C_BCE and Classical features render at full weight.
 * Features with no period field (null / absent) are treated as in-scope.
 * Everything else (Hellenistic, Roman, Archaic, Late_Classical_4C_BCE, …)
 * is de-emphasised to 60% of whatever the base opacity would be.
 *
 * Cluster layers (settlements, sanctuaries cluster circles + count symbols)
 * aggregate across periods and are intentionally left untouched.
 */
const periodFactor: unknown[] = [
  "case",
  ["==", ["get", "period"], "Periklean_5C_BCE"], 1.0,
  ["==", ["get", "period"], "Classical"], 1.0,
  ["!", ["has", "period"]], 1.0,
  0.6
];

/** Multiply any opacity expression (or literal) by the period-dimming factor. */
function withPeriodDimming(base: unknown): unknown[] {
  return ["*", periodFactor, base];
}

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
  filter?: unknown[];
};

const layerConfigs: LayerConfig[] = [
  {
    // Terrain polygons (plateaus, hills as areas)
    key: "terrain",
    sourceId: "terrain",
    layerId: "terrain-fill",
    type: "fill",
    paint: {
      "fill-color": "#e8e2d3",
      "fill-opacity": withPeriodDimming(confidenceOpacity)
    }
  },
  {
    // Terrain points (hills, mountains, islands, landmarks as point stubs)
    // Added R6: terrain layer now accepts Point geometry for new kind values.
    key: "terrain",
    sourceId: "terrain",
    layerId: "terrain-circle",
    type: "circle",
    paint: {
      "circle-color": "#c8b87a",
      "circle-radius": 5,
      "circle-opacity": withPeriodDimming(confidenceOpacity),
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 1
    }
  },
  {
    key: "confidence_zones",
    sourceId: "confidence_zones",
    layerId: "confidence-zones-fill",
    type: "fill",
    paint: {
      "fill-color": confidenceZoneColor,
      "fill-opacity": withPeriodDimming(0.2)
    }
  },
  {
    key: "hydrology",
    sourceId: "hydrology",
    layerId: "hydrology-line",
    type: "line",
    filter: ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
    paint: {
      "line-color": "#4a7fb0",
      "line-width": 2,
      "line-opacity": withPeriodDimming(confidenceOpacity)
    }
  },
  {
    // Springs (Point features in hydrology, e.g. Klepsydra, Asklepieion spring).
    // Schema v0.2.1 added kind: spring; the source carries Point geometries
    // that the hydrology-line layer (type: line) skips.
    key: "hydrology",
    sourceId: "hydrology",
    layerId: "hydrology-spring-circle",
    type: "circle",
    filter: ["match", ["geometry-type"], ["Point", "MultiPoint"], true, false],
    paint: {
      "circle-color": "#4a7fb0",
      "circle-radius": 5,
      "circle-opacity": withPeriodDimming(confidenceOpacity),
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 1.5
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
      "line-opacity": withPeriodDimming(confidenceOpacity)
    }
  },
  {
    // Gates, towers, garrison sites as Points (Dipylon Gate, Sacred Gate, etc.)
    key: "defense",
    sourceId: "defense",
    layerId: "defense-circle",
    type: "circle",
    filter: ["match", ["geometry-type"], ["Point", "MultiPoint"], true, false],
    paint: {
      "circle-color": "#6b4423",
      "circle-radius": 7,
      "circle-opacity": withPeriodDimming(confidenceOpacity),
      "circle-stroke-color": "#d4b896",
      "circle-stroke-width": 2
    }
  },
  {
    key: "defense",
    sourceId: "defense",
    layerId: "defense-line",
    type: "line",
    filter: ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
    paint: {
      "line-color": "#6b4423",
      "line-width": 3,
      "line-opacity": withPeriodDimming(confidenceOpacity),
      // MapLibre does not allow data expressions in line-dasharray; static pattern only.
      "line-dasharray": [2, 2]
    }
  },
  {
    // Burial enclosures / cemetery areas as Polygons
    key: "funerary",
    sourceId: "funerary",
    layerId: "funerary-fill",
    type: "fill",
    filter: ["match", ["geometry-type"], ["Polygon", "MultiPolygon"], true, false],
    paint: {
      "fill-color": "#7a5c8a",
      "fill-opacity": withPeriodDimming(0.2)
    }
  },
  {
    key: "funerary",
    sourceId: "funerary",
    layerId: "funerary-circle",
    type: "circle",
    filter: ["match", ["geometry-type"], ["Point", "MultiPoint"], true, false],
    paint: {
      "circle-color": "#7a5c8a",
      "circle-radius": 6,
      "circle-opacity": withPeriodDimming(confidenceOpacity),
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 1.5
    }
  },
  {
    key: "infrastructure",
    sourceId: "infrastructure",
    layerId: "infrastructure-circle",
    type: "circle",
    filter: ["match", ["geometry-type"], ["Point", "MultiPoint"], true, false],
    paint: {
      "circle-color": "#8a7a3a",
      "circle-radius": 6,
      "circle-opacity": withPeriodDimming(confidenceOpacity),
      "circle-stroke-color": "#ffffff",
      "circle-stroke-width": 1.5
    }
  },
  {
    // Aqueducts and other linear infrastructure (e.g. peisistratid-aqueduct)
    key: "infrastructure",
    sourceId: "infrastructure",
    layerId: "infrastructure-line",
    type: "line",
    filter: ["match", ["geometry-type"], ["LineString", "MultiLineString"], true, false],
    paint: {
      "line-color": "#7a5f3a",
      "line-width": 2,
      "line-opacity": withPeriodDimming(confidenceOpacity),
      "line-dasharray": [4, 3]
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
      "circle-opacity": withPeriodDimming(confidenceOpacity),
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
      "fill-opacity": withPeriodDimming(0.25)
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

/** Cluster layer IDs — exported so MapView can special-case them in click handlers. */
export const CLUSTER_LAYER_IDS = [
  SETTLEMENTS_CLUSTER_LAYER,
  SANCTUARIES_CLUSTER_LAYER
] as const;

export const interactiveLayerIds = [
  SETTLEMENTS_LAYER,
  SETTLEMENTS_CLUSTER_LAYER,
  SANCTUARIES_LAYER,
  SANCTUARIES_CLUSTER_LAYER,
  "culture-circle",
  "defense-circle",
  "defense-line",
  "funerary-circle",
  "funerary-fill",
  "infrastructure-circle",
  "infrastructure-line",
  "hydrology-line",
  "roads-line",
  "terrain-fill",
  "confidence-zones-fill",
  "sanctuaries-fill",
  DRAFTS_LAYER
];

// Highlight overlay layer IDs — one per geometry class per highlight type.
// Point sources: settlements, sanctuaries, funerary, infrastructure, culture, terrain (Points)
// Line sources: defense, hydrology, roads
// Polygon sources: battlefields, terrain (Polygons), confidence_zones
const SELECTED_POINTS_LAYER = "selected-feature-points";
const SELECTED_LINES_LAYER = "selected-feature-lines";
const SELECTED_POLYGONS_LAYER = "selected-feature-polygons";
const ANCHOR_POINTS_LAYER = "highlighted-anchor-points";
const ANCHOR_LINES_LAYER = "highlighted-anchor-lines";
const ANCHOR_POLYGONS_LAYER = "highlighted-anchor-polygons";

// Geometry-class → source array used by each overlay layer.
// A single GeoJSON source can contain mixed geometry types; MapLibre silently
// skips features whose geometry doesn't match the layer type, so circle layers
// skip LineString/Polygon features and line layers skip Point features.
const POINT_SOURCES = ["settlements", "sanctuaries", "funerary", "infrastructure", "culture", "terrain", "defense"] as const;
const LINE_SOURCES = ["defense", "hydrology", "roads", "infrastructure"] as const;
const POLYGON_SOURCES = ["battlefields", "terrain", "confidence_zones", "funerary", "sanctuaries"] as const;

// Kept for backward-compatibility with any external callers that read these
// constants to decide layer ordering.  The actual highlight is now spread
// across six layers; these names are no longer backed by a single layer.
/** @deprecated Use SELECTED_POINTS_LAYER / SELECTED_LINES_LAYER / SELECTED_POLYGONS_LAYER */
export const selectedFeatureLayerId = SELECTED_POINTS_LAYER;
/** @deprecated Use ANCHOR_POINTS_LAYER / ANCHOR_LINES_LAYER / ANCHOR_POLYGONS_LAYER */
export const highlightedAnchorLayerId = ANCHOR_POINTS_LAYER;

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
  const layerSpec: Record<string, unknown> = {
    id: config.layerId,
    source: config.sourceId,
    type: config.type,
    paint: config.paint
  };
  if (config.filter !== undefined) {
    layerSpec.filter = config.filter;
  }
  map.addLayer(layerSpec as never);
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
        "circle-opacity": withPeriodDimming(confidenceOpacity),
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
        "text-font": ["Open Sans Bold", "Noto Sans Bold", "Open Sans Regular"]
      },
      paint: {
        "text-color": "#ffffff"
      }
    } as never);
  }
}

function ensureSanctuariesLayers(map: Map) {
  // Polygon fill — sacred precincts (muted saffron, distinct from funerary purple)
  if (!map.getLayer("sanctuaries-fill")) {
    map.addLayer({
      id: "sanctuaries-fill",
      source: "sanctuaries",
      type: "fill",
      filter: ["match", ["geometry-type"], ["Polygon", "MultiPolygon"], true, false],
      paint: {
        "fill-color": "#c9963a",
        "fill-opacity": withPeriodDimming(0.2),
        "fill-outline-color": "#d4a843"
      }
    } as never);
  }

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
        "circle-opacity": withPeriodDimming(confidenceOpacity),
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
        "text-font": ["Open Sans Bold", "Noto Sans Bold", "Open Sans Regular"]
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

/**
 * ensureHighlightLayers — creates six overlay layers that render selection and
 * tour-anchor highlights across every thematic source.
 *
 * Why six? MapLibre layers are bound to exactly one source.  A circle layer
 * silently ignores LineString/Polygon features; a line layer silently ignores
 * Point features.  To handle all geometry types we create:
 *
 *   selected-feature-points   — circle outline on all Point sources
 *   selected-feature-lines    — line stroke on all LineString sources
 *   selected-feature-polygons — line stroke (ring) on all Polygon sources
 *   highlighted-anchor-points / -lines / -polygons  (same, different paint)
 *
 * Each layer starts with filter ["==", ["get", "id"], ""] so nothing renders
 * until setSelectedFeatureFilter / setHighlightedAnchorFilter are called.
 *
 * Because a single source (e.g. "terrain") may contain both Point and Polygon
 * features, it appears in BOTH POINT_SOURCES and POLYGON_SOURCES.  MapLibre
 * creates one layer per source, so we use a "virtual" merged source approach:
 * we cannot merge sources at runtime, so instead we add one layer PER source
 * for each geometry class.  The layer ID is suffixed with the source name.
 */
function ensureHighlightLayers(map: Map) {
  const idFilter: unknown[] = ["==", ["get", "id"], ""];

  // ---- Selection ring: point sources (circle) ----
  for (const src of POINT_SOURCES) {
    const layerId = `${SELECTED_POINTS_LAYER}-${src}`;
    if (!map.getLayer(layerId)) {
      map.addLayer({
        id: layerId,
        source: src,
        type: "circle",
        paint: {
          "circle-radius": 10,
          "circle-color": "rgba(0,0,0,0)",
          "circle-stroke-color": "#ffe8a3",
          "circle-stroke-width": 3
        },
        filter: idFilter
      } as never);
    }
  }

  // ---- Selection ring: line sources ----
  for (const src of LINE_SOURCES) {
    const layerId = `${SELECTED_LINES_LAYER}-${src}`;
    if (!map.getLayer(layerId)) {
      map.addLayer({
        id: layerId,
        source: src,
        type: "line",
        paint: {
          "line-color": "#ffe8a3",
          "line-width": 4,
          "line-gap-width": 2
        },
        filter: idFilter
      } as never);
    }
  }

  // ---- Selection ring: polygon sources (outline via line layer) ----
  for (const src of POLYGON_SOURCES) {
    const layerId = `${SELECTED_POLYGONS_LAYER}-${src}`;
    if (!map.getLayer(layerId)) {
      map.addLayer({
        id: layerId,
        source: src,
        type: "line",
        paint: {
          "line-color": "#ffe8a3",
          "line-width": 3
        },
        filter: idFilter
      } as never);
    }
  }

  // ---- Tour anchor: point sources (filled circle) ----
  for (const src of POINT_SOURCES) {
    const layerId = `${ANCHOR_POINTS_LAYER}-${src}`;
    if (!map.getLayer(layerId)) {
      map.addLayer({
        id: layerId,
        source: src,
        type: "circle",
        paint: {
          "circle-radius": 8,
          "circle-color": "#ffe8a3",
          "circle-stroke-color": "#684114",
          "circle-stroke-width": 2
        },
        filter: idFilter
      } as never);
    }
  }

  // ---- Tour anchor: line sources ----
  for (const src of LINE_SOURCES) {
    const layerId = `${ANCHOR_LINES_LAYER}-${src}`;
    if (!map.getLayer(layerId)) {
      map.addLayer({
        id: layerId,
        source: src,
        type: "line",
        paint: {
          "line-color": "#ffe8a3",
          "line-width": 5
        },
        filter: idFilter
      } as never);
    }
  }

  // ---- Tour anchor: polygon sources ----
  for (const src of POLYGON_SOURCES) {
    const layerId = `${ANCHOR_POLYGONS_LAYER}-${src}`;
    if (!map.getLayer(layerId)) {
      map.addLayer({
        id: layerId,
        source: src,
        type: "line",
        paint: {
          "line-color": "#ffe8a3",
          "line-width": 4
        },
        filter: idFilter
      } as never);
    }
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

    // A single ThematicLayerKey may have multiple configs (e.g. terrain has fill + circle)
    const configs = layerConfigs.filter((item) => item.key === key);
    for (const config of configs) {
      if (map.getLayer(config.layerId)) {
        map.setLayoutProperty(config.layerId, "visibility", vis);
      }
    }
  });
}

export function setSelectedFeatureFilter(map: Map, featureId: string | null) {
  const filterExpr: unknown[] = ["==", ["get", "id"], featureId ?? ""];
  for (const src of POINT_SOURCES) {
    const layerId = `${SELECTED_POINTS_LAYER}-${src}`;
    if (map.getLayer(layerId)) map.setFilter(layerId, filterExpr as never);
  }
  for (const src of LINE_SOURCES) {
    const layerId = `${SELECTED_LINES_LAYER}-${src}`;
    if (map.getLayer(layerId)) map.setFilter(layerId, filterExpr as never);
  }
  for (const src of POLYGON_SOURCES) {
    const layerId = `${SELECTED_POLYGONS_LAYER}-${src}`;
    if (map.getLayer(layerId)) map.setFilter(layerId, filterExpr as never);
  }
}

export function setHighlightedAnchorFilter(map: Map, anchorId: string | null) {
  const filterExpr: unknown[] = ["==", ["get", "id"], anchorId ?? ""];
  for (const src of POINT_SOURCES) {
    const layerId = `${ANCHOR_POINTS_LAYER}-${src}`;
    if (map.getLayer(layerId)) map.setFilter(layerId, filterExpr as never);
  }
  for (const src of LINE_SOURCES) {
    const layerId = `${ANCHOR_LINES_LAYER}-${src}`;
    if (map.getLayer(layerId)) map.setFilter(layerId, filterExpr as never);
  }
  for (const src of POLYGON_SOURCES) {
    const layerId = `${ANCHOR_POLYGONS_LAYER}-${src}`;
    if (map.getLayer(layerId)) map.setFilter(layerId, filterExpr as never);
  }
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

// ---- Raster overlay (Phase 2) --------------------------------------------

const OVERLAY_SOURCE_ID = "raster-overlay";
const OVERLAY_LAYER_ID = "raster-overlay-layer";

/**
 * Add or update the raster overlay image source and layer.
 *
 * The layer is inserted BEFORE 'terrain-fill' so it sits above the basemap
 * tiles but beneath all thematic layers and drafts. If 'terrain-fill' has
 * not yet been added (race during init), we fall back to inserting before
 * the first available thematic layer, or at the end as a last resort.
 */
export function syncOverlayLayer(map: Map, overlay: RasterOverlay) {
  const { corners_lnglat, image_data_url, visible, opacity } = overlay;
  if (!corners_lnglat) return; // no georef yet — nothing to render

  // MapLibre image source coord order: [NW, NE, SE, SW]
  // (top-left → top-right → bottom-right → bottom-left)
  const coordinates: [[number, number], [number, number], [number, number], [number, number]] = [
    corners_lnglat.nw,
    corners_lnglat.ne,
    corners_lnglat.se,
    corners_lnglat.sw
  ];

  const existingSource = map.getSource(OVERLAY_SOURCE_ID);
  if (existingSource) {
    // Update existing source coordinates + image URL via remove+re-add
    // (MapLibre's image source does not expose setCoordinates on the type yet,
    //  but the underlying implementation does support it for v4+)
    const src = existingSource as unknown as {
      setCoordinates?: (coords: typeof coordinates) => void;
    };
    if (typeof src.setCoordinates === "function") {
      src.setCoordinates(coordinates);
    } else {
      // Fallback: remove and re-add
      if (map.getLayer(OVERLAY_LAYER_ID)) map.removeLayer(OVERLAY_LAYER_ID);
      map.removeSource(OVERLAY_SOURCE_ID);
      addOverlaySourceAndLayer(map, image_data_url, coordinates, opacity, visible);
      return;
    }
    if (map.getLayer(OVERLAY_LAYER_ID)) {
      map.setPaintProperty(OVERLAY_LAYER_ID, "raster-opacity", visible ? opacity : 0);
      map.setLayoutProperty(OVERLAY_LAYER_ID, "visibility", visible ? "visible" : "none");
    }
    return;
  }

  addOverlaySourceAndLayer(map, image_data_url, coordinates, opacity, visible);
}

function addOverlaySourceAndLayer(
  map: Map,
  url: string,
  coordinates: [[number, number], [number, number], [number, number], [number, number]],
  opacity: number,
  visible: boolean
) {
  map.addSource(OVERLAY_SOURCE_ID, {
    type: "image",
    url,
    coordinates
  });

  // Determine the correct beforeId for layer ordering.
  // We want: basemap tiles → overlay → thematic layers → drafts.
  // 'terrain-fill' is the first thematic layer added by layerConfigs.
  const anchor = "terrain-fill";
  const beforeId = map.getLayer(anchor) ? anchor : undefined;

  map.addLayer(
    {
      id: OVERLAY_LAYER_ID,
      type: "raster",
      source: OVERLAY_SOURCE_ID,
      paint: {
        "raster-opacity": visible ? opacity : 0,
        "raster-opacity-transition": { duration: 200, delay: 0 }
      },
      layout: {
        visibility: visible ? "visible" : "none"
      }
    } as never,
    beforeId
  );
}

/**
 * Remove the raster overlay source and layer from the map.
 * Also removes the source to free the base64 string from MapLibre memory.
 */
export function removeOverlayLayer(map: Map) {
  if (map.getLayer(OVERLAY_LAYER_ID)) {
    map.removeLayer(OVERLAY_LAYER_ID);
  }
  if (map.getSource(OVERLAY_SOURCE_ID)) {
    map.removeSource(OVERLAY_SOURCE_ID);
  }
}

// ---- Propose-delete hatch overlay ----------------------------------------

const DELETE_HATCH_IMAGE = "delete-hatch";
const DELETE_OVERLAY_SOURCE = "delete-overlay";
const DELETE_FILL_LAYER = "delete-overlay-fill";
const DELETE_STROKE_LAYER = "delete-overlay-stroke";

/**
 * Build a 20×20 RGBA canvas with 2px-wide red diagonal stripes on transparent
 * background and return it as an ImageData object for use with map.addImage().
 */
function buildHatchImage(): ImageData {
  const SIZE = 20;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, SIZE, SIZE);

  // Draw diagonal red stripes (45° — every pixel where (x+y) % 8 < 2 gets filled)
  ctx.strokeStyle = "rgba(220, 38, 38, 0.85)";
  ctx.lineWidth = 2;
  for (let offset = -SIZE; offset < SIZE * 2; offset += 8) {
    ctx.beginPath();
    ctx.moveTo(offset, 0);
    ctx.lineTo(offset + SIZE, SIZE);
    ctx.stroke();
  }

  return ctx.getImageData(0, 0, SIZE, SIZE);
}

function ensureHatchImage(map: Map) {
  if (map.hasImage(DELETE_HATCH_IMAGE)) return;
  const imageData = buildHatchImage();
  map.addImage(DELETE_HATCH_IMAGE, imageData, { pixelRatio: 1 });
}

/**
 * Sync the propose-delete overlay layers on the map.
 *
 * `deleteFeatureCollection` is a FeatureCollection of features that are
 * proposed for deletion — either pending drafts (propose_delete kind) whose
 * target geometries have been reconstructed, or committed features with
 * `proposed_delete: true` property. The caller builds this collection.
 *
 * Renders:
 *  - 30% red hatched fill (fill-pattern)
 *  - 2px red dashed stroke
 */
export function syncDeleteOverlay(map: Map, deleteFeatureCollection: import("geojson").FeatureCollection) {
  ensureHatchImage(map);

  const existing = map.getSource(DELETE_OVERLAY_SOURCE);
  if (existing && "setData" in (existing as object)) {
    (existing as unknown as { setData: (d: import("geojson").FeatureCollection) => void }).setData(deleteFeatureCollection);
    return;
  }

  map.addSource(DELETE_OVERLAY_SOURCE, { type: "geojson", data: deleteFeatureCollection });

  // Hatched fill — rendered above everything but below selection highlights
  if (!map.getLayer(DELETE_FILL_LAYER)) {
    map.addLayer({
      id: DELETE_FILL_LAYER,
      type: "fill",
      source: DELETE_OVERLAY_SOURCE,
      paint: {
        "fill-pattern": DELETE_HATCH_IMAGE,
        "fill-opacity": 0.3
      }
    } as never);
  }

  // Red dashed stroke
  if (!map.getLayer(DELETE_STROKE_LAYER)) {
    map.addLayer({
      id: DELETE_STROKE_LAYER,
      type: "line",
      source: DELETE_OVERLAY_SOURCE,
      paint: {
        "line-color": "#dc2626",
        "line-width": 2,
        "line-dasharray": [3, 2],
        "line-opacity": 0.9
      }
    } as never);
  }
}

/**
 * Remove the delete overlay source + layers from the map.
 */
export function removeDeleteOverlay(map: Map) {
  if (map.getLayer(DELETE_STROKE_LAYER)) map.removeLayer(DELETE_STROKE_LAYER);
  if (map.getLayer(DELETE_FILL_LAYER)) map.removeLayer(DELETE_FILL_LAYER);
  if (map.getSource(DELETE_OVERLAY_SOURCE)) map.removeSource(DELETE_OVERLAY_SOURCE);
}
