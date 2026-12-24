import type { ReactNode } from 'react'
import { usePrimaryCurrency } from '../../data/store'
import type { MonthComparison, Totals } from '../../domain/statistics'
import { useI18n } from '../../i18n/useI18n'

/** Lange Beträge brauchen mehr Platz neben dem Ring. Reicht er nicht, stehen sie nebeneinander darunter. */
const LAYOUTS = {
  short: { row: '@max-[18rem]:flex-col', figures: '@max-[18rem]:flex @max-[18rem]:flex-wrap @max-[18rem]:justify-center' },
  medium: { row: '@max-[18.75rem]:flex-col', figures: '@max-[18.75rem]:flex @max-[18.75rem]:flex-wrap @max-[18.75rem]:justify-center' },
  long: { row: '@max-[21rem]:flex-col', figures: '@max-[21rem]:flex @max-[21rem]:flex-wrap @max-[21rem]:justify-center' },
}

function chooseLayout(amounts: string[]) {
  const longest = Math.max(...amounts.map((amount) => amount.length))
  return longest <= 11 ? LAYOUTS.short : longest <= 13 ? LAYOUTS.medium : LAYOUTS.long
}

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
  const income = formatMoney(totals.income, primaryCurrency)
  const balance = formatMoney(totals.balance, primaryCurrency)
  const layout = chooseLayout([income, balance])
  return (
    <section aria-label={t.month.total} className="@container">
      <div className={`flex items-center justify-center gap-5 @min-[24rem]:gap-10 ${layout.row}`}>
        {ring}
        <dl className={`grid max-w-full gap-x-8 gap-y-4 ${layout.figures}`}>
          <Figure label={t.common.incomes} value={income} />
          <Figure label={t.month.left} value={balance} isNegative={totals.balance < 0} />
        </dl>
      </div>
      {comparison && (
        <p className="text-muted mt-4 text-center text-sm text-balance">
          {comparison.isMuchMore
            ? t.month.muchMoreThanPrevious(formatMonthLabel(comparison.previousMonth), comparison.untilDay)
            : t.month.comparedToPrevious(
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
