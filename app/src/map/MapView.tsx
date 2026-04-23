import { useEffect, useMemo, useRef } from "react";
import type { Point } from "geojson";
import maplibregl, { LngLatBoundsLike, type Map } from "maplibre-gl";
import type { AtlasFeature, LayerVisibility, LayersByKey } from "../data/types";
import {
  interactiveLayerIds,
  setHighlightedAnchorFilter,
  setSelectedFeatureFilter,
  syncSourcesAndLayers
} from "./layers";
import { loadBaseStyle } from "./style";

type MapViewProps = {
  layers: LayersByKey | null;
  visibility: LayerVisibility;
  onFeatureSelect: (feature: AtlasFeature | null) => void;
  onMapReady: (map: Map) => void;
  selectedFeatureId: string | null;
  highlightedAnchorId: string | null;
};

function computeAnchorBounds(anchors: AtlasFeature[]): LngLatBoundsLike | null {
  const points = anchors
    .filter((feature) => feature.geometry.type === "Point")
    .map((feature) => (feature.geometry as Point).coordinates as [number, number]);

  if (points.length === 0) {
    return null;
  }

  let minLon = points[0][0];
  let maxLon = points[0][0];
  let minLat = points[0][1];
  let maxLat = points[0][1];

  points.forEach(([lon, lat]) => {
    minLon = Math.min(minLon, lon);
    maxLon = Math.max(maxLon, lon);
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
  });

  return [
    [minLon, minLat],
    [maxLon, maxLat]
  ];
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

  const bounds = useMemo(
    () => (layers ? computeAnchorBounds(layers.anchors.features as AtlasFeature[]) : null),
    [layers]
  );

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    let destroyed = false;
    let createdMap: Map | null = null;

    const create = async () => {
      const style = await loadBaseStyle(maplibregl);
      if (destroyed || !containerRef.current) {
        return;
      }

      const map = new maplibregl.Map({
        container: containerRef.current,
        style,
        center: [23.723, 37.9745],
        zoom: 14.2
      });

      map.addControl(new maplibregl.NavigationControl(), "top-right");
      mapRef.current = map;
      createdMap = map;
      onMapReady(map);

      map.on("click", (event) => {
        const match = map.queryRenderedFeatures(event.point, {
          layers: interactiveLayerIds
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

      interactiveLayerIds.forEach((layerId) => {
        map.on("mouseenter", layerId, () => {
          map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", layerId, () => {
          map.getCanvas().style.cursor = "";
        });
      });
    };

    create().catch((error) => {
      console.error("Failed to initialize map view:", error);
    });

    return () => {
      destroyed = true;
      createdMap?.remove();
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
      if (bounds && !hasFitInitialBoundsRef.current) {
        map.fitBounds(bounds, { padding: 60, duration: 0 });
        hasFitInitialBoundsRef.current = true;
      }
    };

    if (map.isStyleLoaded()) {
      sync();
    } else {
      map.once("load", sync);
    }
  }, [layers, visibility, bounds]);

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
      aria-label="Map of Periklean Athens"
      role="region"
      tabIndex={0}
    />
  );
}
