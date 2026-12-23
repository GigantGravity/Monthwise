import type { Category, EntryKind, SavingsGoal, Transaction } from './types'

export const SAVINGS_GOAL_ICONS = ['🎯', '🏖️', '✈️', '🚗', '🏠', '💻', '📱', '🎁', '💍', '🎓', '🛟', '🐷']

export type SavingsBookingDirection = 'deposit' | 'withdrawal'

/**
 * Kategorien für gebuchte Beträge: Einzahlen ist eine Ausgabe (das Geld ist für den Monat weg),
 * Entnehmen eine Einnahme (es steht wieder zur Verfügung).
 */
export const SAVINGS_CATEGORY_TEMPLATES: Record<SavingsBookingDirection, Pick<Category, 'name' | 'icon' | 'color' | 'kind'>> = {
  deposit: { name: 'Sparen', icon: 'piggy-bank', color: '#c026d3', kind: 'expense' },
  withdrawal: { name: 'Aus Ersparnissen', icon: 'piggy-bank', color: '#c026d3', kind: 'income' },
}

const normalizeName = (name: string) => name.trim().toLocaleLowerCase('de-DE')

/** Vorhandene Kategorie gleicher Art und gleichen Namens, z. B. wenn der Nutzer „Sparen“ schon selbst angelegt hat */
export const findCategoryByName = (categories: Category[], { name, kind }: { name: string; kind: EntryKind }) =>
  categories.find((category) => category.kind === kind && normalizeName(category.name) === normalizeName(name))

/** Ohne Einzahlungen und Entnahmen fürs Sparen: Zurückgelegtes Geld ist weder ausgegeben noch neu eingenommen */
export function excludeSavings(transactions: Transaction[], categories: Category[]): Transaction[] {
  const savingsCategoryIds = Object.values(SAVINGS_CATEGORY_TEMPLATES).map((template) => findCategoryByName(categories, template)?.id)
  return transactions.filter(
    ({ savingsGoalId, categoryId }) => !savingsGoalId && !(categoryId !== null && savingsCategoryIds.includes(categoryId)),
  )
}

/** Gesparter Betrag je Ziel: Startbetrag plus Einzahlungen minus Entnahmen */
export function calculateSavedAmounts(savingsGoals: SavingsGoal[], transactions: Transaction[]): Map<string, number> {
  const savedAmounts = new Map(savingsGoals.map((savingsGoal) => [savingsGoal.id, savingsGoal.savedAmount]))
  for (const transaction of transactions) {
    const current = transaction.savingsGoalId ? savedAmounts.get(transaction.savingsGoalId) : undefined
    if (current === undefined) continue
    const signedAmount = transaction.kind === 'expense' ? transaction.amount : -transaction.amount
    savedAmounts.set(transaction.savingsGoalId!, Math.round((current + signedAmount) * 100) / 100)
  }
  return savedAmounts
}

export interface SavingsGoalProgress {
  /** 0..1, über 1 wenn mehr gespart als geplant */
  ratio: number
  /** Was noch fehlt, nie negativ */
  remaining: number
  isReached: boolean
}

export function calculateSavingsGoalProgress(targetAmount: number, savedAmount: number): SavingsGoalProgress {
  return {
    ratio: targetAmount ? savedAmount / targetAmount : 0,
    remaining: Math.max(0, targetAmount - savedAmount),
    isReached: savedAmount >= targetAmount,
  }
}

/** Alphabetisch, damit die Reihenfolge auf allen Geräten gleich ist */
export const sortSavingsGoals = (savingsGoals: SavingsGoal[]) => [...savingsGoals].sort((a, b) => a.name.localeCompare(b.name, 'de'))
