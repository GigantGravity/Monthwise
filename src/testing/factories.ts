import type { ExchangeRates } from '../domain/exchangeRates'
import { USER_SETTINGS_ID, type Category, type SavingsGoal, type Transaction, type UserSettings } from '../domain/types'

/** Erfundene, glatte Kurse. Der 5. und 6. Dezember 2026 sind ein Wochenende. */
export const TEST_RATES: ExchangeRates = {
  dates: ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07'],
  USD: [1.2, 1.25, 1.25, 1.25, 1.6],
  GBP: [0.8, 0.8, 0.8, 0.8, 0.8],
  CHF: [0.9, 0.9, 0.9, 0.9, 0.9],
}

let nextId = 1
const createId = () => `id-${nextId++}`

export function buildCategory(overrides: Partial<Category> = {}): Category {
  return {
    id: createId(),
    name: 'Lebensmittel',
    icon: 'cart',
    color: '#22c55e',
    kind: 'expense',
    monthlyBudget: null,
    budgetCurrency: 'EUR',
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
    currency: 'EUR',
    original: null,
    categoryId: null,
    date: '2026-12-01',
    note: '',
    savingsGoalId: null,
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  }
}

export function buildSavingsGoal(overrides: Partial<SavingsGoal> = {}): SavingsGoal {
  return {
    id: createId(),
    name: 'Urlaub',
    icon: 'beach',
    targetAmount: 1500,
    savedAmount: 0,
    currency: 'EUR',
    targetDate: null,
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  }
}

export function buildUserSettings(overrides: Partial<UserSettings> = {}): UserSettings {
  return { id: USER_SETTINGS_ID, primaryCurrency: 'EUR', updatedAt: '2026-12-01T10:00:00.000Z', ...overrides }
}
