/**
 * DeleteConfirmModal — confirms a soft-delete proposal.
 *
 * This is NOT destructive. Confirming creates a propose_delete draft
 * that marks the feature with proposed_delete: true in the ingest step.
 * A human reviewer decides whether to actually remove it.
 */

import { useState } from "react";

type Props = {
  featureId: string;
  featureName: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
};

export default function DeleteConfirmModal({ featureId, featureName, onConfirm, onCancel }: Props) {
  const [reason, setReason] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onConfirm(reason.trim());
  }

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Propose deletion">
      <div className="modal-box">
        <h3 className="modal-title">Propose deletion of: {featureName || featureId}</h3>
        <p className="modal-body">
          This is a soft flag, NOT a deletion. The feature will be marked{" "}
          <code>proposed_delete: true</code> for human review. It will still appear on the map
          with a hatched overlay until a reviewer removes it.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="delete-reason">Reason (optional)</label>
            <textarea
              id="delete-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="e.g. Duplicate of gate-sacred-gate — confirmed same location by Travlos Pl. 102"
              autoFocus
            />
          </div>
          <div className="form-actions">
            <button type="submit" className="form-btn form-btn--danger">
              Propose deletion
            </button>
            <button type="button" className="form-btn" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
