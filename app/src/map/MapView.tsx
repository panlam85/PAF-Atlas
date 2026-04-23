import { useEffect, useRef } from "react";
import maplibregl, { type LngLatBoundsLike, type Map } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { AtlasFeature, LayerVisibility, LayersByKey } from "../data/types";
import {
  interactiveLayerIds,
  setHighlightedAnchorFilter,
  setSelectedFeatureFilter,
  syncSourcesAndLayers
} from "./layers";
import { baseStyle } from "./style";

export type FocusPresetKey = "attica" | "athens_core" | "piraeus" | "laurion" | "marathon";

export type FocusPreset = {
  center: [number, number];
  zoom: number;
};

export const FOCUS_PRESETS: Record<FocusPresetKey, FocusPreset> = {
  attica: { center: [23.725, 37.975], zoom: 9.5 },
  athens_core: { center: [23.723, 37.9745], zoom: 14.2 },
  piraeus: { center: [23.645, 37.938], zoom: 13.0 },
  laurion: { center: [24.030, 37.715], zoom: 12.5 },
  marathon: { center: [23.964, 38.153], zoom: 12.0 }
};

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
  highlightedAnchorId
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<Map | null>(null);
  const hasFitInitialBoundsRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: baseStyle,
      center: [23.725, 37.975],
      zoom: 9.5
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");
    mapRef.current = map;
    onMapReady(map);

    map.on("click", (event) => {
      const layerIds = getExistingInteractiveLayerIds(map);
      if (layerIds.length === 0) {
        onFeatureSelect(null);
        return;
      }

      const match = map.queryRenderedFeatures(event.point, {
        layers: layerIds
      })[0];

      if (!match) {
        onFeatureSelect(null);
        return;
      }

      const properties = (match.properties || {}) as Record<string, unknown>;
      const parsedSourceIds = parseSourceIds(properties.source_ids);

      onFeatureSelect({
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
      const layerIds = getExistingInteractiveLayerIds(map);
      if (layerIds.length === 0) {
        map.getCanvas().style.cursor = "";
        return;
      }
      const hovered = map.queryRenderedFeatures(event.point, { layers: layerIds }).length > 0;
      map.getCanvas().style.cursor = hovered ? "pointer" : "";
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [onFeatureSelect, onMapReady]);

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
