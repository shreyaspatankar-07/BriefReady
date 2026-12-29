/**
 * Phase 4 — extraction orchestrator (AGENTS.md §3, §5).
 *
 * Runs the core and detail extractors over the untouched `originalText`,
 * shares one `OccupiedRange[]` so later rules never re-claim an earlier span,
 * fills categories with no extracted item with a rubric-backed `missing`
 * fallback, then assigns deterministic sequential ids and re-validates every
 * evidence quote against the original text.
 *
 * Pure function: no React, no DOM, no I/O, no randomness.
 */

import type { DecisionCategoryId, ProjectType, ReviewItem } from '../types/review'
import type { DecisionCategoryDefinition } from '../data/rubrics'
import { SHARED_DECISION_CATEGORIES } from '../data/rubrics'
import { filterValidEvidence } from './evidence'
import type { DraftReviewItem, OccupiedRange } from './extractCore'
import { detectProjectType, extractCoreItems } from './extractCore'
import { extractDetailItems } from './extractDetails'
import type { IngestResult } from './ingest'

/** Categories whose absence from the brief is a critical blocker. */
const CRITICAL_FALLBACK_CATEGORIES: ReadonlySet<DecisionCategoryId> = new Set<DecisionCategoryId>([
  'deliverable_type',
  'scope_pages',
  'core_features',
  'timeline',
])

/** Concise clarification prompt for each rubric-backed fallback item. */
const FALLBACK_QUESTIONS: Readonly<Record<DecisionCategoryId, string>> = {
  deliverable_type: 'What exactly is being delivered (pages, screens or assets, and their count)?',
  project_objective: 'What is the main goal of this project, and who is it for?',
  scope_pages: 'How many pages, screens or assets are in scope, and what are they?',
  core_features: 'Which functions are required, and which are explicitly out of scope?',
  timeline: 'What is the exact calendar date this needs to be delivered by?',
  content_ownership: 'Who supplies the text, photos and other content, and who owns it after launch?',
  responsibilities: 'Who handles hosting, domain, deployment and ongoing maintenance?',
  constraints_budget: 'What is the budget range and are there any hard technical limits?',
  acceptance_criteria: 'How will sign-off be judged — what must be true for the work to be accepted?',
}

/** Builds the rubric-backed fallback for a category with no extracted item. */
function createMissingFallback(def: DecisionCategoryDefinition): DraftReviewItem {
  return {
    decisionCategory: def.id,
    status: 'missing',
    intent: null,
    provenance: 'system_rubric',
    lifecycle: 'active',
    label: `Missing: ${def.label}`,
    evidence: [],
    conflictRefs: [],
    applicable: true,
    isCriticalBlocker: CRITICAL_FALLBACK_CATEGORIES.has(def.id),
    userEdited: false,
    clarificationQuestion: FALLBACK_QUESTIONS[def.id],
  }
}

/**
 * Extracts review items for one ingested brief.
 *
 * Returns `general` with no items for empty input. Otherwise detects the
 * project type, runs core then detail extraction over a shared `used` list,
 * appends a `missing` fallback for each shared rubric category that has no
 * extracted item (`project_objective` is skipped when the deliverable phrase
 * includes `portfolio`), assigns `item-1`, `item-2`, ... in emission order and
 * filters every evidence list through `filterValidEvidence`.
 */
export function extractItems(ingested: IngestResult): {
  detectedProjectType: ProjectType
  items: ReviewItem[]
} {
  if (ingested.isEmpty) {
    return { detectedProjectType: 'general', items: [] }
  }

  const originalText = ingested.originalText
  const detectedProjectType = detectProjectType(originalText)

  const used: OccupiedRange[] = []
  const coreResult = extractCoreItems(originalText, used)
  const detailItems = extractDetailItems(originalText, used)

  const drafts: DraftReviewItem[] = [...coreResult.items, ...detailItems]

  for (const def of SHARED_DECISION_CATEGORIES) {
    if (def.id === 'project_objective' && coreResult.hasPortfolioDeliverable) continue
    const alreadyPresent = drafts.some((draft) => draft.decisionCategory === def.id)
    if (alreadyPresent) continue
    drafts.push(createMissingFallback(def))
  }

  const items: ReviewItem[] = drafts.map((draft, position) => {
    const item: ReviewItem = {
      id: `item-${position + 1}`,
      decisionCategory: draft.decisionCategory,
      status: draft.status,
      intent: draft.intent,
      provenance: draft.provenance,
      lifecycle: draft.lifecycle,
      label: draft.label,
      evidence: filterValidEvidence(originalText, draft.evidence),
      conflictRefs: [...draft.conflictRefs],
      applicable: draft.applicable,
      isCriticalBlocker: draft.isCriticalBlocker,
      userEdited: draft.userEdited,
    }
    if (draft.detail !== undefined) item.detail = draft.detail
    if (draft.clarificationQuestion !== undefined) {
      item.clarificationQuestion = draft.clarificationQuestion
    }
    return item
  })

  return { detectedProjectType, items }
}
