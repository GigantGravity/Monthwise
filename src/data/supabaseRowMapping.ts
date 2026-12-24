import type { Currency } from '../domain/currency'
import { USER_SETTINGS_ID, type Category, type EntityName, type SavingsGoal, type Transaction, type UserSettings } from '../domain/types'
import type { EntityChange } from './entityChange'

/** Spaltennamen der Datenbank (snake_case) */
export interface CategoryRow {
  id: string
  name: string
  icon: string
  color: string
  kind: Category['kind']
  budget: number | string | null
  budget_currency: Currency
  sort: number
  updated_at: string
}

export interface TransactionRow {
  id: string
  kind: Transaction['kind']
  amount: number | string
  currency: Currency
  original_amount: number | string | null
  original_currency: Currency | null
  category_id: string | null
  date: string
  note: string | null
  savings_goal_id: string | null
  updated_at: string
}

export interface SavingsGoalRow {
  id: string
  name: string
  icon: string
  target_amount: number | string
  saved_amount: number | string
  currency: Currency
  target_date: string | null
  updated_at: string
}

/** Schlüssel ist die user_id, die die Datenbank selbst setzt */
export interface UserSettingsRow {
  primary_currency: Currency
  updated_at: string
}

// Postgres liefert numeric-Spalten teils als Text, deshalb Number()
export const categoryFromRow = (row: CategoryRow): Category => ({
  id: row.id,
  name: row.name,
  icon: row.icon,
  color: row.color,
  kind: row.kind,
  monthlyBudget: row.budget === null ? null : Number(row.budget),
  budgetCurrency: row.budget_currency,
  sortOrder: Number(row.sort),
  updatedAt: row.updated_at,
})

export const categoryToRow = (category: Category): CategoryRow => ({
  id: category.id,
  name: category.name,
  icon: category.icon,
  color: category.color,
  kind: category.kind,
  budget: category.monthlyBudget,
  budget_currency: category.budgetCurrency,
  sort: category.sortOrder,
  updated_at: category.updatedAt,
})

export const transactionFromRow = (row: TransactionRow): Transaction => ({
  id: row.id,
  kind: row.kind,
  amount: Number(row.amount),
  currency: row.currency,
  original:
    row.original_amount === null || row.original_currency === null
      ? null
      : { amount: Number(row.original_amount), currency: row.original_currency },
  categoryId: row.category_id,
  date: row.date,
  note: row.note ?? '',
  savingsGoalId: row.savings_goal_id ?? null,
  updatedAt: row.updated_at,
})

export const transactionToRow = (transaction: Transaction): TransactionRow => ({
  id: transaction.id,
  kind: transaction.kind,
  amount: transaction.amount,
  currency: transaction.currency,
  original_amount: transaction.original?.amount ?? null,
  original_currency: transaction.original?.currency ?? null,
  category_id: transaction.categoryId,
  date: transaction.date,
  note: transaction.note,
  // Ältere zwischengespeicherte Einträge kennen das Feld noch nicht
  savings_goal_id: transaction.savingsGoalId ?? null,
  updated_at: transaction.updatedAt,
})

export const savingsGoalFromRow = (row: SavingsGoalRow): SavingsGoal => ({
  id: row.id,
  name: row.name,
  icon: row.icon,
  targetAmount: Number(row.target_amount),
  savedAmount: Number(row.saved_amount),
  currency: row.currency,
  targetDate: row.target_date ?? null,
  updatedAt: row.updated_at,
})

export const savingsGoalToRow = (savingsGoal: SavingsGoal): SavingsGoalRow => ({
  id: savingsGoal.id,
  name: savingsGoal.name,
  icon: savingsGoal.icon,
  target_amount: savingsGoal.targetAmount,
  saved_amount: savingsGoal.savedAmount,
  currency: savingsGoal.currency,
  target_date: savingsGoal.targetDate,
  updated_at: savingsGoal.updatedAt,
})

export const userSettingsFromRow = (row: UserSettingsRow): UserSettings => ({
  id: USER_SETTINGS_ID,
  primaryCurrency: row.primary_currency,
  updatedAt: row.updated_at,
})

export const userSettingsToRow = (userSettings: UserSettings): UserSettingsRow => ({
  primary_currency: userSettings.primaryCurrency,
  updated_at: userSettings.updatedAt,
})

/** Neue oder geänderte Zeile (z. B. aus Realtime) als Änderung am Datenbestand */
export function upsertChangeFromRow(entity: EntityName, row: unknown): EntityChange {
  switch (entity) {
    case 'categories':
      return { type: 'upsert', entity, record: categoryFromRow(row as CategoryRow) }
    case 'transactions':
      return { type: 'upsert', entity, record: transactionFromRow(row as TransactionRow) }
    case 'savingsGoals':
      return { type: 'upsert', entity, record: savingsGoalFromRow(row as SavingsGoalRow) }
    case 'userSettings':
      return { type: 'upsert', entity, record: userSettingsFromRow(row as UserSettingsRow) }
  }
}

export const TABLE_NAMES: Record<EntityName, string> = {
  categories: 'categories',
  transactions: 'transactions',
  savingsGoals: 'savings_goals',
  userSettings: 'user_settings',
}
