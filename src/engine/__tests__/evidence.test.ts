import { describe, expect, it } from 'vitest'

import { WORKED_EXAMPLES } from '../../data/examples'
import { SHARED_DECISION_CATEGORIES } from '../../data/rubrics'
import type { EvidenceQuote } from '../../types/review'
import {
  createEvidenceQuote,
  filterValidEvidence,
  findEvidenceQuote,
  isValidEvidenceQuote,
} from '../evidence'

describe('rubric weights', () => {
  it('sum strictly to 100', () => {
    const total = SHARED_DECISION_CATEGORIES.reduce((sum, category) => sum + category.weight, 0)
    expect(total).toBe(100)
  })

  it('never allow project_objective to be not applicable', () => {
    const objective = SHARED_DECISION_CATEGORIES.find(
      (category) => category.id === 'project_objective',
    )
    expect(objective).toBeDefined()
    expect(objective?.canBeNA).toBe(false)
  })
})

describe('worked examples', () => {
  it('contain all three examples with their fixed ids and titles', () => {
    expect(WORKED_EXAMPLES.map((example) => example.id)).toEqual(['ex1', 'ex2', 'ex3'])
    expect(WORKED_EXAMPLES.map((example) => example.title)).toEqual([
      'Example 1: Vague',
      'Example 2: Portfolio',
      'Example 3: Contradictions',
    ])
  })

  it('keep ex2 at exactly 144 characters', () => {
    const ex2 = WORKED_EXAMPLES.find((example) => example.id === 'ex2')
    expect(ex2?.text.length).toBe(144)
  })
})

describe('isValidEvidenceQuote', () => {
  const text = 'Build a modern website quickly.'

  it('accepts an exact in-bounds match', () => {
    expect(
      isValidEvidenceQuote(text, { quote: 'modern website', startIndex: 8, endIndex: 22 }),
    ).toBe(true)
  })

  it('accepts the whole text as a single span', () => {
    expect(isValidEvidenceQuote(text, { quote: text, startIndex: 0, endIndex: text.length })).toBe(
      true,
    )
  })

  it('rejects an end index past the end of the text', () => {
    expect(
      isValidEvidenceQuote(text, { quote: 'quickly.', startIndex: 23, endIndex: 40 }),
    ).toBe(false)
  })

  it('rejects a negative start index', () => {
    expect(
      isValidEvidenceQuote(text, { quote: 'Build', startIndex: -1, endIndex: 4 }),
    ).toBe(false)
  })

  it('rejects swapped offsets', () => {
    expect(
      isValidEvidenceQuote(text, { quote: 'Build', startIndex: 5, endIndex: 0 }),
    ).toBe(false)
  })

  it('rejects an empty span', () => {
    expect(isValidEvidenceQuote(text, { quote: '', startIndex: 3, endIndex: 3 })).toBe(false)
  })

  it('rejects fractional offsets', () => {
    expect(
      isValidEvidenceQuote(text, { quote: 'Build', startIndex: 0.5, endIndex: 4 }),
    ).toBe(false)
  })

  it('rejects a span whose quoted text does not match the original', () => {
    expect(
      isValidEvidenceQuote(text, { quote: 'outdated website', startIndex: 8, endIndex: 22 }),
    ).toBe(false)
  })
})

describe('createEvidenceQuote', () => {
  const text = 'Build a modern website quickly.'

  it('returns a quote for a valid span', () => {
    expect(createEvidenceQuote(text, 8, 22)).toEqual({
      quote: 'modern website',
      startIndex: 8,
      endIndex: 22,
    })
  })

  it('returns null for out-of-bounds or empty spans', () => {
    expect(createEvidenceQuote(text, 23, 40)).toBeNull()
    expect(createEvidenceQuote(text, 3, 3)).toBeNull()
    expect(createEvidenceQuote(text, -2, 5)).toBeNull()
  })
})

describe('Unicode and emoji UTF-16 fidelity', () => {
  const text = '₹25,000 budget 🚀 for a 4-page website.'

  it('keeps the slice invariant for spans containing a surrogate pair', () => {
    const emoji = '🚀'
    const startIndex = text.indexOf(emoji)
    const endIndex = startIndex + emoji.length
    expect(endIndex - startIndex).toBe(2)

    const quote: EvidenceQuote = { quote: emoji, startIndex, endIndex }
    expect(isValidEvidenceQuote(text, quote)).toBe(true)
    expect(text.slice(quote.startIndex, quote.endIndex)).toBe(quote.quote)
  })

  it('locates a multi-character phrase after an emoji with correct offsets', () => {
    const found = findEvidenceQuote(text, '4-page website')
    expect(found).not.toBeNull()
    if (found === null) return
    expect(text.slice(found.startIndex, found.endIndex)).toBe('4-page website')
    expect(found.startIndex).toBe(text.indexOf('4-page website'))
  })

  it('keeps non-BMP offsets as UTF-16 code units, not code points', () => {
    const found = createEvidenceQuote(text, 0, text.length)
    expect(found?.quote).toBe(text)
    expect(found?.endIndex).toBe(text.length)
  })
})

describe('findEvidenceQuote', () => {
  const text = 'The site has three pages. The site has five pages.'

  it('finds the first occurrence by default', () => {
    expect(findEvidenceQuote(text, 'The site')?.startIndex).toBe(0)
  })

  it('honours fromIndex for later occurrences', () => {
    const found = findEvidenceQuote(text, 'The site', 5)
    expect(found?.startIndex).toBe(text.lastIndexOf('The site'))
  })

  it('returns null when the phrase is absent or empty', () => {
    expect(findEvidenceQuote(text, 'not present')).toBeNull()
    expect(findEvidenceQuote(text, '')).toBeNull()
  })
})

describe('filterValidEvidence', () => {
  const text = 'Build a modern website quickly.'

  it('drops corrupted spans and never mutates the input array', () => {
    const valid: EvidenceQuote = { quote: 'modern website', startIndex: 8, endIndex: 22 }
    const wrongText: EvidenceQuote = { quote: 'outdated website', startIndex: 8, endIndex: 22 }
    const outOfBounds: EvidenceQuote = { quote: 'quickly.', startIndex: 23, endIndex: 40 }
    const input = [valid, wrongText, outOfBounds]
    const snapshot = [...input]

    const result = filterValidEvidence(text, input)

    expect(result).toEqual([valid])
    expect(input).toEqual(snapshot)
    expect(result).not.toBe(input)
  })
})
