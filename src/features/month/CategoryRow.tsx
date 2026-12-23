import { useId } from 'react'
import { usePrimaryCurrency } from '../../data/store'
import { calculateBudgetStatus, type BudgetStatus, type CategorySummary } from '../../domain/statistics'
import type { Transaction } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { CategoryIcon, getCategoryColor } from '../../ui/CategoryIcon'
import { ProgressBar } from '../../ui/ProgressBar'

const BUDGET_COLORS = { ok: '#64748b', warning: '#d97706', exceeded: '#e11d48' }

interface CategoryRowProps {
  summary: CategorySummary
  isOpen: boolean
  transactions: Transaction[]
  onToggle: () => void
  onSelectTransaction: (transaction: Transaction) => void
}

/** Kategorie mit Summe. Ein Tipp klappt ihre Einträge direkt darunter auf, damit man das Ergebnis sofort sieht. */
export function CategoryRow({ summary, isOpen, transactions, onToggle, onSelectTransaction }: CategoryRowProps) {
  const { t, formatMoney, formatPercent } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const entriesId = useId()
  const monthlyBudget = summary.category?.monthlyBudget ?? null
  const budgetStatus = calculateBudgetStatus(summary.total, monthlyBudget)

  return (
    <li className={`rounded-2xl ${isOpen ? 'bg-slate-50 dark:bg-slate-800/50' : ''}`}>
      <button
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={isOpen ? entriesId : undefined}
        className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
      >
        <CategoryIcon category={summary.category} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            {/* Verbindet die Zeile mit ihrem Stück im Ring */}
            <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: getCategoryColor(summary.category) }} />
            <span className="min-w-0 flex-1 truncate font-medium">{summary.category?.name ?? t.common.uncategorized}</span>
            <span className="font-semibold tabular-nums">{formatMoney(summary.total, primaryCurrency)}</span>
          </span>
          {budgetStatus && monthlyBudget ? (
            <BudgetLine status={budgetStatus} monthlyBudget={monthlyBudget} />
          ) : (
            <span className="text-muted block text-xs">{t.month.shareOfExpenses(formatPercent(summary.share))}</span>
          )}
        </span>
        <Chevron isOpen={isOpen} />
      </button>
      {isOpen && <CategoryEntries id={entriesId} transactions={transactions} onSelectTransaction={onSelectTransaction} />}
    </li>
  )
}

/** Der Balken zeigt immer das verbrauchte Budget, nie den Anteil am Monat (den zeigt der Ring) */
function BudgetLine({ status, monthlyBudget }: { status: BudgetStatus; monthlyBudget: number }) {
  const { t, formatMoney } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const level = status.isExceeded ? 'exceeded' : status.isWarning ? 'warning' : 'ok'
  const levelClassName = {
    ok: 'text-muted',
    warning: 'font-medium text-amber-800 dark:text-amber-400',
    exceeded: 'font-medium text-rose-700 dark:text-rose-400',
  }[level]
  return (
    <>
      <span className="my-1.5 block">
        <ProgressBar ratio={status.usedRatio} color={BUDGET_COLORS[level]} />
      </span>
      <span className="flex flex-wrap justify-between gap-x-2 text-xs">
        <span className="text-muted">{t.month.ofBudget(formatMoney(monthlyBudget, primaryCurrency))}</span>
        <span className={levelClassName}>
          {status.isExceeded
            ? t.month.overBudget(formatMoney(-status.remaining, primaryCurrency))
            : t.month.budgetLeft(formatMoney(status.remaining, primaryCurrency))}
        </span>
      </span>
    </>
  )
}

interface CategoryEntriesProps {
  id: string
  transactions: Transaction[]
  onSelectTransaction: (transaction: Transaction) => void
}

function CategoryEntries({ id, transactions, onSelectTransaction }: CategoryEntriesProps) {
  const { t, formatMoney, formatShortDate } = useI18n()
  const newestFirst = [...transactions].sort((a, b) => b.date.localeCompare(a.date))
  return (
    <ul id={id} className="pb-2 pl-13 pr-7">
      {newestFirst.map((transaction) => (
        <li key={transaction.id}>
          <button
            onClick={() => onSelectTransaction(transaction)}
            className="-ml-2 flex min-h-11 w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate">{transaction.note || t.month.withoutNote}</span>
              <span className="text-muted block text-xs">{formatShortDate(transaction.date)}</span>
            </span>
            <span className="tabular-nums">{formatMoney(transaction.amount, transaction.currency)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Chevron({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`text-muted h-4 w-4 shrink-0 transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}
