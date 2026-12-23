import { usePrimaryCurrency } from '../../data/store'
import { formatMoney, formatPercent } from '../../domain/money'
import { calculateSavingsGoalProgress } from '../../domain/savingsGoals'
import type { SavingsGoal } from '../../domain/types'
import { ProgressBar } from '../../ui/ProgressBar'

const PROGRESS_COLOR = '#6366f1'
const REACHED_COLOR = '#10b981'

interface SavingsGoalCardProps {
  savingsGoal: SavingsGoal
  /** Startbetrag plus gebuchte Beträge */
  savedAmount: number
  onEdit: () => void
  onDeposit: () => void
}

export function SavingsGoalCard({ savingsGoal, savedAmount, onEdit, onDeposit }: SavingsGoalCardProps) {
  const primaryCurrency = usePrimaryCurrency()
  const progress = calculateSavingsGoalProgress(savingsGoal.targetAmount, savedAmount)
  return (
    <article className="card space-y-3" aria-label={`Sparziel ${savingsGoal.name}`}>
      <button onClick={onEdit} className="flex w-full items-center gap-3 text-left" aria-label={`${savingsGoal.name} bearbeiten`}>
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-2xl dark:bg-indigo-500/15">
          {savingsGoal.icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{savingsGoal.name}</p>
          <p className="text-sm text-slate-500">
            <b className="text-slate-700 tabular-nums dark:text-slate-200">{formatMoney(savedAmount, primaryCurrency)}</b> von{' '}
            <span className="tabular-nums">{formatMoney(savingsGoal.targetAmount, primaryCurrency)}</span>
          </p>
        </div>
        <span className="text-sm font-semibold tabular-nums text-slate-500">{formatPercent(Math.min(progress.ratio, 1))}</span>
      </button>
      <ProgressBar ratio={progress.ratio} color={progress.isReached ? REACHED_COLOR : PROGRESS_COLOR} />
      <div className="flex items-center justify-between gap-3">
        <p className={`text-sm ${progress.isReached ? 'font-medium text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
          {progress.isReached ? '🎉 Ziel erreicht' : `Noch ${formatMoney(progress.remaining, primaryCurrency)}`}
        </p>
        <button onClick={onDeposit} className="btn-ghost px-3! py-1.5! text-sm">
          Betrag buchen
        </button>
      </div>
    </article>
  )
}
