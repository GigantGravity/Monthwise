import type { ReactNode } from 'react'
import { usePrimaryCurrency } from '../../data/store'
import type { MonthComparison, Totals } from '../../domain/statistics'
import { useI18n } from '../../i18n/useI18n'

interface MonthSummaryProps {
  totals: Totals
  comparison: MonthComparison | null
  /** Ring mit der Summe der Ausgaben */
  ring: ReactNode
}

/** Ring mit den Ausgaben, daneben Einnahmen und Rest, darunter der Vergleich mit dem Vormonat */
export function MonthSummary({ totals, comparison, ring }: MonthSummaryProps) {
  const { t, formatMoney, formatPercent, formatMonthLabel } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  return (
    <section aria-label={t.month.total}>
      <div className="flex items-center justify-center gap-5 sm:gap-10">
        {ring}
        <dl className="min-w-0 space-y-4">
          <Figure label={t.common.incomes} value={formatMoney(totals.income, primaryCurrency)} />
          <Figure label={t.month.left} value={formatMoney(totals.balance, primaryCurrency)} isNegative={totals.balance < 0} />
        </dl>
      </div>
      {comparison && (
        <p className="text-muted mt-4 text-center text-sm text-balance">
          {t.month.comparedToPrevious(
            formatPercent(Math.abs(comparison.changeRatio)),
            Math.sign(Math.round(comparison.changeRatio * 100)),
            formatMonthLabel(comparison.previousMonth),
            comparison.untilDay,
          )}
        </p>
      )}
    </section>
  )
}

function Figure({ label, value, isNegative = false }: { label: string; value: string; isNegative?: boolean }) {
  return (
    <div>
      <dt className="text-muted text-xs">{label}</dt>
      <dd className={`font-semibold tabular-nums ${isNegative ? 'text-rose-700 dark:text-rose-400' : ''}`}>{value}</dd>
    </div>
  )
}
