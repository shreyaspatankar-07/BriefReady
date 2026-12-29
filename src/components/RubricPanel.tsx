import { useId, useState } from 'react'
import { PROJECT_TYPE_RUBRICS, RUBRIC_PROMPT_NOTE } from '../data/rubrics'
import type { ProjectType } from '../types/review'

interface RubricPanelProps {
  activeProjectType: ProjectType
  detectedProjectType: ProjectType
  expanded?: boolean
  onToggleExpanded?: () => void
}

function ChevronIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
        expanded ? 'rotate-180' : ''
      }`}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
    >
      <path d="m3.5 6 4.5 4.5L12.5 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function InfoIcon() {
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
      <path d="M8 7.2v3.6" strokeLinecap="round" />
      <circle cx="8" cy="5.2" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function RubricPanel({
  activeProjectType,
  detectedProjectType,
  expanded: controlledExpanded,
  onToggleExpanded,
}: RubricPanelProps) {
  const [internalExpanded, setInternalExpanded] = useState(false)
  const expanded = controlledExpanded ?? internalExpanded
  const handleToggle = onToggleExpanded ?? (() => setInternalExpanded((prev) => !prev))
  const panelId = useId()
  const rubric = PROJECT_TYPE_RUBRICS[activeProjectType]
  const detectedRubric = PROJECT_TYPE_RUBRICS[detectedProjectType]
  const isManualOverride = activeProjectType !== detectedProjectType
  const disclaimer = rubric.note.trim().length > 0 ? rubric.note : RUBRIC_PROMPT_NOTE

  return (
    <section
      aria-label="Clarification rubric"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          onClick={handleToggle}
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 active:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          <ChevronIcon expanded={expanded} />
          {expanded ? 'Hide' : 'Show'} {rubric.label} rubric
          <span className="text-xs font-normal text-slate-500">
            ({rubric.prompts.length}{' '}
            {rubric.prompts.length === 1 ? 'prompt' : 'prompts'})
          </span>
        </button>

        {isManualOverride && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
            <InfoIcon />
            Manual override — auto-detected: {detectedRubric.label}
          </span>
        )}
      </div>

      <p className="mt-3 flex items-start gap-2 rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800">
        <span className="mt-0.5 text-slate-600">
          <InfoIcon />
        </span>
        {disclaimer}
      </p>

      <div id={panelId} hidden={!expanded} className="mt-3">
        {expanded && (
          <>
            <p className="text-xs text-slate-600">
              Suggested prompts for a{' '}
              <span className="font-medium text-slate-800">
                {rubric.label}
              </span>{' '}
              project. These are questions to ask, not requirements already
              agreed with the client.
            </p>
            <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
              {rubric.prompts.map((prompt) => (
                <li
                  key={prompt}
                  className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-800"
                >
                  {prompt}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
