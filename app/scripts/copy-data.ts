import fs from "node:fs/promises";
import path from "node:path";

const appRoot = process.cwd();
const repoRoot = path.resolve(appRoot, "..");
const srcLayersDir = path.join(repoRoot, "data", "layers");
const destDir = path.join(appRoot, "public", "data");

async function main() {
  // Wipe destination first so stale files from old schema versions cannot accumulate.
  await fs.rm(destDir, { recursive: true, force: true });
  await fs.mkdir(destDir, { recursive: true });

  // Copy GeoJSON layers
  const layerFiles = (await fs.readdir(srcLayersDir)).filter((name) => name.endsWith(".geojson"));
  for (const fileName of layerFiles) {
    await fs.copyFile(path.join(srcLayersDir, fileName), path.join(destDir, fileName));
  }

  // Copy source_register.csv
  await fs.copyFile(
    path.join(repoRoot, "data", "source_register.csv"),
    path.join(destDir, "source_register.csv")
  );

  // Copy narrative_entities.json (root-level single file, not in a subdirectory)
  try {
    await fs.copyFile(
      path.join(repoRoot, "data", "narrative_entities.json"),
      path.join(destDir, "narrative_entities.json")
    );
  } catch {
    // file not yet created — skip
  }

  // Copy relations/*.json → flatten to single relations.json in public/data
  const relationsDir = path.join(repoRoot, "data", "relations");
  let relationsCount = 0;
  try {
    const relFiles = (await fs.readdir(relationsDir)).filter((name) => name.endsWith(".json"));
    for (const fileName of relFiles) {
      await fs.copyFile(path.join(relationsDir, fileName), path.join(destDir, fileName));
      relationsCount++;
    }
  } catch {
    // relations dir not yet created — skip
  }

  // Copy stubs/*.json → flatten to single stubs.json in public/data
  const stubsDir = path.join(repoRoot, "data", "stubs");
  let stubsCount = 0;
  try {
    const stubFiles = (await fs.readdir(stubsDir)).filter((name) => name.endsWith(".json"));
    for (const fileName of stubFiles) {
      await fs.copyFile(path.join(stubsDir, fileName), path.join(destDir, fileName));
      stubsCount++;
    }
  } catch {
    // stubs dir not yet created — skip
  }

  process.stdout.write(
    `Copied ${layerFiles.length} GeoJSON files + source_register.csv` +
      (relationsCount > 0 ? ` + ${relationsCount} relations JSON` : "") +
      (stubsCount > 0 ? ` + ${stubsCount} stubs JSON` : "") +
      "\n"
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
