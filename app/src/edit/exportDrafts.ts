/**
 * exportDrafts — builds and validates the proposal JSON for download.
 *
 * Strict Ajv run over add-point drafts: any failure blocks export.
 * edit-properties drafts are included as-is (no schema to validate against).
 *
 * Output filename: drafts-YYYY-MM-DD-HHmm-<author>.geojson
 * (kept .geojson extension per JonJon's ingest contract)
 *
 * Payload shape:
 * {
 *   drafts_version: "1",
 *   generated_at: ISO,
 *   author: string,
 *   add_point: GeoJSON FeatureCollection (with target_layer + _draft_id preserved),
 *   edit_properties: EditPropertiesDraft[]
 * }
 */

import type { FeatureCollection } from "geojson";
import { validateDraft } from "./validateDraft";
import type { DraftFeature, AddPointDraft, EditPropertiesDraft } from "./useEditStore";

export interface ExportPayload {
  drafts_version: "1";
  generated_at: string;
  author: string;
  add_point: FeatureCollection;
  edit_properties: EditPropertiesDraft[];
}

export type ExportResult =
  | { ok: true; payload: ExportPayload; filename: string }
  | { ok: false; errors: string[] };

export function exportDrafts(drafts: DraftFeature[], author: string): ExportResult {
  const addPoints = drafts.filter((d): d is AddPointDraft => d.kind === "add_point");
  const editProps = drafts.filter((d): d is EditPropertiesDraft => d.kind === "edit_properties");

  // Strict validation of add-point drafts
  const allErrors: string[] = [];
  for (const draft of addPoints) {
    const result = validateDraft(draft);
    if (!result.valid) {
      const label = draft.properties.name || draft._draft_id;
      for (const err of result.errors) {
        allErrors.push(`[${label}] ${err}`);
      }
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
    drafts_version: "1",
    generated_at: now.toISOString(),
    author,
    add_point: featureCollection,
    edit_properties: editProps
  };

  return { ok: true, payload, filename };
}
