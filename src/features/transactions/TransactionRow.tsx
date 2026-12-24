import { useRef, type RefObject } from 'react'
import type { Category, Transaction } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { CategoryIcon } from '../../ui/CategoryIcon'
import { useSwipe } from '../../ui/useSwipe'

/** Ab dieser Strecke (in Pixeln) nach links wird beim Loslassen gelöscht */
const DELETE_SWIPE_DISTANCE = 90
const LEFT_ONLY = { min: -Infinity, max: 0 }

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
  const deleteAreaRef = useRef<HTMLDivElement>(null)
  const { swipeRef, swipeHandlers } = useSwipe<HTMLButtonElement>({
    axis: 'x',
    bounds: LEFT_ONLY,
    completionDistance: DELETE_SWIPE_DISTANCE,
    isEnabled: !selection,
    onComplete: onDelete,
    onMove: (position) => {
      deleteAreaRef.current?.toggleAttribute('data-open', position < 0)
      deleteAreaRef.current?.toggleAttribute('data-ready', position <= -DELETE_SWIPE_DISTANCE)
    },
  })

  return (
    <div data-swipe-row className="relative touch-pan-y overflow-hidden rounded-2xl" {...swipeHandlers}>
      <div
        ref={deleteAreaRef}
        aria-hidden
        className="invisible absolute inset-0 flex items-center justify-end rounded-2xl bg-rose-400 px-5 text-sm font-semibold text-white transition-colors data-open:visible data-ready:bg-rose-600"
      >
        {t.common.delete}
      </div>
      <TransactionRowButton transaction={transaction} category={category} selection={selection} onClick={onClick} buttonRef={swipeRef} />
    </div>
  )
}

function TransactionRowButton({
  transaction,
  category,
  selection,
  onClick,
  buttonRef,
}: Omit<TransactionRowProps, 'onDelete'> & { buttonRef: RefObject<HTMLButtonElement | null> }) {
  const { t, formatMoney, formatShortDate } = useI18n()
  const categoryName = category?.name ?? t.common.uncategorized
  const isIncome = transaction.kind === 'income'
  const label = transaction.note || categoryName
  const amountText = `${isIncome ? '+' : '−'}${formatMoney(transaction.amount, transaction.currency)}`
  return (
    <button
      ref={buttonRef}
      onClick={onClick}
      role={selection ? 'checkbox' : undefined}
      aria-checked={selection ? selection.isSelected : undefined}
      // Gedrückt nur einfärben, nicht durchscheinen lassen: beim Wischen liegt die rote Löschfläche dahinter
      // Datum und Betrag unterscheiden gleichnamige Einträge
      aria-label={selection ? `${label}, ${formatShortDate(transaction.date)}, ${amountText}` : undefined}
      className={`relative flex w-full flex-wrap items-center gap-x-3 rounded-2xl bg-white px-3 py-2 text-left hover:bg-slate-50 active:bg-slate-100 active:opacity-100! dark:bg-slate-900 dark:hover:bg-slate-800 dark:active:bg-slate-800 ${selection?.isSelected ? 'bg-indigo-50! dark:bg-indigo-500/10!' : ''}`}
    >
      {selection && <SelectionMark isSelected={selection.isSelected} />}
      <CategoryIcon category={category} size="small" />
      {/* Bei sehr großer Schrift rutscht der Betrag unter den Namen, statt ihn zu verdrängen */}
      <div className="min-w-16 flex-1">
        <p dir="auto" className="truncate text-left font-medium">
          {label}
        </p>
        {transaction.note && (
          <p dir="auto" className="truncate text-left text-xs text-muted">
            {categoryName}
          </p>
        )}
      </div>
      <span className="ml-auto shrink-0 text-right tabular-nums">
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
