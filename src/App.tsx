import { useEffect, useRef, useState } from 'react'
import { ConflictBanner } from './components/ConflictBanner'
import { ClassificationPanel } from './components/ClassificationPanel'
import { DevBlueprintPanel } from './components/DevBlueprintPanel'
import { ExplainScoreModal } from './components/ExplainScoreModal'
import { Header } from './components/Header'
import { OutputsPanel } from './components/OutputsPanel'
import { RubricPanel } from './components/RubricPanel'
import { Sidebar } from './components/Sidebar'
import { SourcePanel } from './components/SourcePanel'
import { SummaryBar } from './components/SummaryBar'
import { WORKED_EXAMPLES } from './data/examples'
import { useBriefReadyState } from './hooks/useBriefReadyState'
import {
  computeScoreDelta,
  formatSignOffStamp,
  type ScoreDelta,
  type SignOffSnapshot,
} from './lib/exportBrief'
import type { EvidenceQuote } from './types/review'

const SNAPSHOT_STORAGE_KEY = 'briefready.snapshots.v1'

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
  const [showDevBlueprint, setShowDevBlueprint] = useState(false)
  const [emptyReviewError, setEmptyReviewError] = useState<string | null>(null)
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null)
  const [scoreDeltaToast, setScoreDeltaToast] = useState<ScoreDelta | null>(null)
  const [isSignOffModalOpen, setIsSignOffModalOpen] = useState(false)
  const [reviewerNameDraft, setReviewerNameDraft] = useState('')
  const [signOffSnapshots, setSignOffSnapshots] = useState<SignOffSnapshot[]>(() => {
    try {
      const raw = window.localStorage.getItem(SNAPSHOT_STORAGE_KEY)
      return raw ? (JSON.parse(raw) as SignOffSnapshot[]) : []
    } catch {
      return []
    }
  })
  const [activeSnapshotId, setActiveSnapshotId] = useState<string | null>(null)

  const prevScoreRef = useRef<number | null>(result.readinessScore)
  const prevTextRef = useRef<string>(result.originalText)

  useEffect(() => {
    if (prevTextRef.current === result.originalText) {
      const delta = computeScoreDelta(prevScoreRef.current, result.readinessScore)
      if (delta) {
        setScoreDeltaToast(delta)
        const timer = window.setTimeout(() => setScoreDeltaToast(null), 2500)
        prevScoreRef.current = result.readinessScore
        return () => window.clearTimeout(timer)
      }
    }
    prevTextRef.current = result.originalText
    prevScoreRef.current = result.readinessScore
  }, [result.originalText, result.readinessScore])

  useEffect(() => {
    if (!persistEnabled) return
    try {
      window.localStorage.setItem(
        SNAPSHOT_STORAGE_KEY,
        JSON.stringify(signOffSnapshots),
      )
    } catch {
      // Ignore storage errors
    }
  }, [persistEnabled, signOffSnapshots])

  const mainRef = useRef<HTMLElement | null>(null)
  const boardRef = useRef<HTMLDivElement | null>(null)
  const sourceRef = useRef<HTMLDivElement | null>(null)
  const outputsRef = useRef<HTMLDivElement | null>(null)
  const rubricRef = useRef<HTMLDivElement | null>(null)
  const blueprintRef = useRef<HTMLDivElement | null>(null)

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
    section: 'board' | 'source' | 'outputs' | 'rubric' | 'blueprint',
  ): void => {
    if (section === 'board') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      document.documentElement.scrollTo({ top: 0, behavior: 'smooth' })
      document.body.scrollTo({ top: 0, behavior: 'smooth' })
      if (mainRef.current && mainRef.current.scrollHeight > mainRef.current.clientHeight) {
        mainRef.current.scrollTo({ top: 0, behavior: 'smooth' })
      }
      return
    }
    if (section === 'rubric') {
      setRubricExpanded(true)
    }
    if (section === 'blueprint') {
      setShowDevBlueprint(true)
    }
    const map = {
      source: sourceRef.current,
      outputs: outputsRef.current,
      rubric: rubricRef.current,
      blueprint: blueprintRef.current,
    }
    map[section]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const handleSelectHighlight = (itemId: string): void => {
    setHighlightedItemId(itemId)
    const el = document.querySelector(`[data-item-id="${CSS.escape(itemId)}"]`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    window.setTimeout(() => {
      setHighlightedItemId((current) => (current === itemId ? null : current))
    }, 1500)
  }

  const handleApplyQuestionReply = ({
    question,
    reply,
    targetItemId,
  }: {
    question: string
    reply: string
    targetItemId?: string
    conflictId?: string
  }): void => {
    const target = targetItemId
      ? result.items.find(
          (item) => item.id === targetItemId && item.lifecycle !== 'superseded',
        )
      : undefined
    if (target) {
      handleUpdateItem(target.id, {
        status: 'confirmed',
        isCriticalBlocker: false,
        provenance: 'user_confirmed',
        userEdited: true,
        label: `${target.label} — Client reply: "${reply}"`,
      })
      return
    }
    handleAddUserNote({
      decisionCategory: 'scope_pages',
      label: `Client reply: "${reply}" (re: ${question})`,
      status: 'confirmed',
      isCriticalBlocker: false,
    })
  }

  const handleRequestSignOff = (): void => {
    if (result.humanSignedOff) {
      handleToggleSignOff()
      return
    }
    setIsSignOffModalOpen(true)
  }

  const handleConfirmSignOff = (): void => {
    const stamp = formatSignOffStamp(
      reviewerNameDraft,
      result.readinessScore,
      result.criticalBlockerCount,
    )
    const snapshot: SignOffSnapshot = {
      id: `snap-${Date.now()}`,
      projectTitle: activeProjectTitle,
      reviewerName: reviewerNameDraft.trim() || 'Reviewer',
      readinessScore: result.readinessScore,
      blockerCount: result.criticalBlockerCount,
      timestamp: new Date().toISOString(),
      stamp,
      originalText: result.originalText,
    }
    setSignOffSnapshots((prev) => [snapshot, ...prev])
    setActiveSnapshotId(snapshot.id)
    setReviewerNameDraft('')
    setIsSignOffModalOpen(false)
    if (!result.humanSignedOff) {
      handleToggleSignOff()
    }
  }

  const handleClearAllSession = (): void => {
    setSignOffSnapshots([])
    setActiveSnapshotId(null)
    try {
      window.localStorage.removeItem(SNAPSHOT_STORAGE_KEY)
    } catch {
      // Ignore
    }
    handleClearSession()
  }

  return (
    <div className="min-h-screen bg-[#dce2ec] p-0 sm:p-4 lg:p-5">
      <div className="br-workspace-shadow mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-[1600px] overflow-x-clip bg-[#eef2f7] sm:rounded-[24px]">
        <Sidebar
          isCollapsed={isSidebarCollapsed}
          isMobileOpen={isMobileSidebarOpen}
          activeSampleLabel={activeSampleLabel}
          activeProjectTitle={activeProjectTitle}
          signOffSnapshots={signOffSnapshots}
          activeSnapshotId={activeSnapshotId}
          onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          onSelectExample={(id) => {
            setActiveSnapshotId(null)
            handleSelectExample(id)
          }}
          onSelectSnapshot={(id) => {
            const snap = signOffSnapshots.find((s) => s.id === id)
            if (!snap) return
            setActiveSnapshotId(snap.id)
            handleChangeDraft(snap.originalText)
            handleRunReview()
          }}
          onScrollToSection={handleScrollToSection}
          onOpenExplainScore={openExplainScore}
          onClearSession={handleClearAllSession}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            detectedProjectType={result.detectedProjectType}
            activeProjectType={result.activeProjectType}
            onSelectExample={handleSelectExample}
            onChangeProjectType={handleChangeProjectType}
            onRunReview={() => {
              if (draftText.trim().length === 0) {
                setEmptyReviewError(
                  'Paste a client request before running a review',
                )
                return
              }
              setEmptyReviewError(null)
              handleRunReview()
            }}
            onClearSession={handleClearSession}
            onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
            activeTitle={activeProjectTitle}
          />

          <main ref={mainRef} className="flex-1 space-y-5 p-4 sm:p-6">
            {emptyReviewError && (
              <p
                role="alert"
                className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900"
              >
                {emptyReviewError}
              </p>
            )}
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
              onToggleSignOff={handleRequestSignOff}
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
              onSelectHighlight={handleSelectHighlight}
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
                highlightedItemId={highlightedItemId}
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
                  clientQuestionEntries={result.clientQuestionEntries}
                  hasAnalyzedText={result.originalText.trim().length > 0}
                  projectTitle={activeProjectTitle}
                  projectTypeLabel={result.activeProjectType}
                  readinessScore={result.readinessScore}
                  gateLabel={result.readinessLabel}
                  onEditBriefField={handleEditBriefField}
                  onResetBriefField={handleResetBriefField}
                  onApplyQuestionReply={handleApplyQuestionReply}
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

            <div ref={blueprintRef}>
              <DevBlueprintPanel
                result={result}
                title={activeProjectTitle}
                isOpen={showDevBlueprint}
                onToggle={() => setShowDevBlueprint((prev) => !prev)}
              />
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

      {scoreDeltaToast && (
        <div
          role="status"
          aria-live="polite"
          className={`no-print fixed right-5 bottom-5 z-40 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-lg ${
            scoreDeltaToast.delta > 0
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
              : 'border-amber-300 bg-amber-50 text-amber-900'
          }`}
        >
          Readiness Score: {scoreDeltaToast.from}% &rarr; {scoreDeltaToast.to}% (
          {scoreDeltaToast.delta > 0
            ? `+${scoreDeltaToast.delta}%`
            : `${scoreDeltaToast.delta}%`}
          )
        </div>
      )}

      {isSignOffModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signoff-modal-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <h2
              id="signoff-modal-title"
              className="text-base font-bold text-slate-950"
            >
              Confirm Human Sign-off
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Record a timestamped snapshot of this review ({result.readinessScore === null ? 'N/A' : `${result.readinessScore}%`} — {result.criticalBlockerCount}{' '}
              {result.criticalBlockerCount === 1 ? 'blocker' : 'blockers'} remaining).
            </p>
            <label
              htmlFor="reviewer-name-input"
              className="mt-3 block text-xs font-medium text-slate-700"
            >
              Reviewer name (optional)
            </label>
            <input
              id="reviewer-name-input"
              type="text"
              value={reviewerNameDraft}
              onChange={(e) => setReviewerNameDraft(e.target.value)}
              placeholder="e.g. Alex"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5030e5]"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsSignOffModalOpen(false)
                  setReviewerNameDraft('')
                }}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSignOff}
                className="rounded-lg bg-[#5030e5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4325cc]"
              >
                Save Sign-off Snapshot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
