/**
 * PolygonFeatureForm — form for a newly drawn PolygonDraft.
 *
 * Layer dropdown filtered to polygon-friendly layers: terrain, battlefields.
 * Kind dropdown filtered to polygon kinds per layer.
 * Validates min 3 vertices and CCW winding (store handles winding fix at create time).
 */

import { useState, useEffect, useMemo } from "react";
import { useEditStore } from "./useEditStore";
import type { PolygonDraft, PolygonTargetLayer, DraftProperties } from "./useEditStore";
import type { Confidence, EvidenceLevel, SourceRegisterRow } from "../data/types";

// ---- Constants ------------------------------------------------------------

export const POLYGON_LAYERS: PolygonTargetLayer[] = ["terrain", "battlefields"];

const KIND_BY_LAYER: Record<PolygonTargetLayer, string[]> = {
  terrain: ["terrain", "hill", "mountain", "island", "landscape", "zone"],
  battlefields: ["battlefield"]
};

const CONFIDENCE_OPTIONS: Confidence[] = ["high", "medium", "low", "working"];
const EVIDENCE_OPTIONS: EvidenceLevel[] = ["attested", "located", "identified", "conjectural"];
const REGION_OPTIONS = [
  "urban_Athens", "Piraeus", "Mesogeia", "Paralia",
  "Diakria", "Trikomia", "Thriasian_plain", "Oropia", "Laureotike"
];

// ---- Source chip autocomplete (shared) ------------------------------------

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
        (s.source_id.includes(q) || s.source_name.toLowerCase().includes(q) || s.citation.toLowerCase().includes(q)))
      .slice(0, 8);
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
                aria-label={`Remove source ${id}`}>×</button>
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

// ---- Main form ------------------------------------------------------------

type Props = {
  draftId: string;
  sourcesById: globalThis.Map<string, SourceRegisterRow>;
  existingFeatureIds?: string[];
  onClose: () => void;
};

export default function PolygonFeatureForm({ draftId, sourcesById, existingFeatureIds = [], onClose }: Props) {
  const drafts = useEditStore((s) => s.pendingDrafts);
  const updateDraft = useEditStore((s) => s.updateDraft);
  const removeDraft = useEditStore((s) => s.removeDraft);

  const draft = drafts.find((d): d is PolygonDraft => d._draft_id === draftId && d.kind === "add_polygon");

  const [name, setName] = useState(draft?.properties.name ?? "");
  const [kind, setKind] = useState(draft?.properties.kind ?? "terrain");
  const [targetLayer, setTargetLayer] = useState<PolygonTargetLayer>(draft?.target_layer ?? "terrain");
  const [confidence, setConfidence] = useState<Confidence>(draft?.properties.confidence ?? "working");
  const [evidenceLevel, setEvidenceLevel] = useState<EvidenceLevel>(draft?.properties.evidence_level ?? "conjectural");
  const [sourceIds, setSourceIds] = useState<string[]>(draft?.properties.source_ids ?? []);
  const [region, setRegion] = useState(draft?.properties.region ?? "");
  const [partOf, setPartOf] = useState(draft?.properties.part_of ?? "");
  const [notes, setNotes] = useState(draft?.properties.notes ?? "");

  useEffect(() => {
    const kinds = KIND_BY_LAYER[targetLayer];
    if (kinds && !kinds.includes(kind)) {
      setKind(kinds[0] ?? "terrain");
    }
  }, [targetLayer, kind]);

  useEffect(() => {
    if (draft) {
      setName(draft.properties.name ?? "");
      setKind(draft.properties.kind ?? "terrain");
      setTargetLayer(draft.target_layer);
      setConfidence(draft.properties.confidence ?? "working");
      setEvidenceLevel(draft.properties.evidence_level ?? "conjectural");
      setSourceIds(draft.properties.source_ids ?? []);
      setRegion(draft.properties.region ?? "");
      setPartOf(draft.properties.part_of ?? "");
      setNotes(draft.properties.notes ?? "");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftId]);

  function handleSave() {
    if (!draft) return;
    const updatedProps: DraftProperties = {
      ...draft.properties,
      name,
      kind,
      confidence,
      evidence_level: evidenceLevel,
      source_ids: sourceIds,
      target_layer: targetLayer,
      ...(region ? { region } : {}),
      ...(partOf ? { part_of: partOf } : {}),
      ...(notes ? { notes } : {})
    };
    updateDraft(draftId, {
      properties: updatedProps,
      target_layer: targetLayer
    });
    onClose();
  }

  function handleDiscard() {
    removeDraft(draftId);
    onClose();
  }

  if (!draft) {
    return (
      <div className="feature-form-drawer">
        <p>Draft not found.</p>
        <button onClick={onClose}>Close</button>
      </div>
    );
  }

  const ring = draft.geometry.coordinates[0] ?? [];
  const vertexCount = ring.length - 1; // ring is closed
  const kindOptions = KIND_BY_LAYER[targetLayer] ?? [];

  return (
    <aside className="feature-form-drawer" aria-label="Polygon feature form">
      <div className="form-drawer-header">
        <h2>New polygon feature ({vertexCount} vertices)</h2>
        <button className="panel-close-btn" onClick={onClose} aria-label="Close form">✕</button>
      </div>

      {vertexCount < 3 && (
        <div className="form-warnings" role="alert">
          <strong>Polygon requires at least 3 vertices. Discard and redraw.</strong>
        </div>
      )}

      <form className="feature-form" onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
        <div className="form-field">
          <label htmlFor="pff-layer">Layer *</label>
          <select id="pff-layer" value={targetLayer}
            onChange={(e) => setTargetLayer(e.target.value as PolygonTargetLayer)} required>
            {POLYGON_LAYERS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="pff-name">Name *</label>
          <input id="pff-name" type="text" value={name}
            onChange={(e) => setName(e.target.value)} required
            placeholder="e.g. Hymettos terrain zone" />
        </div>

        <div className="form-field">
          <label htmlFor="pff-kind">Kind *</label>
          <select id="pff-kind" value={kind}
            onChange={(e) => setKind(e.target.value)} required>
            {kindOptions.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="pff-confidence">Confidence *</label>
          <select id="pff-confidence" value={confidence}
            onChange={(e) => setConfidence(e.target.value as Confidence)} required>
            {CONFIDENCE_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="pff-evidence">Evidence level *</label>
          <select id="pff-evidence" value={evidenceLevel}
            onChange={(e) => setEvidenceLevel(e.target.value as EvidenceLevel)} required>
            {EVIDENCE_OPTIONS.map((ev) => <option key={ev} value={ev}>{ev}</option>)}
          </select>
        </div>

        <div className="form-field">
          <label>Source IDs</label>
          <SourceSelector selected={sourceIds} sourcesById={sourcesById} onChange={setSourceIds} />
        </div>

        <div className="form-field">
          <label htmlFor="pff-region">Region</label>
          <select id="pff-region" value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">— none —</option>
            {REGION_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="pff-part-of">Part of</label>
          <input id="pff-part-of" type="text" value={partOf}
            onChange={(e) => setPartOf(e.target.value)} list="pff-part-of-list"
            placeholder="feature id" />
          <datalist id="pff-part-of-list">
            {existingFeatureIds.slice(0, 100).map((id) => <option key={id} value={id} />)}
          </datalist>
        </div>

        <div className="form-field">
          <label htmlFor="pff-notes">Notes</label>
          <textarea id="pff-notes" value={notes}
            onChange={(e) => setNotes(e.target.value)} rows={3}
            placeholder="Research notes…" />
        </div>

        <div className="form-actions">
          <button type="submit" className="form-btn form-btn--primary"
            disabled={vertexCount < 3}>Save draft</button>
          <button type="button" className="form-btn" onClick={onClose}>Cancel</button>
          <button type="button" className="form-btn form-btn--danger" onClick={handleDiscard}>
            Discard polygon
          </button>
        </div>
      </form>
    </aside>
  );
}
