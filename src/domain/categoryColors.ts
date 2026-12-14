import type { Category, EntryKind } from './types'

/**
 * Je eine Farbe aus 13 verschiedenen Farbfamilien, so gewählt, dass sich jedes Paar bei normalem
 * Farbsehen klar unterscheidet (OKLab-Abstand ≥ ~15). Reihenfolge = Reihenfolge in der Farbauswahl.
 */
export const CATEGORY_COLORS: Array<{ value: string; label: string }> = [
  { value: '#dc2626', label: 'Rot' },
  { value: '#f97316', label: 'Orange' },
  { value: '#fbbf24', label: 'Gelb' },
  { value: '#84cc16', label: 'Hellgrün' },
  { value: '#16a34a', label: 'Grün' },
  { value: '#2dd4bf', label: 'Türkis' },
  { value: '#0ea5e9', label: 'Himmelblau' },
  { value: '#1d4ed8', label: 'Blau' },
  { value: '#a78bfa', label: 'Flieder' },
  { value: '#c026d3', label: 'Magenta' },
  { value: '#f472b6', label: 'Rosa' },
  { value: '#854d0e', label: 'Braun' },
  { value: '#cbd5e1', label: 'Grau' },
]

/**
 * Farben der früheren Palette, die sich zu ähnlich waren. Gespeicherte alte Farben werden beim Anzeigen
 * abgebildet, so braucht es keine Datenmigration. Farben, die in der neuen Palette bleiben, fehlen hier.
 */
const LEGACY_COLORS: Record<string, string> = {
  '#6366f1': '#1d4ed8',
  '#22c55e': '#16a34a',
  '#ec4899': '#f472b6',
  '#a855f7': '#a78bfa',
  '#14b8a6': '#2dd4bf',
  '#ef4444': '#dc2626',
  '#64748b': '#854d0e',
  '#eab308': '#fbbf24',
  '#10b981': '#16a34a',
  '#f43f5e': '#c026d3',
  '#8b5cf6': '#c026d3',
  '#94a3b8': '#cbd5e1',
}

export const resolveCategoryColor = (color: string): string => LEGACY_COLORS[color.toLowerCase()] ?? color

/** Farben, die Kategorien derselben Art schon nutzen (Ausgaben und Einnahmen haben getrennte Diagramme) */
export function findUsedColors(categories: Category[], kind: EntryKind, exceptCategoryId?: string): Set<string> {
  return new Set(
    categories
      .filter((category) => category.kind === kind && category.id !== exceptCategoryId)
      .map((category) => resolveCategoryColor(category.color)),
  )
}

/** Erste noch freie Farbe; sind alle vergeben, die am seltensten genutzte */
export function pickUnusedColor(categories: Category[], kind: EntryKind): string {
  const usage = new Map(CATEGORY_COLORS.map(({ value }) => [value, 0]))
  for (const category of categories) {
    const color = resolveCategoryColor(category.color)
    if (category.kind === kind && usage.has(color)) usage.set(color, usage.get(color)! + 1)
  }
  const leastUsed = Math.min(...usage.values())
  return CATEGORY_COLORS.find(({ value }) => usage.get(value) === leastUsed)!.value
}
