#!/usr/bin/env node
/**
 * merge-r6.mjs — merge normalized R6 stubs + narrative entities into data/
 *
 * Operations:
 *   1. Read normalized stubs from /tmp/stubs_r6_normalized.json
 *   2. Merge into data/stubs/stubs.json — dedupe by id (union source_ids on collision)
 *   3. Promote 4 poleis from narrative_entities_r6 to stubs:
 *      corinth, carystus, tanagra, boeotia
 *   4. Merge remaining NEs (excluding the 4 promoted poleis) into data/narrative_entities.json
 *
 * Idempotent: running twice produces the same output.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..", "..");

const stubsDataPath = resolve(repoRoot, "data", "stubs", "stubs.json");
const nesDataPath = resolve(repoRoot, "data", "narrative_entities.json");

const normalizedStubsPath = "/tmp/stubs_r6_normalized.json";
const normalizedNEsPath = "/tmp/narrative_entities_r6_normalized.json";

const existingStubs = JSON.parse(readFileSync(stubsDataPath, "utf8"));
const r6Stubs = JSON.parse(readFileSync(normalizedStubsPath, "utf8"));
const existingNEs = JSON.parse(readFileSync(nesDataPath, "utf8"));
const r6NEs = JSON.parse(readFileSync(normalizedNEsPath, "utf8"));

// ── 4 poleis to promote from NEs to stubs ─────────────────────────────────

const PROMOTE_IDS = new Set(["corinth", "carystus", "tanagra", "boeotia"]);

const promotedStubs = [
  {
    id: "corinth",
    name: "Corinth",
    kind: "polis",
    region: "Corinthia",
    confidence: "working",
    evidence_level: "attested",
    period: "Classical",
    source_ids: ["paus-periegesis-1-44"],
  },
  {
    id: "carystus",
    name: "Karystos",
    kind: "polis",
    region: "Euboea",
    confidence: "working",
    evidence_level: "attested",
    period: "Classical",
    source_ids: ["paus-periegesis-1-1", "hdt-8-112"],
  },
  {
    id: "tanagra",
    name: "Tanagra",
    kind: "polis",
    region: "Boeotia",
    confidence: "working",
    evidence_level: "attested",
    period: "Classical",
    source_ids: ["thuc-1-107"],
  },
  {
    id: "boeotia",
    name: "Boeotia",
    kind: "region",
    region: "Boeotia",
    confidence: "working",
    evidence_level: "attested",
    period: "Classical",
    source_ids: ["paus-periegesis-1-44"],
  },
];

// ── Merge stubs (R6 stubs + promoted poleis) into existing stubs ─────────

// Build a map of existing stubs by id
const stubMap = new Map();
for (const stub of existingStubs) {
  stubMap.set(stub.id, { ...stub });
}

let newStubs = 0;
let deduped = 0;

// Merge R6 stubs
for (const r6stub of r6Stubs) {
  if (stubMap.has(r6stub.id)) {
    // Dedupe: union source_ids
    const existing = stubMap.get(r6stub.id);
    const existingSrcSet = new Set(existing.source_ids ?? []);
    const newSrcs = (r6stub.source_ids ?? []).filter((s) => !existingSrcSet.has(s));
    if (newSrcs.length > 0) {
      existing.source_ids = [...(existing.source_ids ?? []), ...newSrcs];
    }
    deduped += 1;
  } else {
    stubMap.set(r6stub.id, { ...r6stub });
    newStubs += 1;
  }
}

// Merge promoted poleis
let promotedNew = 0;
let promotedDeduped = 0;
for (const promoted of promotedStubs) {
  if (stubMap.has(promoted.id)) {
    // Already exists — union source_ids
    const existing = stubMap.get(promoted.id);
    const existingSrcSet = new Set(existing.source_ids ?? []);
    const newSrcs = (promoted.source_ids ?? []).filter((s) => !existingSrcSet.has(s));
    if (newSrcs.length > 0) {
      existing.source_ids = [...(existing.source_ids ?? []), ...newSrcs];
    }
    promotedDeduped += 1;
  } else {
    stubMap.set(promoted.id, { ...promoted });
    promotedNew += 1;
  }
}

const mergedStubs = [...stubMap.values()];

// ── Filter NEs (exclude promoted poleis) ─────────────────────────────────

const r6NEsFiltered = r6NEs.filter((ne) => !PROMOTE_IDS.has(ne.id));

// Build a map of existing NEs by id
const neMap = new Map();
for (const ne of existingNEs) {
  neMap.set(ne.id, { ...ne });
}

let newNEs = 0;
let dedupedNEs = 0;

for (const r6ne of r6NEsFiltered) {
  if (neMap.has(r6ne.id)) {
    // Dedupe: union source_ids
    const existing = neMap.get(r6ne.id);
    const existingSrcSet = new Set(existing.source_ids ?? []);
    const newSrcs = (r6ne.source_ids ?? []).filter((s) => !existingSrcSet.has(s));
    if (newSrcs.length > 0) {
      existing.source_ids = [...(existing.source_ids ?? []), ...newSrcs];
    }
    dedupedNEs += 1;
  } else {
    neMap.set(r6ne.id, { ...r6ne });
    newNEs += 1;
  }
}

const mergedNEs = [...neMap.values()];

// ── Write back ────────────────────────────────────────────────────────────

writeFileSync(stubsDataPath, JSON.stringify(mergedStubs, null, 2) + "\n", "utf8");
writeFileSync(nesDataPath, JSON.stringify(mergedNEs, null, 2) + "\n", "utf8");

console.log("merge-r6: stubs");
console.log(`  existing before  : ${existingStubs.length}`);
console.log(`  R6 stubs added   : ${newStubs}`);
console.log(`  R6 stubs deduped : ${deduped}`);
console.log(`  poleis promoted  : ${promotedNew} new + ${promotedDeduped} deduped`);
console.log(`  total after      : ${mergedStubs.length}`);
console.log("");
console.log("merge-r6: narrative_entities");
console.log(`  existing before  : ${existingNEs.length}`);
console.log(`  R6 NEs added     : ${newNEs}`);
console.log(`  R6 NEs deduped   : ${dedupedNEs}`);
console.log(`  promoted (excl.) : ${PROMOTE_IDS.size}`);
console.log(`  total after      : ${mergedNEs.length}`);
