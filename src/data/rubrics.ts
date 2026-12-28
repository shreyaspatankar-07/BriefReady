/**
 * Static rubrics shared by every BriefReady analysis run.
 *
 * Pure data and types only: no React, no DOM, no I/O. The weights of
 * `SHARED_DECISION_CATEGORIES` always sum to exactly 100 and are never scaled
 * at runtime.
 */

import type { DecisionCategoryId, DecisionState, ProjectType } from '../types/review'

/** One scored decision category. */
export interface DecisionCategoryDefinition {
  readonly id: DecisionCategoryId
  readonly label: string
  readonly weight: number
  readonly blockerPolicy: DecisionState['blockerPolicy']
  readonly canBeNA: boolean
  /** What the brief must say for this category to count as resolved. */
  readonly resolvedRule: string
  /** When this category may legitimately be marked not applicable. */
  readonly naRule: string
}

/**
 * The nine categories shared by all project types. Weights sum to 100:
 * 10 + 10 + 15 + 15 + 15 + 10 + 10 + 5 + 10.
 */
export const SHARED_DECISION_CATEGORIES: readonly DecisionCategoryDefinition[] = [
  {
    id: 'deliverable_type',
    label: 'Deliverable Type',
    weight: 10,
    blockerPolicy: 'if_missing',
    canBeNA: false,
    resolvedRule:
      'The brief names the specific thing to be delivered (for example a four-page portfolio site or a five-screen mobile app), not just "a website".',
    naRule: 'Never not applicable — every brief must state what is being built.',
  },
  {
    id: 'project_objective',
    label: 'Project Objective',
    weight: 10,
    blockerPolicy: 'non_blocker',
    canBeNA: false,
    resolvedRule:
      'The brief states the goal or audience the deliverable must serve (for example "generate enquiries" or "let clients book online").',
    naRule: 'Never not applicable — every brief exists for some purpose.',
  },
  {
    id: 'scope_pages',
    label: 'Scope / Pages',
    weight: 15,
    blockerPolicy: 'if_missing_or_conflict',
    canBeNA: true,
    resolvedRule:
      'A page, screen or asset count is stated and the listed names match that count with no conflicting restatement.',
    naRule:
      'Not applicable when the deliverable has no pages or screens to enumerate (for example a single logo or a printed flyer).',
  },
  {
    id: 'core_features',
    label: 'Core Features',
    weight: 15,
    blockerPolicy: 'if_missing_or_vague',
    canBeNA: true,
    resolvedRule:
      'Required functions are named concretely (contact form, checkout, booking) with no vague filler such as "modern" or "nice to have".',
    naRule: 'Not applicable when the deliverable has no functional features beyond static content.',
  },
  {
    id: 'timeline',
    label: 'Timeline',
    weight: 15,
    blockerPolicy: 'if_missing_or_vague',
    canBeNA: true,
    resolvedRule:
      'A concrete deadline or bounded delivery window is given (a date, or a duration such as "four weeks").',
    naRule: 'Not applicable only when the client explicitly states there is no deadline.',
  },
  {
    id: 'content_ownership',
    label: 'Content Ownership',
    weight: 10,
    blockerPolicy: 'non_blocker',
    canBeNA: true,
    resolvedRule:
      'The brief says who supplies text, photos and other assets, and who owns the content after launch.',
    naRule: 'Not applicable when the deliverable needs no client-supplied content.',
  },
  {
    id: 'responsibilities',
    label: 'Responsibilities / Hosting',
    weight: 10,
    blockerPolicy: 'non_blocker',
    canBeNA: true,
    resolvedRule:
      'Hosting, domain, maintenance and launch duties are assigned to a named party (client, agency or third party).',
    naRule:
      'Not applicable when there is no hosting, deployment or ongoing maintenance (for example a standalone brand asset).',
  },
  {
    id: 'constraints_budget',
    label: 'Constraints / Budget',
    weight: 5,
    blockerPolicy: 'non_blocker',
    canBeNA: true,
    resolvedRule:
      'Budget range, technical constraints or hard limits are stated with numbers or named technologies.',
    naRule: 'Not applicable only when the client states budget and constraints are unconstrained.',
  },
  {
    id: 'acceptance_criteria',
    label: 'Acceptance Criteria',
    weight: 10,
    blockerPolicy: 'non_blocker',
    canBeNA: true,
    resolvedRule:
      'The brief says how sign-off will be judged (launch review, page-by-page approval, measurable target).',
    naRule: 'Not applicable only when the client states no formal sign-off is required.',
  },
]

/**
 * Shared label for every project-type prompt. These prompts are clarification
 * suggestions only and must never be presented as client-confirmed facts.
 */
export const RUBRIC_PROMPT_NOTE =
  'Recommended clarification — never a client-confirmed deliverable'

/** Extra clarifying prompts suggested by the detected project type. */
export interface ProjectTypeRubric {
  readonly type: ProjectType
  readonly label: string
  readonly note: string
  readonly prompts: readonly string[]
}

export const PROJECT_TYPE_RUBRICS: Record<ProjectType, ProjectTypeRubric> = {
  general: {
    type: 'general',
    label: 'General',
    note: RUBRIC_PROMPT_NOTE,
    prompts: [
      'Core deliverable',
      'Target goal',
      'Scope/size',
      'Required features',
      'Deadline',
      'Asset ownership',
      'Maintenance owner',
      'Budget/constraints',
      'Sign-off criteria',
    ],
  },
  website: {
    type: 'website',
    label: 'Website',
    note: RUBRIC_PROMPT_NOTE,
    prompts: [
      'Page count',
      'Sitemap',
      'Hosting/domain',
      'Content ownership',
      'Functional requirements',
      'Responsive design',
    ],
  },
  ecommerce: {
    type: 'ecommerce',
    label: 'E-commerce',
    note: RUBRIC_PROMPT_NOTE,
    prompts: [
      'Product catalogue size',
      'Payment methods',
      'Shipping rules',
      'Tax requirements',
      'Inventory',
      'Order management',
    ],
  },
  mobile: {
    type: 'mobile',
    label: 'Mobile app',
    note: RUBRIC_PROMPT_NOTE,
    prompts: [
      'Target OS (iOS/Android)',
      'User roles',
      'Authentication',
      'Offline requirements',
      'App store publishing owner',
    ],
  },
  branding: {
    type: 'branding',
    label: 'Branding',
    note: RUBRIC_PROMPT_NOTE,
    prompts: [
      'Required asset list',
      'File formats',
      'Brand guidelines',
      'Revision limits',
      'Commercial usage rights',
    ],
  },
}
