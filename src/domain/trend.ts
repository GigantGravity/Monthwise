import type { MonthKey } from './date'
import { calculateTotals, filterByMonth, summarizeByCategory, type Totals } from './statistics'
import type { Transaction } from './types'

export interface MonthTrend extends Totals {
  month: MonthKey
  /** Ausgaben je Kategorie-Schlüssel */
  expenseByCategory: Map<string, number>
}

export const buildMonthTrends = (transactions: Transaction[], months: MonthKey[]): MonthTrend[] =>
  months.map((month) => {
    const monthTransactions = filterByMonth(transactions, month)
    const summaries = summarizeByCategory(monthTransactions, [])
    return {
      month,
      ...calculateTotals(monthTransactions),
      expenseByCategory: new Map(summaries.map(({ id, total }) => [id, total])),
    }
  })

/** Der angefangene Monat würde jeden Durchschnitt verfälschen, Monate ohne Einträge ebenso */
export const findCompletedMonths = (trends: MonthTrend[], currentMonth: MonthKey) =>
  trends.filter(({ month, expense, income }) => month < currentMonth && (expense > 0 || income > 0))

/** null, wenn es noch keine Werte gibt */
export const calculateAverage = (values: number[]) =>
  values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : null

const ROUND_FACTORS = [1, 2, 3, 4, 5, 6, 8, 10]

/** Runder Höchstwert für die Achse, sodass auch die Hälfte davon eine glatte Zahl ist */
export function calculateAxisMax(highestValue: number): number {
  const magnitude = Math.max(10, 10 ** Math.floor(Math.log10(Math.max(1, highestValue))))
  return ROUND_FACTORS.map((factor) => factor * magnitude).find((candidate) => candidate >= highestValue)!
}
