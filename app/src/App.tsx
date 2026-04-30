import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FeatureCollection } from "geojson";
import type { Map as MapLibreMap } from "maplibre-gl";
import { loadLayers } from "./data/loadLayers";
import { loadSourceRegister } from "./data/sourceRegister";
import { loadStubs } from "./data/loadRelations";
import { loadNarrativeEntities } from "./data/loadNarrativeEntities";
import type { AtlasFeature, LayerVisibility, LayersByKey, SourceRegisterRow } from "./data/types";
import type { Stub } from "./data/loadRelations";
import type { NarrativeEntity } from "./data/loadNarrativeEntities";
import { bearingDegrees, nearestAnchorId } from "./map/camera";
import FeaturePanel from "./ui/FeaturePanel";
import FeatureDrawer from "./ui/FeatureDrawer";
import LayerToggle from "./ui/LayerToggle";
import Legend from "./ui/Legend";
import StubsPanel from "./ui/StubsPanel";
import TourControls from "./ui/TourControls";
import FeatureForm from "./edit/FeatureForm";
import LineFeatureForm from "./edit/LineFeatureForm";
import PolygonFeatureForm from "./edit/PolygonFeatureForm";
import RelationsEditor from "./edit/RelationsEditor";
import MoveConfirmModal from "./edit/MoveConfirmModal";
import DeleteConfirmModal from "./edit/DeleteConfirmModal";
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

  // Stubs loaded for relations editor autocomplete
  const [stubs, setStubs] = useState<Stub[]>([]);

  // Narrative entities (mythic figures, deities) for relations autocomplete
  const [narrativeEntities, setNarrativeEntities] = useState<NarrativeEntity[]>([]);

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
    loadStubs()
      .then(setStubs)
      .catch((err) => console.error("Failed loading stubs for relations editor:", err));
  }, []);

  useEffect(() => {
    loadNarrativeEntities()
      .then(setNarrativeEntities)
      .catch((err) => console.error("Failed loading narrative entities for relations editor:", err));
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
  // Includes add_point, add_line, and add_polygon drafts for rendering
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

  // Propose-delete overlay: collect geometries for pending propose_delete drafts
  // and for committed features already flagged proposed_delete: true
  const deleteOverlayCollection = useMemo((): FeatureCollection => {
    const features: FeatureCollection["features"] = [];

    // Build a quick lookup from feature id → feature geometry across all layers
    const featureById = new Map<string, import("geojson").Feature>();
    if (layers) {
      const layerKeys = Object.keys(layers) as Array<keyof LayersByKey>;
      for (const key of layerKeys) {
        for (const f of layers[key].features) {
          if (f.properties?.id) {
            featureById.set(String(f.properties.id), f as import("geojson").Feature);
          }
          // Committed features already flagged proposed_delete
          if (f.properties?.proposed_delete === true) {
            features.push(f as import("geojson").Feature);
          }
        }
      }
    }

    // Pending propose_delete drafts — look up their geometry from layers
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

  // Handle add-point click: create draft and open form
  // Shift+click adds to existing MultiPoint draft instead of creating a new one
  const handleAddPointClick = useCallback(
    (lngLat: { lng: number; lat: number }, shiftKey = false) => {
      if (shiftKey && formDraftId) {
        // Add to existing draft (converts Point → MultiPoint)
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
    // Only move the camera / hijack selection while the tour is actually playing.
    // Previously fired on every re-render — caused feature clicks to reset the
    // view and rotate to the camera-path heading.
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
        // Open move confirmation modal — geometry type must be Point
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
        coords, // initial new position = same; user drags the marker to the new spot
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
      const targetLayer = (deleteTarget.properties.target_layer as string | undefined) ?? "settlements";
      addDeleteProposalDraft(
        deleteTarget.properties.id,
        targetLayer as TargetLayer,
        reason
      );
      setDeleteTarget(null);
    },
    [deleteTarget, addDeleteProposalDraft]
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

  // Called by DrawingLayer when "Add part" is clicked — extends an existing draft
  const handleAddPart = useCallback(
    (coords: [number, number][], _mode: "draw_line" | "draw_polygon") => {
      const activeDraftId = lineDraftId ?? polygonDraftId;
      if (activeDraftId) {
        addPartToDraft(activeDraftId, coords);
      }
    },
    [addPartToDraft, lineDraftId, polygonDraftId]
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
        {!selectedFeature && (
          <FeaturePanel
            feature={null}
            sourcesById={sourcesById}
            highlightedAnchorId={highlightedAnchorId}
          />
        )}
        {error && <p className="error">{error}</p>}
      </aside>
      <main className="map-shell" id="map-region" tabIndex={-1}>
        <Suspense fallback={null}>
          <EditToolbar
            onMapPickStart={handleMapPickStart}
            onMapPickEnd={handleMapPickEnd}
            snapEnabled={snapEnabled}
            onSnapToggle={handleSnapToggle}
          />
        </Suspense>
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
                deleteOverlayCollection={deleteOverlayCollection}
              />
            </Suspense>
          ) : (
            <div className="map-loading">Preparing map...</div>
          )}

          {/* Phase 4: Move-point markers + dashed displacement lines */}
          <MovePointLayer map={map} />

          {/* Phase 4: In-progress line/polygon drawing */}
          <DrawingLayer
            map={map}
            editMode={editMode}
            onLineFinished={handleLineFinished}
            onPolygonFinished={handlePolygonFinished}
            snapEnabled={snapEnabled}
            onAddPart={handleAddPart}
            activeDraftIdForPart={lineDraftId ?? polygonDraftId}
          />

          {/* Phase 5: Vertex editing for committed lines/polygons */}
          <EditGeometryLayer map={map} editMode={editMode} layers={layers} />

          <Suspense fallback={null}>
            <ReferencePanel open={refPanelOpen} onClose={() => setRefPanelOpen(false)} />
          </Suspense>

          <FeatureDrawer
            feature={selectedFeature}
            sourcesById={sourcesById}
            highlightedAnchorId={highlightedAnchorId}
            onClose={() => setSelectedFeature(null)}
          />
        </div>

        {/* Phase 4: Move confirmation modal */}
        {moveTarget && (
          <MoveConfirmModal
            featureId={moveTarget.properties.id}
            featureName={moveTarget.properties.name}
            onConfirm={handleMoveConfirm}
            onCancel={() => setMoveTarget(null)}
          />
        )}

        {/* Phase 4: Delete proposal confirmation modal */}
        {deleteTarget && (
          <DeleteConfirmModal
            featureId={deleteTarget.properties.id}
            featureName={deleteTarget.properties.name}
            onConfirm={handleDeleteConfirm}
            onCancel={() => setDeleteTarget(null)}
          />
        )}

        {/* Existing add-point / edit-properties form */}
        {formDraftId && (
          <FeatureForm
            mode={editMode === "edit_properties" ? "edit_properties" : "add_point"}
            draftId={formDraftId}
            sourcesById={sourcesById}
            existingFeatureIds={allFeatureIds}
            onClose={() => setFormDraftId(null)}
          />
        )}

        {/* Phase 4: Line feature form (opens after drawing finalized) */}
        {lineDraftId && (
          <LineFeatureForm
            draftId={lineDraftId}
            sourcesById={sourcesById}
            existingFeatureIds={allFeatureIds}
            onClose={() => setLineDraftId(null)}
          />
        )}

        {/* Phase 4: Polygon feature form (opens after drawing finalized) */}
        {polygonDraftId && (
          <PolygonFeatureForm
            draftId={polygonDraftId}
            sourcesById={sourcesById}
            existingFeatureIds={allFeatureIds}
            onClose={() => setPolygonDraftId(null)}
          />
        )}

        {/* Phase 4: Relations editor panel (form-only, no map interaction) */}
        {editMode === "edit_relations" && (
          <RelationsEditor
            sourcesById={sourcesById}
            layers={layers}
            stubs={stubs}
            narrativeEntities={narrativeEntities}
            selectedFeature={selectedFeature}
          />
        )}
      </main>
    </div>
  );
}
