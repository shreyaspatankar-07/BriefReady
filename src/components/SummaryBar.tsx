import { getScoreBandLabel } from '../engine/score'
import type { ReadinessStatus } from '../types/review'

interface SummaryBarProps {
  readinessScore: number | null
  readinessStatus: ReadinessStatus
  readinessLabel: string
  resolvedCategoryCount: number
  applicableCategoryCount: number
  confirmedItemCount: number
  criticalBlockerCount: number
  criticalBlockerCategories: string[]
  humanSignedOff: boolean
  onToggleSignOff: () => void
  onOpenExplainScore: () => void
}

/** Progress-bar fill colour per readiness band (always paired with text). */
const PROGRESS_TONE: Record<ReadinessStatus, string> = {
  not_applicable: 'bg-slate-400',
  blocked: 'bg-red-600',
  insufficient: 'bg-rose-500',
  clarification_needed: 'bg-amber-500',
  nearly_ready: 'bg-sky-600',
  high_completeness: 'bg-emerald-600',
}

function BlockedIcon() {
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

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      className="h-3.5 w-3.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <path d="m3.25 8.4 3.1 3.1 6.4-6.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function PendingIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      className="h-3.5 w-3.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
    >
      <circle cx="8" cy="8" r="5.75" />
      <path d="M8 4.9V8l2.1 1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function SummaryBar({
  readinessScore,
  readinessStatus,
  readinessLabel,
  resolvedCategoryCount,
  applicableCategoryCount,
  confirmedItemCount,
  criticalBlockerCount,
  criticalBlockerCategories,
  humanSignedOff,
  onToggleSignOff,
  onOpenExplainScore,
}: SummaryBarProps) {
  const isBlocked = readinessStatus === 'blocked'
  const bandLabel = getScoreBandLabel(readinessScore)
  const scoreText = readinessScore === null ? 'N/A' : `${readinessScore}%`
  const fillPercent =
    readinessScore === null ? 0 : Math.min(100, Math.max(0, readinessScore))
  const valueText =
    readinessScore === null
      ? 'Not applicable'
      : `${readinessScore}% — ${bandLabel}`
  const showReadinessLabel =
    readinessLabel.length > 0 &&
    readinessLabel !== bandLabel &&
    readinessLabel !== 'N/A'
  const progressTone = PROGRESS_TONE[readinessStatus]

  return (
    <section
      aria-label="Readiness summary"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:flex-wrap lg:items-start lg:gap-x-10 lg:gap-y-4">
        <div className="min-w-0 flex-1 basis-full lg:basis-72">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            Readiness score
          </p>
          <div
            aria-live="polite"
            aria-atomic="true"
            className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1"
          >
            <p className="text-3xl font-semibold tabular-nums text-slate-950">
              {scoreText}
            </p>
            <p className="text-sm font-medium text-slate-700">{bandLabel}</p>
          </div>
          {showReadinessLabel && (
            <p className="mt-0.5 text-xs font-semibold text-red-700">
              {readinessLabel}
            </p>
          )}
          <div
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-label="Readiness score progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={readinessScore ?? undefined}
            aria-valuetext={valueText}
          >
            <div
              className={`h-full rounded-full transition-[width] duration-300 ${progressTone}`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        <div className="min-w-0 lg:basis-44">
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            Resolved categories
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
            {resolvedCategoryCount}{' '}
            <span className="text-base font-medium text-slate-500">
              / {applicableCategoryCount}
            </span>
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            scoring categories resolved &middot; {confirmedItemCount} confirmed{' '}
            {confirmedItemCount === 1 ? 'item' : 'items'}
          </p>
        </div>

        <div className="min-w-0 flex-1 basis-full lg:basis-56">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
              Critical blockers
            </p>
            {isBlocked && (
              <span className="inline-flex items-center gap-1 rounded-full border border-red-700 bg-red-600 px-2 py-0.5 text-[11px] font-bold tracking-wide text-white uppercase">
                <BlockedIcon />
                BLOCKED
              </span>
            )}
          </div>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-950">
            {criticalBlockerCount}
          </p>
          {criticalBlockerCount > 0 &&
          criticalBlockerCategories.length > 0 ? (
            <ul
              aria-label="Critical blocker categories"
              className="mt-1 flex flex-wrap gap-1.5"
            >
              {criticalBlockerCategories.map((category, index) => (
                <li
                  key={`${category}-${index}`}
                  className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-800"
                >
                  {category}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-0.5 text-xs text-slate-600">
              No blocking decisions
            </p>
          )}
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2 lg:ml-auto">
          <button
            type="button"
            onClick={onOpenExplainScore}
            className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 active:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Explain Score
          </button>
          <label
            className={`inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-700 ${
              humanSignedOff
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <input
              type="checkbox"
              checked={humanSignedOff}
              onChange={onToggleSignOff}
              className="h-4 w-4 shrink-0 accent-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            />
            <span className="inline-flex items-center gap-1.5">
              {humanSignedOff ? <CheckIcon /> : <PendingIcon />}
              {humanSignedOff
                ? 'Signed off by human'
                : 'Human sign-off pending'}
            </span>
          </label>
        </div>
      </div>
    </section>
  )
}
