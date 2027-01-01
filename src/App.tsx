import { useMemo, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { DisclaimerBanner } from './components/DisclaimerBanner';
import { ShieldLockIcon } from './components/Icons';
import { InputPanel } from './components/InputPanel';
import { Pagination } from './components/Pagination';
import { ResultsTable } from './components/ResultsTable';
import { ResultsToolbar } from './components/ResultsToolbar';
import type { ResultFilter } from './components/ResultsToolbar';
import { SummaryBar } from './components/SummaryBar';
import { processBatch } from './domain/batchProcessor';
import { downloadCsv } from './domain/csvExporter';
import { SAMPLE_IDENTIFIERS } from './domain/sampleData';
import type { BatchProcessingResult } from './domain/types';

const PAGE_SIZE = 25;

function getEmptyFilterMessage(filter: ResultFilter): string {
  switch (filter) {
    case 'VALID':
      return 'No valid CIN or LLPIN identifiers were found in this batch.';
    case 'INVALID':
      return 'No invalid identifiers were found — every entry passed format validation.';
    case 'DUPLICATES':
      return 'No duplicate identifiers were detected in this batch.';
    case 'ALL':
    default:
      return 'No identifiers to display.';
  }
}

export function App() {
  const [rawInput, setRawInput] = useState('');
  const [batchResult, setBatchResult] = useState<BatchProcessingResult | null>(null);
  const [hasUncheckedChanges, setHasUncheckedChanges] = useState(false);
  const [activeFilter, setActiveFilter] = useState<ResultFilter>('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  const runValidation = (inputText: string) => {
    if (inputText.trim().length === 0) {
      setBatchResult(null);
      setHasUncheckedChanges(false);
      return;
    }

    const result = processBatch(inputText);
    setBatchResult(result);
    setHasUncheckedChanges(false);
    setActiveFilter('ALL');
    setCurrentPage(1);
  };

  const handleInputChange = (nextValue: string) => {
    setRawInput(nextValue);

    // Clear prior output immediately on edit so stale results cannot be viewed or exported
    if (batchResult !== null) {
      setBatchResult(null);
      setHasUncheckedChanges(nextValue.trim().length > 0);
    } else if (nextValue.trim().length === 0) {
      setHasUncheckedChanges(false);
    }
  };

  const handleCheck = () => {
    runValidation(rawInput);
  };

  const handleLoadSample = () => {
    setRawInput(SAMPLE_IDENTIFIERS);
    runValidation(SAMPLE_IDENTIFIERS);
  };

  const handleClear = () => {
    setRawInput('');
    setBatchResult(null);
    setHasUncheckedChanges(false);
    setActiveFilter('ALL');
    setCurrentPage(1);
  };

  const handleFilterChange = (nextFilter: ResultFilter) => {
    setActiveFilter(nextFilter);
    setCurrentPage(1);
  };

  const filteredRows = useMemo(() => {
    if (!batchResult) {
      return [];
    }

    switch (activeFilter) {
      case 'VALID':
        return batchResult.rows.filter((row) => row.status === 'VALID');
      case 'INVALID':
        return batchResult.rows.filter((row) => row.status === 'INVALID');
      case 'DUPLICATES':
        return batchResult.rows.filter((row) => row.isDuplicate);
      case 'ALL':
      default:
        return batchResult.rows;
    }
  }, [batchResult, activeFilter]);

  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return filteredRows.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredRows, currentPage]);

  const handleExportCsv = () => {
    if (filteredRows.length === 0) {
      return;
    }

    const filterSuffix = activeFilter.toLowerCase();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadCsv(filteredRows, `cin-llpin-validation-${filterSuffix}-${dateStamp}.csv`);
  };

  return (
    <div className="app-shell">
      <AppHeader />

      <main className="container main-content">
        <section className="page-intro">
          <h1>Bulk CIN &amp; LLPIN Validator</h1>
          <p>
            Validate Indian Corporate Identification Numbers (CIN) and LLP Identification Numbers
            (LLPIN) in bulk, decode embedded company metadata, and pinpoint formatting errors before
            regulatory filing or client onboarding.
          </p>
        </section>

        <DisclaimerBanner />

        <InputPanel
          value={rawInput}
          onChange={handleInputChange}
          onCheck={handleCheck}
          onLoadSample={handleLoadSample}
          onClear={handleClear}
          hasUncheckedChanges={hasUncheckedChanges}
        />

        {batchResult !== null && (
          <section className="results-section" aria-label="Validation results">
            <SummaryBar summary={batchResult.summary} />

            <div className="panel results-panel">
              <ResultsToolbar
                activeFilter={activeFilter}
                summary={batchResult.summary}
                filteredCount={filteredRows.length}
                onFilterChange={handleFilterChange}
                onExportCsv={handleExportCsv}
              />

              <ResultsTable
                rows={paginatedRows}
                emptyMessage={getEmptyFilterMessage(activeFilter)}
              />

              <Pagination
                currentPage={currentPage}
                totalItems={filteredRows.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
              />
            </div>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span className="footer-privacy">
            <ShieldLockIcon />
            <span>Client-side only — identifiers never leave your browser.</span>
          </span>
          <span className="footer-meta">
            Deterministic format &amp; code-table validation based on MCA / MoSPI specifications.
          </span>
        </div>
      </footer>
    </div>
  );
}
