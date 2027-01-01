export type IdentifierKind = 'CIN' | 'LLPIN' | 'UNKNOWN';

export type ValidationStatus = 'VALID' | 'INVALID';

export type ErrorSegment =
  | 'LENGTH'
  | 'FORMAT'
  | 'LISTING_STATUS'
  | 'INDUSTRY_CODE'
  | 'STATE_ROC_CODE'
  | 'INCORPORATION_YEAR'
  | 'COMPANY_TYPE'
  | 'REGISTRATION_NUMBER'
  | 'LLPIN_FORMAT'
  | 'LLPIN_PREFIX'
  | 'LLPIN_SEQUENCE';

export interface ValidationError {
  readonly segment: ErrorSegment;
  readonly message: string;
}

export interface CinDecoded {
  readonly kind: 'CIN';
  readonly listingStatusCode: 'L' | 'U';
  readonly listingStatusLabel: 'Listed' | 'Unlisted';
  /** 5-digit NIC code preserved as a string to retain leading zeros (e.g. "01110"). */
  readonly industryCode: string;
  readonly stateRocCode: string;
  readonly stateRocName: string;
  readonly incorporationYear: number;
  readonly companyTypeCode: string;
  readonly companyTypeLabel: string;
  /** 6-digit RoC registration number preserved as a string to retain leading zeros (e.g. "019786"). */
  readonly registrationNumber: string;
}

export interface LlpinDecoded {
  readonly kind: 'LLPIN';
  readonly seriesPrefix: string;
  /** 4-digit sequence number preserved as a string to retain leading zeros (e.g. "0001"). */
  readonly sequenceNumber: string;
  readonly metadataNote: string;
}

export type DecodedIdentifier = CinDecoded | LlpinDecoded;

export interface IdentifierValidationResult {
  readonly rawInput: string;
  readonly normalizedInput: string;
  readonly status: ValidationStatus;
  readonly detectedType: IdentifierKind;
  readonly decoded: DecodedIdentifier | null;
  readonly errors: readonly ValidationError[];
  readonly suggestion: string | null;
}

export interface BatchRowResult extends IdentifierValidationResult {
  /** 1-based line number from the user's original input. */
  readonly rowNumber: number;
  readonly isDuplicate: boolean;
  readonly duplicateOfRow: number | null;
}

export interface BatchSummary {
  readonly total: number;
  readonly validTotal: number;
  readonly validCin: number;
  readonly validLlpin: number;
  readonly invalid: number;
  readonly duplicates: number;
}

export interface BatchProcessingResult {
  readonly rows: readonly BatchRowResult[];
  readonly summary: BatchSummary;
}

export interface ValidationConfig {
  readonly stateRocCodes: Readonly<Record<string, string>>;
  readonly companyTypeCodes: Readonly<Record<string, string>>;
  readonly minIncorporationYear: number;
  /** Optional override for deterministic testing; defaults dynamically to current IST year. */
  readonly maxIncorporationYear?: number;
}
