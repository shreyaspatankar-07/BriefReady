import { describe, expect, it } from 'vitest'
import {
  buildMailtoHref,
  computeScoreDelta,
  formatMarkdownBrief,
  formatSignOffStamp,
} from '../../lib/exportBrief'
import { analyzeRequest } from '../analyze'
import { computeReadiness } from '../score'

describe('exportBrief & score delta helpers', () => {
  it('computes live score deltas and ignores unchanged or null scores', () => {
    expect(computeScoreDelta(55, 65)).toEqual({ from: 55, to: 65, delta: 10 })
    expect(computeScoreDelta(55, 45)).toEqual({ from: 55, to: 45, delta: -10 })
    expect(computeScoreDelta(55, 55)).toBeNull()
    expect(computeScoreDelta(null, 55)).toBeNull()
    expect(computeScoreDelta(55, null)).toBeNull()
  })

  it('formats markdown brief export with score, gate, confirmed facts, and open blockers', () => {
    const md = formatMarkdownBrief({
      projectTitle: 'E-commerce Store',
      projectTypeLabel: 'E-commerce',
      readinessScore: 70,
      gateLabel: 'Conditional',
      briefText: '5 pages with Stripe checkout.',
      confirmedChecklist: ['Stripe checkout'],
      unresolvedChecklist: ['Confirm launch date'],
      clientQuestions: ['What is the exact launch date?'],
    })

    expect(md).toContain('# E-commerce Store')
    expect(md).toContain('- **Readiness Score:** 70%')
    expect(md).toContain('- **Gate Status:** Conditional')
    expect(md).toContain('- [x] Stripe checkout')
    expect(md).toContain('- [ ] Confirm launch date')
    expect(md).toContain('1. What is the exact launch date?')
  })

  it('builds a mailto link with project type subject and numbered questions', () => {
    const href = buildMailtoHref('Website', ['What is the budget?'])
    expect(href).toContain('mailto:?subject=')
    expect(href).toContain(encodeURIComponent('Clarification Questions — Website'))
    expect(href).toContain(encodeURIComponent('1. What is the budget?'))
  })

  it('pluralizes blocker counts in sign-off stamps', () => {
    expect(formatSignOffStamp('Alex', 55, 1)).toBe(
      'Signed off by Alex at 55% — 1 blocker remaining',
    )
    expect(formatSignOffStamp('', 80, 2)).toBe(
      'Signed off at 80% — 2 blockers remaining',
    )
  })

  it('updates readiness score when a client question reply confirms an unresolved item', () => {
    const initial = analyzeRequest('Need a website for $3,000.')
    const unresolved = initial.items.find(
      (item) => item.status === 'missing' || item.status === 'unclear',
    )
    expect(unresolved).toBeDefined()

    const updatedItems = initial.items.map((item) =>
      item.id === unresolved!.id
        ? {
            ...item,
            status: 'confirmed' as const,
            isCriticalBlocker: false,
            provenance: 'user_confirmed' as const,
            userEdited: true,
            label: `${item.label} — Client reply: "Confirmed"`,
          }
        : item,
    )

    const rescored = computeReadiness(
      updatedItems,
      initial.conflicts,
      initial.decisions,
    )
    expect(rescored.readinessScore).not.toBeNull()
    expect(initial.readinessScore).not.toBeNull()
    expect(rescored.readinessScore!).toBeGreaterThan(initial.readinessScore!)
  })
})
