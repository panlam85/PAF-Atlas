/**
 * EditToolbar — floating toolbar for in-app editing (Phase 1–4).
 *
 * Fixed position, top-center. Mode buttons: View / Add Point / Edit Properties /
 * Move / Propose Delete / Draw Line / Draw Polygon / Relations.
 * Keyboard: E toggles between view and add_point; Esc returns to view.
 *
 * Also contains:
 *  - "Drafts (N)" badge → opens/closes the DraftsPanel
 *  - "Download proposal" button (disabled when 0 drafts)
 *  - "Overlay" button → opens RasterOverlay upload/popover flow (Phase 2)
 */

import { useEffect, useState } from "react";
import { useEditStore } from "./useEditStore";
import DraftsPanel from "./DraftsPanel";
import { exportDrafts } from "./exportDrafts";
import RasterOverlay from "./RasterOverlay";
import { ProposeButton } from "./ProposeButton";

type EditToolbarProps = {
  /** Installs a one-shot map-click callback for 2-point affine mode. */
  onMapPickStart: (cb: (lnglat: [number, number]) => void) => void;
  /** Deregisters the map-click callback. */
  onMapPickEnd: () => void;
  /** Whether vertex/segment snapping is enabled during draw modes. */
  snapEnabled?: boolean;
  /** Toggle snap on/off. */
  onSnapToggle?: () => void;
};

export default function EditToolbar({ onMapPickStart, onMapPickEnd, snapEnabled = false, onSnapToggle }: EditToolbarProps) {
  const mode = useEditStore((s) => s.mode);
  const setMode = useEditStore((s) => s.setMode);
  const pendingDrafts = useEditStore((s) => s.pendingDrafts);
  const author = useEditStore((s) => s.author);
  const setAuthor = useEditStore((s) => s.setAuthor);

  const [draftsOpen, setDraftsOpen] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<boolean>(
    () => typeof window !== "undefined" && localStorage.getItem("atlas_toolbar_collapsed_v1") === "1"
  );

  useEffect(() => {
    try {
      localStorage.setItem("atlas_toolbar_collapsed_v1", collapsed ? "1" : "0");
    } catch { /* ignore storage errors */ }
  }, [collapsed]);

  const currentLabel =
    mode === "view" ? "View" :
    mode === "add_point" ? "+ Point" :
    mode === "edit_properties" ? "Edit props" :
    mode === "move_point" ? "✥ Move" :
    mode === "propose_delete" ? "🗑? Delete?" :
    mode === "draw_line" ? "⟋ Line" :
    mode === "draw_polygon" ? "⬟ Polygon" :
    mode === "edit_relations" ? "🔗 Relations" :
    mode === "edit_geometry" ? "✎ Edit geom" :
    mode === "pick_control_point" ? "Pick point" :
    "Edit";

  const draftCount = pendingDrafts.length;

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      // Don't fire when typing inside inputs/textareas
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      // During 2-point affine map-click picking, the RasterOverlay2Point modal
      // owns keyboard interaction. Let it handle Esc/E so the one-shot callback
      // ref in App.tsx is not abandoned while the picker is still mounted.
      const current = useEditStore.getState().mode;
      if (current === "pick_control_point") {
        return;
      }
      if (e.key === "Escape") {
        setMode("view");
      }
      if (e.key === "e" || e.key === "E") {
        setMode(current === "view" ? "add_point" : "view");
      }
      if ((e.key === "s" || e.key === "S") && (current === "draw_line" || current === "draw_polygon")) {
        onSnapToggle?.();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [setMode, onSnapToggle]);

  async function handleDownload() {
    setExportError(null);

    // Prompt for author if not set
    let resolvedAuthor = author;
    if (!resolvedAuthor) {
      const input = window.prompt("Enter your author handle (e.g. 'panlam'). This is saved for future sessions.");
      if (!input) return;
      resolvedAuthor = input.trim();
      setAuthor(resolvedAuthor);
    }

    const result = exportDrafts(pendingDrafts, resolvedAuthor);
    if (!result.ok) {
      setExportError(result.errors.join("\n"));
      return;
    }

    const blob = new Blob([JSON.stringify(result.payload, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = result.filename;
    a.click();
    URL.revokeObjectURL(url);

    const shouldClear = window.confirm("Download started. Clear all drafts?");
    if (shouldClear) {
      useEditStore.getState().clearDrafts();
    }
  }

  if (collapsed) {
    return (
      <div className="edit-toolbar edit-toolbar--collapsed" role="toolbar" aria-label="Editing tools (collapsed)">
        <button
          className="edit-btn edit-btn--collapse"
          onClick={() => setCollapsed(false)}
          title="Expand editing toolbar"
          aria-label="Expand editing toolbar"
          aria-expanded={false}
        >
          ✎ {currentLabel} {draftCount > 0 ? `· ${draftCount}` : ""} ▸
        </button>
      </div>
    );
  }

  return (
    <>
      <div className="edit-toolbar" role="toolbar" aria-label="Editing tools">
        <div className="edit-toolbar-modes">
          <button
            className={`edit-btn${mode === "view" ? " edit-btn--active" : ""}`}
            onClick={() => setMode("view")}
            title="View mode (Esc)"
            aria-pressed={mode === "view"}
          >
            View
          </button>
          <button
            className={`edit-btn${mode === "add_point" ? " edit-btn--active" : ""}`}
            onClick={() => setMode("add_point")}
            title="Add point — click map to place (E)"
            aria-pressed={mode === "add_point"}
          >
            + Point
          </button>
          <button
            className={`edit-btn${mode === "edit_properties" ? " edit-btn--active" : ""}`}
            onClick={() => setMode("edit_properties")}
            title="Edit properties — click a feature"
            aria-pressed={mode === "edit_properties"}
          >
            Edit props
          </button>
          <button
            className={`edit-btn${mode === "move_point" ? " edit-btn--active" : ""}`}
            onClick={() => setMode("move_point")}
            title="Move point — click a feature to propose a new location"
            aria-pressed={mode === "move_point"}
          >
            ✥ Move
          </button>
          <button
            className={`edit-btn${mode === "propose_delete" ? " edit-btn--active" : ""}`}
            onClick={() => setMode("propose_delete")}
            title="Propose deletion — click a feature to flag for review"
            aria-pressed={mode === "propose_delete"}
          >
            🗑? Delete?
          </button>
          <button
            className={`edit-btn${mode === "draw_line" ? " edit-btn--active" : ""}`}
            onClick={() => setMode("draw_line")}
            title="Draw line — click to add vertices, double-click or Enter to finish"
            aria-pressed={mode === "draw_line"}
          >
            ⟋ Line
          </button>
          <button
            className={`edit-btn${mode === "draw_polygon" ? " edit-btn--active" : ""}`}
            onClick={() => setMode("draw_polygon")}
            title="Draw polygon — click to add vertices, click near start or Enter to close"
            aria-pressed={mode === "draw_polygon"}
          >
            ⬟ Polygon
          </button>
          <button
            className={`edit-btn${mode === "edit_relations" ? " edit-btn--active" : ""}`}
            onClick={() => setMode("edit_relations")}
            title="Add relation — propose a topological relation between features"
            aria-pressed={mode === "edit_relations"}
          >
            🔗 Relations
          </button>
          <button
            className={`edit-btn${mode === "edit_geometry" ? " edit-btn--active" : ""}`}
            onClick={() => setMode("edit_geometry")}
            title="Edit geometry — click a line or polygon to drag, remove, or insert vertices"
            aria-pressed={mode === "edit_geometry"}
          >
            ✎ Edit geom
          </button>
        </div>

        <div className="edit-toolbar-actions">
          {(mode === "draw_line" || mode === "draw_polygon") && onSnapToggle && (
            <button
              className={`edit-btn edit-btn--snap${snapEnabled ? " edit-btn--active" : ""}`}
              onClick={onSnapToggle}
              title={`Snapping ${snapEnabled ? "ON" : "OFF"} — press S to toggle`}
              aria-pressed={snapEnabled}
            >
              ⊕ Snap {snapEnabled ? "on" : "off"}
            </button>
          )}
          <button
            className={`edit-btn edit-btn--badge${draftsOpen ? " edit-btn--active" : ""}`}
            onClick={() => setDraftsOpen((o) => !o)}
            aria-label={`${draftCount} pending draft${draftCount !== 1 ? "s" : ""}`}
          >
            Drafts ({draftCount})
          </button>
          <button
            className="edit-btn edit-btn--download"
            disabled={draftCount === 0}
            onClick={() => { void handleDownload(); }}
            title="Download proposal JSON"
          >
            Download proposal
          </button>
          {import.meta.env.VITE_PROPOSE_ENDPOINT && (
            <ProposeButton
              pendingDrafts={pendingDrafts}
              author={author}
              setAuthor={setAuthor}
            />
          )}
          <RasterOverlay
            onMapPickStart={onMapPickStart}
            onMapPickEnd={onMapPickEnd}
          />
          <button
            className="edit-btn edit-btn--collapse"
            onClick={() => setCollapsed(true)}
            title="Collapse editing toolbar"
            aria-label="Collapse editing toolbar"
            aria-expanded={true}
          >
            ◂
          </button>
        </div>
      </div>

      {exportError && (
        <div className="edit-export-error" role="alert">
          <strong>Export blocked — fix before downloading:</strong>
          <pre>{exportError}</pre>
          <button onClick={() => setExportError(null)}>Dismiss</button>
        </div>
      )}

      {draftsOpen && <DraftsPanel onClose={() => setDraftsOpen(false)} />}
    </>
  );
}
