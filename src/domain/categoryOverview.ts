import type { Category, EntryKind, Transaction } from './types'

export interface CategoryTotal {
  category: Category
  total: number
}

export interface CategoryOverview {
  /** Kategorien mit Budget, die am stärksten ausgeschöpften zuerst */
  budgeted: CategoryTotal[]
  /** Übrige Kategorien, die mit den höchsten Beträgen zuerst */
  others: CategoryTotal[]
  /** Summe über alle Kategorien mit Budget, null ohne Budgets */
  overall: { spent: number; budget: number } | null
}

/** Alle Kategorien einer Art mit ihrem Betrag, auch die ohne Einträge. `transactions` sind die Einträge des Monats. */
export function createCategoryOverview(transactions: Transaction[], categories: Category[], kind: EntryKind): CategoryOverview {
  const totals = new Map<string, number>()
  for (const { categoryId, kind: entryKind, amount } of transactions) {
    if (categoryId && entryKind === kind) totals.set(categoryId, (totals.get(categoryId) ?? 0) + amount)
  }
  const rows = categories
    .filter((category) => category.kind === kind)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((category) => ({ category, total: totals.get(category.id) ?? 0 }))
  const getUsedRatio = ({ category, total }: CategoryTotal) => total / category.monthlyBudget!
  const budgeted = rows.filter(({ category }) => category.monthlyBudget).sort((a, b) => getUsedRatio(b) - getUsedRatio(a))
  const others = rows.filter(({ category }) => !category.monthlyBudget).sort((a, b) => b.total - a.total)
  return {
    budgeted,
    others,
    overall:
      budgeted.length === 0
        ? null
        : {
            spent: budgeted.reduce((sum, { total }) => sum + total, 0),
            budget: budgeted.reduce((sum, { category }) => sum + category.monthlyBudget!, 0),
          },
  }
}
