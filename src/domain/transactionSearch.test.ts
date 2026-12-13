import { describe, expect, it } from 'vitest'
import { buildCategory, buildTransaction } from '../testing/factories'
import { hasSearchCriteria, searchTransactions, type TransactionSearchCriteria } from './transactionSearch'

const EMPTY_SEARCH_CRITERIA: TransactionSearchCriteria = { text: '', minAmount: null, maxAmount: null, fromDate: '', toDate: '' }

const food = buildCategory({ name: 'Lebensmittel' })
const leisure = buildCategory({ name: 'Freizeit' })
const rewe = buildTransaction({ note: 'REWE Markt', categoryId: food.id, amount: 45.5, date: '2026-11-03' })
const cinema = buildTransaction({ note: 'Kino mit Lea', categoryId: leisure.id, amount: 12, date: '2026-12-01' })
const groceries = buildTransaction({ note: '', categoryId: food.id, amount: 8, date: '2026-12-10' })
const transactions = [rewe, cinema, groceries]

const search = (criteria: Partial<TransactionSearchCriteria>) =>
  searchTransactions(transactions, [food, leisure], { ...EMPTY_SEARCH_CRITERIA, ...criteria })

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
})

describe('hasSearchCriteria', () => {
  it('erkennt leere Suche, auch bei reinen Leerzeichen', () => {
    expect(hasSearchCriteria({ ...EMPTY_SEARCH_CRITERIA, text: '   ' })).toBe(false)
    expect(hasSearchCriteria({ ...EMPTY_SEARCH_CRITERIA, minAmount: 0 })).toBe(true)
  })
})
