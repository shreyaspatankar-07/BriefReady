import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { analyzeRequest } from '../../engine/analyze'
import { computeReadiness } from '../../engine/score'
import { WORKED_EXAMPLES } from '../examples'
import { buildDevBlueprint } from '../techPlaybook'

function exampleText(id: string): string {
  const found = WORKED_EXAMPLES.find((ex) => ex.id === id)
  if (!found) throw new Error(`Missing example ${id}`)
  return found.text
}

describe('buildDevBlueprint', () => {
  it('returns isEmpty: true with empty stack and phases when no review is loaded', () => {
    const empty = analyzeRequest('')
    const bp = buildDevBlueprint(empty)
    expect(bp.isEmpty).toBe(true)
    expect(bp.stack).toEqual([])
    expect(bp.phases).toEqual([])
    expect(bp.emptyMessage).toMatch(/run a review first/i)
  })

  it('marks ex1 (blocked) as provisional with Phase 0 listing open blockers', () => {
    const ex1 = analyzeRequest(exampleText('ex1'))
    const bp = buildDevBlueprint(ex1)
    expect(bp.isEmpty).toBe(false)
    expect(bp.isProvisional).toBe(true)
    expect(bp.phases[0]?.id).toBe('phase-0')
    expect(bp.phases[0]?.steps.length).toBeGreaterThan(0)
  })

  it('flips ex2 from provisional to kickoff-ready when blockers are resolved and flags simple admin panel as provisional', () => {
    const ex2 = analyzeRequest(exampleText('ex2'))
    const blockedBp = buildDevBlueprint(ex2)
    expect(blockedBp.isProvisional).toBe(true)

    const adminCard = blockedBp.stack.find((s) => s.id === 'web-admin')
    expect(adminCard?.confidence).toBe('provisional')
    expect(
      blockedBp.stack.some((s) => /kubernetes|microservices/i.test(s.name)),
    ).toBe(false)

    const resolvedItems = ex2.items.map((item) =>
      item.isCriticalBlocker
        ? {
            ...item,
            status: 'confirmed' as const,
            isCriticalBlocker: false,
            provenance: 'user_confirmed' as const,
            userEdited: true,
          }
        : item,
    )
    const rescored = computeReadiness(
      resolvedItems,
      ex2.conflicts,
      ex2.decisions,
    )
    const readyBp = buildDevBlueprint({
      ...ex2,
      items: resolvedItems,
      decisions: rescored.decisions,
      readinessScore: rescored.readinessScore,
      readinessStatus: rescored.readinessStatus,
      readinessLabel: rescored.readinessLabel,
      criticalBlockerCount: rescored.criticalBlockerCount,
    })
    expect(readyBp.isProvisional).toBe(false)
    expect(readyBp.statusLabel).toBe('Kickoff-Ready Blueprint')
  })

  it('skips explicitly excluded login system in ex3 and does not recommend an auth provider', () => {
    const ex3 = analyzeRequest(exampleText('ex3'))
    const bp = buildDevBlueprint(ex3)
    expect(
      bp.skippedItems.some((s) => /login/i.test(s.feature)),
    ).toBe(true)
    expect(
      bp.stack.some((s) => s.layer.toLowerCase() === 'auth'),
    ).toBe(false)
  })

  it('includes Stripe Checkout as confirmed for custom e-commerce request', () => {
    const ecom = analyzeRequest(
      'I need a simple e-commerce website with Stripe checkout, 5 pages, launching next month for $3,000. We will provide all product photos.',
    )
    const bp = buildDevBlueprint(ecom)
    const stripeCard = bp.stack.find((s) => s.techKey === 'stripe')
    expect(stripeCard).toBeDefined()
    expect(stripeCard?.confidence).toBe('confirmed')
  })

  it('recommends Figma and vector deliverables for a branding brief without web framework overhead', () => {
    const branding = analyzeRequest(
      'Design a logo and brand guide in SVG and PDF formats with two revisions.',
    )
    const bp = buildDevBlueprint(branding)
    expect(bp.stack.some((s) => s.techKey === 'figma')).toBe(true)
    expect(bp.stack.some((s) => s.techKey === 'vector')).toBe(true)
    expect(
      bp.stack.some((s) =>
        ['react', 'vite', 'vercel'].includes(s.techKey),
      ),
    ).toBe(false)
  })

  it('passes static CSP safety scan with zero external URLs or unsafe DOM/eval APIs', () => {
    const files = [
      'src/data/techPlaybook.ts',
      'src/components/TechLogos.tsx',
      'src/components/DevBlueprintPanel.tsx',
    ]
    const forbidden = [
      'http://',
      'https://',
      'dangerouslySetInnerHTML',
      'fetch(',
      'XMLHttpRequest',
      'eval(',
    ]
    for (const rel of files) {
      const content = readFileSync(resolve(process.cwd(), rel), 'utf8')
      for (const token of forbidden) {
        expect(content.includes(token), `${rel} contains ${token}`).toBe(false)
      }
    }
  })
})
