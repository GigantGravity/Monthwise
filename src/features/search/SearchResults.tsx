import { financeStore, usePrimaryCurrency } from '../../data/store'
import { calculateTotals } from '../../domain/statistics'
import { takeNewestDays } from '../../domain/transactionSearch'
import type { Category, Transaction } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { TransactionList } from '../transactions/TransactionList'
import { countActiveFilters, type SearchFilters } from './searchFilters'

interface SearchResultsProps {
  results: Transaction[]
  categories: Category[]
  filters: SearchFilters
  shownCount: number
  onShowMore: () => void
  onRemoveFilters: () => void
  onEditTransaction: (transaction: Transaction) => void
}

export function SearchResults({
  results,
  categories,
  filters,
  shownCount,
  onShowMore,
  onRemoveFilters,
  onEditTransaction,
}: SearchResultsProps) {
  const { t } = useI18n()
  const shownResults = takeNewestDays(results, shownCount)
  const canRemoveFilters = countActiveFilters(filters) > 0

  return (
    <div className="space-y-4">
      <SearchSummary results={results} />
      <TransactionList
        transactions={shownResults}
        categories={categories}
        onSelectTransaction={onEditTransaction}
        onDeleteTransactions={(ids) => void financeStore.deleteTransactions(ids)}
        emptyState={
          <div className="card space-y-2 text-center">
            <p className="font-medium">{t.search.noResults}</p>
            <p className="text-muted text-sm text-balance">{canRemoveFilters ? t.search.noResultsWithFilters : t.search.noResultsHint}</p>
            {canRemoveFilters && (
              <button onClick={onRemoveFilters} className="btn-ghost mt-2">
                {t.search.removeFilters}
              </button>
            )}
          </div>
        }
      />
      {shownResults.length < results.length && (
        <div className="space-y-2 text-center">
          <p className="text-muted text-sm">{t.search.shownCount(shownResults.length, results.length)}</p>
          <button onClick={onShowMore} className="btn-outline w-full">
            {t.search.showMore}
          </button>
        </div>
      )}
    </div>
  )
}

/** Oft die eigentliche Antwort: wie viel zusammengekommen ist. Zählt immer alle Treffer, auch noch nicht gezeigte. */
function SearchSummary({ results }: { results: Transaction[] }) {
  const { t, formatMoney } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const { expense, income } = calculateTotals(results)
  const sums = [
    { label: t.common.expenses, amount: expense, className: '' },
    { label: t.common.incomes, amount: income, className: 'text-emerald-700 dark:text-emerald-400' },
  ].filter(({ amount }) => amount > 0)

  return (
    <div role="status" data-testid="search-summary" className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 px-1">
      {sums.map(({ label, amount, className }) => (
        <p key={label}>
          <span className="text-muted block text-sm">{label}</span>
          <span className={`text-2xl font-bold tabular-nums ${className}`}>{formatMoney(amount, primaryCurrency)}</span>
        </p>
      ))}
      <p className="text-muted pb-1 text-sm">{t.search.resultCount(results.length)}</p>
    </div>
  )
}
