import { useMemo, useState } from 'react'
import { useFinanceState, usePrimaryCurrency } from '../../data/store'
import { getTodayISO } from '../../domain/date'
import {
  calculateSavingsGoalProgress,
  calculateSavingsPlan,
  findSavingsGoalBookings,
  resolveSavingsGoalIcon,
} from '../../domain/savingsGoals'
import type { SavingsGoal, Transaction } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { CategoryIcon } from '../../ui/CategoryIcon'
import { ProgressBar } from '../../ui/ProgressBar'
import { RichText } from '../../ui/RichText'
import { SavingsGoalBookings } from './SavingsGoalBookings'

const PROGRESS_COLOR = '#6366f1'
const REACHED_COLOR = '#10b981'
const TEXT_BUTTON = 'min-h-11 rounded-xl px-2 text-sm font-medium text-indigo-600 dark:text-indigo-400'

interface SavingsGoalCardProps {
  savingsGoal: SavingsGoal
  /** Startbetrag plus gebuchte Beträge */
  savedAmount: number
  onEdit: () => void
  onDeposit: () => void
  onEditTransaction: (transaction: Transaction) => void
}

export function SavingsGoalCard({ savingsGoal, savedAmount, onEdit, onDeposit, onEditTransaction }: SavingsGoalCardProps) {
  const { t, formatMoney, formatPercent } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const transactions = useFinanceState((state) => state.transactions)
  const bookings = useMemo(() => findSavingsGoalBookings(transactions, savingsGoal.id), [transactions, savingsGoal.id])
  const [isOpen, setIsOpen] = useState(false)
  const progress = calculateSavingsGoalProgress(savingsGoal.targetAmount, savedAmount)
  return (
    <article className="card pb-3!" aria-label={t.goals.goal(savingsGoal.name)}>
      <div className="flex items-start gap-3">
        <CategoryIcon category={{ icon: resolveSavingsGoalIcon(savingsGoal.icon) }} />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold wrap-anywhere">{savingsGoal.name}</h2>
          <p className="text-muted text-sm tabular-nums">
            <RichText
              text={t.goals.savedOfTarget(
                formatMoney(savedAmount, primaryCurrency),
                formatMoney(savingsGoal.targetAmount, primaryCurrency),
              )}
              boldClassName="text-slate-900 dark:text-slate-100"
            />
          </p>
        </div>
        <button onClick={onEdit} aria-label={t.goals.edit(savingsGoal.name)} className={`${TEXT_BUTTON} -mr-2 -mt-2.5 shrink-0`}>
          {t.goals.editShort}
        </button>
      </div>

      <div className="mb-2 mt-3">
        <ProgressBar ratio={progress.ratio} color={progress.isReached ? REACHED_COLOR : PROGRESS_COLOR} />
      </div>
      <div className="flex justify-between gap-3 text-sm tabular-nums">
        {progress.isReached ? (
          <p className="font-medium text-emerald-700 dark:text-emerald-400">✓ {t.goals.reached}</p>
        ) : (
          <p className="text-muted">{t.goals.remaining(formatMoney(progress.remaining, primaryCurrency))}</p>
        )}
        <span className="text-muted font-semibold">{formatPercent(Math.min(progress.ratio, 1))}</span>
      </div>
      <SavingsPlanLine targetDate={savingsGoal.targetDate} remaining={progress.remaining} />
      {savedAmount < 0 && <p className="mt-1 text-sm text-pretty text-rose-700 dark:text-rose-400">{t.goals.overdrawn}</p>}

      <div className="mt-2 flex items-center justify-between gap-3">
        {bookings.length > 0 ? (
          <button onClick={() => setIsOpen((current) => !current)} aria-expanded={isOpen} className={`${TEXT_BUTTON} -ml-2`}>
            {isOpen ? t.goals.hideBookings : t.goals.showBookings(bookings.length)}
          </button>
        ) : (
          <p className="text-muted text-sm">{t.goals.noBookings}</p>
        )}
        <button onClick={onDeposit} className="btn-ghost min-h-11 shrink-0 py-2! text-sm">
          {t.goals.book}
        </button>
      </div>
      {isOpen && bookings.length > 0 && (
        <SavingsGoalBookings bookings={bookings} startAmount={savingsGoal.savedAmount} onSelect={onEditTransaction} />
      )}
    </article>
  )
}

/** Was im Monat nötig ist, damit das Ziel rechtzeitig erreicht wird */
function SavingsPlanLine({ targetDate, remaining }: { targetDate: string | null; remaining: number }) {
  const { t, formatMoneyRounded, formatMonthLabel } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const plan = calculateSavingsPlan(remaining, targetDate, getTodayISO())
  if (!plan || !targetDate) return null
  const month = formatMonthLabel(targetDate.slice(0, 7))
  return (
    <p className="text-muted mt-1 text-sm tabular-nums">
      {plan.monthlyAmount === null ? (
        t.goals.targetDatePassed(month)
      ) : (
        <RichText
          text={t.goals.monthlyPlan(formatMoneyRounded(plan.monthlyAmount, primaryCurrency), month)}
          boldClassName="text-slate-900 dark:text-slate-100"
        />
      )}
    </p>
  )
}
