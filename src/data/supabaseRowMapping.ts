import type { Category, EntityName, Transaction } from '../domain/types'

/** Spaltennamen der Datenbank (snake_case) */
export interface CategoryRow {
  id: string
  name: string
  icon: string
  color: string
  kind: Category['kind']
  budget: number | string | null
  sort: number
  updated_at: string
}

export interface TransactionRow {
  id: string
  kind: Transaction['kind']
  amount: number | string
  category_id: string | null
  date: string
  note: string | null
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
  sort: category.sortOrder,
  updated_at: category.updatedAt,
})

export const transactionFromRow = (row: TransactionRow): Transaction => ({
  id: row.id,
  kind: row.kind,
  amount: Number(row.amount),
  categoryId: row.category_id,
  date: row.date,
  note: row.note ?? '',
  updatedAt: row.updated_at,
})

export const transactionToRow = (transaction: Transaction): TransactionRow => ({
  id: transaction.id,
  kind: transaction.kind,
  amount: transaction.amount,
  category_id: transaction.categoryId,
  date: transaction.date,
  note: transaction.note,
  updated_at: transaction.updatedAt,
})

export const TABLE_NAMES: Record<EntityName, string> = { categories: 'categories', transactions: 'transactions' }
