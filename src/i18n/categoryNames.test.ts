import { describe, expect, it } from 'vitest'
import { createDefaultCategories } from '../domain/defaultCategories'
import { SAVINGS_CATEGORY_TEMPLATES } from '../domain/savingsGoals'
import { toStoredCategoryName, translateCategoryName } from './categoryNames'

const appCategories = [...createDefaultCategories(), ...Object.values(SAVINGS_CATEGORY_TEMPLATES)]

describe('Namen der Standardkategorien', () => {
  it('haben alle eine englische Übersetzung, die beim Speichern wieder zum deutschen Namen wird', () => {
    for (const { name, kind } of appCategories) {
      const englishName = translateCategoryName({ name, kind }, 'en')
      if (name !== 'Shopping') expect(englishName, name).not.toBe(name)
      expect(toStoredCategoryName({ name: englishName, kind }, 'en')).toBe(name)
    }
  })

  it('bleiben auf Deutsch unverändert', () =>
    appCategories.forEach((category) => expect(translateCategoryName(category, 'de')).toBe(category.name)))

  it('lassen selbst gewählte Namen unverändert', () => {
    expect(translateCategoryName({ name: 'Katze', kind: 'expense' }, 'en')).toBe('Katze')
    expect(toStoredCategoryName({ name: 'Cat', kind: 'expense' }, 'en')).toBe('Cat')
  })
})
