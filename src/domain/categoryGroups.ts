import { CATEGORY_ICON_GROUPS, resolveCategoryIcon, type CategoryArea } from './categoryIcons'
import type { Category } from './types'

export interface CategoryGroup {
  area: CategoryArea
  categories: Category[]
}

/**
 * Ordnet Kategorien über ihr Symbol denselben Bereichen zu wie die Symbolauswahl.
 * So braucht es kein eigenes Feld in der Datenbank. Alte Emojis zählen wie ihr neues Symbol, unbekannte Symbole landen unter „Sonstiges“.
 */
export function groupCategoriesByArea(categories: Category[]): CategoryGroup[] {
  const sortedCategories = [...categories].sort((a, b) => a.sortOrder - b.sortOrder)
  return CATEGORY_ICON_GROUPS.map(({ area }) => ({
    area,
    categories: sortedCategories.filter((category) => findArea(category.icon) === area),
  })).filter((group) => group.categories.length > 0)
}

function findArea(icon: string): CategoryArea {
  return CATEGORY_ICON_GROUPS.find((group) => group.icons.includes(resolveCategoryIcon(icon)))?.area ?? 'other'
}
