import fs from "node:fs/promises";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import type { ErrorObject } from "ajv";

type FeatureCollection = {
  type: "FeatureCollection";
  features: Array<{ properties?: Record<string, unknown> }>;
};

function formatError(error: ErrorObject): string {
  const where = error.instancePath || "/";
  return `${where} ${error.message ?? "validation error"}`;
}

function parseSourceIdsFromCsv(csvText: string): Set<string> {
  const ids = new Set<string>();
  const lines = csvText.split(/\r?\n/).filter(Boolean);

  for (let i = 1; i < lines.length; i += 1) {
    const firstComma = lines[i].indexOf(",");
    const sourceId = (firstComma >= 0 ? lines[i].slice(0, firstComma) : lines[i]).trim();
    if (sourceId) {
      ids.add(sourceId);
    }
  }

  return ids;
}

async function main() {
  const appRoot = process.cwd();
  const repoRoot = path.resolve(appRoot, "..");
  const schemaPath = path.join(repoRoot, "data", "schema", "feature.schema.json");
  const sourceRegisterPath = path.join(repoRoot, "data", "source_register.csv");
  const layersDir = path.join(repoRoot, "data", "layers");

  const rawSchema = await fs.readFile(schemaPath, "utf8");
  const schema = JSON.parse(rawSchema);
  const sourceRegisterCsv = await fs.readFile(sourceRegisterPath, "utf8");
  const knownSourceIds = parseSourceIdsFromCsv(sourceRegisterCsv);

  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validateFeature = ajv.compile(schema);

  const layerFiles = (await fs.readdir(layersDir))
    .filter((name) => name.endsWith(".geojson"))
    .sort();

  let hasErrors = false;

  // Collect all feature IDs for part_of reference checking
  const allFeatureIds = new Set<string>();
  for (const layerFile of layerFiles) {
    const filePath = path.join(layersDir, layerFile);
    const collection = JSON.parse(await fs.readFile(filePath, "utf8")) as FeatureCollection;
    if (collection && Array.isArray(collection.features)) {
      for (const feature of collection.features) {
        const id = feature.properties?.id;
        if (typeof id === "string" && id) {
          allFeatureIds.add(id);
        }
      }
    }
  }

  for (const layerFile of layerFiles) {
    const filePath = path.join(layersDir, layerFile);
    const collection = JSON.parse(await fs.readFile(filePath, "utf8")) as FeatureCollection;

    if (!collection || collection.type !== "FeatureCollection" || !Array.isArray(collection.features)) {
      hasErrors = true;
      process.stderr.write(`${layerFile}: invalid FeatureCollection wrapper\n`);
      continue;
    }

    collection.features.forEach((feature, index) => {
      const ok = validateFeature(feature);
      if (!ok) {
        hasErrors = true;
        const details = (validateFeature.errors ?? []).map(formatError).join("; ");
        process.stderr.write(`${layerFile}#${index}: ${details}\n`);
        return;
      }

      const sourceIds = Array.isArray(feature.properties?.source_ids)
        ? (feature.properties?.source_ids as unknown[])
        : [];

      for (const sourceIdRaw of sourceIds) {
        const sourceId = String(sourceIdRaw);
        if (!knownSourceIds.has(sourceId)) {
          hasErrors = true;
          const featureId = String(feature.properties?.id ?? `index-${index}`);
          process.stderr.write(
            `${layerFile}#${index} (${featureId}): unknown source_id "${sourceId}" not found in data/source_register.csv\n`
          );
        }
      }

      // Warn (not error) on unresolved part_of references
      const partOf = feature.properties?.part_of;
      if (typeof partOf === "string" && partOf && !allFeatureIds.has(partOf)) {
        const featureId = String(feature.properties?.id ?? `index-${index}`);
        process.stderr.write(
          `WARN ${layerFile}#${index} (${featureId}): part_of "${partOf}" does not resolve to a known feature_id\n`
        );
      }
    });
  }

  if (hasErrors) {
    process.exit(1);
  }

  process.stdout.write(
    `Validated ${layerFiles.length} GeoJSON files successfully (schema + source_register ID integrity).\n`
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
