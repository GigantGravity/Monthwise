import { CATEGORY_ICON_GROUPS } from './defaultCategories'
import type { Category } from './types'

export interface CategoryGroup {
  label: string
  categories: Category[]
}

/** Muss ein Bereich der Symbolauswahl sein */
const OTHER_GROUP_LABEL = 'Sonstiges'

/**
 * Ordnet Kategorien über ihr Symbol denselben Bereichen zu wie die Symbolauswahl.
 * So braucht es kein eigenes Feld in der Datenbank. Unbekannte Symbole landen unter „Sonstiges“.
 */
export function groupCategoriesByArea(categories: Category[]): CategoryGroup[] {
  const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder)
  return CATEGORY_ICON_GROUPS.map(({ label }) => ({
    label,
    categories: sortedCategories.filter((category) => findAreaLabel(category.icon) === label),
  })).filter((group) => group.categories.length > 0)
}

function findAreaLabel(icon: string): string {
  return CATEGORY_ICON_GROUPS.find((group) => group.icons.includes(icon))?.label ?? OTHER_GROUP_LABEL
}
