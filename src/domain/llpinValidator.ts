import {
  ALL_SEPARATORS_REGEX,
  HAS_SEPARATOR_REGEX,
  LLPIN_METADATA_NOTE,
  normalizeIdentifierInput,
  UNICODE_DASH_REGEX,
} from './constants';
import type { IdentifierValidationResult, ValidationError } from './types';

const CANONICAL_LLPIN_REGEX = /^[A-Z]{3}-[0-9]{4}$/;
const COMPACT_LLPIN_REGEX = /^[A-Z]{3}[0-9]{4}$/;
const LETTERS_ONLY_REGEX = /^[A-Z]+$/;
const DIGITS_ONLY_REGEX = /^[0-9]+$/;

function validatePrefixAndSequence(
  prefix: string,
  sequence: string,
  errors: ValidationError[],
): void {
  if (prefix.length === 0) {
    errors.push({
      segment: 'LLPIN_PREFIX',
      message: 'LLPIN prefix is missing; expected exactly 3 ASCII letters (received 0).',
    });
  } else {
    if (prefix.length !== 3) {
      errors.push({
        segment: 'LLPIN_PREFIX',
        message: `LLPIN prefix "${prefix}" must be exactly 3 ASCII letters (received ${prefix.length}).`,
      });
    }
    if (!LETTERS_ONLY_REGEX.test(prefix)) {
      errors.push({
        segment: 'LLPIN_PREFIX',
        message: `LLPIN prefix "${prefix}" must contain only ASCII letters A-Z.`,
      });
    }
  }

  if (sequence.length === 0) {
    errors.push({
      segment: 'LLPIN_SEQUENCE',
      message: 'LLPIN sequence is missing; expected exactly 4 digits (received 0).',
    });
  } else {
    if (sequence.length !== 4) {
      errors.push({
        segment: 'LLPIN_SEQUENCE',
        message: `LLPIN sequence "${sequence}" must be exactly 4 digits (received ${sequence.length}).`,
      });
    }
    if (!DIGITS_ONLY_REGEX.test(sequence)) {
      errors.push({
        segment: 'LLPIN_SEQUENCE',
        message: `LLPIN sequence "${sequence}" must contain only digits 0-9.`,
      });
    }
  }
}

export function validateLlpin(rawInput: string): IdentifierValidationResult {
  const normalizedInput = normalizeIdentifierInput(rawInput);

  if (CANONICAL_LLPIN_REGEX.test(normalizedInput)) {
    return {
      rawInput,
      normalizedInput,
      status: 'VALID',
      detectedType: 'LLPIN',
      decoded: {
        kind: 'LLPIN',
        seriesPrefix: normalizedInput.slice(0, 3),
        sequenceNumber: normalizedInput.slice(4, 8),
        metadataNote: LLPIN_METADATA_NOTE,
      },
      errors: [],
      suggestion: null,
    };
  }

  const compact = normalizedInput.replace(ALL_SEPARATORS_REGEX, '');
  const hasWhitespace = /\s/.test(normalizedInput);
  const hasUnicodeDash = UNICODE_DASH_REGEX.test(normalizedInput);

  // All 7 ASCII alphanumeric characters are valid; only separator/whitespace formatting is wrong
  if (COMPACT_LLPIN_REGEX.test(compact)) {
    const suggestion = `${compact.slice(0, 3)}-${compact.slice(3, 7)}`;
    let message =
      'LLPIN must use a single standard ASCII hyphen (-) separating the 3-letter prefix and 4-digit number.';

    if (normalizedInput === compact) {
      message = 'Missing hyphen between the 3-letter prefix and 4-digit number.';
    } else if (hasUnicodeDash && hasWhitespace) {
      message =
        'LLPIN must use a single standard ASCII hyphen (-) with no internal whitespace or Unicode dash.';
    } else if (hasUnicodeDash) {
      message =
        'LLPIN must use a standard ASCII hyphen (-) instead of a Unicode dash (e.g. en dash or em dash).';
    } else if (hasWhitespace && normalizedInput.includes('-')) {
      message = 'LLPIN must not contain internal whitespace around or inside the format.';
    } else if (hasWhitespace) {
      message = 'LLPIN must use a single hyphen (-) instead of spaces.';
    }

    return {
      rawInput,
      normalizedInput,
      status: 'INVALID',
      detectedType: 'LLPIN',
      decoded: null,
      errors: [{ segment: 'LLPIN_FORMAT', message }],
      suggestion,
    };
  }

  const errors: ValidationError[] = [];

  if (HAS_SEPARATOR_REGEX.test(normalizedInput)) {
    if (hasWhitespace) {
      errors.push({
        segment: 'LLPIN_FORMAT',
        message: 'LLPIN must not contain internal whitespace.',
      });
    }

    const hyphenCount = normalizedInput.match(/-/g)?.length ?? 0;
    if (hasUnicodeDash) {
      errors.push({
        segment: 'LLPIN_FORMAT',
        message:
          'LLPIN must use a standard ASCII hyphen (-) instead of a Unicode dash (e.g. en dash or em dash).',
      });
    } else if (hyphenCount === 0) {
      errors.push({
        segment: 'LLPIN_FORMAT',
        message: 'LLPIN must use a single hyphen (-) as the separator.',
      });
    } else if (hyphenCount > 1) {
      errors.push({
        segment: 'LLPIN_FORMAT',
        message: 'LLPIN must contain only a single hyphen (-).',
      });
    } else if (/[_/]/.test(normalizedInput)) {
      errors.push({
        segment: 'LLPIN_FORMAT',
        message: 'LLPIN must not contain underscores or slashes.',
      });
    }

    const rawParts = normalizedInput.split(ALL_SEPARATORS_REGEX);
    if (rawParts.length === 2) {
      validatePrefixAndSequence(rawParts[0], rawParts[1], errors);
    } else if (errors.length === 0) {
      errors.push({
        segment: 'LLPIN_FORMAT',
        message:
          'LLPIN must follow the 8-character format AAA-1234 (3 letters, a hyphen, and 4 digits).',
      });
    }
  } else {
    errors.push({
      segment: 'LLPIN_FORMAT',
      message:
        'LLPIN must follow the 8-character format AAA-1234 (3 letters, a hyphen, and 4 digits).',
    });
  }

  return {
    rawInput,
    normalizedInput,
    status: 'INVALID',
    detectedType: 'LLPIN',
    decoded: null,
    errors,
    suggestion: null,
  };
}
