import type { Category } from './types'

type CategoryTemplate = Pick<Category, 'name' | 'icon' | 'color' | 'kind'>

const DEFAULT_CATEGORY_TEMPLATES: CategoryTemplate[] = [
  { name: 'Wohnen', icon: '🏠', color: '#6366f1', kind: 'expense' },
  { name: 'Lebensmittel', icon: '🛒', color: '#22c55e', kind: 'expense' },
  { name: 'Restaurant & Café', icon: '🍽️', color: '#f97316', kind: 'expense' },
  { name: 'Mobilität', icon: '🚗', color: '#0ea5e9', kind: 'expense' },
  { name: 'Shopping', icon: '🛍️', color: '#ec4899', kind: 'expense' },
  { name: 'Freizeit', icon: '🎉', color: '#a855f7', kind: 'expense' },
  { name: 'Abos & Verträge', icon: '📱', color: '#14b8a6', kind: 'expense' },
  { name: 'Gesundheit', icon: '💊', color: '#ef4444', kind: 'expense' },
  { name: 'Versicherungen', icon: '🛡️', color: '#64748b', kind: 'expense' },
  { name: 'Reisen', icon: '✈️', color: '#eab308', kind: 'expense' },
  { name: 'Sonstiges', icon: '📦', color: '#94a3b8', kind: 'expense' },
  { name: 'Gehalt', icon: '💼', color: '#10b981', kind: 'income' },
  { name: 'Sonstige Einnahmen', icon: '💰', color: '#84cc16', kind: 'income' },
]

export const CATEGORY_COLORS = [
  '#6366f1',
  '#22c55e',
  '#f97316',
  '#0ea5e9',
  '#ec4899',
  '#a855f7',
  '#14b8a6',
  '#ef4444',
  '#64748b',
  '#eab308',
  '#10b981',
  '#84cc16',
  '#f43f5e',
  '#8b5cf6',
]

/** Auswahl an Symbolen für Kategorien, nach Bereichen gruppiert */
export const CATEGORY_ICON_GROUPS: Array<{ label: string; icons: string[] }> = [
  { label: 'Wohnen & Haushalt', icons: ['🏠', '💡', '🔑', '🛋️', '🧹', '🔧', '🪴', '📶', '🔥', '💧'] },
  { label: 'Essen & Trinken', icons: ['🛒', '🍽️', '☕', '🥖', '🍕', '🍺', '🥤'] },
  { label: 'Mobilität', icons: ['🚗', '🚆', '⛽', '✈️', '🚲', '🛴', '🚕', '🅿️', '🔩'] },
  { label: 'Shopping', icons: ['🛍️', '👕', '🎁'] },
  { label: 'Freizeit & Hobbys', icons: ['🎉', '🎮', '🎬', '🏋️', '⚽', '🎵', '🎨', '📷', '🎣', '🏊', '🎟️'] },
  { label: 'Gesundheit & Pflege', icons: ['💊', '💇', '🦷', '👓', '🧴', '🧠'] },
  { label: 'Technik & Digitales', icons: ['📱', '💻', '☁️', '🎧'] },
  { label: 'Familie & Soziales', icons: ['👶', '🐾', '📚', '🎓', '🧸', '💝', '💍'] },
  { label: 'Finanzen', icons: ['🛡️', '🧾', '🏦', '💳', '🏛️', '💸', '🐷', '🪙'] },
  { label: 'Einnahmen', icons: ['💼', '💰', '📈', '🧑‍💻', '🏷️', '↩️'] },
  { label: 'Sonstiges', icons: ['📦'] },
]

export const CATEGORY_ICONS = CATEGORY_ICON_GROUPS.flatMap((group) => group.icons)

/** Symbol für neue Kategorien */
export const DEFAULT_CATEGORY_ICON = '📦'

export const FALLBACK_CATEGORY_STYLE = { name: 'Ohne Kategorie', icon: '❔', color: '#94a3b8' }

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
    sortOrder: index,
    updatedAt: now.toISOString(),
  }))
}
