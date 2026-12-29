/**
 * Phase 6 — readiness scoring (AGENTS.md §3).
 *
 * Deterministic, pure-function scoring over the audited review items and
 * conflicts. Each shared rubric category resolves under a binary rule: it is
 * applicable, conflict-free, carries no active `unclear` / `missing` item, and
 * has at least one positive confirmation (or, for `project_objective` only, a
 * confirmed portfolio deliverable). The score is the resolved weight over the
 * applicable weight, rounded to an integer; any critical blocker overrides the
 * score band with a `blocked` status.
 *
 * No React, no DOM, no I/O, no randomness, no clock access.
 */

import type {
  ConflictFlag,
  DecisionCategoryId,
  DecisionState,
  ReadinessStatus,
  ReviewItem,
} from '../types/review'
import { SHARED_DECISION_CATEGORIES } from '../data/rubrics'

/** One score band: everything up to `max` maps to this status and label. */
interface ScoreBand {
  readonly max: number
  readonly status: Exclude<ReadinessStatus, 'not_applicable' | 'blocked'>
  readonly label: string
}

/** Ascending score bands. Integer scores 0..100 always land in one of them. */
const SCORE_BANDS: readonly ScoreBand[] = [
  { max: 39, status: 'insufficient', label: 'Insufficient information' },
  { max: 69, status: 'clarification_needed', label: 'Major clarification needed' },
  { max: 89, status: 'nearly_ready', label: 'Nearly ready' },
  { max: 100, status: 'high_completeness', label: 'High brief completeness' },
]

/** Label used whenever at least one critical blocker is unresolved. */
const BLOCKED_LABEL = 'Blocked — Critical Decision Unresolved'

/** Label used when there is nothing to score. */
const NOT_APPLICABLE_LABEL = 'N/A'

/** Basis recorded when `project_objective` resolves from a portfolio deliverable. */
const PORTFOLIO_RESOLUTION_BASIS = 'Portfolio purpose derived from "portfolio website"'

/**
 * Return value of {@link computeReadiness}. Mirrors the scoring fields of
 * `ReviewResult` so a caller can spread it into the final result.
 */
export interface ReadinessComputation {
  decisions: DecisionState[]
  readinessScore: number | null
  readinessStatus: ReadinessStatus
  readinessLabel: string
  resolvedCategoryCount: number
  applicableCategoryCount: number
  criticalBlockerCount: number
  criticalBlockerCategories: string[]
}

function clampScore(score: number): number {
  if (!Number.isFinite(score)) return score > 0 ? 100 : 0
  return Math.min(100, Math.max(0, score))
}

function bandForScore(score: number): ScoreBand {
  const clamped = clampScore(score)
  for (const band of SCORE_BANDS) {
    if (clamped <= band.max) return band
  }
  return SCORE_BANDS[SCORE_BANDS.length - 1]
}

/**
 * Maps a score to its human-readable band label. `null` yields `'N/A'`;
 * scores are clamped into `0..100` before banding.
 */
export function getScoreBandLabel(score: number | null): string {
  if (score === null || Number.isNaN(score)) return NOT_APPLICABLE_LABEL
  return bandForScore(score).label
}

/** Deep-enough clone so callers never share `DecisionState` objects. */
function cloneDecision(decision: DecisionState): DecisionState {
  const clone: DecisionState = {
    category: decision.category,
    label: decision.label,
    weight: decision.weight,
    applicable: decision.applicable,
    resolved: decision.resolved,
    hasConflict: decision.hasConflict,
    isCriticalBlocker: decision.isCriticalBlocker,
    blockerPolicy: decision.blockerPolicy,
  }
  if (decision.nonApplicableReason !== undefined) {
    clone.nonApplicableReason = decision.nonApplicableReason
  }
  if (decision.resolutionBasis !== undefined) {
    clone.resolutionBasis = decision.resolutionBasis
  }
  return clone
}

/**
 * Marks a decision category applicable or not applicable on a cloned array.
 *
 * Marking a category not applicable is rejected (with an `error` and an
 * unchanged clone) when the rubric says it can never be N/A
 * (`deliverable_type`, `project_objective`), when no non-blank `reason` is
 * supplied, or when the decision currently carries `hasConflict`. On success
 * the decision keeps the caller's trimmed reason and is left unresolved and
 * non-blocking until the next {@link computeReadiness} run.
 */
export function applyNonApplicable(
  decisions: DecisionState[],
  category: DecisionCategoryId,
  applicable: boolean,
  reason?: string,
): { decisions: DecisionState[]; error?: string } {
  const cloned = decisions.map(cloneDecision)
  const target = cloned.find((decision) => decision.category === category)
  if (target === undefined) {
    return { decisions: cloned, error: `Unknown decision category: ${category}.` }
  }

  if (applicable) {
    target.applicable = true
    delete target.nonApplicableReason
    return { decisions: cloned }
  }

  const definition = SHARED_DECISION_CATEGORIES.find((def) => def.id === category)
  if (definition !== undefined && definition.canBeNA === false) {
    return {
      decisions: cloned,
      error: `${definition.label} can never be marked not applicable.`,
    }
  }

  const trimmedReason = reason === undefined ? '' : reason.trim()
  if (trimmedReason.length === 0) {
    return {
      decisions: cloned,
      error: 'A reason is required to mark a category not applicable.',
    }
  }

  if (target.hasConflict) {
    return {
      decisions: cloned,
      error: `${target.label} has an unresolved conflict in the brief and cannot be marked not applicable.`,
    }
  }

  target.applicable = false
  target.nonApplicableReason = trimmedReason
  target.resolved = false
  target.isCriticalBlocker = false
  return { decisions: cloned }
}

/** Active item: applicable and not replaced by a later statement. */
function isActiveItem(item: ReviewItem): boolean {
  return item.applicable && item.lifecycle !== 'superseded'
}

/**
 * Status-level blockers to resolution: an active `unclear` or `missing` item,
 * or an item flagged `conflicting` by the audit phase.
 */
function hasUnresolvedStatus(item: ReviewItem): boolean {
  return (
    item.status === 'unclear' ||
    item.status === 'missing' ||
    item.lifecycle === 'conflicting'
  )
}

/**
 * A positive confirmation: an active inclusion item whose status is
 * `confirmed`, or an item the user confirmed explicitly. Exclusions never
 * count as confirmation of the deliverable they remove.
 */
function isPositiveConfirmation(item: ReviewItem): boolean {
  if (item.intent === 'exclusion') return false
  return item.status === 'confirmed' || item.provenance === 'user_confirmed'
}

/**
 * A confirmed `deliverable_type` item whose label or verbatim quote names a
 * portfolio — the only derived basis allowed to resolve `project_objective`.
 */
function isPortfolioDeliverable(item: ReviewItem): boolean {
  if (item.decisionCategory !== 'deliverable_type') return false
  if (!isActiveItem(item)) return false
  if (item.status !== 'confirmed' || item.intent === 'exclusion') return false
  if (/portfolio/i.test(item.label)) return true
  return item.evidence.some((quote) => /portfolio/i.test(quote.quote))
}

/** Does the category's blocker policy fire on these items / conflict state? */
function policyTriggers(
  policy: DecisionState['blockerPolicy'],
  categoryItems: readonly ReviewItem[],
  hasConflict: boolean,
): boolean {
  const hasMissing = categoryItems.some((item) => item.status === 'missing')
  switch (policy) {
    case 'non_blocker':
      return false
    case 'if_missing':
      return hasMissing
    case 'if_missing_or_conflict':
      return hasMissing || hasConflict
    case 'if_missing_or_vague':
      return (
        hasMissing || categoryItems.some((item) => item.status === 'unclear')
      )
  }
}

/**
 * Computes the readiness score and per-category decision states.
 *
 * Builds one `DecisionState` per entry in `SHARED_DECISION_CATEGORIES`,
 * preserving `applicable` and `nonApplicableReason` from `existingDecisions`
 * when supplied. Resolution is binary: applicable, no conflict referencing the
 * category, no active `unclear` / `missing` item, and at least one active
 * non-exclusion confirmation — or, for `project_objective` alone, a confirmed
 * portfolio deliverable. Critical blockers override the band with `blocked`.
 * With no items, or no applicable weight, the score is `null` / `N/A` /
 * `not_applicable`.
 *
 * Pure: neither `items`, `conflicts` nor `existingDecisions` is mutated.
 */
export function computeReadiness(
  items: ReviewItem[],
  conflicts: ConflictFlag[],
  existingDecisions?: DecisionState[],
): ReadinessComputation {
  const existingByCategory = new Map<DecisionCategoryId, DecisionState>()
  if (existingDecisions !== undefined) {
    for (const existing of existingDecisions) {
      existingByCategory.set(existing.category, existing)
    }
  }

  const hasAnyItems = items.length > 0
  const hasPortfolioDeliverable = items.some(isPortfolioDeliverable)

  const decisions: DecisionState[] = []
  let totalApplicableWeight = 0
  let resolvedWeight = 0

  for (const def of SHARED_DECISION_CATEGORIES) {
    const existing = existingByCategory.get(def.id)
    const applicable = existing === undefined ? true : existing.applicable
    const existingReason = existing === undefined ? undefined : existing.nonApplicableReason
    const nonApplicableReason =
      !applicable && existingReason !== undefined && existingReason.trim().length > 0
        ? existingReason
        : undefined

    const hasConflict = conflicts.some(
      (conflict) => conflict.decisionCategory === def.id,
    )

    const categoryItems = items.filter(
      (item) => item.decisionCategory === def.id && isActiveItem(item),
    )
    const hasPositiveConfirmation = categoryItems.some(isPositiveConfirmation)
    const hasUnresolved = categoryItems.some(hasUnresolvedStatus)

    const portfolioResolves = def.id === 'project_objective' && hasPortfolioDeliverable
    const resolved =
      applicable && !hasConflict && !hasUnresolved && (hasPositiveConfirmation || portfolioResolves)

    const anyBlockerItem = categoryItems.some((item) => item.isCriticalBlocker)
    const isCriticalBlocker =
      hasAnyItems &&
      !resolved &&
      applicable &&
      (hasConflict ||
        anyBlockerItem ||
        policyTriggers(def.blockerPolicy, categoryItems, hasConflict))

    const decision: DecisionState = {
      category: def.id,
      label: def.label,
      weight: def.weight,
      applicable,
      resolved,
      hasConflict,
      isCriticalBlocker,
      blockerPolicy: def.blockerPolicy,
    }
    if (nonApplicableReason !== undefined) {
      decision.nonApplicableReason = nonApplicableReason
    }
    if (resolved && !hasPositiveConfirmation && portfolioResolves) {
      decision.resolutionBasis = PORTFOLIO_RESOLUTION_BASIS
    }
    decisions.push(decision)

    if (applicable) {
      totalApplicableWeight += def.weight
      if (resolved) resolvedWeight += def.weight
    }
  }

  const resolvedCategoryCount = decisions.filter((decision) => decision.resolved).length
  const applicableCategoryCount = decisions.filter((decision) => decision.applicable).length
  const criticalBlockerCategories = decisions
    .filter((decision) => decision.isCriticalBlocker)
    .map((decision) => decision.label)
  const criticalBlockerCount = criticalBlockerCategories.length

  if (!hasAnyItems || totalApplicableWeight === 0) {
    return {
      decisions,
      readinessScore: null,
      readinessStatus: 'not_applicable',
      readinessLabel: NOT_APPLICABLE_LABEL,
      resolvedCategoryCount,
      applicableCategoryCount,
      criticalBlockerCount: 0,
      criticalBlockerCategories: [],
    }
  }

  const readinessScore = Math.round((resolvedWeight / totalApplicableWeight) * 100)
  const band = bandForScore(readinessScore)
  const isBlocked = criticalBlockerCount > 0

  return {
    decisions,
    readinessScore,
    readinessStatus: isBlocked ? 'blocked' : band.status,
    readinessLabel: isBlocked ? BLOCKED_LABEL : band.label,
    resolvedCategoryCount,
    applicableCategoryCount,
    criticalBlockerCount,
    criticalBlockerCategories,
  }
}
