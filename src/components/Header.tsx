import { WORKED_EXAMPLES } from '../data/examples'
import { PROJECT_TYPE_RUBRICS } from '../data/rubrics'
import type { ProjectType } from '../types/review'

interface HeaderProps {
  detectedProjectType: ProjectType
  activeProjectType: ProjectType
  onSelectExample: (exampleId: string) => void
  onChangeProjectType: (next: ProjectType) => void
  onRunReview: () => void
  onClearSession: () => void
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
  onSelectExample,
  onChangeProjectType,
  onRunReview,
  onClearSession,
}: HeaderProps) {
  const isOverride = activeProjectType !== detectedProjectType
  const detectedLabel = PROJECT_TYPE_RUBRICS[detectedProjectType].label

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h1 className="text-lg font-semibold tracking-tight text-slate-950">
                BriefReady
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                <LockIcon />
                Local Browser Analysis Only
              </span>
            </div>
            <p className="text-sm text-slate-600">
              Zero-Assumption Project Readiness Workspace
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClearSession}
              className="inline-flex items-center justify-center rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 active:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Clear Session
            </button>
            <button
              type="button"
              onClick={onRunReview}
              className="inline-flex items-center justify-center rounded-md bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-800 active:bg-blue-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Run Review
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-x-6">
          <nav aria-label="Worked example presets" className="min-w-0">
            <ul className="flex flex-wrap items-center gap-2">
              {WORKED_EXAMPLES.map((example) => (
                <li key={example.id}>
                  <button
                    type="button"
                    onClick={() => onSelectExample(example.id)}
                    className="inline-flex items-center rounded-full border border-slate-300 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-slate-400 hover:bg-slate-100 active:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  >
                    {example.title}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex min-w-0 flex-col gap-1">
            <label
              htmlFor="project-type"
              className="text-xs font-medium tracking-wide text-slate-500 uppercase"
            >
              Project type
            </label>
            <select
              id="project-type"
              value={activeProjectType}
              aria-describedby="project-type-hint"
              onChange={(event) => {
                const next = event.target.value
                if (isProjectType(next)) {
                  onChangeProjectType(next)
                }
              }}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 sm:w-56"
            >
              {PROJECT_TYPE_OPTIONS.map((type) => (
                <option key={type} value={type}>
                  {PROJECT_TYPE_RUBRICS[type].label}
                </option>
              ))}
            </select>
            <p
              id="project-type-hint"
              aria-live="polite"
              className={
                isOverride
                  ? 'text-xs font-medium text-amber-700'
                  : 'text-xs text-slate-500'
              }
            >
              {isOverride
                ? `Manual override — auto-detected: ${detectedLabel}`
                : `Auto-detected: ${detectedLabel}`}
            </p>
          </div>
        </div>
      </div>
    </header>
  )
}
