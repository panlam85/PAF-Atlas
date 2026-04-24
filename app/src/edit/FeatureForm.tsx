/**
 * FeatureForm — right-side drawer for add-point and edit-properties.
 *
 * For add-point: all fields empty (pre-set to sensible defaults).
 * For edit-properties: pre-populated from the target feature's properties.
 *
 * Permissive save: Ajv errors appear as warnings but never block save.
 * Source IDs: chip-based autocomplete from the in-memory source register.
 */

import { useState, useEffect, useMemo } from "react";
import { useEditStore } from "./useEditStore";
import { validateDraft } from "./validateDraft";
import type { AddPointDraft, DraftProperties, TargetLayer, EditPropertiesDraft } from "./useEditStore";
import type { Confidence, EvidenceLevel } from "../data/types";
import type { SourceRegisterRow } from "../data/types";

// ---- Constants ------------------------------------------------------------

export const TARGET_LAYERS: TargetLayer[] = [
  "settlements",
  "sanctuaries",
  "defense",
  "infrastructure",
  "funerary",
  "hydrology",
  "battlefields",
  "culture"
];

const KIND_OPTIONS = [
  "anchor", "building", "gate", "road", "sanctuary", "wall", "urban_centre",
  "polis", "deme", "temple", "theatre", "odeon", "gymnasium", "palaistra",
  "fortress", "harbour", "cemetery", "mining_district", "mine_shaft",
  "washery", "quarry", "aqueduct", "river", "spring", "horos",
  "boundary_marker", "battlefield", "camera_path", "camera_point",
  "stream", "terrain", "zone", "civic_space"
] as const;

const CONFIDENCE_OPTIONS: Confidence[] = ["high", "medium", "low", "working"];
const EVIDENCE_OPTIONS: EvidenceLevel[] = ["attested", "located", "identified", "conjectural"];
const REGION_OPTIONS = [
  "urban_Athens", "Piraeus", "Mesogeia", "Paralia",
  "Diakria", "Trikomia", "Thriasian_plain", "Oropia", "Laureotike"
];

// ---- Props ----------------------------------------------------------------

type FormMode = "add_point" | "edit_properties";

type FeatureFormProps = {
  mode: FormMode;
  /** For add_point: the draft being edited. For edit_properties: the draft patch. */
  draftId: string;
  /** Available source rows for autocomplete (from App's sourcesById map). */
  sourcesById: Map<string, SourceRegisterRow>;
  /** For edit_properties only: existing feature IDs for "part of" autocomplete. */
  existingFeatureIds?: string[];
  onClose: () => void;
};

// ---- Source chip autocomplete ---------------------------------------------

function SourceSelector({
  selected,
  sourcesById,
  onChange
}: {
  selected: string[];
  sourcesById: Map<string, SourceRegisterRow>;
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

  function add(id: string) {
    onChange([...selected, id]);
    setQuery("");
  }

  function remove(id: string) {
    onChange(selected.filter((s) => s !== id));
  }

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
                onClick={() => remove(id)}
                aria-label={`Remove source ${id}`}
              >
                ×
              </button>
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
        aria-label="Search and add source IDs"
      />
      {suggestions.length > 0 && (
        <ul className="source-suggestions" role="listbox">
          {suggestions.map((s) => (
            <li
              key={s.source_id}
              role="option"
              aria-selected={false}
              className="source-suggestion-item"
              onMouseDown={(e) => {
                e.preventDefault();
                add(s.source_id);
              }}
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

export default function FeatureForm({
  mode,
  draftId,
  sourcesById,
  existingFeatureIds = [],
  onClose
}: FeatureFormProps) {
  const drafts = useEditStore((s) => s.pendingDrafts);
  const updateDraft = useEditStore((s) => s.updateDraft);

  const draft = drafts.find((d) => d._draft_id === draftId);

  // Derive initial field values from draft
  const initialProps = useMemo((): Partial<DraftProperties> => {
    if (!draft) return {};
    if (draft.kind === "add_point") return { ...draft.properties };
    if (draft.kind === "edit_properties") return { ...draft.properties_patch };
    // Other draft kinds are not editable in this form
    return {};
  }, [draft]);

  const [name, setName] = useState(initialProps.name ?? "");
  const [nameGreek, setNameGreek] = useState(initialProps.name_greek ?? "");
  const [kind, setKind] = useState(initialProps.kind ?? "building");
  const [confidence, setConfidence] = useState<Confidence>(initialProps.confidence ?? "working");
  const [evidenceLevel, setEvidenceLevel] = useState<EvidenceLevel>(initialProps.evidence_level ?? "conjectural");
  const [sourceIds, setSourceIds] = useState<string[]>(initialProps.source_ids ?? []);
  const [region, setRegion] = useState(initialProps.region ?? "");
  const [partOf, setPartOf] = useState(initialProps.part_of ?? "");
  const [notes, setNotes] = useState(initialProps.notes ?? "");
  const [targetLayer, setTargetLayer] = useState<TargetLayer>(
    (initialProps.target_layer as TargetLayer) ?? "settlements"
  );
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);

  // Sync form to draft if draftId changes
  useEffect(() => {
    if (!draft) return;
    const p = draft.kind === "add_point"
      ? draft.properties
      : draft.kind === "edit_properties"
        ? draft.properties_patch
        : {};
    setName(p.name ?? "");
    setNameGreek(p.name_greek ?? "");
    setKind(p.kind ?? "building");
    setConfidence((p.confidence ?? "working") as Confidence);
    setEvidenceLevel((p.evidence_level ?? "conjectural") as EvidenceLevel);
    setSourceIds(p.source_ids ?? []);
    setRegion(p.region ?? "");
    setPartOf(p.part_of ?? "");
    setNotes(p.notes ?? "");
    if (draft.kind === "add_point") {
      setTargetLayer(draft.properties.target_layer as TargetLayer);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftId]);

  function buildProperties(): Partial<DraftProperties> {
    return {
      name,
      ...(nameGreek ? { name_greek: nameGreek } : {}),
      kind,
      confidence,
      evidence_level: evidenceLevel,
      source_ids: sourceIds,
      ...(region ? { region } : {}),
      ...(partOf ? { part_of: partOf } : {}),
      ...(notes ? { notes } : {}),
      target_layer: targetLayer
    };
  }

  function handleSave() {
    if (!draft) return;
    const props = buildProperties();

    if (draft.kind === "add_point") {
      // Build updated add-point draft for validation warnings
      const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const updatedId = slugBase
        ? `${slugBase}-${draft._draft_id.slice(0, 6)}`
        : `draft-${draft._draft_id}`;

      const updatedDraft: AddPointDraft = {
        ...draft,
        properties: {
          ...draft.properties,
          ...props,
          id: updatedId,
          name: name,
          kind: kind,
          confidence,
          evidence_level: evidenceLevel,
          source_ids: sourceIds,
          target_layer: targetLayer
        }
      };

      // Permissive save: validate but show warnings only
      const validation = validateDraft(updatedDraft);
      setValidationWarnings(validation.valid ? [] : validation.errors);

      updateDraft(draftId, {
        properties: updatedDraft.properties
      });
    } else {
      // edit_properties draft
      const editDraft = draft as EditPropertiesDraft;
      updateDraft(draftId, {
        properties_patch: { ...editDraft.properties_patch, ...props },
        target_layer: targetLayer
      });
      setValidationWarnings([]);
    }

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

  return (
    <aside className="feature-form-drawer" aria-label="Feature form">
      <div className="form-drawer-header">
        <h2>{mode === "add_point" ? "New point feature" : "Edit properties"}</h2>
        <button className="panel-close-btn" onClick={onClose} aria-label="Close form">✕</button>
      </div>

      {validationWarnings.length > 0 && (
        <div className="form-warnings" role="alert">
          <strong>Schema warnings (saved anyway):</strong>
          <ul>
            {validationWarnings.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </div>
      )}

      <form className="feature-form" onSubmit={(e) => { e.preventDefault(); handleSave(); }}>

        <div className="form-field">
          <label htmlFor="ff-target-layer">Layer *</label>
          <select
            id="ff-target-layer"
            value={targetLayer}
            onChange={(e) => setTargetLayer(e.target.value as TargetLayer)}
            required
          >
            {TARGET_LAYERS.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="ff-name">Name *</label>
          <input
            id="ff-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="e.g. Temple of Hephaistos"
          />
        </div>

        <div className="form-field">
          <label htmlFor="ff-name-greek">Greek name</label>
          <input
            id="ff-name-greek"
            type="text"
            value={nameGreek}
            onChange={(e) => setNameGreek(e.target.value)}
            placeholder="e.g. Ἥφαιστος"
          />
        </div>

        <div className="form-field">
          <label htmlFor="ff-kind">Kind *</label>
          <select
            id="ff-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
            required
          >
            {KIND_OPTIONS.map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="ff-confidence">Confidence *</label>
          <select
            id="ff-confidence"
            value={confidence}
            onChange={(e) => setConfidence(e.target.value as Confidence)}
            required
          >
            {CONFIDENCE_OPTIONS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="ff-evidence">Evidence level *</label>
          <select
            id="ff-evidence"
            value={evidenceLevel}
            onChange={(e) => setEvidenceLevel(e.target.value as EvidenceLevel)}
            required
          >
            {EVIDENCE_OPTIONS.map((ev) => (
              <option key={ev} value={ev}>{ev}</option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label>Source IDs</label>
          <SourceSelector
            selected={sourceIds}
            sourcesById={sourcesById}
            onChange={setSourceIds}
          />
        </div>

        <div className="form-field">
          <label htmlFor="ff-region">Region</label>
          <select
            id="ff-region"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
          >
            <option value="">— none —</option>
            {REGION_OPTIONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="ff-part-of">Part of</label>
          <input
            id="ff-part-of"
            type="text"
            value={partOf}
            onChange={(e) => setPartOf(e.target.value)}
            list="ff-part-of-list"
            placeholder="feature id"
          />
          <datalist id="ff-part-of-list">
            {existingFeatureIds.slice(0, 100).map((id) => (
              <option key={id} value={id} />
            ))}
          </datalist>
        </div>

        <div className="form-field">
          <label htmlFor="ff-notes">Notes</label>
          <textarea
            id="ff-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            placeholder="Research notes, uncertainty, cross-references…"
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="form-btn form-btn--primary">Save draft</button>
          <button type="button" className="form-btn" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </aside>
  );
}
