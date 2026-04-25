#!/usr/bin/env node
/**
 * ingest-drafts.mjs — Apply a proposals/drafts/*.geojson file to data/layers/.
 *
 * Usage:
 *   node data/scripts/ingest-drafts.mjs proposals/drafts/<file>.geojson
 *
 * What it does:
 *   1. Reads the JSON file produced by the "Download proposal" button.
 *   2. For each add-point draft:
 *        - Strips draft-only metadata (_draft_id, target_layer, draft_created_at,
 *          draft_author, name_greek) from the feature properties.
 *        - Appends the feature to data/layers/<target_layer>.geojson.
 *        - Deduplicates by feature id on re-run (idempotent).
 *   3. For each edit-properties patch:
 *        - Finds the target feature by id in data/layers/<target_layer>.geojson.
 *        - Merges the properties_patch (shallow merge; explicit nulls remove keys).
 *        - Writes the updated layer file back.
 *   4. Runs the Ajv validator over every modified layer file.
 *      If any feature fails, prints errors and exits non-zero. The operator
 *      must fix before committing.
 *
 * The script NEVER commits. Operator reviews the diff, then: git add / git commit.
 *
 * Run from the repo root (athens_map/).
 */

import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const Ajv = require("ajv");
const addFormats = require("ajv-formats");

const ROOT = process.cwd();
const LAYERS_DIR = path.join(ROOT, "data", "layers");
const SCHEMA_PATH = path.join(ROOT, "data", "schema", "feature.schema.json");

// ---- CLI arg --------------------------------------------------------------

const [, , draftFile] = process.argv;
if (!draftFile) {
  console.error("Usage: node data/scripts/ingest-drafts.mjs proposals/drafts/<file>.geojson");
  process.exit(1);
}

const draftPath = path.resolve(ROOT, draftFile);

// ---- Load inputs ----------------------------------------------------------

let proposal;
try {
  const raw = await fs.readFile(draftPath, "utf8");
  proposal = JSON.parse(raw);
} catch (err) {
  console.error(`Failed reading draft file: ${err.message}`);
  process.exit(1);
}

if (!proposal.drafts_version) {
  console.error(
    "Invalid proposal format. Expected {drafts_version, ...}."
  );
  process.exit(1);
}

const schema = JSON.parse(await fs.readFile(SCHEMA_PATH, "utf8"));
const ajv = new Ajv({ allErrors: true });
addFormats(ajv);
const validate = ajv.compile(schema);

// ---- Helper: load a layer file --------------------------------------------

async function loadLayer(layerKey) {
  const layerPath = path.join(LAYERS_DIR, `${layerKey}.geojson`);
  try {
    const raw = await fs.readFile(layerPath, "utf8");
    return JSON.parse(raw);
  } catch {
    // If the layer file doesn't exist yet, start with an empty FeatureCollection
    return { type: "FeatureCollection", features: [] };
  }
}

async function saveLayer(layerKey, geojson) {
  const layerPath = path.join(LAYERS_DIR, `${layerKey}.geojson`);
  await fs.writeFile(layerPath, JSON.stringify(geojson, null, 2) + "\n", "utf8");
}

// ---- Metadata fields stripped before committing ---------------------------

const DRAFT_ONLY_FIELDS = new Set([
  "_draft_id",
  "target_layer",
  "draft_created_at",
  "draft_author",
  "name_greek"
]);

function stripDraftFields(properties) {
  const clean = {};
  for (const [key, value] of Object.entries(properties)) {
    if (!DRAFT_ONLY_FIELDS.has(key)) {
      clean[key] = value;
    }
  }
  return clean;
}

// ---- Track modified layers for validation ---------------------------------

const modifiedLayers = new Set();
const layerCache = new Map();

async function getLayer(key) {
  if (!layerCache.has(key)) {
    layerCache.set(key, await loadLayer(key));
  }
  return layerCache.get(key);
}

// ---- Process move-point drafts -------------------------------------------

const moveDrafts = proposal.move_point ?? [];
console.log(`\nProcessing ${moveDrafts.length} move-point draft(s)…`);

for (const move of moveDrafts) {
  const { target_feature_id, new_lnglat, original_lnglat, reason } = move;
  if (!target_feature_id || !new_lnglat) {
    console.warn(`  ⚠ Skipping malformed move draft: ${move._draft_id}`);
    continue;
  }

  // Search all layer files for the target feature
  let found = false;
  const layerFiles = await fs.readdir(LAYERS_DIR);
  for (const file of layerFiles) {
    if (!file.endsWith(".geojson")) continue;
    const layerKey = file.replace(".geojson", "");
    const layer = await getLayer(layerKey);
    const idx = layer.features.findIndex((f) => f.properties?.id === target_feature_id);
    if (idx === -1) continue;

    const feature = layer.features[idx];
    // Only move Point features
    if (feature.geometry.type !== "Point") {
      console.warn(`  ⚠ ${target_feature_id} is not a Point (${feature.geometry.type}) — skipping move`);
      found = true;
      break;
    }

    // Preserve geometry history
    const prevCoords = feature.geometry.coordinates;
    const geomHistory = feature.properties.geometry_history ?? [];
    geomHistory.push({
      coordinates: prevCoords,
      changed_at: move.draft_created_at ?? new Date().toISOString(),
      changed_by: move.draft_author ?? "unknown",
      reason: reason ?? ""
    });

    layer.features[idx] = {
      ...feature,
      geometry: { type: "Point", coordinates: new_lnglat },
      properties: {
        ...feature.properties,
        geometry_changed_from: original_lnglat ?? prevCoords,
        geometry_history: geomHistory
      }
    };
    modifiedLayers.add(layerKey);
    console.log(`  ✥ Moved ${target_feature_id} in ${layerKey}`);
    found = true;
    break;
  }

  if (!found) {
    console.warn(`  ⚠ Target feature not found in any layer: ${target_feature_id}`);
  }
}

// ---- Process add-point drafts ---------------------------------------------

const addPoints = proposal.add_point?.features ?? [];
console.log(`\nProcessing ${addPoints.length} add-point draft(s)…`);

for (const feature of addPoints) {
  const targetLayer = feature.properties?.target_layer;
  if (!targetLayer) {
    console.warn(`  ⚠ Skipping add-point draft with no target_layer: ${feature.properties?.id}`);
    continue;
  }

  const layer = await getLayer(targetLayer);
  const featureId = feature.properties.id;

  // Deduplication: skip if already present
  const existing = layer.features.findIndex((f) => f.properties?.id === featureId);
  if (existing !== -1) {
    console.log(`  → Already present: ${featureId} (skipping)`);
    continue;
  }

  const cleanedProperties = stripDraftFields(feature.properties);
  const committed = {
    type: "Feature",
    geometry: feature.geometry,
    properties: cleanedProperties
  };

  layer.features.push(committed);
  modifiedLayers.add(targetLayer);
  console.log(`  + Appended ${featureId} to ${targetLayer}`);
}

// ---- Process edit-properties drafts ---------------------------------------

const editProps = proposal.edit_properties ?? [];
console.log(`\nProcessing ${editProps.length} edit-properties patch(es)…`);

for (const patch of editProps) {
  const { target_feature_id, target_layer, properties_patch } = patch;
  if (!target_feature_id || !target_layer || !properties_patch) {
    console.warn(`  ⚠ Skipping malformed edit-properties draft: ${patch._draft_id}`);
    continue;
  }

  const layer = await getLayer(target_layer);
  const idx = layer.features.findIndex((f) => f.properties?.id === target_feature_id);
  if (idx === -1) {
    console.warn(`  ⚠ Target feature not found: ${target_feature_id} in ${target_layer}`);
    continue;
  }

  const cleanPatch = stripDraftFields(properties_patch);
  // Shallow merge: explicit null values remove the key
  const currentProps = layer.features[idx].properties;
  const merged = { ...currentProps };
  for (const [key, value] of Object.entries(cleanPatch)) {
    if (value === null) {
      delete merged[key];
    } else {
      merged[key] = value;
    }
  }
  layer.features[idx] = { ...layer.features[idx], properties: merged };
  modifiedLayers.add(target_layer);
  console.log(`  ~ Patched ${target_feature_id} in ${target_layer}`);
}

// ---- Process propose-delete drafts ----------------------------------------

const deleteProposals = proposal.propose_delete ?? [];
console.log(`\nProcessing ${deleteProposals.length} propose-delete draft(s)…`);

for (const del of deleteProposals) {
  const { target_feature_id, target_layer, reason } = del;
  if (!target_feature_id) {
    console.warn(`  ⚠ Skipping malformed propose-delete draft: ${del._draft_id}`);
    continue;
  }

  // If target_layer given, check that first; otherwise search all layers
  const searchLayers = target_layer ? [target_layer] : (await fs.readdir(LAYERS_DIR))
    .filter((f) => f.endsWith(".geojson"))
    .map((f) => f.replace(".geojson", ""));

  let found = false;
  for (const layerKey of searchLayers) {
    const layer = await getLayer(layerKey);
    const idx = layer.features.findIndex((f) => f.properties?.id === target_feature_id);
    if (idx === -1) continue;

    layer.features[idx] = {
      ...layer.features[idx],
      properties: {
        ...layer.features[idx].properties,
        proposed_delete: true,
        delete_reason: reason ?? "",
        proposed_by: del.draft_author ?? "unknown",
        proposed_at: del.draft_created_at ?? new Date().toISOString()
      }
    };
    modifiedLayers.add(layerKey);
    console.log(`  🗑 Flagged ${target_feature_id} in ${layerKey} as proposed_delete`);
    found = true;
    break;
  }

  if (!found) {
    console.warn(`  ⚠ Target feature not found for deletion proposal: ${target_feature_id}`);
  }
}

// ---- Process add-line drafts -----------------------------------------------

const addLines = proposal.add_line ?? [];
console.log(`\nProcessing ${addLines.length} add-line draft(s)…`);

for (const lineDraft of addLines) {
  const targetLayer = lineDraft.target_layer ?? lineDraft.properties?.target_layer;
  if (!targetLayer) {
    console.warn(`  ⚠ Skipping add-line draft with no target_layer: ${lineDraft._draft_id}`);
    continue;
  }

  const layer = await getLayer(targetLayer);
  const featureId = lineDraft.properties?.id;

  if (featureId) {
    const existing = layer.features.findIndex((f) => f.properties?.id === featureId);
    if (existing !== -1) {
      console.log(`  → Already present: ${featureId} (skipping)`);
      continue;
    }
  }

  const cleanedProperties = stripDraftFields(lineDraft.properties ?? {});
  const committed = {
    type: "Feature",
    geometry: lineDraft.geometry,
    properties: cleanedProperties
  };

  layer.features.push(committed);
  modifiedLayers.add(targetLayer);
  console.log(`  + Appended line ${featureId ?? lineDraft._draft_id} to ${targetLayer}`);
}

// ---- Process add-polygon drafts --------------------------------------------

const addPolygons = proposal.add_polygon ?? [];
console.log(`\nProcessing ${addPolygons.length} add-polygon draft(s)…`);

for (const polyDraft of addPolygons) {
  const targetLayer = polyDraft.target_layer ?? polyDraft.properties?.target_layer;
  if (!targetLayer) {
    console.warn(`  ⚠ Skipping add-polygon draft with no target_layer: ${polyDraft._draft_id}`);
    continue;
  }

  const layer = await getLayer(targetLayer);
  const featureId = polyDraft.properties?.id;

  if (featureId) {
    const existing = layer.features.findIndex((f) => f.properties?.id === featureId);
    if (existing !== -1) {
      console.log(`  → Already present: ${featureId} (skipping)`);
      continue;
    }
  }

  const cleanedProperties = stripDraftFields(polyDraft.properties ?? {});
  const committed = {
    type: "Feature",
    geometry: polyDraft.geometry,
    properties: cleanedProperties
  };

  layer.features.push(committed);
  modifiedLayers.add(targetLayer);
  console.log(`  + Appended polygon ${featureId ?? polyDraft._draft_id} to ${targetLayer}`);
}

// ---- Process add-relation drafts -------------------------------------------

const addRelations = proposal.add_relation ?? [];
console.log(`\nProcessing ${addRelations.length} add-relation draft(s)…`);

if (addRelations.length > 0) {
  const RELATIONS_DIR = path.join(ROOT, "data", "relations");
  const CULTIC_DIR = path.join(ROOT, "data", "cultic");
  const RELATIONS_PATH = path.join(RELATIONS_DIR, "relations.json");
  const CULTIC_PATH = path.join(CULTIC_DIR, "cultic_relations.json");

  // Cultic predicates route to cultic_relations.json
  const culticPredicates = new Set(["sacred_to", "dedicated_to", "cult_of", "named_from"]);

  // Load existing relations files
  let existingRelations = [];
  let existingCultic = [];
  try {
    existingRelations = JSON.parse(await fs.readFile(RELATIONS_PATH, "utf8"));
  } catch { existingRelations = []; }
  try {
    existingCultic = JSON.parse(await fs.readFile(CULTIC_PATH, "utf8"));
  } catch { existingCultic = []; }

  const existingRelationIds = new Set(existingRelations.map((r) => r.id));
  const existingCulticIds = new Set(existingCultic.map((r) => r.id));

  let relationsModified = false;
  let culticModified = false;

  for (const relDraft of addRelations) {
    const relation = relDraft.relation;
    if (!relation || !relation.id || !relation.subject_id || !relation.predicate || !relation.object_id) {
      console.warn(`  ⚠ Skipping malformed relation draft: ${relDraft._draft_id}`);
      continue;
    }

    // Strip draft-only fields from relation
    const committed = { ...relation };
    delete committed.draft_author;

    if (culticPredicates.has(relation.predicate)) {
      if (existingCulticIds.has(relation.id)) {
        console.log(`  → Cultic relation already present: ${relation.id} (skipping)`);
        continue;
      }
      existingCultic.push(committed);
      existingCulticIds.add(relation.id);
      culticModified = true;
      console.log(`  + Appended cultic relation ${relation.id}`);
    } else {
      if (existingRelationIds.has(relation.id)) {
        console.log(`  → Relation already present: ${relation.id} (skipping)`);
        continue;
      }
      existingRelations.push(committed);
      existingRelationIds.add(relation.id);
      relationsModified = true;
      console.log(`  + Appended relation ${relation.id}`);
    }
  }

  if (relationsModified) {
    await fs.writeFile(RELATIONS_PATH, JSON.stringify(existingRelations, null, 2) + "\n", "utf8");
    console.log(`  ✓ Wrote data/relations/relations.json`);
  }
  if (culticModified) {
    await fs.writeFile(CULTIC_PATH, JSON.stringify(existingCultic, null, 2) + "\n", "utf8");
    console.log(`  ✓ Wrote data/cultic/cultic_relations.json`);
  }
}

// ---- Process edit-geometry drafts -----------------------------------------

const editGeometryDrafts = proposal.edit_geometry ?? [];
console.log(`\nProcessing ${editGeometryDrafts.length} edit-geometry draft(s)…`);

for (const geomDraft of editGeometryDrafts) {
  const { target_feature_id, target_layer, edits } = geomDraft;
  if (!target_feature_id || !Array.isArray(edits)) {
    console.warn(`  ⚠ Skipping malformed edit-geometry draft: ${geomDraft._draft_id}`);
    continue;
  }

  // Determine which layer to search
  const searchLayers = target_layer ? [target_layer] : (await fs.readdir(LAYERS_DIR))
    .filter((f) => f.endsWith(".geojson"))
    .map((f) => f.replace(".geojson", ""));

  let found = false;
  for (const layerKey of searchLayers) {
    const layer = await getLayer(layerKey);
    const idx = layer.features.findIndex((f) => f.properties?.id === target_feature_id);
    if (idx === -1) continue;

    const feature = layer.features[idx];
    const geomType = feature.geometry?.type;
    if (geomType !== "LineString" && geomType !== "Polygon") {
      console.warn(`  ⚠ ${target_feature_id} has unsupported geometry ${geomType} — skipping`);
      found = true;
      break;
    }

    // Apply all vertex edits in order to rebuild geometry atomically
    let rings;
    if (geomType === "LineString") {
      rings = [feature.geometry.coordinates.map((c) => [...c])];
    } else {
      rings = feature.geometry.coordinates.map((ring) => ring.map((c) => [...c]));
    }

    let editCount = 0;
    for (const edit of edits) {
      const { ring_index = 0, vertex_index } = edit.address ?? {};
      const ring = rings[ring_index];
      if (!ring) {
        console.warn(`  ⚠ ring_index ${ring_index} out of bounds for ${target_feature_id}`);
        continue;
      }

      if (edit.kind === "move" && edit.new_lnglat) {
        ring[vertex_index] = edit.new_lnglat;
        editCount++;
      } else if (edit.kind === "remove") {
        if (ring.length <= 2 && geomType === "LineString") {
          console.warn(`  ⚠ Cannot remove vertex — LineString would have < 2 points`);
          continue;
        }
        if (ring.length <= 4 && geomType === "Polygon") {
          console.warn(`  ⚠ Cannot remove vertex — Polygon ring would have < 3 unique points`);
          continue;
        }
        ring.splice(vertex_index, 1);
        editCount++;
      } else if (edit.kind === "insert" && edit.new_lnglat) {
        ring.splice(vertex_index + 1, 0, edit.new_lnglat);
        editCount++;
      }
    }

    // Reconstruct geometry
    let newGeom;
    if (geomType === "LineString") {
      newGeom = { type: "LineString", coordinates: rings[0] };
    } else {
      // Ensure polygon rings are closed
      const closedRings = rings.map((ring) => {
        const first = ring[0];
        const last = ring[ring.length - 1];
        if (first && last && (first[0] !== last[0] || first[1] !== last[1])) {
          return [...ring, [...first]];
        }
        return ring;
      });
      newGeom = { type: "Polygon", coordinates: closedRings };
    }

    // Preserve geometry history
    const geomHistory = feature.properties?.geometry_history ?? [];
    geomHistory.push({
      geometry: feature.geometry,
      changed_at: geomDraft.draft_created_at ?? new Date().toISOString(),
      changed_by: geomDraft.draft_author ?? "unknown",
      edit_count: editCount
    });

    layer.features[idx] = {
      ...feature,
      geometry: newGeom,
      properties: {
        ...feature.properties,
        geometry_history: geomHistory
      }
    };
    modifiedLayers.add(layerKey);
    console.log(`  ✎ Applied ${editCount} vertex edit(s) to ${target_feature_id} in ${layerKey}`);
    found = true;
    break;
  }

  if (!found) {
    console.warn(`  ⚠ Target feature not found for edit-geometry draft: ${target_feature_id}`);
  }
}

// ---- Write modified layers ------------------------------------------------

for (const key of modifiedLayers) {
  await saveLayer(key, layerCache.get(key));
  console.log(`  ✓ Wrote data/layers/${key}.geojson`);
}

// ---- Validate modified layers ---------------------------------------------

console.log("\nValidating modified layers…");
let anyError = false;

for (const key of modifiedLayers) {
  const layer = layerCache.get(key);
  for (const feature of layer.features) {
    const valid = validate(feature);
    if (!valid) {
      const id = feature.properties?.id ?? "(no id)";
      console.error(`  ✗ ${key}/${id}:`);
      for (const err of validate.errors ?? []) {
        console.error(`    ${err.instancePath || err.schemaPath}: ${err.message}`);
      }
      anyError = true;
    }
  }
  if (!anyError) {
    console.log(`  ✓ ${key} — all features valid`);
  }
}

if (anyError) {
  console.error("\nValidation failed. Fix the errors above before committing.");
  process.exit(1);
}

console.log(`\nDone. Modified layers: ${[...modifiedLayers].join(", ")}`);
console.log("Review the diff, then: git add data/layers/ && git commit");
