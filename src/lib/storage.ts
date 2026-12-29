/**
 * Opt-in browser draft persistence (AGENTS.md §6).
 *
 * Storage is OFF by default: nothing is written until the user explicitly
 * enables the persist flag, and every `localStorage` access is wrapped in
 * `try/catch` so private or restricted browsers never throw. In-memory state
 * remains the source of truth; this module is a convenience layer only.
 *
 * Pure browser helper: no React, no `any`, no unused values.
 */

import type { BriefDocument, ReviewResult } from '../types/review'

export const DRAFT_STORAGE_KEY = 'briefready_draft_v1'
export const PERSIST_FLAG_KEY = 'briefready_persist_opt_in_v1'

export interface SavedDraft {
  draftText: string
  result: ReviewResult
  briefOverrides: Partial<BriefDocument>
}

/** Every editable brief field, used to read overrides without loose casts. */
const BRIEF_FIELDS: readonly (keyof BriefDocument)[] = [
  'deliverableType',
  'projectObjective',
  'scopeAndPages',
  'functionalFeatures',
  'exclusions',
  'designDirection',
  'timeline',
  'contentOwnership',
  'responsibilities',
  'constraintsAndBudget',
  'acceptanceCriteria',
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Reads the storage object defensively; never throws. */
function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null
    return window.localStorage
  } catch {
    return null
  }
}

function isSavedDraft(value: unknown): value is SavedDraft {
  if (!isRecord(value)) return false
  if (typeof value.draftText !== 'string') return false
  const result = value.result
  if (!isRecord(result)) return false
  if (typeof result.originalText !== 'string') return false
  if (!Array.isArray(result.items)) return false
  return true
}

function toBriefOverrides(value: unknown): Partial<BriefDocument> {
  const overrides: Partial<BriefDocument> = {}
  if (!isRecord(value)) return overrides
  for (const field of BRIEF_FIELDS) {
    const raw = value[field]
    if (typeof raw === 'string') overrides[field] = raw
  }
  return overrides
}

/** True ONLY when the user explicitly opted into local persistence. */
export function isPersistEnabled(): boolean {
  const storage = getStorage()
  if (storage === null) return false
  try {
    return storage.getItem(PERSIST_FLAG_KEY) === 'true'
  } catch {
    return false
  }
}

/**
 * Stores the opt-in flag, or removes the flag AND the saved draft when
 * turning persistence off.
 */
export function setPersistFlag(enabled: boolean): void {
  const storage = getStorage()
  if (storage === null) return
  try {
    if (enabled) {
      storage.setItem(PERSIST_FLAG_KEY, 'true')
      return
    }
    storage.removeItem(PERSIST_FLAG_KEY)
    storage.removeItem(DRAFT_STORAGE_KEY)
  } catch {
    // Storage unavailable (private mode, quota, disabled cookies): ignore.
  }
}

/**
 * Returns the saved draft only when persistence is enabled and the stored
 * value is present and structurally valid. Never writes to storage.
 */
export function loadSavedDraft(): SavedDraft | null {
  if (!isPersistEnabled()) return null
  const storage = getStorage()
  if (storage === null) return null

  let raw: string | null
  try {
    raw = storage.getItem(DRAFT_STORAGE_KEY)
  } catch {
    return null
  }
  if (raw === null) return null

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isSavedDraft(parsed)) return null

  return {
    draftText: parsed.draftText,
    result: parsed.result,
    briefOverrides: toBriefOverrides(parsed.briefOverrides),
  }
}

/** Writes the draft ONLY while the persist flag is on. */
export function saveDraft(draft: SavedDraft): void {
  if (!isPersistEnabled()) return
  const storage = getStorage()
  if (storage === null) return
  try {
    storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft))
  } catch {
    // Quota exceeded or storage disabled: keep working in memory only.
  }
}

/** Removes the saved draft, leaving the opt-in flag intact. */
export function clearSavedDraft(): void {
  const storage = getStorage()
  if (storage === null) return
  try {
    storage.removeItem(DRAFT_STORAGE_KEY)
  } catch {
    // Storage unavailable: nothing to clear.
  }
}
