import { usePrimaryCurrency } from '../../data/store'
import type { BudgetAlert } from '../../domain/statistics'
import { useI18n } from '../../i18n/useI18n'
import { CategoryIcon } from '../../ui/CategoryIcon'

interface BudgetAlertsProps {
  alerts: BudgetAlert[]
}

/** Hinweis auf Kategorien, deren Monatsbudget fast aufgebraucht oder überschritten ist */
export function BudgetAlerts({ alerts }: BudgetAlertsProps) {
  const { t, formatMoney, formatPercent } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const hasExceeded = alerts.some(({ status }) => status.isExceeded)
  return (
    <section
      aria-label={t.month.budgetAlerts}
      className={`card space-y-2 ring-1! ${hasExceeded ? 'ring-rose-300! dark:ring-rose-500/40!' : 'ring-amber-300! dark:ring-amber-500/40!'}`}
    >
      <h2 className="font-semibold">⚠️ {hasExceeded ? t.month.budgetExceeded : t.month.budgetAlmostUsed}</h2>
      <ul className="space-y-2">
        {alerts.map(({ summary, status }) => (
          <li key={summary.id} className="flex items-center gap-3">
            <CategoryIcon category={summary.category} size="small" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{summary.category?.name ?? t.common.uncategorized}</p>
              <p className={`text-xs ${status.isExceeded ? 'text-rose-600 dark:text-rose-400' : 'text-amber-700 dark:text-amber-400'}`}>
                {status.isExceeded
                  ? t.month.overBudget(formatMoney(-status.remaining, primaryCurrency))
                  : t.month.budgetUsed(formatPercent(status.usedRatio), formatMoney(status.remaining, primaryCurrency))}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
