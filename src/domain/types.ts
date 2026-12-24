import type { Currency, Money } from './currency'

export type EntryKind = 'expense' | 'income'

export interface Category {
  id: string
  name: string
  icon: string
  color: string
  kind: EntryKind
  /** Monatsbudget in `budgetCurrency`, nur für Ausgaben-Kategorien */
  monthlyBudget: number | null
  budgetCurrency: Currency
  sortOrder: number
  updatedAt: string
}

export interface Transaction {
  id: string
  kind: EntryKind
  /** Betrag in `currency`, der Primärwährung beim Speichern */
  amount: number
  currency: Currency
  /** Eingegebener Betrag, wenn er in einer anderen Währung war, sonst null */
  original: Money | null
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
  /** Zielbetrag in `currency` */
  targetAmount: number
  /** Schon vor dem ersten gebuchten Betrag gespart, in `currency`. Gebuchte Beträge sind Einträge mit savingsGoalId. */
  savedAmount: number
  currency: Currency
  /** ISO-Datum, bis wann das Ziel erreicht sein soll */
  targetDate: string | null
  updatedAt: string
}

/** Einstellungen, die auf allen Geräten gleich sind. Je Konto gibt es höchstens einen Datensatz. */
export interface UserSettings {
  id: typeof USER_SETTINGS_ID
  primaryCurrency: Currency
  updatedAt: string
}

export const USER_SETTINGS_ID = 'user-settings'

export interface FinanceData {
  categories: Category[]
  transactions: Transaction[]
  savingsGoals: SavingsGoal[]
  userSettings: UserSettings[]
}

export type EntityName = keyof FinanceData
