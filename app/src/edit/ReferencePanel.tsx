/**
 * ReferencePanel — side-by-side PDF / image viewer (Phase 1).
 *
 * Opens as a collapsible right-hand panel. The user uploads a PDF, PNG,
 * or JPG; the file is rendered next to the map while they click in
 * add_point mode. No georeferencing or overlay (Phase 2).
 *
 * Persistence: base64-encoded file is stored in localStorage under
 * `atlas_ref_panel_v1`. Cap: 3.5 MB actual file size (≈ 4.7 MB base64,
 * safely under the typical 5 MB origin quota). Larger files are held in
 * memory only (an object URL), with a visible warning.
 *
 * PDF rendering: pdfjs-dist. Worker loaded via module URL to satisfy
 * Vite's asset pipeline.
 */

import { useState, useRef, useEffect, useCallback } from "react";
import * as pdfjs from "pdfjs-dist";

// Configure pdf.js worker.
// The worker file is bundled by Vite when using ?url import.
// We fall back to the CDN string if the import.meta.url approach fails.
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.mjs",
  import.meta.url
).toString();

const LS_REF_KEY = "atlas_ref_panel_v1";
const MAX_PERSIST_BYTES = 3.5 * 1024 * 1024; // 3.5 MB

interface PersistedRef {
  name: string;
  type: string;
  base64: string;
}

function loadPersisted(): PersistedRef | null {
  try {
    const raw = localStorage.getItem(LS_REF_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedRef;
  } catch {
    return null;
  }
}

function persistRef(name: string, type: string, base64: string) {
  try {
    localStorage.setItem(LS_REF_KEY, JSON.stringify({ name, type, base64 }));
  } catch {
    // QuotaExceededError — stored only in memory
  }
}

function clearPersisted() {
  try {
    localStorage.removeItem(LS_REF_KEY);
  } catch {
    // ignore
  }
}

function base64ToDataUrl(type: string, base64: string): string {
  return `data:${type};base64,${base64}`;
}

// ---- PDF renderer ---------------------------------------------------------

function PdfViewer({ dataUrl, page }: { dataUrl: string; page: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [renderPage, setRenderPage] = useState(page);
  const renderTaskRef = useRef<pdfjs.RenderTask | null>(null);

  useEffect(() => {
    setRenderPage(page);
  }, [page]);

  useEffect(() => {
    let cancelled = false;
    const doc = pdfjs.getDocument(dataUrl);
    doc.promise.then((pdf) => {
      if (cancelled) return;
      setTotalPages(pdf.numPages);
      const pageNum = Math.min(Math.max(1, renderPage), pdf.numPages);
      return pdf.getPage(pageNum);
    }).then((pdfPage) => {
      if (!pdfPage || cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const viewport = pdfPage.getViewport({ scale: 1.5 });
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Cancel any in-progress render
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }

      const task = pdfPage.render({ canvas, canvasContext: ctx, viewport });
      renderTaskRef.current = task;
      task.promise.catch(() => {
        // Render cancelled — expected on fast page flips
      });
    }).catch((err: unknown) => {
      if (!cancelled) console.error("PDF render error:", err);
    });

    return () => {
      cancelled = true;
    };
  }, [dataUrl, renderPage]);

  return (
    <div className="pdf-viewer">
      {totalPages > 1 && (
        <div className="pdf-page-nav">
          <button
            disabled={renderPage <= 1}
            onClick={() => setRenderPage((p) => p - 1)}
            aria-label="Previous page"
          >
            ‹
          </button>
          <span>{renderPage} / {totalPages}</span>
          <button
            disabled={renderPage >= totalPages}
            onClick={() => setRenderPage((p) => p + 1)}
            aria-label="Next page"
          >
            ›
          </button>
        </div>
      )}
      <canvas ref={canvasRef} className="pdf-canvas" aria-label="PDF page" />
    </div>
  );
}

// ---- Main component -------------------------------------------------------

type ReferencePanelProps = {
  /** Controlled open/close from parent (e.g. toolbar toggle button). */
  open: boolean;
  onClose: () => void;
};

export default function ReferencePanel({ open, onClose }: ReferencePanelProps) {
  const [persisted, setPersisted] = useState<PersistedRef | null>(() => loadPersisted());
  const [memoryUrl, setMemoryUrl] = useState<string | null>(null);
  const [memoryName, setMemoryName] = useState<string | null>(null);
  const [memoryType, setMemoryType] = useState<string | null>(null);
  const [oversized, setOversized] = useState(false);
  const [pdfPage] = useState(1);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Revoke object URL on unmount
  useEffect(() => {
    return () => {
      if (memoryUrl) URL.revokeObjectURL(memoryUrl);
    };
  }, [memoryUrl]);

  const handleFile = useCallback((file: File) => {
    const type = file.type;
    const isAllowed = type === "application/pdf" || type === "image/png" || type === "image/jpeg";
    if (!isAllowed) {
      alert("Please upload a PDF, PNG, or JPG file.");
      return;
    }

    if (file.size <= MAX_PERSIST_BYTES) {
      // Read as base64 and persist
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result as string;
        // result is a data URL; strip the prefix to get raw base64
        const base64 = result.split(",")[1];
        persistRef(file.name, type, base64);
        setPersisted({ name: file.name, type, base64 });
        setMemoryUrl(null);
        setMemoryName(null);
        setMemoryType(null);
        setOversized(false);
      };
      reader.readAsDataURL(file);
    } else {
      // Too large for localStorage — memory-only object URL
      const url = URL.createObjectURL(file);
      setMemoryUrl(url);
      setMemoryName(file.name);
      setMemoryType(type);
      setPersisted(null);
      clearPersisted();
      setOversized(true);
    }
  }, []);

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  function handleClear() {
    clearPersisted();
    setPersisted(null);
    if (memoryUrl) URL.revokeObjectURL(memoryUrl);
    setMemoryUrl(null);
    setMemoryName(null);
    setMemoryType(null);
    setOversized(false);
  }

  if (!open) return null;

  // Determine what to render
  const dataUrl = persisted
    ? base64ToDataUrl(persisted.type, persisted.base64)
    : memoryUrl ?? null;
  const fileName = persisted?.name ?? memoryName ?? null;
  const fileType = persisted?.type ?? memoryType ?? null;

  return (
    <aside
      className="reference-panel"
      aria-label="Reference image/PDF panel"
      style={{ width: "35vw" }}
    >
      <div className="reference-panel-header">
        <h2>Reference</h2>
        {fileName && <span className="ref-filename">{fileName}</span>}
        <div className="ref-header-actions">
          {dataUrl && (
            <button className="ref-btn" onClick={handleClear} aria-label="Remove reference file">
              Clear
            </button>
          )}
          <button className="ref-btn" onClick={() => inputRef.current?.click()} aria-label="Upload file">
            Upload
          </button>
          <button className="panel-close-btn" onClick={onClose} aria-label="Close reference panel">
            ✕
          </button>
        </div>
      </div>

      {oversized && (
        <p className="ref-warning" role="alert">
          File exceeds 3.5 MB — not saved across reloads. Re-upload next session.
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg"
        className="sr-only"
        aria-label="Choose reference file"
        onChange={handleInputChange}
      />

      <div className="reference-panel-content">
        {!dataUrl ? (
          <div className="ref-placeholder">
            <p>Upload a PDF, PNG, or JPG to use as a visual tracing reference.</p>
            <button className="form-btn form-btn--primary" onClick={() => inputRef.current?.click()}>
              Choose file
            </button>
          </div>
        ) : fileType === "application/pdf" ? (
          <PdfViewer dataUrl={dataUrl} page={pdfPage} />
        ) : (
          <img
            src={dataUrl}
            alt={fileName ?? "Reference image"}
            className="ref-image"
          />
        )}
      </div>
    </aside>
  );
}
