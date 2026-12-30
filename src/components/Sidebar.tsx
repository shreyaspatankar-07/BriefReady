import { WORKED_EXAMPLES } from '../data/examples'
import type { SignOffSnapshot } from '../lib/exportBrief'

export interface SidebarProps {
  isCollapsed: boolean
  isMobileOpen: boolean
  activeSampleLabel: string | null
  activeProjectTitle: string
  signOffSnapshots?: SignOffSnapshot[]
  activeSnapshotId?: string | null
  onToggleCollapse: () => void
  onCloseMobile: () => void
  onSelectExample: (exampleId: string) => void
  onSelectSnapshot?: (snapshotId: string) => void
  onScrollToSection: (section: 'board' | 'source' | 'outputs' | 'rubric' | 'blueprint') => void
  onOpenExplainScore: () => void
  onClearSession: () => void
}

function BrandMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className="h-7 w-7 shrink-0"
      fill="none"
    >
      <rect width="24" height="24" rx="6" fill="#5030e5" />
      <path
        d="M7 8.5h10M7 12h6.5M7 15.5h8"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="17.5" cy="15.5" r="1.75" fill="#10b981" />
    </svg>
  )
}

function BoardIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <rect x="2" y="2.5" width="3.5" height="11" rx="1" />
      <rect x="6.5" y="2.5" width="3.5" height="7.5" rx="1" />
      <rect x="11" y="2.5" width="3" height="9.5" rx="1" />
    </svg>
  )
}

function SourceIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d="M3 3.5h10M3 7h10M3 10.5h6.5" strokeLinecap="round" />
    </svg>
  )
}

function OutputsIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <rect x="3" y="2.5" width="10" height="11" rx="1.5" />
      <path d="M5.5 6h5M5.5 8.5h5M5.5 11h3" strokeLinecap="round" />
    </svg>
  )
}

function RubricIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d="M3.5 5l1.5 1.5L7.5 4M3.5 10.5l1.5 1.5L7.5 9.5M9.5 5.5h3.5M9.5 11h3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ScoreIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 5.2v3l2 1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="h-4 w-4 shrink-0 text-[#5030e5]" fill="none" stroke="currentColor" strokeWidth={1.5}>
      <path d="M8 2.2L3.2 4.2v3.6c0 3 2 5.2 4.8 6 2.8-.8 4.8-3 4.8-6V4.2L8 2.2z" strokeLinejoin="round" />
      <path d="M6.2 8.1l1.2 1.2 2.4-2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CollapseIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.5}>
      {collapsed ? (
        <path d="M6 3.5L10.5 8 6 12.5" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M10 3.5L5.5 8 10 12.5" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  )
}

function exampleMatchesLabel(title: string, activeSampleLabel: string | null): boolean {
  if (!activeSampleLabel) return false
  return title.toLowerCase().startsWith(activeSampleLabel.toLowerCase())
}

export function Sidebar({
  isCollapsed,
  isMobileOpen,
  activeSampleLabel,
  activeProjectTitle,
  signOffSnapshots = [],
  activeSnapshotId = null,
  onToggleCollapse,
  onCloseMobile,
  onSelectExample,
  onSelectSnapshot,
  onScrollToSection,
  onOpenExplainScore,
  onClearSession,
}: SidebarProps) {
  const railContent = (
    <div className="flex h-full flex-col justify-between bg-[#0f172a] text-slate-100">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark />
            {!isCollapsed && (
              <span className="truncate text-base font-semibold tracking-tight text-white">
                BriefReady
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden rounded-md p-1.5 text-slate-400 hover:bg-[#1e293b] hover:text-white lg:inline-flex"
          >
            <CollapseIcon collapsed={isCollapsed} />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex rounded-md p-1.5 text-slate-400 hover:bg-[#1e293b] hover:text-white lg:hidden"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.6}>
              <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <nav aria-label="Workspace navigation" className="space-y-1 p-3">
          <button
            type="button"
            onClick={() => {
              onScrollToSection('board')
              onCloseMobile()
            }}
            className="flex w-full items-center gap-2.5 rounded-lg bg-[#5030e5] px-3 py-2 text-sm font-semibold text-white"
          >
            <BoardIcon />
            {!isCollapsed && <span className="truncate">Review Board</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              onScrollToSection('source')
              onCloseMobile()
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-[#1e293b] hover:text-white"
          >
            <SourceIcon />
            {!isCollapsed && <span className="truncate">Client Request</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              onScrollToSection('outputs')
              onCloseMobile()
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-[#1e293b] hover:text-white"
          >
            <OutputsIcon />
            {!isCollapsed && <span className="truncate">Outputs &amp; Brief</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              onScrollToSection('rubric')
              onCloseMobile()
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-[#1e293b] hover:text-white"
          >
            <RubricIcon />
            {!isCollapsed && <span className="truncate">Rubric Checklist</span>}
          </button>

          <button
            type="button"
            onClick={() => {
              onScrollToSection('blueprint')
              onCloseMobile()
            }}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-[#1e293b] hover:text-white"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <RubricIcon />
              {!isCollapsed && <span className="truncate">Dev Blueprint</span>}
            </span>
            {!isCollapsed && (
              <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                Optional
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenExplainScore()
              onCloseMobile()
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-[#1e293b] hover:text-white"
          >
            <ScoreIcon />
            {!isCollapsed && <span className="truncate">Explain Score</span>}
          </button>
        </nav>

        {!isCollapsed && (
          <div className="border-t border-slate-800 px-3 pt-4 pb-3">
            <p className="px-2 text-[11px] font-semibold tracking-wider text-[#94a3b8] uppercase">
              My Reviews
            </p>
            <ul className="mt-2 space-y-1">
              {WORKED_EXAMPLES.map((example) => {
                const isActive =
                  exampleMatchesLabel(example.title, activeSampleLabel) ||
                  activeProjectTitle === example.title
                return (
                  <li key={example.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectExample(example.id)
                        onCloseMobile()
                      }}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                        isActive
                          ? 'bg-[#1e293b] font-semibold text-white'
                          : 'text-slate-300 hover:bg-[#1e293b]/70 hover:text-white'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          isActive ? 'bg-[#5030e5]' : 'bg-slate-600'
                        }`}
                      />
                      <span className="truncate">{example.title}</span>
                    </button>
                  </li>
                )
              })}
              {signOffSnapshots.map((snapshot) => {
                const isActive = activeSnapshotId === snapshot.id
                return (
                  <li key={snapshot.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectSnapshot?.(snapshot.id)
                        onCloseMobile()
                      }}
                      title={snapshot.stamp}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                        isActive
                          ? 'bg-[#1e293b] font-semibold text-white'
                          : 'text-emerald-300 hover:bg-[#1e293b]/70 hover:text-white'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-1 h-2 w-2 shrink-0 self-start rounded-full ${
                          isActive ? 'bg-emerald-400' : 'bg-emerald-600'
                        }`}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">
                          {snapshot.projectTitle} ({snapshot.readinessScore === null ? 'N/A' : `${snapshot.readinessScore}%`})
                        </span>
                        <span className="block truncate text-[10px] font-normal text-slate-400">
                          {snapshot.reviewerName} · {snapshot.readinessScore === null ? 'N/A' : `${snapshot.readinessScore}%`} · {snapshot.blockerCount}{' '}
                          {snapshot.blockerCount === 1 ? 'blocker' : 'blockers'}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </div>

      <div className="border-t border-slate-800 p-3">
        {isCollapsed ? (
          <button
            type="button"
            onClick={onClearSession}
            title="Clear Session"
            aria-label="Clear Session"
            className="flex w-full items-center justify-center rounded-lg border border-slate-700 bg-[#1e293b] p-2 text-slate-200 hover:bg-slate-700"
          >
            <ShieldIcon />
          </button>
        ) : (
          <div className="rounded-xl border border-slate-700/80 bg-[#1e293b] p-3">
            <div className="flex items-center gap-2">
              <ShieldIcon />
              <span className="text-xs font-semibold text-white">
                Local Browser Only
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-slate-300">
              Zero APIs · No sign-in · In-memory
            </p>
            <button
              type="button"
              onClick={() => {
                onClearSession()
                onCloseMobile()
              }}
              className="mt-2.5 w-full rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
            >
              Clear Session
            </button>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      <aside
        aria-label="Primary sidebar"
        className={`hidden shrink-0 overflow-y-auto border-r border-slate-800 bg-[#0f172a] transition-[width] duration-200 lg:sticky lg:top-0 lg:block lg:h-screen ${
          isCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        {railContent}
      </aside>

      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation"
            className="relative z-10 h-full w-64 max-w-[80vw] border-r border-slate-200 bg-white shadow-xl"
          >
            {railContent}
          </aside>
        </div>
      )}
    </>
  )
}
