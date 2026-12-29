import type { ConflictFlag, EvidenceQuote, ReviewItem } from '../types/review'

type HighlightKind = 'confirmed' | 'unclear' | 'conflict' | 'exclusion'

interface HighlightSpan {
  startIndex: number
  endIndex: number
  kind: HighlightKind
  isActive: boolean
  itemId?: string
}

interface SourcePanelProps {
  draftText: string
  originalText: string
  items: ReviewItem[]
  conflicts: ConflictFlag[]
  warnings: string[]
  sourceViewMode: 'edit' | 'highlight'
  activeQuoteRange: EvidenceQuote | null
  onChangeDraft: (next: string) => void
  onChangeViewMode: (mode: 'edit' | 'highlight') => void
  onSelectHighlight?: (itemId: string) => void
}

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5030e5]'

const HIGHLIGHT_CLASS: Record<HighlightKind, string> = {
  confirmed:
    'bg-emerald-100 text-emerald-950 border-b-2 border-emerald-500 rounded-xs px-0.5',
  unclear:
    'bg-amber-100 text-amber-950 border-b-2 border-amber-500 rounded-xs px-0.5',
  conflict:
    'bg-rose-100 text-rose-950 border-b-2 border-rose-500 rounded-xs px-0.5',
  exclusion:
    'bg-slate-200 text-slate-800 line-through rounded-xs px-0.5',
}

const KIND_PRIORITY: Record<HighlightKind, number> = {
  conflict: 4,
  exclusion: 3,
  unclear: 2,
  confirmed: 1,
}

function isValidSpan(text: string, q: EvidenceQuote): boolean {
  return (
    q.startIndex >= 0 &&
    q.endIndex <= text.length &&
    q.startIndex < q.endIndex &&
    text.slice(q.startIndex, q.endIndex) === q.quote
  )
}

function buildHighlightSpans(
  text: string,
  items: ReviewItem[],
  conflicts: ConflictFlag[],
  activeQuote: EvidenceQuote | null,
): HighlightSpan[] {
  const candidates: HighlightSpan[] = []

  const isSameAsActive = (q: EvidenceQuote): boolean =>
    activeQuote !== null &&
    q.startIndex === activeQuote.startIndex &&
    q.endIndex === activeQuote.endIndex

  for (const conflict of conflicts) {
    for (const q of conflict.evidence) {
      if (!isValidSpan(text, q)) continue
      candidates.push({
        startIndex: q.startIndex,
        endIndex: q.endIndex,
        kind: 'conflict',
        isActive: isSameAsActive(q),
      })
    }
  }

  for (const item of items) {
    if (item.lifecycle === 'superseded') continue
    const kind: HighlightKind =
      item.intent === 'exclusion'
        ? 'exclusion'
        : item.status === 'confirmed'
          ? 'confirmed'
          : 'unclear'
    for (const q of item.evidence) {
      if (!isValidSpan(text, q)) continue
      candidates.push({
        startIndex: q.startIndex,
        endIndex: q.endIndex,
        kind,
        isActive: isSameAsActive(q),
        itemId: item.id,
      })
    }
  }

  candidates.sort((a, b) => {
    if (a.startIndex !== b.startIndex) return a.startIndex - b.startIndex
    if (a.isActive !== b.isActive) return a.isActive ? -1 : 1
    return KIND_PRIORITY[b.kind] - KIND_PRIORITY[a.kind]
  })

  const nonOverlapping: HighlightSpan[] = []
  let cursor = 0
  for (const span of candidates) {
    if (span.startIndex < cursor) continue
    nonOverlapping.push(span)
    cursor = span.endIndex
  }
  return nonOverlapping
}

export function SourcePanel({
  draftText,
  originalText,
  items,
  conflicts,
  warnings,
  sourceViewMode,
  activeQuoteRange,
  onChangeDraft,
  onChangeViewMode,
  onSelectHighlight,
}: SourcePanelProps) {
  const spans = buildHighlightSpans(
    originalText,
    items,
    conflicts,
    activeQuoteRange,
  )

  const segments: Array<{
    text: string
    span: HighlightSpan | null
    key: string
  }> = []
  let pos = 0
  for (const span of spans) {
    if (span.startIndex > pos) {
      segments.push({
        text: originalText.slice(pos, span.startIndex),
        span: null,
        key: `plain-${pos}`,
      })
    }
    segments.push({
      text: originalText.slice(span.startIndex, span.endIndex),
      span,
      key: `hl-${span.startIndex}-${span.endIndex}`,
    })
    pos = span.endIndex
  }
  if (pos < originalText.length) {
    segments.push({
      text: originalText.slice(pos),
      span: null,
      key: `plain-${pos}`,
    })
  }

  return (
    <section aria-label="Client request" className="br-card rounded-2xl p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h3 className="text-sm font-semibold text-slate-900">
            Client Request
          </h3>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            {draftText.length} chars
          </span>
        </div>

        <div
          role="group"
          aria-label="Source view mode"
          className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5"
        >
          <button
            type="button"
            aria-pressed={sourceViewMode === 'edit'}
            onClick={() => onChangeViewMode('edit')}
            className={`rounded-md px-3 py-1 text-xs font-semibold transition ${FOCUS_RING} ${
              sourceViewMode === 'edit'
                ? 'bg-[#5030e5] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Edit
          </button>
          <button
            type="button"
            aria-pressed={sourceViewMode === 'highlight'}
            onClick={() => onChangeViewMode('highlight')}
            className={`rounded-md px-3 py-1 text-xs font-semibold transition ${FOCUS_RING} ${
              sourceViewMode === 'highlight'
                ? 'bg-[#5030e5] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Highlight
          </button>
        </div>
      </div>

      {warnings.length > 0 && (
        <div
          role="status"
          className="mb-3 space-y-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950"
        >
          {warnings.map((warning, idx) => (
            <p key={`warn-${idx}`}>{warning}</p>
          ))}
        </div>
      )}

      {sourceViewMode === 'edit' ? (
        <textarea
          value={draftText}
          onChange={(e) => onChangeDraft(e.target.value)}
          rows={4}
          aria-label="Client request text"
          placeholder="Paste a client brief, email, or message here..."
          className={`w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 ${FOCUS_RING}`}
        />
      ) : (
        <div className="space-y-2.5">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-sm leading-relaxed whitespace-pre-wrap text-slate-900">
            {originalText.length === 0 ? (
              <span className="text-slate-500">
                No client text yet. Switch to Edit or select a worked example.
              </span>
            ) : (
              segments.map((seg) =>
                seg.span === null ? (
                  <span key={seg.key}>{seg.text}</span>
                ) : (
                  <mark
                    key={seg.key}
                    onClick={
                      seg.span.itemId && onSelectHighlight
                        ? () => onSelectHighlight(seg.span!.itemId!)
                        : undefined
                    }
                    className={`${HIGHLIGHT_CLASS[seg.span.kind]} ${
                      seg.span.itemId && onSelectHighlight
                        ? 'cursor-pointer hover:brightness-95'
                        : ''
                    } ${
                      seg.span.isActive
                        ? 'ring-2 ring-indigo-600 ring-offset-1'
                        : ''
                    }`}
                  >
                    {seg.text}
                  </mark>
                ),
              )
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs border border-emerald-500 bg-emerald-100" />
              Confirmed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs border border-amber-500 bg-amber-100" />
              Unclear
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs border border-rose-500 bg-rose-100" />
              Conflict
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs border border-slate-400 bg-slate-200" />
              Exclusion
            </span>
          </div>
        </div>
      )}
    </section>
  )
}
