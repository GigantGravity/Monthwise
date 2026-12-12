import { describe, expect, it } from 'vitest'
import { buildCategory, buildTransaction } from '../testing/factories'
import { categoryFromRow, categoryToRow, transactionFromRow, transactionToRow } from './supabaseRowMapping'

describe('Supabase-Zeilen', () => {
  it('wandelt Kategorien verlustfrei hin und zurück', () => {
    const category = buildCategory({ monthlyBudget: 250 })
    expect(categoryFromRow(categoryToRow(category))).toEqual(category)
  })

  it('wandelt Einträge verlustfrei hin und zurück', () => {
    const transaction = buildTransaction({ categoryId: 'category-1', note: 'Rewe' })
    expect(transactionFromRow(transactionToRow(transaction))).toEqual(transaction)
  })

  it('liest numeric-Spalten, die Postgres als Text liefert', () => {
    const row = { ...transactionToRow(buildTransaction()), amount: '12.34' }
    expect(transactionFromRow(row).amount).toBe(12.34)
  })
})
