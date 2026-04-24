#!/usr/bin/env node
/**
 * normalize-r6.mjs — idempotent Round 6 normalization pass
 *
 * Reads proposals/research-ingest/round6/stubs_r6.json and
 * proposals/research-ingest/round6/narrative_entities_r6.json.
 * Applies canonical corrections:
 *   - region: "Megarid"      → "Megaris"
 *   - region: "Athens_Asty"  → "urban_Athens"
 *   - kind:   "harbor"       → "harbour"
 *
 * Writes normalized copies to /tmp/stubs_r6_normalized.json and
 * /tmp/narrative_entities_r6_normalized.json.
 *
 * Idempotent: running twice produces the same output.
 * Reports normalization counts to stdout.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..", "..");
const round6Dir = resolve(repoRoot, "proposals", "research-ingest", "round6");

const stubsPath = resolve(round6Dir, "stubs_r6.json");
const nesPath = resolve(round6Dir, "narrative_entities_r6.json");

const stubs = JSON.parse(readFileSync(stubsPath, "utf8"));
const nes = JSON.parse(readFileSync(nesPath, "utf8"));

// ── Region normalizations ───────────────────────────────────────────────────

const REGION_MAP = {
  Megarid: "Megaris",
  Athens_Asty: "urban_Athens",
};

// ── Kind normalizations ────────────────────────────────────────────────────

const KIND_MAP = {
  harbor: "harbour",
};

// ── Apply to stubs ──────────────────────────────────────────────────────────

let stubRegionRemaps = 0;
let stubKindRemaps = 0;

const normalizedStubs = stubs.map((stub) => {
  const out = { ...stub };

  if (out.region && REGION_MAP[out.region]) {
    out.region = REGION_MAP[out.region];
    stubRegionRemaps += 1;
  }

  if (out.kind && KIND_MAP[out.kind]) {
    out.kind = KIND_MAP[out.kind];
    stubKindRemaps += 1;
  }

  return out;
});

// ── Apply to narrative entities ─────────────────────────────────────────────

let neRegionRemaps = 0;
let neKindRemaps = 0;

const normalizedNEs = nes.map((ne) => {
  const out = { ...ne };

  // NEs don't have region field in schema but normalize if present
  if (out.region && REGION_MAP[out.region]) {
    out.region = REGION_MAP[out.region];
    neRegionRemaps += 1;
  }

  if (out.kind && KIND_MAP[out.kind]) {
    out.kind = KIND_MAP[out.kind];
    neKindRemaps += 1;
  }

  return out;
});

// ── Write outputs ───────────────────────────────────────────────────────────

const stubsOutPath = "/tmp/stubs_r6_normalized.json";
const nesOutPath = "/tmp/narrative_entities_r6_normalized.json";

writeFileSync(stubsOutPath, JSON.stringify(normalizedStubs, null, 2) + "\n", "utf8");
writeFileSync(nesOutPath, JSON.stringify(normalizedNEs, null, 2) + "\n", "utf8");

console.log("normalize-r6: stubs normalization");
console.log(`  total stubs      : ${stubs.length}`);
console.log(`  region remaps    : ${stubRegionRemaps}  (Megarid→Megaris, Athens_Asty→urban_Athens)`);
console.log(`  kind remaps      : ${stubKindRemaps}    (harbor→harbour)`);
console.log(`  output           : ${stubsOutPath}`);
console.log("");
console.log("normalize-r6: narrative_entities normalization");
console.log(`  total NEs        : ${nes.length}`);
console.log(`  region remaps    : ${neRegionRemaps}`);
console.log(`  kind remaps      : ${neKindRemaps}`);
console.log(`  output           : ${nesOutPath}`);
