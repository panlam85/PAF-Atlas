#!/usr/bin/env node
/**
 * apply-drops-r6.mjs — move dropped relation rows to quarantined_relations.json
 *
 * For each entry in proposals/research-ingest/round6/_drops.json:
 *   find matching rows in relations.json where subject_id OR object_id matches
 *   the drop key. Remove from relations.json, append to
 *   data/relations/quarantined_relations.json with quarantined_at + quarantine_reason.
 *
 * Creates quarantined_relations.json if it doesn't exist.
 * Idempotent: rows already quarantined won't be re-added (dedupe by id).
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..", "..");
const round6Dir = resolve(repoRoot, "proposals", "research-ingest", "round6");

const relationsPath = resolve(repoRoot, "data", "relations", "relations.json");
const quarantinePath = resolve(repoRoot, "data", "relations", "quarantined_relations.json");
const dropsPath = resolve(round6Dir, "_drops.json");

const relations = JSON.parse(readFileSync(relationsPath, "utf8"));
const drops = JSON.parse(readFileSync(dropsPath, "utf8"));

const quarantinedExisting = existsSync(quarantinePath)
  ? JSON.parse(readFileSync(quarantinePath, "utf8"))
  : [];

const dropKeys = new Set(Object.keys(drops));

// Build set of already-quarantined IDs for idempotency
const quarantinedIds = new Set(quarantinedExisting.map((r) => r.id));

const keptRelations = [];
const newlyQuarantined = [];

for (const rel of relations) {
  const subj = rel.subject_id ?? "";
  const obj = String(rel.object_id ?? "");
  const matchKey = dropKeys.has(subj) ? subj : dropKeys.has(obj) ? obj : null;

  if (matchKey) {
    if (!quarantinedIds.has(rel.id)) {
      newlyQuarantined.push({
        ...rel,
        quarantined_at: "2026-04-24",
        quarantine_reason: drops[matchKey],
      });
      quarantinedIds.add(rel.id);
    }
    // Always remove from active relations (whether newly quarantined or already was)
  } else {
    keptRelations.push(rel);
  }
}

const mergedQuarantine = [...quarantinedExisting, ...newlyQuarantined];

writeFileSync(relationsPath, JSON.stringify(keptRelations, null, 2) + "\n", "utf8");
writeFileSync(quarantinePath, JSON.stringify(mergedQuarantine, null, 2) + "\n", "utf8");

console.log("apply-drops-r6:");
console.log(`  drop keys loaded      : ${dropKeys.size}`);
console.log(`  relations before      : ${relations.length}`);
console.log(`  newly quarantined     : ${newlyQuarantined.length}`);
console.log(`  relations after       : ${keptRelations.length}`);
console.log(`  total in quarantine   : ${mergedQuarantine.length}`);
