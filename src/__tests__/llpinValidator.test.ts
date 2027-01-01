import { describe, expect, it } from 'vitest';
import { LLPIN_METADATA_NOTE } from '../domain/constants';
import { validateLlpin } from '../domain/llpinValidator.js';

describe('validateLlpin', () => {
  it('validates and decodes a canonical LLPIN', () => {
    const result = validateLlpin('AAA-1234');

    expect(result.status).toBe('VALID');
    expect(result.detectedType).toBe('LLPIN');
    expect(result.errors).toEqual([]);
    expect(result.suggestion).toBeNull();
    expect(result.decoded).toEqual({
      kind: 'LLPIN',
      seriesPrefix: 'AAA',
      sequenceNumber: '1234',
      metadataNote: LLPIN_METADATA_NOTE,
    });
  });

    it('identifies missing sequence digits for "AAA-"', () => {
    const result = validateLlpin('AAA-');
    expect(result.status).toBe('INVALID');
    expect(result.detectedType).toBe('LLPIN');
    expect(result.suggestion).toBeNull();
    expect(result.errors.map((e) => e.segment)).toEqual(['LLPIN_SEQUENCE']);
    expect(result.errors[0].message).toContain('missing');
    expect(result.errors[0].message).toContain('received 0');
  });

  it('identifies overly long sequence digits for "AAA-1234567"', () => {
    const result = validateLlpin('AAA-1234567');
    expect(result.status).toBe('INVALID');
    expect(result.detectedType).toBe('LLPIN');
    expect(result.suggestion).toBeNull();
    expect(result.errors.map((e) => e.segment)).toEqual(['LLPIN_SEQUENCE']);
    expect(result.errors[0].message).toContain('received 7');
  });


    it('rejects non-ASCII inputs like "ßA-1234" and "ﬁA-1234" instead of folding them to valid LLPINs', () => {
    const sharpS = validateLlpin('ßA-1234');
    expect(sharpS.status).toBe('INVALID');
    expect(sharpS.normalizedInput).toBe('ßA-1234');
    expect(sharpS.decoded).toBeNull();
    expect(sharpS.suggestion).toBeNull();
    expect(sharpS.errors.some((e) => e.segment === 'LLPIN_PREFIX')).toBe(true);

    const ligature = validateLlpin('\uFB01A-1234');
    expect(ligature.status).toBe('INVALID');
    expect(ligature.normalizedInput).toBe('\uFB01A-1234');
    expect(ligature.errors.some((e) => e.segment === 'LLPIN_PREFIX')).toBe(true);

    const nonAsciiThreeCharPrefix = validateLlpin('ßAA-1234');
    expect(nonAsciiThreeCharPrefix.status).toBe('INVALID');
    expect(nonAsciiThreeCharPrefix.errors.map((e) => e.segment)).toEqual(['LLPIN_PREFIX']);
  });

  it('identifies single-digit sequence error for "AAA-1"', () => {
    const result = validateLlpin('AAA-1');
    expect(result.status).toBe('INVALID');
    expect(result.suggestion).toBeNull();
    expect(result.errors.map((e) => e.segment)).toEqual(['LLPIN_SEQUENCE']);
    expect(result.errors[0].message).toContain('received 1');
  });

  it('reports Unicode dash errors for en dash / em dash and suggests canonical format', () => {
    for (const input of ['AAA\u20131234', 'AAA\u20141234', 'AAA\u22121234', 'AAA \u2013 1234']) {
      const result = validateLlpin(input);
      expect(result.status).toBe('INVALID');
      expect(result.errors.map((e) => e.segment)).toEqual(['LLPIN_FORMAT']);
      expect(result.errors[0].message).toContain('Unicode dash');
      expect(result.suggestion).toBe('AAA-1234');
    }
  });

  it('reports both Unicode dash and sequence length errors for "AAA–1"', () => {
    const result = validateLlpin('AAA\u20131');
    expect(result.status).toBe('INVALID');
    expect(result.suggestion).toBeNull();
    expect(result.errors.map((e) => e.segment)).toEqual(['LLPIN_FORMAT', 'LLPIN_SEQUENCE']);
  });


  it('trims edge whitespace, accepts lowercase, and preserves leading zeros', () => {
    const result = validateLlpin('  acd-0001  ');

    expect(result.status).toBe('VALID');
    expect(result.rawInput).toBe('  acd-0001  ');
    expect(result.normalizedInput).toBe('ACD-0001');
    expect(result.decoded?.kind).toBe('LLPIN');
    if (result.decoded?.kind === 'LLPIN') {
      expect(result.decoded.seriesPrefix).toBe('ACD');
      expect(result.decoded.sequenceNumber).toBe('0001');
    }
  });

  it('allows 0000 as a valid 4-digit sequence without unsupported restrictions', () => {
    const result = validateLlpin('AAA-0000');

    expect(result.status).toBe('VALID');
    if (result.decoded?.kind === 'LLPIN') {
      expect(result.decoded.sequenceNumber).toBe('0000');
    }
  });

  it('marks missing-hyphen LLPIN as invalid and suggests canonical format', () => {
    const result = validateLlpin('AAA1234');

    expect(result.status).toBe('INVALID');
    expect(result.decoded).toBeNull();
    expect(result.errors.map((e) => e.segment)).toEqual(['LLPIN_FORMAT']);
    expect(result.errors[0].message).toContain('Missing hyphen');
    expect(result.suggestion).toBe('AAA-1234');
  });

  it('marks LLPIN with spaces around hyphen (10 chars) as invalid with exact suggestion', () => {
    const result = validateLlpin('AAA - 1234');

    expect(result.status).toBe('INVALID');
    expect(result.errors.map((e) => e.segment)).toEqual(['LLPIN_FORMAT']);
    expect(result.errors[0].message).toContain('whitespace');
    expect(result.suggestion).toBe('AAA-1234');
  });

  it('marks space-separated, double-hyphen, and underscore LLPINs as invalid with suggestion', () => {
    for (const malformed of ['AAA 1234', 'AAA--1234', 'AAA_1234', 'AAA-12 34']) {
      const result = validateLlpin(malformed);
      expect(result.status).toBe('INVALID');
      expect(result.errors.map((e) => e.segment)).toEqual(['LLPIN_FORMAT']);
      expect(result.suggestion).toBe('AAA-1234');
    }
  });

  it('rejects 1-letter and 2-letter prefixes such as A-1234 and AA-1234', () => {
    const oneLetter = validateLlpin('A-1234');
    expect(oneLetter.status).toBe('INVALID');
    expect(oneLetter.errors.map((e) => e.segment)).toEqual(['LLPIN_PREFIX']);
    expect(oneLetter.suggestion).toBeNull();

    const twoLetters = validateLlpin('AA-1234');
    expect(twoLetters.status).toBe('INVALID');
    expect(twoLetters.errors.map((e) => e.segment)).toEqual(['LLPIN_PREFIX']);
    expect(twoLetters.suggestion).toBeNull();
  });

  it('rejects incorrect sequence digit counts', () => {
    const tooShort = validateLlpin('AAA-123');
    expect(tooShort.status).toBe('INVALID');
    expect(tooShort.errors.map((e) => e.segment)).toEqual(['LLPIN_SEQUENCE']);

    const tooLong = validateLlpin('AAA-12345');
    expect(tooLong.status).toBe('INVALID');
    expect(tooLong.errors.map((e) => e.segment)).toEqual(['LLPIN_SEQUENCE']);
  });

  it('reports multiple segment errors simultaneously', () => {
    const badChars = validateLlpin('12A-12A4');
    expect(badChars.status).toBe('INVALID');
    expect(badChars.suggestion).toBeNull();
    expect(badChars.errors.map((e) => e.segment)).toEqual([
      'LLPIN_PREFIX',
      'LLPIN_SEQUENCE',
    ]);

    const badFormatAndLengths = validateLlpin('A - 123');
    expect(badFormatAndLengths.status).toBe('INVALID');
    expect(badFormatAndLengths.suggestion).toBeNull();
    expect(badFormatAndLengths.errors.map((e) => e.segment)).toEqual([
      'LLPIN_FORMAT',
      'LLPIN_PREFIX',
      'LLPIN_SEQUENCE',
    ]);
  });
});
