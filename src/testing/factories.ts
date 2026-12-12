import type { Category, Transaction } from '../domain/types'

let nextId = 1
const createId = () => `id-${nextId++}`

export function buildCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: createId(),
    name: 'Lebensmittel',
    icon: '🛒',
    color: '#22c55e',
    kind: 'expense',
    monthlyBudget: null,
    sortOrder: 0,
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

export function buildTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: createId(),
    kind: 'expense',
    amount: 10,
    categoryId: null,
    date: '2026-12-01',
    note: '',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  }
}
