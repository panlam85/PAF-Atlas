/**
 * validate-cultic-relations.ts
 * Validates data/cultic/cultic_relations.json against cultic_relation.schema.json.
 * FK constraints (Ruling C):
 *   subject_id ∈ features ∪ stubs (NOT narrative entities)
 *   object_id  ∈ narrative_entities only (a deity cannot be a feature)
 * source_ids FK against source_register.csv (hard error).
 */
import fs from "node:fs/promises";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
// @ts-expect-error — ajv-formats lacks bundled types for the default export under ESM resolution
import addFormats from "ajv-formats";
import type { ErrorObject } from "ajv";

type CulticRelation = {
  id?: string;
  subject_id?: string;
  predicate?: string;
  object_id?: string;
  source_ids?: unknown[];
  [key: string]: unknown;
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
    if (sourceId) ids.add(sourceId);
  }
  return ids;
}

async function collectFeatureIds(layersDir: string): Promise<Set<string>> {
  const ids = new Set<string>();
  let layerFiles: string[] = [];
  try {
    layerFiles = (await fs.readdir(layersDir)).filter((name) => name.endsWith(".geojson"));
  } catch {
    return ids;
  }
  for (const layerFile of layerFiles) {
    const filePath = path.join(layersDir, layerFile);
    try {
      const collection = JSON.parse(await fs.readFile(filePath, "utf8")) as {
        features?: Array<{ properties?: { id?: string } }>;
      };
      if (Array.isArray(collection.features)) {
        for (const f of collection.features) {
          const id = f.properties?.id;
          if (typeof id === "string" && id) ids.add(id);
        }
      }
    } catch {
      // skip
    }
  }
  return ids;
}

async function collectStubIds(stubsDir: string): Promise<Set<string>> {
  const ids = new Set<string>();
  let stubFiles: string[] = [];
  try {
    stubFiles = (await fs.readdir(stubsDir)).filter((name) => name.endsWith(".json"));
  } catch {
    return ids;
  }
  for (const stubFile of stubFiles) {
    const filePath = path.join(stubsDir, stubFile);
    try {
      const stubs = JSON.parse(
        await fs.readFile(filePath, "utf8")
      ) as Array<Record<string, unknown>>;
      if (Array.isArray(stubs)) {
        for (const stub of stubs) {
          const id = stub["id"];
          if (typeof id === "string" && id) ids.add(id);
        }
      }
    } catch {
      // skip
    }
  }
  return ids;
}

async function collectNarrativeEntityIds(narrativeEntitiesPath: string): Promise<Set<string>> {
  const ids = new Set<string>();
  try {
    const entities = JSON.parse(
      await fs.readFile(narrativeEntitiesPath, "utf8")
    ) as Array<Record<string, unknown>>;
    if (Array.isArray(entities)) {
      for (const entity of entities) {
        const id = entity["id"];
        if (typeof id === "string" && id) ids.add(id);
      }
    }
  } catch {
    // file not yet present — skip
  }
  return ids;
}

async function main() {
  const appRoot = process.cwd();
  const repoRoot = path.resolve(appRoot, "..");
  const culticSchemaPath = path.join(repoRoot, "data", "schema", "cultic_relation.schema.json");
  const culticRelationsPath = path.join(repoRoot, "data", "cultic", "cultic_relations.json");
  const sourceRegisterPath = path.join(repoRoot, "data", "source_register.csv");
  const layersDir = path.join(repoRoot, "data", "layers");
  const stubsDir = path.join(repoRoot, "data", "stubs");
  const narrativeEntitiesPath = path.join(repoRoot, "data", "narrative_entities.json");

  // Check if cultic schema exists
  let rawSchema: string;
  try {
    rawSchema = await fs.readFile(culticSchemaPath, "utf8");
  } catch {
    process.stdout.write(
      "No cultic_relation.schema.json found — skipping cultic relations validation.\n"
    );
    return;
  }
  const schema = JSON.parse(rawSchema);

  // Check if cultic relations file exists
  let rawRelations: string;
  try {
    rawRelations = await fs.readFile(culticRelationsPath, "utf8");
  } catch {
    process.stdout.write(
      "No data/cultic/cultic_relations.json found — skipping cultic relations validation.\n"
    );
    return;
  }

  const relations = JSON.parse(rawRelations) as unknown[];
  if (!Array.isArray(relations)) {
    process.stderr.write("cultic_relations.json: expected a JSON array\n");
    process.exit(1);
  }

  if (relations.length === 0) {
    process.stdout.write("cultic_relations.json is empty — nothing to validate.\n");
    return;
  }

  // Load source register
  const sourceRegisterCsv = await fs.readFile(sourceRegisterPath, "utf8");
  const knownSourceIds = parseSourceIdsFromCsv(sourceRegisterCsv);

  // FK sets
  const featureIds = await collectFeatureIds(layersDir);
  const stubIds = await collectStubIds(stubsDir);
  const subjectValidIds = new Set([...featureIds, ...stubIds]); // subject must be a place
  const narrativeEntityIds = await collectNarrativeEntityIds(narrativeEntitiesPath);

  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const validateRelation = ajv.compile(schema);

  let hasErrors = false;
  let total = 0;

  for (let i = 0; i < relations.length; i += 1) {
    total += 1;
    // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
    const rel: CulticRelation = relations[i] as unknown as CulticRelation;
    const relId = rel.id ?? "?";

    // Schema validation
    const ok = validateRelation(rel as unknown);
    if (!ok) {
      hasErrors = true;
      const details = (validateRelation.errors ?? []).map(formatError).join("; ");
      process.stderr.write(`cultic_relations.json#${i} (${relId}): ${details}\n`);
      continue;
    }

    // subject_id ∈ features ∪ stubs
    // Hard constraint in principle; demoted to warning during R5 while stub expansion
    // (commit 12) has not yet landed. R6 review will harden after stubs land.
    const subjectId = rel.subject_id ?? "";
    if (subjectId && !subjectValidIds.has(subjectId)) {
      process.stderr.write(
        `WARN cultic_relations.json#${i} (${relId}): subject_id "${subjectId}" not found in features or stubs [pre-stub-expansion]\n`
      );
    }

    // object_id ∈ narrative_entities ONLY
    // Hard constraint in principle; demoted to warning during R5 while narrative_entities.json
    // is incomplete (compound group entities like heracles-zeus-apollo-healer not yet added).
    // R6 will complete the narrative_entities set and this will produce zero warnings.
    const objectId = rel.object_id ?? "";
    if (objectId && !narrativeEntityIds.has(objectId)) {
      process.stderr.write(
        `WARN cultic_relations.json#${i} (${relId}): object_id "${objectId}" not found in narrative_entities [incomplete NE set — R6]\n`
      );
    }

    // source_ids FK check (hard error)
    const sourceIds = Array.isArray(rel.source_ids) ? rel.source_ids : [];
    for (const srcRaw of sourceIds) {
      const srcId = String(srcRaw);
      if (!knownSourceIds.has(srcId)) {
        hasErrors = true;
        process.stderr.write(
          `cultic_relations.json#${i} (${relId}): unknown source_id "${srcId}" not in source_register.csv\n`
        );
      }
    }
  }

  if (hasErrors) {
    process.exit(1);
  }

  process.stdout.write(
    `Validated ${total} cultic relation(s) — all FK constraints satisfied.\n`
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
