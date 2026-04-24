#!/usr/bin/env node
/**
 * apply-r7.mjs — idempotent Pafsa R7 data application
 *
 * Commit 1: Land 116+ new sources into data/source_register.csv
 * Commit 2: Land 30 Greek mainland features into layer files + promote 4 stubs
 *            + rewrite old stub ids in relations.json + cultic_relations.json
 * Commit 3: Pentelikon disambiguation
 *
 * Run: node data/scripts/apply-r7.mjs [commit1|commit2|commit3|all]
 * Default: all
 *
 * Idempotent — running twice produces the same output.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..", "..");

// ─── paths ──────────────────────────────────────────────────────────────────

const sourceRegisterPath = resolve(repoRoot, "data", "source_register.csv");
const r7SourcesCsvPath = resolve(repoRoot, "proposals", "r7", "source_register_r7.csv");
const stubsPath = resolve(repoRoot, "data", "stubs", "stubs.json");
const relationsPath = resolve(repoRoot, "data", "relations", "relations.json");
const culticPath = resolve(repoRoot, "data", "cultic", "cultic_relations.json");

const layerPaths = {
  settlements: resolve(repoRoot, "data", "layers", "settlements.geojson"),
  infrastructure: resolve(repoRoot, "data", "layers", "infrastructure.geojson"),
  sanctuaries: resolve(repoRoot, "data", "layers", "sanctuaries.geojson"),
  defense: resolve(repoRoot, "data", "layers", "defense.geojson"),
  funerary: resolve(repoRoot, "data", "layers", "funerary.geojson"),
  terrain: resolve(repoRoot, "data", "layers", "terrain.geojson"),
  culture: resolve(repoRoot, "data", "layers", "culture.geojson"),
};

// ─── kind → layer dispatch (post-R6 widened) ────────────────────────────────

function kindToLayer(kind) {
  const k = kind.toLowerCase();
  if (["polis", "city", "village", "settlement"].includes(k)) return "settlements";
  if (["harbour", "port", "mining_district", "quarry", "aqueduct", "road", "street"].includes(k)) return "infrastructure";
  if (["sanctuary", "temple", "shrine", "sanctuary_district"].includes(k)) return "sanctuaries";
  if (["fortress", "wall", "gate"].includes(k)) return "defense";
  if (["cemetery", "tomb", "grave", "horos"].includes(k)) return "funerary";
  if (["mountain", "hill", "island", "landscape", "landmark"].includes(k)) return "terrain";
  if (["theatre", "odeon", "gymnasium", "palaistra", "ritual_object"].includes(k)) return "culture";
  return null;
}

// ─── COMMIT 1: land sources ──────────────────────────────────────────────────

function commit1_landSources() {
  console.log("\n=== COMMIT 1: Land R7 sources ===");

  const existingCsv = readFileSync(sourceRegisterPath, "utf8");
  const existingLines = existingCsv.trim().split("\n");
  const header = existingLines[0];
  const existingIds = new Set(existingLines.slice(1).map((l) => l.split(",")[0]));
  const startCount = existingIds.size;

  const r7Csv = readFileSync(r7SourcesCsvPath, "utf8");
  const r7Lines = r7Csv.trim().split("\n");
  // Skip r7 header (first line)

  let added = 0;
  let dupes = 0;
  const newRows = [];

  for (const line of r7Lines.slice(1)) {
    const id = line.split(",")[0];
    if (existingIds.has(id)) {
      console.log(`  SKIP (dupe): ${id}`);
      dupes++;
    } else {
      newRows.push(line);
      existingIds.add(id);
      added++;
    }
  }

  const newCsv = [...existingLines, ...newRows].join("\n") + "\n";
  writeFileSync(sourceRegisterPath, newCsv, "utf8");

  console.log(`  Before: ${startCount} rows`);
  console.log(`  Dupes skipped: ${dupes}`);
  console.log(`  Added: ${added} rows`);
  console.log(`  After: ${existingIds.size} rows`);
}

// ─── COMMIT 2: land 30 features + promote 4 stubs ───────────────────────────

// The 30 features parsed from the R7 catalog
const R7_FEATURES = [
  // Megaris (7)
  {
    feature_id: "megara-polis",
    name: "Megara",
    name_grc: "Μέγαρα",
    kind: "polis",
    lon: 23.3450,
    lat: 37.9970,
    precision_m: 100,
    region: "Megaris",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["paus-periegesis-1-39", "paus-periegesis-1-40", "paus-periegesis-1-41", "paus-periegesis-1-42", "paus-periegesis-1-43", "paus-periegesis-1-44", "thuc-1-103", "thuc-4-66"],
    notes: "Promote R5 stub megara-asty → full feature. Coord anchors the twin acropoleis (Alkathous / Karia); the modern town overlies the ancient centre. Paus. 1.39–1.44 walks the city. Hansen-Nielsen inv. no. 225.",
  },
  {
    feature_id: "pagai-port",
    name: "Pagai",
    name_grc: "Παγαί",
    kind: "harbour",
    lon: 23.1950,
    lat: 38.0630,
    precision_m: 300,
    region: "Megaris",
    period: "Classical",
    confidence: "medium",
    evidence_level: "located",
    source_ids: ["paus-periegesis-1-44", "thuc-1-103", "thuc-4-66", "strabo-8-1-3", "strabo-9-1-4"],
    notes: "Megarid N harbour on Corinthian Gulf (modern Alepochori area). Paus. 1.44.4. R5 stub.",
  },
  {
    feature_id: "aigosthena-fortress",
    name: "Aigosthena",
    name_grc: "Αἰγόσθενα",
    kind: "fortress",
    lon: 23.2260,
    lat: 38.1380,
    precision_m: 100,
    region: "Megaris",
    period: "Hellenistic",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["xen-hellenika-5-4-17", "xen-hellenika-6-4-26", "paus-periegesis-1-44"],
    notes: "Preserved 4th-c. BCE circuit with tower keeps — one of best-surviving Greek fortifications. Xen. Hell. 5.4.17–18 records Spartan retreat through it. R5 stub.",
  },
  {
    feature_id: "nisaia-harbour",
    name: "Nisaia",
    name_grc: "Νίσαια",
    kind: "harbour",
    lon: 23.3780,
    lat: 37.9700,
    precision_m: 250,
    region: "Megaris",
    period: "Classical",
    confidence: "medium",
    evidence_level: "located",
    source_ids: ["thuc-1-103", "thuc-3-51", "thuc-4-66", "thuc-4-69", "paus-periegesis-1-44"],
    notes: "S harbour of Megara, linked to asty by Long Walls (Thuc. 1.103). Silted coastline; precision modest. R5 stub present.",
  },
  {
    feature_id: "tripodiskos-village",
    name: "Tripodiskos",
    name_grc: "Τριποδίσκος",
    kind: "settlement",
    lon: 23.3550,
    lat: 38.0280,
    precision_m: 500,
    region: "Megaris",
    period: "Classical",
    confidence: "low",
    evidence_level: "attested",
    source_ids: ["thuc-4-70", "paus-periegesis-1-43"],
    notes: "Village on Geraneia S flank. Thuc. 4.70: Brasidas encamped here en route to Megara. Location approximate.",
  },
  {
    feature_id: "geraneia-heraion",
    name: "Heraion / Geraneia heights sanctuary",
    name_grc: "Ἱερὸν τῆς Ἥρας",
    kind: "sanctuary",
    lon: 23.2400,
    lat: 38.0800,
    precision_m: 1000,
    region: "Megaris",
    period: "Classical",
    confidence: "low",
    evidence_level: "attested",
    source_ids: ["paus-periegesis-1-44", "strabo-8-6-22", "strabo-9-1-4"],
    notes: "Paus. 1.44.7–10 mentions sanctuaries on Geraneia; not securely located. Place-holder point for the upland sacred landscape; precision deliberately loose.",
  },
  {
    feature_id: "minoa-islet",
    name: "Minoa",
    name_grc: "Μινῴα",
    kind: "island",
    lon: 23.3930,
    lat: 37.9610,
    precision_m: 300,
    region: "Megaris",
    period: "Classical",
    confidence: "medium",
    evidence_level: "located",
    source_ids: ["thuc-3-51", "thuc-4-67", "strabo-9-1-4"],
    notes: "Islet off Nisaia, fortified and taken by Nikias 427 BCE (Thuc. 3.51). Modern Hagios Georgios islet.",
  },
  // Boeotia (10)
  {
    feature_id: "thebes-polis",
    name: "Thebes",
    name_grc: "Θῆβαι",
    kind: "polis",
    lon: 23.3180,
    lat: 38.3240,
    precision_m: 100,
    region: "Boeotia",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["hdt-1-61", "hdt-5-77", "hdt-9-15", "thuc-2-2", "thuc-3-62", "thuc-4-76", "paus-periegesis-9-5", "paus-periegesis-9-6", "paus-periegesis-9-7", "paus-periegesis-9-8", "paus-periegesis-9-9", "paus-periegesis-9-10", "paus-periegesis-9-11", "paus-periegesis-9-12", "paus-periegesis-9-13", "paus-periegesis-9-16", "paus-periegesis-9-17"],
    notes: "Coord on the Kadmeia (ancient citadel; modern centre). Paus. Book 9 passim. Hansen-Nielsen no. 221.",
  },
  {
    feature_id: "plataia-polis",
    name: "Plataia",
    name_grc: "Πλάταια",
    kind: "polis",
    lon: 23.2680,
    lat: 38.2200,
    precision_m: 150,
    region: "Boeotia",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["hdt-6-108", "hdt-9-25", "hdt-9-52", "hdt-9-65", "thuc-2-2", "thuc-2-71", "thuc-3-20", "thuc-3-52", "thuc-3-68", "paus-periegesis-9-1", "paus-periegesis-9-2", "paus-periegesis-9-3", "paus-periegesis-9-4", "diod-11-29", "diod-11-81"],
    notes: "Excavated circuit walls. Persian-wars climax 479 BCE (Hdt. 9). Siege 429–427 (Thuc. 2.71–3.68).",
  },
  {
    feature_id: "tanagra-polis",
    name: "Tanagra",
    name_grc: "Τάναγρα",
    kind: "polis",
    lon: 23.5330,
    lat: 38.3150,
    precision_m: 150,
    region: "Boeotia",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["thuc-1-107", "thuc-3-91", "paus-periegesis-9-20", "paus-periegesis-9-22", "strabo-9-2-10", "diod-11-80"],
    notes: "Promote R5 NE / stub tanagra → full feature. Site Grimada/Gephyra area. Battle of Tanagra 457 BCE (Thuc. 1.107–108).",
  },
  {
    feature_id: "thespiai-polis",
    name: "Thespiai",
    name_grc: "Θεσπιαί",
    kind: "polis",
    lon: 23.1570,
    lat: 38.3000,
    precision_m: 200,
    region: "Boeotia",
    period: "Classical",
    confidence: "high",
    evidence_level: "located",
    source_ids: ["hdt-7-202", "hdt-8-50", "hdt-8-75", "thuc-4-76", "thuc-4-93", "paus-periegesis-9-26", "paus-periegesis-9-27", "strabo-9-2-25"],
    notes: "Near modern Thespies. 700 Thespians at Thermopylai (Hdt. 7.202). Paus. 9.26–27 on Eros cult.",
  },
  {
    feature_id: "chaironeia-polis",
    name: "Chaironeia",
    name_grc: "Χαιρώνεια",
    kind: "polis",
    lon: 22.8470,
    lat: 38.4950,
    precision_m: 150,
    region: "Boeotia",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["thuc-1-113", "thuc-4-76", "paus-periegesis-9-40", "paus-periegesis-9-41", "plut-mor-chaironeia", "diod-16-85"],
    notes: "338 BCE battle (Philip II vs Greek coalition); Lion of Chaironeia funerary monument. Paus. 9.40–41.",
  },
  {
    feature_id: "orchomenos-boeotia",
    name: "Orchomenos (Boeotian)",
    name_grc: "Ὀρχομενός",
    kind: "polis",
    lon: 22.9770,
    lat: 38.5000,
    precision_m: 150,
    region: "Boeotia",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["thuc-1-113", "thuc-3-87", "thuc-4-76", "paus-periegesis-9-34", "paus-periegesis-9-37", "paus-periegesis-9-38", "strabo-9-2-40", "diod-15-57"],
    notes: "Minyan Orchomenos; Mycenaean tholos tomb preserved. Paus. 9.34–38. Region Boeotia — NOT Arkadian Orchomenos.",
  },
  {
    feature_id: "haliartos-polis",
    name: "Haliartos",
    name_grc: "Ἁλίαρτος",
    kind: "polis",
    lon: 23.0770,
    lat: 38.3740,
    precision_m: 300,
    region: "Boeotia",
    period: "Classical",
    confidence: "medium",
    evidence_level: "located",
    source_ids: ["thuc-4-91", "xen-hellenika-3-5-17", "paus-periegesis-9-32", "paus-periegesis-9-33", "strabo-9-2-30"],
    notes: "Lysander killed here 395 BCE (Xen. Hell. 3.5). Paus. 9.32–33.",
  },
  {
    feature_id: "lebadeia-trophonion",
    name: "Lebadeia (Oracle of Trophonios)",
    name_grc: "Λεβάδεια / Τροφωνίου μαντεῖον",
    kind: "sanctuary",
    lon: 22.8800,
    lat: 38.4360,
    precision_m: 150,
    region: "Boeotia",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["hdt-1-46", "hdt-8-134", "paus-periegesis-9-39", "strabo-9-2-38", "plut-mor-gen-socr"],
    notes: "Oracle of Trophonios — Paus. 9.39 describes the descent ritual in detail. Coord on the sanctuary terrace at modern Livadeia.",
  },
  {
    feature_id: "kopai-settlement",
    name: "Kopai",
    name_grc: "Κῶπαι",
    kind: "settlement",
    lon: 23.1980,
    lat: 38.4300,
    precision_m: 500,
    region: "Boeotia",
    period: "Classical",
    confidence: "low",
    evidence_level: "located",
    source_ids: ["thuc-4-93", "paus-periegesis-9-24", "strabo-9-2-18", "strabo-9-2-27"],
    notes: "On N shore of former Lake Kopais (drained 19th c.). Paus. 9.24.1. Coord approximate — marshy/disturbed context.",
  },
  {
    feature_id: "akraiphia-ptoion",
    name: "Akraiphia + Ptoion sanctuary",
    name_grc: "Ἀκραιφία / Πτῶιον",
    kind: "sanctuary_district",
    lon: 23.2400,
    lat: 38.4500,
    precision_m: 500,
    region: "Boeotia",
    period: "Archaic",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["hdt-8-135", "paus-periegesis-9-23", "strabo-9-2-34"],
    notes: "Oracle of Apollo Ptoios (Hdt. 8.135 — Mardonios's envoy consults it). Archaic period peak; continued Classical. Coord covers the town + sanctuary terrace on Mt. Ptoon.",
  },
  // Corinthia (6)
  {
    feature_id: "corinth-polis",
    name: "Corinth",
    name_grc: "Κόρινθος",
    kind: "polis",
    lon: 22.8820,
    lat: 37.9060,
    precision_m: 100,
    region: "Corinthia",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["hdt-5-92", "thuc-1-24", "thuc-1-103", "thuc-2-9", "thuc-2-80", "paus-periegesis-2-1", "paus-periegesis-2-2", "paus-periegesis-2-3", "paus-periegesis-2-4", "paus-periegesis-2-5", "strabo-8-6-20", "strabo-8-6-21", "strabo-8-6-22", "strabo-8-6-23", "diod-11-88"],
    notes: "Promote R5 NE / stub corinth → full feature. Coord on Archaic/Classical agora (temple of Apollo). Note: 146 BCE Roman sack → Julian refoundation 44 BCE; this anchor refers to the Classical polis, not Roman Corinth.",
  },
  {
    feature_id: "isthmia-sanctuary",
    name: "Sanctuary of Poseidon at Isthmia",
    name_grc: "ἱερὸν Ποσειδῶνος",
    kind: "sanctuary",
    lon: 23.0000,
    lat: 37.9180,
    precision_m: 100,
    region: "Corinthia",
    period: "Archaic",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["hdt-5-49", "hdt-7-172", "thuc-5-80", "paus-periegesis-2-1", "paus-periegesis-2-2", "strabo-8-6-22", "pind-isthm"],
    notes: "Archaic temple c. 650 BCE; Isthmian Games. Excavated by ASCSA/UChicago. Paus. 2.1–2.2.",
  },
  {
    feature_id: "lechaion-harbour",
    name: "Lechaion",
    name_grc: "Λέχαιον",
    kind: "harbour",
    lon: 22.8950,
    lat: 37.9350,
    precision_m: 200,
    region: "Corinthia",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["thuc-4-42", "xen-hellenika-4-5", "paus-periegesis-2-2", "strabo-8-6-22"],
    notes: "N harbour of Corinth on Corinthian Gulf; inner basin still visible. Paus. 2.2.3.",
  },
  {
    feature_id: "kenchreai-harbour",
    name: "Kenchreai",
    name_grc: "Κεγχρεαί",
    kind: "harbour",
    lon: 22.9900,
    lat: 37.8870,
    precision_m: 200,
    region: "Corinthia",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["thuc-4-42", "thuc-8-10", "paus-periegesis-2-2", "paus-periegesis-7-6", "strabo-8-6-22"],
    notes: "E harbour of Corinth on Saronic Gulf. Paus. 2.2.3.",
  },
  {
    feature_id: "akrocorinth-acropolis",
    name: "Akrocorinth",
    name_grc: "Ἀκροκόρινθος",
    kind: "hill",
    lon: 22.8720,
    lat: 37.8910,
    precision_m: 100,
    region: "Corinthia",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["thuc-4-42", "xen-hellenika-4-4-4", "paus-periegesis-2-4", "paus-periegesis-2-5", "strabo-8-6-21"],
    notes: "The citadel peak (575 m) above Corinth. Sanctuary of Aphrodite on summit (Paus. 2.5.1).",
  },
  {
    feature_id: "sikyon-polis",
    name: "Sikyon",
    name_grc: "Σικυών",
    kind: "polis",
    lon: 22.7110,
    lat: 37.9840,
    precision_m: 200,
    region: "Corinthia",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["hdt-5-67", "thuc-1-108", "thuc-5-52", "xen-hellenika-7-1", "paus-periegesis-2-5", "paus-periegesis-2-6", "paus-periegesis-2-7", "paus-periegesis-2-8", "paus-periegesis-2-9", "paus-periegesis-2-10", "paus-periegesis-2-11", "strabo-8-6-25"],
    notes: "Classical city on the lower plateau (moved up from coast late 4th c. BCE per Diod.). Coord is the upper-plateau Hellenistic refoundation; Classical coastal site ~22.700/37.976 is secondary. Flagged: period transition relevant.",
  },
  // Euboea (7)
  {
    feature_id: "eretria-polis",
    name: "Eretria",
    name_grc: "Ἐρέτρια",
    kind: "polis",
    lon: 23.7920,
    lat: 38.3990,
    precision_m: 100,
    region: "Euboea",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["hdt-1-61", "hdt-5-99", "hdt-6-100", "hdt-6-101", "thuc-1-15", "thuc-8-95", "paus-periegesis-7-26", "strabo-10-1-10", "diod-12-22"],
    notes: "Excavated by Swiss School; agora + temple of Apollo Daphnephoros located. Lelantine War context (Archaic peak) but major Classical role (490 BCE Persian sack, Hdt. 6.101).",
  },
  {
    feature_id: "chalkis-polis",
    name: "Chalkis",
    name_grc: "Χαλκίς",
    kind: "polis",
    lon: 23.5960,
    lat: 38.4620,
    precision_m: 200,
    region: "Euboea",
    period: "Classical",
    confidence: "high",
    evidence_level: "located",
    source_ids: ["hdt-5-74", "hdt-5-77", "hdt-6-100", "thuc-1-15", "thuc-7-29", "paus-periegesis-9-19", "strabo-10-1-8"],
    notes: "On Euripos strait. Modern city overlies ancient; excavation fragmentary. Paired with Eretria in Lelantine tradition.",
  },
  {
    feature_id: "karystos-polis",
    name: "Karystos",
    name_grc: "Κάρυστος",
    kind: "polis",
    lon: 24.4200,
    lat: 38.0150,
    precision_m: 300,
    region: "Euboea",
    period: "Classical",
    confidence: "high",
    evidence_level: "located",
    source_ids: ["hdt-8-66", "hdt-9-105", "thuc-1-98", "thuc-4-42", "paus-periegesis-1-14", "strabo-10-1-6"],
    notes: "Promote R5 NE / stub carystus → full feature (note id normalization). Karystian marble (cipollino) at Roman Athens. Hdt. 8.66 Persian fleet base.",
  },
  {
    feature_id: "styra-polis",
    name: "Styra",
    name_grc: "Στῦρα",
    kind: "polis",
    lon: 24.2450,
    lat: 38.1680,
    precision_m: 400,
    region: "Euboea",
    period: "Classical",
    confidence: "medium",
    evidence_level: "located",
    source_ids: ["hdt-6-107", "hdt-8-1", "hdt-8-46", "hdt-9-28", "thuc-7-57", "strabo-10-1-6"],
    notes: "S Euboean polis. Hdt. 6.107: horses fodder before Marathon. Position near modern Styra village.",
  },
  {
    feature_id: "amarynthos-sanctuary",
    name: "Sanctuary of Artemis Amarysia",
    name_grc: "ἱερὸν Ἀρτέμιδος Ἀμαρυσίας",
    kind: "sanctuary",
    lon: 23.8960,
    lat: 38.3920,
    precision_m: 100,
    region: "Euboea",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["strabo-10-1-10", "paus-periegesis-1-31", "liv-35-38"],
    notes: "Located 2017 by ESAG at Paleoekklisies (modern Amarynthos). Major Eretrian extra-urban sanctuary ~10 km E of Eretria.",
  },
  {
    feature_id: "aulis-sanctuary",
    name: "Aulis (Sanctuary of Artemis)",
    name_grc: "Αὐλίς",
    kind: "sanctuary",
    lon: 23.6000,
    lat: 38.4050,
    precision_m: 150,
    region: "Boeotia",
    period: "Classical",
    confidence: "high",
    evidence_level: "identified",
    source_ids: ["hdt-6-118", "thuc-3-3", "paus-periegesis-9-19", "strabo-9-2-8"],
    notes: "Excavated sanctuary of Artemis; Iphigenia myth; departure of Agamemnon's fleet (Il. 2). Coord at the Euripos-facing temple site. Note: region=Boeotia (Boeotian shore opposite Chalkis) — listed here because paired with Euboea in narrative.",
  },
  {
    feature_id: "geraistos-sanctuary",
    name: "Geraistos (Sanctuary of Poseidon)",
    name_grc: "Γεραιστός",
    kind: "sanctuary",
    lon: 24.5570,
    lat: 38.0540,
    precision_m: 500,
    region: "Euboea",
    period: "Classical",
    confidence: "medium",
    evidence_level: "attested",
    source_ids: ["hom-od-3-177", "hdt-8-7", "paus-periegesis-2-34", "strabo-10-1-7"],
    notes: "SE cape of Euboea; Poseidon cult. Hdt. 8.7: Persian fleet intended to round here. Precision loose — exact temple location contested.",
  },
];

// Stubs to remove + their id mappings
const STUB_PROMOTIONS = {
  "megara-asty": "megara-polis",
  tanagra: "tanagra-polis",
  corinth: "corinth-polis",
  carystus: "karystos-polis",
};

function buildGeoJSONFeature(feat) {
  const props = {
    id: feat.feature_id,
    name: feat.name,
    kind: feat.kind,
    confidence: feat.confidence,
    evidence_level: feat.evidence_level,
    source_ids: feat.source_ids,
    region: feat.region,
    period: feat.period,
  };
  if (feat.name_grc) props.name_grc = feat.name_grc;
  if (feat.notes) props.notes = feat.notes;

  return {
    type: "Feature",
    geometry: { type: "Point", coordinates: [feat.lon, feat.lat] },
    properties: props,
  };
}

function commit2_landFeatures() {
  console.log("\n=== COMMIT 2: Land 30 features + promote 4 stubs ===");

  // Load all layer files
  const layers = {};
  for (const [name, path] of Object.entries(layerPaths)) {
    layers[name] = JSON.parse(readFileSync(path, "utf8"));
  }

  // Track existing feature IDs across all layers
  const existingIds = new Set();
  for (const layer of Object.values(layers)) {
    for (const feat of layer.features) {
      existingIds.add(feat.properties.id);
    }
  }

  const statsPerLayer = {};
  for (const name of Object.keys(layerPaths)) statsPerLayer[name] = 0;

  let added = 0;
  let skipped = 0;
  const unroutable = [];

  for (const feat of R7_FEATURES) {
    if (existingIds.has(feat.feature_id)) {
      console.log(`  SKIP (exists): ${feat.feature_id}`);
      skipped++;
      continue;
    }

    const layerName = kindToLayer(feat.kind);
    if (!layerName) {
      unroutable.push({ id: feat.feature_id, kind: feat.kind });
      console.warn(`  WARN: no layer for kind=${feat.kind} id=${feat.feature_id}`);
      continue;
    }

    const geoFeat = buildGeoJSONFeature(feat);
    layers[layerName].features.push(geoFeat);
    existingIds.add(feat.feature_id);
    statsPerLayer[layerName]++;
    added++;
  }

  // Write updated layer files
  for (const [name, path] of Object.entries(layerPaths)) {
    writeFileSync(path, JSON.stringify(layers[name], null, 2) + "\n", "utf8");
  }

  console.log(`  Added: ${added} features`);
  console.log(`  Skipped (already exist): ${skipped}`);
  for (const [name, count] of Object.entries(statsPerLayer)) {
    if (count > 0) console.log(`    ${name}: +${count}`);
  }
  if (unroutable.length > 0) {
    console.warn(`  UNROUTABLE: ${JSON.stringify(unroutable)}`);
  }

  // ── Promote 4 stubs ─────────────────────────────────────────────────────────
  console.log("\n  Promoting 4 stubs...");

  const stubs = JSON.parse(readFileSync(stubsPath, "utf8"));
  const startStubCount = stubs.length;
  const filteredStubs = stubs.filter((s) => !Object.keys(STUB_PROMOTIONS).includes(s.id));
  const removedCount = startStubCount - filteredStubs.length;

  if (removedCount > 0) {
    writeFileSync(stubsPath, JSON.stringify(filteredStubs, null, 2) + "\n", "utf8");
    console.log(`  Removed ${removedCount} stubs: ${Object.keys(STUB_PROMOTIONS).join(", ")}`);
  } else {
    console.log("  Stubs already removed (idempotent)");
  }

  // ── Rewrite IDs in relations.json ──────────────────────────────────────────
  console.log("\n  Rewriting stub IDs in relations.json...");

  const relationsRaw = readFileSync(relationsPath, "utf8");
  let relationsText = relationsRaw;

  for (const [oldId, newId] of Object.entries(STUB_PROMOTIONS)) {
    // Replace as FK values (in quoted strings) — careful to match exact strings
    const before = relationsText;
    // Replace in subject_id, object_id values and _unresolved array entries
    relationsText = relationsText.replace(
      new RegExp(`"${oldId}"`, "g"),
      `"${newId}"`
    );
    const changeCount = (before.match(new RegExp(`"${oldId}"`, "g")) || []).length;
    if (changeCount > 0) {
      console.log(`    ${oldId} → ${newId}: replaced ${changeCount} occurrences`);
    }
  }

  // Also handle pipe-compound object_ids like "attica-generally|tanagra"
  // Replace pipe-compound value mentions where tanagra appears
  for (const [oldId, newId] of Object.entries(STUB_PROMOTIONS)) {
    relationsText = relationsText.replace(
      new RegExp(`\\|${oldId}"`, "g"),
      `|${newId}"`
    );
    relationsText = relationsText.replace(
      new RegExp(`"${oldId}\\|`, "g"),
      `"${newId}|`
    );
  }

  writeFileSync(relationsPath, relationsText, "utf8");

  // ── Rewrite IDs in cultic_relations.json ──────────────────────────────────
  console.log("\n  Rewriting stub IDs in cultic_relations.json...");

  const culticRaw = readFileSync(culticPath, "utf8");
  let culticText = culticRaw;

  for (const [oldId, newId] of Object.entries(STUB_PROMOTIONS)) {
    const before = culticText;
    culticText = culticText.replace(
      new RegExp(`"${oldId}"`, "g"),
      `"${newId}"`
    );
    const changeCount = (before.match(new RegExp(`"${oldId}"`, "g")) || []).length;
    if (changeCount > 0) {
      console.log(`    ${oldId} → ${newId}: replaced ${changeCount} occurrences in cultic`);
    }
  }

  writeFileSync(culticPath, culticText, "utf8");

  // Report totals
  const finalStubs = JSON.parse(readFileSync(stubsPath, "utf8"));
  console.log(`\n  Stubs: ${startStubCount} → ${finalStubs.length}`);
}

// ─── COMMIT 3: Pentelikon disambiguation ────────────────────────────────────

const PENTELIKON_MOUNTAIN_STUB = {
  id: "pentelikon-mountain",
  name: "Mount Pentelikon",
  name_grc: "Πεντελικόν",
  kind: "mountain",
  confidence: "high",
  evidence_level: "identified",
  source_ids: ["paus-periegesis-1-32"],
  region: "Attica",
  part_of: null,
  period: "Classical",
  coords: [23.88, 38.095],
  precision_m: 300,
  notes: "Mountain N of Athens, Attic range sourcing Pentelic marble. Paus. 1.32.1 lists it with Parnes and Hymettos as the three great Attic peaks ('Πεντελῆσι'). Summit 1109 m. The quarry feature `pentelikon-quarries` lies on the N slope; this stub refers to the mountain proper, not the quarry zone.",
};

function commit3_pentelikonFix() {
  console.log("\n=== COMMIT 3: Pentelikon disambiguation ===");

  // Part A: Add pentelikon-mountain stub (idempotent)
  const stubs = JSON.parse(readFileSync(stubsPath, "utf8"));
  const alreadyExists = stubs.some((s) => s.id === "pentelikon-mountain");

  if (!alreadyExists) {
    stubs.push(PENTELIKON_MOUNTAIN_STUB);
    writeFileSync(stubsPath, JSON.stringify(stubs, null, 2) + "\n", "utf8");
    console.log("  Added stub: pentelikon-mountain");
  } else {
    console.log("  Stub pentelikon-mountain already exists (idempotent)");
  }

  // Part B: Retarget pentelikon-has-quarries in relations.json
  const relations = JSON.parse(readFileSync(relationsPath, "utf8"));
  let retargeted = false;

  for (const rel of relations) {
    if (rel.id === "pentelikon-has-quarries") {
      const before = JSON.stringify(rel);

      // subject_id should be pentelikon-mountain (the container), object stays pentelikon-quarries
      if (rel.subject_id !== "pentelikon-mountain") {
        rel.subject_id = "pentelikon-mountain";
        retargeted = true;
      }

      // Remove pentelikon from _unresolved if present
      if (rel._unresolved && rel._unresolved.includes("pentelikon")) {
        rel._unresolved = rel._unresolved.filter((u) => u !== "pentelikon");
        if (rel._unresolved.length === 0) delete rel._unresolved;
        retargeted = true;
      }

      if (retargeted) {
        console.log(`  Retargeted: pentelikon-has-quarries subject_id → pentelikon-mountain`);
        console.log(`  Cleared _unresolved['pentelikon']`);
      } else {
        console.log("  pentelikon-has-quarries already retargeted (idempotent)");
      }
      break;
    }
  }

  if (retargeted) {
    writeFileSync(relationsPath, JSON.stringify(relations, null, 2) + "\n", "utf8");
  }

  // Part C: Note about alias
  // The id_aliases_r6.json in proposals/research-ingest/round6/ has
  // "pentelikon" → "pentelikon-quarries". That file is historical — it was already applied
  // by apply-aliases-r6.mjs in R6. The live data now has all references properly resolved.
  // The pentelikon-has-quarries subject_id fix above is the only live artifact to update.
  // No alias file update needed for data/ — the proposals/ file is historical.
  console.log("  Alias note: id_aliases_r6.json is historical (already applied in R6); no data/ alias file to patch.");
}

// ─── main ────────────────────────────────────────────────────────────────────

const mode = process.argv[2] || "all";

if (mode === "commit1" || mode === "all") commit1_landSources();
if (mode === "commit2" || mode === "all") commit2_landFeatures();
if (mode === "commit3" || mode === "all") commit3_pentelikonFix();

console.log("\nDone.");
