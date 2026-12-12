import { useMemo, useState } from 'react'
import { useFinanceState } from '../../data/store'
import { formatMonthLabel, getCurrentMonthKey, shiftMonth, type MonthKey } from '../../domain/date'
import { calculateTotals, filterByMonth, getCategoryKey, summarizeByCategory } from '../../domain/statistics'
import type { Transaction } from '../../domain/types'
import { SyncStatusBadge } from '../../ui/SyncStatusBadge'
import { TransactionList } from '../transactions/TransactionList'
import { CategoryBreakdown } from './CategoryBreakdown'
import { MonthSummaryCard } from './MonthSummaryCard'

interface MonthViewProps {
  month: MonthKey
  onMonthChange: (month: MonthKey) => void
  onEditTransaction: (transaction: Transaction) => void
}

export function MonthView({ month, onMonthChange, onEditTransaction }: MonthViewProps) {
  const transactions = useFinanceState((state) => state.transactions)
  const categories = useFinanceState((state) => state.categories)
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string | null>(null)

  const monthTransactions = useMemo(() => filterByMonth(transactions, month), [transactions, month])
  const previousMonthTotals = useMemo(() => calculateTotals(filterByMonth(transactions, shiftMonth(month, -1))), [transactions, month])
  const categorySummaries = useMemo(() => summarizeByCategory(monthTransactions, categories), [monthTransactions, categories])
  const visibleTransactions = selectedCategoryKey
    ? monthTransactions.filter((transaction) => getCategoryKey(transaction) === selectedCategoryKey)
    : monthTransactions

  const goToMonth = (target: MonthKey) => {
    onMonthChange(target)
    setSelectedCategoryKey(null)
  }
  const toggleCategory = (categoryKey: string) => setSelectedCategoryKey((current) => (current === categoryKey ? null : categoryKey))

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2 pt-2">
        <div className="flex min-w-0 items-center gap-1">
          <MonthStepButton label="Vorheriger Monat" symbol="‹" onClick={() => goToMonth(shiftMonth(month, -1))} />
          <h1 className="min-w-0 truncate text-center text-xl font-bold capitalize sm:min-w-40">{formatMonthLabel(month)}</h1>
          <MonthStepButton label="Nächster Monat" symbol="›" onClick={() => goToMonth(shiftMonth(month, 1))} />
        </div>
        <SyncStatusBadge />
      </header>
      {month !== getCurrentMonthKey() && (
        <button onClick={() => goToMonth(getCurrentMonthKey())} className="-mt-2 text-sm font-medium text-indigo-600 dark:text-indigo-400">
          Zum aktuellen Monat
        </button>
      )}

      <MonthSummaryCard totals={calculateTotals(monthTransactions)} previousTotals={previousMonthTotals} />

      {categorySummaries.length > 0 && (
        <CategoryBreakdown summaries={categorySummaries} selectedCategoryKey={selectedCategoryKey} onToggleCategory={toggleCategory} />
      )}

      <TransactionList
        transactions={visibleTransactions}
        categories={categories}
        isFiltered={selectedCategoryKey !== null}
        onClearFilter={() => setSelectedCategoryKey(null)}
        onSelectTransaction={onEditTransaction}
      />
    </div>
  )
}

function MonthStepButton({ label, symbol, onClick }: { label: string; symbol: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl text-slate-500 hover:bg-black/5 dark:hover:bg-white/10"
    >
      {symbol}
    </button>
  )
}
