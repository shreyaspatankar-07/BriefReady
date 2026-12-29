import type {
  ConflictFlag,
  DecisionCategoryId,
  EvidenceQuote,
} from '../types/review'
import { SHARED_DECISION_CATEGORIES } from '../data/rubrics'

interface ConflictBannerProps {
  conflicts: ConflictFlag[]
  onJumpToQuote: (quote: EvidenceQuote) => void
}

const CATEGORY_LABELS: Record<DecisionCategoryId, string> = (() => {
  const labels = {} as Record<DecisionCategoryId, string>
  for (const def of SHARED_DECISION_CATEGORIES) {
    labels[def.id] = def.label
  }
  return labels
})()

const KIND_LABELS: Record<ConflictFlag['kind'], string> = {
  page_count_mismatch: 'Page count mismatch',
  inclusion_exclusion: 'Included and excluded at once',
  deadline_conflict: 'Conflicting deadlines',
  budget_conflict: 'Conflicting budget statements',
  revision_detected: 'Revision in the brief',
}

function BlockerIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      className="h-3 w-3 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
    >
      <path
        d="M5.5 1.75h5l3.75 3.75v5l-3.75 3.75h-5L1.75 10.5v-5L5.5 1.75Z"
        strokeLinejoin="round"
      />
      <path d="M8 4.9v3.3" strokeLinecap="round" />
      <circle cx="8" cy="10.9" r="0.75" fill="currentColor" stroke="none" />
    </svg>
  )
}

function WarningIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      className="h-3 w-3 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
    >
      <path
        d="M8 2.1 14.4 13H1.6L8 2.1Z"
        strokeLinejoin="round"
      />
      <path d="M8 6.2v3.1" strokeLinecap="round" />
      <circle cx="8" cy="11.1" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  )
}

function QuoteIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      className="h-3 w-3 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <path
        d="M6.2 3.6H3.4v3.2h2.8v2.4c0 1.3-.7 2.2-1.9 2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.6 3.6H9.8v3.2h2.8v2.4c0 1.3-.7 2.2-1.9 2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ConflictBanner({
  conflicts,
  onJumpToQuote,
}: ConflictBannerProps) {
  if (conflicts.length === 0) return null

  return (
    <section aria-label="Conflicts found in the brief" className="space-y-3">
      {conflicts.map((conflict) => {
        const isBlocker = conflict.severity === 'blocker'
        const tone = isBlocker
          ? 'border-red-300 bg-red-50'
          : 'border-amber-300 bg-amber-50'
        const badgeTone = isBlocker
          ? 'border-red-700 bg-red-600 text-white'
          : 'border-amber-600 bg-amber-100 text-amber-900'
        const headingTone = isBlocker ? 'text-red-900' : 'text-amber-900'
        const bodyTone = isBlocker ? 'text-red-950' : 'text-amber-950'
        const categoryLabel = CATEGORY_LABELS[conflict.decisionCategory]

        return (
          <article
            key={conflict.id}
            aria-labelledby={`${conflict.id}-heading`}
            className={`rounded-xl border p-4 shadow-sm ${tone}`}
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase ${badgeTone}`}
              >
                {isBlocker ? <BlockerIcon /> : <WarningIcon />}
                {isBlocker ? 'BLOCKER' : 'WARNING'}
              </span>
              <h3
                id={`${conflict.id}-heading`}
                className={`text-sm font-semibold ${headingTone}`}
              >
                {KIND_LABELS[conflict.kind]}
              </h3>
              <span className="text-xs font-medium text-slate-700">
                {categoryLabel}
              </span>
            </div>

            <p className={`mt-2 text-sm ${bodyTone}`}>{conflict.summary}</p>

            {conflict.evidence.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-medium tracking-wide text-slate-600 uppercase">
                  {conflict.evidence.length === 1
                    ? 'Quoted phrase'
                    : 'Quoted phrases'}
                </p>
                <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {conflict.evidence.map((ev, index) => (
                    <button
                      key={`${conflict.id}-quote-${ev.startIndex}-${ev.endIndex}-${index}`}
                      type="button"
                      onClick={() => onJumpToQuote(ev)}
                      aria-label={`Jump to quoted phrase: ${ev.quote}`}
                      className="flex min-w-0 items-start gap-2 rounded-md border border-slate-300 bg-white px-2.5 py-2 text-left text-sm text-slate-900 hover:bg-slate-50 active:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                    >
                      <span className="mt-0.5 text-slate-500">
                        <QuoteIcon />
                      </span>
                      <span className="min-w-0 break-words">
                        &ldquo;{ev.quote}&rdquo;
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <p className="mt-3 text-sm font-medium text-slate-900">
              {conflict.resolutionQuestion}
            </p>
          </article>
        )
      })}
    </section>
  )
}
