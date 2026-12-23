import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { usePrimaryCurrency } from '../../data/store'
import { calculateNetAmount, groupByDay } from '../../domain/statistics'
import type { Category, Transaction } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { isSwipeHintNeeded, rememberSwipeHintSeen } from './swipeHint'
import { TransactionRow } from './TransactionRow'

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

  const [isSwipeHintShown, setIsSwipeHintShown] = useState(isSwipeHintNeeded)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousCount = useRef(transactions.length)

  // Nach dem Löschen oder Zurückholen gibt es das bediente Element nicht mehr. Ohne neuen Fokus
  // müsste man mit der Tastatur wieder am Seitenanfang beginnen.
  useEffect(() => {
    if (previousCount.current === transactions.length) return
    previousCount.current = transactions.length
    if (document.activeElement === document.body) headingRef.current?.focus({ preventScroll: true })
  }, [transactions.length])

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

  function dismissSwipeHint() {
    rememberSwipeHintSeen()
    setIsSwipeHintShown(false)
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
        <h2 ref={headingRef} tabIndex={-1} className="font-semibold outline-none">
          {t.entries.title}
        </h2>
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

      {isSwipeHintShown && transactions.length > 0 && !isSelecting && (
        <p className="text-muted flex items-center justify-between gap-2 px-1 text-sm">
          {t.entries.swipeHint}
          <button className={`${TEXT_BUTTON} -mr-1 shrink-0 font-medium text-indigo-600 dark:text-indigo-400`} onClick={dismissSwipeHint}>
            {t.entries.swipeHintSeen}
          </button>
        </p>
      )}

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
                  onDelete={() => {
                    dismissSwipeHint()
                    onDeleteTransactions([transaction.id])
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      )}

      {isSelecting && (
        <div
          data-selection-bar
          className="sticky bottom-28 z-30 flex items-center justify-between gap-3 rounded-2xl bg-white/90 p-3 shadow-lg ring-1 ring-black/5 backdrop-blur-xl lg:bottom-6 dark:bg-slate-900/90 dark:ring-white/10"
        >
          <span className="pl-1 text-sm text-muted">{t.entries.selectedCount(visibleSelectedIds.length)}</span>
          <button onClick={deleteSelected} disabled={visibleSelectedIds.length === 0} className="btn-danger px-5! disabled:opacity-40">
            {t.common.delete}
          </button>
        </div>
      )}
    </section>
  )
}
