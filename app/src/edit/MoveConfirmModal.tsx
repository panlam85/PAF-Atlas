/**
 * MoveConfirmModal — prompts the user for relocation reason when a feature
 * is clicked in move_point mode.
 *
 * On confirm, calls onConfirm(reason) to allow the parent to create the MoveDraft.
 * On cancel, calls onCancel.
 */

import { useState } from "react";

type Props = {
  featureId: string;
  featureName: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
};

export default function MoveConfirmModal({ featureId, featureName, onConfirm, onCancel }: Props) {
  const [reason, setReason] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason.trim()) return;
    onConfirm(reason.trim());
  }

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Move feature">
      <div className="modal-box">
        <h3 className="modal-title">Move feature: {featureName || featureId}</h3>
        <p className="modal-body">
          Drag the magenta marker to the new position after confirming. A dashed line will show
          the proposed displacement from the original location.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="move-reason">Reason for relocation *</label>
            <textarea
              id="move-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              required
              placeholder="e.g. New photogrammetry from Goette Fig. 3 places the Dipylon Gate 12 m west"
              autoFocus
            />
          </div>
          <div className="form-actions">
            <button type="submit" className="form-btn form-btn--primary" disabled={!reason.trim()}>
              Confirm move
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
