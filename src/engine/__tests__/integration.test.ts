/// <reference types="node" />
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { analyzeRequest } from '../analyze'
import { isValidEvidenceQuote } from '../evidence'
import { applyNonApplicable, computeReadiness } from '../score'
import { SHARED_DECISION_CATEGORIES } from '../../data/rubrics'
import {
  applyClearSession,
  applySelectExample,
  createInitialBriefReadyState,
} from '../../hooks/briefReadyState'
import {
  applyAddUserNote,
  applyChangeProjectType,
  applyMarkResolved,
  applySetApplicable,
  applyToggleSignOff,
} from '../../hooks/briefReadyMutations'

function collectSourceFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue
      files.push(...collectSourceFiles(full))
    } else if (entry.isFile() && /\.(ts|tsx)$/.test(entry.name)) {
      files.push(full)
    }
  }
  return files
}

describe('BriefReady integration & security invariants', () => {
  it('1. preserves UTF-16 offsets for Unicode and emoji text', () => {
    const input = '₹25,000 budget 🚀 for a 4-page website.'
    const result = analyzeRequest(input)

    expect(result.originalText).toBe(input)
    const allQuotes = [
      ...result.items.flatMap((item) => item.evidence),
      ...result.conflicts.flatMap((conflict) => conflict.evidence),
    ]
    expect(allQuotes.length).toBeGreaterThan(0)
    for (const quote of allQuotes) {
      expect(isValidEvidenceQuote(result.originalText, quote)).toBe(true)
    }
  })

  it('2. emits a non-blocking warning for long inputs (>10,000 chars) without throwing', () => {
    const base = 'We need a four-page portfolio website with a contact form. '
    const longInput = base.repeat(200)
    expect(longInput.length).toBeGreaterThan(10_000)

    const result = analyzeRequest(longInput)
    expect(result.warnings.length).toBeGreaterThan(0)
    expect(result.warnings.some((w) => /10,000|long|length/i.test(w))).toBe(true)
  })

  it('3. invalidates human sign-off and sets notice when a blocker is resolved', () => {
    const initial = applySelectExample(createInitialBriefReadyState(), 'ex2')
    const signed = applyToggleSignOff(initial)
    expect(signed.result.humanSignedOff).toBe(true)

    const blocker = signed.result.items.find((item) => item.isCriticalBlocker)
    expect(blocker).toBeDefined()
    if (!blocker) return

    const afterResolve = applyMarkResolved(signed, blocker.id)
    expect(afterResolve.result.humanSignedOff).toBe(false)
    expect(afterResolve.signOffClearedNotice).toBe(true)
  })

  it('4. preserves user_added notes verbatim with empty evidence when switching project type', () => {
    const initial = applySelectExample(createInitialBriefReadyState(), 'ex2')
    const withNote = applyAddUserNote(initial, {
      decisionCategory: 'constraints_budget',
      status: 'unclear',
      label: 'Client will confirm Stripe vs Razorpay by Friday',
      isCriticalBlocker: false,
    })

    const switched = applyChangeProjectType(withNote, 'ecommerce')

    const note = switched.result.items.find(
      (item) =>
        item.provenance === 'user_added' &&
        item.label === 'Client will confirm Stripe vs Razorpay by Friday',
    )
    expect(note).toBeDefined()
    expect(note?.evidence).toEqual([])
  })

  it('5. enforces N/A guardrails and returns null score when totalApplicableWeight === 0', () => {
    const initial = applySelectExample(createInitialBriefReadyState(), 'ex2')

    const objRejected = applySetApplicable(
      initial,
      'project_objective',
      false,
      'Not needed',
    )
    expect(objRejected.applicableError).toBeTruthy()

    const noReasonRejected = applySetApplicable(
      initial,
      'constraints_budget',
      false,
      '   ',
    )
    expect(noReasonRejected.applicableError).toBeTruthy()

    let decisions = initial.result.decisions
    for (const def of SHARED_DECISION_CATEGORIES) {
      if (!def.canBeNA) continue
      const res = applyNonApplicable(decisions, def.id, false, 'Not applicable in test')
      expect(res.error).toBeUndefined()
      decisions = res.decisions
    }
    const zeroedDecisions = decisions.map((d) => ({ ...d, applicable: false }))
    const readiness = computeReadiness(
      initial.result.items,
      initial.result.conflicts,
      zeroedDecisions,
    )
    expect(readiness.readinessScore).toBeNull()
  })

  it('6. resets workspace state cleanly on applyClearSession', () => {
    const initial = applySelectExample(createInitialBriefReadyState(), 'ex2')
    const cleared = applyClearSession(initial)

    expect(cleared.draftText).toBe('')
    expect(cleared.result.readinessScore).toBeNull()
    expect(cleared.result.readinessStatus).toBe('not_applicable')
    expect(cleared.briefOverrides).toEqual({})
    expect(cleared.sourceViewMode).toBe('edit')
  })

  it('7. static security scan: zero unsafe HTML, eval, or network/telemetry APIs in src/', () => {
    const srcRoot = path.resolve(process.cwd(), 'src')
    const files = collectSourceFiles(srcRoot)
    expect(files.length).toBeGreaterThan(0)

    const forbidden =
      /dangerouslySetInnerHTML|innerHTML|outerHTML|document\.write|eval\(|new Function|XMLHttpRequest|fetch\(|WebSocket|EventSource|sendBeacon/

    const hits: string[] = []
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8')
      if (forbidden.test(content)) {
        hits.push(path.relative(srcRoot, file))
      }
    }
    expect(hits).toEqual([])
  })
})
