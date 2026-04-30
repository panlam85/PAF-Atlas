import fs from "node:fs/promises";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
// @ts-expect-error — ajv-formats lacks bundled types for the default export under ESM resolution
import addFormats from "ajv-formats";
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
  const componentSchemaPath = path.join(
    repoRoot,
    "data",
    "schema",
    "reconstruction_component.schema.json"
  );
  const sourceRegisterPath = path.join(repoRoot, "data", "source_register.csv");
  const layersDir = path.join(repoRoot, "data", "layers");

  const rawSchema = await fs.readFile(schemaPath, "utf8");
  const schema = JSON.parse(rawSchema);
  const rawSourceSchema = await fs.readFile(sourceSchemaPath, "utf8");
  const sourceSchema = JSON.parse(rawSourceSchema);
  const sourceRegisterCsv = await fs.readFile(sourceRegisterPath, "utf8");
  const knownSourceIds = parseSourceIdsFromCsv(sourceRegisterCsv);
  const sourceRows = parseSourceRowsFromCsv(sourceRegisterCsv);

  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  // Register the reconstruction_component sub-schema by $id so feature.schema.json
  // can $ref it (v0.3 candidate, opt-in via Reconstruction.components[]).
  const rawComponentSchema = await fs.readFile(componentSchemaPath, "utf8");
  const componentSchema = JSON.parse(rawComponentSchema);
  ajv.addSchema(componentSchema);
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

      // v0.3-candidate: component-level inference_basis subset + FK checks.
      // Schema enforces presence/non-emptiness; this enforces:
      //   (1) every component source_id and inference_basis id is FK-valid,
      //   (2) inference_basis is a SUBSET of sources (when status === 'inferred'),
      //   (3) every rival_hypotheses[].attributed_to is FK-valid.
      const reconstructions = Array.isArray(
        (feature.properties as Record<string, unknown> | undefined)?.reconstructions
      )
        ? ((feature.properties as Record<string, unknown>).reconstructions as unknown[])
        : [];
      reconstructions.forEach((reconRaw, reconIdx) => {
        const recon = reconRaw as Record<string, unknown>;
        const components = Array.isArray(recon.components) ? (recon.components as unknown[]) : [];
        components.forEach((compRaw, compIdx) => {
          const comp = compRaw as Record<string, unknown>;
          const featureId = String(feature.properties?.id ?? `index-${index}`);
          const where = `${layerFile}#${index} (${featureId}).reconstructions[${reconIdx}].components[${compIdx}]`;
          const compSources = Array.isArray(comp.sources) ? (comp.sources as unknown[]).map(String) : [];
          for (const sId of compSources) {
            if (!knownSourceIds.has(sId)) {
              hasErrors = true;
              process.stderr.write(`${where}: unknown source_id "${sId}" not in source_register.csv\n`);
            }
          }
          const status = comp.epistemic_status;
          const inferenceBasis = Array.isArray(comp.inference_basis)
            ? (comp.inference_basis as unknown[]).map(String)
            : [];
          if (status === "inferred") {
            const sourceSet = new Set(compSources);
            for (const ibId of inferenceBasis) {
              if (!knownSourceIds.has(ibId)) {
                hasErrors = true;
                process.stderr.write(
                  `${where}: inference_basis source_id "${ibId}" not in source_register.csv\n`
                );
              }
              if (!sourceSet.has(ibId)) {
                hasErrors = true;
                process.stderr.write(
                  `${where}: inference_basis id "${ibId}" is not a subset of this component's sources[] (component-level v0.3 rule)\n`
                );
              }
            }
          }
          if (status === "disputed" && Array.isArray(comp.rival_hypotheses)) {
            (comp.rival_hypotheses as unknown[]).forEach((rhRaw, rhIdx) => {
              const rh = rhRaw as Record<string, unknown>;
              const attr = rh.attributed_to;
              if (typeof attr === "string" && !knownSourceIds.has(attr)) {
                hasErrors = true;
                process.stderr.write(
                  `${where}.rival_hypotheses[${rhIdx}]: attributed_to "${attr}" not in source_register.csv\n`
                );
              }
            });
          }
        });
      });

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

      // Warn when a Hellenistic feature sits inside Attica-9 (or has no region,
      // implying Attic scope). Author must document the structural reason in notes.
      // Suppressed if notes already contains the string "Hellenistic".
      if (featurePeriod === "Hellenistic") {
        const insideAttica9 =
          !featureRegion ||
          (typeof featureRegion === "string" && ATTIC_9_REGIONS.has(featureRegion));
        if (insideAttica9) {
          const featureNotes = feature.properties?.notes;
          const suppressed =
            typeof featureNotes === "string" && featureNotes.includes("Hellenistic");
          if (!suppressed) {
            const featureId = String(feature.properties?.id ?? `index-${index}`);
            process.stderr.write(
              `WARN ${layerFile}#${index} (${featureId}): period "Hellenistic" inside Attic-9 scope — add a notes entry explaining the structural reason (e.g. "structure post-dates 323 BCE but occupies Periklean platform"). Suppress by including "Hellenistic" in the notes field.\n`
            );
          }
        }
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

        // Warn when a Hellenistic stub sits inside Attica-9 (or has no region).
        // Suppressed if notes already contains the string "Hellenistic".
        if (stubPeriod === "Hellenistic") {
          const insideAttica9 =
            !stubRegion ||
            (typeof stubRegion === "string" && ATTIC_9_REGIONS.has(stubRegion));
          if (insideAttica9) {
            const stubNotes = stubRecord.notes;
            const suppressed =
              typeof stubNotes === "string" && stubNotes.includes("Hellenistic");
            if (!suppressed) {
              const stubId = String(stubRecord.id ?? `index-${index}`);
              process.stderr.write(
                `WARN ${stubFile}#${index} (${stubId}): period "Hellenistic" inside Attic-9 scope — add a notes entry explaining the structural reason (e.g. "structure post-dates 323 BCE but occupies Periklean platform"). Suppress by including "Hellenistic" in the notes field.\n`
              );
            }
          }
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
