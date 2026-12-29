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
  const bandLabel =
    readinessScore === null
      ? 'Run a review to calculate'
      : getScoreBandLabel(readinessScore)
  const scoreText = readinessScore === null ? 'N/A' : `${readinessScore}%`
  const fillPercent =
    readinessScore === null ? 0 : Math.min(100, Math.max(0, readinessScore))
  const valueText =
    readinessScore === null
      ? 'Not applicable'
      : `${readinessScore}% — ${bandLabel}`

  const scoreColor =
    readinessScore === null
      ? 'text-slate-950'
      : readinessScore < 40
        ? 'text-[#dc2626]'
        : readinessScore < 70
          ? 'text-[#d97706]'
          : 'text-[#059669]'

  const scoreBorder =
    readinessScore === null
      ? 'border-l-[3px] border-l-slate-400'
      : readinessScore < 40
        ? 'border-l-[3px] border-l-[#dc2626]'
        : readinessScore < 70
          ? 'border-l-[3px] border-l-[#f59e0b]'
          : 'border-l-[3px] border-l-[#10b981]'

  const progressFill =
    readinessScore === null
      ? 'bg-slate-400'
      : readinessScore < 40
        ? 'bg-[#dc2626]'
        : readinessScore < 70
          ? 'bg-[#f59e0b]'
          : 'bg-[#10b981]'

  return (
    <section aria-label="Readiness summary" className="space-y-2">
      <div
        aria-live="polite"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <div className={`br-card ${scoreBorder} rounded-xl p-3.5`}>
          <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            Readiness Score
          </p>
          <div className="mt-1 flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
            <span className={`text-2xl font-bold tracking-tight ${scoreColor}`}>
              {scoreText}
            </span>
            <span className="text-xs font-medium text-slate-600">
              {readinessScore === null ? 'Run a review to calculate' : bandLabel}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Readiness score"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={readinessScore ?? undefined}
            aria-valuetext={valueText}
            className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200"
          >
            <div
              className={`h-full rounded-full transition-[width] duration-200 ${progressFill}`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>
        </div>

        <div className="br-card rounded-xl border-l-[3px] border-l-[#5030e5] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Resolved Categories
            </p>
            <span className="rounded-md bg-[#eef2ff] px-1.5 py-0.5 text-[10px] font-semibold text-[#5030e5]">
              Rubric
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold tracking-tight text-slate-950">
              {resolvedCategoryCount} / {applicableCategoryCount}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-600">
            {confirmedItemCount}{' '}
            {confirmedItemCount === 1 ? 'confirmed item' : 'confirmed items'}
          </p>
        </div>

        <div
          className={`br-card rounded-xl border-l-[3px] border-l-[#dc2626] p-3.5 ${
            criticalBlockerCount > 0 ? '!bg-[#fef2f2]' : ''
          }`}
        >
          <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
            Blocking Categories
          </p>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span
              className={`text-2xl font-bold tracking-tight ${
                criticalBlockerCount > 0 ? 'text-red-700' : 'text-slate-950'
              }`}
            >
              {criticalBlockerCount}{' '}
              {criticalBlockerCount === 1 ? 'Blocker' : 'Blockers'}
            </span>
          </div>
          <p className="mt-2 truncate text-xs text-slate-600">
            {criticalBlockerCount > 0 && criticalBlockerCategories.length > 0
              ? criticalBlockerCategories.join(', ')
              : 'No blocking categories'}
          </p>
        </div>

        <div
          className={`br-card flex flex-col justify-between rounded-xl border-l-[3px] p-3.5 ${
            isBlocked
              ? 'border-l-[#dc2626] !bg-[#fef2f2]'
              : 'border-l-[#10b981] !bg-[#ecfdf5]'
          }`}
        >
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Gate Status
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {isBlocked ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-bold tracking-wide text-white uppercase">
                  <BlockedIcon />
                  BLOCKED
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                  {readinessLabel}
                </span>
              )}
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenExplainScore}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Explain Score
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={humanSignedOff}
              onClick={onToggleSignOff}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                humanSignedOff
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {humanSignedOff ? <CheckIcon /> : <PendingIcon />}
              Human Sign-off
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
