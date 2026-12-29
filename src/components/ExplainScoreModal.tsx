import { useEffect, useRef, useState } from 'react'
import { SHARED_DECISION_CATEGORIES } from '../data/rubrics'
import type { DecisionCategoryId, DecisionState, ReadinessStatus } from '../types/review'

interface ExplainScoreModalProps {
  isOpen: boolean
  readinessScore: number | null
  readinessStatus: ReadinessStatus
  readinessLabel: string
  decisions: DecisionState[]
  errorMessage?: string | null
  onClose: () => void
  onSetApplicable: (
    category: DecisionCategoryId,
    applicable: boolean,
    reason?: string,
  ) => void
}

/** Human-readable blocker policy, shown as part of the basis column. */
const BLOCKER_POLICY_LABEL: Record<DecisionState['blockerPolicy'], string> = {
  if_missing: 'Blocks when missing',
  if_missing_or_conflict: 'Blocks when missing or conflicting',
  if_missing_or_vague: 'Blocks when missing or vague',
  non_blocker: 'Never blocks',
}

const DIALOG_TITLE_ID = 'explain-score-title'
const DIALOG_FORMULA_ID = 'explain-score-formula'

export function ExplainScoreModal({
  isOpen,
  readinessScore,
  readinessStatus,
  readinessLabel,
  decisions,
  errorMessage,
  onClose,
  onSetApplicable,
}: ExplainScoreModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const [pendingCategory, setPendingCategory] = useState<DecisionCategoryId | null>(
    null,
  )
  const [reasonDrafts, setReasonDrafts] = useState<
    Partial<Record<DecisionCategoryId, string>>
  >({})

  useEffect(() => {
    if (!isOpen) return
    closeButtonRef.current?.focus()
  }, [isOpen])

  const handleClose = () => {
    setPendingCategory(null)
    setReasonDrafts({})
    onClose()
  }

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setPendingCategory(null)
        setReasonDrafts({})
        onClose()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  useEffect(() => {
    if (!isOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen])

  if (!isOpen) return null

  const rows = SHARED_DECISION_CATEGORIES.map((def) => {
    const decision = decisions.find((entry) => entry.category === def.id)
    const applicable = decision?.applicable ?? true
    const resolved = decision?.resolved ?? false
    const hasConflict = decision?.hasConflict ?? false
    const isCriticalBlocker =
      def.blockerPolicy === 'non_blocker'
        ? false
        : (decision?.isCriticalBlocker ?? false)
    const weight = decision?.weight ?? def.weight
    const earned = applicable && resolved ? weight : 0
    const statusLabel = !applicable ? 'N/A' : resolved ? 'Resolved' : 'Unresolved'
    return {
      def,
      applicable,
      resolved,
      hasConflict,
      isCriticalBlocker,
      weight,
      earned,
      statusLabel,
      nonApplicableReason: decision?.nonApplicableReason?.trim() ?? '',
      resolutionBasis: decision?.resolutionBasis?.trim() ?? '',
    }
  })

  const resolvedWeight = rows.reduce((total, row) => total + row.earned, 0)
  const totalApplicableWeight = rows.reduce(
    (total, row) => total + (row.applicable ? row.weight : 0),
    0,
  )
  const computedScore =
    totalApplicableWeight === 0
      ? null
      : Math.round((resolvedWeight / totalApplicableWeight) * 100)
  const formulaScoreText =
    computedScore === null ? 'N/A' : `${computedScore}%`
  const reportedScoreText =
    readinessScore === null ? 'N/A' : `${readinessScore}%`

  const handleBackdropMouseDown = (
    event: React.MouseEvent<HTMLDivElement>,
  ): void => {
    if (event.target === event.currentTarget) handleClose()
  }

  const confirmNonApplicable = (category: DecisionCategoryId): void => {
    const reason = (reasonDrafts[category] ?? '').trim()
    if (reason.length === 0) return
    onSetApplicable(category, false, reason)
    setPendingCategory(null)
    setReasonDrafts((drafts) => {
      const next = { ...drafts }
      delete next[category]
      return next
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-6"
      onMouseDown={handleBackdropMouseDown}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={DIALOG_TITLE_ID}
        className="my-4 w-full max-w-4xl rounded-xl border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-4 sm:p-5">
          <div className="min-w-0">
            <h2
              id={DIALOG_TITLE_ID}
              className="text-lg font-semibold text-slate-950"
            >
              Explain Score
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Every scored category, the weight it carries, and what still needs
              clarifying.
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            className="shrink-0 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 active:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Close
          </button>
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <div
            id={DIALOG_FORMULA_ID}
            className="rounded-lg border border-slate-200 bg-slate-50 p-3 sm:p-4"
          >
            <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              Formula
            </p>
            <p className="mt-1 font-mono text-sm text-slate-900">
              round(Resolved Applicable Weight / Total Applicable Weight × 100)
            </p>
            <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              <div className="flex items-baseline gap-1.5">
                <dt className="text-slate-600">Resolved Applicable Weight:</dt>
                <dd className="font-semibold tabular-nums text-slate-950">
                  {resolvedWeight}
                </dd>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dt className="text-slate-600">Total Applicable Weight:</dt>
                <dd className="font-semibold tabular-nums text-slate-950">
                  {totalApplicableWeight}
                </dd>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dt className="text-slate-600">Score:</dt>
                <dd className="font-semibold tabular-nums text-slate-950">
                  {formulaScoreText}
                </dd>
              </div>
            </dl>
            {totalApplicableWeight === 0 && (
              <p className="mt-2 text-sm text-amber-800">
                No category is applicable, so the score is N/A rather than 100%.
              </p>
            )}
            <p className="mt-2 text-sm text-slate-700">
              Reported readiness: <span className="font-semibold">{reportedScoreText}</span>
              {readinessLabel.length > 0 && readinessLabel !== 'N/A' ? (
                <>
                  {' '}
                  &middot;{' '}
                  <span className="font-semibold">{readinessLabel}</span>
                </>
              ) : null}
              {readinessStatus === 'blocked' ? (
                <>
                  {' '}
                  &middot; critical blocker override active, so the score is
                  reported as blocked regardless of the weighted result.
                </>
              ) : null}
            </p>
          </div>

          {errorMessage !== undefined &&
            errorMessage !== null &&
            errorMessage.trim().length > 0 && (
              <p
                role="alert"
                className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm font-medium text-red-800"
              >
                {errorMessage}
              </p>
            )}

          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
              <caption className="sr-only">
                Readiness score breakdown by decision category
              </caption>
              <thead>
                <tr className="border-b border-slate-200 text-xs tracking-wide text-slate-500 uppercase">
                  <th scope="col" className="px-3 py-2 font-medium">
                    Category
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Weight
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Earned
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Blocker?
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Basis / Rule
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const { def } = row
                  const reasonInputId = `na-reason-${def.id}`
                  const isPending = pendingCategory === def.id
                  const draftReason = reasonDrafts[def.id] ?? ''
                  const trimmedDraft = draftReason.trim()
                  return (
                    <tr
                      key={def.id}
                      className="border-b border-slate-100 align-top last:border-b-0"
                    >
                      <td className="px-3 py-3">
                        <p className="font-medium text-slate-950">{def.label}</p>
                        <p className="mt-0.5 text-xs text-slate-600">
                          {BLOCKER_POLICY_LABEL[def.blockerPolicy]}
                        </p>
                        <div className="mt-2">
                          {row.applicable && !row.hasConflict && def.canBeNA && (
                            <>
                              {!isPending ? (
                                <button
                                  type="button"
                                  onClick={() => setPendingCategory(def.id)}
                                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                                >
                                  Mark N/A
                                </button>
                              ) : (
                                <div className="space-y-1.5">
                                  <label
                                    htmlFor={reasonInputId}
                                    className="block text-xs font-medium text-slate-700"
                                  >
                                    Justification for N/A (required)
                                  </label>
                                  <input
                                    id={reasonInputId}
                                    type="text"
                                    value={draftReason}
                                    onChange={(event) =>
                                      setReasonDrafts((drafts) => ({
                                        ...drafts,
                                        [def.id]: event.target.value,
                                      }))
                                    }
                                    placeholder="Why does this category not apply?"
                                    className="w-full rounded-md border border-slate-300 px-2 py-1 text-xs text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                                  />
                                  <div className="flex flex-wrap gap-1.5">
                                    <button
                                      type="button"
                                      disabled={trimmedDraft.length === 0}
                                      onClick={() =>
                                        confirmNonApplicable(def.id)
                                      }
                                      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                                    >
                                      Confirm N/A
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPendingCategory(null)}
                                      className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                  {trimmedDraft.length === 0 && (
                                    <p className="text-xs text-slate-600">
                                      A written justification is required before
                                      marking N/A.
                                    </p>
                                  )}
                                </div>
                              )}
                            </>
                          )}
                          {!row.applicable && (
                            <div className="space-y-1">
                              <p className="text-xs text-slate-600">
                                {row.nonApplicableReason.length > 0
                                  ? `N/A reason: ${row.nonApplicableReason}`
                                  : 'Marked not applicable.'}
                              </p>
                              <button
                                type="button"
                                onClick={() => onSetApplicable(def.id, true)}
                                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                              >
                                Mark applicable
                              </button>
                            </div>
                          )}
                          {row.applicable && row.hasConflict && (
                            <p className="text-xs text-amber-800">
                              Unresolved conflict &mdash; cannot be marked N/A.
                            </p>
                          )}
                          {row.applicable &&
                            !row.hasConflict &&
                            !def.canBeNA && (
                              <p className="text-xs text-slate-600">
                                Required &mdash; never N/A.
                              </p>
                            )}
                        </div>
                      </td>
                      <td className="px-3 py-3 tabular-nums text-slate-700">
                        {row.weight}
                      </td>
                      <td className="px-3 py-3">
                        <span className="font-medium text-slate-900">
                          {row.statusLabel}
                        </span>
                        {row.hasConflict && (
                          <span className="mt-1 block text-xs text-amber-800">
                            Conflict flagged
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 tabular-nums text-slate-700">
                        {row.earned}
                      </td>
                      <td className="px-3 py-3">
                        {row.applicable ? (
                          <span
                            className={
                              row.isCriticalBlocker
                                ? 'font-semibold text-red-700'
                                : 'font-medium text-slate-700'
                            }
                          >
                            {row.isCriticalBlocker ? 'Yes' : 'No'}
                          </span>
                        ) : (
                          <span className="text-slate-500">Not scored</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-slate-700">
                        {!row.applicable ? (
                          <span>
                            Not applicable
                            {row.nonApplicableReason.length > 0
                              ? ` — ${row.nonApplicableReason}`
                              : ''}
                          </span>
                        ) : (
                          <>
                            <span>
                              {row.resolutionBasis.length > 0
                                ? row.resolutionBasis
                                : def.resolvedRule}
                            </span>
                            <span className="mt-1 block text-xs text-slate-600">
                              N/A only if: {def.naRule}
                            </span>
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-600">
            Marking a category N/A only removes its weight from the score when
            no conflict is active for it. Conflicts are never hidden by an N/A
            toggle, and categories that are always required cannot be marked
            N/A.
          </p>
        </div>
      </div>
    </div>
  )
}
