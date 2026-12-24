import type { Category } from './types'

type NamedCategory = Pick<Category, 'name' | 'kind'>

const createDuplicateKey = (category: NamedCategory) => `${category.kind}:${category.name.trim().toLowerCase()}`

/** Gleichnamige Kategorien derselben Art würden beim nächsten Sync zusammengeführt, deshalb gar nicht erst zulassen */
export const isCategoryNameTaken = (categories: Category[], candidate: NamedCategory & { id?: string }) =>
  categories.some((category) => category.id !== candidate.id && createDuplicateKey(category) === createDuplicateKey(candidate))

/**
 * Findet Kategorien mit gleicher Art und gleichem Namen (z. B. wenn zwei Geräte gleichzeitig die
 * Standardkategorien angelegt haben). Ergebnis: ID des Duplikats → ID der Kategorie, die bleibt.
 * Die Wahl ist eindeutig (kleinste Sortierung, dann kleinste ID), damit alle Geräte gleich entscheiden.
 */
export function findDuplicateCategories(categories: Category[]): Map<string, string> {
  const keptByKey = new Map<string, Category>()
  const sorted = [...categories].sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id))
  const keptIdByDuplicateId = new Map<string, string>()
  for (const category of sorted) {
    const kept = keptByKey.get(createDuplicateKey(category))
    if (kept) keptIdByDuplicateId.set(category.id, kept.id)
    else keptByKey.set(createDuplicateKey(category), category)
  }
  return keptIdByDuplicateId
}
