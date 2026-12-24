import { DEFAULT_CURRENCY } from '../domain/currency'
import type { Category, FinanceData, SavingsGoal, Transaction } from '../domain/types'
import type { EntityChange } from './entityChange'

// Vor Einführung der Währungen gespeicherte Datensätze haben keine Währungsfelder: Ihre Beträge sind in Euro.
const completeCategory = (category: Category): Category => ({ ...category, budgetCurrency: category.budgetCurrency ?? DEFAULT_CURRENCY })
const completeTransaction = (transaction: Transaction): Transaction => ({
  ...transaction,
  currency: transaction.currency ?? DEFAULT_CURRENCY,
  original: transaction.original ?? null,
})
const completeSavingsGoal = (savingsGoal: SavingsGoal): SavingsGoal => ({
  ...savingsGoal,
  currency: savingsGoal.currency ?? DEFAULT_CURRENCY,
  targetDate: savingsGoal.targetDate ?? null, // kam später dazu
})

/** Ergänzt zwischengespeicherte Daten älterer App-Versionen */
export const completeCachedData = (data: FinanceData): FinanceData => ({
  ...data,
  categories: data.categories.map(completeCategory),
  transactions: data.transactions.map(completeTransaction),
  savingsGoals: data.savingsGoals.map(completeSavingsGoal),
})

/** Ergänzt noch nicht hochgeladene Änderungen älterer App-Versionen */
export function completeCachedChange(change: EntityChange): EntityChange {
  if (change.type === 'delete') return change
  switch (change.entity) {
    case 'categories':
      return { ...change, record: completeCategory(change.record) }
    case 'transactions':
      return { ...change, record: completeTransaction(change.record) }
    case 'savingsGoals':
      return { ...change, record: completeSavingsGoal(change.record) }
    case 'userSettings':
      return change
  }
}
