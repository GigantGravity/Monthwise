import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { usePrimaryCurrency } from '../../data/store'
import { calculateNetAmount, groupByDay } from '../../domain/statistics'
import type { Category, Transaction } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { CategoryIcon } from '../../ui/CategoryIcon'
import { useSwipe } from '../../ui/useSwipe'

/** Ab dieser Strecke (in Pixeln) nach links wird beim Loslassen gelöscht */
const DELETE_SWIPE_DISTANCE = 90

/** Textknopf mit ausreichend großer Tippfläche */
const TEXT_BUTTON = 'min-h-11 rounded-xl px-2'

interface TransactionListProps {
  transactions: Transaction[]
  categories: Category[]
  /** Wird gezeigt, wenn es keine Einträge gibt */
  emptyState: ReactNode
  onSelectTransaction: (transaction: Transaction) => void
  onDeleteTransactions: (ids: string[]) => void
}

export function TransactionList({ transactions, categories, emptyState, onSelectTransaction, onDeleteTransactions }: TransactionListProps) {
  const { t, formatMoney, formatDayLabel } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const categoriesById = useMemo(() => new Map(categories.map((category) => [category.id, category])), [categories])
  const transactionsByDay = useMemo(() => groupByDay(transactions), [transactions])
  const [isSelecting, setIsSelecting] = useState(false)
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set())

  // Nur sichtbare Einträge zählen (z. B. nach Monatswechsel oder Filter)
  const visibleSelectedIds = transactions.filter((transaction) => selectedIds.has(transaction.id)).map((transaction) => transaction.id)
  const areAllSelected = transactions.length > 0 && visibleSelectedIds.length === transactions.length

  function formatDaySum(dayTransactions: Transaction[]) {
    const netAmount = calculateNetAmount(dayTransactions)
    return `${netAmount < 0 ? '−' : '+'}${formatMoney(Math.abs(netAmount), primaryCurrency)}`
  }

  function toggleSelection(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (!next.delete(id)) next.add(id)
      return next
    })
  }

  function stopSelecting() {
    setIsSelecting(false)
    setSelectedIds(new Set())
  }

  function deleteSelected() {
    onDeleteTransactions(visibleSelectedIds)
    stopSelecting()
  }

  return (
    <section className="space-y-3" aria-label={t.entries.title}>
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="font-semibold">{t.entries.title}</h2>
        <div className="-my-2 -mr-2 flex items-center text-sm font-medium text-indigo-600 dark:text-indigo-400">
          {isSelecting && (
            <button
              className={TEXT_BUTTON}
              onClick={() => setSelectedIds(areAllSelected ? new Set() : new Set(transactions.map((transaction) => transaction.id)))}
            >
              {areAllSelected ? t.entries.selectNone : t.entries.selectAll}
            </button>
          )}
          {transactions.length > 0 && (
            <button className={TEXT_BUTTON} onClick={isSelecting ? stopSelecting : () => setIsSelecting(true)}>
              {isSelecting ? t.common.done : t.entries.select}
            </button>
          )}
        </div>
      </div>

      {transactionsByDay.length === 0 && emptyState}

      {transactionsByDay.length > 0 && (
        <div className="card space-y-3 px-2! py-3!">
          {transactionsByDay.map(([day, dayTransactions]) => (
            <div key={day}>
              <div className="text-muted flex justify-between px-3 pb-0.5 text-xs font-medium">
                <h3>{formatDayLabel(day)}</h3>
                {/* Bei nur einem Eintrag stünde derselbe Betrag zweimal da */}
                {dayTransactions.length > 1 && <span className="tabular-nums">{formatDaySum(dayTransactions)}</span>}
              </div>
              {dayTransactions.map((transaction) => (
                <TransactionRow
                  key={transaction.id}
                  transaction={transaction}
                  category={transaction.categoryId ? categoriesById.get(transaction.categoryId) : undefined}
                  selection={isSelecting ? { isSelected: selectedIds.has(transaction.id) } : null}
                  onClick={() => (isSelecting ? toggleSelection(transaction.id) : onSelectTransaction(transaction))}
                  onDelete={() => onDeleteTransactions([transaction.id])}
                />
              ))}
            </div>
          ))}
        </div>
      )}

      {isSelecting && (
        <div className="sticky bottom-28 z-30 flex items-center justify-between gap-3 rounded-2xl bg-white/90 p-3 shadow-lg ring-1 ring-black/5 backdrop-blur-xl lg:bottom-6 dark:bg-slate-900/90 dark:ring-white/10">
          <span className="pl-1 text-sm text-muted">{t.entries.selectedCount(visibleSelectedIds.length)}</span>
          <button onClick={deleteSelected} disabled={visibleSelectedIds.length === 0} className="btn-danger px-5! disabled:opacity-40">
            {t.common.delete}
          </button>
        </div>
      )}
    </section>
  )
}

interface TransactionRowProps {
  transaction: Transaction
  category?: Category
  /** null = normale Ansicht, sonst Auswahlmodus */
  selection: { isSelected: boolean } | null
  onClick: () => void
  onDelete: () => void
}

function TransactionRow({ transaction, category, selection, onClick, onDelete }: TransactionRowProps) {
  const { t } = useI18n()
  const { distance, isSwiping, swipeHandlers } = useSwipe({
    axis: 'x',
    isEnabled: !selection,
    onSwipeEnd: (swipedDistance) => {
      if (swipedDistance <= -DELETE_SWIPE_DISTANCE) onDelete()
    },
  })
  const offset = Math.min(0, distance)

  return (
    <div data-swipe-row className="relative touch-pan-y overflow-hidden rounded-2xl" {...swipeHandlers}>
      <div
        aria-hidden
        className={`absolute inset-0 flex items-center justify-end rounded-2xl px-5 text-sm font-semibold text-white transition-colors ${
          offset <= -DELETE_SWIPE_DISTANCE ? 'bg-rose-600' : 'bg-rose-400'
        } ${offset === 0 ? 'invisible' : ''}`}
      >
        {t.common.delete}
      </div>
      <TransactionRowButton
        transaction={transaction}
        category={category}
        selection={selection}
        onClick={onClick}
        style={{ transform: `translateX(${offset}px)`, transition: isSwiping ? 'none' : 'transform 200ms ease-out' }}
      />
    </div>
  )
}

function TransactionRowButton({
  transaction,
  category,
  selection,
  onClick,
  style,
}: Omit<TransactionRowProps, 'onDelete'> & { style: CSSProperties }) {
  const { t, formatMoney } = useI18n()
  const categoryName = category?.name ?? t.common.uncategorized
  const isIncome = transaction.kind === 'income'
  const label = transaction.note || categoryName
  return (
    <button
      style={style}
      onClick={onClick}
      role={selection ? 'checkbox' : undefined}
      aria-checked={selection ? selection.isSelected : undefined}
      aria-label={selection ? label : undefined}
      className={`relative flex w-full items-center gap-3 rounded-2xl bg-white px-3 py-2 text-left hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/50 ${selection?.isSelected ? 'bg-indigo-50! dark:bg-indigo-500/10!' : ''}`}
    >
      {selection && <SelectionMark isSelected={selection.isSelected} />}
      <CategoryIcon category={category} size="small" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{label}</p>
        {transaction.note && <p className="truncate text-xs text-muted">{categoryName}</p>}
      </div>
      <span className="shrink-0 text-right tabular-nums">
        <span className={`block font-semibold ${isIncome ? 'text-emerald-700 dark:text-emerald-400' : ''}`}>
          {isIncome ? '+' : '−'}
          {formatMoney(transaction.amount, transaction.currency)}
        </span>
        {transaction.original && (
          <span className="block text-xs text-muted">{formatMoney(transaction.original.amount, transaction.original.currency)}</span>
        )}
      </span>
    </button>
  )
}

function SelectionMark({ isSelected }: { isSelected: boolean }) {
  return (
    <span
      aria-hidden
      className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-xs text-white ${
        isSelected ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300 dark:border-slate-600'
      }`}
    >
      {isSelected && '✓'}
    </span>
  )
}
