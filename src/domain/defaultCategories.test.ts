import { describe, expect, it } from 'vitest'
import { CATEGORY_ICONS } from './categoryIcons'
import { createDefaultCategories } from './defaultCategories'

describe('Standardkategorien', () => {
  it('nutzen nur Symbole aus der Symbolauswahl', () => {
    const usedIcons = createDefaultCategories().map((category) => category.icon)
    expect(CATEGORY_ICONS).toEqual(expect.arrayContaining(usedIcons))
  })
})
