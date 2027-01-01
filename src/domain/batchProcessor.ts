import { validateCin } from './cinValidator';
import {
  ALL_SEPARATORS_REGEX,
  DEFAULT_VALIDATION_CONFIG,
  getCurrentIndianYear,
  normalizeIdentifierInput,
} from './constants';
import { validateLlpin } from './llpinValidator';
import type {
  BatchProcessingResult,
  BatchRowResult,
  IdentifierKind,
  IdentifierValidationResult,
  ValidationConfig,
} from './types';

const LLPIN_COMPACT_REGEX = /^[A-Z]{3}[0-9]{4}$/;
const LLPIN_SEPARATED_CANDIDATE_REGEX =
  /^[\p{L}0-9]{1,5}[\s\-_/\u2010-\u2015\u2212]+[\p{L}0-9]{0,10}$/u;

const CIN_COMPACT_MIN_LENGTH = 15;
const CIN_COMPACT_MAX_LENGTH = 25;

function classifyCandidate(normalizedInput: string): IdentifierKind {
  const compact = normalizedInput.replace(ALL_SEPARATORS_REGEX, '');

  // Separator-aware LLPIN matching handles "AAA-1234", "AAA1234", "AAA - 1234", "AAA-1", "AAA–1234", "ßA-1234", etc.
  if (
    LLPIN_COMPACT_REGEX.test(compact) ||
    LLPIN_SEPARATED_CANDIDATE_REGEX.test(normalizedInput)
  ) {
    return 'LLPIN';
  }

  if (
    normalizedInput.length === 21 ||
    (compact.length >= CIN_COMPACT_MIN_LENGTH && compact.length <= CIN_COMPACT_MAX_LENGTH)
  ) {
    return 'CIN';
  }

  return 'UNKNOWN';
}

function validateIdentifier(
  rawInput: string,
  normalizedInput: string,
  candidateKind: IdentifierKind,
  config: ValidationConfig,
): IdentifierValidationResult {
  if (candidateKind === 'CIN') {
    return validateCin(rawInput, config);
  }

  if (candidateKind === 'LLPIN') {
    return validateLlpin(rawInput);
  }

  return {
    rawInput,
    normalizedInput,
    status: 'INVALID',
    detectedType: 'UNKNOWN',
    decoded: null,
    errors: [
      {
        segment: 'FORMAT',
        message: `Unrecognized identifier format (${normalizedInput.length} characters). Expected a 21-character CIN or an 8-character LLPIN (AAA-1234).`,
      },
    ],
    suggestion: null,
  };
}

export function processBatch(
  rawText: string,
  config: ValidationConfig = DEFAULT_VALIDATION_CONFIG,
): BatchProcessingResult {
  const lines = rawText.split(/\r?\n/);
  const seenRows = new Map<string, number>();
  const rows: BatchRowResult[] = [];

  let effectiveConfig: ValidationConfig = config;
  let hasResolvedMaxYear = config.maxIncorporationYear !== undefined;

  let validCin = 0;
  let validLlpin = 0;
  let invalid = 0;
  let duplicates = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index];
    const normalizedInput = normalizeIdentifierInput(rawLine);
    if (normalizedInput.length === 0) {
      continue;
    }

    const rowNumber = index + 1;
    const candidateKind = classifyCandidate(normalizedInput);

    if (candidateKind === 'CIN' && !hasResolvedMaxYear) {
      effectiveConfig = {
        ...config,
        maxIncorporationYear: getCurrentIndianYear(),
      };
      hasResolvedMaxYear = true;
    }

    const validation = validateIdentifier(
      rawLine,
      normalizedInput,
      candidateKind,
      effectiveConfig,
    );

    const firstSeenRow = seenRows.get(validation.normalizedInput);
    const isDuplicate = firstSeenRow !== undefined;
    const duplicateOfRow = isDuplicate ? firstSeenRow : null;

    if (!isDuplicate) {
      seenRows.set(validation.normalizedInput, rowNumber);
    } else {
      duplicates += 1;
    }

    if (validation.status === 'VALID') {
      if (validation.detectedType === 'CIN') {
        validCin += 1;
      } else if (validation.detectedType === 'LLPIN') {
        validLlpin += 1;
      }
    } else {
      invalid += 1;
    }

    rows.push({
      ...validation,
      rowNumber,
      isDuplicate,
      duplicateOfRow,
    });
  }

  return {
    rows,
    summary: {
      total: rows.length,
      validTotal: validCin + validLlpin,
      validCin,
      validLlpin,
      invalid,
      duplicates,
    },
  };
}
