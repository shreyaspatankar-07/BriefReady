import { PROJECT_TYPE_RUBRICS } from '../data/rubrics'
import type { ProjectType } from '../types/review'

interface HeaderProps {
  detectedProjectType: ProjectType
  activeProjectType: ProjectType
  onSelectExample: (exampleId: string) => void
  onChangeProjectType: (next: ProjectType) => void
  onRunReview: () => void
  onClearSession: () => void
  onOpenMobileMenu?: () => void
  activeTitle?: string
}

const PROJECT_TYPE_OPTIONS: readonly ProjectType[] = [
  'general',
  'website',
  'ecommerce',
  'mobile',
  'branding',
]

function isProjectType(value: string): value is ProjectType {
  return PROJECT_TYPE_OPTIONS.some((type) => type === value)
}

function LockIcon() {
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
      <rect x="3.25" y="7" width="9.5" height="6.25" rx="1.5" />
      <path d="M5.5 7V5.25a2.5 2.5 0 0 1 5 0V7" strokeLinecap="round" />
      <circle cx="8" cy="10.1" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function Header({
  detectedProjectType,
  activeProjectType,
  onChangeProjectType,
  onRunReview,
  onClearSession,
  onOpenMobileMenu,
  activeTitle,
}: HeaderProps) {
  const isOverride = activeProjectType !== detectedProjectType
  const detectedLabel = PROJECT_TYPE_RUBRICS[detectedProjectType].label

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {onOpenMobileMenu !== undefined && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Open navigation menu"
              className="inline-flex rounded-md border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <svg
                viewBox="0 0 16 16"
                aria-hidden="true"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.6}
              >
                <path d="M2.5 4h11M2.5 8h11M2.5 12h11" strokeLinecap="round" />
              </svg>
            </button>
          )}

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="truncate text-lg font-semibold tracking-tight text-slate-950">
                {activeTitle ?? 'BriefReady'}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                <LockIcon />
                Local Browser Only
              </span>
            </div>
            <p className="truncate text-xs text-slate-600 sm:text-sm">
              Zero-Assumption Project Readiness Workspace
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <label
              htmlFor="project-type"
              className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase"
            >
              Project type
            </label>
            <div className="flex items-center gap-2">
              <select
                id="project-type"
                value={activeProjectType}
                aria-describedby="project-type-hint"
                onChange={(event) => {
                  const value = event.target.value
                  if (isProjectType(value)) onChangeProjectType(value)
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 hover:border-slate-400"
              >
                {PROJECT_TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>
                    {PROJECT_TYPE_RUBRICS[type].label}
                  </option>
                ))}
              </select>
              <span id="project-type-hint" className="hidden text-xs text-slate-500 xl:inline">
                {isOverride
                  ? `Manual override (detected: ${detectedLabel})`
                  : `Auto-detected: ${detectedLabel}`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClearSession}
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              Clear Session
            </button>
            <button
              type="button"
              onClick={onRunReview}
              className="inline-flex items-center justify-center rounded-lg bg-[#5030e5] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#4123cc] active:bg-[#351bb0]"
            >
              Run Review
            </button>
          </div>
        </div>
      </div>
    </header>
  )
}
