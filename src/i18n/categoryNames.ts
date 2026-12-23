import type { Language } from '../domain/language'
import type { Category, EntryKind } from '../domain/types'

/**
 * Kategorien, die die App selbst anlegt, sind immer mit ihrem deutschen Namen gespeichert und werden beim Anzeigen übersetzt.
 * So passen sie auf Geräten mit verschiedenen Sprachen zusammen, und es braucht keine Datenmigration.
 * Selbst gewählte Namen bleiben, wie sie sind.
 */
const ENGLISH_NAMES: Record<EntryKind, Record<string, string>> = {
  expense: {
    Wohnen: 'Housing',
    Lebensmittel: 'Groceries',
    'Restaurant & Café': 'Eating out',
    Mobilität: 'Transport',
    Shopping: 'Shopping',
    Freizeit: 'Leisure',
    'Abos & Verträge': 'Subscriptions',
    Gesundheit: 'Health',
    Versicherungen: 'Insurance',
    Reisen: 'Travel',
    Sonstiges: 'Other',
    Sparen: 'Savings',
  },
  income: {
    Gehalt: 'Salary',
    'Sonstige Einnahmen': 'Other income',
    'Aus Ersparnissen': 'From savings',
  },
}

type NamedCategory = Pick<Category, 'name' | 'kind'>

export const translateCategoryName = ({ name, kind }: NamedCategory, language: Language): string =>
  (language === 'en' && ENGLISH_NAMES[kind][name]) || name

/** Umkehrung zum Speichern: "Groceries" → "Lebensmittel" */
export function toStoredCategoryName({ name, kind }: NamedCategory, language: Language): string {
  if (language === 'de') return name
  return Object.entries(ENGLISH_NAMES[kind]).find(([, englishName]) => englishName === name)?.[0] ?? name
}

export const translateCategories = (categories: Category[], language: Language): Category[] =>
  language === 'de' ? categories : categories.map((category) => ({ ...category, name: translateCategoryName(category, language) }))
