import { describe, expect, it } from 'vitest';
import { processBatch } from '../domain/batchProcessor';
import { DEFAULT_VALIDATION_CONFIG } from '../domain/constants';
import { buildCsvContent, CSV_HEADERS, escapeCsvField, sanitizeCsvCell } from '../domain/csvExporter';
import type { ValidationConfig } from '../domain/types';

const TEST_CONFIG: ValidationConfig = {
  ...DEFAULT_VALIDATION_CONFIG,
  maxIncorporationYear: 2027,
};

describe('sanitizeCsvCell & escapeCsvField', () => {
  it('neutralizes spreadsheet formula injection prefixes including leading whitespace variants', () => {
    expect(sanitizeCsvCell('=CMD|\' /C calc\'!A0')).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeCsvCell('+1+1')).toBe("'+1+1");
    expect(sanitizeCsvCell('-2+3')).toBe("'-2+3");
    expect(sanitizeCsvCell('@SUM(A1:A5)')).toBe("'@SUM(A1:A5)");
    expect(sanitizeCsvCell('\t=1+1')).toBe("'\t=1+1");
    expect(sanitizeCsvCell('  =HYPERLINK("http://example.com")')).toBe(
      '\'  =HYPERLINK("http://example.com")',
    );
  });

  it('leaves normal values and empty strings unchanged', () => {
    expect(sanitizeCsvCell('')).toBe('');
    expect(sanitizeCsvCell('AAA-1234')).toBe('AAA-1234');
    expect(sanitizeCsvCell('L17110MH1973PLC019786')).toBe('L17110MH1973PLC019786');
  });

  it('escapes commas, double quotes, and newlines per RFC 4180', () => {
    expect(escapeCsvField('Uttar Pradesh (RoC UP-II, Noida)')).toBe(
      '"Uttar Pradesh (RoC UP-II, Noida)"',
    );
    expect(escapeCsvField('Position 1 ("X") must be "L" or "U".')).toBe(
      '"Position 1 (""X"") must be ""L"" or ""U""."',
    );
    expect(escapeCsvField('Line 1\nLine 2')).toBe('"Line 1\nLine 2"');
  });
});

describe('buildCsvContent', () => {
  it('exports valid CIN, valid LLPIN, duplicates, and invalid rows with formula protection', () => {
    const input = [
      'L17110MH1973PLC019786',
      'u01110uw2026flc000042',
      'AAA-0001',
      'aaa-0001',
      'AAA1234',
      '=1+1',
    ].join('\n');

    const { rows } = processBatch(input, TEST_CONFIG);
    const csv = buildCsvContent(rows);
    const lines = csv.split('\r\n');

    expect(lines).toHaveLength(7);
    expect(lines[0]).toBe(CSV_HEADERS.join(','));

    // Row 1: Listed CIN preserves leading zeros
    expect(lines[1]).toContain('1,L17110MH1973PLC019786,L17110MH1973PLC019786,Valid,No,CIN');
    expect(lines[1]).toContain('Listed (L),17110,MH,Maharashtra,1973,PLC');
    expect(lines[1]).toContain(',019786,');

    // Row 2: Comma in RoC name is RFC 4180 quoted and leading zeros preserved
    expect(lines[2]).toContain('"Uttar Pradesh (RoC Uttar Pradesh-II, Noida)"');
    expect(lines[2]).toContain(',01110,');
    expect(lines[2]).toContain(',000042,');

    // Row 4: Duplicate LLPIN references original line number
    expect(lines[4]).toContain('Yes (Duplicate of Line 3)');
    expect(lines[4]).toContain(',0001,AAA,');

    // Row 5: Invalid LLPIN includes error message and suggestion
    expect(lines[5]).toContain('Invalid,No,LLPIN');
    expect(lines[5]).toContain('Missing hyphen');
    expect(lines[5]).toContain(',AAA-1234');

    // Row 6: Formula-like raw input is neutralized with leading apostrophe
    expect(lines[6]).toContain("6,'=1+1,'=1+1,Invalid");
  });

  it('supports exporting a filtered subset of rows', () => {
    const { rows } = processBatch('L17110MH1973PLC019786\nAAA-1234\nAAA-', TEST_CONFIG);
    const invalidOnly = rows.filter((row) => row.status === 'INVALID');
    const lines = buildCsvContent(invalidOnly).split('\r\n');

    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain('3,AAA-,AAA-,Invalid');
  });
});
