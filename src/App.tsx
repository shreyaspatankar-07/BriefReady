import { useRef } from 'react'
import { ConflictBanner } from './components/ConflictBanner'
import { ClassificationPanel } from './components/ClassificationPanel'
import { ExplainScoreModal } from './components/ExplainScoreModal'
import { Header } from './components/Header'
import { OutputsPanel } from './components/OutputsPanel'
import { RubricPanel } from './components/RubricPanel'
import { SummaryBar } from './components/SummaryBar'
import { useBriefReadyState } from './hooks/useBriefReadyState'
import type { EvidenceQuote } from './types/review'

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700'

/**
 * Splits `text` into the slice around `quote` when the quote still matches the
 * analysed text verbatim, otherwise `null`. Never invents a highlight.
 */
function splitOnQuote(
  text: string,
  quote: EvidenceQuote | null,
): { before: string; match: string; after: string } | null {
  if (quote === null) return null
  if (quote.startIndex < 0 || quote.endIndex > text.length) return null
  if (quote.startIndex >= quote.endIndex) return null
  if (text.slice(quote.startIndex, quote.endIndex) !== quote.quote) return null
  return {
    before: text.slice(0, quote.startIndex),
    match: text.slice(quote.startIndex, quote.endIndex),
    after: text.slice(quote.endIndex),
  }
}

export default function App() {
  const {
    draftText,
    result,
    briefOverrides,
    activeSampleLabel,
    sourceViewMode,
    activeQuoteRange,
    isExplainOpen,
    applicableError,
    signOffClearedNotice,
    persistEnabled,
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
  } = useBriefReadyState()

  const sourceRef = useRef<HTMLDivElement | null>(null)

  const confirmedItemCount = result.items.filter(
    (item) =>
      item.status === 'confirmed' &&
      item.intent !== 'exclusion' &&
      item.lifecycle !== 'superseded',
  ).length

  const handleJump = (quote: EvidenceQuote): void => {
    handleJumpToQuote(quote)
    if (window.innerWidth < 1024) {
      sourceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }

  const isHighlightMode = sourceViewMode === 'highlight'
  const parts = isHighlightMode
    ? splitOnQuote(result.originalText, activeQuoteRange)
    : null
  const conflictCount = result.conflicts.length

  return (
    <div className="min-h-svh bg-slate-50 text-slate-950">
      <Header
        detectedProjectType={result.detectedProjectType}
        activeProjectType={result.activeProjectType}
        onSelectExample={handleSelectExample}
        onChangeProjectType={handleChangeProjectType}
        onRunReview={handleRunReview}
        onClearSession={handleClearSession}
      />

      <SummaryBar
        readinessScore={result.readinessScore}
        readinessStatus={result.readinessStatus}
        readinessLabel={result.readinessLabel}
        resolvedCategoryCount={result.resolvedCategoryCount}
        applicableCategoryCount={result.applicableCategoryCount}
        confirmedItemCount={confirmedItemCount}
        criticalBlockerCount={result.criticalBlockerCount}
        criticalBlockerCategories={result.criticalBlockerCategories}
        humanSignedOff={result.humanSignedOff}
        onToggleSignOff={handleToggleSignOff}
        onOpenExplainScore={openExplainScore}
      />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        <div className="space-y-2">
          {activeSampleLabel === 'Example 2' ? (
            <p className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">
              Loaded Example 2 so you can explore right away — paste any client
              request or click Clear Session.
            </p>
          ) : null}

          {signOffClearedNotice ? (
            <p
              role="status"
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900"
            >
              Human sign-off was automatically cleared because a scope decision
              changed.
            </p>
          ) : null}

          {result.warnings.length > 0 ? (
            <ul
              aria-label="Input warnings"
              className="space-y-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600"
            >
              {result.warnings.map((warning, index) => (
                <li key={`warning-${index}`} className="break-words">
                  {warning}
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="mt-4 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="min-w-0 space-y-5 lg:col-span-7">
            <div ref={sourceRef} className="min-w-0 scroll-mt-4">
              <section
                aria-label="Source text"
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold tracking-tight text-slate-900">
                    Client request
                  </h2>
                  <div
                    role="group"
                    aria-label="Source view mode"
                    className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5"
                  >
                    <button
                      type="button"
                      aria-pressed={!isHighlightMode}
                      onClick={() => setSourceViewMode('edit')}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                        isHighlightMode
                          ? 'text-slate-600 hover:bg-white'
                          : 'bg-blue-700 text-white'
                      } ${FOCUS_RING}`}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      aria-pressed={isHighlightMode}
                      onClick={() => setSourceViewMode('highlight')}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                        isHighlightMode
                          ? 'bg-blue-700 text-white'
                          : 'text-slate-600 hover:bg-white'
                      } ${FOCUS_RING}`}
                    >
                      Highlight
                    </button>
                  </div>
                </div>

                {isHighlightMode ? (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    {result.originalText.length === 0 ? (
                      <p className="text-sm text-slate-600">
                        No source text analysed yet — paste a client request in
                        Edit mode and click Run Review.
                      </p>
                    ) : (
                      <p className="text-sm leading-relaxed break-words whitespace-pre-wrap text-slate-800">
                        {parts ? (
                          <>
                            {parts.before}
                            <mark className="rounded bg-amber-200 px-0.5 text-slate-950">
                              {parts.match}
                            </mark>
                            {parts.after}
                          </>
                        ) : (
                          result.originalText
                        )}
                      </p>
                    )}
                    {parts ? (
                      <p className="mt-2 text-xs text-slate-600">
                        Highlighted quote:{' '}
                        <q className="break-words">{parts.match}</q>
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <label className="mt-3 block">
                    <span className="sr-only">Client request text</span>
                    <textarea
                      value={draftText}
                      onChange={(event) => handleChangeDraft(event.target.value)}
                      rows={8}
                      placeholder="Paste the client brief or request here…"
                      className={`mt-0 block w-full resize-y rounded-lg border border-slate-300 bg-white p-3 font-mono text-sm text-slate-900 shadow-sm placeholder:text-slate-400 ${FOCUS_RING}`}
                    />
                  </label>
                )}
              </section>
            </div>

            <ConflictBanner
              conflicts={result.conflicts}
              onJumpToQuote={handleJump}
            />

            <ClassificationPanel
              items={result.items}
              onUpdateItem={handleUpdateItem}
              onMarkResolved={handleMarkResolved}
              onAddUserNote={handleAddUserNote}
              onJumpToQuote={handleJump}
            />

            <RubricPanel
              activeProjectType={result.activeProjectType}
              detectedProjectType={result.detectedProjectType}
            />
          </div>

          <div className="mt-6 min-w-0 lg:sticky lg:top-4 lg:col-span-5 lg:mt-0">
            <OutputsPanel
              brief={result.brief}
              briefOverrides={briefOverrides}
              confirmedChecklist={result.confirmedChecklist}
              unresolvedChecklist={result.unresolvedChecklist}
              clientQuestions={result.clientQuestions}
              onEditBriefField={handleEditBriefField}
              onResetBriefField={handleResetBriefField}
            />
          </div>
        </div>
      </main>

      <footer className="mt-8 border-t border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-4 py-5 text-xs text-slate-600 sm:px-6">
          <p>
            All analysis runs locally in your browser — no backend, no external
            AI APIs, no tracking.
          </p>

          <p>
            {conflictCount} conflict flag{conflictCount === 1 ? '' : 's'}
          </p>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="persist-toggle"
              className="flex items-start gap-2 text-xs text-slate-700"
            >
              <input
                id="persist-toggle"
                type="checkbox"
                checked={persistEnabled}
                onChange={(event) => handleTogglePersist(event.target.checked)}
                className={`mt-0.5 h-3.5 w-3.5 rounded border-slate-400 ${FOCUS_RING}`}
              />
              <span>
                Save draft locally in this browser (off by default)
              </span>
            </label>

            {persistEnabled ? (
              <p
                role="status"
                className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900"
              >
                Browser storage is not encrypted and may be visible to other
                users on this device profile.
              </p>
            ) : null}
          </div>

          <p className="text-slate-500">
            Team ComX · BriefReady — HackTheFuture Round 2
          </p>
        </div>
      </footer>

      <ExplainScoreModal
        isOpen={isExplainOpen}
        readinessScore={result.readinessScore}
        readinessStatus={result.readinessStatus}
        readinessLabel={result.readinessLabel}
        decisions={result.decisions}
        errorMessage={applicableError}
        onClose={closeExplainScore}
        onSetApplicable={handleSetApplicable}
      />
    </div>
  )
}
