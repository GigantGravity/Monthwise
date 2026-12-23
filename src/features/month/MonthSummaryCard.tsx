import { usePrimaryCurrency } from '../../data/store'
import { calculateChangeRatio, type Totals } from '../../domain/statistics'
import { useI18n } from '../../i18n/useI18n'

interface MonthSummaryCardProps {
  totals: Totals
  previousTotals: Totals
}

export function MonthSummaryCard({ totals, previousTotals }: MonthSummaryCardProps) {
  const { t, formatMoney, formatPercent } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const expenseChange = calculateChangeRatio(totals.expense, previousTotals.expense)
  return (
    <section className="card bg-linear-to-br! from-indigo-600 to-violet-600 text-white ring-0!" aria-label={t.month.total}>
      <p className="text-sm text-white/70">{t.common.expenses}</p>
      <p className="mt-1 text-4xl font-bold tracking-tight" data-testid="month-expense-total">
        {formatMoney(totals.expense, primaryCurrency)}
      </p>
      {expenseChange !== null && (
        <p className="mt-1 text-sm text-white/80">
          {expenseChange > 0 ? '▲' : '▼'}{' '}
          {t.month.comparedToPrevious(formatPercent(Math.abs(expenseChange)), formatMoney(previousTotals.expense, primaryCurrency))}
        </p>
      )}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <SummaryTile label={t.common.incomes} value={formatMoney(totals.income, primaryCurrency)} />
        <SummaryTile label={t.month.left} value={formatMoney(totals.balance, primaryCurrency)} isNegative={totals.balance < 0} />
      </div>
    </section>
  )
}

function SummaryTile({ label, value, isNegative = false }: { label: string; value: string; isNegative?: boolean }) {
  return (
    <div className="rounded-2xl bg-white/10 p-3">
      <p className="text-xs text-white/70">{label}</p>
      <p className={`text-lg font-semibold ${isNegative ? 'text-rose-200' : ''}`}>{value}</p>
    </div>
  )
}
