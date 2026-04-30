/**
 * exportDrafts — builds and validates the proposal JSON for download.
 *
 * Strict Ajv run over add-point drafts: any failure blocks export.
 * Other draft kinds are included as-is (no schema to validate against client-side,
 * except RelationDrafts which are validated against relation.schema.json).
 *
 * Output filename: drafts-YYYY-MM-DD-HHmm-<author>.geojson
 * (kept .geojson extension per JonJon's ingest contract)
 *
 * Payload shape (v2):
 * {
 *   drafts_version: "2",
 *   generated_at: ISO,
 *   author: string,
 *   add_point: GeoJSON FeatureCollection,
 *   edit_properties: EditPropertiesDraft[],
 *   move_point: MoveDraft[],
 *   propose_delete: DeleteProposalDraft[],
 *   add_line: LineDraft[],
 *   add_polygon: PolygonDraft[],
 *   add_relation: RelationDraft[]
 * }
 */

import type { FeatureCollection } from "geojson";
import { validateDraft } from "./validateDraft";
import type {
  DraftFeature,
  AddPointDraft,
  EditPropertiesDraft,
  MoveDraft,
  DeleteProposalDraft,
  LineDraft,
  PolygonDraft,
  RelationDraft,
  EditGeometryDraft
} from "./useEditStore";

export interface ExportPayload {
  drafts_version: "2";
  generated_at: string;
  author: string;
  add_point: FeatureCollection;
  edit_properties: EditPropertiesDraft[];
  move_point: MoveDraft[];
  propose_delete: DeleteProposalDraft[];
  add_line: LineDraft[];
  add_polygon: PolygonDraft[];
  add_relation: RelationDraft[];
  edit_geometry: EditGeometryDraft[];
}

export type ExportResult =
  | { ok: true; payload: ExportPayload; filename: string }
  | { ok: false; errors: string[] };

export function exportDrafts(drafts: DraftFeature[], author: string): ExportResult {
  const addPoints = drafts.filter((d): d is AddPointDraft => d.kind === "add_point");
  const editProps = drafts.filter((d): d is EditPropertiesDraft => d.kind === "edit_properties");
  const moves = drafts.filter((d): d is MoveDraft => d.kind === "move_point");
  const deletes = drafts.filter((d): d is DeleteProposalDraft => d.kind === "propose_delete");
  const lines = drafts.filter((d): d is LineDraft => d.kind === "add_line");
  const polygons = drafts.filter((d): d is PolygonDraft => d.kind === "add_polygon");
  const relations = drafts.filter((d): d is RelationDraft => d.kind === "add_relation");
  const editGeometry = drafts.filter((d): d is EditGeometryDraft => d.kind === "edit_geometry");

  const allErrors: string[] = [];

  // Strict validation of add-point drafts
  for (const draft of addPoints) {
    const result = validateDraft(draft);
    if (!result.valid) {
      const label = draft.properties.name || draft._draft_id;
      for (const err of result.errors) {
        allErrors.push(`[${label}] ${err}`);
      }
    }
  }

  // Strict validation of add-line drafts (require ≥2 coords and name)
  for (const draft of lines) {
    const geom = draft.geometry;
    if (geom.type === "LineString") {
      if (geom.coordinates.length < 2) {
        allErrors.push(`[${draft._draft_id}] Line must have at least 2 vertices`);
      }
    } else {
      // MultiLineString: every sub-line must have ≥2 vertices
      if (!geom.coordinates.every((line) => line.length >= 2)) {
        allErrors.push(`[${draft._draft_id}] Every sub-line in MultiLineString must have at least 2 vertices`);
      }
    }
    if (!draft.properties.name) {
      allErrors.push(`[${draft._draft_id}] Line draft requires a name`);
    }
  }

  // Strict validation of add-polygon drafts (require ≥3 unique coords and name)
  for (const draft of polygons) {
    const geom = draft.geometry;
    if (geom.type === "Polygon") {
      // Ring is closed so effective vertex count = length - 1
      const ring = geom.coordinates[0] ?? [];
      if (ring.length - 1 < 3) {
        allErrors.push(`[${draft._draft_id}] Polygon must have at least 3 vertices`);
      }
    } else {
      // MultiPolygon: every sub-polygon's exterior ring must have ≥3 unique vertices
      if (!geom.coordinates.every((poly) => (poly[0]?.length ?? 0) - 1 >= 3)) {
        allErrors.push(`[${draft._draft_id}] Every sub-polygon in MultiPolygon must have at least 3 vertices`);
      }
    }
    if (!draft.properties.name) {
      allErrors.push(`[${draft._draft_id}] Polygon draft requires a name`);
    }
  }

  // Strict validation of relation drafts
  for (const draft of relations) {
    const r = draft.relation;
    if (!r.id || !r.subject_id || !r.predicate || !r.object_id) {
      allErrors.push(`[${draft._draft_id}] Relation requires id, subject_id, predicate, object_id`);
    }
    if (!r.confidence) {
      allErrors.push(`[${draft._draft_id}] Relation requires confidence`);
    }
    if (!r.source_ids || r.source_ids.length === 0) {
      allErrors.push(`[${draft._draft_id}] Relation requires at least one source_id`);
    }
  }

  // Move drafts require a reason
  for (const draft of moves) {
    if (!draft.reason.trim()) {
      allErrors.push(`[${draft._draft_id}] Move draft requires a reason for relocation`);
    }
  }

  if (allErrors.length > 0) {
    return { ok: false, errors: allErrors };
  }

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const datePart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const timePart = `${pad(now.getHours())}${pad(now.getMinutes())}`;
  const authorSlug = author.replace(/[^a-z0-9]/gi, "-").toLowerCase() || "anon";
  const filename = `drafts-${datePart}-${timePart}-${authorSlug}.geojson`;

  const featureCollection: FeatureCollection = {
    type: "FeatureCollection",
    features: addPoints.map((d) => ({
      type: "Feature" as const,
      geometry: d.geometry,
      properties: d.properties
    }))
  };

  const payload: ExportPayload = {
    drafts_version: "2",
    generated_at: now.toISOString(),
    author,
    add_point: featureCollection,
    edit_properties: editProps,
    move_point: moves,
    propose_delete: deletes,
    add_line: lines,
    add_polygon: polygons,
    add_relation: relations,
    edit_geometry: editGeometry
  };

  return { ok: true, payload, filename };
}
