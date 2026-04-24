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

if (!proposal.drafts_version || !proposal.add_point || !proposal.edit_properties) {
  console.error(
    "Invalid proposal format. Expected {drafts_version, add_point, edit_properties}."
  );
  process.exit(1);
}

const schema = JSON.parse(await fs.readFile(SCHEMA_PATH, "utf8"));
const ajv = new Ajv({ allErrors: true });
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
