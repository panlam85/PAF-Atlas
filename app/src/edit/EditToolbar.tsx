/**
 * EditToolbar — floating toolbar for in-app editing (Phase 1 + 2).
 *
 * Fixed position, top-center. Three mode buttons: View / Add Point / Edit Properties.
 * Keyboard: E toggles between view and the most-recently-used edit mode; Esc returns to view.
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

type EditToolbarProps = {
  /** Installs a one-shot map-click callback for 2-point affine mode. */
  onMapPickStart: (cb: (lnglat: [number, number]) => void) => void;
  /** Deregisters the map-click callback. */
  onMapPickEnd: () => void;
};

export default function EditToolbar({ onMapPickStart, onMapPickEnd }: EditToolbarProps) {
  const mode = useEditStore((s) => s.mode);
  const setMode = useEditStore((s) => s.setMode);
  const pendingDrafts = useEditStore((s) => s.pendingDrafts);
  const author = useEditStore((s) => s.author);
  const setAuthor = useEditStore((s) => s.setAuthor);

  const [draftsOpen, setDraftsOpen] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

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
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [setMode]);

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
        </div>

        <div className="edit-toolbar-actions">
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
          <RasterOverlay
            onMapPickStart={onMapPickStart}
            onMapPickEnd={onMapPickEnd}
          />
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
