import { describe, expect, it } from 'vitest'
import { buildCategory } from '../testing/factories'
import { findDuplicateCategories, isCategoryNameTaken } from './categoryDuplicates'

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

describe('isCategoryNameTaken', () => {
  const groceries = buildCategory({ id: 'a', name: 'Lebensmittel' })

  it('erkennt gleiche Namen trotz Groß- und Kleinschreibung', () =>
    expect(isCategoryNameTaken([groceries], { kind: 'expense', name: ' lebensmittel ' })).toBe(true))

  it('erlaubt den eigenen Namen beim Bearbeiten und denselben Namen bei der anderen Art', () => {
    expect(isCategoryNameTaken([groceries], { id: 'a', kind: 'expense', name: 'Lebensmittel' })).toBe(false)
    expect(isCategoryNameTaken([groceries], { kind: 'income', name: 'Lebensmittel' })).toBe(false)
  })
})
