/**
 * loadNarrativeEntities — loads narrative_entities.json at runtime.
 *
 * Narrative entities are mythological figures, deities, and heroes referenced
 * in relations (e.g. "sacred_to": heracles) but not mapped as GeoJSON features.
 * They extend the relations-editor autocomplete pool so editors can form valid
 * subject/object entries for cultic and named_from predicates.
 *
 * Mirrors the pattern from loadRelations.ts / loadStubs.ts.
 */

export interface NarrativeEntity {
  id: string;
  name: string;
  kind: string;
  period?: string;
  source_ids?: string[];
  notes?: string;
  name_grc?: string;
}

let cached: NarrativeEntity[] | null = null;

export async function loadNarrativeEntities(): Promise<NarrativeEntity[]> {
  if (cached !== null) return cached;

  const response = await fetch("/data/narrative_entities.json");
  if (!response.ok) {
    if (response.status === 404) {
      cached = [];
      return cached;
    }
    throw new Error(`Failed loading narrative_entities.json: ${response.status}`);
  }

  const data = (await response.json()) as NarrativeEntity[];
  cached = Array.isArray(data) ? data : [];
  return cached;
}
