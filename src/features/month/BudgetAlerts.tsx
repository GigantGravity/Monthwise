import { usePrimaryCurrency } from '../../data/store'
import { formatMoney, formatPercent } from '../../domain/money'
import type { BudgetAlert } from '../../domain/statistics'
import { CategoryIcon, getCategoryName } from '../../ui/CategoryIcon'

interface BudgetAlertsProps {
  alerts: BudgetAlert[]
}

/** Hinweis auf Kategorien, deren Monatsbudget fast aufgebraucht oder überschritten ist */
export function BudgetAlerts({ alerts }: BudgetAlertsProps) {
  const primaryCurrency = usePrimaryCurrency()
  const hasExceeded = alerts.some(({ status }) => status.isExceeded)
  return (
    <section
      aria-label="Budget-Warnungen"
      className={`card space-y-2 ring-1! ${hasExceeded ? 'ring-rose-300! dark:ring-rose-500/40!' : 'ring-amber-300! dark:ring-amber-500/40!'}`}
    >
      <h2 className="font-semibold">{hasExceeded ? '⚠️ Budget überschritten' : '⚠️ Budget fast aufgebraucht'}</h2>
      <ul className="space-y-2">
        {alerts.map(({ summary, status }) => (
          <li key={summary.id} className="flex items-center gap-3">
            <CategoryIcon category={summary.category} size="small" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{getCategoryName(summary.category)}</p>
              <p className={`text-xs ${status.isExceeded ? 'text-rose-600 dark:text-rose-400' : 'text-amber-700 dark:text-amber-400'}`}>
                {status.isExceeded
                  ? `${formatMoney(-status.remaining, primaryCurrency)} über Budget`
                  : `${formatPercent(status.usedRatio)} verbraucht, noch ${formatMoney(status.remaining, primaryCurrency)}`}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
