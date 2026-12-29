import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { buildMailtoHref, formatMarkdownBrief } from '../lib/exportBrief'
import type { BriefDocument, ClientQuestionEntry } from '../types/review'

interface OutputsPanelProps {
  brief: BriefDocument
  briefOverrides: Partial<BriefDocument>
  confirmedChecklist: string[]
  unresolvedChecklist: string[]
  clientQuestions: string[]
  clientQuestionEntries?: ClientQuestionEntry[]
  hasAnalyzedText?: boolean
  projectTitle?: string
  projectTypeLabel?: string
  readinessScore?: number | null
  gateLabel?: string
  onEditBriefField: (field: keyof BriefDocument, value: string) => void
  onResetBriefField: (field: keyof BriefDocument) => void
  onApplyQuestionReply?: (payload: {
    question: string
    reply: string
    targetItemId?: string
    conflictId?: string
  }) => void
}

type TabId = 'brief' | 'checklists' | 'questions'
type CopyTarget = 'brief' | 'checklist' | 'questions'

const FIELDS: ReadonlyArray<{ key: keyof BriefDocument; label: string; hint: string }> = [
  { key: 'deliverableType', label: 'Deliverable Type', hint: 'What is being built, in the client’s own words.' },
  { key: 'projectObjective', label: 'Project Objective', hint: 'The stated purpose: sales, showcasing, booking, lead generation.' },
  { key: 'scopeAndPages', label: 'Scope & Pages', hint: 'Page counts, product counts and listed pages. Never guessed.' },
  { key: 'functionalFeatures', label: 'Functional Features', hint: 'Confirmed features only; tentative or conditional items are labelled.' },
  { key: 'exclusions', label: 'Exclusions', hint: 'What the client explicitly said is out of scope. Kept separate from deliverables.' },
  { key: 'designDirection', label: 'Design Direction', hint: 'Visual direction statements and subjective wording to clarify.' },
  { key: 'timeline', label: 'Timeline', hint: 'Deadlines and durations exactly as stated.' },
  { key: 'contentOwnership', label: 'Content Ownership', hint: 'Who provides photos, copy and other content.' },
  { key: 'responsibilities', label: 'Responsibilities', hint: 'Hosting, domain, deployment, store publishing, maintenance.' },
  { key: 'constraintsAndBudget', label: 'Constraints & Budget', hint: 'Budget amounts or ranges; vague wording stays unresolved.' },
  { key: 'acceptanceCriteria', label: 'Acceptance Criteria', hint: 'Sign-off, formats, revision counts.' },
]

const TABS: ReadonlyArray<{ id: TabId; label: string }> = [
  { id: 'brief', label: 'Editable Brief' },
  { id: 'checklists', label: 'Checklists' },
  { id: 'questions', label: 'Client Questions' },
]

const EMPTY_BRIEF_NOTE = 'No client statement — “To be confirmed”.'

function effectiveBrief(brief: BriefDocument, overrides: Partial<BriefDocument>): BriefDocument {
  const merged: BriefDocument = { ...brief }
  for (const { key } of FIELDS) {
    const override = overrides[key]
    if (override !== undefined) merged[key] = override
  }
  return merged
}

function formatBriefText(doc: BriefDocument): string {
  return FIELDS.map(({ key, label }) => `${label}:\n${doc[key]}`).join('\n\n')
}

function formatChecklistText(confirmed: string[], unresolved: string[]): string {
  const confirmedLines = confirmed.length > 0 ? confirmed.map((entry) => `- ${entry}`) : ['(none)']
  const unresolvedLines = unresolved.length > 0 ? unresolved.map((entry) => `- ${entry}`) : ['(none)']
  return [
    'CONFIRMED DELIVERABLES & AGREED FACTS',
    ...confirmedLines,
    '',
    'UNRESOLVED DECISIONS',
    ...unresolvedLines,
  ].join('\n')
}

function formatQuestionsText(questions: string[]): string {
  if (questions.length === 0) return 'No client questions — all decisions are resolved.'
  return questions.map((question, index) => `${index + 1}. ${question}`).join('\n')
}

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700'

export function OutputsPanel({
  brief,
  briefOverrides,
  confirmedChecklist,
  unresolvedChecklist,
  clientQuestions,
  clientQuestionEntries,
  hasAnalyzedText = true,
  projectTitle = 'BriefReady Summary',
  projectTypeLabel = 'Project',
  readinessScore = null,
  gateLabel = 'Not evaluated',
  onEditBriefField,
  onResetBriefField,
  onApplyQuestionReply,
}: OutputsPanelProps) {
  const [activeTab, setActiveTab] = useState<TabId>('brief')
  const [copied, setCopied] = useState<CopyTarget | null>(null)
  const [questionDrafts, setQuestionDrafts] = useState<Record<string, string>>({})
  const [fallback, setFallback] = useState<{ target: CopyTarget; text: string } | null>(null)
  const baseId = useId()
  const copyTimer = useRef<number | null>(null)
  const fallbackTextareaRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(
    () => () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
    },
    [],
  )

  useEffect(() => {
    if (fallback === null) return
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setFallback(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [fallback])

  useEffect(() => {
    if (fallback === null) return
    const textarea = fallbackTextareaRef.current
    if (textarea !== null) {
      textarea.focus()
      textarea.select()
    }
  }, [fallback])

  const liveBrief = effectiveBrief(brief, briefOverrides)
  const briefText = formatBriefText(liveBrief)
  const checklistText = formatChecklistText(confirmedChecklist, unresolvedChecklist)
  const questionsText = formatQuestionsText(clientQuestions)

  const tabId = (id: TabId): string => `${baseId}-tab-${id}`
  const panelId = (id: TabId): string => `${baseId}-panel-${id}`

  const handleCopy = async (text: string, target: CopyTarget): Promise<void> => {
    try {
      const clipboard: Clipboard | undefined = navigator.clipboard
      if (clipboard !== undefined && typeof clipboard.writeText === 'function') {
        await clipboard.writeText(text)
        setCopied(target)
        if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
        copyTimer.current = window.setTimeout(() => setCopied(null), 2500)
        return
      }
    } catch {
      // Clipboard blocked or unavailable — fall through to manual copy.
    }
    setCopied(null)
    setFallback({ target, text })
  }

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number): void => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const delta = event.key === 'ArrowRight' ? 1 : -1
    const next = TABS[(index + delta + TABS.length) % TABS.length]
    setActiveTab(next.id)
    document.getElementById(tabId(next.id))?.focus()
  }

  const copiedLabel =
    copied === null
      ? ''
      : copied === 'brief'
        ? 'Copied brief!'
        : copied === 'checklist'
          ? 'Copied checklist!'
          : 'Copied questions!'

  return (
    <section
      aria-labelledby={`${baseId}-heading`}
      className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id={`${baseId}-heading`} className="text-lg font-semibold text-slate-900">
            Outputs
          </h2>
          <p className="text-sm text-slate-600">
            Plain-text deliverables generated locally from confirmed facts only.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopy(briefText, 'brief')}
            className={`rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 ${FOCUS_RING}`}
          >
            Copy Brief
          </button>
          <button
            type="button"
            onClick={() => void handleCopy(checklistText, 'checklist')}
            className={`rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 ${FOCUS_RING}`}
          >
            Copy Checklist
          </button>
          <button
            type="button"
            onClick={() => void handleCopy(questionsText, 'questions')}
            className={`rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 ${FOCUS_RING}`}
          >
            Copy Questions
          </button>
          <a
            href={buildMailtoHref(projectTypeLabel, clientQuestions)}
            className={`no-print rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 ${FOCUS_RING}`}
          >
            Send via Email
          </a>
          <button
            type="button"
            onClick={() => {
              const md = formatMarkdownBrief({
                projectTitle,
                projectTypeLabel,
                readinessScore,
                gateLabel,
                briefText,
                confirmedChecklist,
                unresolvedChecklist,
                clientQuestions,
              })
              const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
              const url = URL.createObjectURL(blob)
              const link = document.createElement('a')
              link.href = url
              link.download = 'briefready-summary.md'
              link.click()
              URL.revokeObjectURL(url)
            }}
            className={`no-print rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 ${FOCUS_RING}`}
          >
            Download .md
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className={`no-print rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 ${FOCUS_RING}`}
          >
            Print / Save PDF
          </button>
        </div>
      </div>

      <div role="status" aria-live="polite" className="min-h-5 text-sm font-medium text-emerald-700">
        {copied !== null && (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs">
            <span aria-hidden="true">✓</span>
            {copiedLabel}
          </span>
        )}
      </div>

      <div
        role="tablist"
        aria-label="Review outputs"
        className="mt-2 flex flex-wrap gap-1 border-b border-slate-200"
      >
        {TABS.map((tab, index) => {
          const selected = activeTab === tab.id
          return (
            <button
              key={tab.id}
              id={tabId(tab.id)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId(tab.id)}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={`-mb-px rounded-t-md border px-3 py-2 text-sm font-medium ${FOCUS_RING} ${
                selected
                  ? 'border-slate-300 border-b-white bg-white text-blue-800'
                  : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {activeTab === 'brief' && (
        <div
          role="tabpanel"
          id={panelId('brief')}
          aria-labelledby={tabId('brief')}
          className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2"
        >
          {FIELDS.map((field) => {
            const fieldId = `${baseId}-field-${field.key}`
            const value = liveBrief[field.key]
            const overridden = briefOverrides[field.key] !== undefined
            return (
              <div key={field.key} className="flex min-w-0 flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor={fieldId} className="text-sm font-semibold text-slate-800">
                    {field.label}
                  </label>
                  {overridden && (
                    <span className="flex items-center gap-2">
                      <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900">
                        User-edited
                      </span>
                      <button
                        type="button"
                        onClick={() => onResetBriefField(field.key)}
                        aria-label={`Reset ${field.label} to the generated value`}
                        className={`rounded px-1.5 py-0.5 text-xs font-medium text-blue-700 underline hover:text-blue-900 ${FOCUS_RING}`}
                      >
                        Reset
                      </button>
                    </span>
                  )}
                </div>
                <textarea
                  id={fieldId}
                  value={value}
                  rows={2}
                  spellCheck={false}
                  aria-describedby={`${fieldId}-hint`}
                  onChange={(event) => onEditBriefField(field.key, event.target.value)}
                  className={`w-full resize-y rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 ${FOCUS_RING}`}
                />
                <p id={`${fieldId}-hint`} className="text-xs text-slate-500">
                  {overridden ? 'Overrides the generated value for this session.' : value === 'To be confirmed' ? EMPTY_BRIEF_NOTE : field.hint}
                </p>
              </div>
            )
          })}
        </div>
      )}

      {activeTab === 'checklists' && (
        <div
          role="tabpanel"
          id={panelId('checklists')}
          aria-labelledby={tabId('checklists')}
          className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2"
        >
          <div className="rounded-md border border-emerald-200 bg-emerald-50/50 p-3">
            <h3 className="text-sm font-semibold text-emerald-900">
              Confirmed Deliverables &amp; Agreed Facts <span className="font-normal text-emerald-800">({confirmedChecklist.length})</span>
            </h3>
            {confirmedChecklist.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">No confirmed deliverables yet.</p>
            ) : (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-800">
                {confirmedChecklist.map((entry, index) => (
                  <li key={`confirmed-${index}-${entry}`} className="break-words">{entry}</li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-md border border-amber-200 bg-amber-50/50 p-3">
            <h3 className="text-sm font-semibold text-amber-900">
              Unresolved Decisions <span className="font-normal text-amber-800">({unresolvedChecklist.length})</span>
            </h3>
            {unresolvedChecklist.length === 0 ? (
              <p className="mt-2 text-sm text-slate-600">No unresolved decisions.</p>
            ) : (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-800">
                {unresolvedChecklist.map((entry, index) => (
                  <li key={`unresolved-${index}-${entry}`} className="break-words">{entry}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {activeTab === 'questions' && (
        <div role="tabpanel" id={panelId('questions')} aria-labelledby={tabId('questions')} className="mt-4">
          {clientQuestions.length === 0 ? (
            <p
              className={`rounded-md border p-3 text-sm ${
                hasAnalyzedText
                  ? 'border-emerald-200 bg-emerald-50/50 text-emerald-900'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              {hasAnalyzedText
                ? 'All decisions are resolved — there are no client questions to send.'
                : 'Run a review first to generate client questions.'}
            </p>
          ) : (
            <ol className="list-decimal space-y-3 pl-5 text-sm text-slate-800">
              {(clientQuestionEntries && clientQuestionEntries.length > 0
                ? clientQuestionEntries
                : clientQuestions.map((q, idx) => ({
                    id: `q-fallback-${idx}`,
                    question: q,
                    targetItemId: undefined,
                    conflictId: undefined,
                  }))
              ).map((entry, index) => {
                const draft = questionDrafts[entry.id] ?? ''
                const trimmed = draft.trim()
                return (
                  <li key={entry.id} className="break-words">
                    <p>{entry.question}</p>
                    {onApplyQuestionReply && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          if (!trimmed) return
                          onApplyQuestionReply({
                            question: entry.question,
                            reply: trimmed,
                            targetItemId: entry.targetItemId,
                            conflictId: entry.conflictId,
                          })
                          setQuestionDrafts((prev) => {
                            const next = { ...prev }
                            delete next[entry.id]
                            return next
                          })
                        }}
                        className="no-print mt-1.5 flex flex-wrap items-center gap-2"
                      >
                        <input
                          type="text"
                          value={draft}
                          onChange={(e) =>
                            setQuestionDrafts((prev) => ({
                              ...prev,
                              [entry.id]: e.target.value,
                            }))
                          }
                          placeholder="Paste client's reply..."
                          aria-label={`Reply for question ${index + 1}`}
                          className="min-w-[14rem] flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                        />
                        <button
                          type="submit"
                          disabled={trimmed.length === 0}
                          className="rounded-md bg-[#5030e5] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#4325cc] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Apply
                        </button>
                      </form>
                    )}
                  </li>
                )
              })}
            </ol>
          )}
        </div>
      )}

      {fallback !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${baseId}-fallback-title`}
            className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-4 shadow-xl sm:p-6"
          >
            <h3 id={`${baseId}-fallback-title`} className="text-base font-semibold text-slate-900">
              Manual Copy Fallback
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Clipboard access is unavailable in this browser. The text below is selected — press Ctrl+C (Windows) or Cmd+C (macOS) to copy it.
            </p>
            <label htmlFor={`${baseId}-fallback-text`} className="sr-only">
              Formatted plain text ready to copy manually
            </label>
            <textarea
              id={`${baseId}-fallback-text`}
              ref={fallbackTextareaRef}
              readOnly
              value={fallback.text}
              rows={10}
              spellCheck={false}
              onFocus={(event) => event.currentTarget.select()}
              className={`mt-3 w-full resize-y rounded-md border border-slate-300 bg-slate-50 px-2.5 py-2 font-mono text-xs text-slate-900 ${FOCUS_RING}`}
            />
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setFallback(null)}
                className={`rounded-md bg-blue-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-800 ${FOCUS_RING}`}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
