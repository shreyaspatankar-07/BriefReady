import { useRef, useState } from 'react'
import { ConflictBanner } from './components/ConflictBanner'
import { ClassificationPanel } from './components/ClassificationPanel'
import { ExplainScoreModal } from './components/ExplainScoreModal'
import { Header } from './components/Header'
import { OutputsPanel } from './components/OutputsPanel'
import { RubricPanel } from './components/RubricPanel'
import { Sidebar } from './components/Sidebar'
import { SourcePanel } from './components/SourcePanel'
import { SummaryBar } from './components/SummaryBar'
import { WORKED_EXAMPLES } from './data/examples'
import { useBriefReadyState } from './hooks/useBriefReadyState'
import type { EvidenceQuote } from './types/review'

export default function App() {
  const {
    draftText,
    result,
    briefOverrides,
    activeSampleLabel,
    sourceViewMode,
    activeQuoteRange,
    isExplainOpen,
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

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)
  const [rubricExpanded, setRubricExpanded] = useState(false)

  const boardRef = useRef<HTMLDivElement | null>(null)
  const sourceRef = useRef<HTMLDivElement | null>(null)
  const outputsRef = useRef<HTMLDivElement | null>(null)
  const rubricRef = useRef<HTMLDivElement | null>(null)

  const confirmedItemCount = result.items.filter(
    (item) =>
      item.status === 'confirmed' &&
      item.intent !== 'exclusion' &&
      item.lifecycle !== 'superseded',
  ).length

  const activeProjectTitle =
    WORKED_EXAMPLES.find(
      (ex) =>
        activeSampleLabel !== null &&
        ex.title.toLowerCase().startsWith(activeSampleLabel.toLowerCase()),
    )?.title ?? 'Custom Client Request'

  const handleJump = (quote: EvidenceQuote): void => {
    handleJumpToQuote(quote)
    if (window.innerWidth < 1024) {
      sourceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }

  const handleScrollToSection = (
    section: 'board' | 'source' | 'outputs' | 'rubric',
  ): void => {
    if (section === 'board') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (section === 'rubric') {
      setRubricExpanded(true)
    }
    const map = {
      source: sourceRef.current,
      outputs: outputsRef.current,
      rubric: rubricRef.current,
    }
    map[section]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="min-h-screen bg-[#dce2ec] p-0 sm:p-4 lg:p-5">
      <div className="br-workspace-shadow mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-[1600px] overflow-x-clip bg-[#eef2f7] sm:rounded-[24px]">
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          isMobileOpen={isMobileSidebarOpen}
          activeSampleLabel={activeSampleLabel}
          activeProjectTitle={activeProjectTitle}
          onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          onSelectExample={handleSelectExample}
          onScrollToSection={handleScrollToSection}
          onOpenExplainScore={openExplainScore}
          onClearSession={handleClearSession}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            detectedProjectType={result.detectedProjectType}
            activeProjectType={result.activeProjectType}
            onSelectExample={handleSelectExample}
            onChangeProjectType={handleChangeProjectType}
            onRunReview={handleRunReview}
            onClearSession={handleClearSession}
            onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
            activeTitle={activeProjectTitle}
          />

          <main className="flex-1 space-y-5 p-4 sm:p-6">
            {activeSampleLabel === 'Example 2' && (
              <p
                role="status"
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs text-indigo-900"
              >
                Loaded Example 2 so you can explore right away — paste any
                client message to run your own review.
              </p>
            )}

            {signOffClearedNotice && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-950"
              >
                Human sign-off was automatically cleared because a requirement or
                applicability decision changed.
              </div>
            )}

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

            <div ref={sourceRef}>
              <SourcePanel
                draftText={draftText}
                originalText={result.originalText}
                items={result.items}
                conflicts={result.conflicts}
                warnings={result.warnings}
                sourceViewMode={sourceViewMode}
                activeQuoteRange={activeQuoteRange}
                onChangeDraft={handleChangeDraft}
                onChangeViewMode={setSourceViewMode}
              />
            </div>

            {result.conflicts.length > 0 && (
              <ConflictBanner
                conflicts={result.conflicts}
                onJumpToQuote={handleJump}
              />
            )}

            <div ref={boardRef}>
              <ClassificationPanel
                key={result.originalText}
                items={result.items}
                onUpdateItem={handleUpdateItem}
                onMarkResolved={handleMarkResolved}
                onAddUserNote={handleAddUserNote}
                onJumpToQuote={handleJump}
              />
            </div>

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              <div ref={outputsRef} className="min-w-0 lg:col-span-8">
                <OutputsPanel
                  brief={result.brief}
                  briefOverrides={briefOverrides}
                  confirmedChecklist={result.confirmedChecklist}
                  unresolvedChecklist={result.unresolvedChecklist}
                  clientQuestions={result.clientQuestions}
                  hasAnalyzedText={result.originalText.trim().length > 0}
                  onEditBriefField={handleEditBriefField}
                  onResetBriefField={handleResetBriefField}
                />
              </div>

              <div ref={rubricRef} className="min-w-0 lg:col-span-4">
                <RubricPanel
                  activeProjectType={result.activeProjectType}
                  detectedProjectType={result.detectedProjectType}
                  expanded={rubricExpanded}
                  onToggleExpanded={() => setRubricExpanded((prev) => !prev)}
                />
              </div>
            </div>
          </main>

          <footer className="border-t border-slate-200 bg-slate-50/70 px-4 py-4 text-xs text-slate-600 sm:px-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="font-medium text-slate-700">
                  All analysis runs locally in your browser. Zero backend, zero
                  AI APIs, zero telemetry. · {result.conflicts.length}{' '}
                  {result.conflicts.length === 1 ? 'conflict' : 'conflicts'}{' '}
                  detected.
                </p>
                <p className="text-slate-500">
                  Team ComX · BriefReady — HackTheFuture Round 2
                </p>
              </div>

              <div className="flex flex-col items-start gap-1 sm:items-end">
                <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-slate-800">
                  <input
                    type="checkbox"
                    checked={persistEnabled}
                    onChange={(e) => handleTogglePersist(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-[#5030e5]"
                  />
                  <span>Save draft locally (browser storage)</span>
                </label>
                {persistEnabled && (
                  <p className="text-[11px] text-amber-800">
                    Warning: browser storage is not encrypted. Anyone with
                    access to this browser or device can read a saved draft.
                  </p>
                )}
              </div>
            </div>
          </footer>
        </div>
      </div>

      <ExplainScoreModal
        isOpen={isExplainOpen}
        onClose={closeExplainScore}
        readinessScore={result.readinessScore}
        readinessStatus={result.readinessStatus}
        readinessLabel={result.readinessLabel}
        decisions={result.decisions}
        onSetApplicable={handleSetApplicable}
      />
    </div>
  )
}
