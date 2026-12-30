import type { TechKey } from '../components/TechLogos'
import { SHARED_DECISION_CATEGORIES } from './rubrics'
import type { ReviewItem, ReviewResult } from '../types/review'

export interface TechRecommendation {
  id: string
  layer: string
  name: string
  techKey: TechKey
  confidence: 'confirmed' | 'provisional'
  whyItFits: string
  avoidTrap: string
  reconsiderWhen: string
}

export interface RoadmapPhase {
  id: string
  title: string
  goal: string
  steps: string[]
  doneWhen: string
}

export interface SkippedExclusion {
  feature: string
  note: string
}

export interface DevBlueprint {
  isEmpty: boolean
  emptyMessage: string
  isProvisional: boolean
  statusLabel: string
  criticalBlockerCount: number
  caveat: string | null
  skippedItems: SkippedExclusion[]
  stack: TechRecommendation[]
  phases: RoadmapPhase[]
  guardrails: string[]
}

const CATEGORY_LABELS = new Map(
  SHARED_DECISION_CATEGORIES.map((c) => [c.id, c.label]),
)

function hasSignal(items: ReviewItem[], pattern: RegExp): boolean {
  return items.some(
    (item) =>
      item.lifecycle !== 'superseded' &&
      item.intent !== 'exclusion' &&
      (pattern.test(item.label) ||
        item.evidence.some((q) => pattern.test(q.quote))),
  )
}

function isConfirmedSignal(items: ReviewItem[], pattern: RegExp): boolean {
  return items.some(
    (item) =>
      item.lifecycle !== 'superseded' &&
      item.intent !== 'exclusion' &&
      item.status === 'confirmed' &&
      (pattern.test(item.label) ||
        item.evidence.some((q) => pattern.test(q.quote))),
  )
}

export function buildDevBlueprint(result: ReviewResult): DevBlueprint {
  if (result.readinessScore === null) {
    return {
      isEmpty: true,
      emptyMessage:
        'Run a review first to generate a developer roadmap and stack blueprint.',
      isProvisional: true,
      statusLabel: 'Not evaluated',
      criticalBlockerCount: 0,
      caveat: null,
      skippedItems: [],
      stack: [],
      phases: [],
      guardrails: [],
    }
  }

  const activeItems = result.items.filter(
    (item) => item.lifecycle !== 'superseded',
  )
  const exclusions = activeItems.filter((item) => item.intent === 'exclusion')
  const skippedItems: SkippedExclusion[] = exclusions.map((item) => ({
    feature: item.label.replace(/^Exclusion:\s*/i, ''),
    note: `Skipped — explicitly excluded by client. Do not build ${item.label.replace(/^Exclusion:\s*/i, '').toLowerCase()} scaffolding or tables.`,
  }))

  const isExcluded = (pattern: RegExp): boolean =>
    exclusions.some(
      (item) =>
        pattern.test(item.label) ||
        item.evidence.some((q) => pattern.test(q.quote)),
    )

  const isProvisional =
    result.readinessStatus === 'blocked' || result.criticalBlockerCount > 0
  const statusLabel = isProvisional
    ? 'Provisional Blueprint'
    : 'Kickoff-Ready Blueprint'

  const blockerLines: string[] = result.decisions
    .filter((d) => d.isCriticalBlocker)
    .map(
      (d) =>
        `Resolve ${CATEGORY_LABELS.get(d.category) ?? d.category} (${d.resolutionBasis || 'missing or unclear'})`,
    )
  for (const conflict of result.conflicts) {
    blockerLines.push(`Resolve conflict: ${conflict.summary}`)
  }

  const stack: TechRecommendation[] = []
  const projectType = result.activeProjectType

  const hasStripe =
    hasSignal(activeItems, /\bstripe|checkout|payment|paypal\b/i) &&
    !isExcluded(/\bstripe|checkout|payment|paypal\b/i)
  const hasContactForm =
    hasSignal(activeItems, /\bcontact\s+form\b/i) &&
    !isExcluded(/\bcontact\s+form\b/i)
  const hasAdminPanel =
    hasSignal(activeItems, /\badmin\s+panel\b/i) &&
    !isExcluded(/\badmin\s+panel\b/i)
  const hasSimpleAdmin = hasSignal(activeItems, /"simple"\s+admin\s+panel/i)
  const hasAuth =
    hasSignal(activeItems, /\blogin|auth|account\b/i) &&
    !isExcluded(/\blogin|auth|account\b/i)
  const hasOffline =
    hasSignal(activeItems, /\boffline\b/i) && !isExcluded(/\boffline\b/i)
  const hasInventoryOrOrders =
    hasSignal(activeItems, /\binventory|order\s+management|catalog\b/i) &&
    !isExcluded(/\binventory|order\s+management|catalog\b/i)
  const responsibilitiesMissing = result.decisions.some(
    (d) => d.category === 'responsibilities' && !d.resolved && d.applicable,
  )
  const vagueBudget = hasSignal(activeItems, /\baffordable|cheap|tbd|flexible\b/i)

  if (projectType === 'branding') {
    stack.push(
      {
        id: 'branding-figma',
        layer: 'Design & Handoff',
        name: 'Figma',
        techKey: 'figma',
        confidence: 'confirmed',
        whyItFits:
          'Single collaborative workspace for logo concepts, typography, color tokens, and client review comments.',
        avoidTrap:
          'Do not spin up a React/Vite web codebase for a pure branding and asset-delivery brief.',
        reconsiderWhen:
          'Client later expands scope to include a live marketing website.',
      },
      {
        id: 'branding-vector',
        layer: 'Vector & Print Export',
        name: 'SVG & PDF Pipeline',
        techKey: 'vector',
        confidence: isConfirmedSignal(activeItems, /\bsvg|pdf|vector\b/i)
          ? 'confirmed'
          : 'provisional',
        whyItFits:
          'Delivers crisp, resolution-independent logo marks (SVG) and print-ready brand guidelines (PDF).',
        avoidTrap:
          'Avoid raster-only PNG exports without master vector sources.',
        reconsiderWhen:
          'Client requires motion/Lottie assets or custom font licensing.',
      },
      {
        id: 'branding-git',
        layer: 'Asset Versioning',
        name: 'Versioned Asset Pack',
        techKey: 'github',
        confidence: 'confirmed',
        whyItFits:
          'Keeps approved revisions, color specs, and final deliverables cleanly organized for handoff.',
        avoidTrap:
          'Avoid emailing ad-hoc zip files named "final_v2_REAL.zip" without a changelog.',
        reconsiderWhen:
          'Client already mandates a specific DAM or Google Drive folder structure.',
      },
    )
  } else if (projectType === 'mobile') {
    stack.push(
      {
        id: 'mobile-flutter',
        layer: 'Mobile App',
        name: 'Flutter (or React Native)',
        techKey: 'flutter',
        confidence: isProvisional ? 'provisional' : 'confirmed',
        whyItFits:
          'Single codebase targeting iOS and Android without maintaining two separate native teams.',
        avoidTrap:
          'Do not build two separate Swift + Kotlin codebases unless native-only hardware APIs require it.',
        reconsiderWhen:
          'App relies heavily on platform-specific ARKit, Metal, or background OS services.',
      },
      {
        id: 'mobile-supabase',
        layer: 'Backend / Data',
        name: 'Supabase / Postgres',
        techKey: 'supabase',
        confidence: hasAuth ? 'confirmed' : 'provisional',
        whyItFits:
          'Managed Postgres, auth, and file storage without provisioning custom servers.',
        avoidTrap:
          'Avoid building a custom Node/Kubernetes backend for standard CRUD and auth.',
        reconsiderWhen:
          'Strict on-premise hosting or HIPAA/PCI compliance requires isolated infrastructure.',
      },
      {
        id: 'mobile-store',
        layer: 'Release & Stores',
        name: 'App Store & Play Console',
        techKey: 'store',
        confidence: responsibilitiesMissing ? 'provisional' : 'confirmed',
        whyItFits:
          'Required distribution channels; account ownership and review lead times must be confirmed early.',
        avoidTrap:
          'Never publish under the developer’s personal store account when the client owns the brand.',
        reconsiderWhen:
          'Internal enterprise distribution via MDM instead of public app stores.',
      },
    )
    if (hasOffline) {
      stack.push({
        id: 'mobile-offline',
        layer: 'Local Persistence',
        name: 'Local SQLite / Sync Queue',
        techKey: 'database',
        confidence: 'confirmed',
        whyItFits:
          'Supports offline mode cleanly with deterministic local reads and queued writes.',
        avoidTrap:
          'Avoid assuming constant connectivity or building real-time CRDT sync if last-write-wins suffices.',
        reconsiderWhen:
          'Multi-user simultaneous offline editing requires conflict-free merge rules.',
      })
    }
  } else {
    // website, ecommerce, general
    stack.push(
      {
        id: 'web-react',
        layer: 'Frontend',
        name: 'React + TypeScript',
        techKey: 'react',
        confidence: isProvisional ? 'provisional' : 'confirmed',
        whyItFits:
          projectType === 'ecommerce'
            ? 'Component-driven UI for product pages, cart state, and checkout handoff with strict type safety.'
            : 'Fast, maintainable component architecture for landing pages and interactive UI.',
        avoidTrap:
          'Skip microservices, Kubernetes, or heavy state libraries when React state suffices.',
        reconsiderWhen:
          'A pure 1-page static brochure with zero interactivity can use plain HTML/CSS.',
      },
      {
        id: 'web-vite',
        layer: 'Build & Tooling',
        name: 'Vite',
        techKey: 'vite',
        confidence: 'confirmed',
        whyItFits:
          'Zero-config bundling and instant local HMR with minimal build complexity.',
        avoidTrap:
          'Avoid custom Webpack configs or monorepo tooling for a single-app project.',
        reconsiderWhen:
          'SEO-heavy multi-hundred-page SSR requires Next.js.',
      },
      {
        id: 'web-tailwind',
        layer: 'Styling',
        name: 'Tailwind CSS',
        techKey: 'tailwind',
        confidence: 'confirmed',
        whyItFits:
          'Consistent spacing, responsive mobile-first utilities, and zero runtime CSS overhead.',
        avoidTrap:
          'Avoid mixing multiple UI component libraries that fight over global styles.',
        reconsiderWhen:
          'Client mandates an existing internal design-system package.',
      },
    )

    if (hasStripe) {
      stack.push({
        id: 'web-stripe',
        layer: 'Payments',
        name: 'Stripe Checkout',
        techKey: 'stripe',
        confidence: isConfirmedSignal(activeItems, /\bstripe|checkout\b/i)
          ? 'confirmed'
          : 'provisional',
        whyItFits:
          'Hosted checkout handles cards, Apple/Google Pay, and receipts without touching raw card numbers.',
        avoidTrap:
          'Never build a custom card-entry form or store card data (avoids heavy PCI-DSS scope).',
        reconsiderWhen:
          'Client requires regional payment gateways unavailable in Stripe.',
      })
    }

    if (hasInventoryOrOrders || (projectType === 'ecommerce' && !isExcluded(/\bdatabase|inventory\b/i))) {
      stack.push({
        id: 'web-postgres',
        layer: 'Backend / Data',
        name: 'Supabase / Postgres',
        techKey: 'postgresql',
        confidence: isConfirmedSignal(activeItems, /\binventory|order|catalog\b/i)
          ? 'confirmed'
          : 'provisional',
        whyItFits:
          'Relational tables for products, inventory counts, and webhook-verified order records.',
        avoidTrap:
          'Do not trust client-side prices; always verify totals server-side or via Stripe Price IDs.',
        reconsiderWhen:
          'A static catalog under 10 SKUs using Stripe Payment Links needs no database.',
      })
    }

    if (hasContactForm) {
      stack.push({
        id: 'web-mail',
        layer: 'Forms / Contact',
        name: 'Managed Form Endpoint',
        techKey: 'mail',
        confidence: 'confirmed',
        whyItFits:
          'Handles contact form submissions with spam protection and email forwarding.',
        avoidTrap:
          'Do not run a dedicated SMTP server just for a contact form.',
        reconsiderWhen:
          'Form submissions must write directly into a custom CRM.',
      })
    }

    if (hasAdminPanel) {
      stack.push({
        id: 'web-admin',
        layer: 'Admin & CMS',
        name: 'Lightweight Headless CMS',
        techKey: 'database',
        confidence: hasSimpleAdmin ? 'provisional' : 'confirmed',
        whyItFits:
          hasSimpleAdmin
            ? 'Flagged provisional: "simple" admin panel must have roles and CRUD scope confirmed first.'
            : 'Provides content editing without building a custom auth + dashboard from scratch.',
        avoidTrap:
          'Avoid building a bespoke role-based admin portal before confirming what editors actually change.',
        reconsiderWhen:
          'Complex multi-tenant workflows require custom server-side business logic.',
      })
    }

    stack.push(
      {
        id: 'web-vitest',
        layer: 'Testing',
        name: 'Vitest',
        techKey: 'vitest',
        confidence: 'confirmed',
        whyItFits:
          'Fast unit and integration tests for business rules, pricing math, and edge cases.',
        avoidTrap:
          'Avoid 100% E2E-only suites that are slow and flaky.',
        reconsiderWhen:
          'Critical checkout flows also need Playwright browser smoke tests.',
      },
      {
        id: 'web-vercel',
        layer: 'Hosting & Deploy',
        name: 'Vercel',
        techKey: 'vercel',
        confidence: responsibilitiesMissing ? 'provisional' : 'confirmed',
        whyItFits:
          vagueBudget
            ? 'Zero-ops static/edge hosting with generous free tier suited to tight budgets.'
            : 'Zero-ops preview deployments and HTTPS out of the box.',
        avoidTrap:
          'Avoid self-managing EC2/VPS instances for a standard web frontend.',
        reconsiderWhen:
          'Client requires AWS/GCP VPC deployment under their own cloud org.',
      },
    )
  }

  const phases: RoadmapPhase[] = []
  if (isProvisional) {
    phases.push({
      id: 'phase-0',
      title: 'Phase 0: Resolve Open Blockers First',
      goal: 'Clear every critical blocker and conflict before writing production code.',
      steps:
        blockerLines.length > 0
          ? blockerLines
          : ['Confirm all missing/unclear critical decisions with the client.'],
      doneWhen: 'Critical blockers = 0 and client has confirmed open questions.',
    })
  }

  if (projectType === 'branding') {
    phases.push(
      {
        id: 'phase-1',
        title: 'Phase 1: Discovery & Creative Direction',
        goal: 'Lock visual direction, usage contexts, and revision limits.',
        steps: [
          'Confirm brand adjectives, target audience, and where assets will be used.',
          'Set up Figma workspace with shared review link.',
        ],
        doneWhen: 'Moodboard and direction approved by client.',
      },
      {
        id: 'phase-2',
        title: 'Phase 2: Concept & Vector Execution',
        goal: 'Design primary mark, typography, and color palette.',
        steps: [
          'Present initial concepts and collect consolidated feedback.',
          'Refine selected direction within agreed revision rounds.',
        ],
        doneWhen: 'Primary logo and color/type system signed off.',
      },
      {
        id: 'phase-3',
        title: 'Phase 3: Export & Handoff',
        goal: 'Deliver production-ready SVG, PDF, and brand guidelines.',
        steps: [
          'Export clean SVG masters, print PDFs, and usage guide.',
          'Transfer final asset pack to client-owned storage.',
        ],
        doneWhen: 'Client confirms receipt of all final formats.',
      },
    )
  } else {
    phases.push(
      {
        id: 'phase-1',
        title: 'Phase 1: Foundation & Repo',
        goal: 'Initialize repository, strict TypeScript, styling, and CI checks.',
        steps: [
          'Scaffold project with strict TypeScript, linter, and test runner.',
          'Configure environment/CSP boundaries and deploy preview pipeline.',
        ],
        doneWhen: 'Empty shell builds, lints, and deploys cleanly.',
      },
      {
        id: 'phase-2',
        title: 'Phase 2: Core Build',
        goal: 'Implement confirmed pages, features, and data flows.',
        steps: [
          'Build primary layouts and responsive mobile-first components.',
          ...(hasStripe
            ? ['Integrate Stripe Checkout with server/webhook verification.']
            : []),
          ...(hasContactForm
            ? ['Wire contact form validation and managed submission endpoint.']
            : []),
        ],
        doneWhen: 'All confirmed scope items work end-to-end.',
      },
      {
        id: 'phase-3',
        title: 'Phase 3: Edge Cases, Security & QA',
        goal: 'Harden validation, error states, and automated tests.',
        steps: [
          'Test empty/error states, 375px mobile layout, and keyboard navigation.',
          'Verify no secrets or unvalidated inputs exist in client code.',
        ],
        doneWhen: 'All unit/smoke tests pass with zero console or layout errors.',
      },
      {
        id: 'phase-4',
        title: 'Phase 4: Launch & Handoff',
        goal: 'Transfer ownership and verify production environment.',
        steps: [
          'Confirm client owns domain, DNS, hosting, and billing accounts.',
          'Run final production smoke check and deliver handoff notes.',
        ],
        doneWhen: 'Production URL is live under client-owned accounts.',
      },
    )
  }

  const guardrails: string[] = [
    'Never store API keys, webhook secrets, or database credentials in frontend code.',
  ]
  if (hasStripe) {
    guardrails.push(
      'Use hosted Stripe Checkout and verify payment webhooks server-side to avoid PCI scope and price tampering.',
    )
  }
  if (projectType === 'mobile') {
    guardrails.push(
      'Budget 3–7 days for Apple App Store and Google Play review cycles before any hard launch date.',
    )
  }
  if (responsibilitiesMissing) {
    guardrails.push(
      'Confirm who owns the domain, hosting, and billing accounts before launch.',
    )
  }
  if (hasSignal(activeItems, /\bsimple|asap|next\s+month|quick\b/i)) {
    guardrails.push(
      'Freeze scope early: vague qualifiers like "simple" or "ASAP" cause silent scope creep if not bounded.',
    )
  }
  if (exclusions.length > 0) {
    guardrails.push(
      `Respect explicit exclusions (${exclusions.map((e) => e.label.replace(/^Exclusion:\s*/i, '')).join(', ')}) — do not build unrequested scaffolding.`,
    )
  }

  const caveat =
    projectType === 'general'
      ? 'Outside standard playbooks — confirm domain, regulatory, and scalability needs with a senior engineer before locking architecture.'
      : null

  return {
    isEmpty: false,
    emptyMessage: '',
    isProvisional,
    statusLabel,
    criticalBlockerCount: result.criticalBlockerCount,
    caveat,
    skippedItems,
    stack,
    phases,
    guardrails: guardrails.slice(0, 5),
  }
}

export function formatBlueprintAsMarkdown(
  blueprint: DevBlueprint,
  title: string,
): string {
  if (blueprint.isEmpty) {
    return `# Developer Roadmap & Stack Blueprint — ${title}\n\n${blueprint.emptyMessage}\n`
  }

  const lines: string[] = [
    `# Developer Roadmap & Stack Blueprint — ${title}`,
    '',
    `- **Status:** ${blueprint.statusLabel}`,
    `- **Critical Blockers:** ${blueprint.criticalBlockerCount}`,
  ]

  if (blueprint.caveat) {
    lines.push(`- **Caveat:** ${blueprint.caveat}`)
  }

  if (blueprint.skippedItems.length > 0) {
    lines.push('', '## Skipped (Explicit Exclusions)', '')
    for (const item of blueprint.skippedItems) {
      lines.push(`- **${item.feature}:** ${item.note}`)
    }
  }

  lines.push('', '## Recommended Stack', '')
  for (const rec of blueprint.stack) {
    lines.push(
      `- **${rec.layer} — ${rec.name}** (${rec.confidence}): ${rec.whyItFits} *Avoid:* ${rec.avoidTrap} *Reconsider if:* ${rec.reconsiderWhen}`,
    )
  }

  lines.push('', '## Build Roadmap', '')
  for (const phase of blueprint.phases) {
    lines.push(`### ${phase.title}`, `Goal: ${phase.goal}`, '')
    for (const step of phase.steps) {
      lines.push(`- ${step}`)
    }
    lines.push(`**Done when:** ${phase.doneWhen}`, '')
  }

  lines.push('## Senior Guardrails', '')
  for (const g of blueprint.guardrails) {
    lines.push(`- ${g}`)
  }

  return `${lines.join('\n')}\n`
}
