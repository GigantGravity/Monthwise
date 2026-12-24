import { describe, expect, it } from 'vitest'
import { buildCategory, buildSavingsGoal, buildTransaction } from '../testing/factories'
import {
  createSearchPeriods,
  findFrequentCategories,
  hasSearchCriteria,
  searchTransactions,
  takeNewestDays,
  type TransactionSearchCriteria,
} from './transactionSearch'

const EMPTY_SEARCH_CRITERIA: TransactionSearchCriteria = { text: '', minAmount: null, maxAmount: null, fromDate: '', toDate: '' }

const food = buildCategory({ name: 'Lebensmittel' })
const leisure = buildCategory({ name: 'Freizeit' })
const rewe = buildTransaction({ note: 'REWE Markt', categoryId: food.id, amount: 45.5, date: '2026-11-03' })
const cinema = buildTransaction({ note: 'Kino mit Lea', categoryId: leisure.id, amount: 12, date: '2026-12-01' })
const groceries = buildTransaction({ note: '', categoryId: food.id, amount: 8, date: '2026-12-10' })
const transactions = [rewe, cinema, groceries]

const search = (criteria: Partial<TransactionSearchCriteria>) =>
  searchTransactions({ transactions, categories: [food, leisure], savingsGoals: [] }, { ...EMPTY_SEARCH_CRITERIA, ...criteria }, 'de')

describe('searchTransactions', () => {
  it('findet Text in der Notiz unabhängig von Groß- und Kleinschreibung', () => {
    expect(search({ text: 'rewe' })).toEqual([rewe])
  })

  it('findet Einträge über den Namen ihrer Kategorie', () => {
    expect(search({ text: 'lebensmittel' })).toEqual([rewe, groceries])
  })

  it('verlangt, dass alle Suchwörter vorkommen', () => {
    expect(search({ text: 'kino lea' })).toEqual([cinema])
    expect(search({ text: 'kino rewe' })).toEqual([])
  })

  it('filtert nach Betragsspanne einschließlich der Grenzen', () => {
    expect(search({ minAmount: 12 })).toEqual([rewe, cinema])
    expect(search({ maxAmount: 12 })).toEqual([cinema, groceries])
    expect(search({ minAmount: 10, maxAmount: 20 })).toEqual([cinema])
  })

  it('filtert nach Zeitraum einschließlich der Grenzen', () => {
    expect(search({ fromDate: '2026-12-01' })).toEqual([cinema, groceries])
    expect(search({ toDate: '2026-12-01' })).toEqual([rewe, cinema])
  })

  it('kombiniert alle Filter', () => {
    expect(search({ text: 'lebensmittel', fromDate: '2026-12-01', maxAmount: 10 })).toEqual([groceries])
  })

  it.each(['cafe', 'Café', 'muller', 'mueller', 'MÜLLER', 'strasse'])('findet „Café Müller Straße“ mit „%s“', (text) => {
    const cafe = buildTransaction({ note: 'Café Müller Straße' })
    const criteria = { ...EMPTY_SEARCH_CRITERIA, text }
    expect(searchTransactions({ transactions: [cafe, rewe], categories: [], savingsGoals: [] }, criteria, 'de')).toEqual([cafe])
  })

  it('findet ausgeschriebene Umlaute auch mit Umlaut', () => {
    const mueller = buildTransaction({ note: 'Mueller' })
    const criteria = { ...EMPTY_SEARCH_CRITERIA, text: 'müller' }
    expect(searchTransactions({ transactions: [mueller], categories: [], savingsGoals: [] }, criteria, 'de')).toEqual([mueller])
  })

  it('findet Einträge über den Namen ihres Sparziels', () => {
    const goal = buildSavingsGoal({ name: 'Urlaub Japan' })
    const deposit = buildTransaction({ savingsGoalId: goal.id })
    const criteria = { ...EMPTY_SEARCH_CRITERIA, text: 'japan' }
    expect(searchTransactions({ transactions: [deposit, rewe], categories: [], savingsGoals: [goal] }, criteria, 'de')).toEqual([deposit])
  })

  it.each(['45,50', '45,5', '45', '45,50 €', '€45.50', 'rewe 45'])('findet den Betrag 45,50 mit „%s“', (text) => {
    expect(search({ text })).toEqual([rewe])
  })

  it('verwechselt ähnliche Beträge nicht', () => {
    expect(search({ text: '45,51' })).toEqual([])
    expect(search({ text: '4' })).toEqual([])
  })

  it('findet auch den eingegebenen Betrag in fremder Währung', () => {
    const concert = buildTransaction({ amount: 46.12, original: { amount: 54, currency: 'USD' } })
    const criteria = { ...EMPTY_SEARCH_CRITERIA, text: '$54' }
    expect(searchTransactions({ transactions: [concert, rewe], categories: [], savingsGoals: [] }, criteria, 'de')).toEqual([concert])
  })
})

describe('hasSearchCriteria', () => {
  it('erkennt leere Suche, auch bei reinen Leerzeichen', () => {
    expect(hasSearchCriteria({ ...EMPTY_SEARCH_CRITERIA, text: '   ' })).toBe(false)
    expect(hasSearchCriteria({ ...EMPTY_SEARCH_CRITERIA, minAmount: 0 })).toBe(true)
  })
})

describe('takeNewestDays', () => {
  it('nimmt die neuesten Einträge und teilt keinen Tag', () => {
    const sameDay = buildTransaction({ date: '2026-12-01' })
    expect(takeNewestDays([rewe, cinema, sameDay, groceries], 2)).toHaveLength(3)
    expect(takeNewestDays([rewe, cinema, sameDay, groceries], 2)).not.toContain(rewe)
    expect(takeNewestDays(transactions, 3)).toEqual(transactions)
  })
})

describe('findFrequentCategories', () => {
  it('sortiert nach Häufigkeit und lässt unbenutzte weg', () => {
    const unused = buildCategory({ name: 'Reisen' })
    expect(findFrequentCategories(transactions, [leisure, unused, food], 5)).toEqual([food, leisure])
    expect(findFrequentCategories(transactions, [leisure, unused, food], 1)).toEqual([food])
  })
})

describe('createSearchPeriods', () => {
  it('reicht jeweils vom ersten bis zum letzten Tag', () => {
    expect(createSearchPeriods(new Date(2028, 1, 10))).toEqual([
      { id: 'thisMonth', fromDate: '2028-02-01', toDate: '2028-02-29' },
      { id: 'thisYear', fromDate: '2028-01-01', toDate: '2028-12-31' },
      { id: 'lastYear', fromDate: '2027-01-01', toDate: '2027-12-31' },
    ])
  })
})
