import fs from "node:fs/promises";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import type { ErrorObject } from "ajv";

type FeatureCollection = {
  type: "FeatureCollection";
  features: Array<{ properties?: Record<string, unknown> }>;
};

type SourceRow = {
  source_id: string;
  source_name: string;
  citation: string;
  url: string;
  type: string;
  notes?: string;
};

function formatError(error: ErrorObject): string {
  const where = error.instancePath || "/";
  return `${where} ${error.message ?? "validation error"}`;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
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

function parseSourceRowsFromCsv(csvText: string): SourceRow[] {
  const rows: SourceRow[] = [];
  const lines = csvText.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return rows;

  const header = splitCsvLine(lines[0]);
  const idxId = header.indexOf("source_id");
  const idxName = header.indexOf("source_name");
  const idxCitation = header.indexOf("citation");
  const idxUrl = header.indexOf("url");
  const idxType = header.indexOf("type");
  const idxNotes = header.indexOf("notes");

  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    rows.push({
      source_id: (cols[idxId] ?? "").trim(),
      source_name: (cols[idxName] ?? "").trim(),
      citation: (cols[idxCitation] ?? "").trim(),
      url: (cols[idxUrl] ?? "").trim(),
      type: (cols[idxType] ?? "").trim(),
      notes: idxNotes >= 0 ? (cols[idxNotes] ?? "").trim() : undefined,
    });
  }
  return rows;
}

/**
 * The 9 Attic region values that default to Classical period.
 * Outside this set, `period` is required (Decision 5d, R6).
 */
const ATTIC_9_REGIONS = new Set([
  "urban_Athens",
  "Piraeus",
  "Mesogeia",
  "Paralia",
  "Diakria",
  "Trikomia",
  "Thriasian_plain",
  "Oropia",
  "Laureotike"
]);

async function main() {
  const appRoot = process.cwd();
  const repoRoot = path.resolve(appRoot, "..");
  const schemaPath = path.join(repoRoot, "data", "schema", "feature.schema.json");
  const sourceSchemaPath = path.join(repoRoot, "data", "schema", "source.schema.json");
  const sourceRegisterPath = path.join(repoRoot, "data", "source_register.csv");
  const layersDir = path.join(repoRoot, "data", "layers");

  const rawSchema = await fs.readFile(schemaPath, "utf8");
  const schema = JSON.parse(rawSchema);
  const graceListPath = path.join(repoRoot, "data", "schema", "grace-list.json");
  const graceList: Set<string> = await fs.readFile(graceListPath, "utf8")
    .then((raw) => new Set<string>((JSON.parse(raw).geometry_upgrade_pending ?? []) as string[]))
    .catch(() => new Set<string>());
  const rawSourceSchema = await fs.readFile(sourceSchemaPath, "utf8");
  const sourceSchema = JSON.parse(rawSourceSchema);
  const sourceRegisterCsv = await fs.readFile(sourceRegisterPath, "utf8");
  const knownSourceIds = parseSourceIdsFromCsv(sourceRegisterCsv);
  const sourceRows = parseSourceRowsFromCsv(sourceRegisterCsv);

  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validateFeature = ajv.compile(schema);
  const validateSource = ajv.compile(sourceSchema);

  let hasErrors = false;

  // Validate each source register row against source.schema.json
  for (let i = 0; i < sourceRows.length; i += 1) {
    const row = sourceRows[i];
    const rowObj: Record<string, string> = {
      source_id: row.source_id,
      source_name: row.source_name,
      citation: row.citation,
      url: row.url,
      type: row.type,
    };
    if (row.notes !== undefined) rowObj.notes = row.notes;

    const ok = validateSource(rowObj);
    if (!ok) {
      hasErrors = true;
      const details = (validateSource.errors ?? []).map(formatError).join("; ");
      process.stderr.write(`source_register.csv row ${i + 2} (${row.source_id}): ${details}\n`);
    }
  }

  const layerFiles = (await fs.readdir(layersDir))
    .filter((name) => name.endsWith(".geojson"))
    .sort();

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

    collection.features.forEach((rawFeature, index) => {
      const ok = validateFeature(rawFeature);
      const feature = rawFeature as { properties?: Record<string, unknown> };
      if (!ok) {
        const featureId = String(feature.properties?.id ?? `index-${index}`);
        const errors = validateFeature.errors ?? [];
        const graceErrors: ErrorObject[] = [];
        const hardErrors: ErrorObject[] = [];
        for (const err of errors) {
          const ip = err.instancePath ?? "";
          const isGeometryDispatchErr =
            ip.startsWith("/geometry") ||
            (ip === "" && (err.keyword === "if" || err.message?.includes('match "then"')));
          if (isGeometryDispatchErr && graceList.has(featureId)) {
            graceErrors.push(err);
          } else {
            hardErrors.push(err);
          }
        }
        if (graceErrors.length > 0) {
          const details = graceErrors.map(formatError).join("; ");
          process.stderr.write(
            `WARN ${layerFile}#${index} (${featureId}): ${details} [grace-list: geometry_upgrade_pending]\n`
          );
        }
        if (hardErrors.length > 0) {
          hasErrors = true;
          const details = hardErrors.map(formatError).join("; ");
          process.stderr.write(`${layerFile}#${index} (${featureId}): ${details}\n`);
          return;
        }
        if (graceErrors.length > 0 && hardErrors.length === 0) {
          // grace-listed, no hard errors — fall through to FK checks
        }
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

      // Period required for features outside Attic-9 regions (Decision 5d, R6)
      const featureRegion = feature.properties?.region;
      const featurePeriod = feature.properties?.period;
      if (
        typeof featureRegion === "string" &&
        featureRegion &&
        !ATTIC_9_REGIONS.has(featureRegion) &&
        (!featurePeriod || String(featurePeriod).trim() === "")
      ) {
        const featureId = String(feature.properties?.id ?? `index-${index}`);
        process.stderr.write(
          `WARN ${layerFile}#${index} (${featureId}): region "${featureRegion}" is outside Attic-9 — period field required\n`
        );
      }
    });
  }

  // Validate data/stubs/*.json against stub.schema.json (if directory exists)
  const stubSchemaPath = path.join(repoRoot, "data", "schema", "stub.schema.json");
  const stubsDir = path.join(repoRoot, "data", "stubs");
  try {
    const rawStubSchema = await fs.readFile(stubSchemaPath, "utf8");
    const stubSchema = JSON.parse(rawStubSchema);
    const validateStub = ajv.compile(stubSchema);

    const stubFiles = (await fs.readdir(stubsDir).catch(() => [])).filter((name) =>
      name.endsWith(".json")
    );
    for (const stubFile of stubFiles) {
      const filePath = path.join(stubsDir, stubFile);
      const stubs = JSON.parse(await fs.readFile(filePath, "utf8")) as unknown[];
      if (!Array.isArray(stubs)) {
        hasErrors = true;
        process.stderr.write(`${stubFile}: expected a JSON array\n`);
        continue;
      }
      stubs.forEach((stub, index) => {
        const ok = validateStub(stub);
        if (!ok) {
          hasErrors = true;
          const details = (validateStub.errors ?? []).map(formatError).join("; ");
          process.stderr.write(`${stubFile}#${index}: ${details}\n`);
        }
        // Check source_ids FK
        const stubSourceIds = Array.isArray((stub as Record<string, unknown>).source_ids)
          ? ((stub as Record<string, unknown>).source_ids as unknown[])
          : [];
        // Stub source_id FK check: demoted to warning until primary-sources expansion
        // (commit 13) completes source_register.csv. After that pass, all warnings
        // should resolve to zero.
        for (const srcRaw of stubSourceIds) {
          const srcId = String(srcRaw);
          if (!knownSourceIds.has(srcId)) {
            const stubId = String((stub as Record<string, unknown>).id ?? `index-${index}`);
            process.stderr.write(
              `WARN ${stubFile}#${index} (${stubId}): unknown source_id "${srcId}" not in source_register.csv [pre-sources-expansion]\n`
            );
          }
        }

        // Period required for stubs outside Attic-9 regions (Decision 5d, R6)
        const stubRecord = stub as Record<string, unknown>;
        const stubRegion = stubRecord.region;
        const stubPeriod = stubRecord.period;
        if (
          typeof stubRegion === "string" &&
          stubRegion &&
          !ATTIC_9_REGIONS.has(stubRegion) &&
          (!stubPeriod || String(stubPeriod).trim() === "")
        ) {
          const stubId = String(stubRecord.id ?? `index-${index}`);
          process.stderr.write(
            `WARN ${stubFile}#${index} (${stubId}): region "${String(stubRegion)}" is outside Attic-9 — period field required\n`
          );
        }
      });
    }
  } catch {
    // stub schema or dir not yet created — skip silently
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
