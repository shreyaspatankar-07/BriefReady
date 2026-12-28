/**
 * Pure UTF-16 evidence-offset helpers (AGENTS.md §5).
 *
 * Every `EvidenceQuote` emitted anywhere in the engine must pass
 * `isValidEvidenceQuote` against the original pasted text, where offsets are
 * JavaScript string indices (UTF-16 code units): `startIndex` inclusive and
 * `endIndex` exclusive. No DOM, no React, no I/O.
 */

import type { EvidenceQuote } from '../types/review'

/**
 * Checks that a span is coherent before any text comparison: both bounds are
 * integers, `0 <= startIndex < endIndex <= originalText.length`.
 * `Number.isInteger` also rejects `NaN`, `Infinity` and floats.
 */
function hasValidSpan(originalText: string, startIndex: number, endIndex: number): boolean {
  if (!Number.isInteger(startIndex) || !Number.isInteger(endIndex)) return false
  if (startIndex < 0 || endIndex > originalText.length) return false
  return startIndex < endIndex
}

/**
 * Returns `true` only when the span is in bounds and the original text at
 * those UTF-16 indices matches the quoted text exactly.
 */
export function isValidEvidenceQuote(originalText: string, evidence: EvidenceQuote): boolean {
  if (!hasValidSpan(originalText, evidence.startIndex, evidence.endIndex)) return false
  return originalText.slice(evidence.startIndex, evidence.endIndex) === evidence.quote
}

/**
 * Builds a validated quote from raw offsets, or returns `null` when the span
 * is out of bounds, empty, swapped or not an integer pair.
 */
export function createEvidenceQuote(
  originalText: string,
  startIndex: number,
  endIndex: number,
): EvidenceQuote | null {
  if (!hasValidSpan(originalText, startIndex, endIndex)) return null
  const candidate: EvidenceQuote = {
    quote: originalText.slice(startIndex, endIndex),
    startIndex,
    endIndex,
  }
  return isValidEvidenceQuote(originalText, candidate) ? candidate : null
}

/**
 * Drops every quote that does not validate against the original text. Returns
 * a new array; the input array is never mutated.
 */
export function filterValidEvidence(
  originalText: string,
  quotes: EvidenceQuote[],
): EvidenceQuote[] {
  return quotes.filter((quote) => isValidEvidenceQuote(originalText, quote))
}

/**
 * Locates an exact phrase in the original text (UTF-16 offsets), starting at
 * `fromIndex` when provided, and returns a validated quote or `null`.
 */
export function findEvidenceQuote(
  originalText: string,
  phrase: string,
  fromIndex = 0,
): EvidenceQuote | null {
  if (phrase.length === 0) return null
  const searchFrom = Number.isInteger(fromIndex) ? Math.max(0, fromIndex) : 0
  const startIndex = originalText.indexOf(phrase, searchFrom)
  if (startIndex === -1) return null
  const endIndex = startIndex + phrase.length
  if (!hasValidSpan(originalText, startIndex, endIndex)) return null
  const candidate: EvidenceQuote = {
    quote: originalText.slice(startIndex, endIndex),
    startIndex,
    endIndex,
  }
  return isValidEvidenceQuote(originalText, candidate) ? candidate : null
}
