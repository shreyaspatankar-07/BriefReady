/**
 * Phase 3 — detail extraction (AGENTS.md §3, §5).
 *
 * Deterministic, pure extraction of the softer signals in a brief: conditional
 * and tentative feature clauses, vague qualifiers, confirmed core features,
 * design direction, timeline, content ownership, responsibilities, budget and
 * acceptance criteria. Every regex runs directly on the untouched
 * `originalText` so UTF-16 `match.index` offsets map verbatim back to the
 * source, and every `EvidenceQuote` is built with `createEvidenceQuote` and
 * re-validated with `filterValidEvidence`.
 *
 * Any match overlapping a span already claimed in `used` (by an earlier phase
 * or an earlier rule in this file) is skipped, and every span consumed here is
 * pushed into `used`.
 *
 * No React, no DOM, no I/O, no randomness.
 */

import type {
  EvidenceQuote,
  ItemCategoryId,
  PrimaryStatus,
  RequirementIntent,
} from '../types/review'
import { createEvidenceQuote, filterValidEvidence } from './evidence'
import { isOverlapping } from './extractCore'
import type { DraftReviewItem, OccupiedRange } from './extractCore'

interface DraftItemSeed {
  decisionCategory: ItemCategoryId
  status: PrimaryStatus
  intent: RequirementIntent | null
  label: string
  isCriticalBlocker: boolean
  evidence: EvidenceQuote[]
  clarificationQuestion?: string
}

function createDraftItem(seed: DraftItemSeed): DraftReviewItem {
  const item: DraftReviewItem = {
    decisionCategory: seed.decisionCategory,
    status: seed.status,
    intent: seed.intent,
    provenance: 'client_stated',
    lifecycle: 'active',
    label: seed.label,
    evidence: seed.evidence,
    conflictRefs: [],
    applicable: true,
    isCriticalBlocker: seed.isCriticalBlocker,
    userEdited: false,
  }
  if (seed.clarificationQuestion !== undefined) {
    item.clarificationQuestion = seed.clarificationQuestion
  }
  return item
}

/** Builds an evidence list that has passed `filterValidEvidence`. */
function evidenceFor(
  originalText: string,
  startIndex: number,
  endIndex: number,
): EvidenceQuote[] {
  const quote = createEvidenceQuote(originalText, startIndex, endIndex)
  if (quote === null) return []
  return filterValidEvidence(originalText, [quote])
}

function isWhitespace(char: string): boolean {
  return char.trim().length === 0
}

/** Trims a `[startIndex, endIndex)` window without touching the source text. */
function trimRange(
  originalText: string,
  startIndex: number,
  endIndex: number,
): OccupiedRange | null {
  let start = startIndex
  let end = endIndex
  while (start < end && isWhitespace(originalText.charAt(start))) start += 1
  while (end > start && isWhitespace(originalText.charAt(end - 1))) end -= 1
  if (start >= end) return null
  return { startIndex: start, endIndex: end }
}

/**
 * Leading function words that are not part of a feature name (for example the
 * `add` in `add payments if budget allows`). Only used to build labels; the
 * evidence quote always stays the untouched source slice.
 */
const FEATURE_LEAD_FILLERS: ReadonlySet<string> = new Set([
  'a',
  'an',
  'the',
  'some',
  'our',
  'my',
  'their',
  'your',
  'we',
  'i',
  'you',
  'they',
  'it',
  'should',
  'would',
  'could',
  'can',
  'will',
  'need',
  'needs',
  'want',
  'wants',
  'like',
  'to',
  'be',
  'also',
  'plus',
  'and',
  'or',
  'with',
  'maybe',
  'perhaps',
  'possibly',
  'might',
  'consider',
  'add',
  'adds',
  'adding',
  'include',
  'includes',
  'including',
  'optionally',
  'optional',
])

/** Strips leading filler words from a feature span for display in a label. */
function cleanFeatureText(originalText: string, span: OccupiedRange): string {
  let cursor = span.startIndex
  while (cursor < span.endIndex) {
    let wordEnd = cursor
    while (wordEnd < span.endIndex && !isWhitespace(originalText.charAt(wordEnd))) {
      wordEnd += 1
    }
    const word = originalText.slice(cursor, wordEnd).toLowerCase()
    if (!FEATURE_LEAD_FILLERS.has(word)) break
    cursor = wordEnd
    while (cursor < span.endIndex && isWhitespace(originalText.charAt(cursor))) cursor += 1
  }
  const cleaned = originalText.slice(cursor, span.endIndex).trim()
  if (cleaned.length > 0) return cleaned
  return originalText.slice(span.startIndex, span.endIndex).trim()
}

interface ClaimedMatch {
  span: OccupiedRange
  text: string
  evidence: EvidenceQuote[]
  match: RegExpMatchArray
}

/**
 * Runs `pattern` over `originalText` and claims every match that does not
 * overlap `used`, is accepted by `accept` (when given) and yields validated
 * evidence. Claimed spans are pushed into `used` in match order.
 */
function claimMatches(
  originalText: string,
  pattern: RegExp,
  used: OccupiedRange[],
  accept?: (match: RegExpMatchArray) => boolean,
): ClaimedMatch[] {
  const claimed: ClaimedMatch[] = []
  for (const match of originalText.matchAll(pattern)) {
    const matchIndex = match.index
    if (matchIndex === undefined) continue
    if (accept !== undefined && !accept(match)) continue
    const span = trimRange(originalText, matchIndex, matchIndex + match[0].length)
    if (span === null) continue
    if (isOverlapping(span.startIndex, span.endIndex, used)) continue
    const evidence = evidenceFor(originalText, span.startIndex, span.endIndex)
    if (evidence.length === 0) continue
    used.push(span)
    claimed.push({
      span,
      text: originalText.slice(span.startIndex, span.endIndex),
      evidence,
      match,
    })
  }
  return claimed
}

/** Step 1 — conditional clauses: `... if budget allows`, `depending on budget`, ... */
const CONDITION_SOURCE =
  String.raw`\b(?:if\s+(?:the\s+)?budget\s+allows|depending\s+on\s+(?:(?:the|our|their|your)\s+)?budget|if\s+time\s+allows|subject\s+to\s+(?:the\s+)?budget)\b`

const SENTENCE_BOUNDARY = /[.!?\n]/
const CLAUSE_BOUNDARY = /[.,;!?\n]/

/** Feature phrase directly after a condition (when nothing precedes it). */
const TRAILING_FEATURE_SOURCE = String.raw`^\s*(?:,\s*)?([^.,;!?\n]+)`

/**
 * Finds the feature phrase paired with a condition. The phrase is the clause
 * text before the condition, or after it when nothing precedes; the returned
 * span only covers the feature, never the condition itself.
 */
function findConditionFeatureSpan(
  originalText: string,
  conditionStart: number,
  conditionEnd: number,
): OccupiedRange | null {
  let sentenceStart = 0
  for (let i = conditionStart - 1; i >= 0; i -= 1) {
    if (SENTENCE_BOUNDARY.test(originalText.charAt(i))) {
      sentenceStart = i + 1
      break
    }
  }
  let beforeStart = sentenceStart
  for (let i = conditionStart - 1; i >= beforeStart; i -= 1) {
    if (CLAUSE_BOUNDARY.test(originalText.charAt(i))) {
      beforeStart = i + 1
      break
    }
  }
  const before = trimRange(originalText, beforeStart, conditionStart)
  if (before !== null) {
    const beforeSlice = originalText.slice(before.startIndex, before.endIndex)
    const leadingFiller =
      /^\s*(?:(?:maybe|might|could|can|will|should|would|we|i|also|please|then|and|or|add|adds|include|includes|consider)\b[\s,]*)+/i
    const fillerMatch = leadingFiller.exec(beforeSlice)
    const candidateStart =
      fillerMatch !== null ? before.startIndex + fillerMatch[0].length : before.startIndex
    const candidate = trimRange(originalText, candidateStart, before.endIndex)
    if (candidate !== null) return candidate
  }
  let sentenceEnd = originalText.length
  for (let i = conditionEnd; i < originalText.length; i += 1) {
    if (SENTENCE_BOUNDARY.test(originalText.charAt(i))) {
      sentenceEnd = i
      break
    }
  }
  const after = trimRange(originalText, conditionEnd, sentenceEnd)
  if (after === null) return null
  const afterPattern = new RegExp(TRAILING_FEATURE_SOURCE, 'i')
  const afterMatch = afterPattern.exec(originalText.slice(after.startIndex, after.endIndex))
  if (afterMatch === null) return null
  const capture = after.startIndex + afterMatch[0].length - afterMatch[1].length
  return trimRange(originalText, capture, after.endIndex)
}

function conditionQualifier(conditionText: string): string {
  const lower = conditionText.toLowerCase()
  if (lower.includes('budget')) return 'budget-dependent'
  if (lower.includes('time')) return 'time-dependent'
  return 'condition-dependent'
}

function extractConditionals(originalText: string, used: OccupiedRange[]): DraftReviewItem[] {
  const items: DraftReviewItem[] = []
  const pattern = new RegExp(CONDITION_SOURCE, 'gi')
  for (const match of originalText.matchAll(pattern)) {
    const conditionStart = match.index
    if (conditionStart === undefined) continue
    const conditionEnd = conditionStart + match[0].length
    if (isOverlapping(conditionStart, conditionEnd, used)) continue
    const conditionEvidence = evidenceFor(originalText, conditionStart, conditionEnd)
    if (conditionEvidence.length === 0) continue

    const conditionText = originalText.slice(conditionStart, conditionEnd)
    const featureSpan = findConditionFeatureSpan(originalText, conditionStart, conditionEnd)
    const featureEvidence =
      featureSpan === null
        ? []
        : evidenceFor(originalText, featureSpan.startIndex, featureSpan.endIndex)

    if (featureSpan !== null && featureEvidence.length > 0) {
      const fullSpan = trimRange(
        originalText,
        Math.min(featureSpan.startIndex, conditionStart),
        Math.max(featureSpan.endIndex, conditionEnd),
      )
      if (fullSpan !== null) used.push(fullSpan)
      else used.push({ startIndex: conditionStart, endIndex: conditionEnd })
      const featureText = cleanFeatureText(originalText, featureSpan)
      items.push(
        createDraftItem({
          decisionCategory: 'core_features',
          status: 'unclear',
          intent: 'conditional',
          label: `Conditional feature: ${featureText} (${conditionQualifier(conditionText)})`,
          isCriticalBlocker: true,
          evidence: featureEvidence,
        }),
      )
    } else {
      used.push({ startIndex: conditionStart, endIndex: conditionEnd })
    }

    if (conditionText.toLowerCase().includes('budget')) {
      items.push(
        createDraftItem({
          decisionCategory: 'constraints_budget',
          status: 'unclear',
          intent: 'conditional',
          label: 'Conditional budget constraint',
          isCriticalBlocker: false,
          evidence: conditionEvidence,
        }),
      )
    }
  }
  return items
}

/** Step 2 — tentative clauses. Capture group 1 is the tentative feature. */
const TENTATIVE_SOURCES: readonly string[] = [
  String.raw`\b(?:maybe\s+add|might\s+add|nice\s+to\s+have)\s+([^.,;!?\n]+)`,
  String.raw`\bpossibly\s+([^.,;!?\n]+)`,
]

/** Trailing filler words dropped from tentative feature labels. */
const FEATURE_TRAIL_FILLERS: readonly string[] = [
  'if',
  'when',
  'as',
  'well',
  'too',
  'please',
  'later',
  'eventually',
]

function trimFeatureTail(feature: string): string {
  const words = feature.trim().split(/\s+/)
  while (words.length > 1) {
    const last = (words[words.length - 1] ?? '').toLowerCase()
    if (FEATURE_TRAIL_FILLERS.includes(last)) words.pop()
    else break
  }
  return words.join(' ').trim()
}

function extractTentatives(originalText: string, used: OccupiedRange[]): DraftReviewItem[] {
  const items: DraftReviewItem[] = []
  for (const source of TENTATIVE_SOURCES) {
    const pattern = new RegExp(source, 'gid')
    for (const match of originalText.matchAll(pattern)) {
      const matchIndex = match.index
      if (matchIndex === undefined) continue
      const matchEnd = matchIndex + match[0].length
      if (isOverlapping(matchIndex, matchEnd, used)) continue
      const captureIndices = match.indices?.[1]
      if (captureIndices === undefined) {
        used.push({ startIndex: matchIndex, endIndex: matchEnd })
        continue
      }
      const featureSpan = trimRange(originalText, captureIndices[0], captureIndices[1])
      if (featureSpan === null) {
        used.push({ startIndex: matchIndex, endIndex: matchEnd })
        continue
      }
      const evidence = evidenceFor(
        originalText,
        featureSpan.startIndex,
        featureSpan.endIndex,
      )
      const fullSpan = trimRange(originalText, matchIndex, matchEnd)
      used.push(fullSpan ?? { startIndex: matchIndex, endIndex: matchEnd })
      if (evidence.length === 0) continue
      const featureText = trimFeatureTail(cleanFeatureText(originalText, featureSpan))
      if (featureText.length === 0) continue
      items.push(
        createDraftItem({
          decisionCategory: 'core_features',
          status: 'unclear',
          intent: 'tentative',
          label: `Tentative feature: ${featureText}`,
          isCriticalBlocker: true,
          evidence,
        }),
      )
    }
  }
  return items
}

/** Step 3 — vague qualifier on an otherwise confirmed feature. */
const VAGUE_QUALIFIER_SOURCE = String.raw`\bsimple\s+(admin\s+panel)\b`

function extractVagueQualifiers(originalText: string, used: OccupiedRange[]): DraftReviewItem[] {
  const items: DraftReviewItem[] = []
  const pattern = new RegExp(VAGUE_QUALIFIER_SOURCE, 'gid')
  for (const match of originalText.matchAll(pattern)) {
    const matchIndex = match.index
    if (matchIndex === undefined) continue
    const matchEnd = matchIndex + match[0].length
    if (isOverlapping(matchIndex, matchEnd, used)) continue
    const fullEvidence = evidenceFor(originalText, matchIndex, matchEnd)
    if (fullEvidence.length === 0) continue
    const panelIndices = match.indices?.[1]
    const panelEvidence =
      panelIndices === undefined
        ? []
        : evidenceFor(originalText, panelIndices[0], panelIndices[1])
    used.push({ startIndex: matchIndex, endIndex: matchEnd })

    if (panelEvidence.length > 0) {
      items.push(
        createDraftItem({
          decisionCategory: 'core_features',
          status: 'confirmed',
          intent: 'inclusion',
          label: 'Admin panel (existence confirmed)',
          isCriticalBlocker: false,
          evidence: panelEvidence,
        }),
      )
    }
    const qualifierEvidence = evidenceFor(originalText, matchIndex, matchEnd)
    items.push(
      createDraftItem({
        decisionCategory: 'core_features',
        status: 'unclear',
        intent: 'inclusion',
        label: 'Unclear scope: "simple" admin panel',
        isCriticalBlocker: true,
        evidence: qualifierEvidence.length > 0 ? qualifierEvidence : fullEvidence,
      }),
    )
  }
  return items
}

/** Step 4 — confirmed core features (longest phrases first). */
const CORE_FEATURE_SOURCE = String.raw`\b(?:contact\s+form|admin\s+panel|stripe\s+checkout|stripe\s+payments|offline\s+mode|product\s+catalog|shopping\s+cart|order\s+management|checkout|stripe|paypal|cart|payments|payment|shipping|inventory|tax|login|chatbot|blog)\b`

function extractCoreFeatures(originalText: string, used: OccupiedRange[]): DraftReviewItem[] {
  const items: DraftReviewItem[] = []
  const pattern = new RegExp(CORE_FEATURE_SOURCE, 'gi')
  for (const claimed of claimMatches(originalText, pattern, used)) {
    items.push(
      createDraftItem({
        decisionCategory: 'core_features',
        status: 'confirmed',
        intent: 'inclusion',
        label: `Feature: ${claimed.text}`,
        isCriticalBlocker: false,
        evidence: claimed.evidence,
      }),
    )
  }
  return items
}

/** Step 5 — design direction words, including standalone `simple`. */
const DESIGN_DIRECTION_SOURCE = String.raw`\b(?:apple-like|modern|clean|minimal|sleek|simple)\b`

const DESIGN_QUESTION =
  'What does this design direction mean for you — could you share reference examples or a site/brand you like?'

function extractDesignDirection(originalText: string, used: OccupiedRange[]): DraftReviewItem[] {
  const items: DraftReviewItem[] = []
  const pattern = new RegExp(DESIGN_DIRECTION_SOURCE, 'gi')
  for (const claimed of claimMatches(originalText, pattern, used)) {
    items.push(
      createDraftItem({
        decisionCategory: 'design_direction',
        status: 'unclear',
        intent: null,
        label: `Design direction: ${claimed.text}`,
        isCriticalBlocker: false,
        evidence: claimed.evidence,
        clarificationQuestion: DESIGN_QUESTION,
      }),
    )
  }
  return items
}

/** Step 6 — timeline: vague words, relative phrases, explicit dates/durations. */
const TIMELINE_VAGUE_SOURCE = String.raw`\b(?:asap|quickly|soon|urgent|fast)\b`

const TIMELINE_RELATIVE_SOURCE = String.raw`\b(?:next\s+friday|next\s+week|this\s+month|tomorrow|next\s+month)\b`

const TIMELINE_EXPLICIT_SOURCE = String.raw`\b(?:(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}|\d{4}-\d{2}-\d{2}|\d+\s+(?:days|weeks|months))\b`

const TIMELINE_QUESTION =
  'What is the exact calendar date this needs to be delivered by (and any fixed launch date)?'

function extractTimeline(originalText: string, used: OccupiedRange[]): DraftReviewItem[] {
  const items: DraftReviewItem[] = []

  const vaguePattern = new RegExp(TIMELINE_VAGUE_SOURCE, 'gi')
  for (const claimed of claimMatches(originalText, vaguePattern, used)) {
    items.push(
      createDraftItem({
        decisionCategory: 'timeline',
        status: 'unclear',
        intent: null,
        label: `Vague timeline: ${claimed.text}`,
        isCriticalBlocker: true,
        evidence: claimed.evidence,
        clarificationQuestion: TIMELINE_QUESTION,
      }),
    )
  }

  const relativePattern = new RegExp(TIMELINE_RELATIVE_SOURCE, 'gi')
  for (const claimed of claimMatches(originalText, relativePattern, used)) {
    items.push(
      createDraftItem({
        decisionCategory: 'timeline',
        status: 'unclear',
        intent: null,
        label: `Relative deadline: ${claimed.text}`,
        isCriticalBlocker: true,
        evidence: claimed.evidence,
        clarificationQuestion: TIMELINE_QUESTION,
      }),
    )
  }

  const explicitPattern = new RegExp(TIMELINE_EXPLICIT_SOURCE, 'gi')
  for (const claimed of claimMatches(originalText, explicitPattern, used)) {
    items.push(
      createDraftItem({
        decisionCategory: 'timeline',
        status: 'confirmed',
        intent: 'inclusion',
        label: `Timeline: ${claimed.text}`,
        isCriticalBlocker: false,
        evidence: claimed.evidence,
      }),
    )
  }

  return items
}

/** Step 7 — content ownership: uncertain statements first, then explicit ones. */
const OWNERSHIP_UNCERTAIN_SOURCES: readonly string[] = [
  String.raw`\b(?:might|maybe)\s+provide[^.,;!?\n]*`,
  String.raw`\bprobably\s+(?:provide|send)[^.,;!?\n]*`,
]

const OWNERSHIP_EXPLICIT_SOURCE = String.raw`\b(?:we|our team|client)\s+will\s+(?:provide|supply|send)[^.,;!?\n]*`

function extractContentOwnership(originalText: string, used: OccupiedRange[]): DraftReviewItem[] {
  const items: DraftReviewItem[] = []

  for (const source of OWNERSHIP_UNCERTAIN_SOURCES) {
    const pattern = new RegExp(source, 'gi')
    for (const claimed of claimMatches(originalText, pattern, used)) {
      items.push(
        createDraftItem({
          decisionCategory: 'content_ownership',
          status: 'unclear',
          intent: null,
          label: `Uncertain content ownership: ${claimed.text}`,
          isCriticalBlocker: false,
          evidence: claimed.evidence,
        }),
      )
    }
  }

  const explicitPattern = new RegExp(OWNERSHIP_EXPLICIT_SOURCE, 'gi')
  for (const claimed of claimMatches(originalText, explicitPattern, used)) {
    items.push(
      createDraftItem({
        decisionCategory: 'content_ownership',
        status: 'confirmed',
        intent: 'inclusion',
        label: `Content owner: ${claimed.text}`,
        isCriticalBlocker: false,
        evidence: claimed.evidence,
      }),
    )
  }

  return items
}

/** Step 8 — explicit owner statements for hosting, domain, deploy and upkeep. */
const RESPONSIBILITY_ITEM = String.raw`(?:hosting|domain|deploy(?:ment)?|app\s+store\s+publishing|maintenance)`

const RESPONSIBILITY_SOURCES: readonly string[] = [
  String.raw`\b(?:we|our team|client)\s+(?:will\s+)?(?:handle|handles|manage|manages|provide|provides|take\s+care\s+of|do|does|own|owns|cover|covers)\b[^.,;!?\n]*\b` +
    RESPONSIBILITY_ITEM +
    String.raw`\b`,
  String.raw`\b` +
    RESPONSIBILITY_ITEM +
    String.raw`\s+(?:is|will\s+be)\s+(?:handled|managed|provided|done|covered)\s+by\s+(?:us|our\s+team|the\s+client|client)\b`,
  String.raw`\b(?:we|our team|client)\s+(?:will\s+)?(?:host|deploy|maintain|publish)\b[^.,;!?\n]*`,
]

function extractResponsibilities(originalText: string, used: OccupiedRange[]): DraftReviewItem[] {
  const items: DraftReviewItem[] = []
  for (const source of RESPONSIBILITY_SOURCES) {
    const pattern = new RegExp(source, 'gi')
    for (const claimed of claimMatches(originalText, pattern, used)) {
      items.push(
        createDraftItem({
          decisionCategory: 'responsibilities',
          status: 'confirmed',
          intent: 'inclusion',
          label: `Responsibility: ${claimed.text}`,
          isCriticalBlocker: false,
          evidence: claimed.evidence,
        }),
      )
    }
  }
  return items
}

/** Step 9 — budget: explicit amounts first, vague wording second (never invented). */
const BUDGET_EXPLICIT_SOURCE = String.raw`(?:[\$₹€£]\s?\d[\d,]*(?:\.\d+)?(?:\s*-\s*[\$₹€£]?\d[\d,]*)?|\b\d+k\s*-\s*\d+k\b)`

const BUDGET_AMOUNT = String.raw`(?:low|flexible|tight|limited)(?:\s+and\s+flexible)?`

const BUDGET_VAGUE_SOURCE = String.raw`\b(?:(?:low|tight)\s+budget|budget\s+is\s+` +
  BUDGET_AMOUNT +
  String.raw`|` +
  BUDGET_AMOUNT +
  String.raw`\s+(?:budget|range))`

const BUDGET_VAGUE_FALLBACK_SOURCE = String.raw`\b` + BUDGET_AMOUNT + String.raw`\b`

function extractBudget(originalText: string, used: OccupiedRange[]): DraftReviewItem[] {
  const items: DraftReviewItem[] = []

  const explicitPattern = new RegExp(BUDGET_EXPLICIT_SOURCE, 'gi')
  for (const claimed of claimMatches(originalText, explicitPattern, used)) {
    const cleanBudget = claimed.text.replace(/[.,;:)]+$/, '')
    items.push(
      createDraftItem({
        decisionCategory: 'constraints_budget',
        status: 'confirmed',
        intent: 'inclusion',
        label: `Budget: ${cleanBudget}`,
        isCriticalBlocker: false,
        evidence: claimed.evidence,
      }),
    )
  }

  const vaguePattern = new RegExp(BUDGET_VAGUE_SOURCE, 'gi')
  for (const claimed of claimMatches(originalText, vaguePattern, used)) {
    items.push(
      createDraftItem({
        decisionCategory: 'constraints_budget',
        status: 'unclear',
        intent: null,
        label: `Vague budget: ${claimed.text}`,
        isCriticalBlocker: false,
        evidence: claimed.evidence,
      }),
    )
  }

  const fallbackPattern = new RegExp(BUDGET_VAGUE_FALLBACK_SOURCE, 'gi')
  for (const claimed of claimMatches(originalText, fallbackPattern, used)) {
    items.push(
      createDraftItem({
        decisionCategory: 'constraints_budget',
        status: 'unclear',
        intent: null,
        label: `Vague budget: ${claimed.text}`,
        isCriticalBlocker: false,
        evidence: claimed.evidence,
      }),
    )
  }

  return items
}

/** Step 10 — acceptance criteria, file formats and revision counts. */
const ACCEPTANCE_SOURCES: readonly string[] = [
  String.raw`\b(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s+revisions?\b`,
  String.raw`\bsvg\s+and\s+pdf\b`,
  String.raw`\bin\s+(?:svg|pdf)\b`,
  String.raw`\bacceptance\s+criteria\b`,
  String.raw`\bsign[-\s]?off\b`,
]

function extractAcceptanceCriteria(
  originalText: string,
  used: OccupiedRange[],
): DraftReviewItem[] {
  const items: DraftReviewItem[] = []
  for (const source of ACCEPTANCE_SOURCES) {
    const pattern = new RegExp(source, 'gi')
    for (const claimed of claimMatches(originalText, pattern, used)) {
      items.push(
        createDraftItem({
          decisionCategory: 'acceptance_criteria',
          status: 'confirmed',
          intent: 'inclusion',
          label: `Acceptance criterion: ${claimed.text}`,
          isCriticalBlocker: false,
          evidence: claimed.evidence,
        }),
      )
    }
  }
  return items
}

/**
 * Extracts detail items in fixed order: conditional clauses, tentative
 * clauses, vague qualifiers, confirmed core features, design direction,
 * timeline, content ownership, responsibilities, budget and acceptance
 * criteria. `used` is updated in place so later rules skip every span already
 * claimed here or by earlier phases.
 */
export function extractDetailItems(
  originalText: string,
  used: OccupiedRange[],
): DraftReviewItem[] {
  const items: DraftReviewItem[] = []

  items.push(...extractConditionals(originalText, used))
  items.push(...extractTentatives(originalText, used))
  items.push(...extractVagueQualifiers(originalText, used))
  items.push(...extractCoreFeatures(originalText, used))
  items.push(...extractDesignDirection(originalText, used))
  items.push(...extractTimeline(originalText, used))
  items.push(...extractContentOwnership(originalText, used))
  items.push(...extractResponsibilities(originalText, used))
  items.push(...extractBudget(originalText, used))
  items.push(...extractAcceptanceCriteria(originalText, used))

  return items
}
