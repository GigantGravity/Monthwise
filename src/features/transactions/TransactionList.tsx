import { useMemo } from 'react'
import { formatDayLabel } from '../../domain/date'
import { formatMoney } from '../../domain/money'
import { calculateNetAmount, groupByDay } from '../../domain/statistics'
import type { Category, Transaction } from '../../domain/types'
import { CategoryIcon, getCategoryName } from '../../ui/CategoryIcon'

interface TransactionListProps {
  transactions: Transaction[]
  categories: Category[]
  isFiltered: boolean
  onClearFilter: () => void
  onSelectTransaction: (transaction: Transaction) => void
}

export function TransactionList({ transactions, categories, isFiltered, onClearFilter, onSelectTransaction }: TransactionListProps) {
  const categoriesById = useMemo(() => new Map(categories.map((category) => [category.id, category])), [categories])
  const transactionsByDay = useMemo(() => groupByDay(transactions), [transactions])

  return (
    <section className="space-y-3" aria-label="Einträge">
      <div className="flex items-center justify-between px-1">
        <h2 className="font-semibold">Einträge</h2>
        {isFiltered && (
          <button onClick={onClearFilter} className="text-sm text-indigo-600 dark:text-indigo-400">
            Filter entfernen ✕
          </button>
        )}
      </div>

      {transactionsByDay.length === 0 && (
        <div className="card text-center text-slate-500">
          <p className="text-3xl">🧾</p>
          <p className="mt-2">Noch keine Einträge in diesem Monat.</p>
          <p className="text-sm">
            Tippe auf <b>+</b>, um eine Ausgabe hinzuzufügen.
          </p>
        </div>
      )}

      {transactionsByDay.map(([day, dayTransactions]) => (
        <div key={day} className="card p-2!">
          <div className="flex justify-between px-3 pb-1 pt-2 text-xs font-medium text-slate-500">
            <span>{formatDayLabel(day)}</span>
            <span>{formatMoney(calculateNetAmount(dayTransactions))}</span>
          </div>
          {dayTransactions.map((transaction) => (
            <TransactionRow
              key={transaction.id}
              transaction={transaction}
              category={transaction.categoryId ? categoriesById.get(transaction.categoryId) : undefined}
              onClick={() => onSelectTransaction(transaction)}
            />
          ))}
        </div>
      ))}
    </section>
  )
}

function TransactionRow({ transaction, category, onClick }: { transaction: Transaction; category?: Category; onClick: () => void }) {
  const categoryName = getCategoryName(category)
  const isIncome = transaction.kind === 'income'
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50"
    >
      <CategoryIcon category={category} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{transaction.note || categoryName}</p>
        {transaction.note && <p className="truncate text-xs text-slate-500">{categoryName}</p>}
      </div>
      <span className={`font-semibold tabular-nums ${isIncome ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
        {isIncome ? '+' : '−'}
        {formatMoney(transaction.amount)}
      </span>
    </button>
  )
}
