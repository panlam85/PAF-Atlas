/**
 * useEditStore — Zustand slice for in-app editing (Phase 1 + 2).
 *
 * localStorage keys:
 *   atlas_drafts_v1          — persisted draft list (DraftFeature[])
 *   atlas_author_v1          — persisted author handle (string)
 *   atlas_raster_overlay_v1  — persisted RasterOverlay (Phase 2)
 *
 * Drafts are never written back to data/layers/; the "Download proposal"
 * button emits them for human review and optional ingest via
 * data/scripts/ingest-drafts.mjs.
 */

import { create } from "zustand";
import { nanoid } from "nanoid";
import type { Geometry } from "geojson";
import type { Confidence, EvidenceLevel } from "../data/types";

// ---- Types ----------------------------------------------------------------

export type EditMode =
  | "view"
  | "add_point"
  | "edit_properties"
  | "pick_control_point"
  | "move_point"
  | "propose_delete"
  | "draw_line"
  | "draw_polygon"
  | "edit_relations"
  | "edit_geometry";

// ---- Raster overlay (Phase 2) --------------------------------------------

export interface ControlPoint {
  /** Pixel coordinate on the uploaded image [x, y] (origin = top-left). */
  img_px: [number, number];
  /** Corresponding map coordinate [lng, lat]. */
  map_lnglat: [number, number];
}

/**
 * A single raster overlay backed by a base64 PNG.
 * corners_lnglat uses MapLibre image-source order: [NW, NE, SE, SW].
 */
export interface RasterOverlay {
  id: string;
  source_file_name: string;
  /** Full base64 data URL — "data:image/png;base64,..." */
  image_data_url: string;
  image_width_px: number;
  image_height_px: number;
  mode: "4corner" | "2point";
  /** Set for both modes after georef is confirmed. Order: [NW, NE, SE, SW]. */
  corners_lnglat?: {
    nw: [number, number];
    ne: [number, number];
    se: [number, number];
    sw: [number, number];
  };
  /** Set only for 2point mode (two pairs of image→map correspondences). */
  control_points?: ControlPoint[];
  visible: boolean;
  opacity: number; // 0..1
}

/** All layers that can receive draft features (points, lines, or polygons). */
export type TargetLayer =
  | "settlements"
  | "sanctuaries"
  | "defense"
  | "infrastructure"
  | "funerary"
  | "hydrology"
  | "battlefields"
  | "culture"
  | "terrain";

export interface DraftProperties {
  id: string;
  name: string;
  name_greek?: string;
  kind: string;
  confidence: Confidence;
  evidence_level: EvidenceLevel;
  source_ids: string[];
  region?: string;
  part_of?: string;
  notes?: string;
  // Draft-only metadata (stripped by ingest script before committing)
  target_layer: TargetLayer;
  _draft_id: string;
  draft_created_at: string;
  draft_author: string;
}

/** An add-point draft — a full GeoJSON Feature with draft metadata.
 * Geometry may be Point (single) or MultiPoint (shift-click to add parts). */
export interface AddPointDraft {
  kind: "add_point";
  _draft_id: string;
  type: "Feature";
  geometry: Geometry;
  properties: DraftProperties;
}

/** An edit-properties draft — a property patch against an existing canonical feature. */
export interface EditPropertiesDraft {
  kind: "edit_properties";
  _draft_id: string;
  target_feature_id: string;
  target_layer: TargetLayer;
  properties_patch: Partial<DraftProperties>;
  draft_created_at: string;
  draft_author: string;
}

/** A move-point draft — records the intended relocation of an existing feature. */
export interface MoveDraft {
  kind: "move_point";
  _draft_id: string;
  target_feature_id: string;
  /** Original coordinates [lng, lat], captured at draft creation. */
  original_lnglat: [number, number];
  /** New intended coordinates [lng, lat]. */
  new_lnglat: [number, number];
  /** Mandatory scholarly justification for the relocation. */
  reason: string;
  draft_created_at: string;
  draft_author: string;
}

/** A propose-delete draft — soft flag against an existing canonical feature. */
export interface DeleteProposalDraft {
  kind: "propose_delete";
  _draft_id: string;
  target_feature_id: string;
  target_layer: TargetLayer;
  reason: string;
  draft_created_at: string;
  draft_author: string;
}

/** Target layers that accept LineString geometry. */
export type LineTargetLayer = "defense" | "infrastructure" | "hydrology";

/** Target layers that accept Polygon geometry. */
export type PolygonTargetLayer = "terrain" | "battlefields";

/** An add-line draft — a proposed new LineString or MultiLineString feature. */
export interface LineDraft {
  kind: "add_line";
  _draft_id: string;
  type: "Feature";
  geometry:
    | { type: "LineString"; coordinates: [number, number][] }
    | { type: "MultiLineString"; coordinates: [number, number][][] };
  properties: DraftProperties & { target_layer: LineTargetLayer; vertex_status?: string[] };
  target_layer: LineTargetLayer;
}

/** An add-polygon draft — a proposed new Polygon or MultiPolygon feature. */
export interface PolygonDraft {
  kind: "add_polygon";
  _draft_id: string;
  type: "Feature";
  geometry:
    | { type: "Polygon"; coordinates: [number, number][][] }
    | { type: "MultiPolygon"; coordinates: [number, number][][][] };
  properties: DraftProperties & { target_layer: PolygonTargetLayer };
  target_layer: PolygonTargetLayer;
}

/**
 * Vertex address for LineString/Polygon/Multi* geometries.
 * For LineString: ring_index is always 0.
 * For Polygon: ring_index 0 = exterior ring, 1+ = holes.
 * For Multi* types (Phase 6): part_index selects the sub-geometry.
 */
export interface VertexAddress {
  /** Index of the sub-geometry (for Multi* types). 0 for single-part. */
  part_index: number;
  /** Index of the ring within the polygon. 0 for exterior / LineString. */
  ring_index: number;
  /** Index of the vertex within the ring. -1 = insert after the segment. */
  vertex_index: number;
}

/** Operation kinds for a single vertex edit. */
export type VertexEditKind = "move" | "remove" | "insert";

/** A single vertex edit within an edit_geometry draft. */
export interface VertexEdit {
  kind: VertexEditKind;
  address: VertexAddress;
  /** New coordinates [lng, lat]. Required for 'move' and 'insert'. */
  new_lnglat?: [number, number];
  /** Original coordinates [lng, lat] at the time of edit. For 'move' and 'remove'. */
  original_lnglat?: [number, number];
}

/**
 * An edit-geometry draft — records vertex-level changes to an existing
 * LineString or Polygon feature. Multiple vertex edits accumulate per draft.
 * Ingest applies them in order to reconstruct the final geometry.
 */
export interface EditGeometryDraft {
  kind: "edit_geometry";
  _draft_id: string;
  target_feature_id: string;
  target_layer: TargetLayer;
  edits: VertexEdit[];
  draft_created_at: string;
  draft_author: string;
}

/** A relation draft — a proposed new relation entry. */
export interface RelationDraft {
  kind: "add_relation";
  _draft_id: string;
  relation: {
    id: string;
    subject_id: string;
    predicate: string;
    predicate_detail?: string;
    object_id: string;
    confidence: "high" | "medium" | "low" | "working";
    source_ids: string[];
    citation_note?: string;
    period?: string;
    geometry_status?: string;
    provenance_phase?: string | string[];
    draft_author?: string;
    [key: string]: unknown;
  };
  draft_created_at: string;
  draft_author: string;
}

export type DraftFeature =
  | AddPointDraft
  | EditPropertiesDraft
  | MoveDraft
  | DeleteProposalDraft
  | LineDraft
  | PolygonDraft
  | RelationDraft
  | EditGeometryDraft;

// ---- Persistence helpers --------------------------------------------------

const LS_DRAFTS_KEY = "atlas_drafts_v1";
const LS_AUTHOR_KEY = "atlas_author_v1";
const LS_OVERLAY_KEY = "atlas_raster_overlay_v1";

/**
 * Hard size limit for uploaded overlay images. We still reject at 20 MB to
 * guard against runaway base64 parsing, but we only *persist* up to ~3.5 MB
 * (the ReferencePanel cap) to stay inside the typical 5–10 MB origin quota.
 */
export const OVERLAY_MAX_BYTES = 20 * 1024 * 1024; // 20 MB
export const OVERLAY_PERSIST_BYTES = 3.5 * 1024 * 1024; // 3.5 MB

/**
 * Versioned envelope for atlas_drafts_v1.
 *
 * Shape on disk (version 1): { version: 1, payload: DraftFeature[] }
 * Legacy (version 0): a raw DraftFeature[] array (pre-envelope era)
 *
 * Migration rules:
 *   - Array (legacy v0) → wrap as v1 transparently
 *   - { version: 1, payload } → use payload
 *   - Unknown version → discard and warn (prefer data loss to type corruption)
 */
interface DraftsEnvelope {
  version: 1;
  payload: DraftFeature[];
}

function loadDrafts(): DraftFeature[] {
  try {
    const raw = localStorage.getItem(LS_DRAFTS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    // v0 legacy: raw array
    if (Array.isArray(parsed)) {
      return parsed as DraftFeature[];
    }
    // v1 envelope
    if (parsed !== null && typeof parsed === "object" && "version" in parsed) {
      const env = parsed as DraftsEnvelope;
      if (env.version === 1 && Array.isArray(env.payload)) {
        return env.payload;
      }
      console.warn(`atlas: atlas_drafts_v1 has unknown version ${String((parsed as Record<string, unknown>).version)}; discarding`);
      return [];
    }
    return [];
  } catch {
    return [];
  }
}

function saveDrafts(drafts: DraftFeature[]): void {
  try {
    const envelope: DraftsEnvelope = { version: 1, payload: drafts };
    localStorage.setItem(LS_DRAFTS_KEY, JSON.stringify(envelope));
  } catch {
    // QuotaExceededError — drafts stay in memory only
    console.warn("atlas: localStorage quota exceeded; drafts not persisted");
  }
}

function loadAuthor(): string {
  try {
    return localStorage.getItem(LS_AUTHOR_KEY) ?? "";
  } catch {
    return "";
  }
}

function saveAuthor(author: string): void {
  try {
    localStorage.setItem(LS_AUTHOR_KEY, author);
  } catch {
    // ignore
  }
}

/**
 * Versioned envelope for atlas_raster_overlay_v1.
 *
 * Shape on disk (version 1): { version: 1, payload: RasterOverlay }
 * Legacy (version 0): a raw RasterOverlay object (pre-envelope era) — detected
 *   by absence of a top-level `version` field.
 *
 * Migration rules:
 *   - Object without `version` (legacy v0) → use directly
 *   - { version: 1, payload } → use payload
 *   - Unknown version → discard and warn
 */
interface OverlayEnvelope {
  version: 1;
  payload: RasterOverlay;
}

function loadOverlay(): RasterOverlay | null {
  try {
    const raw = localStorage.getItem(LS_OVERLAY_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object") return null;
    const obj = parsed as Record<string, unknown>;
    // v1 envelope
    if ("version" in obj) {
      if (obj.version === 1 && obj.payload && typeof obj.payload === "object") {
        return obj.payload as RasterOverlay;
      }
      console.warn(`atlas: atlas_raster_overlay_v1 has unknown version ${String(obj.version)}; discarding`);
      return null;
    }
    // v0 legacy: raw RasterOverlay object (no version field)
    return parsed as RasterOverlay;
  } catch {
    return null;
  }
}

function saveOverlay(overlay: RasterOverlay | null): void {
  try {
    if (overlay === null) {
      localStorage.removeItem(LS_OVERLAY_KEY);
      return;
    }
    // Only persist overlays whose base64 data URL is within the quota-safe limit.
    // Larger overlays stay in memory but won't survive a reload.
    const approxBytes = overlay.image_data_url.length * 0.75; // base64 → bytes approx
    if (approxBytes <= OVERLAY_PERSIST_BYTES) {
      const envelope: OverlayEnvelope = { version: 1, payload: overlay };
      localStorage.setItem(LS_OVERLAY_KEY, JSON.stringify(envelope));
    } else {
      // Remove any stale persisted value; the overlay lives in memory only.
      localStorage.removeItem(LS_OVERLAY_KEY);
    }
  } catch {
    // QuotaExceededError — overlay stays in memory only
    console.warn("atlas: localStorage quota exceeded; overlay not persisted");
  }
}

// ---- Store ----------------------------------------------------------------

interface EditState {
  mode: EditMode;
  pendingDrafts: DraftFeature[];
  selectedDraftId: string | null;
  author: string;
  /** The active raster overlay, or null if none loaded. */
  rasterOverlay: RasterOverlay | null;

  setMode(m: EditMode): void;
  setAuthor(name: string): void;

  /**
   * Create an add-point draft at the given lngLat.
   * Returns the new _draft_id so the caller can open the form.
   */
  addDraftPoint(lngLat: { lng: number; lat: number }): string;

  /** Persist form edits to an existing draft (add_point or edit_properties). */
  updateDraft(id: string, patch: Partial<DraftFeature>): void;

  /**
   * Record an edit-properties patch for an existing canonical feature.
   * Returns the new _draft_id.
   */
  addEditDraft(targetFeatureId: string, targetLayer: TargetLayer, patch: Partial<DraftProperties>): string;

  /**
   * Record a move-point draft for an existing canonical feature.
   * Returns the new _draft_id.
   */
  addMoveDraft(
    targetFeatureId: string,
    originalLnglat: [number, number],
    newLnglat: [number, number],
    reason: string
  ): string;

  /**
   * Record a propose-delete draft against an existing canonical feature.
   * Returns the new _draft_id.
   */
  addDeleteProposalDraft(targetFeatureId: string, targetLayer: TargetLayer, reason: string): string;

  /**
   * Finalize a drawn line and save as LineDraft.
   * Returns the new _draft_id.
   */
  addLineDraft(
    coords: [number, number][],
    targetLayer: LineTargetLayer,
    properties: Partial<DraftProperties> & { vertex_status?: string[] }
  ): string;

  /**
   * Finalize a drawn polygon and save as PolygonDraft.
   * Returns the new _draft_id.
   */
  addPolygonDraft(
    ring: [number, number][],
    targetLayer: PolygonTargetLayer,
    properties: Partial<DraftProperties>
  ): string;

  /**
   * Save a relation proposal.
   * Returns the new _draft_id.
   */
  addRelationDraft(relation: RelationDraft["relation"]): string;

  /**
   * Add a second point to an existing add_point draft, converting it to MultiPoint.
   * If draftId is null or not found, creates a new draft. Returns the _draft_id.
   */
  addPointToDraft(draftId: string | null, lngLat: { lng: number; lat: number }): string;

  /**
   * Add a new part (ring / sub-geometry) to an existing LineDraft or PolygonDraft.
   * Converts LineString → MultiLineString or Polygon → MultiPolygon.
   */
  addPartToDraft(draftId: string, newCoords: [number, number][]): void;

  /**
   * Create a new edit-geometry draft for a target feature.
   * Returns the new _draft_id.
   */
  addEditGeometryDraft(targetFeatureId: string, targetLayer: TargetLayer): string;

  /**
   * Append a vertex edit to an existing edit_geometry draft.
   * If no draft exists for this feature, creates one first.
   */
  appendVertexEdit(targetFeatureId: string, targetLayer: TargetLayer, edit: VertexEdit): void;

  removeDraft(id: string): void;
  clearDrafts(): void;
  setSelectedDraftId(id: string | null): void;

  /** Replace or clear the active raster overlay. */
  setRasterOverlay(overlay: RasterOverlay | null): void;
  /** Update opacity in place (0..1). */
  setOverlayOpacity(opacity: number): void;
  /** Toggle visibility in place. */
  setOverlayVisible(visible: boolean): void;
}

export const useEditStore = create<EditState>((set, get) => ({
  mode: "view",
  pendingDrafts: loadDrafts(),
  selectedDraftId: null,
  author: loadAuthor(),
  rasterOverlay: loadOverlay(),

  setMode(m) {
    set({ mode: m });
  },

  setAuthor(name) {
    saveAuthor(name);
    set({ author: name });
  },

  setRasterOverlay(overlay) {
    saveOverlay(overlay);
    set({ rasterOverlay: overlay });
  },

  setOverlayOpacity(opacity) {
    const current = get().rasterOverlay;
    if (!current) return;
    const updated = { ...current, opacity };
    saveOverlay(updated);
    set({ rasterOverlay: updated });
  },

  setOverlayVisible(visible) {
    const current = get().rasterOverlay;
    if (!current) return;
    const updated = { ...current, visible };
    saveOverlay(updated);
    set({ rasterOverlay: updated });
  },

  addDraftPoint(lngLat) {
    const id = nanoid();
    const now = new Date().toISOString();
    const author = get().author;

    const draft: AddPointDraft = {
      kind: "add_point",
      _draft_id: id,
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [lngLat.lng, lngLat.lat]
      },
      properties: {
        id: `draft-${id}`,
        name: "",
        kind: "building",
        confidence: "working",
        evidence_level: "conjectural",
        source_ids: [],
        target_layer: "settlements",
        _draft_id: id,
        draft_created_at: now,
        draft_author: author
      }
    };

    const updated = [...get().pendingDrafts, draft];
    saveDrafts(updated);
    set({ pendingDrafts: updated, selectedDraftId: id });
    return id;
  },

  updateDraft(id, patch) {
    const updated: DraftFeature[] = get().pendingDrafts.map((d) => {
      if (d._draft_id !== id) return d;
      if (d.kind === "add_point") {
        return { ...d, ...(patch as Partial<AddPointDraft>) } as AddPointDraft;
      }
      if (d.kind === "add_line") {
        // Only merge fields valid for LineDraft: properties, target_layer, geometry
        const p = patch as Partial<LineDraft>;
        return {
          ...d,
          ...(p.properties !== undefined ? { properties: { ...d.properties, ...p.properties } } : {}),
          ...(p.target_layer !== undefined ? { target_layer: p.target_layer } : {}),
          ...(p.geometry !== undefined ? { geometry: p.geometry } : {})
        } as LineDraft;
      }
      if (d.kind === "add_polygon") {
        // Only merge fields valid for PolygonDraft: properties, target_layer, geometry
        const p = patch as Partial<PolygonDraft>;
        return {
          ...d,
          ...(p.properties !== undefined ? { properties: { ...d.properties, ...p.properties } } : {}),
          ...(p.target_layer !== undefined ? { target_layer: p.target_layer } : {}),
          ...(p.geometry !== undefined ? { geometry: p.geometry } : {})
        } as PolygonDraft;
      }
      // edit_properties, move_point, propose_delete, add_relation, edit_geometry:
      // spread patch generically — these callers are responsible for correct fields.
      return { ...d, ...patch } as DraftFeature;
    });
    saveDrafts(updated);
    set({ pendingDrafts: updated });
  },

  addEditDraft(targetFeatureId, targetLayer, patch) {
    const id = nanoid();
    const now = new Date().toISOString();
    const author = get().author;

    const draft: EditPropertiesDraft = {
      kind: "edit_properties",
      _draft_id: id,
      target_feature_id: targetFeatureId,
      target_layer: targetLayer,
      properties_patch: patch,
      draft_created_at: now,
      draft_author: author
    };

    const updated = [...get().pendingDrafts, draft];
    saveDrafts(updated);
    set({ pendingDrafts: updated, selectedDraftId: id });
    return id;
  },

  addMoveDraft(targetFeatureId, originalLnglat, newLnglat, reason) {
    const id = nanoid();
    const now = new Date().toISOString();
    const author = get().author;

    const draft: MoveDraft = {
      kind: "move_point",
      _draft_id: id,
      target_feature_id: targetFeatureId,
      original_lnglat: originalLnglat,
      new_lnglat: newLnglat,
      reason,
      draft_created_at: now,
      draft_author: author
    };

    const updated = [...get().pendingDrafts, draft];
    saveDrafts(updated);
    set({ pendingDrafts: updated, selectedDraftId: id });
    return id;
  },

  addDeleteProposalDraft(targetFeatureId, targetLayer, reason) {
    const id = nanoid();
    const now = new Date().toISOString();
    const author = get().author;

    const draft: DeleteProposalDraft = {
      kind: "propose_delete",
      _draft_id: id,
      target_feature_id: targetFeatureId,
      target_layer: targetLayer,
      reason,
      draft_created_at: now,
      draft_author: author
    };

    const updated = [...get().pendingDrafts, draft];
    saveDrafts(updated);
    set({ pendingDrafts: updated, selectedDraftId: id });
    return id;
  },

  addLineDraft(coords, targetLayer, properties) {
    const id = nanoid();
    const now = new Date().toISOString();
    const author = get().author;

    const draft: LineDraft = {
      kind: "add_line",
      _draft_id: id,
      type: "Feature",
      geometry: { type: "LineString", coordinates: coords },
      properties: {
        id: `line-draft-${id}`,
        name: properties.name ?? "",
        kind: properties.kind ?? "wall",
        confidence: properties.confidence ?? "working",
        evidence_level: properties.evidence_level ?? "conjectural",
        source_ids: properties.source_ids ?? [],
        target_layer: targetLayer,
        _draft_id: id,
        draft_created_at: now,
        draft_author: author,
        ...(properties.vertex_status ? { vertex_status: properties.vertex_status } : {}),
        ...(properties.region ? { region: properties.region } : {}),
        ...(properties.part_of ? { part_of: properties.part_of } : {}),
        ...(properties.notes ? { notes: properties.notes } : {})
      },
      target_layer: targetLayer
    };

    const updated = [...get().pendingDrafts, draft];
    saveDrafts(updated);
    set({ pendingDrafts: updated, selectedDraftId: id });
    return id;
  },

  addPolygonDraft(ring, targetLayer, properties) {
    const id = nanoid();
    const now = new Date().toISOString();
    const author = get().author;

    // Ensure ring is closed
    const closed = [...ring];
    const first = closed[0];
    const last = closed[closed.length - 1];
    if (first && last && (first[0] !== last[0] || first[1] !== last[1])) {
      closed.push(first);
    }

    const draft: PolygonDraft = {
      kind: "add_polygon",
      _draft_id: id,
      type: "Feature",
      geometry: { type: "Polygon", coordinates: [closed] },
      properties: {
        id: `poly-draft-${id}`,
        name: properties.name ?? "",
        kind: properties.kind ?? "terrain",
        confidence: properties.confidence ?? "working",
        evidence_level: properties.evidence_level ?? "conjectural",
        source_ids: properties.source_ids ?? [],
        target_layer: targetLayer,
        _draft_id: id,
        draft_created_at: now,
        draft_author: author,
        ...(properties.region ? { region: properties.region } : {}),
        ...(properties.part_of ? { part_of: properties.part_of } : {}),
        ...(properties.notes ? { notes: properties.notes } : {})
      },
      target_layer: targetLayer
    };

    const updated = [...get().pendingDrafts, draft];
    saveDrafts(updated);
    set({ pendingDrafts: updated, selectedDraftId: id });
    return id;
  },

  addRelationDraft(relation) {
    const id = nanoid();
    const now = new Date().toISOString();
    const author = get().author;

    const draft: RelationDraft = {
      kind: "add_relation",
      _draft_id: id,
      relation,
      draft_created_at: now,
      draft_author: author
    };

    const updated = [...get().pendingDrafts, draft];
    saveDrafts(updated);
    set({ pendingDrafts: updated, selectedDraftId: id });
    return id;
  },

  addPointToDraft(draftId, lngLat) {
    const drafts = get().pendingDrafts;
    const existingIdx = draftId
      ? drafts.findIndex((d) => d._draft_id === draftId && d.kind === "add_point")
      : -1;

    if (existingIdx !== -1) {
      const existing = drafts[existingIdx] as AddPointDraft;
      let newGeom: Geometry;
      if (existing.geometry.type === "Point") {
        newGeom = {
          type: "MultiPoint",
          coordinates: [existing.geometry.coordinates as [number, number], [lngLat.lng, lngLat.lat]]
        };
      } else if (existing.geometry.type === "MultiPoint") {
        newGeom = {
          type: "MultiPoint",
          coordinates: [...(existing.geometry.coordinates as [number, number][]), [lngLat.lng, lngLat.lat]]
        };
      } else {
        // Unexpected geometry type — create new draft
        return get().addDraftPoint(lngLat);
      }
      const updated = drafts.map((d, i) =>
        i === existingIdx ? { ...existing, geometry: newGeom } : d
      );
      saveDrafts(updated);
      set({ pendingDrafts: updated });
      return existing._draft_id;
    }

    return get().addDraftPoint(lngLat);
  },

  addPartToDraft(draftId, newCoords) {
    const drafts = get().pendingDrafts;
    const idx = drafts.findIndex((d) => d._draft_id === draftId);
    if (idx === -1) return;
    const draft = drafts[idx];

    let updated: DraftFeature[];
    if (draft.kind === "add_line") {
      const lineDraft = draft as LineDraft;
      let newGeom: LineDraft["geometry"];
      if (lineDraft.geometry.type === "LineString") {
        newGeom = {
          type: "MultiLineString",
          coordinates: [lineDraft.geometry.coordinates, newCoords]
        };
      } else {
        newGeom = {
          type: "MultiLineString",
          coordinates: [...(lineDraft.geometry as { type: "MultiLineString"; coordinates: [number, number][][] }).coordinates, newCoords]
        };
      }
      updated = drafts.map((d, i) => i === idx ? { ...lineDraft, geometry: newGeom } : d);
    } else if (draft.kind === "add_polygon") {
      const polyDraft = draft as PolygonDraft;
      // newCoords is an exterior ring — wrap in Polygon format
      const first = newCoords[0];
      const last = newCoords[newCoords.length - 1];
      const closed = first && last && (first[0] !== last[0] || first[1] !== last[1])
        ? [...newCoords, first]
        : newCoords;
      let newGeom: PolygonDraft["geometry"];
      if (polyDraft.geometry.type === "Polygon") {
        // Preserve all rings (exterior + any holes) from the source polygon.
        newGeom = {
          type: "MultiPolygon",
          coordinates: [polyDraft.geometry.coordinates, [closed]]
        };
      } else {
        newGeom = {
          type: "MultiPolygon",
          coordinates: [...(polyDraft.geometry as { type: "MultiPolygon"; coordinates: [number, number][][][] }).coordinates, [closed]]
        };
      }
      updated = drafts.map((d, i) => i === idx ? { ...polyDraft, geometry: newGeom } : d);
    } else {
      return;
    }

    saveDrafts(updated);
    set({ pendingDrafts: updated });
  },

  addEditGeometryDraft(targetFeatureId, targetLayer) {
    const id = nanoid();
    const now = new Date().toISOString();
    const author = get().author;

    const draft: EditGeometryDraft = {
      kind: "edit_geometry",
      _draft_id: id,
      target_feature_id: targetFeatureId,
      target_layer: targetLayer,
      edits: [],
      draft_created_at: now,
      draft_author: author
    };

    const updated = [...get().pendingDrafts, draft];
    saveDrafts(updated);
    set({ pendingDrafts: updated, selectedDraftId: id });
    return id;
  },

  appendVertexEdit(targetFeatureId, targetLayer, edit) {
    const drafts = get().pendingDrafts;
    // Find an existing edit_geometry draft for this feature
    const idx = drafts.findIndex(
      (d): d is EditGeometryDraft =>
        d.kind === "edit_geometry" && d.target_feature_id === targetFeatureId
    );

    if (idx !== -1) {
      const existing = drafts[idx] as EditGeometryDraft;
      const updated = drafts.map((d, i) =>
        i === idx ? { ...existing, edits: [...existing.edits, edit] } : d
      );
      saveDrafts(updated);
      set({ pendingDrafts: updated });
    } else {
      // Create a new draft with this first edit
      const id = nanoid();
      const now = new Date().toISOString();
      const author = get().author;
      const draft: EditGeometryDraft = {
        kind: "edit_geometry",
        _draft_id: id,
        target_feature_id: targetFeatureId,
        target_layer: targetLayer,
        edits: [edit],
        draft_created_at: now,
        draft_author: author
      };
      const updated = [...drafts, draft];
      saveDrafts(updated);
      set({ pendingDrafts: updated, selectedDraftId: id });
    }
  },

  removeDraft(id) {
    const updated = get().pendingDrafts.filter((d) => d._draft_id !== id);
    saveDrafts(updated);
    set({
      pendingDrafts: updated,
      selectedDraftId: get().selectedDraftId === id ? null : get().selectedDraftId
    });
  },

  clearDrafts() {
    saveDrafts([]);
    set({ pendingDrafts: [], selectedDraftId: null });
  },

  setSelectedDraftId(id) {
    set({ selectedDraftId: id });
  }
}));
