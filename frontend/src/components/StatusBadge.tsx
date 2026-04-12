import type { StatusBadgeProps } from "../types";

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={`status-badge status-${status}`}>
      <span aria-hidden="true" className="status-badge-dot" />
      <span>{status}</span>
    </span>
  );
}
