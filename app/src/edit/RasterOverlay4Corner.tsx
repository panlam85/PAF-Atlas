/**
 * RasterOverlay4Corner — georeferencing UI for 4-corner coordinate input.
 *
 * Displays the uploaded image preview and four sets of lon/lat inputs
 * (NW, NE, SW, SE). All four must be filled; basic sanity checks are
 * applied. On "Apply" the corners are stored in the overlay state and
 * MapView will register the MapLibre image source.
 *
 * MapLibre image-source coordinate order: [NW, NE, SE, SW] (top-left →
 * top-right → bottom-right → bottom-left, counter-clockwise starting
 * from NW). The UI labels match this exactly.
 */

import { useState } from "react";
import type { RasterOverlay } from "./useEditStore";

type CornerKey = "nw" | "ne" | "sw" | "se";

interface CornerInput {
  lon: string;
  lat: string;
}

type CornersInput = Record<CornerKey, CornerInput>;

const CORNER_LABELS: Record<CornerKey, string> = {
  nw: "NW (top-left)",
  ne: "NE (top-right)",
  sw: "SW (bottom-left)",
  se: "SE (bottom-right)"
};

type Props = {
  /** The overlay after upload — corners_lnglat not yet set. */
  overlay: Omit<RasterOverlay, "corners_lnglat">;
  /** Called with the completed overlay including corners. */
  onApply: (overlay: RasterOverlay) => void;
  onBack: () => void;
  onCancel: () => void;
};

function emptyCorner(): CornerInput {
  return { lon: "", lat: "" };
}

function parseCoord(s: string): number | null {
  const n = parseFloat(s.trim());
  return Number.isFinite(n) ? n : null;
}

function validateCorners(
  corners: CornersInput
): { ok: true; result: NonNullable<RasterOverlay["corners_lnglat"]> } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const parsed: Partial<Record<CornerKey, [number, number]>> = {};

  for (const key of ["nw", "ne", "sw", "se"] as CornerKey[]) {
    const lon = parseCoord(corners[key].lon);
    const lat = parseCoord(corners[key].lat);
    if (lon === null) errors.push(`${CORNER_LABELS[key]}: longitude is not a valid number.`);
    if (lat === null) errors.push(`${CORNER_LABELS[key]}: latitude is not a valid number.`);
    if (lon !== null && (lon < -180 || lon > 180))
      errors.push(`${CORNER_LABELS[key]}: longitude must be −180 to 180.`);
    if (lat !== null && (lat < -90 || lat > 90))
      errors.push(`${CORNER_LABELS[key]}: latitude must be −90 to 90.`);
    if (lon !== null && lat !== null) {
      parsed[key] = [lon, lat];
    }
  }

  if (errors.length > 0) return { ok: false, errors };

  const nw = parsed.nw!;
  const ne = parsed.ne!;
  const sw = parsed.sw!;
  const se = parsed.se!;

  // Sanity: east corners should have greater longitude than west corners.
  if (ne[0] <= nw[0]) {
    errors.push("NE longitude should be greater than NW longitude.");
  }
  if (se[0] <= sw[0]) {
    errors.push("SE longitude should be greater than SW longitude.");
  }
  // Sanity: north corners should have greater latitude than south corners.
  if (nw[1] <= sw[1]) {
    errors.push("NW latitude should be greater than SW latitude.");
  }
  if (ne[1] <= se[1]) {
    errors.push("NE latitude should be greater than SE latitude.");
  }

  if (errors.length > 0) return { ok: false, errors };

  return {
    ok: true,
    result: { nw, ne, se, sw }
  };
}

export default function RasterOverlay4Corner({ overlay, onApply, onBack, onCancel }: Props) {
  const [corners, setCorners] = useState<CornersInput>({
    nw: emptyCorner(),
    ne: emptyCorner(),
    sw: emptyCorner(),
    se: emptyCorner()
  });
  const [errors, setErrors] = useState<string[]>([]);

  function updateCorner(key: CornerKey, field: "lon" | "lat", value: string) {
    setCorners((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: value }
    }));
    if (errors.length > 0) setErrors([]);
  }

  function handleApply() {
    const result = validateCorners(corners);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    onApply({
      ...(overlay as RasterOverlay),
      mode: "4corner",
      corners_lnglat: result.result,
      control_points: undefined
    });
  }

  return (
    <div className="overlay-modal-backdrop" role="dialog" aria-modal="true" aria-label="Set 4-corner coordinates">
      <div className="overlay-modal overlay-modal--wide">
        <div className="overlay-modal-header">
          <h2>Set 4-corner coordinates</h2>
          <button className="overlay-modal-close" onClick={onCancel} aria-label="Cancel">
            ✕
          </button>
        </div>

        <div className="overlay-4corner-body">
          {/* Image preview */}
          <div className="overlay-4corner-preview">
            <img
              src={overlay.image_data_url}
              alt="Overlay preview"
              className="overlay-preview-img"
            />
            <p className="overlay-4corner-dims">
              {overlay.image_width_px} × {overlay.image_height_px} px
            </p>
          </div>

          {/* Coordinate inputs laid out in a 2×2 grid matching the map compass */}
          <div className="overlay-4corner-form">
            <p className="overlay-4corner-help">
              Enter the geographic coordinates (WGS 84) corresponding to each
              corner of the image. Best for large-area overlays or when you
              know the exact extent.
            </p>

            <div className="overlay-4corner-grid">
              {(["nw", "ne", "sw", "se"] as CornerKey[]).map((key) => (
                <fieldset key={key} className={`overlay-corner-group overlay-corner-group--${key}`}>
                  <legend>{CORNER_LABELS[key]}</legend>
                  <label className="overlay-field-label">
                    Longitude (E+)
                    <input
                      type="number"
                      step="any"
                      placeholder="e.g. 23.726"
                      value={corners[key].lon}
                      onChange={(e) => updateCorner(key, "lon", e.target.value)}
                      className="overlay-number-input"
                    />
                  </label>
                  <label className="overlay-field-label">
                    Latitude (N+)
                    <input
                      type="number"
                      step="any"
                      placeholder="e.g. 37.975"
                      value={corners[key].lat}
                      onChange={(e) => updateCorner(key, "lat", e.target.value)}
                      className="overlay-number-input"
                    />
                  </label>
                </fieldset>
              ))}
            </div>

            {errors.length > 0 && (
              <ul className="overlay-error-list" role="alert">
                {errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            )}

            <div className="overlay-modal-actions">
              <button className="form-btn" onClick={onBack}>
                ← Back
              </button>
              <button className="form-btn" onClick={onCancel}>
                Cancel
              </button>
              <button className="form-btn form-btn--primary" onClick={handleApply}>
                Apply
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
