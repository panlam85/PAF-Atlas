/**
 * EditGeometryLayer — vertex editing mode for committed LineString/Polygon features.
 *
 * When edit_geometry mode is active:
 *  - Clicking a LineString or Polygon shows its vertices as draggable handles
 *  - Drag a vertex → emits an EditGeometryDraft 'move' edit
 *  - Right-click a vertex → context menu: "Remove vertex"
 *  - Click between two vertices on a segment → "Insert vertex here"
 *  - Original geometry rendered in muted magenta dashed (semi-transparent)
 *  - Modified geometry rendered in solid bright magenta
 *
 * All edits are accumulated into a single EditGeometryDraft per target feature.
 * Revert is available from DraftsPanel.
 *
 * Renders using MapLibre sources/layers, with DOM markers for vertex handles.
 */

import { useEffect, useRef, useCallback } from "react";
import maplibregl, { type Map, type MapMouseEvent } from "maplibre-gl";
import type { FeatureCollection, LineString, Polygon, MultiLineString, MultiPolygon, Feature } from "geojson";
import type { EditMode, TargetLayer, VertexAddress, EditGeometryDraft } from "./useEditStore";
import { useEditStore } from "./useEditStore";
import type { LayersByKey } from "../data/types";

const EDIT_GEOM_ORIGINAL_SOURCE = "edit-geom-original";
const EDIT_GEOM_MODIFIED_SOURCE = "edit-geom-modified";
const EDIT_GEOM_ORIGINAL_LAYER = "edit-geom-original-line";
const EDIT_GEOM_MODIFIED_LAYER = "edit-geom-modified-line";
const VERTEX_HIT_PX = 12;
const SEGMENT_HIT_PX = 10;

// ---- Geometry helpers -------------------------------------------------------

type SupportedGeom = LineString | Polygon | MultiLineString | MultiPolygon;

/**
 * Extract all rings from a geometry as a 3D array: [part][ring][coord].
 * LineString → [[ring]]; Polygon → [[rings...]];
 * MultiLineString → [[ring], [ring], ...]; MultiPolygon → [[rings...], ...]
 */
function extractParts(geom: SupportedGeom): [number, number][][][] {
  switch (geom.type) {
    case "LineString":
      return [[geom.coordinates as [number, number][]]];
    case "Polygon":
      return [geom.coordinates as [number, number][][]];
    case "MultiLineString":
      return (geom.coordinates as [number, number][][]).map((line) => [line]);
    case "MultiPolygon":
      return geom.coordinates as [number, number][][][];
  }
}

/** Flatten all rings across all parts for vertex rendering (returns ring + addresses). */
function extractRingsWithAddresses(geom: SupportedGeom): Array<{
  coords: [number, number][];
  part_index: number;
  ring_index: number;
}> {
  const parts = extractParts(geom);
  const result: Array<{ coords: [number, number][]; part_index: number; ring_index: number }> = [];
  for (let pi = 0; pi < parts.length; pi++) {
    const rings = parts[pi]!;
    for (let ri = 0; ri < rings.length; ri++) {
      result.push({ coords: rings[ri]!, part_index: pi, ring_index: ri });
    }
  }
  return result;
}

function buildModifiedGeometry(
  original: SupportedGeom,
  edits: EditGeometryDraft["edits"]
): SupportedGeom {
  const parts = extractParts(original).map((p) => p.map((r) => [...r] as [number, number][]));

  for (const edit of edits) {
    const { part_index = 0, ring_index = 0, vertex_index } = edit.address;
    const part = parts[part_index];
    if (!part) continue;
    const ring = part[ring_index];
    if (!ring) continue;

    if (edit.kind === "move" && edit.new_lnglat) {
      ring[vertex_index] = edit.new_lnglat;
    } else if (edit.kind === "remove") {
      ring.splice(vertex_index, 1);
    } else if (edit.kind === "insert" && edit.new_lnglat) {
      ring.splice(vertex_index + 1, 0, edit.new_lnglat);
    }
  }

  switch (original.type) {
    case "LineString":
      return { type: "LineString", coordinates: parts[0]?.[0] ?? [] };
    case "MultiLineString":
      return { type: "MultiLineString", coordinates: parts.map((p) => p[0] ?? []) };
    case "Polygon":
      return { type: "Polygon", coordinates: parts[0] ?? [] };
    case "MultiPolygon":
      return { type: "MultiPolygon", coordinates: parts };
  }
}

function screenDist(ax: number, ay: number, bx: number, by: number): number {
  return Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2);
}

function nearestPointOnSegment(
  px: number, py: number,
  ax: number, ay: number,
  bx: number, by: number
): { point: [number, number]; t: number } {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return { point: [ax, ay], t: 0 };
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return { point: [ax + t * dx, ay + t * dy], t };
}

// ---- Types ------------------------------------------------------------------

interface VertexHandle {
  address: VertexAddress;
  lnglat: [number, number];
  marker: maplibregl.Marker;
}

type Props = {
  map: Map | null;
  editMode: EditMode;
  layers: LayersByKey | null;
};

// ---- Component --------------------------------------------------------------

export default function EditGeometryLayer({ map, editMode, layers }: Props) {
  const appendVertexEdit = useEditStore((s) => s.appendVertexEdit);
  const pendingDrafts = useEditStore((s) => s.pendingDrafts);

  const isActive = editMode === "edit_geometry";
  const editModeRef = useRef<EditMode>(editMode);
  useEffect(() => { editModeRef.current = editMode; }, [editMode]);

  // Currently selected feature for vertex editing
  const activeFeatureRef = useRef<{
    id: string;
    layer: TargetLayer;
    original: SupportedGeom;
  } | null>(null);

  const vertexHandlesRef = useRef<VertexHandle[]>([]);
  const contextMenuRef = useRef<HTMLDivElement | null>(null);

  // ---- Cleanup helpers ------------------------------------------------------

  function clearVertexHandles() {
    for (const h of vertexHandlesRef.current) {
      h.marker.remove();
    }
    vertexHandlesRef.current = [];
  }

  function clearContextMenu() {
    if (contextMenuRef.current) {
      contextMenuRef.current.remove();
      contextMenuRef.current = null;
    }
  }

  function clearEditGeomLayers(m: Map) {
    // Guard against style-not-ready transitions (React unmount, hot reload).
    if (!m.isStyleLoaded()) return;
    try {
      if (m.getLayer(EDIT_GEOM_ORIGINAL_LAYER)) m.removeLayer(EDIT_GEOM_ORIGINAL_LAYER);
      if (m.getLayer(EDIT_GEOM_MODIFIED_LAYER)) m.removeLayer(EDIT_GEOM_MODIFIED_LAYER);
      if (m.getSource(EDIT_GEOM_ORIGINAL_SOURCE)) m.removeSource(EDIT_GEOM_ORIGINAL_SOURCE);
      if (m.getSource(EDIT_GEOM_MODIFIED_SOURCE)) m.removeSource(EDIT_GEOM_MODIFIED_SOURCE);
    } catch {
      /* style transitioning — ignore */
    }
  }

  // ---- Sync modified geometry layer when drafts change ---------------------

  useEffect(() => {
    if (!map || !activeFeatureRef.current) return;
    if (!map.isStyleLoaded()) return;
    const { id, original } = activeFeatureRef.current;

    // Find edit_geometry draft for this feature
    const draft = pendingDrafts.find(
      (d): d is EditGeometryDraft =>
        d.kind === "edit_geometry" && d.target_feature_id === id
    );

    const modified = draft ? buildModifiedGeometry(original, draft.edits) : original;

    const modifiedFeature: Feature = {
      type: "Feature",
      geometry: modified,
      properties: {}
    };
    const fc: FeatureCollection = { type: "FeatureCollection", features: [modifiedFeature] };

    try {
      const src = map.getSource(EDIT_GEOM_MODIFIED_SOURCE);
      if (src && "setData" in (src as object)) {
        (src as unknown as { setData: (d: FeatureCollection) => void }).setData(fc);
      }
    } catch {
      /* style transitioning — ignore */
    }

    // Re-render vertex handles at updated positions
    renderVertexHandles(map, modified, activeFeatureRef.current.layer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingDrafts, map]);

  // ---- Vertex handle rendering ----------------------------------------------

  function renderVertexHandles(m: Map, geom: SupportedGeom, _layer: TargetLayer) {
    clearVertexHandles();
    const ringsWithAddrs = extractRingsWithAddresses(geom);

    ringsWithAddrs.forEach(({ coords: ring, part_index: partIndex, ring_index: ringIndex }) => {
      ring.forEach((coord, vertexIndex) => {
        const el = document.createElement("div");
        el.style.cssText = [
          "width:10px",
          "height:10px",
          "border-radius:50%",
          "background:#d946ef",
          "border:2px solid #fff",
          "cursor:grab",
          "pointer-events:all",
          "box-shadow:0 0 0 1px rgba(0,0,0,0.4)"
        ].join(";");

        const marker = new maplibregl.Marker({ element: el, anchor: "center", draggable: true })
          .setLngLat(coord)
          .addTo(m);

        const address: VertexAddress = { part_index: partIndex, ring_index: ringIndex, vertex_index: vertexIndex };
        const handle: VertexHandle = { address, lnglat: [...coord] as [number, number], marker };

        // Drag end → emit move edit
        marker.on("dragend", () => {
          const newPos = marker.getLngLat();
          const newLngLat: [number, number] = [newPos.lng, newPos.lat];
          if (!activeFeatureRef.current) return;
          const { id, layer } = activeFeatureRef.current;
          appendVertexEdit(id, layer, {
            kind: "move",
            address,
            new_lnglat: newLngLat,
            original_lnglat: handle.lnglat
          });
        });

        // Right-click → remove vertex context menu
        el.addEventListener("contextmenu", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          showContextMenu(ev.clientX, ev.clientY, () => {
            if (!activeFeatureRef.current) return;
            const { id, layer } = activeFeatureRef.current;
            appendVertexEdit(id, layer, {
              kind: "remove",
              address,
              original_lnglat: handle.lnglat
            });
          });
        });

        vertexHandlesRef.current.push(handle);
      });
    });
  }

  function showContextMenu(x: number, y: number, onRemove: () => void) {
    clearContextMenu();
    const menu = document.createElement("div");
    menu.style.cssText = [
      "position:fixed",
      `left:${x}px`,
      `top:${y}px`,
      "background:#1e1b2e",
      "border:1px solid #7c3aed",
      "border-radius:4px",
      "padding:4px 0",
      "z-index:9999",
      "min-width:140px",
      "box-shadow:0 4px 12px rgba(0,0,0,0.5)"
    ].join(";");

    const btn = document.createElement("button");
    btn.textContent = "Remove vertex";
    btn.style.cssText = [
      "display:block",
      "width:100%",
      "padding:6px 12px",
      "background:none",
      "border:none",
      "color:#f4a7d0",
      "cursor:pointer",
      "text-align:left",
      "font-size:13px"
    ].join(";");
    btn.onmouseenter = () => { btn.style.background = "#3b1f6e"; };
    btn.onmouseleave = () => { btn.style.background = "none"; };
    btn.onclick = () => {
      onRemove();
      clearContextMenu();
    };

    menu.appendChild(btn);
    document.body.appendChild(menu);
    contextMenuRef.current = menu;

    // Close on outside click
    const closeHandler = () => { clearContextMenu(); document.removeEventListener("click", closeHandler); };
    setTimeout(() => document.addEventListener("click", closeHandler), 0);
  }

  // ---- Select feature for editing ------------------------------------------

  const handleMapClick = useCallback(
    (e: MapMouseEvent) => {
      const mode = editModeRef.current;
      if (mode !== "edit_geometry") return;
      if (!map || !layers) return;
      clearContextMenu();

      // Check for segment insert click (not on a vertex handle — those catch their own clicks)
      const feat = activeFeatureRef.current;
      if (feat) {
        const geom = feat.original;
        // Check if we're near a segment midpoint (not near a vertex)
        const ringsWithAddrs = extractRingsWithAddresses(geom);
        let nearVertex = false;
        let bestSegment: { address: VertexAddress; insertPoint: [number, number] } | null = null;
        let bestSegDist = SEGMENT_HIT_PX;

        for (const { coords: ring, part_index: pi, ring_index: ri } of ringsWithAddrs) {
          for (let vi = 0; vi < ring.length; vi++) {
            const coord = ring[vi];
            if (!coord) continue;
            const screen = map.project(coord);
            const vDist = screenDist(e.point.x, e.point.y, screen.x, screen.y);
            if (vDist < VERTEX_HIT_PX) {
              nearVertex = true;
              break;
            }
            const nextCoord = ring[vi + 1];
            if (!nextCoord) continue;
            const sA = map.project(coord);
            const sB = map.project(nextCoord);
            const { point: segPt, t } = nearestPointOnSegment(
              e.point.x, e.point.y, sA.x, sA.y, sB.x, sB.y
            );
            const segDist = screenDist(e.point.x, e.point.y, segPt[0], segPt[1]);
            if (segDist < bestSegDist && t > 0.1 && t < 0.9) {
              bestSegDist = segDist;
              const unproj = map.unproject(segPt as [number, number]);
              bestSegment = {
                address: { part_index: pi, ring_index: ri, vertex_index: vi },
                insertPoint: [unproj.lng, unproj.lat]
              };
            }
          }
          if (nearVertex) break;
        }

        if (!nearVertex && bestSegment) {
          appendVertexEdit(feat.id, feat.layer, {
            kind: "insert",
            address: bestSegment.address,
            new_lnglat: bestSegment.insertPoint
          });
          return;
        }

        if (!nearVertex) {
          // Click in empty space — deselect
          clearVertexHandles();
          clearEditGeomLayers(map);
          activeFeatureRef.current = null;
          return;
        }

        return; // clicking on a vertex — handled by the handle's dragend
      }

      // No active feature — select one.
      // NOTE: "roads-line" is intentionally excluded. Roads are not yet added to TargetLayer
      // or LineTargetLayer, so clicking a road would stamp target_layer: "infrastructure" and
      // ingest would fail to find the road's id in infrastructure.geojson. Enable roads once
      // "roads" is added to TargetLayer + LineTargetLayer and a roads.geojson layer exists.
      const lineLayerIds = ["defense-line", "hydrology-line", "infrastructure-circle",
        "terrain-fill", "battlefields-fill"];
      const match = map.queryRenderedFeatures(e.point, { layers: lineLayerIds })[0];
      if (!match) return;

      const geomType = match.geometry.type;
      const isLineLike = geomType === "LineString" || geomType === "MultiLineString";
      const isPolyLike = geomType === "Polygon" || geomType === "MultiPolygon";
      if (!isLineLike && !isPolyLike) return;

      const featureId = String(match.properties?.id ?? "");
      if (!featureId) return;

      // Determine target layer.
      // NOTE: "roads-line" is absent here for the same reason as above — see lineLayerIds comment.
      const layerIdToTargetLayer: Record<string, TargetLayer> = {
        "defense-line": "defense",
        "hydrology-line": "hydrology",
        "infrastructure-circle": "infrastructure",
        "terrain-fill": "terrain",
        "battlefields-fill": "battlefields"
      };
      const targetLayer = layerIdToTargetLayer[match.layer.id] ?? "defense";
      const geom = match.geometry as SupportedGeom;

      activeFeatureRef.current = { id: featureId, layer: targetLayer, original: geom };

      // Render original geometry muted
      const originalFeature: Feature = { type: "Feature", geometry: geom, properties: {} };
      const originalFc: FeatureCollection = { type: "FeatureCollection", features: [originalFeature] };

      // Find modified geometry from existing drafts
      const draft = useEditStore.getState().pendingDrafts.find(
        (d): d is EditGeometryDraft =>
          d.kind === "edit_geometry" && d.target_feature_id === featureId
      );
      const modified = draft ? buildModifiedGeometry(geom, draft.edits) : geom;
      const modifiedFeature: Feature = { type: "Feature", geometry: modified, properties: {} };
      const modifiedFc: FeatureCollection = { type: "FeatureCollection", features: [modifiedFeature] };

      // Add sources and layers
      const existingOrigSrc = map.getSource(EDIT_GEOM_ORIGINAL_SOURCE);
      if (existingOrigSrc && "setData" in (existingOrigSrc as object)) {
        (existingOrigSrc as unknown as { setData: (d: FeatureCollection) => void }).setData(originalFc);
      } else {
        if (existingOrigSrc) {
          if (map.getLayer(EDIT_GEOM_ORIGINAL_LAYER)) map.removeLayer(EDIT_GEOM_ORIGINAL_LAYER);
          map.removeSource(EDIT_GEOM_ORIGINAL_SOURCE);
        }
        map.addSource(EDIT_GEOM_ORIGINAL_SOURCE, { type: "geojson", data: originalFc });
        map.addLayer({
          id: EDIT_GEOM_ORIGINAL_LAYER,
          type: "line",
          source: EDIT_GEOM_ORIGINAL_SOURCE,
          paint: {
            "line-color": "#d946ef",
            "line-width": 2,
            "line-dasharray": [3, 2],
            "line-opacity": 0.4
          }
        } as never);
      }

      const existingModSrc = map.getSource(EDIT_GEOM_MODIFIED_SOURCE);
      if (existingModSrc && "setData" in (existingModSrc as object)) {
        (existingModSrc as unknown as { setData: (d: FeatureCollection) => void }).setData(modifiedFc);
      } else {
        if (existingModSrc) {
          if (map.getLayer(EDIT_GEOM_MODIFIED_LAYER)) map.removeLayer(EDIT_GEOM_MODIFIED_LAYER);
          map.removeSource(EDIT_GEOM_MODIFIED_SOURCE);
        }
        map.addSource(EDIT_GEOM_MODIFIED_SOURCE, { type: "geojson", data: modifiedFc });
        map.addLayer({
          id: EDIT_GEOM_MODIFIED_LAYER,
          type: "line",
          source: EDIT_GEOM_MODIFIED_SOURCE,
          paint: {
            "line-color": "#d946ef",
            "line-width": 2.5,
            "line-opacity": 1
          }
        } as never);
      }

      renderVertexHandles(map, modified, targetLayer);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [map, layers, appendVertexEdit]
  );

  // ---- Mode change cleanup --------------------------------------------------

  useEffect(() => {
    if (!isActive && map) {
      clearVertexHandles();
      clearContextMenu();
      clearEditGeomLayers(map);
      activeFeatureRef.current = null;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, map]);

  // ---- Event registration --------------------------------------------------

  useEffect(() => {
    if (!map) return;
    map.on("click", handleMapClick);
    return () => {
      map.off("click", handleMapClick);
      clearVertexHandles();
      clearContextMenu();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, handleMapClick]);

  return null;
}
