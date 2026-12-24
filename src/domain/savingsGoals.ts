import { resolveCategoryIcon } from './categoryIcons'
import { countMonthsBetween } from './date'
import type { Category, EntryKind, SavingsGoal, Transaction } from './types'

/** Auswahl an Symbolen für Sparziele, dieselben Zeichnungen wie bei den Kategorien */
export const SAVINGS_GOAL_ICONS = [
  'target',
  'beach',
  'plane',
  'car',
  'home',
  'laptop',
  'phone',
  'gift',
  'ring',
  'graduation',
  'swim-ring',
  'piggy-bank',
]

/** Früher gespeicherte Emojis als Symbol. 📱 war bei Sparzielen ein Handy, bei Kategorien ein Abo. */
export const resolveSavingsGoalIcon = (icon: string): string => (icon === '📱' ? 'phone' : resolveCategoryIcon(icon))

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
export const isSameName = (a: string, b: string) => normalizeName(a) === normalizeName(b)

/** Vorhandene Kategorie gleicher Art und gleichen Namens, z. B. wenn der Nutzer „Sparen“ schon selbst angelegt hat */
export const findCategoryByName = (categories: Category[], { name, kind }: { name: string; kind: EntryKind }) =>
  categories.find((category) => category.kind === kind && isSameName(category.name, name))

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

/** Ein- und Auszahlungen eines Ziels, neueste zuerst */
export const findSavingsGoalBookings = (transactions: Transaction[], savingsGoalId: string): Transaction[] =>
  transactions
    .filter((transaction) => transaction.savingsGoalId === savingsGoalId)
    .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt))

export interface SavingsGoalProgress {
  /** Mindestens 0, über 1 wenn mehr gespart als geplant */
  ratio: number
  /** Was noch fehlt, nie negativ */
  remaining: number
  isReached: boolean
}

export function calculateSavingsGoalProgress(targetAmount: number, savedAmount: number): SavingsGoalProgress {
  return {
    ratio: targetAmount ? Math.max(0, savedAmount / targetAmount) : 0,
    remaining: Math.max(0, Math.round((targetAmount - savedAmount) * 100) / 100),
    isReached: savedAmount >= targetAmount,
  }
}

/** `monthlyAmount` in ganzen Einheiten aufgerundet, null wenn das Zieldatum schon vorbei ist */
export interface SavingsPlan {
  monthlyAmount: number | null
}

/** Was ab jetzt im Monat nötig ist, um das Ziel rechtzeitig zu erreichen. null ohne Zieldatum oder wenn nichts mehr fehlt. */
export function calculateSavingsPlan(remaining: number, targetDate: string | null, today: string): SavingsPlan | null {
  if (!targetDate || remaining <= 0) return null
  if (targetDate < today) return { monthlyAmount: null }
  // Der laufende Monat zählt nur, wenn sonst keiner bleibt, sonst wäre die Rate am Monatsende zu knapp
  const months = Math.max(1, countMonthsBetween(today.slice(0, 7), targetDate.slice(0, 7)))
  return { monthlyAmount: Math.ceil(remaining / months) }
}

/** Erst offene Ziele nach Zieldatum, dann erreichte. Der Name entscheidet zuletzt, damit die Reihenfolge überall gleich ist. */
export function sortSavingsGoals(savingsGoals: SavingsGoal[], savedAmounts: Map<string, number>): SavingsGoal[] {
  const isReached = ({ id, targetAmount, savedAmount }: SavingsGoal) => (savedAmounts.get(id) ?? savedAmount) >= targetAmount
  const NO_DATE = '9999'
  return [...savingsGoals].sort(
    (a, b) =>
      Number(isReached(a)) - Number(isReached(b)) ||
      (a.targetDate ?? NO_DATE).localeCompare(b.targetDate ?? NO_DATE) ||
      a.name.localeCompare(b.name, 'de'),
  )
}

/** Zwei Ziele mit gleichem Namen könnte man in Einträgen nicht unterscheiden */
export const isSavingsGoalNameTaken = (savingsGoals: SavingsGoal[], name: string, ownId?: string) =>
  savingsGoals.some((savingsGoal) => savingsGoal.id !== ownId && isSameName(savingsGoal.name, name))
