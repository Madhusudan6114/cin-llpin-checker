interface PaginationProps {
  readonly currentPage: number;
  readonly totalItems: number;
  readonly pageSize: number;
  readonly onPageChange: (nextPage: number) => void;
}

type PageToken = number | 'ellipsis-left' | 'ellipsis-right';

function buildPageTokens(currentPage: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const tokens: PageToken[] = [1];
  const windowStart = Math.max(2, currentPage - 1);
  const windowEnd = Math.min(totalPages - 1, currentPage + 1);

  if (windowStart > 2) {
    tokens.push('ellipsis-left');
  }

  for (let page = windowStart; page <= windowEnd; page += 1) {
    tokens.push(page);
  }

  if (windowEnd < totalPages - 1) {
    tokens.push('ellipsis-right');
  }

  tokens.push(totalPages);
  return tokens;
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
}: PaginationProps) {
  if (totalItems === 0) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const rangeStart = (currentPage - 1) * pageSize + 1;
  const rangeEnd = Math.min(currentPage * pageSize, totalItems);
  const tokens = buildPageTokens(currentPage, totalPages);

  return (
    <nav className="pagination" aria-label="Results pagination">
      <p className="pagination-summary">
        Showing <strong>{rangeStart.toLocaleString('en-IN')}</strong>–
        <strong>{rangeEnd.toLocaleString('en-IN')}</strong> of{' '}
        <strong>{totalItems.toLocaleString('en-IN')}</strong>{' '}
        {totalItems === 1 ? 'result' : 'results'}
      </p>

      {totalPages > 1 && (
        <div className="pagination-controls">
          <button
            type="button"
            className="page-btn"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            Previous
          </button>

          {tokens.map((token) => {
            if (typeof token !== 'number') {
              return (
                <span key={token} className="page-ellipsis" aria-hidden="true">
                  …
                </span>
              );
            }

            const isCurrent = token === currentPage;
            return (
              <button
                key={token}
                type="button"
                className={`page-btn page-num ${isCurrent ? 'is-current' : ''}`}
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => onPageChange(token)}
              >
                {token}
              </button>
            );
          })}

          <button
            type="button"
            className="page-btn"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            Next
          </button>
        </div>
      )}
    </nav>
  );
}
