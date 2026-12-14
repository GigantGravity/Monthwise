export type EntryKind = 'expense' | 'income'

export interface Category {
  id: string
  name: string
  icon: string
  color: string
  kind: EntryKind
  /** Monatsbudget in Euro, nur für Ausgaben-Kategorien */
  monthlyBudget: number | null
  sortOrder: number
  updatedAt: string
}

export interface Transaction {
  id: string
  kind: EntryKind
  amount: number
  categoryId: string | null
  /** ISO-Datum YYYY-MM-DD */
  date: string
  note: string
  /** Ein- oder Auszahlung für dieses Sparziel, sonst null */
  savingsGoalId: string | null
  updatedAt: string
}

export interface SavingsGoal {
  id: string
  name: string
  icon: string
  /** Zielbetrag in Euro */
  targetAmount: number
  /** Schon vor dem ersten gebuchten Betrag gespart, in Euro. Gebuchte Beträge sind Einträge mit savingsGoalId. */
  savedAmount: number
  updatedAt: string
}

export interface FinanceData {
  categories: Category[]
  transactions: Transaction[]
  savingsGoals: SavingsGoal[]
}

export type EntityName = keyof FinanceData
