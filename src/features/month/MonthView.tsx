import { useMemo, useState } from 'react'
import { financeStore, useFinanceState } from '../../data/store'
import { getCurrentMonthKey, shiftMonth, type MonthKey } from '../../domain/date'
import { compareWithPreviousMonth, filterByMonth, summarizeByCategory } from '../../domain/statistics'
import type { Transaction } from '../../domain/types'
import { useCategories, useI18n } from '../../i18n/useI18n'
import { SyncProblemNotice } from '../../ui/SyncProblemNotice'
import { useSwipe } from '../../ui/useSwipe'
import { BankImportDialog } from '../import/BankImportDialog'
import { FirstEntriesCard } from '../import/FirstEntriesCard'
import { TransactionList } from '../transactions/TransactionList'
import { MonthOverviewCard } from './MonthOverviewCard'

/** Ab dieser Strecke (in Pixeln) wechselt seitliches Wischen den Monat */
const MONTH_SWIPE_DISTANCE = 70
/** Beim Wischen folgt der Inhalt dem Finger gedämpft */
const SWIPE_FOLLOW_FACTOR = 0.4

interface MonthViewProps {
  month: MonthKey
  onMonthChange: (month: MonthKey) => void
  onEditTransaction: (transaction: Transaction) => void
  onOpenSearch: () => void
  onAddEntry: () => void
}

export function MonthView({ month, onMonthChange, onEditTransaction, onOpenSearch, onAddEntry }: MonthViewProps) {
  const { t, formatMonthLabel } = useI18n()
  const transactions = useFinanceState((state) => state.transactions)
  const categories = useCategories()
  const [isImportOpen, setIsImportOpen] = useState(false)
  /** Richtung des letzten Monatswechsels, bestimmt die Richtung der Animation */
  const [slideDirection, setSlideDirection] = useState<'next' | 'previous' | null>(null)

  const monthTransactions = useMemo(() => filterByMonth(transactions, month), [transactions, month])
  const comparison = useMemo(() => compareWithPreviousMonth(transactions, month), [transactions, month])
  const categorySummaries = useMemo(() => summarizeByCategory(monthTransactions, categories), [monthTransactions, categories])

  const goToMonth = (target: MonthKey) => {
    if (target === month) return
    setSlideDirection(target > month ? 'next' : 'previous')
    onMonthChange(target)
  }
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
          <MonthStepButton label={t.month.previous} direction="previous" onClick={() => goToMonth(shiftMonth(month, -1))} />
          <h1 key={month} className={`min-w-0 truncate text-center text-xl font-bold capitalize sm:min-w-40 ${slideAnimationClass}`}>
            {formatMonthLabel(month)}
          </h1>
          <MonthStepButton label={t.month.next} direction="next" onClick={() => goToMonth(shiftMonth(month, 1))} />
        </div>
        <SearchButton onClick={onOpenSearch} />
      </header>
      {/* Am Desktop steht der Status in der Seitenleiste */}
      <div className="lg:hidden">
        <SyncProblemNotice />
      </div>
      {month !== getCurrentMonthKey() && (
        <button
          onClick={() => goToMonth(getCurrentMonthKey())}
          className="-my-3 min-h-11 rounded-xl px-2 text-sm font-medium text-indigo-600 dark:text-indigo-400"
        >
          {t.month.toCurrent}
        </button>
      )}

      {/* Am Desktop zweispaltig: links Überblick, rechts die Einträge */}
      <div
        key={month}
        className={`space-y-4 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-6 lg:space-y-0 ${slideAnimationClass}`}
        style={distance ? { transform: `translateX(${distance * SWIPE_FOLLOW_FACTOR}px)` } : undefined}
      >
        <MonthOverviewCard
          transactions={monthTransactions}
          summaries={categorySummaries}
          comparison={comparison}
          onSelectTransaction={onEditTransaction}
        />
        <TransactionList
          transactions={monthTransactions}
          categories={categories}
          emptyState={
            <FirstEntriesCard
              title={t.month.empty}
              hint={t.month.emptyHint}
              onImport={() => setIsImportOpen(true)}
              onAddEntry={onAddEntry}
            />
          }
          onSelectTransaction={onEditTransaction}
          onDeleteTransactions={(ids) => void financeStore.deleteTransactions(ids)}
        />
      </div>
      {isImportOpen && <BankImportDialog onClose={() => setIsImportOpen(false)} onOpenMonth={goToMonth} />}
    </div>
  )
}

function SearchButton({ onClick }: { onClick: () => void }) {
  const { t } = useI18n()
  return (
    <button
      onClick={onClick}
      aria-label={t.month.search}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-black/5 dark:hover:bg-white/10"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    </button>
  )
}

function MonthStepButton({ label, direction, onClick }: { label: string; direction: 'previous' | 'next'; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="text-muted grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
    >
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
        <path d={direction === 'previous' ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6'} />
      </svg>
    </button>
  )
}
