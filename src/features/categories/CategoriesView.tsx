import { useMemo, useState } from 'react'
import { useFinanceState } from '../../data/store'
import { createCategoryOverview } from '../../domain/categoryOverview'
import type { MonthKey } from '../../domain/date'
import { filterByMonth } from '../../domain/statistics'
import type { Category } from '../../domain/types'
import { useCategories, useI18n } from '../../i18n/useI18n'
import { CategoryForm } from './CategoryForm'
import { CategorySection } from './CategorySection'

interface CategoriesViewProps {
  month: MonthKey
  /** Auf dem Handy zurück zu „Mehr“, wo die Kategorien liegen */
  onBack: () => void
}

/** Kategorien verwalten und sehen, wie weit die Budgets des Monats verbraucht sind */
export function CategoriesView({ month, onBack }: CategoriesViewProps) {
  const { t, formatMonthLabel } = useI18n()
  const categories = useCategories()
  const transactions = useFinanceState((state) => state.transactions)
  const [editedCategory, setEditedCategory] = useState<Partial<Category> | null>(null)
  const { expenses, incomes } = useMemo(() => {
    const monthTransactions = filterByMonth(transactions, month)
    return {
      expenses: createCategoryOverview(monthTransactions, categories, 'expense'),
      incomes: createCategoryOverview(monthTransactions, categories, 'income'),
    }
  }, [transactions, categories, month])

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2 pt-2">
        <div className="flex min-w-0 items-center gap-1">
          <button
            onClick={onBack}
            aria-label={t.categories.back}
            className="text-muted -ml-3 grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-black/5 lg:hidden dark:hover:bg-white/10"
          >
            <BackArrow />
          </button>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold">{t.categories.title}</h1>
            <p className="text-muted text-sm">{t.categories.amountsIn(formatMonthLabel(month))}</p>
          </div>
        </div>
        <button
          onClick={() => setEditedCategory({ kind: 'expense' })}
          className="btn-ghost min-h-11 shrink-0 bg-white! py-2! text-sm shadow-sm ring-1 ring-black/5 dark:bg-slate-800! dark:ring-white/10"
        >
          {t.categories.add}
        </button>
      </header>

      <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
        <CategorySection
          title={t.common.expenses}
          overview={expenses}
          hint={expenses.overall ? undefined : t.categories.budgetTip}
          onSelect={setEditedCategory}
        />
        <CategorySection title={t.common.incomes} overview={incomes} onSelect={setEditedCategory} />
      </div>
      {editedCategory && <CategoryForm category={editedCategory} onClose={() => setEditedCategory(null)} />}
    </div>
  )
}

function BackArrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m15 6-6 6 6 6" />
    </svg>
  )
}
