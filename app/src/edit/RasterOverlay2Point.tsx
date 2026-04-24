/**
 * RasterOverlay2Point — 2-point affine (similarity) georeferencing UI.
 *
 * The user alternately clicks on the image preview and the main map to
 * define two corresponding control point pairs. The component drives the
 * map into pick_control_point mode via the store, and App.tsx delivers map
 * clicks back via the onMapPickRequest / onMapClick callback pair.
 *
 * Affine math (similarity transform — scale + rotation + translation):
 *   Given image points (u1,v1)→(u2,v2) and map points (x1,y1)→(x2,y2):
 *     scale = dist(map) / dist(img)
 *     θ     = atan2(y2-y1, x2-x1) - atan2(v2-v1, u2-u1)
 *     tx    = x1 - scale*(u1·cos θ - v1·sin θ)
 *     ty    = y1 - scale*(u1·sin θ + v1·cos θ)
 *   Forward transform: (u,v) → (scale*(u·cos θ - v·sin θ)+tx,
 *                                scale*(u·sin θ + v·cos θ)+ty)
 *
 * Caveat: this treats degrees as Cartesian. At Attica (lat ≈ 38°)
 * 1° lon ≈ 0.79 × 1° lat in real metres. For overlays larger than ~5 km
 * use 4-corner mode instead. A warning is shown in the UI.
 *
 * MapLibre image-source coord order: [NW, NE, SE, SW].
 * After computing the affine the four image corners (0,0), (W,0), (0,H),
 * (W,H) are transformed to map coordinates and mapped to that order.
 */

import { useState, useRef, useEffect } from "react";
import type { RasterOverlay, ControlPoint } from "./useEditStore";
import { useEditStore } from "./useEditStore";

// ---- Affine math ----------------------------------------------------------

function dist2d(a: [number, number], b: [number, number]): number {
  return Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
}

interface AffineParams {
  scale: number;
  theta: number; // radians
  tx: number;
  ty: number;
}

function computeAffine(
  imgPt1: [number, number],
  imgPt2: [number, number],
  mapPt1: [number, number],
  mapPt2: [number, number]
): AffineParams {
  const imgDist = dist2d(imgPt1, imgPt2);
  if (imgDist === 0) throw new Error("Image control points must not be the same pixel.");
  const mapDist = dist2d(mapPt1, mapPt2);
  if (mapDist === 0) throw new Error("Map control points must not be the same location.");

  const scale = mapDist / imgDist;
  const theta =
    Math.atan2(mapPt2[1] - mapPt1[1], mapPt2[0] - mapPt1[0]) -
    Math.atan2(imgPt2[1] - imgPt1[1], imgPt2[0] - imgPt1[0]);

  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const [u1, v1] = imgPt1;
  const [x1, y1] = mapPt1;

  const tx = x1 - scale * (u1 * cosT - v1 * sinT);
  const ty = y1 - scale * (u1 * sinT + v1 * cosT);

  return { scale, theta, tx, ty };
}

function applyAffine(
  params: AffineParams,
  u: number,
  v: number
): [number, number] {
  const { scale, theta, tx, ty } = params;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  return [
    scale * (u * cosT - v * sinT) + tx,
    scale * (u * sinT + v * cosT) + ty
  ];
}

/**
 * Given affine params and image size, derive the four map corners in
 * MapLibre image-source order: [NW, NE, SE, SW] = [top-left, top-right,
 * bottom-right, bottom-left].
 */
function deriveCorners(
  params: AffineParams,
  w: number,
  h: number
): NonNullable<RasterOverlay["corners_lnglat"]> {
  const tl = applyAffine(params, 0, 0); // top-left  = NW
  const tr = applyAffine(params, w, 0); // top-right = NE
  const br = applyAffine(params, w, h); // bottom-right = SE
  const bl = applyAffine(params, 0, h); // bottom-left  = SW
  return { nw: tl, ne: tr, se: br, sw: bl };
}

// ---- Clickable image canvas -----------------------------------------------

type ImagePickerProps = {
  dataUrl: string;
  widthPx: number;
  heightPx: number;
  /** Already-picked points (0 or 1 so far). */
  pickedPoints: Array<[number, number]>;
  /** True when we're waiting for the next click on this image. */
  active: boolean;
  onPick: (px: [number, number]) => void;
};

function ImagePicker({ dataUrl, widthPx, heightPx, pickedPoints, active, onPick }: ImagePickerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  // Scale factor: rendered width / natural width
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const containerWidth = canvas.parentElement?.clientWidth ?? widthPx;
      const s = Math.min(1, containerWidth / widthPx);
      setScale(s);
      canvas.width = Math.round(widthPx * s);
      canvas.height = Math.round(heightPx * s);
      redraw(canvas, img, s, pickedPoints);
    };
    img.src = dataUrl;
  }, [dataUrl, widthPx, heightPx]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    redraw(canvas, img, scale, pickedPoints);
  }, [pickedPoints, scale]);

  function redraw(
    canvas: HTMLCanvasElement,
    img: HTMLImageElement,
    s: number,
    points: Array<[number, number]>
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    // Draw markers
    points.forEach(([u, v], idx) => {
      const cx = u * s;
      const cy = v * s;
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, 2 * Math.PI);
      ctx.strokeStyle = idx === 0 ? "#22c55e" : "#f97316";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.fill();
      ctx.fillStyle = idx === 0 ? "#15803d" : "#ea580c";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(idx + 1), cx, cy);
    });
  }

  function handleClick(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    // Convert rendered px → image px
    const s = canvas.width / widthPx;
    onPick([cx / s, cy / s]);
  }

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      className={`overlay-image-picker${active ? " overlay-image-picker--active" : ""}`}
      aria-label="Click to select a control point on the image"
      role="img"
      style={{ cursor: active ? "crosshair" : "default" }}
    />
  );
}

// ---- Main component -------------------------------------------------------

/**
 * Step sequence:
 *   0 — click point 1 on image
 *   1 — click point 1 on map
 *   2 — click point 2 on image
 *   3 — click point 2 on map
 *   4 — review / apply
 */
type Step = 0 | 1 | 2 | 3 | 4;

const STEP_INSTRUCTIONS: Record<Step, string> = {
  0: "Step 1 of 4: Click a recognisable landmark on the image.",
  1: "Step 2 of 4: Click the corresponding location on the map.",
  2: "Step 3 of 4: Click a second landmark on the image.",
  3: "Step 4 of 4: Click the corresponding location on the map.",
  4: "Control points set. Review and click Apply."
};

type Props = {
  overlay: Omit<RasterOverlay, "corners_lnglat" | "control_points">;
  /** App.tsx calls this to register a callback that receives the next map click. */
  onMapPickStart: (callback: (lnglat: [number, number]) => void) => void;
  /** App.tsx calls this to deregister the map-pick callback. */
  onMapPickEnd: () => void;
  onApply: (overlay: RasterOverlay) => void;
  onBack: () => void;
  onCancel: () => void;
};

export default function RasterOverlay2Point({
  overlay,
  onMapPickStart,
  onMapPickEnd,
  onApply,
  onBack,
  onCancel
}: Props) {
  const [step, setStep] = useState<Step>(0);
  const [imgPoints, setImgPoints] = useState<Array<[number, number]>>([]);
  const [mapPoints, setMapPoints] = useState<Array<[number, number]>>([]);
  const [error, setError] = useState<string | null>(null);
  const setMode = useEditStore((s) => s.setMode);

  // When in a "pick map" step, put the store in pick_control_point mode so
  // MapView shows crosshair but doesn't create a draft point.
  useEffect(() => {
    if (step === 1 || step === 3) {
      setMode("pick_control_point");
      onMapPickStart((lnglat) => {
        setMapPoints((prev) => {
          const updated = [...prev, lnglat];
          return updated;
        });
        setStep((s) => (s === 1 ? 2 : 4) as Step);
        setMode("view");
        onMapPickEnd();
      });
    }
    return () => {
      // Cleanup: if the component unmounts mid-pick, restore mode.
      setMode("view");
      onMapPickEnd();
    };
    // Only re-run when the step changes to a map-pick step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  function handleImagePick(px: [number, number]) {
    setImgPoints((prev) => [...prev, px]);
    setStep((s) => (s === 0 ? 1 : 3) as Step);
  }

  function handleApply() {
    setError(null);
    if (imgPoints.length < 2 || mapPoints.length < 2) {
      setError("Both control point pairs must be set before applying.");
      return;
    }
    try {
      const params = computeAffine(imgPoints[0], imgPoints[1], mapPoints[0], mapPoints[1]);
      const corners = deriveCorners(params, overlay.image_width_px, overlay.image_height_px);
      const controlPoints: ControlPoint[] = [
        { img_px: imgPoints[0], map_lnglat: mapPoints[0] },
        { img_px: imgPoints[1], map_lnglat: mapPoints[1] }
      ];
      onApply({
        ...(overlay as RasterOverlay),
        mode: "2point",
        corners_lnglat: corners,
        control_points: controlPoints
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Affine computation failed.");
    }
  }

  function handleReset() {
    setImgPoints([]);
    setMapPoints([]);
    setStep(0);
    setError(null);
    setMode("view");
    onMapPickEnd();
  }

  const waitingForImage = step === 0 || step === 2;
  const waitingForMap = step === 1 || step === 3;
  const readyToApply = step === 4;

  return (
    <div className="overlay-modal-backdrop" role="dialog" aria-modal="true" aria-label="Set 2-point affine georef">
      <div className="overlay-modal overlay-modal--wide">
        <div className="overlay-modal-header">
          <h2>2-point georef</h2>
          <button className="overlay-modal-close" onClick={onCancel} aria-label="Cancel">
            ✕
          </button>
        </div>

        <div className="overlay-2point-body">
          <p className="overlay-2point-instruction" role="status" aria-live="polite">
            {STEP_INSTRUCTIONS[step]}
          </p>

          <p className="overlay-uploader-hint">
            Note: this method treats degrees as Cartesian. Best for overlays
            under ~5 km. For larger areas, use 4-corner mode instead.
          </p>

          {waitingForMap && (
            <p className="overlay-2point-map-prompt" role="alert">
              The modal is behind the map — click your landmark on the map now.
            </p>
          )}

          <div className="overlay-2point-image-wrap">
            <ImagePicker
              dataUrl={overlay.image_data_url}
              widthPx={overlay.image_width_px}
              heightPx={overlay.image_height_px}
              pickedPoints={imgPoints}
              active={waitingForImage}
              onPick={handleImagePick}
            />
          </div>

          {/* Show which map points have been collected */}
          {mapPoints.length > 0 && (
            <ul className="overlay-2point-map-pts">
              {mapPoints.map((pt, i) => (
                <li key={i}>
                  Map point {i + 1}: {pt[0].toFixed(5)}, {pt[1].toFixed(5)}
                </li>
              ))}
            </ul>
          )}

          {error && (
            <p className="overlay-error" role="alert">{error}</p>
          )}

          <div className="overlay-modal-actions">
            <button className="form-btn" onClick={handleReset}>
              Reset
            </button>
            <button className="form-btn" onClick={onBack}>
              ← Back
            </button>
            <button className="form-btn" onClick={onCancel}>
              Cancel
            </button>
            <button
              className="form-btn form-btn--primary"
              disabled={!readyToApply}
              onClick={handleApply}
            >
              Apply
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
