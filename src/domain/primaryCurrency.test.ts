import { describe, expect, it } from 'vitest'
import { buildCategory, buildSavingsGoal, buildTransaction, buildUserSettings, TEST_RATES } from '../testing/factories'
import { convertToPrimaryCurrency } from './primaryCurrency'
import type { FinanceData } from './types'

const TODAY = '2026-12-02'
const inDollars = (data: Partial<FinanceData>): FinanceData => ({
  categories: [],
  transactions: [],
  savingsGoals: [],
  userSettings: [buildUserSettings({ primaryCurrency: 'USD' })],
  ...data,
})

describe('convertToPrimaryCurrency', () => {
  it('lässt Daten ohne Einstellung in Euro und unverändert', () => {
    const transaction = buildTransaction()
    expect(convertToPrimaryCurrency(inDollars({ userSettings: [], transactions: [transaction] }), TODAY, TEST_RATES).transactions).toEqual([
      transaction,
    ])
  })

  it('rechnet Einträge mit dem Kurs ihres Tages um und merkt sich den eingegebenen Betrag', () => {
    const transaction = buildTransaction({ amount: 40, date: '2026-12-01' })
    const [converted] = convertToPrimaryCurrency(inDollars({ transactions: [transaction] }), TODAY, TEST_RATES).transactions
    expect(converted).toMatchObject({ amount: 48, currency: 'USD', original: { amount: 40, currency: 'EUR' } })
  })

  it('zeigt einen Dollar-Eintrag nach dem Wechsel zu Dollar genau wie eingegeben', () => {
    const transaction = buildTransaction({ amount: 41.5, original: { amount: 50, currency: 'USD' } })
    const [converted] = convertToPrimaryCurrency(inDollars({ transactions: [transaction] }), TODAY, TEST_RATES).transactions
    expect(converted).toMatchObject({ amount: 50, currency: 'USD', original: null })
  })

  it('rechnet andere Fremdwährungen vom Original um, nicht vom schon umgerechneten Betrag', () => {
    const transaction = buildTransaction({ amount: 99, date: TODAY, original: { amount: 32, currency: 'GBP' } })
    const [converted] = convertToPrimaryCurrency(inDollars({ transactions: [transaction] }), TODAY, TEST_RATES).transactions
    expect(converted).toMatchObject({ amount: 50, original: { amount: 32, currency: 'GBP' } })
  })

  it('rechnet Budgets und Sparziele mit dem heutigen Kurs um', () => {
    const data = inDollars({
      categories: [buildCategory({ monthlyBudget: 400 }), buildCategory()],
      savingsGoals: [buildSavingsGoal({ targetAmount: 1000, savedAmount: 100 })],
    })
    const converted = convertToPrimaryCurrency(data, TODAY, TEST_RATES)
    expect(converted.categories.map((category) => category.monthlyBudget)).toEqual([500, null])
    expect(converted.savingsGoals[0]).toMatchObject({ targetAmount: 1250, savedAmount: 125, currency: 'USD' })
  })
})
