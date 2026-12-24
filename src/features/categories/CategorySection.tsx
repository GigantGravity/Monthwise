import { usePrimaryCurrency } from '../../data/store'
import type { CategoryOverview, CategoryTotal } from '../../domain/categoryOverview'
import type { Category } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { BudgetLine } from '../../ui/BudgetLine'
import { CategoryIcon, getCategoryColor } from '../../ui/CategoryIcon'

interface CategorySectionProps {
  title: string
  overview: CategoryOverview
  hint?: string
  onSelect: (category: Category) => void
}

/** Ausgaben oder Einnahmen: erst das gesamte Budget, dann Kategorien mit Budget, dann die übrigen */
export function CategorySection({ title, overview, hint, onSelect }: CategorySectionProps) {
  const { t, formatMoney } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const { overall, budgeted, others } = overview
  return (
    <section className="card" aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="text-muted mt-1 text-sm text-pretty">{hint}</p>}
      {overall && (
        <div className="mt-3" data-testid="overall-budget">
          <p className="flex items-baseline justify-between gap-3">
            <span className="text-muted text-sm">{t.categories.budgetUsed}</span>
            <span className="text-xl font-bold tabular-nums">{formatMoney(overall.spent, primaryCurrency)}</span>
          </p>
          <BudgetLine spent={overall.spent} monthlyBudget={overall.budget} />
        </div>
      )}
      {budgeted.length > 0 && (
        <>
          <h3 className="mt-6 text-sm font-semibold">{t.categories.withBudget}</h3>
          <CategoryRows rows={budgeted} onSelect={onSelect} />
        </>
      )}
      {budgeted.length > 0 && others.length > 0 && <h3 className="mt-5 text-sm font-semibold">{t.categories.withoutBudget}</h3>}
      <CategoryRows rows={others} onSelect={onSelect} />
    </section>
  )
}

function CategoryRows({ rows, onSelect }: { rows: CategoryTotal[]; onSelect: (category: Category) => void }) {
  const { formatMoney } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  return (
    <ul className="-mx-2 mt-1">
      {rows.map(({ category, total }) => (
        <li key={category.id}>
          <button
            onClick={() => onSelect(category)}
            className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
          >
            <CategoryIcon category={category} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                {/* Dieselbe Farbe wie im Ring und im Verlauf */}
                <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: getCategoryColor(category) }} />
                <span className="min-w-0 flex-1 truncate font-medium">{category.name}</span>
                <span className={`tabular-nums ${total > 0 ? 'font-semibold' : 'text-muted'}`}>{formatMoney(total, primaryCurrency)}</span>
              </span>
              {category.monthlyBudget && <BudgetLine spent={total} monthlyBudget={category.monthlyBudget} />}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
