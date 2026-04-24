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

import { useEffect, useRef, useCallback } from "react";
import type { Map, MapMouseEvent } from "maplibre-gl";
import type { FeatureCollection } from "geojson";
import type { EditMode, LineTargetLayer, PolygonTargetLayer } from "./useEditStore";

const DRAW_SOURCE = "draw-in-progress";
const DRAW_LINE_LAYER = "draw-line-layer";
const DRAW_VERTEX_LAYER = "draw-vertex-layer";
const DRAW_FILL_LAYER = "draw-fill-layer";
const SNAP_DISTANCE_PX = 15;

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
};

export default function DrawingLayer({ map, editMode, onLineFinished, onPolygonFinished }: Props) {
  const verticesRef = useRef<[number, number][]>([]);
  const isDrawing = editMode === "draw_line" || editMode === "draw_polygon";
  const editModeRef = useRef<EditMode>(editMode);

  // Keep ref current so stable event handlers read latest mode
  useEffect(() => {
    editModeRef.current = editMode;
  }, [editMode]);

  const finishOnLineFinishedRef = useRef(onLineFinished);
  const finishOnPolygonFinishedRef = useRef(onPolygonFinished);
  useEffect(() => { finishOnLineFinishedRef.current = onLineFinished; }, [onLineFinished]);
  useEffect(() => { finishOnPolygonFinishedRef.current = onPolygonFinished; }, [onPolygonFinished]);

  // Reset vertices when mode exits drawing
  useEffect(() => {
    if (!isDrawing) {
      verticesRef.current = [];
      updateDraw(map);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDrawing, map]);

  function updateDraw(m: Map | null) {
    if (!m) return;
    const verts = verticesRef.current;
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

  const handleClick = useCallback(
    (e: MapMouseEvent & { originalEvent: MouseEvent }) => {
      const mode = editModeRef.current;
      if (mode !== "draw_line" && mode !== "draw_polygon") return;

      // Check if double-click (originalEvent.detail >= 2)
      // dblclick fires two single clicks first — we finish on the first of the pair
      // so use the dblclick event instead (registered separately below)

      const { lng, lat } = e.lngLat;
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
    window.addEventListener("keydown", handleKeydown);

    return () => {
      map.off("click", handleClick);
      map.off("dblclick", handleDblClick);
      window.removeEventListener("keydown", handleKeydown);
    };
  }, [map, handleClick, handleDblClick, handleKeydown]);

  return null;
}
