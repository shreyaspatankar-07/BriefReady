/**
 * Phase 1 — text ingestion (AGENTS.md §3, §4, §8).
 *
 * Turns the raw pasted brief into immutable source text plus sentence/line
 * spans. Pure function: no React, no DOM, no I/O, no randomness, no locale
 * comparison. `originalText` is always the exact input string and is never
 * trimmed, normalised, stripped or otherwise mutated.
 */

/** Pasted text above this length is accepted, but flagged with a warning. */
export const MAX_RECOMMENDED_CHARS = 10000

/**
 * A trimmed, non-empty slice of the original text.
 *
 * Invariant: `originalText.slice(startIndex, endIndex) === text`, where the
 * offsets are UTF-16 code unit indices (`startIndex` inclusive, `endIndex`
 * exclusive).
 */
export interface SegmentedSpan {
  text: string
  startIndex: number
  endIndex: number
}

/** Output of `ingestText`: the untouched source plus derived spans/warnings. */
export interface IngestResult {
  originalText: string
  isEmpty: boolean
  sentences: SegmentedSpan[]
  warnings: string[]
}

/** Sentence terminators that end a span after the punctuation run. */
const SENTENCE_TERMINATORS = new Set(['.', '!', '?'])

/** Any whitespace character (ASCII and Unicode) trims a span boundary. */
function isWhitespace(char: string): boolean {
  return char.trim().length === 0
}

/** Trims a `[start, end)` window of the source without touching the source. */
function buildSpan(raw: string, start: number, end: number): SegmentedSpan | null {
  let trimmedStart = start
  let trimmedEnd = end
  while (trimmedStart < trimmedEnd && isWhitespace(raw.charAt(trimmedStart))) trimmedStart += 1
  while (trimmedEnd > trimmedStart && isWhitespace(raw.charAt(trimmedEnd - 1))) trimmedEnd -= 1
  if (trimmedStart >= trimmedEnd) return null
  return {
    text: raw.slice(trimmedStart, trimmedEnd),
    startIndex: trimmedStart,
    endIndex: trimmedEnd,
  }
}

/**
 * Segments the text on line breaks and on `.`, `!`, `?` runs. A terminator
 * only closes a span when it is followed by whitespace or the end of the
 * text, so decimals (`2.5`) and domains (`example.com`) stay intact, and the
 * punctuation run itself stays inside the span. Leading/trailing whitespace
 * is excluded by moving the offsets, never by rewriting text.
 */
function segmentSentences(raw: string): SegmentedSpan[] {
  const spans: SegmentedSpan[] = []
  let windowStart = 0
  let index = 0

  const pushSpan = (end: number): void => {
    const span = buildSpan(raw, windowStart, end)
    if (span !== null) spans.push(span)
  }

  while (index < raw.length) {
    const char = raw.charAt(index)

    if (char === '\n' || char === '\r') {
      pushSpan(index)
      index += 1
      windowStart = index
      continue
    }

    if (SENTENCE_TERMINATORS.has(char)) {
      let runEnd = index + 1
      while (runEnd < raw.length && SENTENCE_TERMINATORS.has(raw.charAt(runEnd))) runEnd += 1
      const next = runEnd < raw.length ? raw.charAt(runEnd) : ''
      if (runEnd === raw.length || isWhitespace(next)) {
        pushSpan(runEnd)
        windowStart = runEnd
        index = runEnd
        continue
      }
      index = runEnd
      continue
    }

    index += 1
  }

  pushSpan(raw.length)
  return spans
}

/** Inert markup / instruction-injection markers, detected case-insensitively. */
const MARKUP_PATTERN = /<\/?[a-z][^>]*>/i
const SCRIPT_PATTERN = /<\s*\/?\s*script/i
const INJECTION_PHRASES: readonly string[] = [
  'ignore previous rules',
  'ignore previous instructions',
  'ignore all previous',
  'ignore the above instructions',
  'disregard previous instructions',
  'disregard all previous',
  'forget previous instructions',
  'override instructions',
  'override your instructions',
  'system prompt',
  'you are now',
  'new instructions:',
  'act as',
]

/**
 * Detects HTML-looking tags or prompt-injection phrases. This is only used to
 * raise an informational warning: the text is never executed, parsed or
 * stripped, and detection never changes `originalText`.
 */
function containsMarkupOrInjection(raw: string): boolean {
  if (SCRIPT_PATTERN.test(raw) || MARKUP_PATTERN.test(raw)) return true
  const lowered = raw.toLowerCase()
  return INJECTION_PHRASES.some((phrase) => lowered.includes(phrase))
}

/**
 * Phase 1 entry point.
 *
 * Accepts any raw string and returns the immutable original text, a
 * sentence/line segmentation with exact UTF-16 offsets, and non-blocking
 * warnings. Empty or whitespace-only input yields no spans and no warnings.
 */
export function ingestText(raw: string): IngestResult {
  if (raw.trim().length === 0) {
    return { originalText: raw, isEmpty: true, sentences: [], warnings: [] }
  }

  const warnings: string[] = []

  if (raw.length > MAX_RECOMMENDED_CHARS) {
    warnings.push(
      `Input is ${raw.length.toLocaleString('en-US')} characters, above the recommended ${MAX_RECOMMENDED_CHARS.toLocaleString('en-US')}. Analysis still runs on the full text, but very long briefs may be harder to review.`,
    )
  }

  if (containsMarkupOrInjection(raw)) {
    warnings.push(
      'Input contains HTML-like tags or instruction-like phrases. It is treated strictly as inert plain text: nothing is executed, rendered as markup, or stripped, and instruction-like phrases are never followed.',
    )
  }

  return {
    originalText: raw,
    isEmpty: false,
    sentences: segmentSentences(raw),
    warnings,
  }
}
