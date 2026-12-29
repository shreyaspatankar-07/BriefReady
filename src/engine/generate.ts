/**
 * Phase 7 — output generation (AGENTS.md §3, §5, §7).
 *
 * Deterministic, pure assembly of the four review outputs from the audited
 * items, decision states and conflicts:
 *
 * 1. `brief` — every `BriefDocument` field is built strictly from active,
 *    confirmed items (verbatim evidence quotes where present, otherwise the
 *    item label). A field with no confirmed statement stays
 *    `'To be confirmed'`; nothing is inferred. Exclusions live only in their
 *    own field and never leak into the positive fields. Tentative and
 *    conditional wording is labelled explicitly, and `scopeAndPages` is
 *    prefixed with `'CONFLICT — '` when a scope conflict exists.
 * 2. `confirmedChecklist` — active confirmed items that are not exclusions,
 *    tentative or conditional.
 * 3. `unresolvedChecklist` — conflict summaries, active unclear items and
 *    active missing items.
 * 4. `clientQuestions` — conflict questions first, then critical blocker
 *    items, then remaining unclear items, then remaining missing items;
 *    exact duplicates removed and every question belonging to a resolved
 *    decision category suppressed.
 *
 * The inputs are only read, never mutated. No React, no DOM, no I/O, no
 * randomness, no clock access.
 */
import type {
  BriefDocument,
  ClientQuestionEntry,
  ConflictFlag,
  DecisionCategoryId,
  DecisionState,
  ItemCategoryId,
  ProjectType,
  RequirementIntent,
  ReviewItem,
} from '../types/review'

/** Placeholder for any brief field with no confirmed client statement. */
const PENDING = 'To be confirmed'

/** Prefix marking a brief field contradicted by a scope conflict. */
const CONFLICT_PREFIX = 'CONFLICT — '

/** Leading notes keeping tentative / conditional wording unmistakable. */
const TENTATIVE_PREFIX = 'Tentative: '
const CONDITIONAL_PREFIX = 'Conditional: '

/** Intents that never count as a positive confirmation in the checklist. */
const NON_CONFIRMED_INTENTS: ReadonlySet<RequirementIntent> = new Set<RequirementIntent>([
  'exclusion',
  'tentative',
  'conditional',
])

/** Active for brief/checklist purposes: applicable and not superseded. */
function isActive(item: ReviewItem): boolean {
  return item.applicable && item.lifecycle === 'active'
}

/** Still part of the record: applicable and not replaced by a revision. */
function isReportable(item: ReviewItem): boolean {
  return item.applicable && item.lifecycle !== 'superseded'
}

/** Trims entries, drops blanks and removes exact duplicates in first-seen order. */
function collectUnique(values: readonly string[]): string[] {
  const seen = new Set<string>()
  const unique: string[] = []
  for (const value of values) {
    const trimmed = value.trim()
    if (trimmed.length === 0 || seen.has(trimmed)) continue
    seen.add(trimmed)
    unique.push(trimmed)
  }
  return unique
}

/** Verbatim quote text of an item, falling back to its label when none exists. */
function verbatimText(item: ReviewItem): string {
  const quotes = item.evidence
    .map((quote) => quote.quote.trim())
    .filter((text) => text.length > 0)
  return quotes.length > 0 ? quotes.join(', ') : item.label.trim()
}

/** Renders a brief fragment, keeping tentative / conditional wording explicit. */
function briefFragment(item: ReviewItem): string {
  const body = verbatimText(item)
  if (item.intent === 'tentative') return TENTATIVE_PREFIX + body
  if (item.intent === 'conditional') return CONDITIONAL_PREFIX + body
  return body
}

/**
 * Builds one positive brief field from active confirmed items of a category.
 * Exclusions are never included; anything else unconfirmed stays `PENDING`.
 */
function briefValue(items: ReviewItem[], category: ItemCategoryId): string {
  const fragments = items
    .filter(
      (item) =>
        item.decisionCategory === category &&
        isActive(item) &&
        item.status === 'confirmed' &&
        item.intent !== 'exclusion',
    )
    .map(briefFragment)
  const unique = collectUnique(fragments)
  return unique.length > 0 ? unique.join('; ') : PENDING
}

/** Builds the exclusions field strictly from confirmed exclusion items. */
function exclusionsValue(items: ReviewItem[]): string {
  const fragments = items
    .filter(
      (item) =>
        item.decisionCategory === 'core_features' &&
        isActive(item) &&
        item.status === 'confirmed' &&
        item.intent === 'exclusion',
    )
    .map((item) => {
      const text = verbatimText(item)
      return text.length > 0 ? text : item.label.replace(/^Excluded:\s*/i, '').trim()
    })
  const unique = collectUnique(fragments)
  return unique.length > 0 ? unique.join('; ') : PENDING
}

/** Assembles the 11-field brief from active items only. */
function buildBrief(items: ReviewItem[], conflicts: ConflictFlag[]): BriefDocument {
  const scopeConflicted = conflicts.some(
    (conflict) => conflict.decisionCategory === 'scope_pages',
  )
  const scopeAndPages = briefValue(items, 'scope_pages')
  return {
    deliverableType: briefValue(items, 'deliverable_type'),
    projectObjective: briefValue(items, 'project_objective'),
    scopeAndPages: scopeConflicted ? CONFLICT_PREFIX + scopeAndPages : scopeAndPages,
    functionalFeatures: briefValue(items, 'core_features'),
    exclusions: exclusionsValue(items),
    designDirection: briefValue(items, 'design_direction'),
    timeline: briefValue(items, 'timeline'),
    contentOwnership: briefValue(items, 'content_ownership'),
    responsibilities: briefValue(items, 'responsibilities'),
    constraintsAndBudget: briefValue(items, 'constraints_budget'),
    acceptanceCriteria: briefValue(items, 'acceptance_criteria'),
  }
}

/**
 * Active confirmed items that are plain inclusions — never exclusions,
 * tentative or conditional wording.
 */
function buildConfirmedChecklist(items: ReviewItem[]): string[] {
  return collectUnique(
    items
      .filter(
        (item) =>
          isActive(item) &&
          item.status === 'confirmed' &&
          (item.intent === null || !NON_CONFIRMED_INTENTS.has(item.intent)),
      )
      .map((item) => item.label),
  )
}

/**
 * Conflict summaries first, then active unclear items, then active missing
 * items — labels only, exact duplicates removed.
 */
function buildUnresolvedChecklist(
  items: ReviewItem[],
  conflicts: ConflictFlag[],
): string[] {
  const entries: string[] = []
  for (const conflict of conflicts) entries.push(conflict.summary)
  for (const item of items) {
    if (!isReportable(item) || item.status !== 'unclear') continue
    entries.push(item.label)
  }
  for (const item of items) {
    if (!isReportable(item) || item.status !== 'missing') continue
    entries.push(item.label)
  }
  return collectUnique(entries)
}

/** Question for an item: its own clarification question, or a neutral prompt. */
function questionFor(item: ReviewItem): string {
  const explicit = item.clarificationQuestion?.trim()
  if (explicit !== undefined && explicit.length > 0) return explicit
  return `Please clarify: ${item.label}`
}

/** `design_direction` is not a scored category and is therefore never resolved. */
function isResolvedCategory(
  category: ItemCategoryId,
  resolved: ReadonlySet<DecisionCategoryId>,
): boolean {
  return category !== 'design_direction' && resolved.has(category)
}

/**
 * Priority order: conflict questions, critical blocker items, remaining
 * unclear items, remaining missing items. Exact duplicates are removed and
 * any question from a resolved decision category is suppressed.
 */
function buildClientQuestions(
  items: ReviewItem[],
  conflicts: ConflictFlag[],
  resolvedCategories: ReadonlySet<DecisionCategoryId>,
): string[] {
  const questions: string[] = []

  for (const conflict of conflicts) {
    if (resolvedCategories.has(conflict.decisionCategory)) continue
    questions.push(conflict.resolutionQuestion)
  }

  const handled = new Set<string>()

  for (const item of items) {
    if (!isReportable(item) || !item.isCriticalBlocker) continue
    handled.add(item.id)
    if (isResolvedCategory(item.decisionCategory, resolvedCategories)) continue
    questions.push(questionFor(item))
  }

  for (const item of items) {
    if (!isReportable(item) || item.status !== 'unclear' || handled.has(item.id)) continue
    handled.add(item.id)
    if (isResolvedCategory(item.decisionCategory, resolvedCategories)) continue
    questions.push(questionFor(item))
  }

  for (const item of items) {
    if (!isReportable(item) || item.status !== 'missing' || handled.has(item.id)) continue
    handled.add(item.id)
    if (isResolvedCategory(item.decisionCategory, resolvedCategories)) continue
    questions.push(questionFor(item))
  }

  return collectUnique(questions)
}

function buildClientQuestionEntries(
  items: ReviewItem[],
  conflicts: ConflictFlag[],
  resolvedCategories: ReadonlySet<DecisionCategoryId>,
): ClientQuestionEntry[] {
  const entries: ClientQuestionEntry[] = []
  const seen = new Set<string>()
  const pushUnique = (entry: ClientQuestionEntry): void => {
    if (seen.has(entry.question)) return
    seen.add(entry.question)
    entries.push(entry)
  }

  for (const conflict of conflicts) {
    if (resolvedCategories.has(conflict.decisionCategory)) continue
    pushUnique({
      id: `q-conflict-${conflict.id}`,
      question: conflict.resolutionQuestion,
      decisionCategory: conflict.decisionCategory,
      conflictId: conflict.id,
    })
  }

  const handled = new Set<string>()
  const passes: Array<(item: ReviewItem) => boolean> = [
    (item) => item.isCriticalBlocker,
    (item) => item.status === 'unclear',
    (item) => item.status === 'missing',
  ]

  for (const predicate of passes) {
    for (const item of items) {
      if (!isReportable(item) || handled.has(item.id) || !predicate(item)) continue
      handled.add(item.id)
      if (isResolvedCategory(item.decisionCategory, resolvedCategories)) continue
      pushUnique({
        id: `q-item-${item.id}`,
        question: questionFor(item),
        targetItemId: item.id,
        decisionCategory: item.decisionCategory,
      })
    }
  }

  return entries
}

/**
 * Builds the brief document, confirmed checklist, unresolved checklist and
 * prioritised client questions from the reviewed items, decisions and
 * conflicts. `_projectType` is accepted so callers can pass the active
 * project type uniformly; the outputs are category-driven and do not vary by
 * project type. Pure: none of the inputs is mutated.
 */
export function buildOutputs(
  _projectType: ProjectType,
  items: ReviewItem[],
  decisions: DecisionState[],
  conflicts: ConflictFlag[],
): {
  brief: BriefDocument
  confirmedChecklist: string[]
  unresolvedChecklist: string[]
  clientQuestions: string[]
  clientQuestionEntries: ClientQuestionEntry[]
} {
  const resolvedCategories = new Set<DecisionCategoryId>()
  for (const decision of decisions) {
    if (decision.resolved) resolvedCategories.add(decision.category)
  }

  return {
    brief: buildBrief(items, conflicts),
    confirmedChecklist: buildConfirmedChecklist(items),
    unresolvedChecklist: buildUnresolvedChecklist(items, conflicts),
    clientQuestions: buildClientQuestions(items, conflicts, resolvedCategories),
    clientQuestionEntries: buildClientQuestionEntries(items, conflicts, resolvedCategories),
  }
}
