#!/usr/bin/env node
/**
 * apply-r10-ids — ingest Pleiades + Wikidata IDs from Pafsa R10 back-port
 * into feature properties. Idempotent.
 *
 * verified:true  -> set pleiades_id / wikidata_qid directly on properties
 * verified:false -> set candidate_ids = {pleiades_id?, wikidata_qid?}
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const BACKPORT = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'proposals/r10/id_backport.json'), 'utf8')
);

// R10 shape: { _metadata: {...}, features: {id: record, ...} }
const records = BACKPORT.features || {};

let plAdded = 0, qidAdded = 0, candAdded = 0, unmatched = [];

function applyRecord(target, rec) {
  if (!target.properties) target.properties = {};
  const p = target.properties;
  // R9 coord fix may already have set authorship; keep it
  if (rec.verified) {
    if (rec.pleiades_id && p.pleiades_id !== rec.pleiades_id) {
      p.pleiades_id = rec.pleiades_id;
      plAdded++;
    }
    if (rec.wikidata_qid && p.wikidata_qid !== rec.wikidata_qid) {
      p.wikidata_qid = rec.wikidata_qid;
      qidAdded++;
    }
  } else if (rec.pleiades_id || rec.wikidata_qid) {
    const cand = {};
    if (rec.pleiades_id) cand.pleiades_id = rec.pleiades_id;
    if (rec.wikidata_qid) cand.wikidata_qid = rec.wikidata_qid;
    if (rec.authority_distance_m !== null && rec.authority_distance_m !== undefined) {
      cand.authority_distance_m = rec.authority_distance_m;
    }
    p.candidate_ids = cand;
    candAdded++;
  }
}

function stubLike(target, rec) {
  if (rec.verified) {
    if (rec.pleiades_id && target.pleiades_id !== rec.pleiades_id) {
      target.pleiades_id = rec.pleiades_id; plAdded++;
    }
    if (rec.wikidata_qid && target.wikidata_qid !== rec.wikidata_qid) {
      target.wikidata_qid = rec.wikidata_qid; qidAdded++;
    }
  } else if (rec.pleiades_id || rec.wikidata_qid) {
    target.candidate_ids = {
      ...(rec.pleiades_id ? { pleiades_id: rec.pleiades_id } : {}),
      ...(rec.wikidata_qid ? { wikidata_qid: rec.wikidata_qid } : {}),
    };
    candAdded++;
  }
}

// track which record IDs we matched
const matched = new Set();

// layers
const layersDir = path.join(ROOT, 'data/layers');
for (const fn of fs.readdirSync(layersDir)) {
  if (!fn.endsWith('.geojson')) continue;
  const p = path.join(layersDir, fn);
  const d = JSON.parse(fs.readFileSync(p, 'utf8'));
  let dirty = false;
  for (const f of d.features || []) {
    const id = f.properties?.id;
    if (!id || !records[id]) continue;
    applyRecord(f, records[id]);
    matched.add(id);
    dirty = true;
  }
  if (dirty) fs.writeFileSync(p, JSON.stringify(d, null, 2) + '\n');
}

// stubs
const stubsPath = path.join(ROOT, 'data/stubs/stubs.json');
const stubs = JSON.parse(fs.readFileSync(stubsPath, 'utf8'));
let stubsDirty = false;
for (const s of stubs) {
  if (s.id && records[s.id]) {
    stubLike(s, records[s.id]);
    matched.add(s.id);
    stubsDirty = true;
  }
}
if (stubsDirty) fs.writeFileSync(stubsPath, JSON.stringify(stubs, null, 2) + '\n');

// narrative entities
const nePath = path.join(ROOT, 'data/narrative_entities.json');
const nes = JSON.parse(fs.readFileSync(nePath, 'utf8'));
let nesDirty = false;
for (const e of nes) {
  if (e.id && records[e.id]) {
    stubLike(e, records[e.id]);
    matched.add(e.id);
    nesDirty = true;
  }
}
if (nesDirty) fs.writeFileSync(nePath, JSON.stringify(nes, null, 2) + '\n');

// unmatched records
for (const id of Object.keys(records)) {
  if (!matched.has(id)) unmatched.push(id);
}

console.log(`pleiades_id added: ${plAdded}`);
console.log(`wikidata_qid added: ${qidAdded}`);
console.log(`candidate_ids (unverified) added: ${candAdded}`);
console.log(`R10 records matched: ${matched.size}, unmatched: ${unmatched.length}`);
if (unmatched.length && unmatched.length < 20) {
  console.log('Unmatched IDs:', unmatched);
}
