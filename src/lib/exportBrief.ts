export interface MarkdownBriefInput {
  projectTitle: string
  projectTypeLabel: string
  readinessScore: number | null
  gateLabel: string
  briefText: string
  confirmedChecklist: string[]
  unresolvedChecklist: string[]
  clientQuestions: string[]
}

export function formatMarkdownBrief(input: MarkdownBriefInput): string {
  const scoreLine =
    input.readinessScore === null ? 'N/A' : `${input.readinessScore}%`
  const lines: string[] = [
    `# ${input.projectTitle || 'BriefReady Summary'}`,
    '',
    `- **Project Type:** ${input.projectTypeLabel}`,
    `- **Readiness Score:** ${scoreLine}`,
    `- **Gate Status:** ${input.gateLabel}`,
    '',
    '## Editable Brief',
    '',
    input.briefText.trim() || '_No brief generated yet._',
    '',
    '## Confirmed Facts',
    '',
    ...(input.confirmedChecklist.length > 0
      ? input.confirmedChecklist.map((item) => `- [x] ${item}`)
      : ['- _None confirmed yet._']),
    '',
    '## Open Blockers & Unresolved Items',
    '',
    ...(input.unresolvedChecklist.length > 0
      ? input.unresolvedChecklist.map((item) => `- [ ] ${item}`)
      : ['- _No open blockers or unresolved items._']),
  ]

  if (input.clientQuestions.length > 0) {
    lines.push('', '## Client Clarification Questions', '')
    input.clientQuestions.forEach((question, index) => {
      lines.push(`${index + 1}. ${question}`)
    })
  }

  return `${lines.join('\n')}\n`
}

export function buildMailtoHref(
  projectTypeLabel: string,
  clientQuestions: string[],
): string {
  const subject = `Clarification Questions — ${projectTypeLabel}`
  const body =
    clientQuestions.length > 0
      ? clientQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n')
      : 'No open clarification questions.'
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

export interface ScoreDelta {
  from: number
  to: number
  delta: number
}

export function computeScoreDelta(
  previousScore: number | null,
  nextScore: number | null,
): ScoreDelta | null {
  if (previousScore === null || nextScore === null) return null
  if (previousScore === nextScore) return null
  return {
    from: previousScore,
    to: nextScore,
    delta: nextScore - previousScore,
  }
}

export interface SignOffSnapshot {
  id: string
  projectTitle: string
  reviewerName: string
  readinessScore: number | null
  blockerCount: number
  timestamp: string
  stamp: string
  originalText: string
}

export function formatSignOffStamp(
  reviewerName: string,
  readinessScore: number | null,
  blockerCount: number,
): string {
  const who = reviewerName.trim() ? `by ${reviewerName.trim()} ` : ''
  const score = readinessScore === null ? 'N/A' : `${readinessScore}%`
  const blockers = `${blockerCount} ${blockerCount === 1 ? 'blocker' : 'blockers'} remaining`
  return `Signed off ${who}at ${score} — ${blockers}`
}
