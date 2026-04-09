import type { SelectionDraft } from './types'
import { RENOVATION_SELECTION_DRAFT_KEY, SELECTION_TO_BUDGET_KEY } from './constants'

export function loadSelectionDraft(): SelectionDraft | null {
  const raw = localStorage.getItem(RENOVATION_SELECTION_DRAFT_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as SelectionDraft
  } catch {
    return null
  }
}

export function saveSelectionDraft(draft: SelectionDraft): void {
  localStorage.setItem(RENOVATION_SELECTION_DRAFT_KEY, JSON.stringify(draft))
}

export function clearSelectionDraft(): void {
  localStorage.removeItem(RENOVATION_SELECTION_DRAFT_KEY)
}

export function saveSelectionToBudgetPayload(payload: unknown): void {
  localStorage.setItem(SELECTION_TO_BUDGET_KEY, JSON.stringify(payload))
}

export function loadSelectionToBudgetPayload<T>(): T | null {
  const raw = localStorage.getItem(SELECTION_TO_BUDGET_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}
