import { UNKNOWN_CATEGORY_ICON } from './categoryIcons'
import { DEFAULT_CURRENCY } from './currency'
import type { Category } from './types'

type CategoryTemplate = Pick<Category, 'name' | 'icon' | 'color' | 'kind'>

const DEFAULT_CATEGORY_TEMPLATES: CategoryTemplate[] = [
  { name: 'Wohnen', icon: 'home', color: '#1d4ed8', kind: 'expense' },
  { name: 'Lebensmittel', icon: 'cart', color: '#16a34a', kind: 'expense' },
  { name: 'Restaurant & Café', icon: 'restaurant', color: '#f97316', kind: 'expense' },
  { name: 'Mobilität', icon: 'car', color: '#0ea5e9', kind: 'expense' },
  { name: 'Shopping', icon: 'shopping-bag', color: '#f472b6', kind: 'expense' },
  { name: 'Freizeit', icon: 'party', color: '#a78bfa', kind: 'expense' },
  { name: 'Abos & Verträge', icon: 'subscription', color: '#2dd4bf', kind: 'expense' },
  { name: 'Gesundheit', icon: 'first-aid', color: '#dc2626', kind: 'expense' },
  { name: 'Versicherungen', icon: 'shield', color: '#854d0e', kind: 'expense' },
  { name: 'Reisen', icon: 'suitcase', color: '#fbbf24', kind: 'expense' },
  { name: 'Sonstiges', icon: 'box', color: '#cbd5e1', kind: 'expense' },
  { name: 'Gehalt', icon: 'briefcase', color: '#16a34a', kind: 'income' },
  { name: 'Sonstige Einnahmen', icon: 'cash', color: '#84cc16', kind: 'income' },
]

export const FALLBACK_CATEGORY_STYLE = { name: 'Ohne Kategorie', icon: UNKNOWN_CATEGORY_ICON, color: '#71717a' }

/** Namen der Standardkategorien, z. B. um daraus stabile IDs abzuleiten */
export const DEFAULT_CATEGORY_NAMES = DEFAULT_CATEGORY_TEMPLATES.map((template) => template.name)

/** Ohne `ids` bekommt jede Kategorie eine zufällige ID */
export function createDefaultCategories(
  ids: string[] = DEFAULT_CATEGORY_TEMPLATES.map(() => crypto.randomUUID()),
  now = new Date(),
): Category[] {
  return DEFAULT_CATEGORY_TEMPLATES.map((template, index) => ({
    ...template,
    id: ids[index],
    monthlyBudget: null,
    budgetCurrency: DEFAULT_CURRENCY,
    sortOrder: index,
    updatedAt: now.toISOString(),
  }))
}
