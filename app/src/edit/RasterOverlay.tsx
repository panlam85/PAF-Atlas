/**
 * RasterOverlay — orchestrates the raster overlay flow.
 *
 * Manages four internal phases:
 *   idle        — no overlay, or closed popover
 *   uploading   — RasterOverlayUploader is open
 *   choose_mode — pick between 4-corner and 2-point
 *   georef_4    — RasterOverlay4Corner form
 *   georef_2    — RasterOverlay2Point picker
 *   popover     — overlay exists; show opacity/toggle/replace/remove popover
 *
 * Parent must pass onMapPickStart / onMapPickEnd so the 2-point mode can
 * register a one-shot map click callback without creating a draft point.
 */

import { useState } from "react";
import { useEditStore } from "./useEditStore";
import type { RasterOverlay as RasterOverlayType } from "./useEditStore";
import RasterOverlayUploader, { type UploadResult } from "./RasterOverlayUploader";
import RasterOverlay4Corner from "./RasterOverlay4Corner";
import RasterOverlay2Point from "./RasterOverlay2Point";
import { nanoid } from "nanoid";

type Phase =
  | "idle"
  | "uploading"
  | "choose_mode"
  | "georef_4"
  | "georef_2"
  | "popover";

type Props = {
  /** Called to install a one-shot map-click handler for 2-point mode. */
  onMapPickStart: (cb: (lnglat: [number, number]) => void) => void;
  /** Called to deregister the handler. */
  onMapPickEnd: () => void;
};

export default function RasterOverlay({ onMapPickStart, onMapPickEnd }: Props) {
  const rasterOverlay = useEditStore((s) => s.rasterOverlay);
  const setRasterOverlay = useEditStore((s) => s.setRasterOverlay);
  const setOverlayOpacity = useEditStore((s) => s.setOverlayOpacity);
  const setOverlayVisible = useEditStore((s) => s.setOverlayVisible);

  const [phase, setPhase] = useState<Phase>("idle");
  const [pendingUpload, setPendingUpload] = useState<UploadResult | null>(null);

  // ---- Button click --------------------------------------------------------
  function handleButtonClick() {
    if (rasterOverlay) {
      setPhase("popover");
    } else {
      setPhase("uploading");
    }
  }

  // ---- Upload done ---------------------------------------------------------
  function handleUploadResult(result: UploadResult) {
    setPendingUpload(result);
    setPhase("choose_mode");
  }

  // ---- Mode choice ---------------------------------------------------------
  function handleChoose4Corner() {
    setPhase("georef_4");
  }

  function handleChoose2Point() {
    setPhase("georef_2");
  }

  // ---- Apply overlay -------------------------------------------------------
  function handleApply(overlay: RasterOverlayType) {
    setRasterOverlay(overlay);
    setPendingUpload(null);
    setPhase("popover");
  }

  // ---- Remove overlay ------------------------------------------------------
  function handleRemove() {
    setRasterOverlay(null);
    setPendingUpload(null);
    setPhase("idle");
  }

  // ---- Replace (re-upload) -------------------------------------------------
  function handleReplace() {
    setPendingUpload(null);
    setPhase("uploading");
  }

  // ---- Cancel / back -------------------------------------------------------
  function handleCancel() {
    setPendingUpload(null);
    setPhase(rasterOverlay ? "popover" : "idle");
  }

  function handleBack() {
    setPhase("choose_mode");
  }

  // ---- Pending overlay skeleton (before corners are set) ------------------
  function makePendingOverlay(): Omit<RasterOverlayType, "corners_lnglat" | "control_points"> {
    if (!pendingUpload) throw new Error("No pending upload.");
    return {
      id: nanoid(),
      source_file_name: pendingUpload.fileName,
      image_data_url: pendingUpload.dataUrl,
      image_width_px: pendingUpload.widthPx,
      image_height_px: pendingUpload.heightPx,
      mode: "4corner",
      visible: true,
      opacity: 0.6
    };
  }

  // ---- Popover UI ----------------------------------------------------------
  const overlay = rasterOverlay;

  return (
    <>
      {/* Toolbar button */}
      <button
        className={`edit-btn edit-btn--overlay${phase === "popover" ? " edit-btn--active" : ""}`}
        onClick={handleButtonClick}
        title="Raster overlay"
        aria-label="Raster overlay"
      >
        Overlay
      </button>

      {/* Upload flow */}
      {phase === "uploading" && (
        <RasterOverlayUploader
          onResult={handleUploadResult}
          onCancel={() => setPhase(rasterOverlay ? "popover" : "idle")}
        />
      )}

      {/* Mode choice */}
      {phase === "choose_mode" && pendingUpload && (
        <div className="overlay-modal-backdrop" role="dialog" aria-modal="true" aria-label="Choose georef mode">
          <div className="overlay-modal">
            <div className="overlay-modal-header">
              <h2>Choose georeferencing method</h2>
              <button className="overlay-modal-close" onClick={handleCancel} aria-label="Cancel">
                ✕
              </button>
            </div>
            <div className="overlay-choose-body">
              <p>
                <strong>{pendingUpload.fileName}</strong>
                {pendingUpload.oversized && (
                  <span className="overlay-warning">
                    {" "}— file exceeds 3.5 MB; overlay is session-only and won't survive a reload.
                  </span>
                )}
              </p>
              <div className="overlay-choose-options">
                <button
                  className="overlay-choose-btn"
                  onClick={handleChoose4Corner}
                >
                  <strong>4-corner coordinates</strong>
                  <span>
                    Type the lat/lon of each corner. Best for large areas or when you know
                    the exact extent.
                  </span>
                </button>
                <button
                  className="overlay-choose-btn"
                  onClick={handleChoose2Point}
                >
                  <strong>2-point affine</strong>
                  <span>
                    Click two matching landmarks — one on the image, one on the map.
                    Best for overlays under ~5 km.
                  </span>
                </button>
              </div>
              <div className="overlay-modal-actions">
                <button className="form-btn" onClick={handleCancel}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4-corner form */}
      {phase === "georef_4" && pendingUpload && (
        <RasterOverlay4Corner
          overlay={makePendingOverlay()}
          onApply={handleApply}
          onBack={handleBack}
          onCancel={handleCancel}
        />
      )}

      {/* 2-point form */}
      {phase === "georef_2" && pendingUpload && (
        <RasterOverlay2Point
          overlay={makePendingOverlay()}
          onMapPickStart={onMapPickStart}
          onMapPickEnd={onMapPickEnd}
          onApply={handleApply}
          onBack={handleBack}
          onCancel={handleCancel}
        />
      )}

      {/* Popover — active overlay controls */}
      {phase === "popover" && overlay && (
        <div className="overlay-popover" role="dialog" aria-label="Overlay controls">
          <div className="overlay-popover-header">
            <span className="overlay-popover-name" title={overlay.source_file_name}>
              {overlay.source_file_name.length > 30
                ? `…${overlay.source_file_name.slice(-27)}`
                : overlay.source_file_name}
            </span>
            <button
              className="overlay-modal-close"
              onClick={() => setPhase("idle")}
              aria-label="Close overlay controls"
            >
              ✕
            </button>
          </div>

          <label className="overlay-field-label">
            Opacity
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={overlay.opacity}
              onChange={(e) => setOverlayOpacity(parseFloat(e.target.value))}
              className="overlay-opacity-slider"
              aria-label="Overlay opacity"
            />
            <span className="overlay-opacity-value">{Math.round(overlay.opacity * 100)}%</span>
          </label>

          <label className="overlay-toggle-label">
            <input
              type="checkbox"
              checked={overlay.visible}
              onChange={(e) => setOverlayVisible(e.target.checked)}
            />
            Show overlay
          </label>

          <div className="overlay-popover-actions">
            <button className="form-btn" onClick={handleReplace}>
              Replace
            </button>
            <button className="form-btn form-btn--danger" onClick={handleRemove}>
              Remove
            </button>
          </div>
        </div>
      )}
    </>
  );
}
