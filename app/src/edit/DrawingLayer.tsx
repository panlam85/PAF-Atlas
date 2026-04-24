/**
 * DrawingLayer — handles in-progress line and polygon drawing on the MapLibre map.
 *
 * Drawing UX (no external library — rolled our own):
 *  - Click map → add vertex to in-progress ring
 *  - Backspace → remove last vertex (undo)
 *  - Double-click OR Enter → finish (opens form)
 *  - Escape → cancel (discard vertices)
 *  - Polygon: clicking near the first vertex (<15 px screen-space) also finishes
 *
 * The in-progress path is rendered as a temporary GeoJSON source (magenta).
 * On finish, calls onLineFinished or onPolygonFinished with the final coordinates.
 * The permanent draft is created by the parent (App.tsx) so this component stays stateless
 * with respect to the Zustand store.
 *
 * Default target layers:
 *  - draw_line → "defense" (user can change in LineFeatureForm)
 *  - draw_polygon → "terrain"  (user can change in PolygonFeatureForm)
 */

import { useEffect, useRef, useCallback, useState } from "react";
import maplibregl, { type Map, type MapMouseEvent } from "maplibre-gl";
import type { FeatureCollection } from "geojson";
import type { EditMode, LineTargetLayer, PolygonTargetLayer } from "./useEditStore";

const DRAW_SOURCE = "draw-in-progress";
const DRAW_LINE_LAYER = "draw-line-layer";
const DRAW_VERTEX_LAYER = "draw-vertex-layer";
const DRAW_FILL_LAYER = "draw-fill-layer";
const SNAP_DISTANCE_PX = 15;

// ---- Snap utilities -------------------------------------------------------

/**
 * Return the nearest point on a line segment [a, b] to point p.
 * All coords are screen pixels [x, y].
 */
function nearestPointOnSegment(
  px: number, py: number,
  ax: number, ay: number,
  bx: number, by: number
): [number, number] {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return [ax, ay];
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return [ax + t * dx, ay + t * dy];
}

/**
 * Compute pixel distance between two screen points.
 */
function screenDist(ax: number, ay: number, bx: number, by: number): number {
  return Math.sqrt((ax - bx) ** 2 + (ay - by) ** 2);
}

// Shoelace formula — returns positive area if CCW, negative if CW
function signedArea(ring: [number, number][]): number {
  let area = 0;
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = ring[i]!;
    const [x2, y2] = ring[(i + 1) % n]!;
    area += (x2 - x1) * (y2 + y1);
  }
  return area / 2;
}

// Ensure exterior ring is CCW (positive signed area in geographic coords)
function ensureCCW(ring: [number, number][]): [number, number][] {
  return signedArea(ring) > 0 ? [...ring].reverse() : ring;
}

type Props = {
  map: Map | null;
  editMode: EditMode;
  onLineFinished: (coords: [number, number][], targetLayer: LineTargetLayer) => void;
  onPolygonFinished: (ring: [number, number][], targetLayer: PolygonTargetLayer) => void;
  /** When true, mousemove snaps cursor to nearest vertex or segment within SNAP_DISTANCE_PX. */
  snapEnabled?: boolean;
  /**
   * Called when the user clicks "Add part" during drawing.
   * Receives the finished coords of the current part; the parent should call
   * addPartToDraft(draftId, coords) to extend an existing draft.
   * After this call, drawing resets for the next part.
   */
  onAddPart?: (coords: [number, number][], mode: "draw_line" | "draw_polygon") => void;
  /** The currently active draft ID that "Add part" should extend. */
  activeDraftIdForPart?: string | null;
};

export default function DrawingLayer({
  map,
  editMode,
  onLineFinished,
  onPolygonFinished,
  snapEnabled = false,
  onAddPart,
  activeDraftIdForPart
}: Props) {
  const verticesRef = useRef<[number, number][]>([]);
  const isDrawing = editMode === "draw_line" || editMode === "draw_polygon";
  const editModeRef = useRef<EditMode>(editMode);
  // Track vertex count in state so we can conditionally render "Add part" button
  const [vertexCount, setVertexCount] = useState(0);
  const snapEnabledRef = useRef(snapEnabled);
  // snappedLngLat holds the current snapped position (null = no snap active)
  const snappedLngLatRef = useRef<[number, number] | null>(null);
  // MapLibre marker used as the snap crosshair indicator
  const snapMarkerRef = useRef<maplibregl.Marker | null>(null);

  // Keep refs current so stable event handlers read latest values
  useEffect(() => { editModeRef.current = editMode; }, [editMode]);
  useEffect(() => { snapEnabledRef.current = snapEnabled; }, [snapEnabled]);

  const finishOnLineFinishedRef = useRef(onLineFinished);
  const finishOnPolygonFinishedRef = useRef(onPolygonFinished);
  useEffect(() => { finishOnLineFinishedRef.current = onLineFinished; }, [onLineFinished]);
  useEffect(() => { finishOnPolygonFinishedRef.current = onPolygonFinished; }, [onPolygonFinished]);
  const onAddPartRef = useRef(onAddPart);
  useEffect(() => { onAddPartRef.current = onAddPart; }, [onAddPart]);

  // Reset vertices + snap indicator when mode exits drawing
  useEffect(() => {
    if (!isDrawing) {
      verticesRef.current = [];
      setVertexCount(0);
      snappedLngLatRef.current = null;
      if (snapMarkerRef.current) {
        snapMarkerRef.current.remove();
        snapMarkerRef.current = null;
      }
      updateDraw(map);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDrawing, map]);

  function updateDraw(m: Map | null) {
    if (!m) return;
    // MapLibre's style can briefly be unavailable during init/hot-reload.
    // Bail here rather than crash on m.getLayer / getSource.
    if (!m.isStyleLoaded()) {
      m.once("load", () => updateDraw(m));
      return;
    }
    const verts = verticesRef.current;
    setVertexCount(verts.length);
    const mode = editModeRef.current;

    const features: FeatureCollection["features"] = [];

    if (verts.length >= 2) {
      if (mode === "draw_polygon" && verts.length >= 3) {
        // Draw closed polygon preview
        features.push({
          type: "Feature" as const,
          geometry: { type: "Polygon" as const, coordinates: [[...verts, verts[0]!]] },
          properties: {}
        });
      } else {
        // Draw line preview
        features.push({
          type: "Feature" as const,
          geometry: { type: "LineString" as const, coordinates: verts },
          properties: {}
        });
      }
    }

    // Vertices as points
    if (verts.length > 0) {
      features.push({
        type: "Feature" as const,
        geometry: { type: "MultiPoint" as const, coordinates: verts },
        properties: {}
      });
    }

    const data: FeatureCollection = { type: "FeatureCollection", features };

    const existing = m.getSource(DRAW_SOURCE);
    if (existing && "setData" in (existing as object)) {
      (existing as unknown as { setData: (d: FeatureCollection) => void }).setData(data);
    } else {
      m.addSource(DRAW_SOURCE, { type: "geojson", data });
      // Fill layer for polygon preview
      if (!m.getLayer(DRAW_FILL_LAYER)) {
        m.addLayer({
          id: DRAW_FILL_LAYER,
          type: "fill",
          source: DRAW_SOURCE,
          filter: ["==", "$type", "Polygon"],
          paint: {
            "fill-color": "#d946ef",
            "fill-opacity": 0.15
          }
        } as never);
      }
      // Line layer
      if (!m.getLayer(DRAW_LINE_LAYER)) {
        m.addLayer({
          id: DRAW_LINE_LAYER,
          type: "line",
          source: DRAW_SOURCE,
          filter: ["in", "$type", "LineString", "Polygon"],
          paint: {
            "line-color": "#d946ef",
            "line-width": 2,
            "line-dasharray": [2, 2]
          }
        } as never);
      }
      // Vertex circles
      if (!m.getLayer(DRAW_VERTEX_LAYER)) {
        m.addLayer({
          id: DRAW_VERTEX_LAYER,
          type: "circle",
          source: DRAW_SOURCE,
          filter: ["==", "$type", "Point"],
          paint: {
            "circle-color": "#d946ef",
            "circle-radius": 5,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 1.5
          }
        } as never);
      }
    }
  }

  function finishDrawing() {
    const verts = verticesRef.current;
    const mode = editModeRef.current;
    if (verts.length < 2) return; // nothing to finish

    if (mode === "draw_line" && verts.length >= 2) {
      finishOnLineFinishedRef.current([...verts], "defense");
      verticesRef.current = [];
      updateDraw(map);
    } else if (mode === "draw_polygon" && verts.length >= 3) {
      const ring = ensureCCW([...verts]);
      finishOnPolygonFinishedRef.current(ring, "terrain");
      verticesRef.current = [];
      updateDraw(map);
    }
  }

  /**
   * Compute the best snap position for the current cursor screen point.
   * Scans all rendered features within the viewport:
   *   1. Vertex snap (nearest vertex within SNAP_DISTANCE_PX)
   *   2. Segment snap (nearest point on a segment within SNAP_DISTANCE_PX)
   * Returns null if no snap candidate is close enough.
   */
  function computeSnap(m: Map, screenX: number, screenY: number): [number, number] | null {
    const features = m.queryRenderedFeatures(undefined, {});
    let bestDist = SNAP_DISTANCE_PX;
    let bestLngLat: [number, number] | null = null;

    for (const f of features) {
      const geom = f.geometry;
      if (!geom) continue;

      let ringsList: [number, number][][] = [];
      if (geom.type === "LineString") {
        ringsList = [geom.coordinates as [number, number][]];
      } else if (geom.type === "MultiLineString") {
        ringsList = geom.coordinates as [number, number][][];
      } else if (geom.type === "Polygon") {
        ringsList = geom.coordinates as [number, number][][];
      } else if (geom.type === "MultiPolygon") {
        for (const poly of geom.coordinates) {
          ringsList.push(...(poly as [number, number][][]));
        }
      } else if (geom.type === "Point") {
        const pt = geom.coordinates as [number, number];
        const screen = m.project(pt);
        const d = screenDist(screenX, screenY, screen.x, screen.y);
        if (d < bestDist) { bestDist = d; bestLngLat = pt; }
        continue;
      } else if (geom.type === "MultiPoint") {
        for (const pt of geom.coordinates as [number, number][]) {
          const screen = m.project(pt);
          const d = screenDist(screenX, screenY, screen.x, screen.y);
          if (d < bestDist) { bestDist = d; bestLngLat = pt; }
        }
        continue;
      }

      for (const ring of ringsList) {
        for (let i = 0; i < ring.length; i++) {
          const coord = ring[i];
          if (!coord) continue;
          // Vertex snap
          const screen = m.project(coord);
          const d = screenDist(screenX, screenY, screen.x, screen.y);
          if (d < bestDist) { bestDist = d; bestLngLat = coord; }

          // Segment snap (to midpoint of segment)
          const nextCoord = ring[i + 1];
          if (!nextCoord) continue;
          const sA = m.project(coord);
          const sB = m.project(nextCoord);
          const [sx, sy] = nearestPointOnSegment(screenX, screenY, sA.x, sA.y, sB.x, sB.y);
          const segDist = screenDist(screenX, screenY, sx, sy);
          if (segDist < bestDist) {
            bestDist = segDist;
            // Unproject the screen snap point back to lnglat
            const unprojected = m.unproject([sx, sy]);
            bestLngLat = [unprojected.lng, unprojected.lat];
          }
        }
      }
    }

    return bestLngLat;
  }

  function updateSnapMarker(m: Map, lngLat: [number, number] | null) {
    if (lngLat === null) {
      if (snapMarkerRef.current) {
        snapMarkerRef.current.remove();
        snapMarkerRef.current = null;
      }
      snappedLngLatRef.current = null;
      return;
    }

    snappedLngLatRef.current = lngLat;

    if (!snapMarkerRef.current) {
      // Build a small crosshair element: white circle with 2px cyan outline
      const el = document.createElement("div");
      el.style.cssText = [
        "width:14px",
        "height:14px",
        "border-radius:50%",
        "background:rgba(255,255,255,0.9)",
        "border:2px solid #06b6d4",
        "box-shadow:0 0 0 1px rgba(0,0,0,0.4)",
        "pointer-events:none"
      ].join(";");

      snapMarkerRef.current = new maplibregl.Marker({ element: el, anchor: "center" })
        .setLngLat(lngLat)
        .addTo(m);
    } else {
      snapMarkerRef.current.setLngLat(lngLat);
    }
  }

  const handleMouseMove = useCallback(
    (e: MapMouseEvent) => {
      const mode = editModeRef.current;
      if (!snapEnabledRef.current) return;
      if (mode !== "draw_line" && mode !== "draw_polygon") return;
      if (!map) return;

      const snapped = computeSnap(map, e.point.x, e.point.y);
      updateSnapMarker(map, snapped);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [map]
  );

  const handleClick = useCallback(
    (e: MapMouseEvent & { originalEvent: MouseEvent }) => {
      const mode = editModeRef.current;
      if (mode !== "draw_line" && mode !== "draw_polygon") return;

      // Check if double-click (originalEvent.detail >= 2)
      // dblclick fires two single clicks first — we finish on the first of the pair
      // so use the dblclick event instead (registered separately below)

      // Use snapped position if snap is enabled and we have a snap candidate
      const raw = e.lngLat;
      const snapped = snapEnabledRef.current ? snappedLngLatRef.current : null;
      const lng = snapped ? snapped[0] : raw.lng;
      const lat = snapped ? snapped[1] : raw.lat;
      const verts = verticesRef.current;

      // Polygon: snap close if near first vertex
      if (mode === "draw_polygon" && verts.length >= 3) {
        const first = verts[0];
        if (first && map) {
          const firstScreen = map.project(first as [number, number]);
          const curScreen = map.project([lng, lat]);
          const dx = firstScreen.x - curScreen.x;
          const dy = firstScreen.y - curScreen.y;
          if (Math.sqrt(dx * dx + dy * dy) < SNAP_DISTANCE_PX) {
            finishDrawing();
            return;
          }
        }
      }

      verticesRef.current = [...verts, [lng, lat]];
      updateDraw(map);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [map]
  );

  const handleDblClick = useCallback(
    (e: MapMouseEvent) => {
      const mode = editModeRef.current;
      if (mode !== "draw_line" && mode !== "draw_polygon") return;
      e.preventDefault(); // prevent zoom
      finishDrawing();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [map]
  );

  // Keyboard handlers (Escape = cancel, Enter = finish, Backspace = undo vertex)
  const handleKeydown = useCallback(
    (e: KeyboardEvent) => {
      const mode = editModeRef.current;
      if (mode !== "draw_line" && mode !== "draw_polygon") return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === "Escape") {
        verticesRef.current = [];
        updateDraw(map);
      } else if (e.key === "Enter") {
        e.preventDefault();
        finishDrawing();
      } else if (e.key === "Backspace") {
        const verts = verticesRef.current;
        if (verts.length > 0) {
          verticesRef.current = verts.slice(0, -1);
          updateDraw(map);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [map]
  );

  useEffect(() => {
    if (!map) return;

    map.on("click", handleClick);
    map.on("dblclick", handleDblClick);
    map.on("mousemove", handleMouseMove);
    window.addEventListener("keydown", handleKeydown);

    return () => {
      map.off("click", handleClick);
      map.off("dblclick", handleDblClick);
      map.off("mousemove", handleMouseMove);
      window.removeEventListener("keydown", handleKeydown);
      // Remove snap marker on cleanup
      if (snapMarkerRef.current) {
        snapMarkerRef.current.remove();
        snapMarkerRef.current = null;
      }
    };
  }, [map, handleClick, handleDblClick, handleKeydown, handleMouseMove]);

  // "Add part" handler — finalizes current vertices as a part, resets for the next
  function handleAddPart() {
    const verts = verticesRef.current;
    const mode = editModeRef.current;
    if (!onAddPartRef.current) return;
    if (mode === "draw_line" && verts.length >= 2) {
      onAddPartRef.current([...verts], "draw_line");
      verticesRef.current = [];
      setVertexCount(0);
      updateDraw(map);
    } else if (mode === "draw_polygon" && verts.length >= 3) {
      const ring = ensureCCW([...verts]);
      onAddPartRef.current(ring, "draw_polygon");
      verticesRef.current = [];
      setVertexCount(0);
      updateDraw(map);
    }
  }

  const showAddPart = isDrawing && onAddPart && activeDraftIdForPart && (
    (editMode === "draw_line" && vertexCount >= 2) ||
    (editMode === "draw_polygon" && vertexCount >= 3)
  );

  if (!showAddPart) return null;

  return (
    <button
      className="drawing-add-part-btn"
      onClick={handleAddPart}
      title="Save current part and draw another part for the same feature"
    >
      + Add part
    </button>
  );
}
