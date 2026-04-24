export interface Relation {
  id: string;
  subject_id: string;
  predicate: string;
  predicate_detail?: string;
  object_id: string;
  confidence: "high" | "medium" | "low" | "working";
  source_ids: string[];
  citation_note?: string;
  period?: string;
  provenance_phase?: string | string[];
  geometry_status?: string;
  [key: string]: unknown;
}

export interface Stub {
  id: string;
  name: string;
  kind: string;
  confidence: "high" | "medium" | "low" | "working";
  evidence_level?: string;
  source_ids: string[];
  region?: string;
  part_of?: string | null;
  period?: string;
  notes?: string;
}

let cachedRelations: Relation[] | null = null;
let cachedStubs: Stub[] | null = null;

export async function loadRelations(): Promise<Relation[]> {
  if (cachedRelations !== null) return cachedRelations;

  const response = await fetch("/data/relations.json");
  if (!response.ok) {
    if (response.status === 404) {
      cachedRelations = [];
      return cachedRelations;
    }
    throw new Error(`Failed loading relations.json: ${response.status}`);
  }

  const data = (await response.json()) as Relation[];
  cachedRelations = Array.isArray(data) ? data : [];
  return cachedRelations;
}

export async function loadStubs(): Promise<Stub[]> {
  if (cachedStubs !== null) return cachedStubs;

  const response = await fetch("/data/stubs.json");
  if (!response.ok) {
    if (response.status === 404) {
      cachedStubs = [];
      return cachedStubs;
    }
    throw new Error(`Failed loading stubs.json: ${response.status}`);
  }

  const data = (await response.json()) as Stub[];
  cachedStubs = Array.isArray(data) ? data : [];
  return cachedStubs;
}

/** Get all relations where featureId appears as subject_id or object_id. */
export function getRelationsForFeature(relations: Relation[], featureId: string): Relation[] {
  return relations.filter((rel) => {
    if (rel.subject_id === featureId) return true;
    // Handle pipe-syntax objects
    const objects = rel.object_id.includes("|") ? rel.object_id.split("|") : [rel.object_id];
    return objects.includes(featureId);
  });
}
