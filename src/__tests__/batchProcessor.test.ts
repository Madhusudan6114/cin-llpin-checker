import { describe, expect, it, vi } from 'vitest';
import { processBatch } from '../domain/batchProcessor.js';
import { DEFAULT_VALIDATION_CONFIG } from '../domain/constants';
import type { ValidationConfig } from '../domain/types';

const TEST_CONFIG: ValidationConfig = {
  ...DEFAULT_VALIDATION_CONFIG,
  maxIncorporationYear: 2027,
};

describe('processBatch', () => {
  it('returns empty rows and zeroed summary for empty or whitespace-only input', () => {
    const result = processBatch('   \n\r\n   ', TEST_CONFIG);

    expect(result.rows).toEqual([]);
    expect(result.summary).toEqual({
      total: 0,
      validTotal: 0,
      validCin: 0,
      validLlpin: 0,
      invalid: 0,
      duplicates: 0,
    });
  });

    it('routes "AAA-" and "AAA-1234567" to LLPIN validation with sequence-specific errors', () => {
    const { rows } = processBatch('AAA-\nAAA-1234567', TEST_CONFIG);

    expect(rows[0].status).toBe('INVALID');
    expect(rows[0].detectedType).toBe('LLPIN');
    expect(rows[0].errors.map((e) => e.segment)).toEqual(['LLPIN_SEQUENCE']);
    expect(rows[0].suggestion).toBeNull();

    expect(rows[1].status).toBe('INVALID');
    expect(rows[1].detectedType).toBe('LLPIN');
    expect(rows[1].errors.map((e) => e.segment)).toEqual(['LLPIN_SEQUENCE']);
    expect(rows[1].errors[0].message).toContain('received 7');
    expect(rows[1].suggestion).toBeNull();
  });


    it('routes "AAA-1", "AAA–1234", and "ßA-1234" with specific errors and prevents false duplicate collisions', () => {
    const input = ['ßA-1234', 'SSA-1234', 'AAA-1', 'AAA\u20131234'].join('\n');
    const { rows, summary } = processBatch(input, TEST_CONFIG);

    // ßA-1234 must be invalid and must NOT collide with SSA-1234
    expect(rows[0].status).toBe('INVALID');
    expect(rows[0].normalizedInput).toBe('ßA-1234');
    expect(rows[0].detectedType).toBe('LLPIN');
    expect(rows[0].errors.some((e) => e.segment === 'LLPIN_PREFIX')).toBe(true);

    expect(rows[1].status).toBe('VALID');
    expect(rows[1].isDuplicate).toBe(false);
    expect(rows[1].duplicateOfRow).toBeNull();

    // AAA-1 must identify the incorrect sequence digit count
    expect(rows[2].status).toBe('INVALID');
    expect(rows[2].detectedType).toBe('LLPIN');
    expect(rows[2].errors.map((e) => e.segment)).toEqual(['LLPIN_SEQUENCE']);

    // AAA–1234 must identify the Unicode dash and suggest AAA-1234
    expect(rows[3].status).toBe('INVALID');
    expect(rows[3].detectedType).toBe('LLPIN');
    expect(rows[3].errors.map((e) => e.segment)).toEqual(['LLPIN_FORMAT']);
    expect(rows[3].suggestion).toBe('AAA-1234');

    expect(summary.duplicates).toBe(0);
    expect(summary.validLlpin).toBe(1);
    expect(summary.invalid).toBe(3);
  });

  it('computes the current Indian year at most once per batch and skips it when overridden', () => {
    const batchOf50Cins = Array.from(
      { length: 50 },
      (_, i) => `U62011MH2020PTC${String(i + 1).padStart(6, '0')}`,
    ).join('\n');

    const formatGetterSpy = vi.spyOn(Intl.DateTimeFormat.prototype as any, 'format', 'get');
    try {
      const dynamicResult = processBatch(batchOf50Cins);
      expect(dynamicResult.summary.validCin).toBe(50);
      expect(formatGetterSpy).toHaveBeenCalledTimes(1);

      formatGetterSpy.mockClear();

      const overriddenResult = processBatch(batchOf50Cins, TEST_CONFIG);
      expect(overriddenResult.summary.validCin).toBe(50);
      expect(formatGetterSpy).toHaveBeenCalledTimes(0);
    } finally {
      formatGetterSpy.mockRestore();
    }
  });


  it('routes malformed 10-char LLPINs like "AAA - 1234" and spaced CINs to specific validators', () => {
    const input = [
      'AAA - 1234',
      'AAA1234',
      'A - 123',
      'L 17110 MH 1973 PLC 019786',
      'HELLO',
    ].join('\n');

    const { rows } = processBatch(input, TEST_CONFIG);

    expect(rows[0].detectedType).toBe('LLPIN');
    expect(rows[0].suggestion).toBe('AAA-1234');
    expect(rows[0].errors[0].segment).toBe('LLPIN_FORMAT');

    expect(rows[1].detectedType).toBe('LLPIN');
    expect(rows[1].suggestion).toBe('AAA-1234');

    expect(rows[2].detectedType).toBe('LLPIN');
    expect(rows[2].errors.map((e) => e.segment)).toEqual([
      'LLPIN_FORMAT',
      'LLPIN_PREFIX',
      'LLPIN_SEQUENCE',
    ]);

    expect(rows[3].detectedType).toBe('CIN');
    expect(rows[3].suggestion).toBe('L17110MH1973PLC019786');

    expect(rows[4].detectedType).toBe('UNKNOWN');
    expect(rows[4].errors[0].segment).toBe('FORMAT');
  });

  it('preserves original 1-based line numbers across blank lines and CRLF line endings', () => {
    const input = 'L17110MH1973PLC019786\r\n\r\nAAA-1234\r\n   \r\nU62011UW2026PTC000012';

    const { rows } = processBatch(input, TEST_CONFIG);

    expect(rows.map((r) => r.rowNumber)).toEqual([1, 3, 5]);
    expect(rows.every((r) => r.status === 'VALID')).toBe(true);
  });

  it('detects duplicates using normalized values while preserving original order', () => {
    const input = [
      'L17110MH1973PLC019786',
      'aaa-0001',
      '  l17110mh1973plc019786  ',
      'AAA-0001',
      'AAA1234',
      'aaa1234',
    ].join('\n');

    const { rows, summary } = processBatch(input, TEST_CONFIG);

    expect(rows.map((r) => r.rowNumber)).toEqual([1, 2, 3, 4, 5, 6]);

    expect(rows[0].isDuplicate).toBe(false);
    expect(rows[0].duplicateOfRow).toBeNull();

    expect(rows[2].isDuplicate).toBe(true);
    expect(rows[2].duplicateOfRow).toBe(1);

    expect(rows[3].isDuplicate).toBe(true);
    expect(rows[3].duplicateOfRow).toBe(2);

    expect(rows[5].isDuplicate).toBe(true);
    expect(rows[5].duplicateOfRow).toBe(5);

    expect(summary).toEqual({
      total: 6,
      validTotal: 4,
      validCin: 2,
      validLlpin: 2,
      invalid: 2,
      duplicates: 3,
    });
  });
});
