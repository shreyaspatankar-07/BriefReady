/**
 * Phase 5 — extraction audit (AGENTS.md §3, §5).
 *
 * Deterministic, pure-function consistency checks over the items produced by
 * `extractItems`: a stated page count that disagrees with the listed page
 * names, a feature that is both included and excluded, two different explicit
 * deadlines, and an explicit scope revision. Items are cloned first — the
 * caller's array and objects are never mutated — and every conflict carries
 * only evidence quotes that pass `filterValidEvidence` against the untouched
 * `originalText`. Offsets are UTF-16 code unit indices throughout.
 *
 * No React, no DOM, no I/O, no randomness.
 */

import type { ConflictFlag, EvidenceQuote, ReviewItem } from '../types/review'
import { createEvidenceQuote, filterValidEvidence } from './evidence'
import type { OccupiedRange } from './extractCore'
import { isOverlapping, wordToNumber } from './extractCore'

/** A stated page count such as `four-page` or `three pages`. */
const PAGE_COUNT_SOURCE = String.raw`\b(one|two|three|four|five|six|seven|eight|nine|ten|\d+)[\s-]+pages?\b`

/** Page names that may be listed explicitly, for example after a colon. */
const PAGE_NAME_SOURCE = String.raw`\b(?:home|about|services|pricing|contact|faq|blog|shop)\b`

/** Feature words that can plausibly be both included and excluded. */
const SHARED_FEATURES: readonly string[] = [
  'contact form',
  'admin panel',
  'payments',
  'login',
  'chatbot',
  'blog',
]

/** Explicit timeline dates: `<Month> <day>` or `YYYY-MM-DD`. */
const EXPLICIT_DATE_PATTERN =
  /^(?:(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d{1,2}|\d{4}-\d{2}-\d{2})$/i

/** A stated page count located in the original text. */
interface PageCountHit {
  startIndex: number
  endIndex: number
  count: number
}

/** One page-name occurrence located in the original text. */
interface PageNameHit {
  startIndex: number
  endIndex: number
  name: string
}

/** An active inclusion item alongside its re-validated evidence quotes. */
interface InclusionCandidate {
  item: ReviewItem
  quotes: EvidenceQuote[]
}

function cloneQuote(quote: EvidenceQuote): EvidenceQuote {
  return { quote: quote.quote, startIndex: quote.startIndex, endIndex: quote.endIndex }
}

function escapeLiteral(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Whole-word, whitespace-tolerant pattern for a multi-word feature name. */
function featurePattern(feature: string): RegExp {
  const body = feature
    .trim()
    .split(/\s+/)
    .map(escapeLiteral)
    .join('\\s+')
  return new RegExp(`\\b${body}\\b`, 'i')
}

/** Returns re-validated clones of every quote that still matches the text. */
function validQuotes(originalText: string, quotes: readonly EvidenceQuote[]): EvidenceQuote[] {
  return filterValidEvidence(originalText, [...quotes]).map(cloneQuote)
}

/** Builds a validated quote for a raw span, or `null` when it does not hold. */
function quoteForSpan(
  originalText: string,
  startIndex: number,
  endIndex: number,
): EvidenceQuote | null {
  const created = createEvidenceQuote(originalText, startIndex, endIndex)
  if (created === null) return null
  const valid = filterValidEvidence(originalText, [created])
  return valid.length === 0 ? null : cloneQuote(created)
}

/** Deep-enough clone: arrays and quote objects are new, the input is untouched. */
function cloneItem(originalText: string, item: ReviewItem): ReviewItem {
  const clone: ReviewItem = {
    id: item.id,
    decisionCategory: item.decisionCategory,
    status: item.status,
    intent: item.intent,
    provenance: item.provenance,
    lifecycle: item.lifecycle,
    label: item.label,
    evidence: validQuotes(originalText, item.evidence),
    conflictRefs: [...item.conflictRefs],
    applicable: item.applicable,
    isCriticalBlocker: item.isCriticalBlocker,
    userEdited: item.userEdited,
  }
  if (item.detail !== undefined) clone.detail = item.detail
  if (item.clarificationQuestion !== undefined) {
    clone.clarificationQuestion = item.clarificationQuestion
  }
  return clone
}

function markConflicting(item: ReviewItem, conflictId: string): void {
  item.lifecycle = 'conflicting'
  item.status = 'unclear'
  item.isCriticalBlocker = true
  if (!item.conflictRefs.includes(conflictId)) item.conflictRefs.push(conflictId)
}

function nextConflictId(conflicts: readonly ConflictFlag[]): string {
  return `conflict-${conflicts.length + 1}`
}

/** Does this item's label or a verbatim quote mention the feature? */
function itemMentions(item: ReviewItem, pattern: RegExp): boolean {
  if (pattern.test(item.label)) return true
  return item.evidence.some((quote) => pattern.test(quote.quote))
}

/**
 * 1. `page_count_mismatch` — a stated page count that disagrees with the
 * number of distinct page names listed in the brief. Skipped entirely when a
 * `superseded` scope item already explains a revision.
 */
function detectPageCountMismatch(
  originalText: string,
  items: ReviewItem[],
  conflicts: ConflictFlag[],
): void {
  const supersededScope = items.filter(
    (item) => item.decisionCategory === 'scope_pages' && item.lifecycle === 'superseded',
  )
  const explainsRevision = supersededScope.some(
    (item) =>
      /^superseded scope/i.test(item.label) ||
      item.evidence.some(
        (quote) => /\boriginally\b/i.test(quote.quote) && /\bnow\b/i.test(quote.quote),
      ),
  )
  if (explainsRevision) return

  const revisionSpans: OccupiedRange[] = supersededScope.flatMap((item) =>
    item.evidence.map((quote) => ({ startIndex: quote.startIndex, endIndex: quote.endIndex })),
  )

  const countHits: PageCountHit[] = []
  const countPattern = new RegExp(PAGE_COUNT_SOURCE, 'gi')
  for (const match of originalText.matchAll(countPattern)) {
    const startIndex = match.index
    if (startIndex === undefined) continue
    const endIndex = startIndex + match[0].length
    if (isOverlapping(startIndex, endIndex, revisionSpans)) continue
    const count = wordToNumber(match[1])
    if (count === null) continue
    countHits.push({ startIndex, endIndex, count })
  }
  if (countHits.length === 0) return

  const activeScopeQuotes = items
    .filter((item) => item.decisionCategory === 'scope_pages' && item.lifecycle === 'active')
    .flatMap((item) => item.evidence)
  const preferred = countHits.find((hit) =>
    activeScopeQuotes.some(
      (quote) => hit.startIndex < quote.endIndex && hit.endIndex > quote.startIndex,
    ),
  )
  const chosen = preferred ?? countHits[0]

  const nameHits: PageNameHit[] = []
  const afterCount = originalText.slice(chosen.endIndex)
  const parenMatch = /\(([^)]+)\)/.exec(afterCount)
  const searchBase = parenMatch ? parenMatch[1] : originalText
  const searchOffset = parenMatch
    ? chosen.endIndex + parenMatch.index + 1
    : 0
  const namePattern = new RegExp(PAGE_NAME_SOURCE, 'gi')
  for (const match of searchBase.matchAll(namePattern)) {
    const startIndex = match.index
    if (startIndex === undefined) continue
    nameHits.push({
      startIndex: searchOffset + startIndex,
      endIndex: searchOffset + startIndex + match[0].length,
      name: match[0].toLowerCase(),
    })
  }
  if (nameHits.length === 0) return

  const distinctNames = new Set(nameHits.map((hit) => hit.name))
  const listedCount = distinctNames.size
  if (listedCount < 2) return

  const first = nameHits[0]
  const last = nameHits[nameHits.length - 1]
  const listedQuote = quoteForSpan(originalText, first.startIndex, last.endIndex)
  if (listedQuote === null) return

  const statedQuote = quoteForSpan(originalText, chosen.startIndex, chosen.endIndex)
  if (statedQuote === null) return

  if (chosen.count === listedCount) return

  const conflictId = nextConflictId(conflicts)
  conflicts.push({
    id: conflictId,
    kind: 'page_count_mismatch',
    severity: 'blocker',
    summary: `Stated page count "${statedQuote.quote}" does not match the ${listedCount} pages listed ("${listedQuote.quote}").`,
    evidence: [statedQuote, listedQuote],
    decisionCategory: 'scope_pages',
    resolutionQuestion: `The brief states "${statedQuote.quote}" but lists ${listedCount} pages ("${listedQuote.quote}"). Which page count is correct, and which pages are in scope?`,
  })

  for (const item of items) {
    if (item.decisionCategory !== 'scope_pages' || item.lifecycle !== 'active') continue
    const overlapsStated = item.evidence.some(
      (quote) => chosen.startIndex < quote.endIndex && chosen.endIndex > quote.startIndex,
    )
    if (!overlapsStated) continue
    markConflicting(item, conflictId)
  }
}

/**
 * 2. `inclusion_exclusion` — the same core feature is both included and
 * excluded by active items. Both sides are re-marked as conflicting.
 */
function detectInclusionExclusion(
  originalText: string,
  items: ReviewItem[],
  conflicts: ConflictFlag[],
): void {
  const exclusions = items.filter(
    (item) =>
      item.decisionCategory === 'core_features' &&
      item.intent === 'exclusion' &&
      item.lifecycle === 'active',
  )
  const inclusions: InclusionCandidate[] = items
    .filter(
      (item) =>
        item.decisionCategory === 'core_features' &&
        item.intent === 'inclusion' &&
        item.lifecycle === 'active',
    )
    .map((item) => ({ item, quotes: validQuotes(originalText, item.evidence) }))

  for (const exclusion of exclusions) {
    if (exclusion.lifecycle !== 'active') continue
    const exclusionQuotes = validQuotes(originalText, exclusion.evidence)
    if (exclusionQuotes.length === 0) continue
    for (const feature of SHARED_FEATURES) {
      const pattern = featurePattern(feature)
      if (!itemMentions(exclusion, pattern)) continue
      const partner = inclusions.find(
        (candidate) =>
          candidate.item.lifecycle === 'active' &&
          candidate.quotes.length > 0 &&
          itemMentions(candidate.item, pattern),
      )
      if (partner === undefined) continue
      const exclusionQuote = exclusionQuotes[0]
      const inclusionQuote = partner.quotes[0]
      const conflictId = nextConflictId(conflicts)
      conflicts.push({
        id: conflictId,
        kind: 'inclusion_exclusion',
        severity: 'blocker',
        summary: `The brief excludes "${exclusionQuote.quote}" but also includes "${inclusionQuote.quote}" (${feature}).`,
        evidence: [inclusionQuote, exclusionQuote],
        decisionCategory: 'core_features',
        resolutionQuestion: `The brief says "${exclusionQuote.quote}" but also "${inclusionQuote.quote}". Is ${feature} in scope or excluded?`,
      })
      markConflicting(exclusion, conflictId)
      markConflicting(partner.item, conflictId)
      break
    }

    if (exclusion.lifecycle !== 'active') continue
    const SEMANTIC_PAIRS: ReadonlyArray<{
      label: string
      excludePattern: RegExp
      includePattern: RegExp
    }> = [
      {
        label: 'e-commerce / payment processing',
        excludePattern: /\b(?:e-?commerce|payment\s+processing|payments?)\b/i,
        includePattern: /\b(?:stripe|paypal|checkout|payment)\b/i,
      },
    ]
    for (const pair of SEMANTIC_PAIRS) {
      if (!itemMentions(exclusion, pair.excludePattern)) continue
      const partner = inclusions.find(
        (candidate) =>
          candidate.item.lifecycle === 'active' &&
          candidate.quotes.length > 0 &&
          itemMentions(candidate.item, pair.includePattern),
      )
      if (partner === undefined) continue
      const exclusionQuote = exclusionQuotes[0]
      const inclusionQuote = partner.quotes[0]
      const conflictId = nextConflictId(conflicts)
      conflicts.push({
        id: conflictId,
        kind: 'inclusion_exclusion',
        severity: 'blocker',
        summary: `The brief excludes "${exclusionQuote.quote}" but also includes "${inclusionQuote.quote}" (${pair.label}).`,
        evidence: [inclusionQuote, exclusionQuote],
        decisionCategory: 'core_features',
        resolutionQuestion: `The brief says "${exclusionQuote.quote}" but also "${inclusionQuote.quote}". Is ${pair.label} in scope or excluded?`,
      })
      markConflicting(exclusion, conflictId)
      markConflicting(partner.item, conflictId)
      break
    }
  }
}

/**
 * 3. `deadline_conflict` — two distinct explicit dates appear in timeline
 * items. A non-blocking warning asking whether the second supersedes the
 * first; the timeline items themselves are left untouched.
 */
function detectDeadlineConflict(
  originalText: string,
  items: ReviewItem[],
  conflicts: ConflictFlag[],
): void {
  const dates: EvidenceQuote[] = []
  const seen = new Set<string>()
  for (const item of items) {
    if (item.decisionCategory !== 'timeline') continue
    for (const quote of validQuotes(originalText, item.evidence)) {
      if (
        !EXPLICIT_DATE_PATTERN.test(quote.quote) &&
        !/\b\d+\s+(?:days?|weeks?|months?)\b/i.test(quote.quote)
      ) {
        continue
      }
      const key = quote.quote.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      dates.push(quote)
    }
  }
  if (dates.length < 2) return

  const quotedList = dates.map((d) => `"${d.quote}"`).join(', ')
  const first = dates[0]
  const second = dates[1]
  const conflictId = nextConflictId(conflicts)
  conflicts.push({
    id: conflictId,
    kind: 'deadline_conflict',
    severity: 'warning',
    summary: `Conflicting deadlines stated: ${quotedList}.`,
    evidence: dates,
    decisionCategory: 'timeline',
    resolutionQuestion: `The brief states multiple deadlines (${quotedList}). Does "${second.quote}" supersede "${first.quote}"?`,
  })
}

function detectBudgetConflict(
  originalText: string,
  items: ReviewItem[],
  conflicts: ConflictFlag[],
): void {
  const amounts: EvidenceQuote[] = []
  const seen = new Set<string>()
  for (const item of items) {
    if (item.decisionCategory !== 'constraints_budget') continue
    if (item.status !== 'confirmed') continue
    for (const quote of validQuotes(originalText, item.evidence)) {
      const normalized = quote.quote.replace(/[.,;:)]+$/, '').toLowerCase()
      if (!normalized.includes('$') && !/\b(?:usd|eur|gbp)\b/i.test(normalized)) {
        continue
      }
      if (seen.has(normalized)) continue
      seen.add(normalized)
      amounts.push(quote)
    }
  }
  if (amounts.length < 2) return

  const first = amounts[0]
  const second = amounts[1]
  const between = originalText.slice(first.endIndex, second.startIndex)
  if (/^\s*(?:-|–|—|to)\s*$/i.test(between)) return

  const conflictId = nextConflictId(conflicts)
  conflicts.push({
    id: conflictId,
    kind: 'revision_detected',
    severity: 'warning',
    summary: `Conflicting budgets stated: "${first.quote}" and "${second.quote}".`,
    evidence: [first, second],
    decisionCategory: 'constraints_budget',
    resolutionQuestion: `The brief mentions both "${first.quote}" and "${second.quote}". Which budget ceiling applies?`,
  })
}

/**
 * 4. `revision_detected` — surfaces an explicit "originally X pages, now Y
 * pages" revision as a warning conflict citing the superseded quote.
 */
function detectRevision(
  originalText: string,
  items: ReviewItem[],
  conflicts: ConflictFlag[],
): void {
  for (const item of items) {
    if (item.decisionCategory !== 'scope_pages' || item.lifecycle !== 'superseded') continue
    const quotes = validQuotes(originalText, item.evidence)
    if (quotes.length === 0) continue
    const cited = quotes[0]
    const conflictId = nextConflictId(conflicts)
    conflicts.push({
      id: conflictId,
      kind: 'revision_detected',
      severity: 'warning',
      summary: `Scope revision detected in the brief: "${cited.quote}".`,
      evidence: quotes,
      decisionCategory: 'scope_pages',
      resolutionQuestion: `The brief revises its page scope ("${cited.quote}"). Confirm the revised count is final and the earlier count no longer applies.`,
    })
  }
}

/**
 * Audits extracted items for internal contradictions and revisions.
 *
 * The input items are cloned, so neither the array nor any item/evidence
 * object the caller passed in is mutated. Conflicts are produced in a fixed
 * order (page count mismatch, inclusion/exclusion, deadline conflict, scope
 * revision) with deterministic ids `conflict-1`, `conflict-2`, ...; any
 * conflict whose evidence does not validate against `originalText` is omitted
 * entirely rather than emitted with partial quotes.
 */
export function auditExtraction(
  originalText: string,
  items: ReviewItem[],
): { items: ReviewItem[]; conflicts: ConflictFlag[] } {
  const auditedItems = items.map((item) => cloneItem(originalText, item))
  const conflicts: ConflictFlag[] = []

  detectPageCountMismatch(originalText, auditedItems, conflicts)
  detectInclusionExclusion(originalText, auditedItems, conflicts)
  detectDeadlineConflict(originalText, auditedItems, conflicts)
  detectRevision(originalText, auditedItems, conflicts)
  detectBudgetConflict(originalText, auditedItems, conflicts)

  return { items: auditedItems, conflicts }
}
