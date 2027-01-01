import {
  ALL_SEPARATORS_REGEX,
  DEFAULT_VALIDATION_CONFIG,
  getCurrentIndianYear,
  HAS_SEPARATOR_REGEX,
  normalizeIdentifierInput,
} from './constants';
import type {
  CinDecoded,
  IdentifierValidationResult,
  ValidationConfig,
  ValidationError,
} from './types';

const CIN_LENGTH = 21;
const FIVE_DIGITS_REGEX = /^[0-9]{5}$/;
const TWO_LETTERS_REGEX = /^[A-Z]{2}$/;
const FOUR_DIGITS_REGEX = /^[0-9]{4}$/;
const THREE_LETTERS_REGEX = /^[A-Z]{3}$/;
const SIX_DIGITS_REGEX = /^[0-9]{6}$/;

interface SegmentValidationOutput {
  readonly errors: ValidationError[];
  readonly decoded: CinDecoded | null;
}

function validateCinSegments(
  candidate: string,
  config: ValidationConfig,
  maxYear: number,
): SegmentValidationOutput {
  const errors: ValidationError[] = [];

  const listingStatusCode = candidate.slice(0, 1);
  const industryCode = candidate.slice(1, 6);
  const stateRocCode = candidate.slice(6, 8);
  const yearSegment = candidate.slice(8, 12);
  const companyTypeCode = candidate.slice(12, 15);
  const registrationNumber = candidate.slice(15, 21);

  if (listingStatusCode !== 'L' && listingStatusCode !== 'U') {
    errors.push({
      segment: 'LISTING_STATUS',
      message: `Position 1 ("${listingStatusCode}") must be "L" (Listed) or "U" (Unlisted).`,
    });
  }

  if (!FIVE_DIGITS_REGEX.test(industryCode)) {
    errors.push({
      segment: 'INDUSTRY_CODE',
      message: `Positions 2-6 ("${industryCode}") must be a 5-digit numeric NIC code.`,
    });
  }

  const stateRocName = config.stateRocCodes[stateRocCode];
  if (!TWO_LETTERS_REGEX.test(stateRocCode)) {
    errors.push({
      segment: 'STATE_ROC_CODE',
      message: `Positions 7-8 ("${stateRocCode}") must be a 2-letter ASCII State/RoC code.`,
    });
  } else if (!stateRocName) {
    errors.push({
      segment: 'STATE_ROC_CODE',
      message: `Positions 7-8 ("${stateRocCode}") is not a recognized MCA State/RoC code.`,
    });
  }

  let incorporationYear = 0;
  if (!FOUR_DIGITS_REGEX.test(yearSegment)) {
    errors.push({
      segment: 'INCORPORATION_YEAR',
      message: `Positions 9-12 ("${yearSegment}") must be a 4-digit numeric year.`,
    });
  } else {
    incorporationYear = Number(yearSegment);
    if (incorporationYear < config.minIncorporationYear || incorporationYear > maxYear) {
      errors.push({
        segment: 'INCORPORATION_YEAR',
        message: `Positions 9-12 ("${yearSegment}") must be between ${config.minIncorporationYear} and ${maxYear}.`,
      });
    }
  }

  const companyTypeLabel = config.companyTypeCodes[companyTypeCode];
  if (!THREE_LETTERS_REGEX.test(companyTypeCode)) {
    errors.push({
      segment: 'COMPANY_TYPE',
      message: `Positions 13-15 ("${companyTypeCode}") must be a 3-letter ASCII company type code.`,
    });
  } else if (!companyTypeLabel) {
    errors.push({
      segment: 'COMPANY_TYPE',
      message: `Positions 13-15 ("${companyTypeCode}") is not a recognized MCA company type code.`,
    });
  }

  if (!SIX_DIGITS_REGEX.test(registrationNumber)) {
    errors.push({
      segment: 'REGISTRATION_NUMBER',
      message: `Positions 16-21 ("${registrationNumber}") must be a 6-digit numeric RoC registration number.`,
    });
  }

  if (errors.length > 0) {
    return { errors, decoded: null };
  }

  const validatedListingCode: 'L' | 'U' = listingStatusCode === 'L' ? 'L' : 'U';

  return {
    errors,
    decoded: {
      kind: 'CIN',
      listingStatusCode: validatedListingCode,
      listingStatusLabel: validatedListingCode === 'L' ? 'Listed' : 'Unlisted',
      industryCode,
      stateRocCode,
      stateRocName,
      incorporationYear,
      companyTypeCode,
      companyTypeLabel,
      registrationNumber,
    },
  };
}

export function validateCin(
  rawInput: string,
  config: ValidationConfig = DEFAULT_VALIDATION_CONFIG,
): IdentifierValidationResult {
  const normalizedInput = normalizeIdentifierInput(rawInput);
  const maxYear = config.maxIncorporationYear ?? getCurrentIndianYear();

  if (HAS_SEPARATOR_REGEX.test(normalizedInput)) {
    const compact = normalizedInput.replace(ALL_SEPARATORS_REGEX, '');
    const errors: ValidationError[] = [
      {
        segment: 'FORMAT',
        message: 'CIN must not contain internal spaces or separators.',
      },
    ];

    if (compact.length !== CIN_LENGTH) {
      errors.push({
        segment: 'LENGTH',
        message: `CIN must be exactly ${CIN_LENGTH} alphanumeric characters (received ${compact.length} after removing separators).`,
      });

      return {
        rawInput,
        normalizedInput,
        status: 'INVALID',
        detectedType: 'CIN',
        decoded: null,
        errors,
        suggestion: null,
      };
    }

    const segmentCheck = validateCinSegments(compact, config, maxYear);
    return {
      rawInput,
      normalizedInput,
      status: 'INVALID',
      detectedType: 'CIN',
      decoded: null,
      errors: [...errors, ...segmentCheck.errors],
      suggestion: segmentCheck.errors.length === 0 ? compact : null,
    };
  }

  if (normalizedInput.length !== CIN_LENGTH) {
    return {
      rawInput,
      normalizedInput,
      status: 'INVALID',
      detectedType: 'CIN',
      decoded: null,
      errors: [
        {
          segment: 'LENGTH',
          message: `CIN must be exactly ${CIN_LENGTH} characters long (received ${normalizedInput.length}).`,
        },
      ],
      suggestion: null,
    };
  }

  const segmentCheck = validateCinSegments(normalizedInput, config, maxYear);

  return {
    rawInput,
    normalizedInput,
    status: segmentCheck.errors.length === 0 ? 'VALID' : 'INVALID',
    detectedType: 'CIN',
    decoded: segmentCheck.decoded,
    errors: segmentCheck.errors,
    suggestion: null,
  };
}
