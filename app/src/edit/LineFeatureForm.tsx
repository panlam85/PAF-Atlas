/**
 * LineFeatureForm — form for a newly drawn LineDraft.
 *
 * Layer dropdown filtered to line-friendly layers: defense, infrastructure, hydrology.
 * Kind dropdown filtered to line-compatible kinds per layer.
 * Optional per-vertex status field (ANCHOR / INTERPOLATED / VERIFICATION_PENDING).
 *
 * Same permissive-save / strict-export behaviour as FeatureForm.
 */

import { useState, useEffect, useMemo } from "react";
import { useEditStore } from "./useEditStore";
import type { LineDraft, LineTargetLayer, DraftProperties } from "./useEditStore";
import type { Confidence, EvidenceLevel, SourceRegisterRow } from "../data/types";

// ---- Constants ------------------------------------------------------------

export const LINE_LAYERS: LineTargetLayer[] = ["defense", "infrastructure", "hydrology"];

const KIND_BY_LAYER: Record<LineTargetLayer, string[]> = {
  defense: ["wall", "gate", "fortress"],
  infrastructure: ["road", "aqueduct", "street"],
  hydrology: ["river", "stream", "spring-channel", "aqueduct"]
};

const VERTEX_STATUS_OPTIONS = ["ANCHOR", "INTERPOLATED", "VERIFICATION_PENDING"];
const CONFIDENCE_OPTIONS: Confidence[] = ["high", "medium", "low", "working"];
const EVIDENCE_OPTIONS: EvidenceLevel[] = ["attested", "located", "identified", "conjectural"];
const REGION_OPTIONS = [
  "urban_Athens", "Piraeus", "Mesogeia", "Paralia",
  "Diakria", "Trikomia", "Thriasian_plain", "Oropia", "Laureotike"
];

// ---- Source chip autocomplete (shared with FeatureForm) -------------------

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
              <button
                type="button"
                className="chip-remove"
                onClick={() => onChange(selected.filter((s) => s !== id))}
                aria-label={`Remove source ${id}`}
              >×</button>
            </span>
          );
        })}
      </div>
      <input
        type="text"
        className="source-input"
        placeholder="Search sources…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      {suggestions.length > 0 && (
        <ul className="source-suggestions" role="listbox">
          {suggestions.map((s) => (
            <li key={s.source_id} role="option" aria-selected={false}
              className="source-suggestion-item"
              onMouseDown={(e) => { e.preventDefault(); onChange([...selected, s.source_id]); setQuery(""); }}
            >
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

export default function LineFeatureForm({ draftId, sourcesById, existingFeatureIds = [], onClose }: Props) {
  const drafts = useEditStore((s) => s.pendingDrafts);
  const updateDraft = useEditStore((s) => s.updateDraft);
  const removeDraft = useEditStore((s) => s.removeDraft);

  const draft = drafts.find((d): d is LineDraft => d._draft_id === draftId && d.kind === "add_line");

  const [name, setName] = useState(draft?.properties.name ?? "");
  const [kind, setKind] = useState(draft?.properties.kind ?? "wall");
  const [targetLayer, setTargetLayer] = useState<LineTargetLayer>(draft?.target_layer ?? "defense");
  const [confidence, setConfidence] = useState<Confidence>(draft?.properties.confidence ?? "working");
  const [evidenceLevel, setEvidenceLevel] = useState<EvidenceLevel>(draft?.properties.evidence_level ?? "conjectural");
  const [sourceIds, setSourceIds] = useState<string[]>(draft?.properties.source_ids ?? []);
  const [region, setRegion] = useState(draft?.properties.region ?? "");
  const [partOf, setPartOf] = useState(draft?.properties.part_of ?? "");
  const [notes, setNotes] = useState(draft?.properties.notes ?? "");
  const [vertexStatusStr, setVertexStatusStr] = useState(
    (draft?.properties.vertex_status ?? []).join(", ")
  );

  // Reset kind when layer changes
  useEffect(() => {
    const kinds = KIND_BY_LAYER[targetLayer];
    if (kinds && !kinds.includes(kind)) {
      setKind(kinds[0] ?? "wall");
    }
  }, [targetLayer, kind]);

  useEffect(() => {
    if (draft) {
      setName(draft.properties.name ?? "");
      setKind(draft.properties.kind ?? "wall");
      setTargetLayer(draft.target_layer);
      setConfidence(draft.properties.confidence ?? "working");
      setEvidenceLevel(draft.properties.evidence_level ?? "conjectural");
      setSourceIds(draft.properties.source_ids ?? []);
      setRegion(draft.properties.region ?? "");
      setPartOf(draft.properties.part_of ?? "");
      setNotes(draft.properties.notes ?? "");
      setVertexStatusStr((draft.properties.vertex_status ?? []).join(", "));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftId]);

  function handleSave() {
    if (!draft) return;
    const vertexStatus = vertexStatusStr
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const updatedProps: DraftProperties & { vertex_status?: string[] } = {
      ...draft.properties,
      name,
      kind,
      confidence,
      evidence_level: evidenceLevel,
      source_ids: sourceIds,
      target_layer: targetLayer,
      ...(region ? { region } : {}),
      ...(partOf ? { part_of: partOf } : {}),
      ...(notes ? { notes } : {}),
      ...(vertexStatus.length > 0 ? { vertex_status: vertexStatus } : {})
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

  const kindOptions = KIND_BY_LAYER[targetLayer] ?? [];
  const vertexCount = draft.geometry.coordinates.length;

  return (
    <aside className="feature-form-drawer" aria-label="Line feature form">
      <div className="form-drawer-header">
        <h2>New line feature ({vertexCount} vertices)</h2>
        <button className="panel-close-btn" onClick={onClose} aria-label="Close form">✕</button>
      </div>

      <form className="feature-form" onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
        <div className="form-field">
          <label htmlFor="lff-layer">Layer *</label>
          <select id="lff-layer" value={targetLayer}
            onChange={(e) => setTargetLayer(e.target.value as LineTargetLayer)} required>
            {LINE_LAYERS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="lff-name">Name *</label>
          <input id="lff-name" type="text" value={name}
            onChange={(e) => setName(e.target.value)} required
            placeholder="e.g. Themistoclean Wall — north sector" />
        </div>

        <div className="form-field">
          <label htmlFor="lff-kind">Kind *</label>
          <select id="lff-kind" value={kind}
            onChange={(e) => setKind(e.target.value)} required>
            {kindOptions.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="lff-confidence">Confidence *</label>
          <select id="lff-confidence" value={confidence}
            onChange={(e) => setConfidence(e.target.value as Confidence)} required>
            {CONFIDENCE_OPTIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="lff-evidence">Evidence level *</label>
          <select id="lff-evidence" value={evidenceLevel}
            onChange={(e) => setEvidenceLevel(e.target.value as EvidenceLevel)} required>
            {EVIDENCE_OPTIONS.map((ev) => <option key={ev} value={ev}>{ev}</option>)}
          </select>
        </div>

        <div className="form-field">
          <label>Source IDs</label>
          <SourceSelector selected={sourceIds} sourcesById={sourcesById} onChange={setSourceIds} />
        </div>

        <div className="form-field">
          <label htmlFor="lff-vertex-status">Vertex status (comma-separated)</label>
          <input id="lff-vertex-status" type="text" value={vertexStatusStr}
            onChange={(e) => setVertexStatusStr(e.target.value)}
            placeholder={`e.g. ${VERTEX_STATUS_OPTIONS.join(", ")}`} />
          <small>One value per vertex, or leave blank for uniform status.</small>
        </div>

        <div className="form-field">
          <label htmlFor="lff-region">Region</label>
          <select id="lff-region" value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">— none —</option>
            {REGION_OPTIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="lff-part-of">Part of</label>
          <input id="lff-part-of" type="text" value={partOf}
            onChange={(e) => setPartOf(e.target.value)} list="lff-part-of-list"
            placeholder="feature id" />
          <datalist id="lff-part-of-list">
            {existingFeatureIds.slice(0, 100).map((id) => <option key={id} value={id} />)}
          </datalist>
        </div>

        <div className="form-field">
          <label htmlFor="lff-notes">Notes</label>
          <textarea id="lff-notes" value={notes}
            onChange={(e) => setNotes(e.target.value)} rows={3}
            placeholder="Research notes, uncertainty…" />
        </div>

        <div className="form-actions">
          <button type="submit" className="form-btn form-btn--primary">Save draft</button>
          <button type="button" className="form-btn" onClick={onClose}>Cancel</button>
          <button type="button" className="form-btn form-btn--danger" onClick={handleDiscard}>
            Discard line
          </button>
        </div>
      </form>
    </aside>
  );
}
