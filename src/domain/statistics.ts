import { shiftMonth, toISODate, toMonthKey, type MonthKey } from './date'
import type { Category, EntryKind, Transaction } from './types'

export const UNCATEGORIZED_ID = 'uncategorized'

export interface Totals {
  expense: number
  income: number
  balance: number
}

export interface CategorySummary {
  id: string
  category: Category | null
  total: number
  count: number
  /** Anteil an allen Einträgen dieser Art, 0..1 */
  share: number
}

export const filterByMonth = (transactions: Transaction[], month: MonthKey) =>
  transactions.filter((transaction) => transaction.date.startsWith(month))

export function calculateTotals(transactions: Array<Pick<Transaction, 'kind' | 'amount'>>): Totals {
  let expense = 0
  let income = 0
  for (const transaction of transactions) {
    if (transaction.kind === 'expense') expense += transaction.amount
    else income += transaction.amount
  }
  return { expense, income, balance: income - expense }
}

/** Relative Veränderung von `previous` zu `current`, null wenn es keinen Vergleichswert gibt */
export const calculateChangeRatio = (current: number, previous: number) => (previous ? (current - previous) / previous : null)

/** Ab dieser Veränderung (10 = 1000 % mehr) sagt eine Prozentzahl nichts mehr aus, z. B. nach einem fast leeren Monat */
const MUCH_MORE_RATIO = 10

export interface MonthComparison {
  previousMonth: MonthKey
  /** Veränderung der Ausgaben, 0.5 = 50 % mehr */
  changeRatio: number
  /** Vormonat so klein, dass eine Prozentzahl nichts aussagt */
  isMuchMore: boolean
  /** Im laufenden Monat zählen beide Monate nur bis zu diesem Tag, sonst null */
  untilDay: number | null
}

/**
 * Vergleicht die Ausgaben mit dem Vormonat. Der laufende Monat wird nur bis heute verglichen, sonst sähe es bis kurz vor
 * Monatsende immer nach Sparen aus. null, wenn es nichts zu vergleichen gibt (z. B. bei künftigen Monaten).
 */
export function compareWithPreviousMonth(transactions: Transaction[], month: MonthKey, today: Date = new Date()): MonthComparison | null {
  const currentMonth = toMonthKey(today)
  if (month > currentMonth) return null
  const isLastDay = toMonthKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)) !== currentMonth
  const untilDay = month === currentMonth && !isLastDay ? today.getDate() : null
  const dayLimit = untilDay === null ? '31' : toISODate(today).slice(-2)
  const previousMonth = shiftMonth(month, -1)
  const calculateExpense = (comparedMonth: MonthKey) =>
    calculateTotals(filterByMonth(transactions, comparedMonth).filter((transaction) => transaction.date.slice(-2) <= dayLimit)).expense
  const changeRatio = calculateChangeRatio(calculateExpense(month), calculateExpense(previousMonth))
  return changeRatio === null ? null : { previousMonth, changeRatio, isMuchMore: changeRatio >= MUCH_MORE_RATIO, untilDay }
}

export const calculateSavingsRate = ({ income, expense }: Pick<Totals, 'income' | 'expense'>) =>
  income ? (income - expense) / income : null

export const getCategoryKey = (transaction: Transaction) => transaction.categoryId ?? UNCATEGORIZED_ID

export function summarizeByCategory(transactions: Transaction[], categories: Category[], kind: EntryKind = 'expense'): CategorySummary[] {
  const sums = new Map<string, { total: number; count: number }>()
  let overallTotal = 0
  for (const transaction of transactions) {
    if (transaction.kind !== kind) continue
    const key = getCategoryKey(transaction)
    const entry = sums.get(key) ?? { total: 0, count: 0 }
    entry.total += transaction.amount
    entry.count += 1
    sums.set(key, entry)
    overallTotal += transaction.amount
  }
  const categoriesById = new Map(categories.map((category) => [category.id, category]))
  return [...sums.entries()]
    .map(([id, { total, count }]) => ({
      id,
      category: categoriesById.get(id) ?? null,
      total,
      count,
      share: overallTotal ? total / overallTotal : 0,
    }))
    .sort((a, b) => b.total - a.total)
}

/** Gruppiert nach Tag, neueste Tage und innerhalb eines Tages zuletzt geänderte zuerst */
export function groupByDay(transactions: Transaction[]): Array<[string, Transaction[]]> {
  const sorted = [...transactions].sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt))
  const groups = new Map<string, Transaction[]>()
  for (const transaction of sorted) {
    groups.set(transaction.date, [...(groups.get(transaction.date) ?? []), transaction])
  }
  return [...groups.entries()]
}

/** Saldo eines Tages: Einnahmen positiv, Ausgaben negativ */
export const calculateNetAmount = (transactions: Transaction[]) => calculateTotals(transactions).balance

/** Ab diesem Anteil des Budgets wird gewarnt, damit man vor dem Überschreiten gegensteuern kann */
export const BUDGET_WARNING_RATIO = 0.8

export interface BudgetStatus {
  usedRatio: number
  remaining: number
  /** Budget fast aufgebraucht (ab 80 %), aber noch nicht überschritten */
  isWarning: boolean
  isExceeded: boolean
}

export function calculateBudgetStatus(spent: number, monthlyBudget: number | null): BudgetStatus | null {
  if (!monthlyBudget) return null
  const usedRatio = spent / monthlyBudget
  const isExceeded = spent > monthlyBudget
  return { usedRatio, remaining: monthlyBudget - spent, isWarning: !isExceeded && usedRatio >= BUDGET_WARNING_RATIO, isExceeded }
}

export interface BudgetAlert {
  summary: CategorySummary
  status: BudgetStatus
}

/** Kategorien, deren Budget fast aufgebraucht oder überschritten ist, die am stärksten ausgeschöpften zuerst */
export function findBudgetAlerts(summaries: CategorySummary[]): BudgetAlert[] {
  return summaries
    .flatMap((summary) => {
      const status = calculateBudgetStatus(summary.total, summary.category?.monthlyBudget ?? null)
      return status && (status.isWarning || status.isExceeded) ? [{ summary, status }] : []
    })
    .sort((a, b) => b.status.usedRatio - a.status.usedRatio)
}

/** So viele Kategorien stehen einzeln, der Rest wird zusammengefasst */
const MAIN_CATEGORY_COUNT = 5

interface CategorySplit {
  main: CategorySummary[]
  others: CategorySummary[]
}

/** Trennt die größten Kategorien von den kleinen. Kategorien aus `alwaysShownIds` bleiben immer einzeln. */
export function splitLargestCategories(summaries: CategorySummary[], alwaysShownIds: ReadonlySet<string> = new Set()): CategorySplit {
  const isMain = (summary: CategorySummary, index: number) => index < MAIN_CATEGORY_COUNT || alwaysShownIds.has(summary.id)
  const others = summaries.filter((summary, index) => !isMain(summary, index))
  // Eine einzelne Kategorie zusammenzufassen spart keinen Platz
  return others.length < 2 ? { main: summaries, others: [] } : { main: summaries.filter(isMain), others }
}

/** Für einen Monat: Kategorien mit Budget-Warnung bleiben immer sichtbar */
export const splitCategorySummaries = (summaries: CategorySummary[]) =>
  splitLargestCategories(summaries, new Set(findBudgetAlerts(summaries).map(({ summary }) => summary.id)))
