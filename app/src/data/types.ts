import type { Feature, FeatureCollection, Geometry } from "geojson";

export type Confidence = "high" | "medium" | "low" | "working";

export type LayerKey =
  | "anchors"
  | "walls"
  | "roads"
  | "hydrology"
  | "terrain"
  | "confidence_zones"
  | "camera_path"
  | "camera_path_points_1m";

export type ThematicLayerKey =
  | "anchors"
  | "walls"
  | "roads"
  | "hydrology"
  | "terrain"
  | "confidence_zones";

export interface AtlasProperties {
  id: string;
  name: string;
  kind: string;
  confidence: Confidence;
  source_ids: string[];
  notes?: string;
  period?: string;
  [key: string]: unknown;
}

export type AtlasFeature = Feature<Geometry, AtlasProperties>;
export type AtlasFeatureCollection = FeatureCollection<Geometry, AtlasProperties>;

export interface SourceRegisterRow {
  source_id: string;
  source_name: string;
  citation: string;
  url: string;
  type: string;
}

export type LayersByKey = Record<LayerKey, AtlasFeatureCollection>;
export type LayerVisibility = Record<ThematicLayerKey, boolean>;
