import fs from "node:fs/promises";
import path from "node:path";

const appRoot = process.cwd();
const repoRoot = path.resolve(appRoot, "..");
const srcLayersDir = path.join(repoRoot, "data", "layers");
const destDir = path.join(appRoot, "public", "data");

async function main() {
  await fs.mkdir(destDir, { recursive: true });
  const layerFiles = (await fs.readdir(srcLayersDir)).filter((name) =>
    name.endsWith(".geojson")
  );

  for (const fileName of layerFiles) {
    await fs.copyFile(path.join(srcLayersDir, fileName), path.join(destDir, fileName));
  }

  await fs.copyFile(
    path.join(repoRoot, "data", "source_register.csv"),
    path.join(destDir, "source_register.csv")
  );

  process.stdout.write(`Copied ${layerFiles.length} GeoJSON files + source_register.csv\n`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
