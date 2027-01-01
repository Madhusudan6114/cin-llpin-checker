import type { ValidationConfig } from './types';

/**
 * Verified minimum year assumption anchored to India's first company legislation
 * (Joint Stock Companies Act, 1850). Configurable via ValidationConfig.
 */
export const MIN_INCORPORATION_YEAR = 1850;

export const LLPIN_METADATA_NOTE =
  'LLPIN confirms LLP format only; state/RoC, incorporation year, and industry are not encoded.';

/**
 * Unicode dash/hyphen variants commonly pasted from Word, PDFs, or spreadsheets:
 * hyphen (U+2010), non-breaking hyphen (U+2011), figure dash (U+2012),
 * en dash (U+2013), em dash (U+2014), horizontal bar (U+2015), minus sign (U+2212).
 */
export const UNICODE_DASH_REGEX = /[\u2010-\u2015\u2212]/;
export const HAS_SEPARATOR_REGEX = /[\s\-_/\u2010-\u2015\u2212]/;
export const ALL_SEPARATORS_REGEX = /[\s\-_/\u2010-\u2015\u2212]+/g;

const INDIAN_YEAR_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
});

/**
 * Trims leading/trailing whitespace and uppercases ONLY ASCII letters a-z.
 * Avoids String.prototype.toUpperCase() Unicode case folding (e.g. "ß" -> "SS",
 * "ﬂ" -> "FL", "K" -> "K") that can silently turn non-ASCII input into valid IDs.
 */
export function normalizeIdentifierInput(rawInput: string): string {
  const trimmed = rawInput.trim();
  let result = '';
  let changed = false;

  for (let index = 0; index < trimmed.length; index += 1) {
    const code = trimmed.charCodeAt(index);
    if (code >= 97 && code <= 122) {
      if (!changed) {
        result = trimmed.slice(0, index);
        changed = true;
      }
      result += String.fromCharCode(code - 32);
    } else if (changed) {
      result += trimmed[index];
    }
  }

  return changed ? result : trimmed;
}

/**
 * MCA State, Union Territory, and RoC jurisdiction codes (CIN positions 7-8).
 *
 * Primary / Official Sources:
 * - MoSPI ASI Instruction Manual §3.3.3 (pp. 21-22):
 *   https://cdnbbsr.s3waas.gov.in/s32b0f658cbffd284984fb11d90254081f/uploads/2024/01/202401041958674827.pdf
 * - Gazette of India (MCA S.O. 4850(E) deferral to 16 Feb 2026 establishing split RoC offices):
 *   https://egazette.gov.in/WriteReadData/2025/268954.pdf
 *
 * Empirical MCA Register Corroboration (legacy, regional, and 2026 split RoC codes):
 * - FalconEbiz MCA master data analysis:
 *   https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html
 * - LegalJini MCA data.gov.in index:
 *   https://legaljini.com/tools/cin-search/
 */
export const STATE_ROC_CODES: Readonly<Record<string, string>> = {
  // Standard States & Union Territories
  AN: 'Andaman and Nicobar Islands',
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CH: 'Chandigarh',
  CT: 'Chhattisgarh',
  DD: 'Daman and Diu',
  DL: 'Delhi',
  DN: 'Dadra and Nagar Haveli',
  GA: 'Goa',
  GJ: 'Gujarat',
  HP: 'Himachal Pradesh',
  HR: 'Haryana',
  JH: 'Jharkhand',
  JK: 'Jammu and Kashmir',
  KA: 'Karnataka',
  KL: 'Kerala',
  LD: 'Lakshadweep',
  LH: 'Ladakh',
  MH: 'Maharashtra',
  ML: 'Meghalaya',
  MN: 'Manipur',
  MP: 'Madhya Pradesh',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OD: 'Odisha',
  PB: 'Punjab',
  PY: 'Puducherry',
  RJ: 'Rajasthan',
  SK: 'Sikkim',
  TN: 'Tamil Nadu',
  TR: 'Tripura',
  TS: 'Telangana',
  UP: 'Uttar Pradesh',
  UT: 'Uttarakhand',
  WB: 'West Bengal',

  // Recognized Historical & Regional RoC Codes
  OR: 'Odisha (Historical RoC Code)',
  PN: 'Maharashtra (RoC Pune)',
  TG: 'Telangana (Historical RoC Code)',
  TZ: 'Tamil Nadu (RoC Coimbatore)',
  UR: 'Uttarakhand (Historical RoC Code)',

  // 2026 Split RoC Codes (Offices effective 16 Feb 2026; 2-letter strings empirically observed in MCA register)
  DC: 'Delhi (RoC Delhi-II)',
  ME: 'Maharashtra (RoC Nagpur)',
  MR: 'Maharashtra (RoC Mumbai-II, Navi Mumbai)',
  UW: 'Uttar Pradesh (RoC Uttar Pradesh-II, Noida)',
  WR: 'West Bengal (RoC Kolkata-II)',
};

/**
 * Recognized MCA Company Type / Ownership Codes (CIN positions 13-15).
 *
 * Authoritative Government Sources:
 * - MoSPI ASI Instruction Manual §3.3.3 (pp. 21-22):
 *   https://cdnbbsr.s3waas.gov.in/s32b0f658cbffd284984fb11d90254081f/uploads/2024/01/202401041958674827.pdf
 * - DCA General Circular No. 12/2000, Annexure-III (25 Oct 2000):
 *   https://groups.google.com/g/csmysore/c/IJXKiKugJII
 * - OPC introduced under Companies Act, 2013 (effective 1 April 2014).
 */
export const COMPANY_TYPE_CODES: Readonly<Record<string, string>> = {
  PTC: 'Private Limited Indian Non-Government Company',
  PLC: 'Public Limited Indian Non-Government Company',
  OPC: 'One Person Company',
  GOI: 'Union Government Company',
  SGC: 'State Government Company',
  FLC: 'Public Limited Foreign Company Incorporated in India',
  FTC: 'Private Limited Foreign Company Incorporated in India',
  GAP: 'Guarantee and Association Public Company',
  GAT: 'Guarantee and Association Private Company',
  ULL: 'Unlimited Liability Public Company',
  ULT: 'Unlimited Liability Private Company',
  NPL: 'Not-for-Profit Company (Section 8 / former Section 25)',
};

/**
 * Returns the current calendar year in Indian Standard Time (Asia/Kolkata).
 */
export function getCurrentIndianYear(referenceDate: Date = new Date()): number {
  return Number(INDIAN_YEAR_FORMATTER.format(referenceDate));
}

export const DEFAULT_VALIDATION_CONFIG: ValidationConfig = {
  stateRocCodes: STATE_ROC_CODES,
  companyTypeCodes: COMPANY_TYPE_CODES,
  minIncorporationYear: MIN_INCORPORATION_YEAR,
};
