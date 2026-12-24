import type { CSSProperties } from 'react'
import type { Category, Transaction } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { CategoryIcon } from '../../ui/CategoryIcon'
import { useSwipe } from '../../ui/useSwipe'

/** Ab dieser Strecke (in Pixeln) nach links wird beim Loslassen gelöscht */
const DELETE_SWIPE_DISTANCE = 90

interface TransactionRowProps {
  transaction: Transaction
  category?: Category
  /** null = normale Ansicht, sonst Auswahlmodus */
  selection: { isSelected: boolean } | null
  onClick: () => void
  onDelete: () => void
}

/** Eintrag in der Liste: antippen zum Bearbeiten, nach links wischen zum Löschen */
export function TransactionRow({ transaction, category, selection, onClick, onDelete }: TransactionRowProps) {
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
  const { t, formatMoney, formatShortDate } = useI18n()
  const categoryName = category?.name ?? t.common.uncategorized
  const isIncome = transaction.kind === 'income'
  const label = transaction.note || categoryName
  const amountText = `${isIncome ? '+' : '−'}${formatMoney(transaction.amount, transaction.currency)}`
  return (
    <button
      style={style}
      onClick={onClick}
      role={selection ? 'checkbox' : undefined}
      aria-checked={selection ? selection.isSelected : undefined}
      // Gedrückt nur einfärben, nicht durchscheinen lassen: beim Wischen liegt die rote Löschfläche dahinter
      // Datum und Betrag unterscheiden gleichnamige Einträge
      aria-label={selection ? `${label}, ${formatShortDate(transaction.date)}, ${amountText}` : undefined}
      className={`relative flex w-full items-center gap-3 rounded-2xl bg-white px-3 py-2 text-left hover:bg-slate-50 active:bg-slate-100 active:opacity-100! dark:bg-slate-900 dark:hover:bg-slate-800 dark:active:bg-slate-800 ${selection?.isSelected ? 'bg-indigo-50! dark:bg-indigo-500/10!' : ''}`}
    >
      {selection && <SelectionMark isSelected={selection.isSelected} />}
      <CategoryIcon category={category} size="small" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{label}</p>
        {transaction.note && <p className="truncate text-xs text-muted">{categoryName}</p>}
      </div>
      <span className="shrink-0 text-right tabular-nums">
        <span className={`block font-semibold ${isIncome ? 'text-emerald-700 dark:text-emerald-400' : ''}`}>{amountText}</span>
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
