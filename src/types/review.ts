/**
 * Shared BriefReady data contract.
 *
 * Pure types only: no React, no DOM, no runtime code. Every consumer in
 * `src/engine/`, `src/data/` and `src/components/` imports from this file so
 * the evidence rules in AGENTS.md stay enforced by the compiler.
 */

/** The only three primary statuses. Never rename, merge or add a fourth. */
export type PrimaryStatus = 'confirmed' | 'unclear' | 'missing'

/** How a stated requirement should be read by the reviewer. */
export type RequirementIntent =
  | 'inclusion'
  | 'exclusion'
  | 'tentative'
  | 'conditional'

/** Where a review item came from. Only `client_stated` can carry an evidence span. */
export type SourceProvenance =
  | 'client_stated'
  | 'user_added'
  | 'user_confirmed'
  | 'system_rubric'

/** Whether an item is the current statement or has been contradicted/replaced. */
export type LifecycleState = 'active' | 'superseded' | 'conflicting'

/** Project types that select a clarifying-questions rubric. */
export type ProjectType = 'general' | 'website' | 'ecommerce' | 'mobile' | 'branding'

/** The nine scored decision categories shared by every project type. */
export type DecisionCategoryId =
  | 'deliverable_type'
  | 'project_objective'
  | 'scope_pages'
  | 'core_features'
  | 'timeline'
  | 'content_ownership'
  | 'responsibilities'
  | 'constraints_budget'
  | 'acceptance_criteria'

/** Review items may additionally describe a visual direction. */
export type ItemCategoryId = DecisionCategoryId | 'design_direction'

/** Readiness bands produced from the weighted score. */
export type ReadinessStatus =
  | 'not_applicable'
  | 'blocked'
  | 'insufficient'
  | 'clarification_needed'
  | 'nearly_ready'
  | 'high_completeness'

/**
 * A verbatim span of the pasted brief.
 *
 * Invariant (AGENTS.md §5): `startIndex` and `endIndex` are UTF-16 code unit
 * indices with `startIndex` inclusive and `endIndex` exclusive, such that
 * `originalText.slice(startIndex, endIndex) === quote`.
 */
export interface EvidenceQuote {
  quote: string
  startIndex: number
  endIndex: number
}

/** One atomic finding about the brief, always backed by validated evidence. */
export interface ReviewItem {
  id: string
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

/** Aggregated state of one scored decision category. */
export interface DecisionState {
  category: DecisionCategoryId
  label: string
  weight: number
  applicable: boolean
  nonApplicableReason?: string
  resolved: boolean
  hasConflict: boolean
  isCriticalBlocker: boolean
  blockerPolicy: 'if_missing' | 'if_missing_or_conflict' | 'if_missing_or_vague' | 'non_blocker'
  resolutionBasis?: string
}

/** A contradiction or revision found inside the brief, with its evidence. */
export interface ConflictFlag {
  id: string
  kind:
    | 'page_count_mismatch'
    | 'inclusion_exclusion'
    | 'deadline_conflict'
    | 'budget_conflict'
    | 'revision_detected'
  severity: 'blocker' | 'warning'
  summary: string
  evidence: EvidenceQuote[]
  decisionCategory: DecisionCategoryId
  resolutionQuestion: string
}

/** Plain-text brief assembled strictly from confirmed or user-stated facts. */
export interface BriefDocument {
  deliverableType: string
  projectObjective: string
  scopeAndPages: string
  functionalFeatures: string
  exclusions: string
  designDirection: string
  timeline: string
  contentOwnership: string
  responsibilities: string
  constraintsAndBudget: string
  acceptanceCriteria: string
}

export interface ClientQuestionEntry {
  id: string
  question: string
  targetItemId?: string
  decisionCategory: ItemCategoryId
  conflictId?: string
}

/** Complete, deterministic output of one readiness review. */
export interface ReviewResult {
  readonly originalText: string
  detectedProjectType: ProjectType
  activeProjectType: ProjectType
  items: ReviewItem[]
  decisions: DecisionState[]
  conflicts: ConflictFlag[]
  readinessScore: number | null
  readinessStatus: ReadinessStatus
  readinessLabel: string
  resolvedCategoryCount: number
  applicableCategoryCount: number
  criticalBlockerCount: number
  criticalBlockerCategories: string[]
  humanSignedOff: boolean
  brief: BriefDocument
  confirmedChecklist: string[]
  unresolvedChecklist: string[]
  clientQuestions: string[]
  clientQuestionEntries?: ClientQuestionEntry[]
  warnings: string[]
  lastUpdatedIso: string
}
