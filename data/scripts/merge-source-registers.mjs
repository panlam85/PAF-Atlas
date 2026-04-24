#!/usr/bin/env node
/**
 * merge-source-registers.mjs
 * Idempotent merge: data/source_register.csv (baseline) + research pack CSVs.
 * Rules:
 *   - source_id is the key; first-write-wins on collision.
 *   - notes column is unioned (pipe-joined) across matching rows.
 *   - Pack license column collapsed into notes as "license=<value>".
 *   - Pack type values normalized to canonical 12-value set per Ruling 1b.
 *   - Pausanias short-form IDs (paus-N-NN-N) normalized to long form
 *     (paus-periegesis-N-NN-N) — currently no-op per Pafsa A.1, but kept
 *     for future pack drift.
 *   - Output sorted by source_id.
 *
 * Usage (from repo root):
 *   node data/scripts/merge-source-registers.mjs
 *
 * Or from any directory:
 *   node /path/to/data/scripts/merge-source-registers.mjs
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");
const baselinePath = path.join(repoRoot, "data", "source_register.csv");
const researchDir = path.join(repoRoot, "RESEARCH", "unpacked");

// Canonical 12-value type enum per Ruling 1b
const CANONICAL_TYPES = new Set([
  "web",
  "webGIS",
  "book",
  "journal",
  "chapter",
  "thesis",
  "local",
  "ancient_text",
  "inscription",
  "gazetteer",
  "site_guide",
  "reference",
]);

// Type normalization table: pack value -> canonical value
// Original pack value preserved in notes as "type=<original>"
const TYPE_MAP = {
  official_site: "web",
  official_archaeology: "web",
  modern_reference: "web",
  archaeological_gazetteer: "web",
  ancient_text_reader: "web",
  ancient_text: "ancient_text",
  GIS: "webGIS",
  reference: "reference",
};

// Pausanias short-form -> long-form normalization
// paus-N-NN[-NN] -> paus-periegesis-N-NN[-NN]
function normalizePausId(id) {
  return id.replace(/^paus-(\d+(?:-\d+)*)$/, "paus-periegesis-$1");
}

function normalizeType(rawType, notes) {
  const trimmed = rawType.trim();
  if (CANONICAL_TYPES.has(trimmed)) return { type: trimmed, extraNote: null };
  const mapped = TYPE_MAP[trimmed];
  if (mapped) {
    return { type: mapped, extraNote: `type=${trimmed}` };
  }
  // Unknown type: default to "web" and preserve original in notes
  return { type: "web", extraNote: `type=${trimmed}` };
}

function splitCsvLine(line) {
  const result = [];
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

function csvEscape(value) {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function parseCsv(csvText) {
  const lines = csvText.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return { header: [], rows: [] };
  const header = splitCsvLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const row = {};
    for (let j = 0; j < header.length; j++) {
      row[header[j]] = (cols[j] ?? "").trim();
    }
    rows.push(row);
  }
  return { header, rows };
}

function unionNotes(existingNotes, newNote) {
  if (!newNote) return existingNotes;
  if (!existingNotes) return newNote;
  // Avoid duplicating the same note
  if (existingNotes.includes(newNote)) return existingNotes;
  return `${existingNotes} | ${newNote}`;
}

async function main() {
  // Read baseline
  const baselineCsv = await fs.readFile(baselinePath, "utf8");
  const baseline = parseCsv(baselineCsv);

  // Build map: source_id -> row
  const merged = new Map();
  for (const row of baseline.rows) {
    const id = normalizePausId(row.source_id);
    merged.set(id, {
      source_id: id,
      source_name: row.source_name ?? "",
      citation: row.citation ?? "",
      url: row.url ?? "",
      type: row.type ?? "",
      notes: row.notes ?? "",
    });
  }

  // Find all pack source register CSVs
  let packCsvPaths = [];
  try {
    const packDirs = await fs.readdir(researchDir);
    for (const packDir of packDirs) {
      const packPath = path.join(researchDir, packDir);
      const stat = await fs.stat(packPath).catch(() => null);
      if (!stat?.isDirectory()) continue;
      const files = await fs.readdir(packPath).catch(() => []);
      for (const file of files) {
        if (file.startsWith("source_register") && file.endsWith(".csv")) {
          packCsvPaths.push(path.join(packPath, file));
        }
      }
    }
  } catch {
    // No RESEARCH dir — skip
  }

  let newRows = 0;
  let collisions = 0;

  for (const csvPath of packCsvPaths) {
    const csvText = await fs.readFile(csvPath, "utf8");
    const { header, rows } = parseCsv(csvText);

    const hasLicense = header.includes("license");
    const hasNotes = header.includes("notes");

    for (const row of rows) {
      const rawId = (row.source_id ?? "").trim();
      if (!rawId) continue;
      const id = normalizePausId(rawId);

      // Build notes from pack's notes + license
      let packNotes = hasNotes ? (row.notes ?? "") : "";
      if (hasLicense && row.license) {
        packNotes = unionNotes(packNotes, `license=${row.license}`);
      }

      if (merged.has(id)) {
        // Collision: first-write-wins on all fields; union notes only
        collisions++;
        const existing = merged.get(id);
        existing.notes = unionNotes(existing.notes, packNotes);
        merged.set(id, existing);
      } else {
        // New row
        newRows++;
        const rawType = row.type ?? "";
        const { type, extraNote } = normalizeType(rawType, packNotes);
        const finalNotes = unionNotes(packNotes, extraNote);

        merged.set(id, {
          source_id: id,
          source_name: row.source_name ?? "",
          citation: row.citation ?? "",
          url: row.url ?? "",
          type,
          notes: finalNotes,
        });
      }
    }
  }

  // Sort by source_id
  const sortedRows = Array.from(merged.values()).sort((a, b) =>
    a.source_id.localeCompare(b.source_id)
  );

  // Write back
  const header = ["source_id", "source_name", "citation", "url", "type", "notes"];
  const lines = [header.join(",")];
  for (const row of sortedRows) {
    lines.push(
      [
        csvEscape(row.source_id),
        csvEscape(row.source_name),
        csvEscape(row.citation),
        csvEscape(row.url),
        csvEscape(row.type),
        csvEscape(row.notes),
      ].join(",")
    );
  }
  lines.push(""); // trailing newline

  await fs.writeFile(baselinePath, lines.join("\n"), "utf8");

  process.stdout.write(
    `merge-source-registers: ${sortedRows.length} rows total ` +
      `(${baseline.rows.length} baseline + ${newRows} new, ${collisions} collisions notes-unioned). ` +
      `Scanned ${packCsvPaths.length} pack CSV(s).\n`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
