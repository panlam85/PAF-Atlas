import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FeatureCollection } from "geojson";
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
import EditToolbar from "./edit/EditToolbar";
import FeatureForm from "./edit/FeatureForm";
import ReferencePanel from "./edit/ReferencePanel";
import { useEditStore } from "./edit/useEditStore";
import type { AddPointDraft } from "./edit/useEditStore";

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
  const [refPanelOpen, setRefPanelOpen] = useState(false);
  const [formDraftId, setFormDraftId] = useState<string | null>(null);

  // Edit store state
  const editMode = useEditStore((s) => s.mode);
  const pendingDrafts = useEditStore((s) => s.pendingDrafts);
  const selectedDraftId = useEditStore((s) => s.selectedDraftId);
  const addDraftPoint = useEditStore((s) => s.addDraftPoint);
  const addEditDraft = useEditStore((s) => s.addEditDraft);
  const rasterOverlay = useEditStore((s) => s.rasterOverlay);

  // Ref holding the one-shot callback for the 2-point affine map-click picker.
  // When the 2-point georef UI wants to capture a map click, it installs a
  // callback here; MapView delivers the click; the callback fires once and
  // clears itself.
  const controlPointCallbackRef = useRef<((lnglat: [number, number]) => void) | null>(null);

  const handleMapPickStart = useCallback((cb: (lnglat: [number, number]) => void) => {
    controlPointCallbackRef.current = cb;
  }, []);

  const handleMapPickEnd = useCallback(() => {
    controlPointCallbackRef.current = null;
  }, []);

  const handleControlPointClick = useCallback((lnglat: [number, number]) => {
    if (controlPointCallbackRef.current) {
      const cb = controlPointCallbackRef.current;
      controlPointCallbackRef.current = null;
      cb(lnglat);
    }
  }, []);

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

  // Collect all feature IDs for the "part of" autocomplete in FeatureForm
  const allFeatureIds = useMemo(() => {
    if (!layers) return [];
    const ids: string[] = [];
    const layerKeys = Object.keys(layers) as Array<keyof LayersByKey>;
    for (const key of layerKeys) {
      for (const feature of layers[key].features) {
        if (feature.properties?.id) ids.push(String(feature.properties.id));
      }
    }
    return ids;
  }, [layers]);

  // Draft features as a GeoJSON FeatureCollection for the map layer
  const draftFeatureCollection = useMemo((): FeatureCollection => {
    const addPoints = pendingDrafts.filter(
      (d): d is AddPointDraft => d.kind === "add_point"
    );
    return {
      type: "FeatureCollection",
      features: addPoints.map((d) => ({
        type: "Feature" as const,
        geometry: d.geometry,
        properties: d.properties
      }))
    };
  }, [pendingDrafts]);

  // Handle add-point click: create draft and open form
  const handleAddPointClick = useCallback(
    (lngLat: { lng: number; lat: number }) => {
      const draftId = addDraftPoint(lngLat);
      setFormDraftId(draftId);
    },
    [addDraftPoint]
  );

  // Handle edit-properties click on a canonical feature
  const handleEditPropertiesSelect = useCallback(
    (feature: AtlasFeature | null) => {
      if (!feature) return;
      // Determine which layer this feature belongs to — use target_layer if present
      const targetLayer = (feature.properties.target_layer as string | undefined) ?? "settlements";
      const id = addEditDraft(
        feature.properties.id,
        targetLayer as import("./edit/useEditStore").TargetLayer,
        { ...feature.properties }
      );
      setFormDraftId(id);
    },
    [addEditDraft]
  );

  // Open form when selectedDraftId changes externally (e.g. from DraftsPanel)
  useEffect(() => {
    if (selectedDraftId) setFormDraftId(selectedDraftId);
  }, [selectedDraftId]);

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

  // Route feature selection through edit mode
  const handleFeatureSelect = useCallback(
    (feature: AtlasFeature | null) => {
      if (editMode === "edit_properties" && feature) {
        handleEditPropertiesSelect(feature);
      } else if (editMode !== "add_point") {
        setSelectedFeature(feature);
      }
    },
    [editMode, handleEditPropertiesSelect]
  );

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
        <EditToolbar
          onMapPickStart={handleMapPickStart}
          onMapPickEnd={handleMapPickEnd}
        />
        {/* Toggle reference panel */}
        <button
          className="ref-panel-toggle"
          onClick={() => setRefPanelOpen((o) => !o)}
          aria-label={refPanelOpen ? "Close reference panel" : "Open reference panel"}
          title="Reference PDF/image panel"
        >
          📄
        </button>
        <div className="map-and-ref">
          {showMap ? (
            <Suspense fallback={<div className="map-loading">Loading map...</div>}>
              <MapView
                layers={layers}
                visibility={visibility}
                onFeatureSelect={handleFeatureSelect}
                onMapReady={setMap}
                selectedFeatureId={selectedFeature?.properties.id ?? null}
                highlightedAnchorId={highlightedAnchorId}
                editMode={editMode}
                onAddPointClick={handleAddPointClick}
                draftFeatureCollection={draftFeatureCollection}
                rasterOverlay={rasterOverlay}
                onControlPointClick={handleControlPointClick}
              />
            </Suspense>
          ) : (
            <div className="map-loading">Preparing map...</div>
          )}
          <ReferencePanel open={refPanelOpen} onClose={() => setRefPanelOpen(false)} />
        </div>
        {formDraftId && (
          <FeatureForm
            mode={editMode === "edit_properties" ? "edit_properties" : "add_point"}
            draftId={formDraftId}
            sourcesById={sourcesById}
            existingFeatureIds={allFeatureIds}
            onClose={() => setFormDraftId(null)}
          />
        )}
      </main>
    </div>
  );
}
