/**
 * RasterOverlayUploader — modal for uploading an image (PDF page, PNG, JPG)
 * and converting it to a base64 PNG ready for georeferencing.
 *
 * PDF rendering uses pdfjs-dist to render a specific page to an offscreen
 * canvas at 2× DPI, then exports via canvas.toDataURL('image/png').
 *
 * Size limits:
 *   20 MB hard reject (OVERLAY_MAX_BYTES) — guard against runaway uploads.
 *   3.5 MB for localStorage persistence (OVERLAY_PERSIST_BYTES) — overlays
 *   above this threshold still load this session but won't survive a reload.
 *
 * Props:
 *   onResult — called with the resulting base64 data URL + dimensions +
 *              original file name. Parent decides what georef step to open.
 *   onCancel — user dismissed without uploading.
 */

import { useState, useRef, useCallback, useEffect } from "react";
import * as pdfjs from "pdfjs-dist";
import { OVERLAY_MAX_BYTES } from "./useEditStore";

// Reuse the worker configured by ReferencePanel (already set globally).
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.mjs",
  import.meta.url
).toString();

const PDF_RENDER_SCALE = 2.0; // 2× DPI for crisp overlay rendering

export interface UploadResult {
  fileName: string;
  dataUrl: string; // base64 PNG data URL
  widthPx: number;
  heightPx: number;
  /** True if the image won't fit in localStorage — warn user it's session-only. */
  oversized: boolean;
}

type Props = {
  onResult: (result: UploadResult) => void;
  onCancel: () => void;
};

type Phase = "pick" | "pdf_page" | "processing" | "done" | "error";

export default function RasterOverlayUploader({ onResult, onCancel }: Props) {
  const [phase, setPhase] = useState<Phase>("pick");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pdfPageInput, setPdfPageInput] = useState("1");
  const [pdfDataUrl, setPdfDataUrl] = useState<string | null>(null);
  const [pdfPageCount, setPdfPageCount] = useState(0);
  const [pdfFileName, setPdfFileName] = useState<string | null>(null);
  const [originalFileSize, setOriginalFileSize] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleError = useCallback((msg: string) => {
    setErrorMsg(msg);
    setPhase("error");
  }, []);

  // Close modal on Escape key
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onCancel]);

  // ---- Rasterize a PDF page to base64 PNG -----------------------------------
  const rasterizePdfPage = useCallback(
    async (dataUrl: string, pageNum: number, fileName: string, _fileSize: number) => {
      setPhase("processing");
      try {
        const loadingTask = pdfjs.getDocument(dataUrl);
        const pdf = await loadingTask.promise;
        const safePage = Math.min(Math.max(1, pageNum), pdf.numPages);
        const page = await pdf.getPage(safePage);

        const viewport = page.getViewport({ scale: PDF_RENDER_SCALE });

        // Offscreen canvas — never attached to DOM.
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);

        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Could not create 2D canvas context.");

        const task = page.render({ canvas, canvasContext: ctx, viewport });
        await task.promise;

        const resultDataUrl = canvas.toDataURL("image/png");
        // base64 string byte count ≈ length × 0.75
        const approxBytes = resultDataUrl.length * 0.75;

        onResult({
          fileName,
          dataUrl: resultDataUrl,
          widthPx: canvas.width,
          heightPx: canvas.height,
          oversized: approxBytes > 3.5 * 1024 * 1024
        });
        setPhase("done");
      } catch (err: unknown) {
        handleError(err instanceof Error ? err.message : "PDF render failed.");
      }
    },
    [onResult, handleError]
  );

  // ---- Handle any uploaded file --------------------------------------------
  const handleFile = useCallback(
    async (file: File) => {
      const allowed =
        file.type === "application/pdf" ||
        file.type === "image/png" ||
        file.type === "image/jpeg";
      if (!allowed) {
        handleError("Please upload a PDF, PNG, or JPG file.");
        return;
      }

      if (file.size > OVERLAY_MAX_BYTES) {
        handleError(
          `File is ${(file.size / 1024 / 1024).toFixed(1)} MB. Maximum allowed is 20 MB.`
        );
        return;
      }

      setOriginalFileSize(file.size);

      if (file.type === "application/pdf") {
        // Read to data URL so we can check page count before rendering
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result as string;
          pdfjs.getDocument(dataUrl).promise.then((pdf) => {
            setPdfDataUrl(dataUrl);
            setPdfFileName(file.name);
            setPdfPageCount(pdf.numPages);
            setPdfPageInput("1");
            setPhase("pdf_page");
          }).catch((err: unknown) => {
            handleError(err instanceof Error ? err.message : "Failed to read PDF.");
          });
        };
        reader.readAsDataURL(file);
        setPhase("processing");
      } else {
        // PNG / JPEG — read to base64 data URL, get dimensions from an Image element
        setPhase("processing");
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result as string;
          const img = new Image();
          img.onload = () => {
            const approxBytes = dataUrl.length * 0.75;
            onResult({
              fileName: file.name,
              dataUrl,
              widthPx: img.naturalWidth,
              heightPx: img.naturalHeight,
              oversized: approxBytes > 3.5 * 1024 * 1024
            });
            setPhase("done");
          };
          img.onerror = () => handleError("Could not read image dimensions.");
          img.src = dataUrl;
        };
        reader.onerror = () => handleError("Failed to read file.");
        reader.readAsDataURL(file);
      }
    },
    [onResult, handleError]
  );

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
    // Reset input so re-selecting the same file triggers onChange again
    e.target.value = "";
  }

  async function handlePdfConfirm() {
    if (!pdfDataUrl || !pdfFileName) return;
    const pageNum = parseInt(pdfPageInput, 10);
    if (!Number.isFinite(pageNum) || pageNum < 1) {
      setErrorMsg("Enter a valid page number.");
      return;
    }
    await rasterizePdfPage(pdfDataUrl, pageNum, pdfFileName, originalFileSize);
  }

  // ---- Render --------------------------------------------------------------

  if (phase === "done") return null; // parent takes over once result is received

  return (
    <div
      className="overlay-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Upload overlay image"
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div className="overlay-modal">
        <div className="overlay-modal-header">
          <h2>Upload raster overlay</h2>
          <button className="overlay-modal-close" onClick={onCancel} aria-label="Cancel">
            ✕
          </button>
        </div>

        {phase === "pick" && (
          <div className="overlay-uploader-pick">
            <p>
              Upload a PDF page, PNG, or JPG to georeference and display as a
              semi-transparent overlay on the map.
            </p>
            <p className="overlay-uploader-hint">
              Maximum file size: 20 MB. Files above 3.5 MB are session-only
              and will not persist across page reloads.
            </p>
            <button
              className="form-btn form-btn--primary"
              onClick={() => inputRef.current?.click()}
            >
              Choose file
            </button>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              className="sr-only"
              aria-label="Choose overlay file"
              onChange={handleInputChange}
            />
          </div>
        )}

        {phase === "pdf_page" && (
          <div className="overlay-uploader-pdf-page">
            <p>
              <strong>{pdfFileName}</strong> — {pdfPageCount} page
              {pdfPageCount !== 1 ? "s" : ""}
            </p>
            <label className="overlay-field-label">
              Page number to rasterize
              <input
                type="number"
                min={1}
                max={pdfPageCount}
                value={pdfPageInput}
                onChange={(e) => {
                  setErrorMsg(null);
                  setPdfPageInput(e.target.value);
                }}
                className="overlay-number-input"
              />
            </label>
            {errorMsg && <p className="overlay-error" role="alert">{errorMsg}</p>}
            <div className="overlay-modal-actions">
              <button className="form-btn" onClick={onCancel}>
                Cancel
              </button>
              <button
                className="form-btn form-btn--primary"
                onClick={() => { void handlePdfConfirm(); }}
              >
                Rasterize page
              </button>
            </div>
          </div>
        )}

        {phase === "processing" && (
          <p className="overlay-processing" role="status" aria-live="polite">
            Processing…
          </p>
        )}

        {phase === "error" && (
          <div className="overlay-uploader-error">
            <p className="overlay-error" role="alert">{errorMsg}</p>
            <div className="overlay-modal-actions">
              <button className="form-btn" onClick={onCancel}>
                Cancel
              </button>
              <button
                className="form-btn form-btn--primary"
                onClick={() => {
                  setErrorMsg(null);
                  setPhase("pick");
                }}
              >
                Try again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
