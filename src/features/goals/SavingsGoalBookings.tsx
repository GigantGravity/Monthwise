import { useState } from 'react'
import { usePrimaryCurrency } from '../../data/store'
import type { Transaction } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'

/** So viele Buchungen stehen direkt da, ältere erst auf Wunsch */
const VISIBLE_COUNT = 5

interface SavingsGoalBookingsProps {
  /** Neueste zuerst */
  bookings: Transaction[]
  /** Betrag von vor der App */
  startAmount: number
  onSelect: (booking: Transaction) => void
}

/** Ein- und Auszahlungen eines Sparziels, antippen öffnet den Eintrag */
export function SavingsGoalBookings({ bookings, startAmount, onSelect }: SavingsGoalBookingsProps) {
  const { t, formatMoney, formatFullDate } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const [isShowingAll, setIsShowingAll] = useState(false)
  const visibleBookings = isShowingAll ? bookings : bookings.slice(0, VISIBLE_COUNT)
  return (
    <div className="mt-2 border-t border-slate-200 pt-1 text-sm tabular-nums dark:border-slate-800">
      <ul>
        {visibleBookings.map((booking) => {
          const isDeposit = booking.kind === 'expense'
          return (
            <li key={booking.id}>
              <button
                onClick={() => onSelect(booking)}
                className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-xl px-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span>
                  <span className="block">{isDeposit ? t.goals.depositEntry : t.goals.withdrawalEntry}</span>
                  <span className="text-muted block text-xs">{formatFullDate(booking.date)}</span>
                </span>
                <span className={`font-semibold ${isDeposit ? 'text-emerald-700 dark:text-emerald-400' : ''}`}>
                  {isDeposit ? '+' : '−'}
                  {formatMoney(booking.amount, booking.currency)}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {visibleBookings.length < bookings.length && (
        <button onClick={() => setIsShowingAll(true)} className="min-h-11 font-medium text-indigo-600 dark:text-indigo-400">
          {t.goals.showAllBookings(bookings.length)}
        </button>
      )}
      {startAmount > 0 && (
        <p className="text-muted flex min-h-11 items-center justify-between gap-3">
          <span>{t.goals.startAmount}</span>
          <span>{formatMoney(startAmount, primaryCurrency)}</span>
        </p>
      )}
    </div>
  )
}
