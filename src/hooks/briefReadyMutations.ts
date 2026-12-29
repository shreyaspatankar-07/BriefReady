/**
 * Pure user-driven transitions over an existing BriefReady review.
 *
 * Every function returns a new `BriefReadyState` and never mutates the input
 * state, `result.originalText` or any item's `evidence` quotes. Each mutation
 * that touches review content goes through `recalculateReview` so scoring,
 * decisions and generated outputs stay in sync with the edited items.
 *
 * No React, no DOM, no `any`, no storage access.
 */

import type {
  DecisionCategoryId,
  PrimaryStatus,
  ProjectType,
  ReviewItem,
  ReviewResult,
} from '../types/review'
import { recalculateReview } from '../engine/analyze'
import { applyNonApplicable } from '../engine/score'
import type { BriefReadyState } from './briefReadyState'

/** The subset of item fields an inline edit is allowed to change. */
export type ItemEditPatch = Partial<
  Pick<
    ReviewItem,
    'label' | 'status' | 'intent' | 'isCriticalBlocker' | 'provenance' | 'userEdited'
  >
>

/** Payload for a user-added note / clarification (never a fabricated quote). */
export interface UserNotePayload {
  decisionCategory: DecisionCategoryId
  label: string
  status: PrimaryStatus
  isCriticalBlocker: boolean
}

/** Deterministic id scan: next free `user-note-<n>` (starts at 1). */
function nextUserNoteId(items: readonly ReviewItem[]): string {
  let max = 0
  for (const item of items) {
    const match = /^user-note-(\d+)$/.exec(item.id)
    if (match === null) continue
    const value = Number.parseInt(match[1], 10)
    if (Number.isFinite(value) && value > max) max = value
  }
  return `user-note-${max + 1}`
}

/**
 * Applies an inline edit patch to one item. `evidence` and `conflictRefs` are
 * copied verbatim (never rewritten), `userEdited` is forced on and provenance
 * defaults to `user_confirmed` unless the patch says otherwise.
 */
function mergeItemEdit(item: ReviewItem, patch: ItemEditPatch): ReviewItem {
  return {
    ...item,
    label: patch.label ?? item.label,
    status: patch.status ?? item.status,
    intent: patch.intent === undefined ? item.intent : patch.intent,
    isCriticalBlocker: patch.isCriticalBlocker ?? item.isCriticalBlocker,
    provenance: patch.provenance ?? 'user_confirmed',
    userEdited: true,
    evidence: item.evidence.map((quote) => ({
      quote: quote.quote,
      startIndex: quote.startIndex,
      endIndex: quote.endIndex,
    })),
    conflictRefs: [...item.conflictRefs],
  }
}

/** Recalculates a result after items changed, flagging a cleared sign-off. */
function withUpdatedItems(
  state: BriefReadyState,
  items: ReviewItem[],
): BriefReadyState {
  const wasSignedOff = state.result.humanSignedOff
  const updated: ReviewResult = { ...state.result, items }
  const result = recalculateReview(updated, { materialChange: true })
  return { ...state, result, signOffClearedNotice: wasSignedOff }
}

/**
 * Switches the active project type and re-generates outputs. Non-material:
 * human sign-off, all items (including user notes and inline edits) and the
 * original text are preserved verbatim.
 */
export function applyChangeProjectType(
  state: BriefReadyState,
  next: ProjectType,
): BriefReadyState {
  const updated: ReviewResult = { ...state.result, activeProjectType: next }
  const result = recalculateReview(updated, { materialChange: false })
  return { ...state, result }
}

/**
 * Applies an inline edit to the item with `id`. Any other item is kept as-is.
 * A material change resets `humanSignedOff` and lights `signOffClearedNotice`
 * when the prior state was signed off.
 */
export function applyUpdateItem(
  state: BriefReadyState,
  id: string,
  patch: ItemEditPatch,
): BriefReadyState {
  const items = state.result.items.map((item) =>
    item.id === id ? mergeItemEdit(item, patch) : item,
  )
  return withUpdatedItems(state, items)
}

/**
 * Marks the item with `id` as user-confirmed: `confirmed`, `user_confirmed`,
 * edited, and no longer flagged as a blocker. Evidence is untouched.
 */
export function applyMarkResolved(
  state: BriefReadyState,
  id: string,
): BriefReadyState {
  const items = state.result.items.map((item) =>
    item.id === id
      ? mergeItemEdit(item, {
          status: 'confirmed',
          provenance: 'user_confirmed',
          userEdited: true,
          isCriticalBlocker: false,
        })
      : item,
  )
  return withUpdatedItems(state, items)
}

/**
 * Appends a user-added note as a new item with no evidence and no conflicts,
 * then recalculates. User notes never produce a client quote.
 */
export function applyAddUserNote(
  state: BriefReadyState,
  payload: UserNotePayload,
): BriefReadyState {
  const id = nextUserNoteId(state.result.items)
  const note: ReviewItem = {
    id,
    decisionCategory: payload.decisionCategory,
    status: payload.status,
    intent: payload.status === 'confirmed' ? 'inclusion' : null,
    provenance: 'user_added',
    lifecycle: 'active',
    label: payload.label,
    evidence: [],
    conflictRefs: [],
    applicable: true,
    isCriticalBlocker: payload.isCriticalBlocker,
    userEdited: true,
  }
  return withUpdatedItems(state, [...state.result.items, note])
}

/**
 * Marks a decision category applicable / not applicable. Rejections are
 * surfaced through `applicableError` and leave the state (apart from the
 * error string) unchanged; a successful change recalculates.
 */
export function applySetApplicable(
  state: BriefReadyState,
  category: DecisionCategoryId,
  applicable: boolean,
  reason?: string,
): BriefReadyState {
  const res = applyNonApplicable(state.result.decisions, category, applicable, reason)
  if (res.error !== undefined) {
    return { ...state, applicableError: res.error }
  }

  const wasSignedOff = state.result.humanSignedOff
  const updated: ReviewResult = { ...state.result, decisions: res.decisions }
  const result = recalculateReview(updated, { materialChange: true })
  return {
    ...state,
    result,
    applicableError: null,
    signOffClearedNotice: wasSignedOff,
  }
}

/**
 * Toggles human sign-off. Non-material, so the sign-off checkbox itself is
 * preserved; any pending "cleared" notice is dismissed.
 */
export function applyToggleSignOff(state: BriefReadyState): BriefReadyState {
  const updated: ReviewResult = {
    ...state.result,
    humanSignedOff: !state.result.humanSignedOff,
  }
  const result = recalculateReview(updated, { materialChange: false })
  return { ...state, result, signOffClearedNotice: false }
}
