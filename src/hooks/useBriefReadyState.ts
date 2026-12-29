/**
 * React binding for the BriefReady workspace state.
 *
 * The hook is a thin adapter: every transition lives in `briefReadyState.ts`
 * and `briefReadyMutations.ts` as a pure function, and persistence goes
 * through the opt-in helpers in `src/lib/storage.ts`. Nothing is written to
 * `localStorage` unless the user previously opted in (AGENTS.md §6); the
 * initial state itself is built by `createInitialBriefReadyState`, which only
 * ever reads storage.
 */

import { useEffect, useState } from 'react'
import type {
  BriefDocument,
  DecisionCategoryId,
  EvidenceQuote,
  ProjectType,
} from '../types/review'
import { clearSavedDraft, saveDraft, setPersistFlag } from '../lib/storage'
import type { BriefReadyState } from './briefReadyState'
import {
  applyChangeDraft,
  applyClearSession,
  applyRunReview,
  applySelectExample,
  createInitialBriefReadyState,
} from './briefReadyState'
import type { ItemEditPatch, UserNotePayload } from './briefReadyMutations'
import {
  applyAddUserNote,
  applyChangeProjectType,
  applyMarkResolved,
  applySetApplicable,
  applyToggleSignOff,
  applyUpdateItem,
} from './briefReadyMutations'

/** Workspace state plus every handler the single-screen UI needs. */
export interface BriefReadyStateController extends BriefReadyState {
  handleSelectExample: (exampleId: string) => void
  handleChangeDraft: (next: string) => void
  handleRunReview: () => void
  handleClearSession: () => void
  handleChangeProjectType: (next: ProjectType) => void
  handleUpdateItem: (id: string, patch: ItemEditPatch) => void
  handleMarkResolved: (id: string) => void
  handleAddUserNote: (payload: UserNotePayload) => void
  handleSetApplicable: (
    category: DecisionCategoryId,
    applicable: boolean,
    reason?: string,
  ) => void
  handleToggleSignOff: () => void
  handleEditBriefField: (field: keyof BriefDocument, value: string) => void
  handleResetBriefField: (field: keyof BriefDocument) => void
  handleJumpToQuote: (quote: EvidenceQuote) => void
  handleTogglePersist: (enabled: boolean) => void
  setSourceViewMode: (mode: 'edit' | 'highlight') => void
  openExplainScore: () => void
  closeExplainScore: () => void
}

/** Returns a copy of `overrides` with one brief field set. */
function withOverride(
  overrides: Partial<BriefDocument>,
  field: keyof BriefDocument,
  value: string,
): Partial<BriefDocument> {
  const next: Partial<BriefDocument> = { ...overrides }
  next[field] = value
  return next
}

/** Returns a copy of `overrides` with one brief field removed. */
function withoutOverride(
  overrides: Partial<BriefDocument>,
  field: keyof BriefDocument,
): Partial<BriefDocument> {
  const next: Partial<BriefDocument> = { ...overrides }
  delete next[field]
  return next
}

export function useBriefReadyState(): BriefReadyStateController {
  const [state, setState] = useState<BriefReadyState>(createInitialBriefReadyState)

  // Draft persistence is opt-in: only save while the user has enabled it.
  // With the default `persistEnabled: false` nothing is ever written.
  useEffect(() => {
    if (!state.persistEnabled) return
    if (
      state.draftText === '' &&
      state.result.originalText === '' &&
      Object.keys(state.briefOverrides).length === 0
    ) {
      return
    }
    saveDraft({
      draftText: state.draftText,
      result: state.result,
      briefOverrides: state.briefOverrides,
    })
  }, [state.persistEnabled, state.draftText, state.result, state.briefOverrides])

  function handleSelectExample(exampleId: string): void {
    setState((s) => applySelectExample(s, exampleId))
  }

  function handleChangeDraft(next: string): void {
    setState((s) => applyChangeDraft(s, next))
  }

  function handleRunReview(): void {
    setState(applyRunReview)
  }

  function handleClearSession(): void {
    clearSavedDraft()
    setState(applyClearSession)
  }

  function handleChangeProjectType(next: ProjectType): void {
    setState((s) => applyChangeProjectType(s, next))
  }

  function handleUpdateItem(id: string, patch: ItemEditPatch): void {
    setState((s) => applyUpdateItem(s, id, patch))
  }

  function handleMarkResolved(id: string): void {
    setState((s) => applyMarkResolved(s, id))
  }

  function handleAddUserNote(payload: UserNotePayload): void {
    setState((s) => applyAddUserNote(s, payload))
  }

  function handleSetApplicable(
    category: DecisionCategoryId,
    applicable: boolean,
    reason?: string,
  ): void {
    setState((s) => applySetApplicable(s, category, applicable, reason))
  }

  function handleToggleSignOff(): void {
    setState(applyToggleSignOff)
  }

  function handleEditBriefField(field: keyof BriefDocument, value: string): void {
    setState((s) => ({
      ...s,
      briefOverrides: withOverride(s.briefOverrides, field, value),
    }))
  }

  function handleResetBriefField(field: keyof BriefDocument): void {
    setState((s) => ({
      ...s,
      briefOverrides: withoutOverride(s.briefOverrides, field),
    }))
  }

  function handleJumpToQuote(quote: EvidenceQuote): void {
    setState((s) => ({
      ...s,
      sourceViewMode: 'highlight',
      activeQuoteRange: quote,
    }))
  }

  function handleTogglePersist(enabled: boolean): void {
    setPersistFlag(enabled)
    if (enabled) {
      // Persist the current draft immediately once the flag is on.
      saveDraft({
        draftText: state.draftText,
        result: state.result,
        briefOverrides: state.briefOverrides,
      })
    }
    setState((s) => ({ ...s, persistEnabled: enabled }))
  }

  function setSourceViewMode(mode: 'edit' | 'highlight'): void {
    setState((s) => ({ ...s, sourceViewMode: mode }))
  }

  function openExplainScore(): void {
    setState((s) => ({ ...s, isExplainOpen: true, applicableError: null }))
  }

  function closeExplainScore(): void {
    setState((s) => ({ ...s, isExplainOpen: false, applicableError: null }))
  }

  return {
    ...state,
    handleSelectExample,
    handleChangeDraft,
    handleRunReview,
    handleClearSession,
    handleChangeProjectType,
    handleUpdateItem,
    handleMarkResolved,
    handleAddUserNote,
    handleSetApplicable,
    handleToggleSignOff,
    handleEditBriefField,
    handleResetBriefField,
    handleJumpToQuote,
    handleTogglePersist,
    setSourceViewMode,
    openExplainScore,
    closeExplainScore,
  }
}
