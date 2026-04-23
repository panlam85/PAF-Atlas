/**
 * add-evidence-level.mjs
 *
 * Walks data/layers/*.geojson and inserts `evidence_level` on every feature
 * that does not already have it, using the Decision 1 mapping table:
 *
 *   confidence: high     → evidence_level: identified
 *   confidence: medium   → evidence_level: located
 *   confidence: low      → evidence_level: attested
 *   confidence: working  → evidence_level: conjectural
 *
 * Existing `confidence` values are preserved unchanged.
 * Idempotent: features already carrying `evidence_level` are skipped.
 *
 * Usage: node data/scripts/add-evidence-level.mjs
 * (run from repo root)
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const layersDir = path.join(repoRoot, "data", "layers");

/** @type {Record<string, string>} */
const confidenceMap = {
  high: "identified",
  medium: "located",
  low: "attested",
  working: "conjectural"
};

async function main() {
  const files = (await fs.readdir(layersDir)).filter((f) => f.endsWith(".geojson")).sort();

  let totalPatched = 0;
  let totalSkipped = 0;

  for (const fileName of files) {
    const filePath = path.join(layersDir, fileName);
    const raw = await fs.readFile(filePath, "utf8");
    const collection = JSON.parse(raw);

    if (!collection || collection.type !== "FeatureCollection" || !Array.isArray(collection.features)) {
      process.stderr.write(`SKIP ${fileName}: not a valid FeatureCollection\n`);
      continue;
    }

    let patchedInFile = 0;

    for (const feature of collection.features) {
      if (!feature.properties) {
        feature.properties = {};
      }

      if (feature.properties.evidence_level !== undefined) {
        totalSkipped += 1;
        continue;
      }

      const confidence = String(feature.properties.confidence ?? "working");
      const evidenceLevel = confidenceMap[confidence] ?? "conjectural";
      feature.properties.evidence_level = evidenceLevel;
      patchedInFile += 1;
      totalPatched += 1;
    }

    if (patchedInFile > 0) {
      await fs.writeFile(filePath, JSON.stringify(collection, null, 2) + "\n", "utf8");
      process.stdout.write(`  ${fileName}: patched ${patchedInFile} feature(s)\n`);
    }
  }

  process.stdout.write(
    `\nDone. Patched ${totalPatched} feature(s), skipped ${totalSkipped} (already had evidence_level).\n`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
