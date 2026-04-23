import fs from "node:fs/promises";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";

function formatError(error) {
  const where = error.instancePath || "/";
  return `${where} ${error.message ?? "validation error"}`;
}

async function main() {
  const appRoot = process.cwd();
  const repoRoot = path.resolve(appRoot, "..");
  const schemaPath = path.join(repoRoot, "data", "schema", "feature.schema.json");
  const layersDir = path.join(repoRoot, "data", "layers");

  const rawSchema = await fs.readFile(schemaPath, "utf8");
  const schema = JSON.parse(rawSchema);

  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(schema);

  const layerFiles = (await fs.readdir(layersDir))
    .filter((name) => name.endsWith(".geojson"))
    .sort();

  let hasErrors = false;

  for (const layerFile of layerFiles) {
    const filePath = path.join(layersDir, layerFile);
    const collection = JSON.parse(await fs.readFile(filePath, "utf8"));

    if (!collection || collection.type !== "FeatureCollection" || !Array.isArray(collection.features)) {
      hasErrors = true;
      process.stderr.write(`${layerFile}: invalid FeatureCollection wrapper\n`);
      continue;
    }

    collection.features.forEach((feature, index) => {
      const ok = validate(feature);
      if (ok) {
        return;
      }
      hasErrors = true;
      const details = (validate.errors ?? []).map(formatError).join("; ");
      process.stderr.write(`${layerFile}#${index}: ${details}\n`);
    });
  }

  if (hasErrors) {
    process.exit(1);
  }

  process.stdout.write(`Validated ${layerFiles.length} GeoJSON files successfully.\n`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
