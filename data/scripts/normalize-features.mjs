import fs from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const LAYERS_DIR = path.join(ROOT, "data", "layers");

const layerRules = {
  anchors: { kind: "anchor", confidence: "high", fallbackSourceIds: ["working-package-notes"] },
  walls: { kind: "wall", fallbackSourceIds: ["theocharaki-2011"] },
  roads: { kind: "road", fallbackSourceIds: ["kerameikos-guide-pdf", "ascsa-agora"] },
  hydrology: { kind: "stream", fallbackSourceIds: ["kerameikos-guide-pdf", "topos-eridanos"] },
  terrain: { kind: "terrain", fallbackSourceIds: ["working-package-notes"] },
  confidence_zones: { kind: "zone", fallbackSourceIds: ["working-package-notes"] },
  camera_path: { kind: "camera_path", confidence: "working", fallbackSourceIds: [] },
  camera_path_points_1m: { kind: "camera_point", confidence: "working", fallbackSourceIds: [] }
};

const sourceMap = {
  "ToposText Acropolis": ["topos-acropolis"],
  "ToposText Propylaia": ["topos-propylaia"],
  "ToposText Pnyx": ["topos-pnyx"],
  "ToposText Nymphs Hill": ["topos-nymphs-hill"],
  "ToposText Kerameis": ["topos-kerameis"],
  "ToposText Rundbau tumulus": ["topos-rundbau-tumulus"],
  "ToposText South Stoa": ["topos-south-stoa"],
  "ToposText Southeast Temple": ["topos-southeast-temple"],
  "ToposText Eridanos": ["topos-eridanos"]
};

const confidenceMap = {
  high: "high",
  medium: "medium",
  low: "low",
  working: "working",
  "medium-low": "low",
  "low-medium": "low"
};

function slugify(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function uniqueLayerId(base, usedIds) {
  let candidate = base || "feature";
  let index = 2;
  while (usedIds.has(candidate)) {
    candidate = `${base || "feature"}-${index}`;
    index += 1;
  }
  usedIds.add(candidate);
  return candidate;
}

function normalizeConfidence(value, fallback = "working") {
  const key = String(value ?? "").trim().toLowerCase();
  return confidenceMap[key] || fallback;
}

function chooseName(props, layerName, index) {
  return (
    props.name ||
    props.zone_name ||
    props.path_id ||
    `${layerName.replace(/_/g, " ")} ${index + 1}`
  );
}

function chooseKind(props, layerName) {
  if (typeof props.kind === "string" && props.kind !== "line" && props.kind !== "polygon") {
    return props.kind;
  }
  return layerRules[layerName]?.kind || layerName;
}

function chooseSourceIds(props, layerName, confidence) {
  if (Array.isArray(props.source_ids) && props.source_ids.length > 0) {
    return [...new Set(props.source_ids.map(String).filter(Boolean))];
  }

  const legacySource = props.source;
  if (typeof legacySource === "string" && sourceMap[legacySource]) {
    return sourceMap[legacySource];
  }

  if (confidence === "working") {
    return [];
  }

  return layerRules[layerName]?.fallbackSourceIds || ["working-package-notes"];
}

async function normalizeLayer(fileName) {
  const layerName = fileName.replace(/\.geojson$/i, "");
  const rule = layerRules[layerName] || {};
  const filePath = path.join(LAYERS_DIR, fileName);
  const raw = await fs.readFile(filePath, "utf8");
  const geojson = JSON.parse(raw);

  if (!Array.isArray(geojson.features)) {
    throw new Error(`${fileName}: missing FeatureCollection.features[]`);
  }

  const usedIds = new Set();

  geojson.features = geojson.features.map((feature, index) => {
    const props = { ...(feature.properties || {}) };
    const name = chooseName(props, layerName, index);
    const confidence = normalizeConfidence(props.confidence, rule.confidence || "working");
    const kind = chooseKind(props, layerName);
    const sourceIds = chooseSourceIds(props, layerName, confidence);
    const existingId = slugify(props.id || "");
    const generatedId = slugify(name);
    const id = uniqueLayerId(existingId || generatedId || `${layerName}-${index + 1}`, usedIds);

    const normalizedProps = {
      ...props,
      id,
      name,
      kind,
      confidence,
      source_ids: sourceIds,
      period: props.period || "Periklean_5C_BCE"
    };

    delete normalizedProps.source;

    return {
      ...feature,
      type: "Feature",
      properties: normalizedProps
    };
  });

  const out = `${JSON.stringify(geojson, null, 2)}\n`;
  await fs.writeFile(filePath, out, "utf8");

  return { fileName, features: geojson.features.length };
}

async function main() {
  const entries = await fs.readdir(LAYERS_DIR);
  const geojsonFiles = entries.filter((name) => name.endsWith(".geojson")).sort();

  const results = [];
  for (const fileName of geojsonFiles) {
    results.push(await normalizeLayer(fileName));
  }

  for (const result of results) {
    process.stdout.write(`normalized ${result.fileName} (${result.features} features)\n`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
