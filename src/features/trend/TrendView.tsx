import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useFinanceState, usePrimaryCurrency } from '../../data/store'
import { getCurrentMonthKey, listMonthsUntil, type MonthKey } from '../../domain/date'
import { calculateSavingsRate, calculateTotals, filterByMonth, summarizeByCategory } from '../../domain/statistics'
import { useCategories, useI18n } from '../../i18n/useI18n'
import { CategoryIcon, getCategoryColor } from '../../ui/CategoryIcon'
import { ProgressBar } from '../../ui/ProgressBar'
import { RichText } from '../../ui/RichText'
import { SegmentedControl } from '../../ui/SegmentedControl'

const RANGES_IN_MONTHS = [6, 12, 24]
const EXPENSE_COLOR = '#6366f1'
const INCOME_COLOR = '#34d399'

const average = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0)

export function TrendView({ onSelectMonth }: { onSelectMonth: (month: MonthKey) => void }) {
  const { t, formatMoney, formatMoneyRounded, formatPercent, formatMonthLabel, formatShortMonthLabel } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const transactions = useFinanceState((state) => state.transactions)
  const categories = useCategories()
  const [rangeInMonths, setRangeInMonths] = useState('12')

  const months = useMemo(() => listMonthsUntil(getCurrentMonthKey(), Number(rangeInMonths)), [rangeInMonths])
  const monthlyTotals = useMemo(
    () => months.map((month) => ({ month, label: formatShortMonthLabel(month), ...calculateTotals(filterByMonth(transactions, month)) })),
    [months, transactions, formatShortMonthLabel],
  )
  const transactionsInRange = useMemo(
    () => transactions.filter((transaction) => transaction.date >= `${months[0]}-01`),
    [transactions, months],
  )
  const monthsWithEntries = monthlyTotals.filter((totals) => totals.expense || totals.income)
  const averageExpense = average(monthsWithEntries.map((totals) => totals.expense))
  const averageIncome = average(monthsWithEntries.map((totals) => totals.income))
  const savingsRate = calculateSavingsRate({ income: averageIncome, expense: averageExpense })
  const categorySummaries = summarizeByCategory(transactionsInRange, categories)
  const mostExpensiveMonth = [...monthsWithEntries].sort((a, b) => b.expense - a.expense)[0]

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-4 pt-2">
        <h1 className="text-2xl font-bold">{t.trend.title}</h1>
        <div className="w-44">
          <SegmentedControl
            options={RANGES_IN_MONTHS.map((months) => ({ value: String(months), label: t.trend.range(months) }))}
            value={rangeInMonths}
            onChange={setRangeInMonths}
            size="small"
          />
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:max-w-xl">
        <StatTile label={t.trend.averageExpenses} value={formatMoney(averageExpense, primaryCurrency)} />
        <StatTile label={t.trend.averageSavingsRate} value={savingsRate === null ? '–' : formatPercent(savingsRate)} />
      </div>

      <div className="space-y-4 lg:grid lg:grid-cols-3 lg:items-start lg:gap-6 lg:space-y-0">
        <section className="card lg:col-span-2">
          <div className="mb-3 flex items-center gap-4 text-xs text-slate-500">
            <LegendItem color={EXPENSE_COLOR} label={t.common.expenses} />
            <LegendItem color={INCOME_COLOR} label={t.common.incomes} />
          </div>
          <div className="h-64 lg:h-96">
            <ResponsiveContainer>
              <BarChart data={monthlyTotals} margin={{ left: -12, right: 4 }}>
                <CartesianGrid vertical={false} strokeOpacity={0.15} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={11} interval={months.length > 12 ? 2 : 0} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  tickFormatter={(amount: number) => formatMoneyRounded(amount, primaryCurrency)}
                  width={64}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(99,102,241,0.08)' }}
                  formatter={(value, name) => [
                    formatMoney(Number(value), primaryCurrency),
                    name === 'expense' ? t.common.expenses : t.common.incomes,
                  ]}
                  labelFormatter={(_label, payload) => (payload?.[0] ? formatMonthLabel(payload[0].payload.month) : '')}
                  contentStyle={{ borderRadius: 16, border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,.12)' }}
                />
                <Bar
                  dataKey="expense"
                  fill={EXPENSE_COLOR}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={22}
                  onClick={(bar) => onSelectMonth(bar.payload.month)}
                  className="cursor-pointer"
                />
                <Bar
                  dataKey="income"
                  fill={INCOME_COLOR}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={22}
                  onClick={(bar) => onSelectMonth(bar.payload.month)}
                  className="cursor-pointer"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {mostExpensiveMonth && (
            <p className="mt-2 text-xs text-slate-500">
              <RichText
                text={t.trend.mostExpensiveMonth(
                  formatMonthLabel(mostExpensiveMonth.month),
                  formatMoney(mostExpensiveMonth.expense, primaryCurrency),
                )}
                boldClassName="capitalize"
              />
            </p>
          )}
        </section>

        <section className="card">
          <h2 className="mb-3 font-semibold">{t.trend.topCategories(rangeInMonths)}</h2>
          {categorySummaries.length === 0 && <p className="text-sm text-slate-500">{t.trend.noData}</p>}
          <ul className="space-y-3">
            {categorySummaries.map((summary) => (
              <li key={summary.id} className="flex items-center gap-3">
                <CategoryIcon category={summary.category} size="small" />
                <div className="flex-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-medium">{summary.category?.name ?? t.common.uncategorized}</span>
                    <span className="font-semibold tabular-nums">{formatMoney(summary.total, primaryCurrency)}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="flex-1">
                      <ProgressBar ratio={summary.share} color={getCategoryColor(summary.category)} />
                    </div>
                    <span className="w-28 text-right text-xs text-slate-500">
                      {t.trend.perMonth(formatMoney(summary.total / Math.max(1, monthsWithEntries.length), primaryCurrency))}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-4!">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-xl font-bold">{value}</p>
    </div>
  )
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <i className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  )
}
