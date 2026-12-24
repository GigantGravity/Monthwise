import { useState, type KeyboardEvent } from 'react'
import { useFinanceState } from '../../data/store'
import { hasSearchCriteria, searchTransactions } from '../../domain/transactionSearch'
import type { Transaction } from '../../domain/types'
import { useCategories, useI18n } from '../../i18n/useI18n'
import { SearchFilterCard } from './SearchFilterCard'
import { EMPTY_SEARCH_FILTERS, createSearchCriteria, type SearchFilters } from './searchFilters'
import { SearchResults } from './SearchResults'
import { SearchStart } from './SearchStart'

/** So viele Treffer erscheinen auf einmal. Tausende Zeilen würden das Tippen spürbar bremsen. */
const PAGE_SIZE = 100

interface SearchViewProps {
  filters: SearchFilters
  onFiltersChange: (filters: SearchFilters) => void
  onClose: () => void
  onEditTransaction: (transaction: Transaction) => void
}

/** Alle Einträge nach Text, Betrag und Zeitraum durchsuchen */
export function SearchView({ filters, onFiltersChange, onClose, onEditTransaction }: SearchViewProps) {
  const { t, language, parseAmount } = useI18n()
  const transactions = useFinanceState((state) => state.transactions)
  const savingsGoals = useFinanceState((state) => state.savingsGoals)
  const categories = useCategories()
  const [shownCount, setShownCount] = useState(PAGE_SIZE)

  const criteria = createSearchCriteria(filters, parseAmount)
  const isSearching = hasSearchCriteria(criteria)

  function changeFilters(changes: Partial<SearchFilters>) {
    setShownCount(PAGE_SIZE)
    onFiltersChange({ ...filters, ...changes })
  }

  /** Escape leert zuerst den Suchbegriff und schließt danach die Suche */
  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return
    if (filters.text) changeFilters({ text: '' })
    else onClose()
  }

  return (
    <div className="space-y-4" onKeyDown={handleKeyDown}>
      <header className="flex items-center gap-1 pt-2">
        <button
          onClick={onClose}
          aria-label={t.search.close}
          className="text-muted -ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-full text-3xl leading-none hover:bg-black/5 dark:hover:bg-white/10"
        >
          ‹
        </button>
        <h1 className="text-2xl font-bold">{t.search.title}</h1>
      </header>

      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-6 lg:space-y-0">
        <SearchFilterCard filters={filters} criteria={criteria} onChange={changeFilters} />
        {isSearching ? (
          <SearchResults
            results={searchTransactions({ transactions, categories, savingsGoals }, criteria, language)}
            categories={categories}
            filters={filters}
            shownCount={shownCount}
            onShowMore={() => setShownCount(shownCount + PAGE_SIZE)}
            onRemoveFilters={() => changeFilters({ ...EMPTY_SEARCH_FILTERS, text: filters.text })}
            onEditTransaction={onEditTransaction}
          />
        ) : (
          <SearchStart transactions={transactions} categories={categories} onSearch={(text) => changeFilters({ text })} />
        )}
      </div>
    </div>
  )
}
