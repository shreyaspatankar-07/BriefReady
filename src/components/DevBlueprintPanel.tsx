import { useState } from 'react'
import {
  buildDevBlueprint,
  formatBlueprintAsMarkdown,
} from '../data/techPlaybook'
import type { ReviewResult } from '../types/review'
import { TechLogo } from './TechLogos'

interface DevBlueprintPanelProps {
  result: ReviewResult
  title: string
  isOpen: boolean
  onToggle: () => void
}

type BlueprintTab = 'stack' | 'roadmap' | 'guardrails'

export function DevBlueprintPanel({
  result,
  title,
  isOpen,
  onToggle,
}: DevBlueprintPanelProps) {
  const [activeTab, setActiveTab] = useState<BlueprintTab>('stack')
  const [copied, setCopied] = useState(false)
  const [manualCopyText, setManualCopyText] = useState<string | null>(null)

  const blueprint = buildDevBlueprint(result)

  const handleCopyBlueprint = async () => {
    const md = formatBlueprintAsMarkdown(blueprint, title)
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(md)
        setCopied(true)
        window.setTimeout(() => setCopied(false), 2000)
        return
      }
    } catch {
      // Fallback below
    }
    setManualCopyText(md)
  }

  return (
    <section
      aria-label="Developer Roadmap and Stack Blueprint"
      className="br-card no-print rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-slate-950">
              Developer Roadmap &amp; Stack Blueprint
            </h2>
            <span className="rounded-full border border-indigo-200 bg-[#eef2ff] px-2.5 py-0.5 text-[11px] font-semibold text-[#5030e5]">
              Optional · Rule-Based Playbook
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Senior-level tech choices, trade-offs, local SVG stack logos, and a
            phased build roadmap derived strictly from this brief.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={isOpen}
            onClick={onToggle}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5030e5] ${
              isOpen
                ? 'border-[#5030e5] bg-[#5030e5] text-white'
                : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span>{isOpen ? 'On' : 'Off'}</span>
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              focusable="false"
              className={`h-3.5 w-3.5 transition-transform ${
                isOpen ? 'rotate-180' : ''
              }`}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 6l4 4 4-4" />
            </svg>
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="mt-4 space-y-4 border-t border-slate-200 pt-4">
          {blueprint.isEmpty ? (
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              {blueprint.emptyMessage}
            </p>
          ) : (
            <>
              {blueprint.isProvisional ? (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-950"
                >
                  <span aria-hidden="true" className="mt-0.5 font-bold">
                    !
                  </span>
                  <span>
                    <strong>Provisional Blueprint</strong> —{' '}
                    {blueprint.criticalBlockerCount}{' '}
                    {blueprint.criticalBlockerCount === 1
                      ? 'blocker'
                      : 'blockers'}{' '}
                    remain open. Complete Phase 0 before writing production
                    code.
                  </span>
                </div>
              ) : (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-medium text-emerald-950"
                >
                  <span aria-hidden="true" className="mt-0.5 font-bold">
                    ✓
                  </span>
                  <span>
                    <strong>Kickoff-Ready Blueprint</strong> — all critical
                    blockers resolved.
                  </span>
                </div>
              )}

              {blueprint.caveat && (
                <p className="rounded-lg border border-slate-300 bg-slate-50 p-2.5 text-xs text-slate-800">
                  <strong>Scope Caveat:</strong> {blueprint.caveat}
                </p>
              )}

              {blueprint.skippedItems.length > 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3">
                  <p className="text-xs font-semibold tracking-wide text-slate-700 uppercase">
                    Skipped (Explicit Exclusions)
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
                    {blueprint.skippedItems.map((item) => (
                      <li key={item.feature} className="break-words">
                        <strong className="text-slate-900">
                          {item.feature}:
                        </strong>{' '}
                        {item.note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div
                  role="tablist"
                  aria-label="Blueprint sections"
                  className="flex flex-wrap gap-1.5"
                >
                  {(
                    [
                      ['stack', 'Recommended Stack'],
                      ['roadmap', 'Build Roadmap'],
                      ['guardrails', 'Senior Guardrails'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === id}
                      onClick={() => setActiveTab(id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        activeTab === id
                          ? 'bg-[#5030e5] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopyBlueprint()}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  {copied ? 'Copied Blueprint!' : 'Copy Blueprint'}
                </button>
              </div>

              {activeTab === 'stack' && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {blueprint.stack.map((rec) => (
                    <article
                      key={rec.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <TechLogo techKey={rec.techKey} />
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                              {rec.layer}
                            </p>
                            <h3 className="truncate text-sm font-bold text-slate-950">
                              {rec.name}
                            </h3>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            rec.confidence === 'confirmed'
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {rec.confidence === 'confirmed'
                            ? 'Confirmed'
                            : 'Provisional'}
                        </span>
                      </div>

                      <dl className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                        <div>
                          <dt className="inline font-semibold text-slate-900">
                            Why it fits:{' '}
                          </dt>
                          <dd className="inline">{rec.whyItFits}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold text-slate-900">
                            Avoid trap:{' '}
                          </dt>
                          <dd className="inline">{rec.avoidTrap}</dd>
                        </div>
                        <div>
                          <dt className="inline font-semibold text-slate-900">
                            Reconsider if:{' '}
                          </dt>
                          <dd className="inline">{rec.reconsiderWhen}</dd>
                        </div>
                      </dl>
                    </article>
                  ))}
                </div>
              )}

              {activeTab === 'roadmap' && (
                <ol className="space-y-3">
                  {blueprint.phases.map((phase) => (
                    <li
                      key={phase.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
                    >
                      <h3 className="text-sm font-bold text-slate-950">
                        {phase.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {phase.goal}
                      </p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-800">
                        {phase.steps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ul>
                      <p className="mt-2 text-xs text-slate-900">
                        <strong>Done when:</strong> {phase.doneWhen}
                      </p>
                    </li>
                  ))}
                </ol>
              )}

              {activeTab === 'guardrails' && (
                <ul className="space-y-2">
                  {blueprint.guardrails.map((guardrail) => (
                    <li
                      key={guardrail}
                      className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs font-medium text-amber-950"
                    >
                      {guardrail}
                    </li>
                  ))}
                </ul>
              )}

              <p className="text-[11px] text-slate-500">
                Deterministic rule-based engineering playbook · Zero AI APIs ·
                Zero external assets. Always review security, legal, and domain
                requirements before production.
              </p>
            </>
          )}
        </div>
      )}

      {manualCopyText !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Manual copy blueprint"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
            <h3 className="text-sm font-bold text-slate-950">
              Copy Blueprint Markdown
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Clipboard access was blocked. Select all and copy manually below:
            </p>
            <textarea
              readOnly
              value={manualCopyText}
              rows={10}
              className="mt-2 w-full rounded-lg border border-slate-300 bg-slate-50 p-2 font-mono text-xs text-slate-900"
            />
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setManualCopyText(null)}
                className="rounded-lg bg-[#5030e5] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
