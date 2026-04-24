/**
 * DraftsPanel — lists pending drafts with revert buttons.
 * Opened from EditToolbar's "Drafts (N)" badge.
 */

import { useEditStore } from "./useEditStore";
import { validateDraft } from "./validateDraft";
import type { AddPointDraft, EditPropertiesDraft } from "./useEditStore";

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
          {drafts.map((d) =>
            d.kind === "add_point" ? renderAddPoint(d) : renderEditProps(d)
          )}
        </ul>
      )}
    </aside>
  );
}
