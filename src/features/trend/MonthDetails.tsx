import { usePrimaryCurrency } from '../../data/store'
import { getCurrentMonthKey } from '../../domain/date'
import { useI18n } from '../../i18n/useI18n'
import type { MonthColumn } from './MonthlyChart'

interface MonthDetailsProps {
  column: MonthColumn
  onOpenMonth: () => void
}

/** Beträge des gewählten Monats. Erst von hier geht es in den Monat, damit ein Tipp ins Diagramm nicht wegführt. */
export function MonthDetails({ column, onOpenMonth }: MonthDetailsProps) {
  const { t, formatMoney, formatMonthLabel } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const { month, expense, income } = column
  return (
    <div className="mt-3 rounded-2xl bg-slate-50 p-3 pl-4 dark:bg-slate-800/50" data-testid="trend-month">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">
          <span className="block capitalize">{formatMonthLabel(month)}</span>
          {month === getCurrentMonthKey() && <span className="text-muted block text-xs font-normal">{t.trend.ongoing}</span>}
        </h3>
        <button
          onClick={onOpenMonth}
          className="-my-1 min-h-11 shrink-0 rounded-xl px-2 text-sm font-medium text-indigo-600 hover:bg-black/5 dark:text-indigo-400 dark:hover:bg-white/10"
        >
          {t.trend.openMonth}
        </button>
      </div>
      <dl className="mt-1 flex flex-wrap gap-x-6 gap-y-1">
        <Figure label={t.common.expenses} value={formatMoney(expense, primaryCurrency)} />
        {income !== null && <Figure label={t.common.incomes} value={formatMoney(income, primaryCurrency)} />}
      </dl>
    </div>
  )
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted text-xs">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  )
}
