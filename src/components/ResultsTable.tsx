import type { BatchRowResult } from '../domain/types';
import { CheckCircleIcon, DuplicateIcon, XCircleIcon } from './Icons';

interface ResultsTableProps {
  readonly rows: readonly BatchRowResult[];
  readonly emptyMessage: string;
}

function getEntityTypeLabel(row: BatchRowResult): string {
  if (row.detectedType === 'UNKNOWN') {
    return 'Unknown';
  }
  return row.detectedType;
}

function renderStatusBadge(row: BatchRowResult) {
  if (row.status === 'VALID') {
    return (
      <span className="status-badge status-valid">
        <CheckCircleIcon />
        <span>Valid</span>
      </span>
    );
  }

  return (
    <span className="status-badge status-invalid">
      <XCircleIcon />
      <span>Invalid</span>
    </span>
  );
}

function renderIdentifierCell(row: BatchRowResult) {
  const wasTrimmedOrCased = row.rawInput !== row.normalizedInput;

  return (
    <div className="identifier-cell">
      <code className="identifier-code">{row.normalizedInput}</code>

      {row.isDuplicate && row.duplicateOfRow !== null && (
        <span className="duplicate-badge">
          <DuplicateIcon />
          <span>Duplicate of line {row.duplicateOfRow}</span>
        </span>
      )}

      {row.decoded?.kind === 'CIN' && (
        <span className="identifier-meta">
          NIC {row.decoded.industryCode} · Reg {row.decoded.registrationNumber}
        </span>
      )}

      {row.decoded?.kind === 'LLPIN' && (
        <span className="identifier-meta">
          Prefix {row.decoded.seriesPrefix} · Seq {row.decoded.sequenceNumber}
        </span>
      )}

      {wasTrimmedOrCased && (
        <span className="identifier-raw">Raw: “{row.rawInput}”</span>
      )}
    </div>
  );
}

function renderErrorsAndSuggestion(row: BatchRowResult) {
  return (
    <div className="error-details">
      <ul className="error-list">
        {row.errors.map((error, index) => (
          <li key={`${error.segment}-${index}`}>{error.message}</li>
        ))}
      </ul>
      {row.suggestion !== null && (
        <p className="suggestion-line">
          Suggested format: <code className="suggestion-code">{row.suggestion}</code>
        </p>
      )}
    </div>
  );
}

export function ResultsTable({ rows, emptyMessage }: ResultsTableProps) {
  if (rows.length === 0) {
    return (
      <div className="empty-results" role="status">
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <>
      {/* Desktop & Wide Tablet Table */}
      <div className="table-wrapper">
        <table className="results-table">
          <thead>
            <tr>
              <th scope="col" className="col-line">
                Line
              </th>
              <th scope="col" className="col-identifier">
                Identifier
              </th>
              <th scope="col" className="col-validity">
                Validity
              </th>
              <th scope="col" className="col-entity">
                Entity Type
              </th>
              <th scope="col" className="col-listing">
                Listing Status
              </th>
              <th scope="col" className="col-state">
                State / RoC
              </th>
              <th scope="col" className="col-year">
                Year
              </th>
              <th scope="col" className="col-company-type">
                Company Type
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.rowNumber} className={row.status === 'INVALID' ? 'row-invalid' : ''}>
                <td className="cell-line">{row.rowNumber}</td>
                <td>{renderIdentifierCell(row)}</td>
                <td>{renderStatusBadge(row)}</td>
                <td>
                  <span className={`entity-badge entity-${row.detectedType.toLowerCase()}`}>
                    {getEntityTypeLabel(row)}
                  </span>
                </td>

                {row.decoded?.kind === 'CIN' && (
                  <>
                    <td>
                      <span className="listing-text">
                        {row.decoded.listingStatusLabel}{' '}
                        <span className="code-muted">({row.decoded.listingStatusCode})</span>
                      </span>
                    </td>
                    <td>
                      <span className="state-text">
                        {row.decoded.stateRocName}{' '}
                        <span className="code-muted">({row.decoded.stateRocCode})</span>
                      </span>
                    </td>
                    <td className="cell-year">{row.decoded.incorporationYear}</td>
                    <td>
                      <span className="company-type-text">
                        <strong className="code-inline">{row.decoded.companyTypeCode}</strong> —{' '}
                        {row.decoded.companyTypeLabel}
                      </span>
                    </td>
                  </>
                )}

                {row.decoded?.kind === 'LLPIN' && (
                  <td colSpan={4} className="cell-llpin-note">
                    {row.decoded.metadataNote}
                  </td>
                )}

                {row.status === 'INVALID' && (
                  <td colSpan={4} className="cell-errors">
                    {renderErrorsAndSuggestion(row)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile & Narrow Tablet Card Layout (No Horizontal Scrolling) */}
      <div className="mobile-results" aria-label="Validation results">
        {rows.map((row) => (
          <article
            key={row.rowNumber}
            className={`result-card ${row.status === 'INVALID' ? 'result-card-invalid' : ''}`}
          >
            <div className="result-card-top">
              <span className="result-card-line">Line {row.rowNumber}</span>
              <div className="result-card-badges">
                <span className={`entity-badge entity-${row.detectedType.toLowerCase()}`}>
                  {getEntityTypeLabel(row)}
                </span>
                {renderStatusBadge(row)}
              </div>
            </div>

            <div className="result-card-id">{renderIdentifierCell(row)}</div>

            {row.decoded?.kind === 'CIN' && (
              <dl className="result-card-grid">
                <div>
                  <dt>Listing Status</dt>
                  <dd>
                    {row.decoded.listingStatusLabel} ({row.decoded.listingStatusCode})
                  </dd>
                </div>
                <div>
                  <dt>Incorporation Year</dt>
                  <dd>{row.decoded.incorporationYear}</dd>
                </div>
                <div>
                  <dt>State / RoC</dt>
                  <dd>
                    {row.decoded.stateRocName} ({row.decoded.stateRocCode})
                  </dd>
                </div>
                <div>
                  <dt>Company Type</dt>
                  <dd>
                    {row.decoded.companyTypeCode} — {row.decoded.companyTypeLabel}
                  </dd>
                </div>
              </dl>
            )}

            {row.decoded?.kind === 'LLPIN' && (
              <p className="result-card-note">{row.decoded.metadataNote}</p>
            )}

            {row.status === 'INVALID' && renderErrorsAndSuggestion(row)}
          </article>
        ))}
      </div>
    </>
  );
}
