/**
 * validate-relations.ts
 * Validates data/relations/*.json against relation.schema.json.
 * Checks subject_id / object_id FK resolution against layers + stubs.
 * Checks source_ids FK resolution against source_register.csv.
 * Unresolved entity refs are warnings (expected during Pafsa Round 5).
 * Unresolved source_ids are hard errors.
 *
 * Predicate-enum and geometry_status-enum violations are demoted to
 * warnings until apply-round5 canonicalization is applied (commit 10).
 * After commit 10, all enum values should be canonical and these will
 * produce zero warnings.
 */
import fs from "node:fs/promises";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
// @ts-expect-error — ajv-formats lacks bundled types for the default export under ESM resolution
import addFormats from "ajv-formats";
import type { ErrorObject } from "ajv";

type Relation = {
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
      // skip unreadable files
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
      const stubs = JSON.parse(await fs.readFile(filePath, "utf8")) as Array<Record<string, unknown>>;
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
  const relationsSchemaPath = path.join(repoRoot, "data", "schema", "relation.schema.json");
  const sourceRegisterPath = path.join(repoRoot, "data", "source_register.csv");
  const relationsDir = path.join(repoRoot, "data", "relations");
  const layersDir = path.join(repoRoot, "data", "layers");
  const stubsDir = path.join(repoRoot, "data", "stubs");
  const narrativeEntitiesPath = path.join(repoRoot, "data", "narrative_entities.json");

  // Load schema
  let rawSchema: string;
  try {
    rawSchema = await fs.readFile(relationsSchemaPath, "utf8");
  } catch {
    process.stdout.write("No relation.schema.json found — skipping relations validation.\n");
    return;
  }
  const schema = JSON.parse(rawSchema);

  // Load source register
  const sourceRegisterCsv = await fs.readFile(sourceRegisterPath, "utf8");
  const knownSourceIds = parseSourceIdsFromCsv(sourceRegisterCsv);

  // Collect known entity IDs: features ∪ stubs ∪ narrative_entities
  // (narrative entities are valid relation anchors — e.g., "X commemorates persian-landing-490-bce")
  const featureIds = await collectFeatureIds(layersDir);
  const stubIds = await collectStubIds(stubsDir);
  const narrativeEntityIds = await collectNarrativeEntityIds(narrativeEntitiesPath);
  const allKnownIds = new Set([...featureIds, ...stubIds, ...narrativeEntityIds]);

  // Check if relations directory exists
  let relationFiles: string[] = [];
  try {
    relationFiles = (await fs.readdir(relationsDir)).filter((name) => name.endsWith(".json"));
  } catch {
    process.stdout.write("No data/relations/ directory found — skipping relations validation.\n");
    return;
  }

  if (relationFiles.length === 0) {
    process.stdout.write("No relation files found in data/relations/ — nothing to validate.\n");
    return;
  }

  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const validateRelation = ajv.compile(schema);

  let hasErrors = false;
  let totalRelations = 0;
  let unresolvedEntityWarnings = 0;

  // Report quarantined relations count (out-of-scope for FK validation)
  const quarantinedFile = "quarantined_relations.json";
  const activeRelationFiles = relationFiles.filter((f) => f !== quarantinedFile);
  const quarantinedPath = path.join(relationsDir, quarantinedFile);
  try {
    const quarantined = JSON.parse(await fs.readFile(quarantinedPath, "utf8")) as unknown[];
    if (Array.isArray(quarantined)) {
      process.stdout.write(
        `[quarantine] ${quarantined.length} rows in quarantined_relations.json (not FK-validated)\n`
      );
    }
  } catch {
    // file doesn't exist yet — fine
  }

  for (const relFile of activeRelationFiles) {
    const filePath = path.join(relationsDir, relFile);
    const relations = JSON.parse(await fs.readFile(filePath, "utf8")) as unknown[];

    if (!Array.isArray(relations)) {
      hasErrors = true;
      process.stderr.write(`${relFile}: expected a JSON array\n`);
      continue;
    }

    for (let i = 0; i < relations.length; i += 1) {
      totalRelations += 1;
      // eslint-disable-next-line @typescript-eslint/consistent-type-assertions
      const rel: Relation = relations[i] as unknown as Relation;

      // Schema validation
      // Predicate-enum and geometry_status-enum violations are demoted to warnings until
      // apply-round5 canonicalization is applied (commit 10). Structural errors (missing
      // required fields, wrong types) remain hard errors.
      const relId = rel.id ?? "?";
      const ok = validateRelation(rel as unknown);
      let hasOnlyEnumWarnings = false;
      if (!ok) {
        const errors = validateRelation.errors ?? [];
        const structuralErrors = errors.filter(
          (e) =>
            !(
              (e.instancePath === "/predicate" || e.instancePath === "/geometry_status") &&
              e.keyword === "enum"
            )
        );
        const enumWarnings = errors.filter(
          (e) =>
            (e.instancePath === "/predicate" || e.instancePath === "/geometry_status") &&
            e.keyword === "enum"
        );
        for (const w of enumWarnings) {
          process.stderr.write(
            `WARN ${relFile}#${i} (${relId}): ${formatError(w)} [pre-canonicalization]\n`
          );
        }
        if (structuralErrors.length > 0) {
          hasErrors = true;
          const details = structuralErrors.map(formatError).join("; ");
          process.stderr.write(`${relFile}#${i} (${relId}): ${details}\n`);
          continue;
        }
        hasOnlyEnumWarnings = enumWarnings.length > 0;
      }
      // Suppress arity + entity FK checks for rows with non-canonical predicates
      // (the predicate value will change after canonicalization; checking arity now is noise).
      if (hasOnlyEnumWarnings) {
        // Still check source_ids (those are not affected by canonicalization).
        const sourceIds = Array.isArray(rel.source_ids) ? rel.source_ids : [];
        for (const srcRaw of sourceIds) {
          const srcId = String(srcRaw);
          if (!knownSourceIds.has(srcId)) {
            hasErrors = true;
            process.stderr.write(
              `${relFile}#${i} (${relId}): unknown source_id "${srcId}" not in source_register.csv\n`
            );
          }
        }
        continue;
      }

      // Predicate-arity check: between requires pipe syntax (hard error)
      // Non-between with pipe syntax is a warning — pack authors legitimately
      // use pipe to list multiple objects for contains/dedicated_to etc.
      const predicate = rel.predicate;
      const objectId = rel.object_id ?? "";
      if (predicate === "between" && !objectId.includes("|")) {
        hasErrors = true;
        process.stderr.write(
          `${relFile}#${i} (${relId}): predicate "between" requires pipe syntax in object_id\n`
        );
      } else if (predicate !== "between" && objectId.includes("|")) {
        process.stderr.write(
          `WARN ${relFile}#${i} (${relId}): pipe syntax in object_id with non-"between" predicate\n`
        );
      }

      // source_ids FK check (hard error)
      const sourceIds = Array.isArray(rel.source_ids) ? rel.source_ids : [];
      for (const srcRaw of sourceIds) {
        const srcId = String(srcRaw);
        if (!knownSourceIds.has(srcId)) {
          hasErrors = true;
          process.stderr.write(
            `${relFile}#${i} (${relId}): unknown source_id "${srcId}" not in source_register.csv\n`
          );
        }
      }

      // Entity FK check (warning only — 277 unresolved expected)
      const subjectId = rel.subject_id ?? "";
      const objectIds = objectId.includes("|") ? objectId.split("|") : [objectId];

      const toCheck = [subjectId, ...objectIds].filter(Boolean);
      for (const entityId of toCheck) {
        if (!allKnownIds.has(entityId)) {
          unresolvedEntityWarnings += 1;
          process.stderr.write(
            `WARN ${relFile}#${i} (${relId}): entity "${entityId}" unresolved against layers+stubs\n`
          );
        }
      }
    }
  }

  if (hasErrors) {
    process.exit(1);
  }

  process.stdout.write(
    `Validated ${totalRelations} relations across ${activeRelationFiles.length} file(s). ` +
      `${unresolvedEntityWarnings} unresolved entity warnings (expected; resolve via stub expansion).\n`
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
