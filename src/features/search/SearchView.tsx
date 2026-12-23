import { useState, type ReactNode } from 'react'
import { financeStore, useFinanceState, usePrimaryCurrency } from '../../data/store'
import { formatMoney, parseAmount } from '../../domain/money'
import { calculateTotals } from '../../domain/statistics'
import { hasSearchCriteria, searchTransactions } from '../../domain/transactionSearch'
import type { Transaction } from '../../domain/types'
import { hasFinePointer } from '../../ui/deviceCapabilities'
import { TransactionList } from '../transactions/TransactionList'

interface SearchViewProps {
  onClose: () => void
  onEditTransaction: (transaction: Transaction) => void
}

/** Alle Einträge nach Text, Betrag und Zeitraum durchsuchen */
export function SearchView({ onClose, onEditTransaction }: SearchViewProps) {
  const primaryCurrency = usePrimaryCurrency()
  const transactions = useFinanceState((state) => state.transactions)
  const categories = useFinanceState((state) => state.categories)
  const [text, setText] = useState('')
  const [minAmountText, setMinAmountText] = useState('')
  const [maxAmountText, setMaxAmountText] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const criteria = { text, minAmount: parseAmount(minAmountText), maxAmount: parseAmount(maxAmountText), fromDate, toDate }
  const isSearching = hasSearchCriteria(criteria)
  // Ohne Filter nichts anzeigen: alle Einträge auf einmal wären auf dem Handy unnötig langsam
  const results = isSearching ? searchTransactions(transactions, categories, criteria) : []
  const totals = calculateTotals(results)

  function resetFilters() {
    for (const resetField of [setText, setMinAmountText, setMaxAmountText, setFromDate, setToDate]) resetField('')
  }

  return (
    <div className="space-y-4">
      <header className="flex items-center gap-1 pt-2">
        <button
          onClick={onClose}
          aria-label="Suche schließen"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl text-slate-500 hover:bg-black/5 dark:hover:bg-white/10"
        >
          ‹
        </button>
        <h1 className="text-2xl font-bold">Suchen</h1>
      </header>

      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-6 lg:space-y-0">
        <section className="card space-y-3 lg:sticky lg:top-8" aria-label="Filter">
          <input
            type="search"
            // Auf dem Handy erst beim Antippen fokussieren, sonst öffnet sich die Tastatur sofort
            autoFocus={hasFinePointer()}
            className="field"
            placeholder="Notiz oder Kategorie, z. B. Rewe"
            aria-label="Suchbegriff"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <FilterField label="Von">
              <input type="date" className="field" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
            </FilterField>
            <FilterField label="Bis">
              <input type="date" className="field" value={toDate} onChange={(event) => setToDate(event.target.value)} />
            </FilterField>
            <FilterField label={`Betrag ab (${primaryCurrency})`}>
              <input
                className="field"
                inputMode="decimal"
                placeholder="0,00"
                value={minAmountText}
                onChange={(event) => setMinAmountText(event.target.value)}
              />
            </FilterField>
            <FilterField label={`Betrag bis (${primaryCurrency})`}>
              <input
                className="field"
                inputMode="decimal"
                placeholder="beliebig"
                value={maxAmountText}
                onChange={(event) => setMaxAmountText(event.target.value)}
              />
            </FilterField>
          </div>
          {isSearching && (
            <button onClick={resetFilters} className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
              Filter zurücksetzen
            </button>
          )}
        </section>

        <div className="space-y-3">
          {isSearching && (
            <p className="px-1 text-sm text-slate-500" role="status" data-testid="search-summary">
              {results.length} Treffer · Ausgaben {formatMoney(totals.expense, primaryCurrency)}
              {totals.income > 0 && ` · Einnahmen ${formatMoney(totals.income, primaryCurrency)}`}
            </p>
          )}
          <TransactionList
            transactions={results}
            categories={categories}
            onSelectTransaction={onEditTransaction}
            onDeleteTransactions={(ids) => void financeStore.deleteTransactions(ids)}
            emptyState={
              <div className="card text-center text-slate-500">
                <p className="text-3xl">🔍</p>
                <p className="mt-2">
                  {isSearching ? 'Keine passenden Einträge gefunden.' : 'Gib einen Suchbegriff ein oder wähle einen Filter.'}
                </p>
              </div>
            }
          />
        </div>
      </div>
    </div>
  )
}

function FilterField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm font-medium text-slate-500">{label}</span>
      {children}
    </label>
  )
}
