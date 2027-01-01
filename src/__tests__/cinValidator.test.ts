import { describe, expect, it } from 'vitest';
import { validateCin } from '../domain/cinValidator';
import {
  COMPANY_TYPE_CODES,
  DEFAULT_VALIDATION_CONFIG,
  getCurrentIndianYear,
} from '../domain/constants';
import type { ValidationConfig } from '../domain/types';

const TEST_CONFIG: ValidationConfig = {
  ...DEFAULT_VALIDATION_CONFIG,
  maxIncorporationYear: 2027,
};

describe('getCurrentIndianYear', () => {
  it('computes the calendar year in IST across the UTC New Year boundary', () => {
    // 18:00 UTC on 31 Dec 2026 is 23:30 IST on 31 Dec 2026
    expect(getCurrentIndianYear(new Date('2026-12-31T18:00:00Z'))).toBe(2026);
    // 19:00 UTC on 31 Dec 2026 is 00:30 IST on 1 Jan 2027
    expect(getCurrentIndianYear(new Date('2026-12-31T19:00:00Z'))).toBe(2027);
  });
});

describe('validateCin', () => {
  it('validates and decodes a listed CIN accurately', () => {
    const result = validateCin('L17110MH1973PLC019786', TEST_CONFIG);

    expect(result.status).toBe('VALID');
    expect(result.detectedType).toBe('CIN');
    expect(result.errors).toEqual([]);
    expect(result.suggestion).toBeNull();
    expect(result.decoded).toEqual({
      kind: 'CIN',
      listingStatusCode: 'L',
      listingStatusLabel: 'Listed',
      industryCode: '17110',
      stateRocCode: 'MH',
      stateRocName: 'Maharashtra',
      incorporationYear: 1973,
      companyTypeCode: 'PLC',
      companyTypeLabel: 'Public Limited Indian Non-Government Company',
      registrationNumber: '019786',
    });
  });

    it('rejects non-ASCII Unicode characters that toUpperCase() would fold into valid CINs', () => {
    // "ﬂ" (U+FB02) folds to "FL" under toUpperCase(), expanding 20 chars into a 21-char FLC CIN
    const ligatureCin = validateCin('U65990MH2018\uFB02C123456', TEST_CONFIG);
    expect(ligatureCin.status).toBe('INVALID');
    expect(ligatureCin.normalizedInput).toBe('U65990MH2018\uFB02C123456');
    expect(ligatureCin.errors.map((e) => e.segment)).toEqual(['LENGTH']);

    // Kelvin sign "K" (U+212A) folds to "K" under toUpperCase(), turning "KA" into "KA"
    const kelvinCin = validateCin('U62011\u212AA2020PTC123456', TEST_CONFIG);
    expect(kelvinCin.status).toBe('INVALID');
    expect(kelvinCin.normalizedInput).toBe('U62011\u212AA2020PTC123456');
    expect(kelvinCin.errors.map((e) => e.segment)).toEqual(['STATE_ROC_CODE']);
  });

  it('rejects CINs separated by Unicode dashes and suggests the clean CIN when valid', () => {
    const enDashCin = validateCin('U72900\u2013MH\u20132016\u2013PTC\u2013281055', TEST_CONFIG);
    expect(enDashCin.status).toBe('INVALID');
    expect(enDashCin.errors.map((e) => e.segment)).toEqual(['FORMAT']);
    expect(enDashCin.suggestion).toBe('U72900MH2016PTC281055');
  });

  it('works standalone using the dynamic Indian calendar year when maxIncorporationYear is omitted', () => {
    const result = validateCin('L17110MH1973PLC019786');
    expect(result.status).toBe('VALID');
  });


  it('trims edge whitespace, accepts lowercase, and preserves leading zeros', () => {
    const result = validateCin('  u01110dl2020ptc000042  ', TEST_CONFIG);

    expect(result.status).toBe('VALID');
    expect(result.rawInput).toBe('  u01110dl2020ptc000042  ');
    expect(result.normalizedInput).toBe('U01110DL2020PTC000042');
    expect(result.decoded?.kind).toBe('CIN');
    if (result.decoded?.kind === 'CIN') {
      expect(result.decoded.listingStatusCode).toBe('U');
      expect(result.decoded.industryCode).toBe('01110');
      expect(result.decoded.registrationNumber).toBe('000042');
    }
  });

  it('allows all-zero NIC and registration numbers without unsupported restrictions', () => {
    const result = validateCin('U00000MH2020PTC000000', TEST_CONFIG);

    expect(result.status).toBe('VALID');
    if (result.decoded?.kind === 'CIN') {
      expect(result.decoded.industryCode).toBe('00000');
      expect(result.decoded.registrationNumber).toBe('000000');
    }
  });

  it('recognizes all 12 company type codes including corrected FLC definition', () => {
    for (const [code, expectedLabel] of Object.entries(COMPANY_TYPE_CODES)) {
      const result = validateCin(`U62011MH2020${code}123456`, TEST_CONFIG);
      expect(result.status).toBe('VALID');
      if (result.decoded?.kind === 'CIN') {
        expect(result.decoded.companyTypeCode).toBe(code);
        expect(result.decoded.companyTypeLabel).toBe(expectedLabel);
      }
    }

    const flcResult = validateCin('U65990MH2018FLC123456', TEST_CONFIG);
    expect(flcResult.decoded?.kind).toBe('CIN');
    if (flcResult.decoded?.kind === 'CIN') {
      expect(flcResult.decoded.companyTypeLabel).toBe(
        'Public Limited Foreign Company Incorporated in India',
      );
    }
  });

  it('recognizes historical, regional, and 2026 split RoC codes as valid', () => {
    const codes = ['OR', 'TG', 'UR', 'PN', 'TZ', 'DC', 'ME', 'MR', 'UW', 'WR'];

    for (const code of codes) {
      const result = validateCin(`U62011${code}2026PTC123456`, TEST_CONFIG);
      expect(result.status).toBe('VALID');
      if (result.decoded?.kind === 'CIN') {
        expect(result.decoded.stateRocCode).toBe(code);
      }
    }
  });

  it('enforces incorporation year lower and upper boundaries', () => {
    expect(validateCin('U17110MH1850PLC000001', TEST_CONFIG).status).toBe('VALID');
    expect(validateCin('U17110MH2027PLC000001', TEST_CONFIG).status).toBe('VALID');

    const tooEarly = validateCin('U17110MH1849PLC000001', TEST_CONFIG);
    expect(tooEarly.status).toBe('INVALID');
    expect(tooEarly.errors.map((e) => e.segment)).toEqual(['INCORPORATION_YEAR']);

    const future = validateCin('U17110MH2028PLC000001', TEST_CONFIG);
    expect(future.status).toBe('INVALID');
    expect(future.errors.map((e) => e.segment)).toEqual(['INCORPORATION_YEAR']);
  });

  it('supports configurable state and company type mappings', () => {
    const customConfig: ValidationConfig = {
      ...TEST_CONFIG,
      stateRocCodes: { ...TEST_CONFIG.stateRocCodes, ZZ: 'Custom Test RoC' },
      companyTypeCodes: { ...TEST_CONFIG.companyTypeCodes, TST: 'Custom Test Company' },
    };

    const result = validateCin('U62011ZZ2025TST000123', customConfig);
    expect(result.status).toBe('VALID');
    if (result.decoded?.kind === 'CIN') {
      expect(result.decoded.stateRocName).toBe('Custom Test RoC');
      expect(result.decoded.companyTypeLabel).toBe('Custom Test Company');
    }
  });

  it('reports multiple segment errors simultaneously on a 21-character CIN', () => {
    const result = validateCin('X1711AXX2099ZZZ01978A', TEST_CONFIG);

    expect(result.status).toBe('INVALID');
    expect(result.decoded).toBeNull();
    expect(result.suggestion).toBeNull();
    expect(result.errors.map((e) => e.segment)).toEqual([
      'LISTING_STATUS',
      'INDUSTRY_CODE',
      'STATE_ROC_CODE',
      'INCORPORATION_YEAR',
      'COMPANY_TYPE',
      'REGISTRATION_NUMBER',
    ]);
  });

  it('marks CIN with internal spaces or hyphens as invalid and suggests the clean CIN when valid', () => {
    const spaced = validateCin('L 17110 MH 1973 PLC 019786', TEST_CONFIG);
    expect(spaced.status).toBe('INVALID');
    expect(spaced.errors.map((e) => e.segment)).toEqual(['FORMAT']);
    expect(spaced.suggestion).toBe('L17110MH1973PLC019786');

    const hyphenated = validateCin('U72900-MH-2016-PTC-281055', TEST_CONFIG);
    expect(hyphenated.status).toBe('INVALID');
    expect(hyphenated.errors.map((e) => e.segment)).toEqual(['FORMAT']);
    expect(hyphenated.suggestion).toBe('U72900MH2016PTC281055');
  });

  it('reports both format and segment errors without suggesting an invalid CIN', () => {
    const result = validateCin('X 17110 XX 1973 PLC 019786', TEST_CONFIG);

    expect(result.status).toBe('INVALID');
    expect(result.suggestion).toBeNull();
    expect(result.errors.map((e) => e.segment)).toEqual([
      'FORMAT',
      'LISTING_STATUS',
      'STATE_ROC_CODE',
    ]);
  });

  it('reports a precise length error when CIN length is not 21 characters', () => {
    const result = validateCin('L17110MH1973PLC01978', TEST_CONFIG);

    expect(result.status).toBe('INVALID');
    expect(result.suggestion).toBeNull();
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].segment).toBe('LENGTH');
    expect(result.errors[0].message).toContain('20');
  });
});
