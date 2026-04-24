#!/usr/bin/env node
/**
 * apply-compound-splits.mjs — apply compound_splits.json verdicts to relations.json
 *
 * For each compound (pipe-syntax subject_id or object_id) row in relations.json:
 *   - split-to-two-rows: emit 2 relations with {orig_id}-s1, {orig_id}-s2
 *   - drop-pair: remove from relations.json (moved to quarantined_relations.json
 *     via apply-drops.mjs in the next commit)
 *   - keep-as-between: leave as-is (between predicate with pipe object_id)
 *
 * Idempotent: running twice produces the same output.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..", "..");
const round6Dir = resolve(repoRoot, "proposals", "research-ingest", "round6");

const relationsPath = resolve(repoRoot, "data", "relations", "relations.json");
const splitsPath = resolve(round6Dir, "compound_splits.json");

const relations = JSON.parse(readFileSync(relationsPath, "utf8"));
const splits = JSON.parse(readFileSync(splitsPath, "utf8"));

// Build action map: object_id → action
// But splits also apply to subject_id pipes. Normalize: key = the pipe string (regardless of field)
const actionMap = new Map();
for (const entry of splits) {
  actionMap.set(entry.object_id, entry.action);
}

// Also need to match pipe compounds in subject_id — same key format
// E.g. "tomb-of-pyrgo|tomb-of-iphinoe" in subject_id maps to compound_splits entry
// that uses it as object_id key (same string).

let splits2rows = 0;
let dropPairs = 0;
let keepAsBetween = 0;
let rowsAdded = 0;

function getAction(rel) {
  // Check object_id first
  const objId = rel.object_id ?? "";
  if (typeof objId === "string" && objId.includes("|")) {
    const action = actionMap.get(objId);
    if (action) return { field: "object_id", compound: objId, action };
  }
  // Check subject_id
  const subjId = rel.subject_id ?? "";
  if (typeof subjId === "string" && subjId.includes("|")) {
    const action = actionMap.get(subjId);
    if (action) return { field: "subject_id", compound: subjId, action };
  }
  return null;
}

const result = [];
const dropped = [];

for (const rel of relations) {
  const match = getAction(rel);

  if (!match) {
    result.push(rel);
    continue;
  }

  const { field, compound, action } = match;
  const parts = compound.split("|").map((p) => p.trim()).filter(Boolean);

  if (action === "keep-as-between") {
    keepAsBetween += 1;
    result.push(rel);
  } else if (action === "drop-pair") {
    dropPairs += 1;
    dropped.push({ ...rel, _compound_split_action: "drop-pair" });
  } else if (action === "split-to-two-rows") {
    splits2rows += 1;
    rowsAdded += parts.length - 1;
    const origId = rel.id;
    for (let n = 0; n < parts.length; n++) {
      const splitRel = { ...rel, id: `${origId}-s${n + 1}` };
      splitRel[field] = parts[n];
      // 'between' is a binary predicate requiring pipe syntax — after splitting to
      // individual rows, demote to 'adjacent_to' (predicate_detail preserves original sense)
      if (splitRel.predicate === "between") {
        if (!splitRel.predicate_detail) {
          splitRel.predicate_detail = `split from between: ${compound}`;
        }
        splitRel.predicate = "adjacent_to";
      }
      if (n === 0) {
        splitRel.implementation_note = `split from ${origId}`;
      } else {
        delete splitRel.implementation_note;
      }
      result.push(splitRel);
    }
  } else {
    // Unknown action — keep as-is with warning
    console.warn(`WARN unknown action "${action}" for compound "${compound}" — keeping row`);
    result.push(rel);
  }
}

writeFileSync(relationsPath, JSON.stringify(result, null, 2) + "\n", "utf8");

console.log("apply-compound-splits:");
console.log(`  relations before  : ${relations.length}`);
console.log(`  split-to-two-rows : ${splits2rows} rows split → +${rowsAdded} new rows`);
console.log(`  drop-pair         : ${dropPairs} rows removed (not yet quarantined — see apply-drops.mjs)`);
console.log(`  keep-as-between   : ${keepAsBetween}`);
console.log(`  relations after   : ${result.length}`);
if (dropped.length > 0) {
  console.log(`  dropped row ids   : ${dropped.map((r) => r.id).join(", ")}`);
}
