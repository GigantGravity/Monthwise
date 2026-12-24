import { usePrimaryCurrency } from '../data/store'
import { calculateBudgetStatus } from '../domain/statistics'
import { useI18n } from '../i18n/useI18n'
import { ProgressBar } from './ProgressBar'

const BUDGET_COLORS = { ok: '#64748b', warning: '#d97706', exceeded: '#e11d48' }

interface BudgetLineProps {
  spent: number
  monthlyBudget: number
}

/** Der Balken zeigt immer das verbrauchte Budget, nie den Anteil am Monat (den zeigt der Ring) */
export function BudgetLine({ spent, monthlyBudget }: BudgetLineProps) {
  const { t, formatMoney } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const status = calculateBudgetStatus(spent, monthlyBudget)
  if (!status) return null
  const level = status.isExceeded ? 'exceeded' : status.isWarning ? 'warning' : 'ok'
  const levelClassName = {
    ok: 'text-muted',
    warning: 'font-medium text-amber-800 dark:text-amber-400',
    exceeded: 'font-medium text-rose-700 dark:text-rose-400',
  }[level]
  return (
    <>
      <span className="my-1.5 block">
        <ProgressBar ratio={status.usedRatio} color={BUDGET_COLORS[level]} />
      </span>
      <span className="flex flex-wrap justify-between gap-x-2 text-xs">
        <span className="text-muted">{t.month.ofBudget(formatMoney(monthlyBudget, primaryCurrency))}</span>
        <span className={levelClassName}>
          {status.isExceeded
            ? t.month.overBudget(formatMoney(-status.remaining, primaryCurrency))
            : t.month.budgetLeft(formatMoney(status.remaining, primaryCurrency))}
        </span>
      </span>
    </>
  )
}
