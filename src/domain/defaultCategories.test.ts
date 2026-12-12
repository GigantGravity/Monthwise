import { describe, expect, it } from 'vitest'
import { CATEGORY_ICONS, createDefaultCategories, DEFAULT_CATEGORY_ICON } from './defaultCategories'

describe('Kategorie-Symbole', () => {
  it('enthalten jedes Symbol nur einmal', () => expect(new Set(CATEGORY_ICONS).size).toBe(CATEGORY_ICONS.length))

  it('enthalten alle Symbole der Standardkategorien und das Standardsymbol', () => {
    const usedIcons = [...createDefaultCategories().map((category) => category.icon), DEFAULT_CATEGORY_ICON]
    expect(CATEGORY_ICONS).toEqual(expect.arrayContaining(usedIcons))
  })
})
