import { memo } from "react";
import type { RecipientRowProps } from "../types";

export const RecipientRow = memo(function RecipientRow({
  recipient,
  style
}: RecipientRowProps) {
  return (
    <div className="recipient-row-shell" style={style}>
      <div className="recipient-table-row">
        <div className="recipient-cell">
          <span className="recipient-cell-label">Name</span>
          <span>{recipient.name}</span>
        </div>
        <div className="recipient-cell">
          <span className="recipient-cell-label">Email</span>
          <span>{recipient.email}</span>
        </div>
        <div className="recipient-cell">
          <span className="recipient-cell-label">Status</span>
          <span className={`recipient-status recipient-${recipient.status}`}>{recipient.status}</span>
        </div>
        <div className="recipient-cell">
          <span className="recipient-cell-label">Opened</span>
          <span>{recipient.opened_at ? "Yes" : "No"}</span>
        </div>
      </div>
    </div>
  );
});
