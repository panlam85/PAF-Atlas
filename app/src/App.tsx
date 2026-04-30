import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { FeatureCollection } from "geojson";
import type { Map as MapLibreMap } from "maplibre-gl";
import { loadLayers, buildFeatureLayerIndex, loadTourPoints } from "./data/loadLayers";
import { loadSourceRegister } from "./data/sourceRegister";
import { loadStubs, loadRelations } from "./data/loadRelations";
import { loadNarrativeEntities } from "./data/loadNarrativeEntities";
import type { AtlasFeature, LayerVisibility, LayersByKey, SourceRegisterRow } from "./data/types";
import type { Stub, Relation } from "./data/loadRelations";
import type { NarrativeEntity } from "./data/loadNarrativeEntities";
import { bearingDegrees, nearestAnchorId } from "./map/camera";
import type { FocusPreset } from "./map/focusPresets";
import { FOCUS_PRESETS } from "./map/focusPresets";
import FeaturePanel from "./ui/FeaturePanel";
import FeatureDrawer from "./ui/FeatureDrawer";
import LayerToggle from "./ui/LayerToggle";
import Legend from "./ui/Legend";
import StubsPanel from "./ui/StubsPanel";
import TourControls from "./ui/TourControls";
import MovePointLayer from "./edit/MovePointLayer";
import DrawingLayer from "./edit/DrawingLayer";
import EditGeometryLayer from "./edit/EditGeometryLayer";
import { useEditStore } from "./edit/useEditStore";
import type { AddPointDraft, LineDraft, PolygonDraft, DeleteProposalDraft, TargetLayer, LineTargetLayer, PolygonTargetLayer } from "./edit/useEditStore";

// Lazy-loaded to defer pdfjs-dist (~2.2 MB worker + core) until first use.
// EditToolbar pulls in RasterOverlayUploader → pdfjs; ReferencePanel imports pdfjs directly.
const EditToolbar = lazy(() => import("./edit/EditToolbar"));
const ReferencePanel = lazy(() => import("./edit/ReferencePanel"));
const MapView = lazy(() => import("./map/MapView"));

// Lazy-loaded forms — only needed in contribute mode
const FeatureForm = lazy(() => import("./edit/FeatureForm"));
const LineFeatureForm = lazy(() => import("./edit/LineFeatureForm"));
const PolygonFeatureForm = lazy(() => import("./edit/PolygonFeatureForm"));
const RelationsEditor = lazy(() => import("./edit/RelationsEditor"));
const MoveConfirmModal = lazy(() => import("./edit/MoveConfirmModal"));
const DeleteConfirmModal = lazy(() => import("./edit/DeleteConfirmModal"));

// Read once — outside React so no re-reads on re-render.
const contributeMode =
  new URLSearchParams(window.location.search).get("contribute") === "1";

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

// ---- Error boundary --------------------------------------------------------

type ErrorBoundaryState = { hasError: boolean; message: string };

class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error ? error.message : "Unknown error";
    return { hasError: true, message };
  }

  override componentDidCatch(error: unknown, info: { componentStack: string }) {
    console.error("[ErrorBoundary] Caught render error:", error, info.componentStack);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary-fallback">
          <p>Something went wrong loading the atlas. Please refresh.</p>
          <p className="error-boundary-detail">{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

// ---- App -------------------------------------------------------------------

export default function App() {
  const [layers, setLayers] = useState<LayersByKey | null>(null);
  const [featureLayerIndex, setFeatureLayerIndex] = useState<Map<string, string>>(new Map());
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
  const [tourPoints, setTourPoints] = useState<AtlasFeature[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);
  const [refPanelOpen, setRefPanelOpen] = useState(false);
  const [formDraftId, setFormDraftId] = useState<string | null>(null);

  // Relations and stubs — loaded in App, passed down as props to avoid duplicate fetches.
  const [relations, setRelations] = useState<Relation[]>([]);
  const [stubs, setStubs] = useState<Stub[]>([]);

  // Narrative entities (mythic figures, deities) for relations autocomplete
  const [narrativeEntities, setNarrativeEntities] = useState<NarrativeEntity[]>([]);

  // Edit store state
  const editMode = useEditStore((s) => s.mode);
  const pendingDrafts = useEditStore((s) => s.pendingDrafts);
  const selectedDraftId = useEditStore((s) => s.selectedDraftId);
  const addDraftPoint = useEditStore((s) => s.addDraftPoint);
  const addEditDraft = useEditStore((s) => s.addEditDraft);
  const addMoveDraft = useEditStore((s) => s.addMoveDraft);
  const addDeleteProposalDraft = useEditStore((s) => s.addDeleteProposalDraft);
  const addLineDraft = useEditStore((s) => s.addLineDraft);
  const addPolygonDraft = useEditStore((s) => s.addPolygonDraft);
  const addPointToDraft = useEditStore((s) => s.addPointToDraft);
  const addPartToDraft = useEditStore((s) => s.addPartToDraft);
  const rasterOverlay = useEditStore((s) => s.rasterOverlay);

  // Modal state for move_point and propose_delete
  const [moveTarget, setMoveTarget] = useState<AtlasFeature | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AtlasFeature | null>(null);

  // State for pending line/polygon draw (finalized drafts needing form)
  const [lineDraftId, setLineDraftId] = useState<string | null>(null);
  const [polygonDraftId, setPolygonDraftId] = useState<string | null>(null);

  // Snap toggle — enabled during draw_line / draw_polygon modes
  const [snapEnabled, setSnapEnabled] = useState(false);
  const handleSnapToggle = useCallback(() => setSnapEnabled((v) => !v), []);

  // Ref holding the one-shot callback for the 2-point affine map-click picker.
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

  // Critical-path data load — layers + sources
  useEffect(() => {
    const controller = new AbortController();

    Promise.all([loadLayers(controller.signal), loadSourceRegister()])
      .then(([loadedLayers, sourceMap]) => {
        setLayers(loadedLayers);
        setFeatureLayerIndex(buildFeatureLayerIndex(loadedLayers));
        setSourcesById(sourceMap);
      })
      .catch((loadError) => {
        if ((loadError as { name?: string }).name === "AbortError") return;
        console.error(loadError);
        setError(loadError instanceof Error ? loadError.message : "Failed loading map data.");
      });

    return () => controller.abort();
  }, []);

  // Low-priority loads that don't block the map
  useEffect(() => {
    loadRelations()
      .then(setRelations)
      .catch((err) => console.error("Failed loading relations:", err));
  }, []);

  useEffect(() => {
    loadStubs()
      .then(setStubs)
      .catch((err) => console.error("Failed loading stubs:", err));
  }, []);

  useEffect(() => {
    loadNarrativeEntities()
      .then(setNarrativeEntities)
      .catch((err) => console.error("Failed loading narrative entities for relations editor:", err));
  }, []);

  // Defer map init to after first idle frame
  useEffect(() => {
    window.requestIdleCallback?.(() => setShowMap(true));
    if (!window.requestIdleCallback) {
      const timer = window.setTimeout(() => setShowMap(true), 900);
      return () => window.clearTimeout(timer);
    }
  }, []);

  // Low-priority tour points fetch — fires after map becomes interactive
  useEffect(() => {
    if (!showMap) return;
    const controller = new AbortController();

    loadTourPoints(controller.signal)
      .then(setTourPoints)
      .catch((err) => {
        if ((err as { name?: string }).name === "AbortError") return;
        console.warn("Failed loading tour points:", err);
      });

    return () => controller.abort();
  }, [showMap]);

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
    const addLines = pendingDrafts.filter(
      (d): d is LineDraft => d.kind === "add_line"
    );
    const addPolygons = pendingDrafts.filter(
      (d): d is PolygonDraft => d.kind === "add_polygon"
    );
    return {
      type: "FeatureCollection",
      features: [
        ...addPoints.map((d) => ({
          type: "Feature" as const,
          geometry: d.geometry,
          properties: d.properties
        })),
        ...addLines.map((d) => ({
          type: "Feature" as const,
          geometry: d.geometry,
          properties: { ...d.properties, _draft_kind: "add_line" }
        })),
        ...addPolygons.map((d) => ({
          type: "Feature" as const,
          geometry: d.geometry,
          properties: { ...d.properties, _draft_kind: "add_polygon" }
        }))
      ]
    };
  }, [pendingDrafts]);

  // Propose-delete overlay
  const deleteOverlayCollection = useMemo((): FeatureCollection => {
    const features: FeatureCollection["features"] = [];

    const featureById = new Map<string, import("geojson").Feature>();
    if (layers) {
      const layerKeys = Object.keys(layers) as Array<keyof LayersByKey>;
      for (const key of layerKeys) {
        for (const f of layers[key].features) {
          if (f.properties?.id) {
            featureById.set(String(f.properties.id), f as import("geojson").Feature);
          }
          if (f.properties?.proposed_delete === true) {
            features.push(f as import("geojson").Feature);
          }
        }
      }
    }

    const deleteDrafts = pendingDrafts.filter(
      (d): d is DeleteProposalDraft => d.kind === "propose_delete"
    );
    for (const draft of deleteDrafts) {
      const original = featureById.get(draft.target_feature_id);
      if (original) {
        features.push({
          ...original,
          properties: { ...original.properties, _pending_delete: true }
        });
      }
    }

    return { type: "FeatureCollection", features };
  }, [pendingDrafts, layers]);

  // Handle add-point click
  const handleAddPointClick = useCallback(
    (lngLat: { lng: number; lat: number }, shiftKey = false) => {
      if (shiftKey && formDraftId) {
        addPointToDraft(formDraftId, lngLat);
      } else {
        const draftId = addDraftPoint(lngLat);
        setFormDraftId(draftId);
      }
    },
    [addDraftPoint, addPointToDraft, formDraftId]
  );

  // Handle edit-properties click on a canonical feature
  const handleEditPropertiesSelect = useCallback(
    (feature: AtlasFeature | null) => {
      if (!feature) return;
      // Use featureLayerIndex for canonical features; fall back to target_layer
      // (present on drafts), then "settlements" as last resort.
      const targetLayer =
        (feature.properties.target_layer as string | undefined) ??
        featureLayerIndex.get(feature.properties.id) ??
        "settlements";
      const id = addEditDraft(
        feature.properties.id,
        targetLayer as import("./edit/useEditStore").TargetLayer,
        { ...feature.properties }
      );
      setFormDraftId(id);
    },
    [addEditDraft, featureLayerIndex]
  );

  // Open form when selectedDraftId changes externally (e.g. from DraftsPanel)
  useEffect(() => {
    if (selectedDraftId) setFormDraftId(selectedDraftId);
  }, [selectedDraftId]);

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
    if (!map || !tourPlaying || tourPoints.length === 0) {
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
  }, [map, tourPlaying, tourPoints, tourStep, tourSpeed, anchors]);

  // Reset map bearing to north whenever the tour stops playing.
  useEffect(() => {
    if (!map || tourPlaying) return;
    if (map.getBearing() !== 0) {
      map.easeTo({ bearing: 0, duration: 200, essential: true });
    }
    setHighlightedAnchorId(null);
  }, [map, tourPlaying]);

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
      } else if (editMode === "move_point" && feature) {
        if (feature.geometry.type === "Point") {
          setMoveTarget(feature);
        }
      } else if (editMode === "propose_delete" && feature) {
        setDeleteTarget(feature);
      } else if (editMode !== "add_point" && editMode !== "draw_line" && editMode !== "draw_polygon") {
        setSelectedFeature(feature);
      }
    },
    [editMode, handleEditPropertiesSelect]
  );

  // Called by MoveConfirmModal on confirm
  const handleMoveConfirm = useCallback(
    (reason: string) => {
      if (!moveTarget || moveTarget.geometry.type !== "Point") return;
      const coords = moveTarget.geometry.coordinates as [number, number];
      addMoveDraft(
        moveTarget.properties.id,
        coords,
        coords,
        reason
      );
      setMoveTarget(null);
    },
    [moveTarget, addMoveDraft]
  );

  // Called by DeleteConfirmModal on confirm
  const handleDeleteConfirm = useCallback(
    (reason: string) => {
      if (!deleteTarget) return;
      // Use featureLayerIndex for canonical features; fall back to target_layer then "settlements".
      const targetLayer =
        (deleteTarget.properties.target_layer as string | undefined) ??
        featureLayerIndex.get(deleteTarget.properties.id) ??
        "settlements";
      addDeleteProposalDraft(
        deleteTarget.properties.id,
        targetLayer as TargetLayer,
        reason
      );
      setDeleteTarget(null);
    },
    [deleteTarget, addDeleteProposalDraft, featureLayerIndex]
  );

  // Called by DrawingLayer when a line drawing is finalized
  const handleLineFinished = useCallback(
    (coords: [number, number][], targetLayer: LineTargetLayer) => {
      const id = addLineDraft(coords, targetLayer, {});
      setLineDraftId(id);
    },
    [addLineDraft]
  );

  // Called by DrawingLayer when a polygon drawing is finalized
  const handlePolygonFinished = useCallback(
    (ring: [number, number][], targetLayer: PolygonTargetLayer) => {
      const id = addPolygonDraft(ring, targetLayer, {});
      setPolygonDraftId(id);
    },
    [addPolygonDraft]
  );

  // Called by DrawingLayer when "Add part" is clicked
  const handleAddPart = useCallback(
    (coords: [number, number][], _mode: "draw_line" | "draw_polygon") => {
      const activeDraftId = lineDraftId ?? polygonDraftId;
      if (activeDraftId) {
        addPartToDraft(activeDraftId, coords);
      }
    },
    [addPartToDraft, lineDraftId, polygonDraftId]
  );

  // Focus preset handler — uses map ref to flyTo or fitBounds
  const handleFocus = useCallback(
    (presetKey: string) => {
      if (!map) return;
      const preset: FocusPreset | undefined =
        FOCUS_PRESETS[presetKey as keyof typeof FOCUS_PRESETS];
      if (!preset) return;
      if (preset.bbox) {
        const [west, south, east, north] = preset.bbox;
        map.fitBounds([[west, south], [east, north]], { padding: 40 });
      } else {
        map.flyTo({ center: preset.center, zoom: preset.zoom });
      }
    },
    [map]
  );

  return (
    <div className="app-shell">
      <a className="skip-link" href="#map-region">
        Skip to map
      </a>
      <aside className="sidebar">
        <h1>Periklean Athens Atlas</h1>
        <p className="subtitle">
          An evidence-graded atlas of Athens and Attica in the 5th century BCE — every wall,
          sanctuary, and road mapped with its scholarly evidence weight.
        </p>
        <LayerToggle
          visibility={visibility}
          onChange={setVisibility}
          onFocus={handleFocus}
        />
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
        <StubsPanel sourcesById={sourcesById} stubs={stubs} />
        {!selectedFeature && (
          <FeaturePanel
            feature={null}
            sourcesById={sourcesById}
            highlightedAnchorId={highlightedAnchorId}
            relations={relations}
          />
        )}
        {error && <p className="error">{error}</p>}
        {!contributeMode && (
          <a
            href="?contribute=1"
            className="contribute-link"
          >
            Contribute
          </a>
        )}
      </aside>
      <main className="map-shell" id="map-region" tabIndex={-1}>
        {contributeMode && (
          <Suspense fallback={null}>
            <EditToolbar
              onMapPickStart={handleMapPickStart}
              onMapPickEnd={handleMapPickEnd}
              snapEnabled={snapEnabled}
              onSnapToggle={handleSnapToggle}
            />
          </Suspense>
        )}
        {contributeMode && (
          <button
            className="ref-panel-toggle"
            onClick={() => setRefPanelOpen((o) => !o)}
            aria-label={refPanelOpen ? "Close reference panel" : "Open reference panel"}
            title="Reference PDF/image panel"
          >
            📄
          </button>
        )}
        <div className="map-and-ref">
          {showMap ? (
            <ErrorBoundary>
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
                  deleteOverlayCollection={deleteOverlayCollection}
                />
              </Suspense>
            </ErrorBoundary>
          ) : (
            <div className="map-loading">Preparing map...</div>
          )}

          {contributeMode && <MovePointLayer map={map} />}

          {contributeMode && (
            <DrawingLayer
              map={map}
              editMode={editMode}
              onLineFinished={handleLineFinished}
              onPolygonFinished={handlePolygonFinished}
              snapEnabled={snapEnabled}
              onAddPart={handleAddPart}
              activeDraftIdForPart={lineDraftId ?? polygonDraftId}
            />
          )}

          {contributeMode && (
            <EditGeometryLayer map={map} editMode={editMode} layers={layers} />
          )}

          {contributeMode && (
            <Suspense fallback={null}>
              <ReferencePanel open={refPanelOpen} onClose={() => setRefPanelOpen(false)} />
            </Suspense>
          )}

          <FeatureDrawer
            feature={selectedFeature}
            sourcesById={sourcesById}
            highlightedAnchorId={highlightedAnchorId}
            relations={relations}
            onClose={() => setSelectedFeature(null)}
          />
        </div>

        {contributeMode && moveTarget && (
          <Suspense fallback={null}>
            <MoveConfirmModal
              featureId={moveTarget.properties.id}
              featureName={moveTarget.properties.name}
              onConfirm={handleMoveConfirm}
              onCancel={() => setMoveTarget(null)}
            />
          </Suspense>
        )}

        {contributeMode && deleteTarget && (
          <Suspense fallback={null}>
            <DeleteConfirmModal
              featureId={deleteTarget.properties.id}
              featureName={deleteTarget.properties.name}
              onConfirm={handleDeleteConfirm}
              onCancel={() => setDeleteTarget(null)}
            />
          </Suspense>
        )}

        {contributeMode && formDraftId && (
          <Suspense fallback={null}>
            <FeatureForm
              mode={editMode === "edit_properties" ? "edit_properties" : "add_point"}
              draftId={formDraftId}
              sourcesById={sourcesById}
              existingFeatureIds={allFeatureIds}
              onClose={() => setFormDraftId(null)}
            />
          </Suspense>
        )}

        {contributeMode && lineDraftId && (
          <Suspense fallback={null}>
            <LineFeatureForm
              draftId={lineDraftId}
              sourcesById={sourcesById}
              existingFeatureIds={allFeatureIds}
              onClose={() => setLineDraftId(null)}
            />
          </Suspense>
        )}

        {contributeMode && polygonDraftId && (
          <Suspense fallback={null}>
            <PolygonFeatureForm
              draftId={polygonDraftId}
              sourcesById={sourcesById}
              existingFeatureIds={allFeatureIds}
              onClose={() => setPolygonDraftId(null)}
            />
          </Suspense>
        )}

        {contributeMode && editMode === "edit_relations" && (
          <Suspense fallback={null}>
            <RelationsEditor
              sourcesById={sourcesById}
              layers={layers}
              stubs={stubs}
              narrativeEntities={narrativeEntities}
              selectedFeature={selectedFeature}
            />
          </Suspense>
        )}
      </main>
    </div>
  );
}
