/**
 * RelationsEditor — form-only mode for proposing new relations.
 *
 * No map interaction. When edit_relations mode is active, this panel shows:
 *  - Subject feature picker (autocomplete against features + stubs + narrative_entities)
 *  - Predicate dropdown (29 canonical predicates from relation.schema.json)
 *  - Optional predicate_detail (maxLength 80)
 *  - Object picker (same autocomplete pool)
 *  - Optional: confidence, source_ids, citation_note, period, geometry_status
 *  - "Save to drafts" button
 *
 * Permissive save; strict validation on export (handled in exportDrafts.ts).
 * Draft relations are displayed in DraftsPanel with "Draft" badge.
 *
 * Autocomplete pool: all feature IDs from loaded layers + stubs + narrative_entities.
 * (narrative_entities are loaded at runtime in App.tsx via loadStubs.)
 */

import { useState, useMemo, useEffect } from "react";
import { nanoid } from "nanoid";
import { useEditStore } from "./useEditStore";
import type { RelationDraft } from "./useEditStore";
import type { AtlasFeature, LayersByKey, SourceRegisterRow } from "../data/types";
import type { Stub } from "../data/loadRelations";
import type { NarrativeEntity } from "../data/loadNarrativeEntities";

// ---- Constants ------------------------------------------------------------

const PREDICATES = [
  "near", "adjacent_to", "between", "inside", "outside", "contains",
  "part_of", "located_in", "north_of", "south_of", "east_of", "west_of",
  "northwest_of", "southeast_of", "above", "below", "opposite_of", "across",
  "passes_through", "runs_along", "starts_at", "leads_to", "route_to",
  "crosses", "parallel_to", "divides", "fed_by", "flows_into", "flows_from"
] as const;

const CULTIC_PREDICATES = new Set(["sacred_to", "dedicated_to", "cult_of", "named_from"]);

const CONFIDENCE_OPTIONS = ["high", "medium", "low", "working"] as const;

const GEOMETRY_STATUS_OPTIONS = [
  "relation_only", "point_anchor", "polygon_needed", "route_corridor",
  "hydrology_line", "gazetteer_point", "island_polygon", "missing",
  "needs_archaeological_crosscheck"
];

// ---- Feature autocomplete -------------------------------------------------

/** Source of the entry — used to show a disambiguating badge in the dropdown. */
type EntrySource = "feature" | "stub" | "narrative";

interface FeatureEntry {
  id: string;
  name: string;
  kind: string;
  source: EntrySource;
}

function FeaturePicker({
  label,
  value,
  entries,
  onChange
}: {
  label: string;
  value: string;
  entries: FeatureEntry[];
  onChange: (id: string) => void;
}) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);

  const suggestions = useMemo(() => {
    if (!query || query.length < 2) return [];
    const q = query.toLowerCase();
    return entries
      .filter((e) => e.id.includes(q) || e.name.toLowerCase().includes(q))
      .slice(0, 10);
  }, [query, entries]);

  function handleSelect(id: string) {
    onChange(id);
    setQuery(id);
    setOpen(false);
  }

  return (
    <div className="feature-picker">
      <label>{label}</label>
      <input
        type="text"
        className="source-input"
        value={query}
        placeholder="Search feature id or name…"
        onChange={(e) => { setQuery(e.target.value); setOpen(true); onChange(e.target.value); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
      />
      {open && suggestions.length > 0 && (
        <ul className="source-suggestions" role="listbox">
          {suggestions.map((s) => (
            <li key={s.id} role="option" aria-selected={false}
              className="source-suggestion-item"
              onMouseDown={(e) => { e.preventDefault(); handleSelect(s.id); }}>
              <span className="suggestion-id">{s.id}</span>
              <span className="suggestion-citation">{s.name} · {s.kind}</span>
              <span className={`entity-kind-badge entity-kind-badge--${s.source}`}>
                {s.source}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---- Source chip selector (inline) ----------------------------------------

function SourceSelector({
  selected,
  sourcesById,
  onChange
}: {
  selected: string[];
  sourcesById: globalThis.Map<string, SourceRegisterRow>;
  onChange: (ids: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const allSources = useMemo(() => Array.from(sourcesById.values()), [sourcesById]);
  const suggestions = useMemo(() => {
    if (!query) return [];
    const q = query.toLowerCase();
    return allSources
      .filter((s) => !selected.includes(s.source_id) &&
        (s.source_id.includes(q) || s.source_name.toLowerCase().includes(q)))
      .slice(0, 6);
  }, [query, allSources, selected]);

  return (
    <div className="source-selector">
      <div className="source-chips">
        {selected.map((id) => {
          const row = sourcesById.get(id);
          return (
            <span key={id} className="source-chip">
              {row ? row.citation : id}
              <button type="button" className="chip-remove"
                onClick={() => onChange(selected.filter((s) => s !== id))}
                aria-label={`Remove ${id}`}>×</button>
            </span>
          );
        })}
      </div>
      <input type="text" className="source-input" placeholder="Search sources…"
        value={query} onChange={(e) => setQuery(e.target.value)} />
      {suggestions.length > 0 && (
        <ul className="source-suggestions" role="listbox">
          {suggestions.map((s) => (
            <li key={s.source_id} role="option" aria-selected={false}
              className="source-suggestion-item"
              onMouseDown={(e) => { e.preventDefault(); onChange([...selected, s.source_id]); setQuery(""); }}>
              <span className="suggestion-id">{s.source_id}</span>
              <span className="suggestion-citation">{s.citation}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---- Main editor ----------------------------------------------------------

type Props = {
  sourcesById: globalThis.Map<string, SourceRegisterRow>;
  layers: LayersByKey | null;
  stubs: Stub[];
  /** Narrative entities (mythic figures, deities) from narrative_entities.json */
  narrativeEntities: NarrativeEntity[];
  selectedFeature: AtlasFeature | null;
};

export default function RelationsEditor({ sourcesById, layers, stubs, narrativeEntities, selectedFeature }: Props) {
  const addRelationDraft = useEditStore((s) => s.addRelationDraft);
  const author = useEditStore((s) => s.author);
  const setMode = useEditStore((s) => s.setMode);

  // Close on Escape key
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const active = document.activeElement as HTMLElement | null;
        if (active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA" || active.tagName === "SELECT")) {
          active.blur();
          return;
        }
        setMode("view");
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [setMode]);

  // Build autocomplete pool from layers + stubs + narrative_entities
  const featureEntries = useMemo((): FeatureEntry[] => {
    const entries: FeatureEntry[] = [];
    const seen = new Set<string>();

    if (layers) {
      const layerKeys = Object.keys(layers) as Array<keyof LayersByKey>;
      for (const key of layerKeys) {
        for (const f of layers[key].features) {
          if (f.properties?.id) {
            const id = String(f.properties.id);
            if (!seen.has(id)) {
              seen.add(id);
              entries.push({
                id,
                name: String(f.properties.name ?? ""),
                kind: String(f.properties.kind ?? ""),
                source: "feature"
              });
            }
          }
        }
      }
    }

    for (const stub of stubs) {
      if (!seen.has(stub.id)) {
        seen.add(stub.id);
        entries.push({ id: stub.id, name: stub.name, kind: stub.kind, source: "stub" });
      }
    }

    for (const entity of narrativeEntities) {
      if (!seen.has(entity.id)) {
        seen.add(entity.id);
        entries.push({ id: entity.id, name: entity.name, kind: entity.kind, source: "narrative" });
      }
    }

    return entries;
  }, [layers, stubs, narrativeEntities]);

  // Form state — default subject to selected feature if any
  const [subjectId, setSubjectId] = useState(selectedFeature?.properties.id ?? "");
  const [predicate, setPredicate] = useState<string>(PREDICATES[0]);
  const [predicateDetail, setPredicateDetail] = useState("");
  const [objectId, setObjectId] = useState("");
  const [confidence, setConfidence] = useState<RelationDraft["relation"]["confidence"]>("working");
  const [sourceIds, setSourceIds] = useState<string[]>([]);
  const [citationNote, setCitationNote] = useState("");
  const [period, setPeriod] = useState("");
  const [geometryStatus, setGeometryStatus] = useState("");
  const [savedCount, setSavedCount] = useState(0);

  // Generate relation ID from subject+predicate+object
  function buildId(): string {
    const base = [subjectId, predicate, objectId]
      .join("-")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60);
    return base || `rel-${nanoid(6)}`;
  }

  function handleSave() {
    const relation: RelationDraft["relation"] = {
      id: buildId(),
      subject_id: subjectId.trim(),
      predicate,
      object_id: objectId.trim(),
      confidence,
      source_ids: sourceIds,
      ...(predicateDetail.trim() ? { predicate_detail: predicateDetail.trim().slice(0, 80) } : {}),
      ...(citationNote.trim() ? { citation_note: citationNote.trim() } : {}),
      ...(period.trim() ? { period: period.trim() } : {}),
      ...(geometryStatus ? { geometry_status: geometryStatus } : {}),
      provenance_phase: "editor-phase4",
      draft_author: author || "unknown"
    };

    addRelationDraft(relation);
    setSavedCount((c) => c + 1);

    // Reset form (keep subject for rapid entry of multiple predicates)
    setPredicateDetail("");
    setObjectId("");
    setSourceIds([]);
    setCitationNote("");
    setPeriod("");
    setGeometryStatus("");
  }

  const isCultic = CULTIC_PREDICATES.has(predicate);
  const canSave = subjectId.trim() && objectId.trim() && predicate;

  return (
    <aside className="feature-form-drawer relations-editor" aria-label="Relations editor">
      <div className="form-drawer-header">
        <h2>🔗 Relations editor</h2>
        <div className="form-drawer-header-actions">
          {savedCount > 0 && (
            <span className="draft-badge">{savedCount} saved to drafts</span>
          )}
          <button
            type="button"
            className="form-drawer-close"
            aria-label="Close relations editor"
            title="Close (Esc)"
            onClick={() => setMode("view")}
          >
            ×
          </button>
        </div>
      </div>

      {isCultic && (
        <div className="form-warnings" role="alert">
          <strong>Note:</strong> Cultic predicates (sacred_to etc.) should go in{" "}
          <code>cultic_relations.json</code>. The ingest script routes them automatically.
        </div>
      )}

      <form className="feature-form" onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
        <FeaturePicker
          label="Subject *"
          value={subjectId}
          entries={featureEntries}
          onChange={setSubjectId}
        />

        <div className="form-field">
          <label htmlFor="re-predicate">Predicate *</label>
          <select id="re-predicate" value={predicate}
            onChange={(e) => setPredicate(e.target.value)} required>
            {PREDICATES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="re-predicate-detail">Predicate detail (max 80 chars)</label>
          <input id="re-predicate-detail" type="text" value={predicateDetail}
            maxLength={80}
            onChange={(e) => setPredicateDetail(e.target.value)}
            placeholder="e.g. 'immediately north of, on same ridge'" />
        </div>

        <FeaturePicker
          label="Object *"
          value={objectId}
          entries={featureEntries}
          onChange={setObjectId}
        />

        <div className="form-field">
          <label htmlFor="re-confidence">Confidence *</label>
          <select id="re-confidence" value={confidence}
            onChange={(e) => setConfidence(e.target.value as RelationDraft["relation"]["confidence"])} required>
            {CONFIDENCE_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="form-field">
          <label>Source IDs</label>
          <SourceSelector selected={sourceIds} sourcesById={sourcesById} onChange={setSourceIds} />
        </div>

        <div className="form-field">
          <label htmlFor="re-citation-note">Citation note</label>
          <textarea id="re-citation-note" value={citationNote}
            onChange={(e) => setCitationNote(e.target.value)} rows={2}
            placeholder="Page reference, passage note…" />
        </div>

        <div className="form-field">
          <label htmlFor="re-period">Period</label>
          <input id="re-period" type="text" value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder="Classical, Archaic, mythic…" />
        </div>

        <div className="form-field">
          <label htmlFor="re-geometry-status">Geometry status</label>
          <select id="re-geometry-status" value={geometryStatus}
            onChange={(e) => setGeometryStatus(e.target.value)}>
            <option value="">— none —</option>
            {GEOMETRY_STATUS_OPTIONS.map((gs) => <option key={gs} value={gs}>{gs}</option>)}
          </select>
        </div>

        <div className="form-actions">
          <button type="submit" className="form-btn form-btn--primary" disabled={!canSave}>
            Save to drafts
          </button>
        </div>
      </form>
    </aside>
  );
}
