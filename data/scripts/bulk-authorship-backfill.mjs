#!/usr/bin/env node
/**
 * bulk-authorship-backfill — stamp every feature/stub/narrative_entity that
 * lacks `authorship` with a pre-audit batch import record. Idempotent.
 *
 * Per Maria v0.2 migration plan (proposals/schema-v0.2-2026-04-24/migration-plan.md):
 * every feature must carry provenance from v0.2 onward. This one-shot script
 * seeds the field on pre-audit content; later agent/manual edits overwrite.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const STAMP = {
  created_by: {
    slug: 'pre-audit',
    role: 'content_agent',
    display_name: 'Pre-audit bulk import'
  },
  created_at: '2026-04-24T00:00:00Z',
  version: 1,
  source_of_record: 'bulk_import',
  changeset_id: 'pre-audit-backfill-2026-04-24'
};

let stamped = 0;
let skipped = 0;

// ---- layers/*.geojson ----
const layersDir = path.join(ROOT, 'data/layers');
for (const fn of fs.readdirSync(layersDir)) {
  if (!fn.endsWith('.geojson')) continue;
  const p = path.join(layersDir, fn);
  const d = JSON.parse(fs.readFileSync(p, 'utf8'));
  let dirty = false;
  for (const f of d.features || []) {
    if (!f.properties) continue;
    if (f.properties.authorship) { skipped++; continue; }
    f.properties.authorship = STAMP;
    stamped++;
    dirty = true;
  }
  if (dirty) fs.writeFileSync(p, JSON.stringify(d, null, 2) + '\n');
}

// ---- stubs/stubs.json ----
const stubsPath = path.join(ROOT, 'data/stubs/stubs.json');
if (fs.existsSync(stubsPath)) {
  const stubs = JSON.parse(fs.readFileSync(stubsPath, 'utf8'));
  let dirty = false;
  for (const s of stubs) {
    if (s.authorship) { skipped++; continue; }
    s.authorship = STAMP;
    stamped++;
    dirty = true;
  }
  if (dirty) fs.writeFileSync(stubsPath, JSON.stringify(stubs, null, 2) + '\n');
}

// ---- narrative_entities.json ----
const nePath = path.join(ROOT, 'data/narrative_entities.json');
if (fs.existsSync(nePath)) {
  const nes = JSON.parse(fs.readFileSync(nePath, 'utf8'));
  let dirty = false;
  for (const e of nes) {
    if (e.authorship) { skipped++; continue; }
    e.authorship = STAMP;
    stamped++;
    dirty = true;
  }
  if (dirty) fs.writeFileSync(nePath, JSON.stringify(nes, null, 2) + '\n');
}

console.log(`stamped: ${stamped}, skipped (already stamped): ${skipped}`);
