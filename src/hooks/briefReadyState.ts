/**
 * BriefReady workspace state and pure session transitions.
 *
 * Keeps the entire single-screen workspace in one plain object so every
 * mutation is a pure, testable function: no React, no DOM, no `any` and no
 * `localStorage` writes on initial load (AGENTS.md §6). Persistence is only
 * read through the opt-in helpers in `src/lib/storage.ts`; the hook layer is
 * responsible for writing drafts and clearing storage.
 */

import type { BriefDocument, EvidenceQuote, ReviewResult } from '../types/review'
import { WORKED_EXAMPLES } from '../data/examples'
import type { WorkedExample } from '../data/examples'
import { analyzeRequest } from '../engine/analyze'
import { isPersistEnabled, loadSavedDraft } from '../lib/storage'

export interface BriefReadyState {
  draftText: string
  result: ReviewResult
  briefOverrides: Partial<BriefDocument>
  activeSampleLabel: string | null
  sourceViewMode: 'edit' | 'highlight'
  activeQuoteRange: EvidenceQuote | null
  isExplainOpen: boolean
  applicableError: string | null
  signOffClearedNotice: boolean
  persistEnabled: boolean
}

/**
 * Short label for a worked example (`"Example 2: Portfolio"` -> `"Example 2"`),
 * matching the wording used by the landing note and the header presets.
 */
function exampleLabel(example: WorkedExample): string {
  const colon = example.title.indexOf(':')
  return colon === -1 ? example.title.trim() : example.title.slice(0, colon).trim()
}

/** The in-memory fallback shown on first load: Example 2 (Portfolio, 144 chars). */
function defaultExample(): WorkedExample {
  return WORKED_EXAMPLES.find((example) => example.id === 'ex2') ?? WORKED_EXAMPLES[1]
}

/**
 * Builds the initial workspace state.
 *
 * Reads storage only when the user previously opted in and a structurally
 * valid draft exists; otherwise everything is computed in memory from the
 * default worked example. Never writes to `localStorage`.
 */
export function createInitialBriefReadyState(): BriefReadyState {
  if (isPersistEnabled()) {
    const saved = loadSavedDraft()
    if (saved !== null) {
      return {
        draftText: saved.draftText,
        result: saved.result,
        briefOverrides: saved.briefOverrides,
        activeSampleLabel: null,
        sourceViewMode: saved.result.originalText.length > 0 ? 'highlight' : 'edit',
        activeQuoteRange: null,
        isExplainOpen: false,
        applicableError: null,
        signOffClearedNotice: false,
        persistEnabled: true,
      }
    }
  }

  const example = defaultExample()
  return {
    draftText: example.text,
    result: analyzeRequest(example.text),
    briefOverrides: {},
    activeSampleLabel: exampleLabel(example),
    sourceViewMode: 'highlight',
    activeQuoteRange: null,
    isExplainOpen: false,
    applicableError: null,
    signOffClearedNotice: false,
    persistEnabled: false,
  }
}

/** Loads a worked example into the editor and analyses it fresh. */
export function applySelectExample(
  state: BriefReadyState,
  exampleId: string,
): BriefReadyState {
  const example = WORKED_EXAMPLES.find((candidate) => candidate.id === exampleId)
  if (example === undefined) return state

  return {
    ...state,
    draftText: example.text,
    result: analyzeRequest(example.text),
    briefOverrides: {},
    activeQuoteRange: null,
    applicableError: null,
    signOffClearedNotice: false,
    activeSampleLabel: exampleLabel(example),
    sourceViewMode: 'highlight',
  }
}

/**
 * Updates the editable draft text. The "sample loaded" label is kept only
 * while the text still matches the loaded worked example, and cleared as soon
 * as the user diverges from it.
 */
export function applyChangeDraft(state: BriefReadyState, next: string): BriefReadyState {
  if (state.draftText === next) return state

  const label = state.activeSampleLabel
  const stillMatchesSample =
    label !== null &&
    WORKED_EXAMPLES.some(
      (example) => exampleLabel(example) === label && example.text === next,
    )

  const nextResult =
    state.result.warnings.length > 0 && !/<[a-z][\s\S]*>/i.test(next)
      ? { ...state.result, warnings: [] }
      : state.result

  return {
    ...state,
    draftText: next,
    result: nextResult,
    activeSampleLabel: stillMatchesSample ? label : null,
  }
}

/** Runs the analysis on the current draft text, clearing per-run overrides. */
export function applyRunReview(state: BriefReadyState): BriefReadyState {
  if (state.draftText.trim().length === 0) return state
  const manualProjectType =
    state.result.activeProjectType !== state.result.detectedProjectType
      ? state.result.activeProjectType
      : null
  const analyzed = analyzeRequest(state.draftText)
  const result =
    manualProjectType !== null
      ? { ...analyzed, activeProjectType: manualProjectType }
      : analyzed

  return {
    ...state,
    result,
    briefOverrides: {},
    activeQuoteRange: null,
    applicableError: null,
    signOffClearedNotice: false,
    activeSampleLabel: null,
    sourceViewMode: 'highlight',
  }
}

/**
 * Clears the active workspace back to an empty review.
 */
export function applyClearSession(state: BriefReadyState): BriefReadyState {
  return {
    ...state,
    draftText: '',
    result: analyzeRequest(''),
    briefOverrides: {},
    activeQuoteRange: null,
    applicableError: null,
    signOffClearedNotice: false,
    activeSampleLabel: null,
    sourceViewMode: 'edit',
    persistEnabled: false,
  }
}
