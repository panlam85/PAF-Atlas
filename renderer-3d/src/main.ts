/**
 * main.ts — entry point for the Athens 3D Cesium viewer (W1).
 *
 * Imports the Cesium widget stylesheet so the viewer renders correctly.
 * All viewer logic lives in viewer.ts.
 */

import "cesium/Build/Cesium/Widgets/widgets.css";
import { initViewer } from "./viewer.js";

const container = document.getElementById("cesiumContainer");
if (!container) {
  throw new Error(
    'Mount element #cesiumContainer not found. Check index.html.'
  );
}

initViewer("cesiumContainer").catch((err: unknown) => {
  console.error("[athens-3d] Failed to initialise Cesium viewer:", err);
});
