/**
 * Worked examples used to demo and test the readiness analysis.
 *
 * The text is fixed and must not be edited: tests and future scoring
 * expectations rely on these exact strings and their UTF-16 offsets.
 */

export interface WorkedExample {
  id: string
  title: string
  text: string
}

export const WORKED_EXAMPLES: readonly WorkedExample[] = [
  {
    id: 'ex1',
    title: 'Example 1: Vague',
    text: 'Build a modern website quickly.',
  },
  {
    id: 'ex2',
    title: 'Example 2: Portfolio',
    text: 'We need a four-page portfolio website with a contact form and a simple admin panel. We will provide all text and photographs. Need it live ASAP.',
  },
  {
    id: 'ex3',
    title: 'Example 3: Contradictions',
    text: 'We need a website with exactly three pages: Home, About, Services, Pricing and Contact. We do not need a login system. Maybe add a chatbot, and add payments if budget allows. Our team might provide photos.',
  },
]
