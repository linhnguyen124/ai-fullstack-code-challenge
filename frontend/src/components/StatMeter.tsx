import type { StatMeterProps } from "../types";

export function StatMeter({ label, value, helper, tone = "blue" }: StatMeterProps) {
  return (
    <div className="stat-card">
      <div className="stat-header">
        <span>{label}</span>
        <strong>{value}%</strong>
      </div>
      <div className="meter-track">
        <div className={`meter-fill ${tone}`} style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
      <p className="stat-helper">{helper}</p>
    </div>
  );
}
