/**
 * validateDraft — Ajv validator for add-point drafts.
 *
 * The same feature.schema.json used by the build-time validator runs here
 * in the client. "Save" calls this permissively (errors are warnings).
 * "Export" calls this strictly (any failure blocks the download).
 */

import Ajv from "ajv/dist/2020";
import addFormats from "ajv-formats";
import featureSchema from "../../../data/schema/feature.schema.json";
import reconstructionComponentSchema from "../../../data/schema/reconstruction_component.schema.json";
import type { AddPointDraft } from "./useEditStore";

// Ajv instance reused across calls — use 2020 build because feature.schema.json
// declares $schema: draft/2020-12
const ajv = new Ajv({ allErrors: true, strictTypes: false });
addFormats(ajv);
// Register sub-schemas referenced by feature.schema.json before compiling.
// reconstruction_component.schema.json is opt-in (v0.3 RFC) but feature.schema.json
// emits a $ref to it, so Ajv must know it exists or it throws at compile time.
ajv.addSchema(reconstructionComponentSchema);
const validate = ajv.compile(featureSchema);

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Strip draft-only metadata before running through the schema,
 * since those fields (`_draft_id`, `target_layer`, `draft_*`) are not
 * part of feature.schema.json.
 */
function toSchemaShape(draft: AddPointDraft): object {
  const { _draft_id: _did, target_layer: _tl, draft_created_at: _dca, draft_author: _da, name_greek: _ng, ...rest } =
    draft.properties;
  return {
    type: "Feature",
    geometry: draft.geometry,
    properties: rest
  };
}

export function validateDraft(draft: AddPointDraft): ValidationResult {
  const shaped = toSchemaShape(draft);
  const valid = validate(shaped) as boolean;
  if (valid) return { valid: true, errors: [] };

  const errors = (validate.errors ?? []).map((err) => {
    const path = err.instancePath || err.schemaPath;
    return `${path}: ${err.message ?? "invalid"}`;
  });
  return { valid: false, errors };
}
