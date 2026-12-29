/**
 * Phase 8 — analysis pipeline orchestration (AGENTS.md §3).
 *
 * Wires the deterministic engine stages into one call:
 * `ingestText` -> `extractItems` -> `auditExtraction` -> `computeReadiness`
 * -> `buildOutputs`, and returns a complete `ReviewResult`.
 *
 * `recalculateReview` re-runs only the scoring and output stages over an
 * existing result (for example after a project-type override, a
 * non-applicable toggle or a user edit), keeping `originalText` and every
 * evidence quote verbatim. Neither function mutates its inputs.
 *
 * `lastUpdatedIso` is stamped by the caller-facing layer with the wall clock;
 * the scoring, extraction, audit and generation stages remain clock-free.
 */

import type { ProjectType, ReviewItem, ReviewResult } from '../types/review'
import { auditExtraction } from './audit'
import { extractItems } from './extract'
import { buildOutputs } from './generate'
import { ingestText } from './ingest'
import { computeReadiness } from './score'

/** A recalculation without explicit options is treated as a material change. */
const MATERIAL_CHANGE_DEFAULT = true

/** Deep-enough copy so a recomputed result never shares item objects. */
function cloneItem(item: ReviewItem): ReviewItem {
  return {
    ...item,
    evidence: item.evidence.map((quote) => ({
      quote: quote.quote,
      startIndex: quote.startIndex,
      endIndex: quote.endIndex,
    })),
    conflictRefs: [...item.conflictRefs],
  }
}

/**
 * Runs the full local analysis for one raw pasted brief.
 *
 * The original text is passed through untouched from `ingestText`; the
 * detected project type is always reported, while `overrideProjectType`
 * (when given) only changes `activeProjectType`, which is the type the
 * outputs are generated for. A fresh review starts unsigned
 * (`humanSignedOff: false`).
 */
export function analyzeRequest(
  rawText: string,
  overrideProjectType?: ProjectType,
): ReviewResult {
  const ingested = ingestText(rawText)
  const extracted = extractItems(ingested)
  const audited = auditExtraction(ingested.originalText, extracted.items)
  const scoring = computeReadiness(audited.items, audited.conflicts)
  const activeProjectType: ProjectType = overrideProjectType ?? extracted.detectedProjectType
  const outputs = buildOutputs(
    activeProjectType,
    audited.items,
    scoring.decisions,
    audited.conflicts,
  )

  return {
    originalText: ingested.originalText,
    detectedProjectType: extracted.detectedProjectType,
    activeProjectType,
    items: audited.items,
    decisions: scoring.decisions,
    conflicts: audited.conflicts,
    readinessScore: scoring.readinessScore,
    readinessStatus: scoring.readinessStatus,
    readinessLabel: scoring.readinessLabel,
    resolvedCategoryCount: scoring.resolvedCategoryCount,
    applicableCategoryCount: scoring.applicableCategoryCount,
    criticalBlockerCount: scoring.criticalBlockerCount,
    criticalBlockerCategories: scoring.criticalBlockerCategories,
    humanSignedOff: false,
    brief: outputs.brief,
    confirmedChecklist: outputs.confirmedChecklist,
    unresolvedChecklist: outputs.unresolvedChecklist,
    clientQuestions: outputs.clientQuestions,
    clientQuestionEntries: outputs.clientQuestionEntries,
    warnings: [...ingested.warnings],
    lastUpdatedIso: new Date().toISOString(),
  }
}

/**
 * Recomputes decisions, readiness and outputs for an existing review.
 *
 * Uses `current.activeProjectType` and passes `current.decisions` in so
 * non-applicable choices and their reasons survive the recalculation. The
 * original text, item ids and evidence quotes are carried over verbatim and
 * nothing on `current` is mutated. Sign-off is reset when the change is
 * material (`options?.materialChange ?? true`) and preserved otherwise.
 */
export function recalculateReview(
  current: ReviewResult,
  options?: { materialChange?: boolean },
): ReviewResult {
  const items = current.items.map(cloneItem)
  const conflicts = current.conflicts.map((conflict) => ({
    ...conflict,
    evidence: conflict.evidence.map((quote) => ({
      quote: quote.quote,
      startIndex: quote.startIndex,
      endIndex: quote.endIndex,
    })),
  }))
  const scoring = computeReadiness(items, conflicts, current.decisions)
  const outputs = buildOutputs(current.activeProjectType, items, scoring.decisions, conflicts)
  const materialChange = options?.materialChange ?? MATERIAL_CHANGE_DEFAULT

  return {
    originalText: current.originalText,
    detectedProjectType: current.detectedProjectType,
    activeProjectType: current.activeProjectType,
    items,
    decisions: scoring.decisions,
    conflicts,
    readinessScore: scoring.readinessScore,
    readinessStatus: scoring.readinessStatus,
    readinessLabel: scoring.readinessLabel,
    resolvedCategoryCount: scoring.resolvedCategoryCount,
    applicableCategoryCount: scoring.applicableCategoryCount,
    criticalBlockerCount: scoring.criticalBlockerCount,
    criticalBlockerCategories: scoring.criticalBlockerCategories,
    humanSignedOff: materialChange ? false : current.humanSignedOff,
    brief: outputs.brief,
    confirmedChecklist: outputs.confirmedChecklist,
    unresolvedChecklist: outputs.unresolvedChecklist,
    clientQuestions: outputs.clientQuestions,
    clientQuestionEntries: outputs.clientQuestionEntries,
    warnings: [...current.warnings],
    lastUpdatedIso: new Date().toISOString(),
  }
}
