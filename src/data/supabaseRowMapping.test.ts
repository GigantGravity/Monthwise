import { describe, expect, it } from 'vitest'
import { buildCategory, buildSavingsGoal, buildTransaction, buildUserSettings } from '../testing/factories'
import {
  categoryFromRow,
  categoryToRow,
  savingsGoalFromRow,
  savingsGoalToRow,
  transactionFromRow,
  transactionToRow,
  upsertChangeFromRow,
  userSettingsFromRow,
  userSettingsToRow,
} from './supabaseRowMapping'

describe('Supabase-Zeilen', () => {
  it('wandelt Kategorien verlustfrei hin und zurück', () => {
    const category = buildCategory({ monthlyBudget: 250 })
    expect(categoryFromRow(categoryToRow(category))).toEqual(category)
  })

  it('wandelt Einträge verlustfrei hin und zurück', () => {
    const transaction = buildTransaction({ categoryId: 'category-1', note: 'Rewe' })
    expect(transactionFromRow(transactionToRow(transaction))).toEqual(transaction)
  })

  it('wandelt Einträge in Fremdwährung verlustfrei hin und zurück', () => {
    const transaction = buildTransaction({ amount: 46.8, original: { amount: 50, currency: 'USD' } })
    expect(transactionFromRow(transactionToRow(transaction))).toEqual(transaction)
  })

  it('wandelt Einstellungen verlustfrei hin und zurück', () => {
    const userSettings = buildUserSettings({ primaryCurrency: 'CHF' })
    expect(userSettingsFromRow(userSettingsToRow(userSettings))).toEqual(userSettings)
  })

  it('wandelt Sparziele verlustfrei hin und zurück', () => {
    const savingsGoal = buildSavingsGoal({ savedAmount: 320.5, targetDate: '2027-07-01' })
    expect(savingsGoalFromRow(savingsGoalToRow(savingsGoal))).toEqual(savingsGoal)
  })

  it('macht aus einer Realtime-Zeile die passende Änderung', () => {
    const savingsGoal = buildSavingsGoal()
    const row = { ...savingsGoalToRow(savingsGoal), user_id: 'user-1', target_amount: '1500.00' }
    expect(upsertChangeFromRow('savingsGoals', row)).toEqual({ type: 'upsert', entity: 'savingsGoals', record: savingsGoal })
  })

  it('liest numeric-Spalten, die Postgres als Text liefert', () => {
    const row = { ...transactionToRow(buildTransaction()), amount: '12.34' }
    expect(transactionFromRow(row).amount).toBe(12.34)
  })
})
