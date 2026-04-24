#!/usr/bin/env node
/**
 * apply-aliases-r6.mjs — apply R6 id_aliases to relations.json and cultic_relations.json
 *
 * For each relation row:
 *   - if subject_id is an alias key, replace with alias value
 *   - if object_id is an alias key (or pipe-component is), replace with alias value
 *
 * Self-referential aliases (alias key === value) are no-ops.
 * Idempotent: running twice produces the same output.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..", "..");
const round6Dir = resolve(repoRoot, "proposals", "research-ingest", "round6");

const relationsPath = resolve(repoRoot, "data", "relations", "relations.json");
const culticPath = resolve(repoRoot, "data", "cultic", "cultic_relations.json");
const aliasPath = resolve(round6Dir, "id_aliases_r6.json");

const aliases = JSON.parse(readFileSync(aliasPath, "utf8"));
const relations = JSON.parse(readFileSync(relationsPath, "utf8"));
const cultic = JSON.parse(readFileSync(culticPath, "utf8"));

function applyAlias(id) {
  if (typeof id !== "string") return id;
  return aliases[id] ?? id;
}

function applyAliasToId(id) {
  if (typeof id !== "string") return id;
  // Handle pipe-syntax: apply to each component
  if (id.includes("|")) {
    return id.split("|").map((p) => applyAlias(p.trim())).join("|");
  }
  return applyAlias(id);
}

function applyAliasesToRelation(rel) {
  const out = { ...rel };
  if (out.subject_id !== undefined) {
    out.subject_id = applyAliasToId(out.subject_id);
  }
  if (out.object_id !== undefined) {
    out.object_id = applyAliasToId(out.object_id);
  }
  return out;
}

let relationsUpdated = 0;
let culticUpdated = 0;

const updatedRelations = relations.map((rel) => {
  const updated = applyAliasesToRelation(rel);
  if (updated.subject_id !== rel.subject_id || updated.object_id !== rel.object_id) {
    relationsUpdated += 1;
  }
  return updated;
});

const updatedCultic = cultic.map((rel) => {
  const updated = applyAliasesToRelation(rel);
  if (updated.subject_id !== rel.subject_id || updated.object_id !== rel.object_id) {
    culticUpdated += 1;
  }
  return updated;
});

writeFileSync(relationsPath, JSON.stringify(updatedRelations, null, 2) + "\n", "utf8");
writeFileSync(culticPath, JSON.stringify(updatedCultic, null, 2) + "\n", "utf8");

console.log("apply-aliases-r6:");
console.log(`  aliases loaded   : ${Object.keys(aliases).length}`);
console.log(`  relations updated: ${relationsUpdated}  / ${relations.length}`);
console.log(`  cultic updated   : ${culticUpdated}  / ${cultic.length}`);
