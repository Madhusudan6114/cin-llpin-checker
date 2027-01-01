import type { BatchRowResult } from './types';

/**
 * Leading characters interpreted as formulas by Excel, LibreOffice Calc, and Google Sheets.
 * Also catches leading whitespace followed by a formula trigger character.
 */
const FORMULA_TRIGGER_REGEX = /^[\s]*[=+\-@\t\r]/;

export const CSV_HEADERS: readonly string[] = [
  'Line Number',
  'Raw Input',
  'Normalized Input',
  'Validity',
  'Duplicate',
  'Entity Type',
  'Listing Status',
  'NIC Industry Code',
  'State / RoC Code',
  'State / RoC Name',
  'Incorporation Year',
  'Company Type Code',
  'Company Type',
  'Registration / Sequence Number',
  'LLPIN Series Prefix',
  'Errors',
  'Suggested Format',
];

export function sanitizeCsvCell(value: string): string {
  if (value.length === 0) {
    return '';
  }

  return FORMULA_TRIGGER_REGEX.test(value) ? `'${value}` : value;
}

export function escapeCsvField(value: string): string {
  const safeValue = sanitizeCsvCell(value);
  if (/[",\r\n]/.test(safeValue)) {
    return `"${safeValue.replace(/"/g, '""')}"`;
  }
  return safeValue;
}

function rowToCsvFields(row: BatchRowResult): string[] {
  const duplicateText =
    row.isDuplicate && row.duplicateOfRow !== null
      ? `Yes (Duplicate of Line ${row.duplicateOfRow})`
      : 'No';
  const entityTypeText = row.detectedType === 'UNKNOWN' ? 'Unknown' : row.detectedType;
  const errorText = row.errors.map((err) => err.message).join('; ');
  const suggestionText = row.suggestion ?? '';

  if (row.decoded?.kind === 'CIN') {
    return [
      String(row.rowNumber),
      row.rawInput,
      row.normalizedInput,
      'Valid',
      duplicateText,
      entityTypeText,
      `${row.decoded.listingStatusLabel} (${row.decoded.listingStatusCode})`,
      row.decoded.industryCode,
      row.decoded.stateRocCode,
      row.decoded.stateRocName,
      String(row.decoded.incorporationYear),
      row.decoded.companyTypeCode,
      row.decoded.companyTypeLabel,
      row.decoded.registrationNumber,
      '',
      '',
      '',
    ];
  }

  if (row.decoded?.kind === 'LLPIN') {
    return [
      String(row.rowNumber),
      row.rawInput,
      row.normalizedInput,
      'Valid',
      duplicateText,
      entityTypeText,
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      row.decoded.sequenceNumber,
      row.decoded.seriesPrefix,
      '',
      '',
    ];
  }

  return [
    String(row.rowNumber),
    row.rawInput,
    row.normalizedInput,
    'Invalid',
    duplicateText,
    entityTypeText,
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    errorText,
    suggestionText,
  ];
}

export function buildCsvContent(rows: readonly BatchRowResult[]): string {
  const headerLine = CSV_HEADERS.map(escapeCsvField).join(',');
  const dataLines = rows.map((row) => rowToCsvFields(row).map(escapeCsvField).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}

export function downloadCsv(rows: readonly BatchRowResult[], filename: string): void {
  const csvContent = buildCsvContent(rows);
  // Prepend UTF-8 BOM so Microsoft Excel on Windows displays Unicode characters accurately
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const objectUrl = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(objectUrl);
}
