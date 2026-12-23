import { describe, expect, it } from 'vitest'
import { buildCategory, buildSavingsGoal, buildTransaction } from '../testing/factories'
import { applyChange, enqueueChange, isOutdated, type EntityChange } from './entityChange'

describe('applyChange', () => {
  it('fügt neue Datensätze hinzu und ersetzt vorhandene', () => {
    const transaction = buildTransaction({ amount: 10 })
    const added = applyChange(
      { categories: [], transactions: [], savingsGoals: [], userSettings: [] },
      { type: 'upsert', entity: 'transactions', record: transaction },
    )
    const updated = applyChange(added, { type: 'upsert', entity: 'transactions', record: { ...transaction, amount: 20 } })
    expect(updated.transactions).toEqual([{ ...transaction, amount: 20 }])
  })

  it('entfernt beim Löschen einer Kategorie die Zuordnung, aber nicht die Einträge', () => {
    const category = buildCategory()
    const transaction = buildTransaction({ categoryId: category.id })
    const result = applyChange(
      { categories: [category], transactions: [transaction], savingsGoals: [], userSettings: [] },
      { type: 'delete', entity: 'categories', id: category.id },
    )
    expect(result).toEqual({ categories: [], transactions: [{ ...transaction, categoryId: null }], savingsGoals: [], userSettings: [] })
  })

  it('löst beim Löschen eines Sparziels die Verknüpfung, die gebuchten Einträge bleiben', () => {
    const savingsGoal = buildSavingsGoal()
    const deposit = buildTransaction({ savingsGoalId: savingsGoal.id })
    const result = applyChange(
      { categories: [], transactions: [deposit], savingsGoals: [savingsGoal], userSettings: [] },
      { type: 'delete', entity: 'savingsGoals', id: savingsGoal.id },
    )
    expect(result).toEqual({ categories: [], transactions: [{ ...deposit, savingsGoalId: null }], savingsGoals: [], userSettings: [] })
  })

  it('legt Sparziele an und löscht sie wieder', () => {
    const savingsGoal = buildSavingsGoal()
    const empty = { categories: [], transactions: [], savingsGoals: [], userSettings: [] }
    const added = applyChange(empty, { type: 'upsert', entity: 'savingsGoals', record: savingsGoal })
    expect(added.savingsGoals).toEqual([savingsGoal])
    expect(applyChange(added, { type: 'delete', entity: 'savingsGoals', id: savingsGoal.id })).toEqual(empty)
  })
})

describe('enqueueChange', () => {
  it('ersetzt ältere Änderungen am selben Datensatz', () => {
    const transaction = buildTransaction()
    const upsert: EntityChange = { type: 'upsert', entity: 'transactions', record: transaction }
    const remove: EntityChange = { type: 'delete', entity: 'transactions', id: transaction.id }
    expect(enqueueChange([upsert], remove)).toEqual([remove])
  })
})

describe('isOutdated', () => {
  it('erkennt Server-Änderungen, die älter als der lokale Stand sind', () => {
    const local = buildTransaction({ updatedAt: '2026-12-02T00:00:00Z' })
    const data = { categories: [], transactions: [local], savingsGoals: [], userSettings: [] }
    const older: EntityChange = { type: 'upsert', entity: 'transactions', record: { ...local, updatedAt: '2026-12-01T00:00:00Z' } }
    const newer: EntityChange = { type: 'upsert', entity: 'transactions', record: { ...local, updatedAt: '2026-12-03T00:00:00Z' } }
    expect(isOutdated(older, data)).toBe(true)
    expect(isOutdated(newer, data)).toBe(false)
  })
})
