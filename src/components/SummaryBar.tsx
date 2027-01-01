import type { BatchSummary } from '../domain/types';

interface SummaryBarProps {
  readonly summary: BatchSummary;
}

export function SummaryBar({ summary }: SummaryBarProps) {
  return (
    <section className="summary-strip" aria-label="Validation summary">
      <div className="summary-item">
        <span className="summary-label">Total Checked</span>
        <span className="summary-value">{summary.total.toLocaleString('en-IN')}</span>
      </div>

      <div className="summary-item summary-valid">
        <span className="summary-label">Valid CINs</span>
        <span className="summary-value">{summary.validCin.toLocaleString('en-IN')}</span>
      </div>

      <div className="summary-item summary-valid">
        <span className="summary-label">Valid LLPINs</span>
        <span className="summary-value">{summary.validLlpin.toLocaleString('en-IN')}</span>
      </div>

      <div className="summary-item summary-invalid">
        <span className="summary-label">Invalid</span>
        <span className="summary-value">{summary.invalid.toLocaleString('en-IN')}</span>
      </div>

      <div className="summary-item summary-duplicate">
        <span className="summary-label">Duplicates</span>
        <span className="summary-value">{summary.duplicates.toLocaleString('en-IN')}</span>
      </div>
    </section>
  );
}
