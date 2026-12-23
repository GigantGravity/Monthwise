import { useMemo, useState } from 'react'
import { financeStore, useFinanceState } from '../../data/store'
import { getCurrentMonthKey, shiftMonth, type MonthKey } from '../../domain/date'
import { calculateTotals, filterByMonth, findBudgetAlerts, getCategoryKey, summarizeByCategory } from '../../domain/statistics'
import type { Transaction } from '../../domain/types'
import { useCategories, useI18n } from '../../i18n/useI18n'
import { SyncStatusBadge } from '../../ui/SyncStatusBadge'
import { useSwipe } from '../../ui/useSwipe'
import { TransactionList } from '../transactions/TransactionList'
import { BudgetAlerts } from './BudgetAlerts'
import { CategoryBreakdown } from './CategoryBreakdown'
import { MonthSummaryCard } from './MonthSummaryCard'

/** Ab dieser Strecke (in Pixeln) wechselt seitliches Wischen den Monat */
const MONTH_SWIPE_DISTANCE = 70
/** Beim Wischen folgt der Inhalt dem Finger gedämpft */
const SWIPE_FOLLOW_FACTOR = 0.4

interface MonthViewProps {
  month: MonthKey
  onMonthChange: (month: MonthKey) => void
  onEditTransaction: (transaction: Transaction) => void
  onOpenSearch: () => void
}

export function MonthView({ month, onMonthChange, onEditTransaction, onOpenSearch }: MonthViewProps) {
  const { t, formatMonthLabel } = useI18n()
  const transactions = useFinanceState((state) => state.transactions)
  const categories = useCategories()
  const [selectedCategoryKey, setSelectedCategoryKey] = useState<string | null>(null)
  /** Richtung des letzten Monatswechsels, bestimmt die Richtung der Animation */
  const [slideDirection, setSlideDirection] = useState<'next' | 'previous' | null>(null)

  const monthTransactions = useMemo(() => filterByMonth(transactions, month), [transactions, month])
  const previousMonthTotals = useMemo(() => calculateTotals(filterByMonth(transactions, shiftMonth(month, -1))), [transactions, month])
  const categorySummaries = useMemo(() => summarizeByCategory(monthTransactions, categories), [monthTransactions, categories])
  const budgetAlerts = useMemo(() => findBudgetAlerts(categorySummaries), [categorySummaries])
  const visibleTransactions = selectedCategoryKey
    ? monthTransactions.filter((transaction) => getCategoryKey(transaction) === selectedCategoryKey)
    : monthTransactions

  const goToMonth = (target: MonthKey) => {
    if (target === month) return
    setSlideDirection(target > month ? 'next' : 'previous')
    onMonthChange(target)
    setSelectedCategoryKey(null)
  }
  const toggleCategory = (categoryKey: string) => setSelectedCategoryKey((current) => (current === categoryKey ? null : categoryKey))
  // Nach links wischen = nächster Monat, nach rechts = vorheriger (Einträge haben ihre eigene Wischgeste)
  const { distance, swipeHandlers } = useSwipe({
    axis: 'x',
    ignoreSelector: '[data-swipe-row]',
    onSwipeEnd: (distance) => {
      if (Math.abs(distance) >= MONTH_SWIPE_DISTANCE) goToMonth(shiftMonth(month, distance < 0 ? 1 : -1))
    },
  })

  const slideAnimationClass =
    slideDirection === 'next' ? 'animate-slide-from-right' : slideDirection === 'previous' ? 'animate-slide-from-left' : ''

  return (
    <div className="min-h-[70dvh] touch-pan-y space-y-4" data-testid="month-view" {...swipeHandlers}>
      <header className="flex items-center justify-between gap-2 pt-2">
        <div className="flex min-w-0 items-center gap-1">
          <MonthStepButton label={t.month.previous} symbol="‹" onClick={() => goToMonth(shiftMonth(month, -1))} />
          <h1 key={month} className={`min-w-0 truncate text-center text-xl font-bold capitalize sm:min-w-40 ${slideAnimationClass}`}>
            {formatMonthLabel(month)}
          </h1>
          <MonthStepButton label={t.month.next} symbol="›" onClick={() => goToMonth(shiftMonth(month, 1))} />
        </div>
        <div className="flex items-center gap-1">
          <div className="lg:hidden">
            <SyncStatusBadge />
          </div>
          <SearchButton onClick={onOpenSearch} />
        </div>
      </header>
      {month !== getCurrentMonthKey() && (
        <button onClick={() => goToMonth(getCurrentMonthKey())} className="-mt-2 text-sm font-medium text-indigo-600 dark:text-indigo-400">
          {t.month.toCurrent}
        </button>
      )}

      {/* Am Desktop zweispaltig: links Überblick, rechts die Einträge */}
      <div
        key={month}
        className={`space-y-4 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-6 lg:space-y-0 ${slideAnimationClass}`}
        style={distance ? { transform: `translateX(${distance * SWIPE_FOLLOW_FACTOR}px)` } : undefined}
      >
        <div className="space-y-4 lg:sticky lg:top-8">
          <MonthSummaryCard totals={calculateTotals(monthTransactions)} previousTotals={previousMonthTotals} />
          {budgetAlerts.length > 0 && <BudgetAlerts alerts={budgetAlerts} />}

          {categorySummaries.length > 0 && (
            <CategoryBreakdown summaries={categorySummaries} selectedCategoryKey={selectedCategoryKey} onToggleCategory={toggleCategory} />
          )}
        </div>
        <TransactionList
          transactions={visibleTransactions}
          categories={categories}
          onClearFilter={selectedCategoryKey ? () => setSelectedCategoryKey(null) : undefined}
          onSelectTransaction={onEditTransaction}
          onDeleteTransactions={(ids) => void financeStore.deleteTransactions(ids)}
        />
      </div>
    </div>
  )
}

function SearchButton({ onClick }: { onClick: () => void }) {
  const { t } = useI18n()
  return (
    <button
      onClick={onClick}
      aria-label={t.month.search}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-black/5 dark:hover:bg-white/10"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    </button>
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
