import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { SHARED_DECISION_CATEGORIES } from '../data/rubrics'
import type {
  DecisionCategoryId,
  EvidenceQuote,
  ItemCategoryId,
  PrimaryStatus,
  RequirementIntent,
  ReviewItem,
  SourceProvenance,
} from '../types/review'

interface ClassificationPanelProps {
  items: ReviewItem[]
  onUpdateItem: (
    id: string,
    patch: Partial<
      Pick<
        ReviewItem,
        | 'label'
        | 'status'
        | 'intent'
        | 'isCriticalBlocker'
        | 'provenance'
        | 'userEdited'
      >
    >,
  ) => void
  onMarkResolved: (id: string) => void
  onAddUserNote: (payload: {
    decisionCategory: DecisionCategoryId
    label: string
    status: PrimaryStatus
    isCriticalBlocker: boolean
  }) => void
  onJumpToQuote: (quote: EvidenceQuote) => void
  highlightedItemId?: string | null
}

const GLYPHS = {
  check: 'm3.25 8.4 3.1 3.1 6.4-6.8',
  ban: 'M12.6 8a4.6 4.6 0 1 1-9.2 0 4.6 4.6 0 0 1 9.2 0ZM4.75 4.75l6.5 6.5',
  question: 'M6 6.1a2 2 0 1 1 2.7 1.9c-.6.3-.9.8-.9 1.4M7.85 11.6h.3',
  blocker:
    'M5.5 2.25h5l3.25 3.25v5L10.5 13.75h-5L2.25 10.5v-5L5.5 2.25ZM8 5v3.2M7.85 10.75h.3',
  quote:
    'M6.5 4H3.8v3h2.7v2.3c0 1.2-.6 2-1.7 2.4M12.5 4h-2.7v3h2.7v2.3c0 1.2-.6 2-1.7 2.4',
  pencil: 'M10.6 3.2l2.2 2.2-7.1 7.1-3 .8.8-3zM9.4 4.4l2.2 2.2',
  plus: 'M8 3.5v9M3.5 8h9',
} as const

function Glyph({
  d,
  className = 'h-3.5 w-3.5 shrink-0',
}: {
  d: string
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  )
}

const PROVENANCE_LABEL: Record<SourceProvenance, string> = {
  client_stated: 'Client-stated',
  user_added: 'User-added',
  user_confirmed: 'User-confirmed',
  system_rubric: 'System rubric',
}

const CATEGORY_LABEL = new Map<ItemCategoryId, string>(
  SHARED_DECISION_CATEGORIES.map((c) => [c.id, c.label]),
)

function categoryLabel(category: ItemCategoryId): string {
  if (category === 'design_direction') return 'Design Direction'
  return CATEGORY_LABEL.get(category) ?? category
}

function ItemCard({
  item,
  onUpdateItem,
  onMarkResolved,
  onJumpToQuote,
  isHighlighted = false,
}: {
  item: ReviewItem
  onUpdateItem: ClassificationPanelProps['onUpdateItem']
  onMarkResolved: ClassificationPanelProps['onMarkResolved']
  onJumpToQuote: ClassificationPanelProps['onJumpToQuote']
  isHighlighted?: boolean
}) {
  const [editing, setEditing] = useState(false)
  const [draftLabel, setDraftLabel] = useState(item.label)
  const cardId = useId()

  const isExclusion = item.intent === 'exclusion'
  const showBlockerLift =
    item.isCriticalBlocker && item.status !== 'confirmed' && !isExclusion

  const handleSaveLabel = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = draftLabel.trim()
    if (trimmed.length === 0) return
    onUpdateItem(item.id, { label: trimmed, userEdited: true })
    setEditing(false)
  }

  return (
    <article
      data-item-id={item.id}
      className={`br-card br-card-lift rounded-xl p-3.5 ${
        showBlockerLift ? 'br-card-blocker' : ''
      } ${isHighlighted ? 'ring-2 ring-[#5030e5] shadow-md transition' : ''}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
          {categoryLabel(item.decisionCategory)}
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          {item.isCriticalBlocker && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
              <Glyph d={GLYPHS.blocker} className="h-3 w-3 shrink-0" />
              BLOCKER
            </span>
          )}
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-600">
            {PROVENANCE_LABEL[item.provenance]}
          </span>
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSaveLabel} className="mt-2.5 space-y-2">
          <input
            type="text"
            value={draftLabel}
            onChange={(e) => setDraftLabel(e.target.value)}
            aria-label="Edit item label"
            className="w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="rounded-md bg-[#5030e5] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#4123cc]"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftLabel(item.label)
                setEditing(false)
              }}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-2 flex items-start justify-between gap-2">
          <p className="min-w-0 break-words text-sm font-medium text-slate-900">
            {item.label}
          </p>
          <button
            type="button"
            onClick={() => {
              setDraftLabel(item.label)
              setEditing(true)
            }}
            aria-label={`Edit ${item.label}`}
            className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <Glyph d={GLYPHS.pencil} className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {item.evidence.length > 0 ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {item.evidence.map((quote, idx) => {
            const chipTone =
              item.conflictRefs.length > 0
                ? 'border-rose-200 bg-rose-50 text-rose-900 hover:bg-rose-100'
                : item.status === 'confirmed'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                  : item.status === 'unclear'
                    ? 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100'
                    : 'border-indigo-200 bg-indigo-50 text-indigo-900 hover:bg-indigo-100'
            return (
              <button
                key={`${item.id}-q-${idx}-${quote.startIndex}`}
                type="button"
                onClick={() => onJumpToQuote(quote)}
                className={`inline-flex max-w-full items-center gap-1 rounded-md border px-2 py-0.5 text-left text-xs ${chipTone}`}
              >
                <Glyph d={GLYPHS.quote} className="h-3 w-3 shrink-0 opacity-75" />
                <span className="truncate">&ldquo;{quote.quote}&rdquo;</span>
              </button>
            )
          })}
        </div>
      ) : (
        <p className="mt-2 text-xs text-slate-500">
          No client quote — system gap / user note
        </p>
      )}

      <div className="-mx-3.5 -mb-3.5 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-b-xl border-t border-slate-200 bg-slate-50 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={`${cardId}-status`} className="sr-only">
            Status
          </label>
          <select
            id={`${cardId}-status`}
            value={item.status}
            onChange={(e) =>
              onUpdateItem(item.id, {
                status: e.target.value as PrimaryStatus,
                userEdited: true,
              })
            }
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
          >
            <option value="confirmed">Confirmed</option>
            <option value="unclear">Unclear</option>
            <option value="missing">Missing</option>
          </select>

          <label htmlFor={`${cardId}-intent`} className="sr-only">
            Intent
          </label>
          <select
            id={`${cardId}-intent`}
            value={item.intent ?? ''}
            onChange={(e) =>
              onUpdateItem(item.id, {
                intent: (e.target.value || null) as RequirementIntent | null,
                userEdited: true,
              })
            }
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
          >
            <option value="">No intent</option>
            <option value="inclusion">Inclusion</option>
            <option value="exclusion">Exclusion</option>
            <option value="tentative">Tentative</option>
            <option value="conditional">Conditional</option>
          </select>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={item.isCriticalBlocker}
            onChange={(e) =>
              onUpdateItem(item.id, {
                isCriticalBlocker: e.target.checked,
                userEdited: true,
              })
            }
            className="h-3.5 w-3.5 rounded border-slate-300 text-[#5030e5]"
          />
          <span className="whitespace-nowrap">Critical blocker</span>
        </label>
      </div>

      {item.status !== 'confirmed' && !isExclusion && (
        <div className="mt-2.5">
          <button
            type="button"
            onClick={() => onMarkResolved(item.id)}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            <Glyph d={GLYPHS.check} className="h-3.5 w-3.5" />
            Mark Resolved
          </button>
        </div>
      )}
    </article>
  )
}

export function ClassificationPanel({
  items,
  onUpdateItem,
  onMarkResolved,
  onAddUserNote,
  onJumpToQuote,
  highlightedItemId = null,
}: ClassificationPanelProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'blockers'>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [showNoteForm, setShowNoteForm] = useState(false)
  const [noteCategory, setNoteCategory] =
    useState<DecisionCategoryId>('scope_pages')
  const [noteStatus, setNoteStatus] = useState<PrimaryStatus>('unclear')
  const [noteLabel, setNoteLabel] = useState('')
  const [noteBlocker, setNoteBlocker] = useState(false)
  const [noteError, setNoteError] = useState<string | null>(null)
  const formId = useId()

  const activeItems = items.filter((item) => item.lifecycle !== 'superseded')
  const filteredItems = activeItems.filter((item) => {
    if (filterMode === 'blockers' && !item.isCriticalBlocker) return false
    if (categoryFilter !== 'all' && item.decisionCategory !== categoryFilter) {
      return false
    }
    return true
  })

  const missingItems = filteredItems.filter(
    (item) => item.status === 'missing' && item.intent !== 'exclusion',
  )
  const unclearItems = filteredItems.filter(
    (item) => item.status === 'unclear' && item.intent !== 'exclusion',
  )
  const confirmedItems = filteredItems.filter(
    (item) => item.status === 'confirmed' && item.intent !== 'exclusion',
  )
  const exclusionItems = filteredItems.filter(
    (item) => item.intent === 'exclusion',
  )

  const handleSubmitNote = (event: FormEvent) => {
    event.preventDefault()
    const trimmed = noteLabel.trim()
    if (trimmed.length === 0) {
      setNoteError('Enter a note before adding')
      return
    }
    setNoteError(null)
    onAddUserNote({
      decisionCategory: noteCategory,
      label: trimmed,
      status: noteStatus,
      isCriticalBlocker: noteBlocker,
    })
    setNoteLabel('')
    setNoteBlocker(false)
    setShowNoteForm(false)
  }

  return (
    <section aria-label="Classification Kanban Board" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            aria-pressed={filterMode === 'all'}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              filterMode === 'all'
                ? 'bg-[#5030e5] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All ({activeItems.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('blockers')}
            aria-pressed={filterMode === 'blockers'}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              filterMode === 'blockers'
                ? 'bg-red-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {(() => {
              const blockerCount = activeItems.filter((item) => item.isCriticalBlocker).length
              return `Blockers Only (${blockerCount} ${blockerCount === 1 ? 'item' : 'items'})`
            })()}
          </button>

          <label htmlFor={`${formId}-cat-filter`} className="sr-only">
            Filter by project category
          </label>
          <select
            id={`${formId}-cat-filter`}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800"
          >
            <option value="all">All Categories</option>
            {SHARED_DECISION_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowNoteForm((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          <Glyph d={GLYPHS.plus} className="h-3.5 w-3.5" />
          Add User Note / Clarification
        </button>
      </div>

      {showNoteForm && (
        <form
          onSubmit={handleSubmitNote}
          className="br-card space-y-3 rounded-xl p-4"
        >
          <p className="text-xs font-semibold text-slate-900">
            Add User Note / Clarification (no client quote fabricated)
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor={`${formId}-note-cat`}
                className="block text-xs font-medium text-slate-600"
              >
                Category
              </label>
              <select
                id={`${formId}-note-cat`}
                value={noteCategory}
                onChange={(e) =>
                  setNoteCategory(e.target.value as DecisionCategoryId)
                }
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                {SHARED_DECISION_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor={`${formId}-note-status`}
                className="block text-xs font-medium text-slate-600"
              >
                Status
              </label>
              <select
                id={`${formId}-note-status`}
                value={noteStatus}
                onChange={(e) =>
                  setNoteStatus(e.target.value as PrimaryStatus)
                }
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
              >
                <option value="unclear">Unclear</option>
                <option value="missing">Missing</option>
                <option value="confirmed">Confirmed</option>
              </select>
            </div>

            <div className="flex items-end">
              <label className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={noteBlocker}
                  onChange={(e) => setNoteBlocker(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 text-[#5030e5]"
                />
                <span className="whitespace-nowrap">Critical blocker</span>
              </label>
            </div>
          </div>

          <div>
            <label
              htmlFor={`${formId}-note-text`}
              className="block text-xs font-medium text-slate-600"
            >
              Note / clarification
            </label>
            <input
              id={`${formId}-note-text`}
              type="text"
              value={noteLabel}
              onChange={(e) => {
                setNoteLabel(e.target.value)
                if (noteError) setNoteError(null)
              }}
              placeholder="Enter clarification or user-added note..."
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
            />
            {noteError && (
              <p role="alert" className="mt-1 text-xs font-medium text-red-700">
                {noteError}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="rounded-lg bg-[#5030e5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4123cc]"
            >
              Add Note
            </button>
            <button
              type="button"
              onClick={() => setShowNoteForm(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-3">
        <div className="rounded-2xl border border-[#d6dbf7] border-t-4 border-t-[#5030e5] bg-[#eef0fb] p-3.5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full bg-[#5030e5]"
              />
              <h3 className="text-sm font-semibold text-slate-900">Missing</h3>
            </div>
            <span className="rounded-full bg-[#5030e5] px-2.5 py-0.5 text-xs font-semibold text-white">
              {missingItems.length}
            </span>
          </div>
          <div className="space-y-3">
            {missingItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-3 text-xs text-slate-500">
                No missing items.
              </p>
            ) : (
              missingItems.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  onUpdateItem={onUpdateItem}
                  onMarkResolved={onMarkResolved}
                  onJumpToQuote={onJumpToQuote}
                />
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#f2d699] border-t-4 border-t-[#f59e0b] bg-[#fdf3dc] p-3.5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]"
              />
              <h3 className="text-sm font-semibold text-slate-900">Unclear</h3>
            </div>
            <span className="rounded-full bg-[#d97706] px-2.5 py-0.5 text-xs font-semibold text-white">
              {unclearItems.length}
            </span>
          </div>
          <div className="space-y-3">
            {unclearItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-3 text-xs text-slate-500">
                No unclear items.
              </p>
            ) : (
              unclearItems.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  onUpdateItem={onUpdateItem}
                  onMarkResolved={onMarkResolved}
                  onJumpToQuote={onJumpToQuote}
                />
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-[#a7e3cb] border-t-4 border-t-[#10b981] bg-[#e3f6ef] p-3.5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full bg-[#10b981]"
              />
              <h3 className="text-sm font-semibold text-slate-900">
                Confirmed
              </h3>
            </div>
            <span className="rounded-full bg-[#059669] px-2.5 py-0.5 text-xs font-semibold text-white">
              {confirmedItems.length}
            </span>
          </div>
          <div className="space-y-3">
            {confirmedItems.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-3 text-xs text-slate-500">
                No confirmed items yet.
              </p>
            ) : (
              confirmedItems.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  onUpdateItem={onUpdateItem}
                  onMarkResolved={onMarkResolved}
                  onJumpToQuote={onJumpToQuote}
                />
              ))
            )}
          </div>

          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-100 p-3">
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                Explicit Exclusions
              </h4>
              <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {exclusionItems.length}
              </span>
            </div>
            {exclusionItems.length === 0 ? (
              <p className="text-xs text-slate-500">None stated</p>
            ) : (
              <div className="space-y-2.5">
                {exclusionItems.map((item) => (
                  <ItemCard
                    key={item.id}
                    isHighlighted={highlightedItemId === item.id}
                    item={item}
                    onUpdateItem={onUpdateItem}
                    onMarkResolved={onMarkResolved}
                    onJumpToQuote={onJumpToQuote}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
