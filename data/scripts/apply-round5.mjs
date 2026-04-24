#!/usr/bin/env node
/**
 * apply-round5.mjs — idempotent Round 5 canonicalization pass
 *
 * Applies three transformations to data/relations/relations.json:
 *   1. Predicate canonicalization: non-canonical predicate → canonical via
 *      proposals/research-ingest/round5/canonicalization_map.json,
 *      with original value preserved in predicate_detail.
 *   2. geometry_status canonicalization: via geometry_status_canonicalization.json.
 *   3. ID alias resolution: subject_id / object_id keys in id_aliases.json
 *      are replaced with their canonical values.
 *   4. Pipe-split: rows where object_id contains '|' AND predicate !== 'between'
 *      are split into N rows (one per component), new ids {orig_id}-s{n}.
 *
 * Idempotent: running twice produces the same output.
 * Reports stats to stdout. Writes back to relations.json.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..", "..");
const round5Dir = resolve(repoRoot, "proposals", "research-ingest", "round5");

const relationsPath = resolve(repoRoot, "data", "relations", "relations.json");
const canonMapPath = resolve(round5Dir, "canonicalization_map.json");
const gsCanonPath = resolve(round5Dir, "geometry_status_canonicalization.json");
const aliasPath = resolve(round5Dir, "id_aliases.json");

// ── Load inputs ────────────────────────────────────────────────────────────

const relations = JSON.parse(readFileSync(relationsPath, "utf8"));
const canonMapRaw = JSON.parse(readFileSync(canonMapPath, "utf8"));
const gsCanonRaw = JSON.parse(readFileSync(gsCanonPath, "utf8"));
const idAliases = JSON.parse(readFileSync(aliasPath, "utf8"));

// Build predicate lookup: pack_predicate → { canonical_predicate, detail_template }
const predicateMap = new Map();
for (const entry of canonMapRaw.mappings) {
  predicateMap.set(entry.pack_predicate, {
    canonical: entry.canonical_predicate,
    detail: entry.detail_template ?? "",
  });
}

// Rulings A/B/D: override NEEDS-NEW entries with final canonical values.
// These supersede the canonicalization_map.json which was produced before the R5 rulings.
const needsNewOverrides = new Map([
  // Ruling A — vertical predicates
  ["above", { canonical: "above", detail: "" }],
  ["on_top_of", { canonical: "above", detail: "{subject} on top of {object}" }],
  ["above_plain_close_to", { canonical: "above", detail: "{subject} above plain close to {object}" }],
  ["on_peak_of", { canonical: "above", detail: "{subject} on peak of {object}" }],
  ["down_from", { canonical: "below", detail: "{subject} down from {object}" }],
  ["beneath", { canonical: "below", detail: "{subject} beneath {object}" }],
  ["below_near_sea", { canonical: "below", detail: "{subject} below {object}, near the sea" }],
  // Ruling B — relative-directional
  ["behind", { canonical: "adjacent_to", detail: "{subject} behind {object}" }],
  ["opposite", { canonical: "opposite_of", detail: "{subject} opposite {object}" }],
  ["across", { canonical: "across", detail: "" }],
  ["other_side_of", { canonical: "across", detail: "{subject} on the other side of {object}" }],
  ["right_of", { canonical: "adjacent_to", detail: "{subject} to the right of {object}" }],
  ["inland_from", { canonical: "adjacent_to", detail: "{subject} inland from {object}" }],
  // Ambiguous — fallback
  ["on", { canonical: "adjacent_to", detail: "{subject} on {object}" }],
  ["has_water_type", { canonical: "adjacent_to", detail: "{subject} has water of type {object}" }],
  // Cultic — these rows will be extracted to cultic_relations.json in commit 11
  // For now, map to adjacent_to so they pass schema validation; commit 11 moves them.
  ["sacred_to", { canonical: "sacred_to", detail: "" }],
  ["dedicated_to", { canonical: "dedicated_to", detail: "" }],
  ["cult_of", { canonical: "cult_of", detail: "" }],
  ["named_from", { canonical: "named_from", detail: "" }],
  // Descriptive — known_for rows move to feature notes in commit 11
  ["known_for", { canonical: "known_for", detail: "" }],
]);
for (const [key, val] of needsNewOverrides) {
  predicateMap.set(key, val);
}

// Build geometry_status lookup: pack_status → canonical_status
const gsMap = new Map();
for (const entry of gsCanonRaw.mappings) {
  gsMap.set(entry.pack_status, entry.canonical_status);
}

// Canonical 29-predicate set (for idempotency check)
const canonical29 = new Set([
  "near", "adjacent_to", "between", "inside", "outside", "contains", "part_of", "located_in",
  "north_of", "south_of", "east_of", "west_of", "northwest_of", "southeast_of",
  "above", "below", "opposite_of", "across",
  "passes_through", "runs_along", "starts_at", "leads_to", "route_to", "crosses", "parallel_to",
  "divides", "fed_by", "flows_into", "flows_from",
  // Cultic predicates (will move to cultic_relations.json in commit 11)
  "sacred_to", "dedicated_to", "cult_of", "named_from",
  // Descriptive (will move to notes in commit 11)
  "known_for",
]);

// Canonical 9-value geometry_status set
const canonical9 = new Set(gsCanonRaw.canonical_9);

// ── Stats ──────────────────────────────────────────────────────────────────

let predicateRemaps = 0;
let gsRemaps = 0;
let aliasRemaps = 0;
let pipeSplits = 0;
let rowsAdded = 0;
const unmappedPredicates = new Set();

// ── Pass 1: canonicalize predicates, geometry_status, id aliases ───────────

function applyIdAlias(id) {
  return idAliases[id] ?? id;
}

const pass1 = relations.map((rel) => {
  const out = { ...rel };

  // 1a. Predicate canonicalization
  const pred = out.predicate;
  if (pred !== undefined && !canonical29.has(pred)) {
    const mapping = predicateMap.get(pred);
    if (mapping) {
      if (mapping.canonical !== pred) {
        if (!out.predicate_detail) {
          out.predicate_detail = mapping.detail || pred;
        }
        out.predicate = mapping.canonical;
        predicateRemaps += 1;
      }
    } else {
      unmappedPredicates.add(pred);
    }
  }

  // 1b. geometry_status canonicalization
  if (out.geometry_status !== undefined && !canonical9.has(out.geometry_status)) {
    const canonical = gsMap.get(out.geometry_status);
    if (canonical) {
      out.geometry_status = canonical;
      gsRemaps += 1;
    }
  }

  // 1c. ID alias resolution
  const origSubject = out.subject_id;
  const origObject = out.object_id;
  if (origSubject !== undefined) {
    const resolved = applyIdAlias(origSubject);
    if (resolved !== origSubject) {
      out.subject_id = resolved;
      aliasRemaps += 1;
    }
  }
  if (origObject !== undefined) {
    // Pipe-syntax: apply alias to each component individually
    if (typeof origObject === "string" && origObject.includes("|")) {
      const parts = origObject.split("|").map((p) => applyIdAlias(p.trim()));
      const joined = parts.join("|");
      if (joined !== origObject) {
        out.object_id = joined;
        aliasRemaps += 1;
      }
    } else {
      const resolved = applyIdAlias(String(origObject));
      if (resolved !== origObject) {
        out.object_id = resolved;
        aliasRemaps += 1;
      }
    }
  }

  return out;
});

// ── Pass 2: pipe-split ──────────────────────────────────────────────────────

const result = [];
for (const rel of pass1) {
  const objectId = rel.object_id ?? "";
  if (typeof objectId === "string" && objectId.includes("|") && rel.predicate !== "between") {
    const parts = objectId.split("|").map((p) => p.trim()).filter(Boolean);
    if (parts.length <= 1) {
      result.push(rel);
      continue;
    }
    pipeSplits += 1;
    rowsAdded += parts.length - 1;
    const origId = rel.id;
    for (let n = 0; n < parts.length; n++) {
      const splitRel = { ...rel, object_id: parts[n], id: `${origId}-s${n + 1}` };
      if (n === 0) {
        splitRel.implementation_note = `replaces ${origId}`;
      } else {
        // Remove implementation_note from subsequent splits (it belongs on -s1 only)
        delete splitRel.implementation_note;
      }
      result.push(splitRel);
    }
  } else {
    result.push(rel);
  }
}

// ── Write back ─────────────────────────────────────────────────────────────

writeFileSync(relationsPath, JSON.stringify(result, null, 2) + "\n", "utf8");

const before = relations.length;
const after = result.length;

console.log(`apply-round5: ${before} → ${after} relations`);
console.log(`  predicate remaps : ${predicateRemaps}`);
console.log(`  geometry_status  : ${gsRemaps}`);
console.log(`  id alias remaps  : ${aliasRemaps}`);
console.log(`  pipe-splits      : ${pipeSplits} rows split → +${rowsAdded} new rows`);
if (unmappedPredicates.size > 0) {
  console.warn(`  WARN unmapped predicates: ${[...unmappedPredicates].join(", ")}`);
}
