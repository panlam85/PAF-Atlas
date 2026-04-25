/**
 * terrain.ts — terrain provider configuration for the Athens 3D viewer.
 *
 * W1 terrain strategy:
 *   Primary: ArcGIS World Elevation 3D (no API token required, open public service).
 *   This is Esri's public elevation service backed by SRTM + Copernicus data.
 *   Coverage for the Athens basin is ~10m posting resolution — enough to resolve
 *   the Acropolis rock, Mt. Lykabettos, and the basin slopes.
 *
 *   Fallback: Cesium Ion World Terrain, activated when VITE_CESIUM_ION_TOKEN is
 *   present in the environment. Ion terrain is SRTM + Copernicus GLO-30 at 1-arc-sec
 *   (30m) globally, slightly higher resolution for the Aegean region.
 *
 * Decision rationale: avoiding a committed token keeps W1 zero-credential. The
 * ArcGIS endpoint is public, heavily CDN-cached, and has no per-request auth
 * header requirement. For production (W6+), revisit the TOS for commercial use
 * and consider self-hosting via quantized-mesh tiles from Cesium ion paid tier.
 */

import {
  ArcGISTiledElevationTerrainProvider,
  CesiumTerrainProvider,
  Ion,
  TerrainProvider,
} from "cesium";

const ARCGIS_TERRAIN_URL =
  "https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer";

export async function buildTerrainProvider(): Promise<TerrainProvider> {
  const ionToken = import.meta.env.VITE_CESIUM_ION_TOKEN as string | undefined;

  if (ionToken && ionToken !== "your_token_here") {
    Ion.defaultAccessToken = ionToken;
    // Ion World Terrain: SRTM + Copernicus GLO-30, global coverage.
    return await CesiumTerrainProvider.fromIonAssetId(1);
  }

  // Token-free path: ArcGIS public elevation service.
  return await ArcGISTiledElevationTerrainProvider.fromUrl(ARCGIS_TERRAIN_URL);
}
