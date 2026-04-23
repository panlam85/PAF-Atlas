import type { StyleSpecification } from "maplibre-gl";
import type maplibregl from "maplibre-gl";
import { PMTiles, Protocol } from "pmtiles";

const PMTILES_BASENAME = "attica-basemap.pmtiles";
const PMTILES_PATH = `/tiles/${PMTILES_BASENAME}`;

const cartoFallbackStyle: StyleSpecification = {
  version: 8,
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

let protocolRegistered = false;
let protocolInstance: Protocol | null = null;

function ensurePmtilesProtocol(maplibre: typeof maplibregl): Protocol {
  if (!protocolInstance) {
    protocolInstance = new Protocol();
  }
  if (!protocolRegistered) {
    maplibre.addProtocol("pmtiles", protocolInstance.tile);
    protocolRegistered = true;
  }
  return protocolInstance;
}

async function canAccessPmtilesFile(): Promise<boolean> {
  try {
    const response = await fetch(PMTILES_PATH, { method: "HEAD" });
    return response.ok;
  } catch {
    return false;
  }
}

function inferPmtilesSourceLayerId(metadata: Record<string, unknown>): string | null {
  const vectorLayers = metadata.vector_layers;
  if (!Array.isArray(vectorLayers) || vectorLayers.length === 0) {
    return null;
  }
  const firstLayer = vectorLayers[0] as Record<string, unknown>;
  return typeof firstLayer.id === "string" ? firstLayer.id : null;
}

function buildPmtilesStyle(sourceUrl: string, sourceLayer: string): StyleSpecification {
  return {
    version: 8,
    sources: {
      attica_pmtiles: {
        type: "vector",
        url: sourceUrl,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }
    },
    layers: [
      {
        id: "attica-land-polygons",
        type: "fill",
        source: "attica_pmtiles",
        "source-layer": sourceLayer,
        filter: ["in", ["geometry-type"], ["literal", ["Polygon", "MultiPolygon"]]],
        paint: {
          "fill-color": "#f1ead8",
          "fill-opacity": 0.95
        }
      },
      {
        id: "attica-linework",
        type: "line",
        source: "attica_pmtiles",
        "source-layer": sourceLayer,
        filter: ["in", ["geometry-type"], ["literal", ["LineString", "MultiLineString"]]],
        paint: {
          "line-color": "#a09c90",
          "line-width": 1.2,
          "line-opacity": 0.75
        }
      },
      {
        id: "attica-points",
        type: "circle",
        source: "attica_pmtiles",
        "source-layer": sourceLayer,
        filter: ["in", ["geometry-type"], ["literal", ["Point", "MultiPoint"]]],
        paint: {
          "circle-color": "#8c8679",
          "circle-radius": 1.6,
          "circle-opacity": 0.65
        }
      }
    ]
  };
}

export async function loadBaseStyle(maplibre: typeof maplibregl): Promise<StyleSpecification> {
  const fileExists = await canAccessPmtilesFile();
  if (!fileExists) {
    return cartoFallbackStyle;
  }

  try {
    const absoluteUrl = new URL(PMTILES_PATH, window.location.href).toString();
    const protocol = ensurePmtilesProtocol(maplibre);
    const pmtilesArchive = new PMTiles(absoluteUrl);
    protocol.add(pmtilesArchive);
    const metadata = (await pmtilesArchive.getMetadata()) as Record<string, unknown>;
    const sourceLayer = inferPmtilesSourceLayerId(metadata);

    if (!sourceLayer) {
      return cartoFallbackStyle;
    }

    return buildPmtilesStyle(`pmtiles://${absoluteUrl}`, sourceLayer);
  } catch (error) {
    console.warn("Failed to initialize PMTiles basemap, falling back to Carto Positron.", error);
    return cartoFallbackStyle;
  }
}
