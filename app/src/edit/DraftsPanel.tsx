/**
 * DraftsPanel — lists pending drafts with revert buttons.
 * Opened from EditToolbar's "Drafts (N)" badge.
 */

import { useEditStore } from "./useEditStore";
import { validateDraft } from "./validateDraft";
import type {
  AddPointDraft,
  EditPropertiesDraft,
  MoveDraft,
  DeleteProposalDraft,
  LineDraft,
  PolygonDraft,
  RelationDraft,
  EditGeometryDraft
} from "./useEditStore";

type Props = { onClose: () => void };

export default function DraftsPanel({ onClose }: Props) {
  const drafts = useEditStore((s) => s.pendingDrafts);
  const removeDraft = useEditStore((s) => s.removeDraft);
  const setSelectedDraftId = useEditStore((s) => s.setSelectedDraftId);

  function renderAddPoint(d: AddPointDraft) {
    const validation = validateDraft(d);
    const label = d.properties.name || `(unnamed — ${d._draft_id.slice(0, 6)})`;
    return (
      <li key={d._draft_id} className="draft-item draft-item--add">
        <div className="draft-item-header">
          <span className="draft-item-kind">+ point</span>
          <span className="draft-item-label">{label}</span>
          <span className="draft-item-layer">{d.properties.target_layer}</span>
        </div>
        {!validation.valid && (
          <ul className="draft-item-errors">
            {validation.errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        )}
        <div className="draft-item-actions">
          <button
            className="draft-btn"
            onClick={() => {
              setSelectedDraftId(d._draft_id);
              onClose();
            }}
          >
            Edit
          </button>
          <button
            className="draft-btn draft-btn--danger"
            onClick={() => removeDraft(d._draft_id)}
          >
            Revert
          </button>
        </div>
      </li>
    );
  }

  function renderEditProps(d: EditPropertiesDraft) {
    return (
      <li key={d._draft_id} className="draft-item draft-item--edit">
        <div className="draft-item-header">
          <span className="draft-item-kind">~ edit</span>
          <span className="draft-item-label">{d.target_feature_id}</span>
          <span className="draft-item-layer">{d.target_layer}</span>
        </div>
        <div className="draft-item-actions">
          <button
            className="draft-btn draft-btn--danger"
            onClick={() => removeDraft(d._draft_id)}
          >
            Revert
          </button>
        </div>
      </li>
    );
  }

  function renderMove(d: MoveDraft) {
    const [oLng, oLat] = d.original_lnglat;
    const [nLng, nLat] = d.new_lnglat;
    return (
      <li key={d._draft_id} className="draft-item draft-item--move">
        <div className="draft-item-header">
          <span className="draft-item-kind">✥ move</span>
          <span className="draft-item-label">{d.target_feature_id}</span>
        </div>
        <div className="draft-item-meta">
          <span>
            [{oLng.toFixed(4)}, {oLat.toFixed(4)}] → [{nLng.toFixed(4)}, {nLat.toFixed(4)}]
          </span>
          {d.reason && <span className="draft-item-reason">"{d.reason}"</span>}
        </div>
        <div className="draft-item-actions">
          <button
            className="draft-btn draft-btn--danger"
            onClick={() => removeDraft(d._draft_id)}
          >
            Revert
          </button>
        </div>
      </li>
    );
  }

  function renderDelete(d: DeleteProposalDraft) {
    return (
      <li key={d._draft_id} className="draft-item draft-item--delete">
        <div className="draft-item-header">
          <span className="draft-item-kind">propose-delete</span>
          <span className="draft-item-label" style={{ textDecoration: "line-through", opacity: 0.7 }}>
            {d.target_feature_id}
          </span>
          <span className="draft-item-layer">{d.target_layer}</span>
        </div>
        {d.reason && (
          <div className="draft-item-meta">
            <span className="draft-item-reason">Reason: "{d.reason}"</span>
          </div>
        )}
        <div className="draft-item-actions">
          <button
            className="draft-btn draft-btn--danger"
            onClick={() => removeDraft(d._draft_id)}
          >
            Revert
          </button>
        </div>
      </li>
    );
  }

  function renderLine(d: LineDraft) {
    const label = d.properties.name || `(unnamed — ${d._draft_id.slice(0, 6)})`;
    return (
      <li key={d._draft_id} className="draft-item draft-item--line">
        <div className="draft-item-header">
          <span className="draft-item-kind">⟋ line</span>
          <span className="draft-item-label">{label}</span>
          <span className="draft-item-layer">{d.target_layer}</span>
        </div>
        <div className="draft-item-meta">
          {d.geometry.coordinates.length} vertices
        </div>
        <div className="draft-item-actions">
          <button
            className="draft-btn"
            onClick={() => {
              setSelectedDraftId(d._draft_id);
              onClose();
            }}
          >
            Edit
          </button>
          <button
            className="draft-btn draft-btn--danger"
            onClick={() => removeDraft(d._draft_id)}
          >
            Revert
          </button>
        </div>
      </li>
    );
  }

  function renderPolygon(d: PolygonDraft) {
    const label = d.properties.name || `(unnamed — ${d._draft_id.slice(0, 6)})`;
    const ring = d.geometry.coordinates[0] ?? [];
    return (
      <li key={d._draft_id} className="draft-item draft-item--polygon">
        <div className="draft-item-header">
          <span className="draft-item-kind">⬟ polygon</span>
          <span className="draft-item-label">{label}</span>
          <span className="draft-item-layer">{d.target_layer}</span>
        </div>
        <div className="draft-item-meta">
          {ring.length - 1} vertices
        </div>
        <div className="draft-item-actions">
          <button
            className="draft-btn"
            onClick={() => {
              setSelectedDraftId(d._draft_id);
              onClose();
            }}
          >
            Edit
          </button>
          <button
            className="draft-btn draft-btn--danger"
            onClick={() => removeDraft(d._draft_id)}
          >
            Revert
          </button>
        </div>
      </li>
    );
  }

  function renderRelation(d: RelationDraft) {
    const r = d.relation;
    return (
      <li key={d._draft_id} className="draft-item draft-item--relation">
        <div className="draft-item-header">
          <span className="draft-item-kind">🔗 relation</span>
          <span className="draft-item-label">
            {r.subject_id} {r.predicate} {r.object_id}
          </span>
        </div>
        <div className="draft-item-meta">
          <span className="draft-badge">Draft</span>
          {r.predicate_detail && <span> · {r.predicate_detail}</span>}
        </div>
        <div className="draft-item-actions">
          <button
            className="draft-btn draft-btn--danger"
            onClick={() => removeDraft(d._draft_id)}
          >
            Revert
          </button>
        </div>
      </li>
    );
  }

  function renderEditGeometry(d: EditGeometryDraft) {
    return (
      <li key={d._draft_id} className="draft-item draft-item--edit-geom">
        <div className="draft-item-header">
          <span className="draft-item-kind">✎ edit geom</span>
          <span className="draft-item-label">{d.target_feature_id}</span>
          <span className="draft-item-layer">{d.target_layer}</span>
        </div>
        <div className="draft-item-meta">
          <span>{d.edits.length} vertex edit{d.edits.length !== 1 ? "s" : ""}</span>
          <span style={{ marginLeft: 8, fontSize: "0.8em", opacity: 0.7 }}>
            {d.edits.map((e) => e.kind).join(", ")}
          </span>
        </div>
        <div className="draft-item-actions">
          <button
            className="draft-btn draft-btn--danger"
            onClick={() => removeDraft(d._draft_id)}
          >
            Revert all
          </button>
        </div>
      </li>
    );
  }

  return (
    <aside className="drafts-panel" aria-label="Pending drafts">
      <div className="drafts-panel-header">
        <h2>Pending Drafts ({drafts.length})</h2>
        <button className="panel-close-btn" onClick={onClose} aria-label="Close drafts panel">
          ✕
        </button>
      </div>
      {drafts.length === 0 ? (
        <p className="drafts-empty">No pending drafts.</p>
      ) : (
        <ul className="drafts-list">
          {drafts.map((d) => {
            switch (d.kind) {
              case "add_point": return renderAddPoint(d);
              case "edit_properties": return renderEditProps(d);
              case "move_point": return renderMove(d);
              case "propose_delete": return renderDelete(d);
              case "add_line": return renderLine(d);
              case "add_polygon": return renderPolygon(d);
              case "add_relation": return renderRelation(d);
              case "edit_geometry": return renderEditGeometry(d);
            }
          })}
        </ul>
      )}
    </aside>
  );
}
