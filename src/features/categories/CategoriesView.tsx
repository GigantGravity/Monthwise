import { useMemo, useState } from 'react'
import { useFinanceState, usePrimaryCurrency } from '../../data/store'
import type { MonthKey } from '../../domain/date'
import { filterByMonth } from '../../domain/statistics'
import type { Category, EntryKind } from '../../domain/types'
import { useCategories, useI18n } from '../../i18n/useI18n'
import { CategoryIcon } from '../../ui/CategoryIcon'
import { RichText } from '../../ui/RichText'
import { CategoryForm } from './CategoryForm'

const SECTIONS: Array<{ kind: EntryKind; title: 'expenses' | 'incomes' }> = [
  { kind: 'expense', title: 'expenses' },
  { kind: 'income', title: 'incomes' },
]

interface CategoriesViewProps {
  month: MonthKey
  /** Auf dem Handy zurück zu „Mehr“, wo die Kategorien liegen */
  onBack: () => void
}

export function CategoriesView({ month, onBack }: CategoriesViewProps) {
  const { t, formatMoney } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const categories = useCategories()
  const transactions = useFinanceState((state) => state.transactions)
  const [editedCategory, setEditedCategory] = useState<Partial<Category> | null>(null)

  const totalsByCategoryId = useMemo(() => {
    const totals = new Map<string, number>()
    for (const transaction of filterByMonth(transactions, month)) {
      if (transaction.categoryId) totals.set(transaction.categoryId, (totals.get(transaction.categoryId) ?? 0) + transaction.amount)
    }
    return totals
  }, [transactions, month])

  const totalMonthlyBudget = categories.reduce((sum, category) => sum + (category.monthlyBudget ?? 0), 0)

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-1">
          <button
            onClick={onBack}
            aria-label={t.categories.back}
            className="-ml-2 grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl text-slate-500 hover:bg-black/5 lg:hidden dark:hover:bg-white/10"
          >
            ‹
          </button>
          <h1 className="text-2xl font-bold">{t.categories.title}</h1>
        </div>
        <button onClick={() => setEditedCategory({ kind: 'expense' })} className="btn-ghost py-2! text-sm">
          {t.categories.add}
        </button>
      </header>
      {totalMonthlyBudget > 0 && (
        <p className="px-1 text-sm text-slate-500">
          <RichText
            text={t.categories.totalBudget(formatMoney(totalMonthlyBudget, primaryCurrency))}
            boldClassName="text-slate-700 dark:text-slate-200"
          />
        </p>
      )}

      <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
        {SECTIONS.map(({ kind, title }) => (
          <section key={kind} className="card p-2!" aria-label={t.common[title]}>
            <h2 className="px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{t.common[title]}</h2>
            {categories
              .filter((category) => category.kind === kind)
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((category) => (
                <button
                  key={category.id}
                  onClick={() => setEditedCategory(category)}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <CategoryIcon category={category} />
                  <span className="flex-1 font-medium">{category.name}</span>
                  <span className="text-right text-sm text-slate-500">
                    {formatMoney(totalsByCategoryId.get(category.id) ?? 0, primaryCurrency)}
                    {category.monthlyBudget && (
                      <span className="block text-xs">{t.categories.ofBudget(formatMoney(category.monthlyBudget, primaryCurrency))}</span>
                    )}
                  </span>
                </button>
              ))}
          </section>
        ))}
      </div>

      <p className="px-1 text-xs text-slate-400">{t.categories.budgetTip}</p>
      {editedCategory && <CategoryForm category={editedCategory} onClose={() => setEditedCategory(null)} />}
    </div>
  )
}
