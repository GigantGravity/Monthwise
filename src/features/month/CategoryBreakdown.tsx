import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts'
import { usePrimaryCurrency } from '../../data/store'
import { calculateBudgetStatus, type CategorySummary } from '../../domain/statistics'
import { useI18n } from '../../i18n/useI18n'
import { CategoryIcon, getCategoryColor } from '../../ui/CategoryIcon'
import { ProgressBar } from '../../ui/ProgressBar'

const OVER_BUDGET_COLOR = '#ef4444'
const BUDGET_WARNING_COLOR = '#f59e0b'

interface CategoryBreakdownProps {
  summaries: CategorySummary[]
  selectedCategoryKey: string | null
  onToggleCategory: (categoryKey: string) => void
}

/** Ringdiagramm + Liste: wofür wurde wie viel ausgegeben */
export function CategoryBreakdown({ summaries, selectedCategoryKey, onToggleCategory }: CategoryBreakdownProps) {
  const { t, formatMoney } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const total = summaries.reduce((sum, summary) => sum + summary.total, 0)
  const selected = summaries.find((summary) => summary.id === selectedCategoryKey)

  return (
    <section className="card">
      <h2 className="mb-2 font-semibold">{t.month.breakdown}</h2>
      <div className="relative mx-auto h-52 w-52">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={summaries}
              dataKey="total"
              innerRadius="68%"
              outerRadius="100%"
              paddingAngle={2}
              cornerRadius={6}
              stroke="none"
              isAnimationActive={false}
              onClick={(_slice, index) => onToggleCategory(summaries[index].id)}
            >
              {summaries.map((summary) => (
                <Cell
                  key={summary.id}
                  fill={getCategoryColor(summary.category)}
                  opacity={selectedCategoryKey && selectedCategoryKey !== summary.id ? 0.25 : 1}
                  className="cursor-pointer outline-none"
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-xs text-slate-500">{selected ? (selected.category?.name ?? t.common.uncategorized) : t.month.all}</p>
            <p className="text-lg font-bold">{formatMoney(selected?.total ?? total, primaryCurrency)}</p>
          </div>
        </div>
      </div>

      <ul className="mt-4 space-y-1">
        {summaries.map((summary) => (
          <li key={summary.id}>
            <CategorySummaryRow
              summary={summary}
              isSelected={summary.id === selectedCategoryKey}
              onClick={() => onToggleCategory(summary.id)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

function CategorySummaryRow({ summary, isSelected, onClick }: { summary: CategorySummary; isSelected: boolean; onClick: () => void }) {
  const { t, formatMoney, formatPercent } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const budgetStatus = calculateBudgetStatus(summary.total, summary.category?.monthlyBudget ?? null)
  const barColor = budgetStatus?.isExceeded
    ? OVER_BUDGET_COLOR
    : budgetStatus?.isWarning
      ? BUDGET_WARNING_COLOR
      : getCategoryColor(summary.category)
  return (
    <button
      onClick={onClick}
      aria-pressed={isSelected}
      className={`w-full rounded-2xl px-2 py-2 text-left transition ${isSelected ? 'bg-slate-100 dark:bg-slate-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
    >
      <div className="flex items-center gap-3">
        <CategoryIcon category={summary.category} />
        <div className="min-w-0 flex-1">
          <div className="flex justify-between gap-2">
            <span className="truncate font-medium">{summary.category?.name ?? t.common.uncategorized}</span>
            <span className="font-semibold tabular-nums">{formatMoney(summary.total, primaryCurrency)}</span>
          </div>
          <div className="mt-1.5">
            <ProgressBar ratio={budgetStatus?.usedRatio ?? summary.share} color={barColor} />
          </div>
          <div className="mt-1 flex justify-between text-xs text-slate-500">
            <span>
              {formatPercent(summary.share)} · {t.month.entryCount(summary.count)}
            </span>
            {budgetStatus && (
              <span
                className={
                  budgetStatus.isExceeded
                    ? 'font-medium text-rose-500'
                    : budgetStatus.isWarning
                      ? 'font-medium text-amber-600 dark:text-amber-400'
                      : ''
                }
              >
                {budgetStatus.isExceeded
                  ? t.month.overBudget(formatMoney(-budgetStatus.remaining, primaryCurrency))
                  : t.month.budgetLeft(formatMoney(budgetStatus.remaining, primaryCurrency))}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  )
}
