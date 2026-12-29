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
}

const GLYPHS = {
  check: 'm3.25 8.4 3.1 3.1 6.4-6.8',
  ban: 'M12.6 8a4.6 4.6 0 1 1-9.2 0 4.6 4.6 0 0 1 9.2 0ZM4.75 4.75l6.5 6.5',
  question:
    'M6 6.1a2 2 0 1 1 2.7 1.9c-.6.3-.9.8-.9 1.4M7.85 11.6h.3',
  blocker:
    'M5.5 2.25h5l3.25 3.25v5L10.5 13.75h-5L2.25 10.5v-5L5.5 2.25ZM8 5v3.2M7.85 10.75h.3',
  quote:
    'M6.5 4H3.8v3h2.7v2.3c0 1.2-.6 2-1.7 2.4M12.5 4h-2.7v3h2.7v2.3c0 1.2-.6 2-1.7 2.4',
  pencil: 'M10.6 3.2l2.2 2.2-7.1 7.1-3 .8.8-3zM9.4 4.4l2.2 2.2',
  plus: 'M8 3.5v9M3.5 8h9',
  chevron: 'm3.5 6 4.5 4.5L12.5 6',
  dash: 'M3.5 8h9',
  refresh:
    'M12.8 6.3A4.9 4.9 0 1 0 12.9 9.7M12.9 3.3v3.1h-3.1',
  clock: 'M12.6 8a4.6 4.6 0 1 1-9.2 0 4.6 4.6 0 0 1 9.2 0ZM8 5.2V8l2 1.25',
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
    >
      <path d={d} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const RUBRIC_LABELS = new Map<DecisionCategoryId, string>(
  SHARED_DECISION_CATEGORIES.map((def) => [def.id, def.label]),
)

function categoryLabel(id: ItemCategoryId): string {
  if (id === 'design_direction') return 'Design Direction'
  return RUBRIC_LABELS.get(id) ?? id
}

function isDecisionCategoryId(value: string): value is DecisionCategoryId {
  return SHARED_DECISION_CATEGORIES.some((def) => def.id === value)
}

function isPrimaryStatus(value: string): value is PrimaryStatus {
  return value === 'confirmed' || value === 'unclear' || value === 'missing'
}

function toIntent(value: string): RequirementIntent | null {
  if (
    value === 'inclusion' ||
    value === 'exclusion' ||
    value === 'tentative' ||
    value === 'conditional'
  ) {
    return value
  }
  return null
}

const STATUS_LABELS: Record<PrimaryStatus, string> = {
  confirmed: 'Confirmed',
  unclear: 'Unclear',
  missing: 'Missing',
}

const STATUS_BADGE: Record<PrimaryStatus, string> = {
  confirmed: 'border-emerald-300 bg-emerald-50 text-emerald-900',
  unclear: 'border-amber-300 bg-amber-50 text-amber-900',
  missing: 'border-slate-300 bg-slate-100 text-slate-800',
}

const STATUS_GLYPH: Record<PrimaryStatus, string> = {
  confirmed: GLYPHS.check,
  unclear: GLYPHS.question,
  missing: GLYPHS.dash,
}

const PROVENANCE_LABELS: Record<SourceProvenance, string> = {
  client_stated: 'Client-stated',
  user_added: 'User-added',
  user_confirmed: 'User-confirmed',
  system_rubric: 'System rubric',
}

const PROVENANCE_BADGE: Record<SourceProvenance, string> = {
  client_stated: 'border-sky-300 bg-sky-50 text-sky-900',
  user_added: 'border-violet-300 bg-violet-50 text-violet-900',
  user_confirmed: 'border-teal-300 bg-teal-50 text-teal-900',
  system_rubric: 'border-slate-300 bg-slate-50 text-slate-700',
}

const INTENT_OPTIONS: readonly { value: string; label: string }[] = [
  { value: '', label: '(none)' },
  { value: 'inclusion', label: 'Inclusion' },
  { value: 'exclusion', label: 'Exclusion' },
  { value: 'tentative', label: 'Tentative' },
  { value: 'conditional', label: 'Conditional' },
]

const STATUS_OPTIONS: readonly PrimaryStatus[] = [
  'confirmed',
  'unclear',
  'missing',
]

const CONTROL_CLASS =
  'w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700'

const BUTTON_CLASS =
  'inline-flex items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 active:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 active:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700'

interface ItemCardProps {
  item: ReviewItem
  onUpdateItem: ClassificationPanelProps['onUpdateItem']
  onMarkResolved: (id: string) => void
  onJumpToQuote: (quote: EvidenceQuote) => void
}

function ItemCard({
  item,
  onUpdateItem,
  onMarkResolved,
  onJumpToQuote,
}: ItemCardProps) {
  const [editing, setEditing] = useState(false)
  const [draftLabel, setDraftLabel] = useState(item.label)
  const fieldId = useId()
  const displayLabel =
    item.label.trim().length > 0 ? item.label : '(unlabelled item)'

  const startEditing = () => {
    setDraftLabel(item.label)
    setEditing(true)
  }

  const cancelEditing = () => {
    setDraftLabel(item.label)
    setEditing(false)
  }

  const saveLabel = () => {
    const next = draftLabel.trim()
    if (next.length === 0) return
    onUpdateItem(item.id, { label: next, userEdited: true })
    setEditing(false)
  }

  const handleLabelSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    saveLabel()
  }

  const handleStatusChange = (value: string) => {
    if (!isPrimaryStatus(value)) return
    onUpdateItem(item.id, { status: value, userEdited: true })
  }

  const handleIntentChange = (value: string) => {
    onUpdateItem(item.id, { intent: toIntent(value), userEdited: true })
  }

  const handleBlockerChange = (checked: boolean) => {
    onUpdateItem(item.id, { isCriticalBlocker: checked, userEdited: true })
  }

  const canMarkResolved =
    item.status === 'unclear' || item.status === 'missing'

  return (
    <li className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        {editing ? (
          <form
            onSubmit={handleLabelSubmit}
            className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
          >
            <label htmlFor={`${fieldId}-label`} className="sr-only">
              Edit item label
            </label>
            <input
              id={`${fieldId}-label`}
              type="text"
              value={draftLabel}
              onChange={(event) => setDraftLabel(event.target.value)}
              className="min-w-0 flex-1 basis-48 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            />
            <button type="submit" className={PRIMARY_BUTTON_CLASS}>
              Save
            </button>
            <button
              type="button"
              onClick={cancelEditing}
              className={BUTTON_CLASS}
            >
              Cancel
            </button>
          </form>
        ) : (
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="min-w-0 break-words text-sm font-semibold text-slate-900">
              {displayLabel}
            </h3>
            <button
              type="button"
              onClick={startEditing}
              aria-label={`Edit label for ${displayLabel}`}
              className={BUTTON_CLASS}
            >
              <Glyph d={GLYPHS.pencil} className="h-3 w-3 shrink-0" />
              Edit
            </button>
          </div>
        )}

        {item.isCriticalBlocker && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-red-700 bg-red-600 px-2 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase">
            <Glyph d={GLYPHS.blocker} className="h-3 w-3 shrink-0" />
            BLOCKER
          </span>
        )}
      </div>

      <ul
        aria-label="Item tags"
        className="mt-2 flex flex-wrap items-center gap-1.5"
      >
        <li className="rounded-full border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-800">
          {categoryLabel(item.decisionCategory)}
        </li>
        <li
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${
            STATUS_BADGE[item.status]
          }`}
        >
          <Glyph d={STATUS_GLYPH[item.status]} className="h-3 w-3 shrink-0" />
          {STATUS_LABELS[item.status]}
        </li>
        <li
          className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
            PROVENANCE_BADGE[item.provenance]
          }`}
        >
          {PROVENANCE_LABELS[item.provenance]}
        </li>
        {item.lifecycle !== 'active' && (
          <li className="inline-flex items-center gap-1 rounded-full border border-fuchsia-300 bg-fuchsia-50 px-2 py-0.5 text-xs font-medium text-fuchsia-900">
            <Glyph
              d={
                item.lifecycle === 'superseded' ? GLYPHS.clock : GLYPHS.refresh
              }
              className="h-3 w-3 shrink-0"
            />
            {item.lifecycle === 'superseded' ? 'Superseded' : 'Conflicting'}
          </li>
        )}
        {item.applicable === false && (
          <li className="rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
            Not applicable
          </li>
        )}
      </ul>

      <div className="mt-2">
        {item.evidence.length > 0 ? (
          <ul aria-label="Source quotes" className="flex flex-wrap gap-1.5">
            {item.evidence.map((quote, index) => (
              <li
                key={`${item.id}-quote-${quote.startIndex}-${quote.endIndex}-${index}`}
                className="min-w-0 max-w-full"
              >
                <button
                  type="button"
                  onClick={() => onJumpToQuote(quote)}
                  aria-label={`Jump to quoted phrase: ${quote.quote}`}
                  className="flex min-w-0 items-start gap-1.5 rounded-md border border-slate-300 bg-slate-50 px-2 py-1 text-left text-xs text-slate-800 hover:bg-slate-100 active:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  <span className="mt-0.5 text-slate-500">
                    <Glyph d={GLYPHS.quote} className="h-3 w-3 shrink-0" />
                  </span>
                  <span className="min-w-0 break-words">
                    &ldquo;{quote.quote}&rdquo;
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-500 italic">
            No client quote — system gap / user note
          </p>
        )}
      </div>

      {item.clarificationQuestion !== undefined &&
        item.clarificationQuestion.trim().length > 0 && (
          <p className="mt-2 text-xs text-slate-600">
            <span className="font-medium text-slate-700">Open question:</span>{' '}
            {item.clarificationQuestion}
          </p>
        )}

      <div className="mt-3 grid grid-cols-1 items-end gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex min-w-0 flex-col gap-1">
          <label
            htmlFor={`${fieldId}-status`}
            className="text-xs font-medium tracking-wide text-slate-500 uppercase"
          >
            Status
          </label>
          <select
            id={`${fieldId}-status`}
            value={item.status}
            onChange={(event) => handleStatusChange(event.target.value)}
            className={CONTROL_CLASS}
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex min-w-0 flex-col gap-1">
          <label
            htmlFor={`${fieldId}-intent`}
            className="text-xs font-medium tracking-wide text-slate-500 uppercase"
          >
            Intent
          </label>
          <select
            id={`${fieldId}-intent`}
            value={item.intent ?? ''}
            onChange={(event) => handleIntentChange(event.target.value)}
            className={CONTROL_CLASS}
          >
            {INTENT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <label
          className={`inline-flex cursor-pointer items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm font-medium focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-700 ${
            item.isCriticalBlocker
              ? 'border-red-300 bg-red-50 text-red-900'
              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <input
            type="checkbox"
            checked={item.isCriticalBlocker}
            onChange={(event) => handleBlockerChange(event.target.checked)}
            className="h-4 w-4 shrink-0 accent-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          />
          <Glyph
            d={GLYPHS.blocker}
            className="h-3.5 w-3.5 shrink-0"
          />
          Critical blocker
        </label>

        {canMarkResolved && (
          <button
            type="button"
            onClick={() => onMarkResolved(item.id)}
            aria-label={`Mark resolved: ${displayLabel}`}
            className={`${PRIMARY_BUTTON_CLASS} w-full sm:w-auto`}
          >
            <Glyph d={GLYPHS.check} className="h-3.5 w-3.5 shrink-0" />
            Mark Resolved
          </button>
        )}
      </div>
    </li>
  )
}

interface ItemGroupProps {
  headingId: string
  title: string
  description: string
  glyph: string
  headingTone: string
  badgeTone: string
  items: ReviewItem[]
  onUpdateItem: ClassificationPanelProps['onUpdateItem']
  onMarkResolved: (id: string) => void
  onJumpToQuote: (quote: EvidenceQuote) => void
}

function ItemGroup({
  headingId,
  title,
  description,
  glyph,
  headingTone,
  badgeTone,
  items,
  onUpdateItem,
  onMarkResolved,
  onJumpToQuote,
}: ItemGroupProps) {
  return (
    <section aria-labelledby={headingId} className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h2
          id={headingId}
          className={`flex items-center gap-1.5 text-sm font-semibold ${headingTone}`}
        >
          <Glyph d={glyph} className="h-4 w-4 shrink-0" />
          {title}
        </h2>
        <span
          className={`rounded-full border px-2 py-0.5 text-xs font-semibold tabular-nums ${badgeTone}`}
        >
          {items.length}
        </span>
        <span className="text-xs text-slate-500">{description}</span>
      </div>

      {items.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500 italic">
          No items in this group.
        </p>
      ) : (
        <ul className="mt-2 space-y-2.5">
          {items.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onUpdateItem={onUpdateItem}
              onMarkResolved={onMarkResolved}
              onJumpToQuote={onJumpToQuote}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

export function ClassificationPanel({
  items,
  onUpdateItem,
  onMarkResolved,
  onAddUserNote,
  onJumpToQuote,
}: ClassificationPanelProps) {
  const headingBase = useId()
  const noteFieldId = useId()

  const [noteOpen, setNoteOpen] = useState(false)
  const [noteCategory, setNoteCategory] =
    useState<DecisionCategoryId>('core_features')
  const [noteLabel, setNoteLabel] = useState('')
  const [noteStatus, setNoteStatus] = useState<'confirmed' | 'unclear'>(
    'confirmed',
  )
  const [noteBlocker, setNoteBlocker] = useState(false)

  // Each item belongs to exactly one group: exclusions are partitioned out
  // first so they can never appear among confirmed deliverables.
  const exclusions = items.filter((item) => item.intent === 'exclusion')
  const confirmed = items.filter(
    (item) => item.intent !== 'exclusion' && item.status === 'confirmed',
  )
  const unclear = items.filter(
    (item) => item.intent !== 'exclusion' && item.status === 'unclear',
  )
  const missing = items.filter(
    (item) => item.intent !== 'exclusion' && item.status === 'missing',
  )

  const handleNoteSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = noteLabel.trim()
    if (trimmed.length === 0) return
    onAddUserNote({
      decisionCategory: noteCategory,
      label: trimmed,
      status: noteStatus,
      isCriticalBlocker: noteBlocker,
    })
    setNoteLabel('')
    setNoteBlocker(false)
    setNoteOpen(false)
  }

  return (
    <section
      aria-label="Classified review items"
      className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <ItemGroup
        headingId={`${headingBase}-confirmed`}
        title="Confirmed"
        description="Agreed deliverables and features — exclusions are listed separately."
        glyph={GLYPHS.check}
        headingTone="text-emerald-900"
        badgeTone="border-emerald-300 bg-emerald-50 text-emerald-900"
        items={confirmed}
        onUpdateItem={onUpdateItem}
        onMarkResolved={onMarkResolved}
        onJumpToQuote={onJumpToQuote}
      />

      <ItemGroup
        headingId={`${headingBase}-exclusions`}
        title="Explicit Exclusions"
        description="Out of scope per the brief — never counted as deliverables."
        glyph={GLYPHS.ban}
        headingTone="text-rose-900"
        badgeTone="border-rose-300 bg-rose-50 text-rose-900"
        items={exclusions}
        onUpdateItem={onUpdateItem}
        onMarkResolved={onMarkResolved}
        onJumpToQuote={onJumpToQuote}
      />

      <ItemGroup
        headingId={`${headingBase}-unclear`}
        title="Unclear"
        description="Ambiguous, tentative, conditional or contradicted statements."
        glyph={GLYPHS.question}
        headingTone="text-amber-900"
        badgeTone="border-amber-300 bg-amber-50 text-amber-900"
        items={unclear}
        onUpdateItem={onUpdateItem}
        onMarkResolved={onMarkResolved}
        onJumpToQuote={onJumpToQuote}
      />

      <ItemGroup
        headingId={`${headingBase}-missing`}
        title="Missing"
        description="Nothing in the brief covers this — open rubric gaps."
        glyph={GLYPHS.dash}
        headingTone="text-slate-800"
        badgeTone="border-slate-300 bg-slate-100 text-slate-800"
        items={missing}
        onUpdateItem={onUpdateItem}
        onMarkResolved={onMarkResolved}
        onJumpToQuote={onJumpToQuote}
      />

      <div className="border-t border-slate-200 pt-4">
        <button
          type="button"
          aria-expanded={noteOpen}
          aria-controls={`${noteFieldId}-note-form`}
          onClick={() => setNoteOpen((prev) => !prev)}
          className={BUTTON_CLASS}
        >
          <Glyph
            d={noteOpen ? GLYPHS.chevron : GLYPHS.plus}
            className="h-3.5 w-3.5 shrink-0"
          />
          {noteOpen
            ? 'Hide user note form'
            : '+ Add User Note / Clarification'}
        </button>

        <div id={`${noteFieldId}-note-form`} hidden={!noteOpen}>
          {noteOpen && (
            <form
              onSubmit={handleNoteSubmit}
              className="mt-3 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3"
            >
              <p className="text-xs text-slate-600">
                User-added items are labelled{' '}
                <span className="font-medium text-slate-800">User-added</span>{' '}
                and never fabricate a client quote — no evidence span is
                created for them.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <label
                    htmlFor={`${noteFieldId}-category`}
                    className="text-xs font-medium tracking-wide text-slate-500 uppercase"
                  >
                    Decision category
                  </label>
                  <select
                    id={`${noteFieldId}-category`}
                    value={noteCategory}
                    onChange={(event) => {
                      const next = event.target.value
                      if (isDecisionCategoryId(next)) setNoteCategory(next)
                    }}
                    className={CONTROL_CLASS}
                  >
                    {SHARED_DECISION_CATEGORIES.map((def) => (
                      <option key={def.id} value={def.id}>
                        {def.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex min-w-0 flex-col gap-1 sm:col-span-1 lg:col-span-2">
                  <label
                    htmlFor={`${noteFieldId}-label`}
                    className="text-xs font-medium tracking-wide text-slate-500 uppercase"
                  >
                    Note / clarification label
                  </label>
                  <input
                    id={`${noteFieldId}-label`}
                    type="text"
                    required
                    value={noteLabel}
                    onChange={(event) => setNoteLabel(event.target.value)}
                    placeholder="e.g. Client confirmed Home is the only page"
                    className={CONTROL_CLASS}
                  />
                </div>

                <div className="flex min-w-0 flex-col gap-1">
                  <label
                    htmlFor={`${noteFieldId}-status`}
                    className="text-xs font-medium tracking-wide text-slate-500 uppercase"
                  >
                    Status
                  </label>
                  <select
                    id={`${noteFieldId}-status`}
                    value={noteStatus}
                    onChange={(event) =>
                      setNoteStatus(
                        event.target.value === 'unclear'
                          ? 'unclear'
                          : 'confirmed',
                      )
                    }
                    className={CONTROL_CLASS}
                  >
                    <option value="confirmed">Confirmed</option>
                    <option value="unclear">Unclear</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-700">
                  <input
                    type="checkbox"
                    checked={noteBlocker}
                    onChange={(event) => setNoteBlocker(event.target.checked)}
                    className="h-4 w-4 shrink-0 accent-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  />
                  <Glyph
                    d={GLYPHS.blocker}
                    className="h-3.5 w-3.5 shrink-0"
                  />
                  Critical blocker
                </label>

                <button type="submit" className={PRIMARY_BUTTON_CLASS}>
                  Add note
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
