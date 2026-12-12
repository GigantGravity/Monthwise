import { describe, expect, it } from 'vitest'
import { buildCategory, buildTransaction } from '../testing/factories'
import { createCategorySuggester } from './categorySuggestion'

const groceries = buildCategory({ name: 'Lebensmittel' })
const shopping = buildCategory({ name: 'Shopping' })
const other = buildCategory({ name: 'Sonstiges' })
const salary = buildCategory({ name: 'Gehalt', kind: 'income' })
const otherIncome = buildCategory({ name: 'Sonstige Einnahmen', kind: 'income' })
const categories = [groceries, shopping, other, salary, otherIncome]

describe('createCategorySuggester', () => {
  it('ordnet bekannte Händler per Stichwort zu', () => {
    const suggest = createCategorySuggester(categories, [])
    expect(suggest('expense', 'REWE Markt GmbH')).toBe(groceries.id)
    expect(suggest('expense', 'Zahlung', 'AMAZON EU S.A R.L.')).toBe(shopping.id)
    expect(suggest('income', 'Firma GmbH', 'Gehalt Dezember')).toBe(salary.id)
  })

  it('lernt aus bisherigen Zuordnungen und hat damit Vorrang vor Stichwörtern', () => {
    const earlier = buildTransaction({ note: 'Rewe Markt GmbH', categoryId: shopping.id })
    const suggest = createCategorySuggester(categories, [earlier])
    expect(suggest('expense', 'REWE  Markt GmbH')).toBe(shopping.id)
  })

  it('erkennt denselben Händler trotz wechselnder Nummern und Zusätze, auch bei eigenen Kategorien', () => {
    const games = buildCategory({ name: 'Games' })
    const earlier = buildTransaction({ note: 'Steam', categoryId: games.id })
    const suggest = createCategorySuggester([...categories, games], [earlier])
    expect(suggest('expense', 'STEAM PURCHASE 4711')).toBe(games.id)
  })

  it('nutzt "Sonstiges" bzw. "Sonstige Einnahmen", wenn nichts passt', () => {
    const suggest = createCategorySuggester(categories, [])
    expect(suggest('expense', 'Unbekannter Laden')).toBe(other.id)
    expect(suggest('income', 'Erstattung')).toBe(otherIncome.id)
  })

  it('liefert null, wenn es keine passende Kategorie gibt', () => {
    expect(createCategorySuggester([], [])('expense', 'Rewe')).toBeNull()
  })
})
