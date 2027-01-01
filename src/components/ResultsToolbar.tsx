import type { BatchSummary } from '../domain/types';
import { DownloadIcon } from './Icons';

export type ResultFilter = 'ALL' | 'VALID' | 'INVALID' | 'DUPLICATES';

interface ResultsToolbarProps {
  readonly activeFilter: ResultFilter;
  readonly summary: BatchSummary;
  readonly filteredCount: number;
  readonly onFilterChange: (filter: ResultFilter) => void;
  readonly onExportCsv: () => void;
}

export function ResultsToolbar({
  activeFilter,
  summary,
  filteredCount,
  onFilterChange,
  onExportCsv,
}: ResultsToolbarProps) {
  const filters: readonly { readonly id: ResultFilter; readonly label: string; readonly count: number }[] = [
    { id: 'ALL', label: 'All', count: summary.total },
    { id: 'VALID', label: 'Valid', count: summary.validTotal },
    { id: 'INVALID', label: 'Invalid', count: summary.invalid },
    { id: 'DUPLICATES', label: 'Duplicates', count: summary.duplicates },
  ];

  return (
    <div className="results-toolbar">
      <div className="filter-group" role="group" aria-label="Filter validation results">
        {filters.map((filter) => {
          const isActive = activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              className={`filter-tab ${isActive ? 'is-active' : ''}`}
              aria-pressed={isActive}
              onClick={() => onFilterChange(filter.id)}
            >
              <span>{filter.label}</span>
              <span className="filter-count">{filter.count.toLocaleString('en-IN')}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={onExportCsv}
        disabled={filteredCount === 0}
      >
        <DownloadIcon />
        <span>
          Export CSV ({filteredCount.toLocaleString('en-IN')})
        </span>
      </button>
    </div>
  );
}
