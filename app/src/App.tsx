import { Suspense, lazy, useEffect, useMemo, useState } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { loadLayers } from "./data/loadLayers";
import { loadSourceRegister } from "./data/sourceRegister";
import type { AtlasFeature, LayerVisibility, LayersByKey, SourceRegisterRow } from "./data/types";
import { bearingDegrees, nearestAnchorId } from "./map/camera";
import FeaturePanel from "./ui/FeaturePanel";
import LayerToggle from "./ui/LayerToggle";
import Legend from "./ui/Legend";
import StubsPanel from "./ui/StubsPanel";
import TourControls from "./ui/TourControls";

const MapView = lazy(() => import("./map/MapView"));

const initialVisibility: LayerVisibility = {
  settlements: true,
  sanctuaries: true,
  culture: true,
  defense: true,
  infrastructure: true,
  funerary: true,
  hydrology: true,
  battlefields: true,
  roads: true,
  terrain: true,
  confidence_zones: true
};

export default function App() {
  const [layers, setLayers] = useState<LayersByKey | null>(null);
  const [visibility, setVisibility] = useState<LayerVisibility>(initialVisibility);
  const [sourcesById, setSourcesById] = useState<globalThis.Map<string, SourceRegisterRow>>(
    new globalThis.Map()
  );
  const [selectedFeature, setSelectedFeature] = useState<AtlasFeature | null>(null);
  const [highlightedAnchorId, setHighlightedAnchorId] = useState<string | null>(null);
  const [map, setMap] = useState<MapLibreMap | null>(null);
  const [tourPlaying, setTourPlaying] = useState(false);
  const [tourSpeed, setTourSpeed] = useState(1);
  const [tourStep, setTourStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    Promise.all([loadLayers(), loadSourceRegister()])
      .then(([loadedLayers, sourceMap]) => {
        setLayers(loadedLayers);
        setSourcesById(sourceMap);
      })
      .catch((loadError) => {
        console.error(loadError);
        setError(loadError instanceof Error ? loadError.message : "Failed loading map data.");
      });
  }, []);

  useEffect(() => {
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    if (idle) {
      const handle = idle(() => setShowMap(true));
      return () => {
        const cancelIdle = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
        cancelIdle?.(handle);
      };
    }
    const timer = window.setTimeout(() => setShowMap(true), 900);
    return () => window.clearTimeout(timer);
  }, []);

  const tourPoints = useMemo(() => {
    if (!layers) {
      return [];
    }
    return [...layers.camera_path_points_1m.features]
      .filter((feature) => feature.geometry.type === "Point")
      .sort(
        (a, b) =>
          Number(a.properties.step_m ?? Number.POSITIVE_INFINITY) -
          Number(b.properties.step_m ?? Number.POSITIVE_INFINITY)
      );
  }, [layers]);

  // Collect all point features across thematic layers for tour nearest-feature lookup
  const anchors = useMemo(() => {
    if (!layers) {
      return [];
    }
    return [
      ...layers.settlements.features,
      ...layers.sanctuaries.features,
      ...layers.defense.features,
      ...layers.funerary.features
    ].filter((feature) => feature.geometry.type === "Point");
  }, [layers]);

  useEffect(() => {
    if (!map || !tourPlaying || tourPoints.length === 0) {
      return;
    }

    const intervalMs = Math.max(60, Math.floor(160 / tourSpeed));
    const timer = window.setInterval(() => {
      setTourStep((current) => {
        if (current >= tourPoints.length - 1) {
          setTourPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [map, tourPlaying, tourPoints, tourSpeed]);

  useEffect(() => {
    if (!map || tourPoints.length === 0) {
      return;
    }
    const point = tourPoints[Math.min(tourStep, tourPoints.length - 1)];
    if (!point || point.geometry.type !== "Point") {
      return;
    }

    const center = point.geometry.coordinates as [number, number];
    const nextPoint = tourPoints[Math.min(tourStep + 1, tourPoints.length - 1)];
    const nextCenter =
      nextPoint && nextPoint.geometry.type === "Point"
        ? (nextPoint.geometry.coordinates as [number, number])
        : center;
    const explicitHeading = Number(point.properties.heading_deg);
    const bearing = Number.isFinite(explicitHeading) ? explicitHeading : bearingDegrees(center, nextCenter);

    map.easeTo({
      center,
      bearing,
      duration: Math.max(100, Math.floor(180 / tourSpeed)),
      essential: true
    });

    const nearbyAnchorId = nearestAnchorId(center, anchors as AtlasFeature[], 30);
    setHighlightedAnchorId(nearbyAnchorId);
    if (nearbyAnchorId) {
      const nearest = anchors.find((feature) => feature.properties.id === nearbyAnchorId) ?? null;
      setSelectedFeature(nearest as AtlasFeature | null);
    }
  }, [map, tourPoints, tourStep, tourSpeed, anchors]);

  useEffect(() => {
    if (tourStep <= Math.max(0, tourPoints.length - 1)) {
      return;
    }
    setTourStep(Math.max(0, tourPoints.length - 1));
  }, [tourPoints.length, tourStep]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#map-region">
        Skip to map
      </a>
      <aside className="sidebar">
        <h1>Periklean Athens Atlas</h1>
        <p className="subtitle">Scholarly interactive map of anchors, infrastructure, and confidence.</p>
        <LayerToggle visibility={visibility} onChange={setVisibility} />
        <Legend />
        <TourControls
          isPlaying={tourPlaying}
          speed={tourSpeed}
          step={tourStep}
          maxStep={Math.max(0, tourPoints.length - 1)}
          onTogglePlay={() => setTourPlaying((prev) => !prev)}
          onSpeedChange={setTourSpeed}
          onScrub={setTourStep}
        />
        <StubsPanel sourcesById={sourcesById} />
        <FeaturePanel
          feature={selectedFeature}
          sourcesById={sourcesById}
          highlightedAnchorId={highlightedAnchorId}
        />
        {error && <p className="error">{error}</p>}
      </aside>
      <main className="map-shell" id="map-region" tabIndex={-1}>
        {showMap ? (
          <Suspense fallback={<div className="map-loading">Loading map...</div>}>
            <MapView
              layers={layers}
              visibility={visibility}
              onFeatureSelect={setSelectedFeature}
              onMapReady={setMap}
              selectedFeatureId={selectedFeature?.properties.id ?? null}
              highlightedAnchorId={highlightedAnchorId}
            />
          </Suspense>
        ) : (
          <div className="map-loading">Preparing map...</div>
        )}
      </main>
    </div>
  );
}
