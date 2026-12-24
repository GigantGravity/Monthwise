import { describe, expect, it } from 'vitest'
import type { FinanceData } from '../domain/types'
import { buildCategory, buildSavingsGoal, buildTransaction, buildUserSettings } from '../testing/factories'
import { createBackup, parseBackup, planRestore } from './backup'
import { applyChange } from './entityChange'

const EMPTY: FinanceData = { categories: [], transactions: [], savingsGoals: [], userSettings: [] }
const keepId = (id: string) => Promise.resolve(id)
const parseData = (data: object) => parseBackup(JSON.stringify(data))
// Echte UUIDs wie in der App, die Factories vergeben nur kurze IDs
const createUuid = (lastDigit: number) => `10000000-0000-4000-8000-00000000000${lastDigit}`
const category = buildCategory({ id: createUuid(1), name: 'Wohnen', icon: 'home', monthlyBudget: 900 })
const savingsGoal = buildSavingsGoal({ id: createUuid(2) })
const transaction = buildTransaction({ id: createUuid(3), categoryId: category.id, savingsGoalId: savingsGoal.id })
const data: FinanceData = {
  categories: [category],
  transactions: [transaction],
  savingsGoals: [savingsGoal],
  userSettings: [buildUserSettings({ primaryCurrency: 'USD' })],
}
const backup = createBackup(data)

async function restore(current: FinanceData, createId = keepId) {
  return (await planRestore(current, backup, createId)).reduce(applyChange, current)
}

describe('parseBackup', () => {
  it('liest eine eigene Sicherung vollständig', () => expect(parseData(backup)).toEqual(backup))

  it('ergänzt Felder, die ältere Sicherungen noch nicht hatten', () => {
    const old = {
      categories: [{ ...category, icon: '🏠', budgetCurrency: undefined }],
      transactions: [{ ...transaction, currency: undefined, original: undefined }],
      savingsGoals: [{ ...savingsGoal, icon: '📱', currency: undefined, targetDate: undefined }],
    }
    expect(parseData(old)).toEqual({ ...backup, primaryCurrency: 'EUR', savingsGoals: [{ ...savingsGoal, icon: 'phone' }] })
  })

  it('lehnt fremde und beschädigte Dateien ab', () => {
    expect(parseBackup('kein JSON')).toBeNull()
    for (const content of [null, [], {}, { categories: [], transactions: [null] }, { ...backup, primaryCurrency: 'XYZ' }]) {
      expect(parseBackup(JSON.stringify(content))).toBeNull()
    }
  })

  it.each([
    ['ungültiges Datum', { transactions: [{ ...transaction, date: '2026-02-30' }] }],
    ['Text statt Betrag', { transactions: [{ ...transaction, amount: '10' }] }],
    ['negativer Betrag', { transactions: [{ ...transaction, amount: -1 }] }],
    ['fremde ID', { transactions: [{ ...transaction, id: '1' }] }],
    ['Farbe mit Adresse', { categories: [{ ...category, color: 'url(https://example.com)' }] }],
    ['Sparziel ohne Zielbetrag', { savingsGoals: [{ ...savingsGoal, targetAmount: 0 }] }],
  ])('lehnt eine Datei ab: %s', (_label, changes) => expect(parseData({ ...backup, ...changes })).toBeNull())

  it('ersetzt unbekannte Symbole', () => {
    const parsed = parseData({ ...backup, categories: [{ ...category, icon: 'constructor' }] })
    expect(parsed?.categories[0].icon).toBe('box')
  })
})

describe('planRestore', () => {
  it('stellt auf einem leeren Gerät alles samt Währung wieder her', async () =>
    expect(await restore(EMPTY)).toMatchObject({
      categories: [{ id: category.id }],
      transactions: [{ id: transaction.id, categoryId: category.id, savingsGoalId: savingsGoal.id }],
      savingsGoals: [{ id: savingsGoal.id }],
      userSettings: [{ primaryCurrency: 'USD' }],
    }))

  it('ändert Vorhandenes nicht und ergänzt nur, was fehlt', async () => {
    const edited = { ...transaction, amount: 99 }
    expect(await planRestore({ ...data, transactions: [edited] }, backup, keepId)).toEqual([])
    expect(await planRestore({ ...data, transactions: [] }, backup, keepId)).toHaveLength(1)
  })

  it('ordnet Einträge gleichnamigen Kategorien und Sparzielen zu', async () => {
    const current = {
      ...EMPTY,
      categories: [buildCategory({ name: 'Wohnen' })],
      savingsGoals: [buildSavingsGoal({ name: 'urlaub' })],
    }
    const restored = await restore(current)
    expect(restored.categories).toEqual(current.categories)
    expect(restored.transactions).toMatchObject([{ categoryId: current.categories[0].id, savingsGoalId: current.savingsGoals[0].id }])
    expect(restored.userSettings).toEqual([]) // es gibt schon Daten, die Währung bleibt
  })

  it('verdoppelt mit neuen IDs nichts, wenn man zweimal wiederherstellt', async () => {
    const createId = (id: string) => Promise.resolve(id.replace(/^.{8}/, '00000000'))
    const restored = await restore(EMPTY, createId)
    expect(restored.transactions[0]).toMatchObject({ categoryId: restored.categories[0].id, savingsGoalId: restored.savingsGoals[0].id })
    expect(await planRestore(restored, backup, createId)).toEqual([])
  })

  it('löst Verweise auf Kategorien, die in der Sicherung fehlen', async () => {
    const changes = await planRestore(EMPTY, { ...backup, categories: [] }, keepId)
    expect(changes.at(-1)).toMatchObject({ record: { categoryId: null } })
  })
})
