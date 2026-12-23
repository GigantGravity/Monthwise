import { usePrimaryCurrency } from '../../data/store'
import { formatMoney, formatPercent } from '../../domain/money'
import { calculateChangeRatio, type Totals } from '../../domain/statistics'

interface MonthSummaryCardProps {
  totals: Totals
  previousTotals: Totals
}

export function MonthSummaryCard({ totals, previousTotals }: MonthSummaryCardProps) {
  const primaryCurrency = usePrimaryCurrency()
  const expenseChange = calculateChangeRatio(totals.expense, previousTotals.expense)
  return (
    <section className="card bg-linear-to-br! from-indigo-600 to-violet-600 text-white ring-0!" aria-label="Monatssumme">
      <p className="text-sm text-white/70">Ausgaben</p>
      <p className="mt-1 text-4xl font-bold tracking-tight" data-testid="month-expense-total">
        {formatMoney(totals.expense, primaryCurrency)}
      </p>
      {expenseChange !== null && (
        <p className="mt-1 text-sm text-white/80">
          {expenseChange > 0 ? '▲' : '▼'} {formatPercent(Math.abs(expenseChange))} zum Vormonat (
          {formatMoney(previousTotals.expense, primaryCurrency)})
        </p>
      )}
      <div className="mt-5 grid grid-cols-2 gap-3">
        <SummaryTile label="Einnahmen" value={formatMoney(totals.income, primaryCurrency)} />
        <SummaryTile label="Übrig" value={formatMoney(totals.balance, primaryCurrency)} isNegative={totals.balance < 0} />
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
