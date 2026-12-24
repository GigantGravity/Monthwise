import { usePrimaryCurrency } from '../../data/store'
import { OTHER_CATEGORIES_COLOR } from '../../domain/categoryColors'
import { findBudgetAlerts, getCategoryKey, type CategorySummary } from '../../domain/statistics'
import type { Transaction } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { CategoryRow } from './CategoryRow'

interface CategoryListProps {
  summaries: CategorySummary[]
  /** Kleine Kategorien, die hinter einem Knopf zusammengefasst sind */
  others: CategorySummary[]
  areOthersShown: boolean
  transactions: Transaction[]
  openCategoryKey: string | null
  onToggleCategory: (categoryKey: string) => void
  onToggleOthers: () => void
  onSelectTransaction: (transaction: Transaction) => void
}

/** Wofür wurde wie viel ausgegeben, mit Budgets und aufklappbaren Einträgen */
export function CategoryList({
  summaries,
  others,
  areOthersShown,
  transactions,
  openCategoryKey,
  onToggleCategory,
  onToggleOthers,
  onSelectTransaction,
}: CategoryListProps) {
  const { t, formatMoney } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const alerts = findBudgetAlerts(summaries)
  const exceededCount = alerts.filter(({ status }) => status.isExceeded).length
  const othersTotal = others.reduce((sum, summary) => sum + summary.total, 0)

  return (
    <section aria-label={t.month.breakdown} className="mt-5">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="font-semibold">{t.month.breakdown}</h2>
        {alerts.length > 0 && (
          <p
            className={`text-xs font-medium ${exceededCount > 0 ? 'text-rose-700 dark:text-rose-400' : 'text-amber-800 dark:text-amber-400'}`}
            data-testid="budget-alerts"
          >
            {t.month.budgetAlerts(exceededCount, alerts.length - exceededCount)}
          </p>
        )}
      </div>
      <ul className="@container -mx-2">
        {summaries.map((summary) => (
          <CategoryRow
            key={summary.id}
            summary={summary}
            isOpen={summary.id === openCategoryKey}
            transactions={transactions.filter(
              (transaction) => transaction.kind === 'expense' && getCategoryKey(transaction) === summary.id,
            )}
            onToggle={() => onToggleCategory(summary.id)}
            onSelectTransaction={onSelectTransaction}
          />
        ))}
      </ul>
      {(others.length > 0 || areOthersShown) && (
        <button
          onClick={onToggleOthers}
          aria-expanded={areOthersShown}
          className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] flex-wrap items-center gap-x-2 rounded-2xl px-2 text-left text-sm font-medium text-indigo-600 hover:bg-slate-50 dark:text-indigo-400 dark:hover:bg-slate-800/50"
        >
          {areOthersShown ? (
            t.month.showFewer
          ) : (
            <>
              <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: OTHER_CATEGORIES_COLOR }} />
              <span className="min-w-16 flex-1">{t.month.showOthers(others.length)}</span>
              <span className="ml-auto tabular-nums">{formatMoney(othersTotal, primaryCurrency)}</span>
            </>
          )}
        </button>
      )}
    </section>
  )
}
