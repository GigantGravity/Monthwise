import { describe, expect, it } from 'vitest'
import { buildCategory, buildTransaction } from '../testing/factories'
import { createCategoryOverview } from './categoryOverview'

const housing = buildCategory({ name: 'Wohnen', sortOrder: 0 })
const groceries = buildCategory({ name: 'Lebensmittel', sortOrder: 1, monthlyBudget: 400 })
const restaurant = buildCategory({ name: 'Restaurant', sortOrder: 2, monthlyBudget: 100 })
const travel = buildCategory({ name: 'Reisen', sortOrder: 3 })
const salary = buildCategory({ name: 'Gehalt', kind: 'income' })
const categories = [travel, restaurant, groceries, housing, salary]

describe('createCategoryOverview', () => {
  it('stellt Kategorien mit Budget nach Auslastung voran, die übrigen nach Betrag', () => {
    const overview = createCategoryOverview(
      [
        buildTransaction({ categoryId: groceries.id, amount: 200 }),
        buildTransaction({ categoryId: restaurant.id, amount: 70 }),
        buildTransaction({ categoryId: restaurant.id, amount: 50 }),
        buildTransaction({ categoryId: travel.id, amount: 30 }),
      ],
      categories,
      'expense',
    )
    expect(overview.budgeted.map(({ category, total }) => [category.name, total])).toEqual([
      ['Restaurant', 120],
      ['Lebensmittel', 200],
    ])
    expect(overview.others.map(({ category, total }) => [category.name, total])).toEqual([
      ['Reisen', 30],
      ['Wohnen', 0],
    ])
    expect(overview.overall).toEqual({ spent: 320, budget: 500 })
  })

  it('zählt nur Einträge derselben Art und kennt ohne Budgets keine Gesamtsumme', () => {
    const overview = createCategoryOverview(
      [buildTransaction({ categoryId: salary.id, amount: 10, kind: 'expense' })],
      categories,
      'income',
    )
    expect(overview).toEqual({ budgeted: [], others: [{ category: salary, total: 0 }], overall: null })
  })
})
