/**
 * viewer.ts — Cesium Viewer initialisation for the Athens 3D scene.
 *
 * W1 scope: bare terrain, free-fly camera, no data layers, no buildings.
 * All UI chrome that isn't useful for W1 is hidden to keep the viewport clean.
 */

import { Viewer, ShadowMode, SceneMode } from "cesium";
import { buildTerrainProvider } from "./terrain.js";
import { setDefaultCamera } from "./camera.js";

export async function initViewer(containerId: string): Promise<Viewer> {
  const terrainProvider = await buildTerrainProvider();

  const viewer = new Viewer(containerId, {
    terrainProvider,

    // Scene setup
    sceneMode: SceneMode.SCENE3D,
    scene3DOnly: true,

    // Hide UI widgets not needed in W1. The navigation help, geocoder,
    // home button, and timeline are distracting at this stage.
    animation: false,
    baseLayerPicker: false,
    fullscreenButton: false,
    geocoder: false,
    homeButton: false,
    infoBox: false,
    sceneModePicker: false,
    selectionIndicator: false,
    timeline: false,
    navigationHelpButton: false,

    // Shadows disabled for W1 — PBR lighting and sun position land in W8.
    shadows: false,
    terrainShadows: ShadowMode.DISABLED,

    // Suppress Cesium's default Ion token warning — we manage the token ourselves.
    // Ion.defaultAccessToken is set in terrain.ts if a token is provided.
    creditContainer: document.createElement("div"),
  });

  // Depth-test against terrain so the camera doesn't clip through the rock.
  viewer.scene.globe.depthTestAgainstTerrain = true;

  // Enable ground atmosphere for visual context.
  viewer.scene.globe.showGroundAtmosphere = true;

  // Set the initial camera position.
  setDefaultCamera(viewer);

  return viewer;
}
