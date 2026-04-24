import type { StyleSpecification } from "maplibre-gl";

export const baseStyle: StyleSpecification = {
  version: 8,
  // Glyphs endpoint for text labels (cluster counts etc.).
  // Uses OpenMapTiles' public font CDN.
  glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
  sources: {
    carto_positron: {
      type: "raster",
      tiles: [
        "https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
        "https://b.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
        "https://c.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png"
      ],
      tileSize: 256,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
    }
  },
  layers: [
    {
      id: "carto_positron",
      source: "carto_positron",
      type: "raster"
    }
  ]
};
