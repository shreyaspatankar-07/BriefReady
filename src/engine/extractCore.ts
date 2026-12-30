/**
 * Phase 2 — core extraction (AGENTS.md §3, §5).
 *
 * Deterministic, pure-function extraction of explicit exclusions, deliverable
 * nouns, project objectives and scope/page counts. Regexes run directly on
 * the untouched `originalText` so UTF-16 `match.index` offsets map verbatim
 * back to the source. Every `EvidenceQuote` is produced with
 * `createEvidenceQuote` and re-validated with `filterValidEvidence`.
 *
 * No React, no DOM, no I/O, no randomness.
 */

import type {
  EvidenceQuote,
  ItemCategoryId,
  LifecycleState,
  PrimaryStatus,
  ProjectType,
  RequirementIntent,
  SourceProvenance,
} from '../types/review'
import { createEvidenceQuote, filterValidEvidence } from './evidence'

/** A `ReviewItem` before a caller assigns an id. */
export interface DraftReviewItem {
  decisionCategory: ItemCategoryId
  status: PrimaryStatus
  intent: RequirementIntent | null
  provenance: SourceProvenance
  lifecycle: LifecycleState
  label: string
  detail?: string
  evidence: EvidenceQuote[]
  conflictRefs: string[]
  applicable: boolean
  isCriticalBlocker: boolean
  userEdited: boolean
  clarificationQuestion?: string
}

/** Half-open `[startIndex, endIndex)` UTF-16 span already claimed by a match. */
export interface OccupiedRange {
  startIndex: number
  endIndex: number
}

/** Returns `true` when `[start, end)` intersects any occupied range. */
export function isOverlapping(start: number, end: number, used: OccupiedRange[]): boolean {
  return used.some((range) => start < range.endIndex && end > range.startIndex)
}

const NUMBER_WORDS: Readonly<Record<string, number>> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
}

/**
 * Converts a lowercase number word (`one`..`ten`) or an unsigned integer
 * string (for example `20`) to a number. Anything else yields `null`.
 */
export function wordToNumber(token: string): number | null {
  const normalized = token.trim().toLowerCase()
  if (normalized.length === 0) return null
  const word: number | undefined = NUMBER_WORDS[normalized]
  if (word !== undefined) return word
  if (/^\d+$/.test(normalized)) {
    const parsed = Number.parseInt(normalized, 10)
    return Number.isSafeInteger(parsed) ? parsed : null
  }
  return null
}

function escapeRegExpLiteral(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Case-insensitive whole-keyword pattern for an ordered keyword list. */
function buildKeywordPattern(keywords: readonly string[]): RegExp {
  const alternatives = keywords.map(escapeRegExpLiteral).join('|')
  return new RegExp(`\\b(?:${alternatives})\\b`, 'i')
}

const ECOMMERCE_PATTERN = buildKeywordPattern([
  'e-commerce',
  'ecommerce',
  'online store',
  'store',
  'shop',
  'stripe',
  'cart',
  'shipping',
  'product catalogue',
  'products',
])

const MOBILE_PATTERN = buildKeywordPattern([
  'ios',
  'android',
  'mobile app',
  'app store',
  'offline mode',
])

const BRANDING_PATTERN = buildKeywordPattern([
  'logo',
  'brand guide',
  'brand guidelines',
  'svg',
  'pdf',
  'identity',
])

const WEBSITE_PATTERN = buildKeywordPattern([
  'website',
  'portfolio',
  'landing page',
  'web page',
  'pages',
])

/** Picks the project type by fixed priority; `general` when nothing matches. */
export function detectProjectType(text: string): ProjectType {
  let cleaned = text
  for (const source of NEGATION_SOURCES) {
    cleaned = cleaned.replace(new RegExp(source, 'gi'), ' ')
  }
  if (ECOMMERCE_PATTERN.test(cleaned)) return 'ecommerce'
  if (MOBILE_PATTERN.test(cleaned)) return 'mobile'
  if (BRANDING_PATTERN.test(cleaned)) return 'branding'
  if (WEBSITE_PATTERN.test(cleaned)) return 'website'
  return 'general'
}

/** Exclusion statements. Capture group 1 is the excluded feature phrase. */
const NEGATION_SOURCES: readonly string[] = [
  String.raw`\bwe do not need (?:any|an|a)?\s*([^.,;!?\n]+)`,
  String.raw`\bdon['’]t (?:add|want|need)\s+(?:any|an|a)?\s*([^.,;!?\n]+)`,
  String.raw`\bskip\s+(?:any|an|a)?\s*([^.,;!?\n]+)`,
  String.raw`\bno\s+([^.,;!?\n]+?)\s+(?:is\s+)?needed\b`,
  String.raw`\bno\s+(blog|login(?:\s+system)?|chatbot|cms(?:\s+integration)?|e-?commerce|payment\s+processing|photography)\b`,
  String.raw`\bwithout\s+([^.,;!?\n]+)`,
  String.raw`\bexclude\s+([^.,;!?\n]+)`,
]

/** Explicit deliverable nouns; longer phrases first. */
const DELIVERABLE_SOURCE = String.raw`\b(?:portfolio website|e-commerce store|ecommerce store|online store|ios and android app|mobile app|brand guidelines|brand guide|website|logo)\b`

/** Explicit purpose phrases; longer phrases first. */
const OBJECTIVE_SOURCE = String.raw`\b(?:lead generation|lead gen|sell products|showcase|booking|sales)\b`

const COUNT_TOKEN_PATTERN = '(one|two|three|four|five|six|seven|eight|nine|ten|\\d+)'

/** `originally <X> pages, now <Y> pages` — captures old then new count. */
const REVISION_SOURCE =
  `\\boriginally\\s+${COUNT_TOKEN_PATTERN}\\s+pages?,?\\s*now\\s+` +
  `${COUNT_TOKEN_PATTERN}\\s+pages?\\b`

/** `four-page`, `three pages`, `20 products`, ... */
const COUNT_SOURCE = String.raw`\b(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+)[\s-]+(?:pages?|products?)\b`

type DraftItemSeed = Omit<
  DraftReviewItem,
  'provenance' | 'conflictRefs' | 'applicable' | 'isCriticalBlocker' | 'userEdited'
>

function createDraftItem(seed: DraftItemSeed): DraftReviewItem {
  return {
    ...seed,
    provenance: 'client_stated',
    conflictRefs: [],
    applicable: true,
    isCriticalBlocker: false,
    userEdited: false,
  }
}

/** Builds an evidence list that has passed `filterValidEvidence`. */
function validatedEvidence(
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
function trimSpan(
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
 * Step 1 — negations / exclusions. Each full match is claimed in `used` before
 * any positive matcher runs, so excluded features are never re-added.
 */
function extractExclusions(originalText: string, used: OccupiedRange[]): DraftReviewItem[] {
  const items: DraftReviewItem[] = []
  for (const source of NEGATION_SOURCES) {
    const pattern = new RegExp(source, 'gid')
    for (const match of originalText.matchAll(pattern)) {
      const matchIndex = match.index
      if (matchIndex === undefined) continue
      const matchEnd = matchIndex + match[0].length
      if (isOverlapping(matchIndex, matchEnd, used)) continue
      const captureIndices = match.indices?.[1]
      used.push({ startIndex: matchIndex, endIndex: matchEnd })
      if (captureIndices === undefined) continue
      const featureSpan = trimSpan(originalText, captureIndices[0], captureIndices[1])
      if (featureSpan === null) continue
      const evidence = validatedEvidence(
        originalText,
        featureSpan.startIndex,
        featureSpan.endIndex,
      )
      if (evidence.length === 0) continue
      const feature = originalText.slice(featureSpan.startIndex, featureSpan.endIndex)
      items.push(
        createDraftItem({
          decisionCategory: 'core_features',
          status: 'confirmed',
          intent: 'exclusion',
          lifecycle: 'active',
          label: `Excluded: ${feature}`,
          evidence,
        }),
      )
    }
  }
  return items
}

/** Step 2 — explicit deliverable nouns. */
function extractDeliverables(
  originalText: string,
  used: OccupiedRange[],
): { items: DraftReviewItem[]; hasPortfolioDeliverable: boolean } {
  const items: DraftReviewItem[] = []
  let hasPortfolioDeliverable = false
  const pattern = new RegExp(DELIVERABLE_SOURCE, 'gi')
  for (const match of originalText.matchAll(pattern)) {
    const startIndex = match.index
    if (startIndex === undefined) continue
    const endIndex = startIndex + match[0].length
    if (isOverlapping(startIndex, endIndex, used)) continue
    const evidence = validatedEvidence(originalText, startIndex, endIndex)
    if (evidence.length === 0) continue
    used.push({ startIndex, endIndex })
    const phrase = match[0]
    if (phrase.toLowerCase().includes('portfolio')) hasPortfolioDeliverable = true
    items.push(
      createDraftItem({
        decisionCategory: 'deliverable_type',
        status: 'confirmed',
        intent: 'inclusion',
        lifecycle: 'active',
        label: `Deliverable: ${phrase}`,
        evidence,
      }),
    )
  }
  return { items, hasPortfolioDeliverable }
}

/** Step 3 — explicit project purpose phrases. */
function extractObjectives(originalText: string, used: OccupiedRange[]): DraftReviewItem[] {
  const items: DraftReviewItem[] = []
  const pattern = new RegExp(OBJECTIVE_SOURCE, 'gi')
  for (const match of originalText.matchAll(pattern)) {
    const startIndex = match.index
    if (startIndex === undefined) continue
    const endIndex = startIndex + match[0].length
    if (isOverlapping(startIndex, endIndex, used)) continue
    const evidence = validatedEvidence(originalText, startIndex, endIndex)
    if (evidence.length === 0) continue
    used.push({ startIndex, endIndex })
    items.push(
      createDraftItem({
        decisionCategory: 'project_objective',
        status: 'confirmed',
        intent: 'inclusion',
        lifecycle: 'active',
        label: `Objective: ${match[0]}`,
        evidence,
      }),
    )
  }
  return items
}

/** Step 4a — explicit "originally X pages, now Y pages" revisions. */
function extractScopeRevisions(originalText: string, used: OccupiedRange[]): DraftReviewItem[] {
  const items: DraftReviewItem[] = []
  const pattern = new RegExp(REVISION_SOURCE, 'gi')
  for (const match of originalText.matchAll(pattern)) {
    const startIndex = match.index
    if (startIndex === undefined) continue
    const endIndex = startIndex + match[0].length
    if (isOverlapping(startIndex, endIndex, used)) continue
    const evidence = validatedEvidence(originalText, startIndex, endIndex)
    if (evidence.length === 0) continue
    used.push({ startIndex, endIndex })
    const oldCount = wordToNumber(match[1])
    const newCount = wordToNumber(match[2])
    if (oldCount === null || newCount === null) continue
    items.push(
      createDraftItem({
        decisionCategory: 'scope_pages',
        status: 'unclear',
        intent: 'inclusion',
        lifecycle: 'superseded',
        label: `Superseded scope: ${oldCount} pages`,
        evidence,
      }),
      createDraftItem({
        decisionCategory: 'scope_pages',
        status: 'unclear',
        intent: 'inclusion',
        lifecycle: 'active',
        label: `Revised scope: ${newCount} pages (confirm)`,
        evidence,
      }),
    )
  }
  return items
}

/** Step 4b — explicit counts such as `four-page`, `three pages`, `20 products`. */
function extractScopeCounts(originalText: string, used: OccupiedRange[]): DraftReviewItem[] {
  const items: DraftReviewItem[] = []
  const pattern = new RegExp(COUNT_SOURCE, 'gi')
  for (const match of originalText.matchAll(pattern)) {
    const startIndex = match.index
    if (startIndex === undefined) continue
    const endIndex = startIndex + match[0].length
    if (isOverlapping(startIndex, endIndex, used)) continue
    const evidence = validatedEvidence(originalText, startIndex, endIndex)
    if (evidence.length === 0) continue
    used.push({ startIndex, endIndex })
    items.push(
      createDraftItem({
        decisionCategory: 'scope_pages',
        status: 'confirmed',
        intent: 'inclusion',
        lifecycle: 'active',
        label: `Scope: ${match[0]}`,
        evidence,
      }),
    )
  }
  return items
}

/**
 * Extracts core brief items in fixed order: exclusions first (claiming their
 * ranges in `used`), then deliverable nouns, project objectives, scope
 * revisions and explicit scope counts. `used` is updated in place so later
 * matchers skip every span already claimed here or by earlier phases.
 */
export function extractCoreItems(
  originalText: string,
  used: OccupiedRange[],
): { items: DraftReviewItem[]; hasPortfolioDeliverable: boolean } {
  const items: DraftReviewItem[] = []

  items.push(...extractExclusions(originalText, used))

  const deliverables = extractDeliverables(originalText, used)
  items.push(...deliverables.items)

  items.push(...extractObjectives(originalText, used))
  items.push(...extractScopeRevisions(originalText, used))
  items.push(...extractScopeCounts(originalText, used))

  return { items, hasPortfolioDeliverable: deliverables.hasPortfolioDeliverable }
}
