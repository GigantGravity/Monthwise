import type { ComponentProps } from 'react'
import { takeNewestDays } from '../../domain/transactionSearch'
import { useI18n } from '../../i18n/useI18n'
import { TransactionList } from './TransactionList'

/** So viele Einträge erscheinen auf einmal. Tausende Zeilen würden die Bedienung spürbar bremsen. */
export const PAGE_SIZE = 100

interface PagedTransactionListProps extends ComponentProps<typeof TransactionList> {
  shownCount: number
  onShowMore: () => void
}

/** Zeigt zuerst nur die neuesten Tage, der Rest kommt per Knopf dazu */
export function PagedTransactionList({ transactions, shownCount, onShowMore, ...listProps }: PagedTransactionListProps) {
  const { t } = useI18n()
  const shownTransactions = takeNewestDays(transactions, shownCount)

  return (
    <div className="space-y-4">
      <TransactionList transactions={shownTransactions} {...listProps} />
      {shownTransactions.length < transactions.length && (
        <div className="space-y-2 text-center">
          <p className="text-muted text-sm">{t.entries.shownCount(shownTransactions.length, transactions.length)}</p>
          <button onClick={onShowMore} className="btn-outline w-full">
            {t.entries.showMore}
          </button>
        </div>
      )}
    </div>
  )
}
