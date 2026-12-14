import type { MonthKey } from './date'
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

export function calculateTotals(transactions: Transaction[]): Totals {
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
