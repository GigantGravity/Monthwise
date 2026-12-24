import { useId } from 'react'
import { usePrimaryCurrency } from '../../data/store'
import type { CategorySummary } from '../../domain/statistics'
import type { Transaction } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { BudgetLine } from '../../ui/BudgetLine'
import { CategoryIcon, getCategoryColor } from '../../ui/CategoryIcon'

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

  return (
    <li className={`rounded-2xl ${isOpen ? 'bg-slate-50 dark:bg-slate-800/50' : ''}`}>
      <button
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={isOpen ? entriesId : undefined}
        className="flex w-full items-center gap-3 rounded-2xl p-2 @max-[12rem]:gap-1 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
      >
        {/* Bei sehr großer Schrift brauchen Name und Betrag den Platz */}
        <span className="shrink-0 @max-[12rem]:hidden">
          <CategoryIcon category={summary.category} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline gap-x-2">
            {/* Verbindet die Zeile mit ihrem Stück im Ring */}
            <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: getCategoryColor(summary.category) }} />
            <span dir="auto" className="line-clamp-2 min-w-16 flex-1 text-left font-medium hyphens-auto wrap-anywhere">
              {summary.category?.name ?? t.common.uncategorized}
            </span>
            <span className="ml-auto font-semibold tabular-nums">{formatMoney(summary.total, primaryCurrency)}</span>
          </span>
          {monthlyBudget ? (
            <BudgetLine spent={summary.total} monthlyBudget={monthlyBudget} />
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
              <span dir="auto" className="block truncate text-left">
                {transaction.note || t.month.withoutNote}
              </span>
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
