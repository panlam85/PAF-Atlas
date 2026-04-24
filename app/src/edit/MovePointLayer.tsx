/**
 * MovePointLayer — renders pending move drafts on the map.
 *
 * For each MoveDraft:
 *  - Places a draggable MapLibre Marker at new_lnglat (magenta)
 *  - Draws a dashed magenta line from original_lnglat → new_lnglat in a GeoJSON layer
 *
 * Uses MapLibre's native Marker({ draggable: true }) for the drag UX.
 * On dragend, emits a NEW move draft (replacing the old one is handled by the parent).
 *
 * This component manages its own marker DOM elements and cleans up on unmount.
 */

import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import type { Map } from "maplibre-gl";
import type { FeatureCollection } from "geojson";
import { useEditStore } from "./useEditStore";
import type { MoveDraft } from "./useEditStore";

const MOVE_LINES_SOURCE = "draft-move-lines";
const MOVE_LINES_LAYER = "draft-move-lines-layer";

type Props = {
  map: Map | null;
};

export default function MovePointLayer({ map }: Props) {
  const drafts = useEditStore((s) => s.pendingDrafts);
  const removeDraft = useEditStore((s) => s.removeDraft);
  const addMoveDraft = useEditStore((s) => s.addMoveDraft);
  const markersRef = useRef<globalThis.Map<string, maplibregl.Marker>>(new globalThis.Map());

  const moveDrafts = drafts.filter((d): d is MoveDraft => d.kind === "move_point");

  // Sync GeoJSON lines source for the dashed magenta lines
  useEffect(() => {
    if (!map) return;

    const lineData: FeatureCollection = {
      type: "FeatureCollection",
      features: moveDrafts.map((d) => ({
        type: "Feature" as const,
        geometry: {
          type: "LineString" as const,
          coordinates: [d.original_lnglat, d.new_lnglat]
        },
        properties: { _draft_id: d._draft_id }
      }))
    };

    const sync = () => {
      const existing = map.getSource(MOVE_LINES_SOURCE);
      if (existing && "setData" in (existing as object)) {
        (existing as unknown as { setData: (data: FeatureCollection) => void }).setData(lineData);
      } else {
        map.addSource(MOVE_LINES_SOURCE, { type: "geojson", data: lineData });
        if (!map.getLayer(MOVE_LINES_LAYER)) {
          map.addLayer({
            id: MOVE_LINES_LAYER,
            type: "line",
            source: MOVE_LINES_SOURCE,
            paint: {
              "line-color": "#d946ef",
              "line-width": 2,
              "line-dasharray": [3, 3],
              "line-opacity": 0.9
            }
          } as never);
        }
      }
    };

    if (map.isStyleLoaded()) {
      sync();
    } else {
      map.once("load", sync);
    }
  }, [map, moveDrafts]);

  // Sync draggable markers for each move draft
  useEffect(() => {
    if (!map) return;

    const currentIds = new Set(moveDrafts.map((d) => d._draft_id));
    const markerMap = markersRef.current;

    // Remove markers for drafts that no longer exist
    for (const [id, marker] of markerMap.entries()) {
      if (!currentIds.has(id)) {
        marker.remove();
        markerMap.delete(id);
      }
    }

    // Add / update markers for current move drafts
    for (const draft of moveDrafts) {
      if (markerMap.has(draft._draft_id)) {
        // Update position if it changed (e.g. store was rehydrated)
        const m = markerMap.get(draft._draft_id)!;
        m.setLngLat(draft.new_lnglat as [number, number]);
        continue;
      }

      // Create a styled DOM element for the move marker
      const el = document.createElement("div");
      el.className = "move-marker";
      el.style.cssText = `
        width: 18px;
        height: 18px;
        background: #d946ef;
        border: 2px solid #ffffff;
        border-radius: 50%;
        cursor: grab;
        box-shadow: 0 0 4px rgba(0,0,0,0.4);
      `;

      const marker = new maplibregl.Marker({ element: el, draggable: true })
        .setLngLat(draft.new_lnglat as [number, number])
        .addTo(map);

      // On dragend, remove the old draft and add a new one with updated coords
      marker.on("dragend", () => {
        const lngLat = marker.getLngLat();
        removeDraft(draft._draft_id);
        addMoveDraft(
          draft.target_feature_id,
          draft.original_lnglat,
          [lngLat.lng, lngLat.lat],
          draft.reason
        );
      });

      markerMap.set(draft._draft_id, marker);
    }
  }, [map, moveDrafts, removeDraft, addMoveDraft]);

  // Clean up all markers on unmount
  useEffect(() => {
    const markerMap = markersRef.current;
    return () => {
      for (const marker of markerMap.values()) {
        marker.remove();
      }
      markerMap.clear();
    };
  }, []);

  return null;
}
