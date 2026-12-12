import { describe, expect, it } from 'vitest'
import { buildCategory } from '../testing/factories'
import { findDuplicateCategories } from './categoryDuplicates'

describe('findDuplicateCategories', () => {
  it('ordnet jedes Duplikat der Kategorie mit der kleinsten Sortierung zu', () => {
    const housing = buildCategory({ id: 'b', name: 'Wohnen', sortOrder: 0 })
    const housingCopy = buildCategory({ id: 'a', name: 'Wohnen', sortOrder: 5 })
    const groceries = buildCategory({ id: 'c', name: 'Lebensmittel', sortOrder: 1 })
    const groceriesCopy = buildCategory({ id: 'd', name: ' lebensmittel ', sortOrder: 1 })

    expect(findDuplicateCategories([housingCopy, groceriesCopy, housing, groceries])).toEqual(
      new Map([
        ['a', 'b'],
        ['d', 'c'],
      ]),
    )
  })

  it('behandelt gleiche Namen bei Ausgaben und Einnahmen als verschieden', () => {
    const expense = buildCategory({ name: 'Sonstiges', kind: 'expense' })
    const income = buildCategory({ name: 'Sonstiges', kind: 'income' })
    expect(findDuplicateCategories([expense, income]).size).toBe(0)
  })
})
