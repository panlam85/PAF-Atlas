/**
 * useEditStore — Zustand slice for in-app editing (Phase 1).
 *
 * localStorage keys:
 *   atlas_drafts_v1   — persisted draft list (DraftFeature[])
 *   atlas_author_v1   — persisted author handle (string)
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

export type EditMode = "view" | "add_point" | "edit_properties";

/** Layers that accept point-type drafts. Polygon layers (terrain, confidence_zones)
 *  are excluded — polygon authoring is Phase 4. */
export type TargetLayer =
  | "settlements"
  | "sanctuaries"
  | "defense"
  | "infrastructure"
  | "funerary"
  | "hydrology"
  | "battlefields"
  | "culture";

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

/** An add-point draft — a full GeoJSON Feature with draft metadata. */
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

export type DraftFeature = AddPointDraft | EditPropertiesDraft;

// ---- Persistence helpers --------------------------------------------------

const LS_DRAFTS_KEY = "atlas_drafts_v1";
const LS_AUTHOR_KEY = "atlas_author_v1";

function loadDrafts(): DraftFeature[] {
  try {
    const raw = localStorage.getItem(LS_DRAFTS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as DraftFeature[];
  } catch {
    return [];
  }
}

function saveDrafts(drafts: DraftFeature[]): void {
  try {
    localStorage.setItem(LS_DRAFTS_KEY, JSON.stringify(drafts));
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

// ---- Store ----------------------------------------------------------------

interface EditState {
  mode: EditMode;
  pendingDrafts: DraftFeature[];
  selectedDraftId: string | null;
  author: string;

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

  removeDraft(id: string): void;
  clearDrafts(): void;
  setSelectedDraftId(id: string | null): void;
}

export const useEditStore = create<EditState>((set, get) => ({
  mode: "view",
  pendingDrafts: loadDrafts(),
  selectedDraftId: null,
  author: loadAuthor(),

  setMode(m) {
    set({ mode: m });
  },

  setAuthor(name) {
    saveAuthor(name);
    set({ author: name });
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
      return { ...d, ...(patch as Partial<EditPropertiesDraft>) } as EditPropertiesDraft;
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
