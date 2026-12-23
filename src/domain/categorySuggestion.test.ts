import { describe, expect, it } from 'vitest'
import { buildCategory, buildTransaction } from '../testing/factories'
import { createCategorySuggester } from './categorySuggestion'
import { createDefaultCategories } from './defaultCategories'

const groceries = buildCategory({ name: 'Lebensmittel' })
const shopping = buildCategory({ name: 'Shopping' })
const other = buildCategory({ name: 'Sonstiges' })
const salary = buildCategory({ name: 'Gehalt', kind: 'income' })
const otherIncome = buildCategory({ name: 'Sonstige Einnahmen', kind: 'income' })
const categories = [groceries, shopping, other, salary, otherIncome]

describe('createCategorySuggester', () => {
  it('ordnet bekannte Händler per Stichwort zu', () => {
    const suggest = createCategorySuggester(categories, [])
    expect(suggest('expense', 'REWE Markt GmbH').categoryId).toBe(groceries.id)
    expect(suggest('expense', 'Zahlung', 'AMAZON EU S.A R.L.').categoryId).toBe(shopping.id)
    expect(suggest('income', 'Firma GmbH', 'Gehalt Dezember').categoryId).toBe(salary.id)
  })

  it.each([
    ['TESCO STORES 1234', 'Lebensmittel'],
    ['WAL-MART / WALMART SUPERCENTER', 'Lebensmittel'],
    ['Coop-4711 Bern', 'Lebensmittel'],
    ['UBER EATS LONDON', 'Restaurant & Café'],
    ['TFL TRAVEL CH', 'Mobilität'],
    ['SBB Mobile', 'Mobilität'],
    ['VERIZON WIRELESS', 'Abos & Verträge'],
    ['TARGET 00012', 'Shopping'],
    ['CVS/PHARMACY', 'Gesundheit'],
    ['Helsana Zusatz', 'Versicherungen'],
    ['Cooper Consulting', 'Sonstiges'],
    ['Parent Council', 'Sonstiges'],
  ])('ordnet %s der Kategorie %s zu', (note, categoryName) => {
    const defaults = createDefaultCategories().map((category, index) => buildCategory({ ...category, id: String(index) }))
    const suggestedId = createCategorySuggester(defaults, [])('expense', note).categoryId
    expect(defaults.find((category) => category.id === suggestedId)?.name).toBe(categoryName)
  })

  it('lernt aus bisherigen Zuordnungen und hat damit Vorrang vor Stichwörtern', () => {
    const earlier = buildTransaction({ note: 'Rewe Markt GmbH', categoryId: shopping.id })
    const suggest = createCategorySuggester(categories, [earlier])
    expect(suggest('expense', 'REWE  Markt GmbH').categoryId).toBe(shopping.id)
  })

  it('erkennt denselben Händler trotz wechselnder Nummern und Zusätze, auch bei eigenen Kategorien', () => {
    const games = buildCategory({ name: 'Games' })
    const earlier = buildTransaction({ note: 'Steam', categoryId: games.id })
    const suggest = createCategorySuggester([...categories, games], [earlier])
    expect(suggest('expense', 'STEAM PURCHASE 4711').categoryId).toBe(games.id)
  })

  it('nutzt "Sonstiges" bzw. "Sonstige Einnahmen", wenn nichts passt', () => {
    const suggest = createCategorySuggester(categories, [])
    expect(suggest('expense', 'Unbekannter Laden').categoryId).toBe(other.id)
    expect(suggest('income', 'Erstattung').categoryId).toBe(otherIncome.id)
  })

  it('unterscheidet erkannte Händler vom Platzhalter, auch wenn man „Sonstiges“ selbst gewählt hat', () => {
    const suggest = createCategorySuggester(categories, [buildTransaction({ note: 'Kiosk', categoryId: other.id })])
    expect(suggest('expense', 'Rewe').isCertain).toBe(true)
    expect(suggest('expense', 'Kiosk')).toEqual({ categoryId: other.id, isCertain: true })
    expect(suggest('expense', 'Unbekannter Laden').isCertain).toBe(false)
  })

  it('liefert null, wenn es keine passende Kategorie gibt', () => {
    expect(createCategorySuggester([], [])('expense', 'Rewe').categoryId).toBeNull()
  })
})
