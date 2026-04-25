/**
 * camera.ts — Athens basin camera presets for the 3D viewer.
 *
 * Coordinate reference:
 *   Acropolis summit (Parthenon area): 37.9715°N, 23.7257°E, ~156m AMSL.
 *   Cesium uses lon/lat/height order in fromDegrees().
 *
 * Default view: positioned ~1500m to the east-southeast of the Acropolis,
 * at ~600m altitude, looking back WNW toward the rock. The heading of ~292.5°
 * (west-northwest) gives a good silhouette of the Acropolis against the Attica
 * plain and the bay in the far background.
 */

import {
  Cartesian3,
  HeadingPitchRange,
  Matrix4,
  Math as CesiumMath,
  Viewer,
} from "cesium";

/** Geographic center of the Acropolis rock (Parthenon area). */
export const ACROPOLIS = {
  longitude: 23.7257,
  latitude: 37.9715,
  /** Approximate summit elevation in metres above WGS-84 ellipsoid. */
  height: 156,
} as const;

/**
 * Set the viewer camera to the default Athens overview — looking at the
 * Acropolis from the east-southeast at ~600m altitude.
 *
 * After lookAt(), the camera is locked to orbit around the target.
 * `lookAtTransform(Matrix4.IDENTITY)` releases that lock so the user can
 * free-fly immediately. Without this line, all mouse/keyboard input rotates
 * around the Acropolis origin instead of moving the camera.
 */
export function setDefaultCamera(viewer: Viewer): void {
  const target = Cartesian3.fromDegrees(
    ACROPOLIS.longitude,
    ACROPOLIS.latitude,
    ACROPOLIS.height
  );

  // Heading: ~292.5° = WNW (camera faces west-northwest toward the Acropolis)
  // Pitch:   -15° = looking slightly downward
  // Range:   1500m from target
  viewer.camera.lookAt(
    target,
    new HeadingPitchRange(
      CesiumMath.toRadians(292.5),
      CesiumMath.toRadians(-15),
      1500
    )
  );

  // Unlock the camera so free-fly controls work after initial placement.
  viewer.camera.lookAtTransform(Matrix4.IDENTITY);
}

/**
 * Fly the camera smoothly to the default Athens view from wherever it is.
 * Useful for a "reset view" button in later weeks.
 */
export function flyToAcropolis(viewer: Viewer): void {
  viewer.camera.flyTo({
    destination: Cartesian3.fromDegrees(
      ACROPOLIS.longitude + 0.0135, // ~1500m east-southeast offset
      ACROPOLIS.latitude - 0.0045,
      600
    ),
    orientation: {
      heading: CesiumMath.toRadians(292.5),
      pitch: CesiumMath.toRadians(-15),
      roll: 0,
    },
    duration: 2,
  });
}
