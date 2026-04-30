import { useEffect, useRef } from "react";
import maplibregl, { type LngLatBoundsLike, type Map } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { FeatureCollection } from "geojson";
import type { AtlasFeature, LayerVisibility, LayersByKey } from "../data/types";
import type { EditMode } from "../edit/useEditStore";
import {
  ensureDraftsLayer,
  interactiveLayerIds,
  CLUSTER_LAYER_IDS,
  removeDeleteOverlay,
  removeOverlayLayer,
  setHighlightedAnchorFilter,
  setSelectedFeatureFilter,
  syncDeleteOverlay,
  syncOverlayLayer,
  syncSourcesAndLayers
} from "./layers";
import type { RasterOverlay } from "../edit/useEditStore";
import { baseStyle } from "./style";
export type { FocusPresetKey, FocusPreset } from "./focusPresets";
export { FOCUS_PRESETS } from "./focusPresets";

const ATTICA_BBOX: LngLatBoundsLike = [
  [23.40, 37.60],
  [24.05, 38.35]
];

type MapViewProps = {
  layers: LayersByKey | null;
  visibility: LayerVisibility;
  onFeatureSelect: (feature: AtlasFeature | null) => void;
  onMapReady: (map: Map) => void;
  selectedFeatureId: string | null;
  highlightedAnchorId: string | null;
  /** Current edit mode — gates click behaviour and cursor. */
  editMode?: EditMode;
  /** Called in add_point mode with the clicked coordinate and modifier key state. */
  onAddPointClick?: (lngLat: { lng: number; lat: number }, shiftKey: boolean) => void;
  /** Draft features rendered as the pending-drafts source. */
  draftFeatureCollection?: FeatureCollection | null;
  /** Active raster overlay or null — synced to MapLibre image source. */
  rasterOverlay?: RasterOverlay | null;
  /**
   * Called in pick_control_point mode with the clicked [lng, lat].
   * Registered by RasterOverlay2Point via App.tsx.
   */
  onControlPointClick?: (lnglat: [number, number]) => void;
  /**
   * Features flagged for proposed deletion — rendered with hatched fill overlay.
   * Caller constructs this from pending propose_delete drafts + committed
   * features with `proposed_delete: true`.
   */
  deleteOverlayCollection?: import("geojson").FeatureCollection | null;
};

function getExistingInteractiveLayerIds(map: Map): string[] {
  return interactiveLayerIds.filter((layerId) => Boolean(map.getLayer(layerId)));
}

function parseSourceIds(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) => String(item));
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) {
      return [];
    }
    if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item));
        }
      } catch {
        return [trimmed];
      }
    }
    return [trimmed];
  }

  return [];
}

export default function MapView({
  layers,
  visibility,
  onFeatureSelect,
  onMapReady,
  selectedFeatureId,
  highlightedAnchorId,
  editMode = "view",
  onAddPointClick,
  draftFeatureCollection,
  rasterOverlay,
  onControlPointClick,
  deleteOverlayCollection
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const hasFitInitialBoundsRef = useRef(false);
  // Keep a ref for editMode so the stable click listener can read current value
  const editModeRef = useRef<EditMode>(editMode);
  const onAddPointClickRef = useRef(onAddPointClick);
  const onControlPointClickRef = useRef(onControlPointClick);
  const onFeatureSelectRef = useRef(onFeatureSelect);
  const onMapReadyRef = useRef(onMapReady);

  // Keep refs current without re-creating the map (map.remove() during cleanup
  // would tear down the MapLibre style and blank the entire map).
  useEffect(() => { editModeRef.current = editMode; }, [editMode]);
  useEffect(() => { onAddPointClickRef.current = onAddPointClick; }, [onAddPointClick]);
  useEffect(() => { onControlPointClickRef.current = onControlPointClick; }, [onControlPointClick]);
  useEffect(() => { onFeatureSelectRef.current = onFeatureSelect; }, [onFeatureSelect]);
  useEffect(() => { onMapReadyRef.current = onMapReady; }, [onMapReady]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: baseStyle,
      center: [23.725, 37.975],
      zoom: 9.5,
      bearing: 0,
      pitch: 0,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      touchZoomRotate: false
    });
    // Re-enable pinch-to-zoom without rotation
    map.touchZoomRotate.enable();
    map.touchZoomRotate.disableRotation();
    // Keyboard: no rotate, only pan/zoom
    map.keyboard.disableRotation?.();

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false, visualizePitch: false }),
      "top-right"
    );
    mapRef.current = map;
    onMapReadyRef.current?.(map);

    map.on("click", (event) => {
      const currentMode = editModeRef.current;

      if (currentMode === "add_point") {
        // In add-point mode, every click places a new draft — do not select features
        onAddPointClickRef.current?.(event.lngLat, event.originalEvent.shiftKey);
        return;
      }

      if (currentMode === "pick_control_point") {
        // 2-point affine picker — deliver coordinate to the georef UI, no draft
        onControlPointClickRef.current?.([event.lngLat.lng, event.lngLat.lat]);
        return;
      }

      // draw_line / draw_polygon: clicks are handled by DrawingLayer component
      if (currentMode === "draw_line" || currentMode === "draw_polygon") {
        return;
      }

      // edit_geometry: clicks handled by EditGeometryLayer
      if (currentMode === "edit_geometry") {
        return;
      }

      // Check for cluster clicks first — expand the cluster instead of opening panel
      const existingClusterIds = CLUSTER_LAYER_IDS.filter((id) => Boolean(map.getLayer(id)));
      if (existingClusterIds.length > 0) {
        const clusterHit = map.queryRenderedFeatures(event.point, { layers: existingClusterIds })[0];
        if (clusterHit) {
          const props = clusterHit.properties as Record<string, unknown>;
          const clusterId = props.cluster_id as number | undefined;
          const sourceId = (clusterHit.layer as { source?: string }).source ?? "";
          if (clusterId !== undefined && sourceId) {
            const source = map.getSource(sourceId) as unknown as {
              getClusterExpansionZoom?: (
                id: number,
                cb: (err: unknown, zoom: number) => void
              ) => void;
            };
            source.getClusterExpansionZoom?.(clusterId, (err, zoom) => {
              if (err) return;
              if (clusterHit.geometry.type === "Point") {
                map.easeTo({
                  center: clusterHit.geometry.coordinates as [number, number],
                  zoom
                });
              }
            });
          }
          return;
        }
      }

      const layerIds = getExistingInteractiveLayerIds(map);
      if (layerIds.length === 0) {
        onFeatureSelectRef.current?.(null);
        return;
      }

      const match = map.queryRenderedFeatures(event.point, {
        layers: layerIds
      })[0];

      if (!match) {
        onFeatureSelectRef.current?.(null);
        return;
      }

      const properties = (match.properties || {}) as Record<string, unknown>;
      const parsedSourceIds = parseSourceIds(properties.source_ids);

      onFeatureSelectRef.current?.({
        type: "Feature",
        geometry: match.geometry,
        properties: {
          ...properties,
          id: String(properties.id ?? ""),
          name: String(properties.name ?? ""),
          kind: String(properties.kind ?? ""),
          confidence: String(properties.confidence ?? "working") as AtlasFeature["properties"]["confidence"],
          source_ids: parsedSourceIds
        }
      });
    });

    map.on("mousemove", (event) => {
      const currentMode = editModeRef.current;
      if (
        currentMode === "add_point" ||
        currentMode === "pick_control_point" ||
        currentMode === "draw_line" ||
        currentMode === "draw_polygon"
      ) {
        map.getCanvas().style.cursor = "crosshair";
        return;
      }
      if (currentMode === "move_point" || currentMode === "propose_delete" || currentMode === "edit_geometry") {
        map.getCanvas().style.cursor = "pointer";
        return;
      }
      const layerIds = getExistingInteractiveLayerIds(map);
      if (layerIds.length === 0) {
        map.getCanvas().style.cursor = "";
        return;
      }
      const hovered = map.queryRenderedFeatures(event.point, { layers: layerIds }).length > 0;
      map.getCanvas().style.cursor = hovered ? "pointer" : "";
    });

    // No cleanup: the map's lifetime is the application's.
    // A cleanup here (map.remove) + any parent re-render that caused the effect
    // to re-run previously tore down the MapLibre style and blanked every
    // feature. Map is created exactly once on mount and never torn down.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !layers) {
      return;
    }

    const sync = () => {
      syncSourcesAndLayers(map, layers, visibility);
      if (!hasFitInitialBoundsRef.current) {
        map.fitBounds(ATTICA_BBOX, { padding: 40, duration: 0 });
        hasFitInitialBoundsRef.current = true;
      }
    };

    if (map.isStyleLoaded()) {
      sync();
    } else {
      map.once("load", sync);
    }
  }, [layers, visibility]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) {
      return;
    }
    setSelectedFeatureFilter(map, selectedFeatureId);
    setHighlightedAnchorFilter(map, highlightedAnchorId);
  }, [selectedFeatureId, highlightedAnchorId, layers]);

  // Sync draft features layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const emptyCollection: FeatureCollection = { type: "FeatureCollection", features: [] };
    const data = draftFeatureCollection ?? emptyCollection;

    const sync = () => ensureDraftsLayer(map, data);
    if (map.isStyleLoaded()) {
      sync();
    } else {
      map.once("load", sync);
    }
  }, [draftFeatureCollection]);

  // Update cursor when edit mode changes without a mousemove event
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (
      editMode === "add_point" ||
      editMode === "pick_control_point" ||
      editMode === "draw_line" ||
      editMode === "draw_polygon"
    ) {
      map.getCanvas().style.cursor = "crosshair";
    } else if (editMode === "move_point" || editMode === "propose_delete" || editMode === "edit_geometry") {
      map.getCanvas().style.cursor = "pointer";
    } else {
      map.getCanvas().style.cursor = "";
    }
  }, [editMode]);

  // Sync raster overlay image source
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const sync = () => {
      if (rasterOverlay && rasterOverlay.corners_lnglat) {
        syncOverlayLayer(map, rasterOverlay);
      } else {
        removeOverlayLayer(map);
      }
    };

    if (map.isStyleLoaded()) {
      sync();
    } else {
      map.once("load", sync);
    }
  }, [rasterOverlay]);

  // Sync propose-delete hatched overlay
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const emptyCollection: import("geojson").FeatureCollection = { type: "FeatureCollection", features: [] };
    const data = deleteOverlayCollection ?? emptyCollection;

    const sync = () => {
      if (data.features.length > 0) {
        syncDeleteOverlay(map, data);
      } else {
        removeDeleteOverlay(map);
      }
    };

    if (map.isStyleLoaded()) {
      sync();
    } else {
      map.once("load", sync);
    }
  }, [deleteOverlayCollection]);

  return (
    <div
      className="map-view"
      ref={containerRef}
      aria-label="Map of Attica — Periklean Athens Atlas"
      role="region"
      tabIndex={0}
    />
  );
}
