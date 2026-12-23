import { useState, type Ref } from 'react'
import { usePrimaryCurrency } from '../../data/store'
import { OTHER_CATEGORIES_COLOR } from '../../domain/categoryColors'
import type { MonthKey } from '../../domain/date'
import type { CategorySummary } from '../../domain/statistics'
import type { MonthTrend } from '../../domain/trend'
import { useI18n } from '../../i18n/useI18n'
import { getCategoryColor } from '../../ui/CategoryIcon'
import { RichText } from '../../ui/RichText'
import { MonthDetails } from './MonthDetails'
import { MonthlyChart, type MonthColumn } from './MonthlyChart'

interface TrendChartCardProps {
  ref: Ref<HTMLElement>
  monthTrends: MonthTrend[]
  /** Einzeln gezeigte Kategorien, alles Übrige erscheint als ein graues Stück */
  summaries: CategorySummary[]
  /** Gesetzt = nur die Entwicklung dieser Kategorie zeigen */
  selectedCategory: CategorySummary | null
  onShowAllCategories: () => void
  onOpenMonth: (month: MonthKey) => void
}

function buildColumn(trend: MonthTrend, summaries: CategorySummary[], selectedCategory: CategorySummary | null): MonthColumn {
  const toSegment = ({ id, category }: CategorySummary) => ({
    id,
    color: getCategoryColor(category),
    amount: trend.expenseByCategory.get(id) ?? 0,
  })
  if (selectedCategory) {
    const segment = toSegment(selectedCategory)
    return { month: trend.month, segments: [segment], expense: segment.amount, income: null }
  }
  const segments = summaries.map(toSegment)
  const othersAmount = trend.expense - segments.reduce((sum, { amount }) => sum + amount, 0)
  segments.push({ id: 'others', color: OTHER_CATEGORIES_COLOR, amount: Math.max(0, othersAmount) })
  // Rundungsreste unter einem Cent sind kein eigenes Stück
  return { ...trend, segments: segments.filter(({ amount }) => amount >= 0.01) }
}

/** Beantwortet „Wofür wurde es mehr oder weniger?“: Ausgaben je Monat, aufgeteilt nach Kategorien */
export function TrendChartCard({ ref, monthTrends, summaries, selectedCategory, onShowAllCategories, onOpenMonth }: TrendChartCardProps) {
  const { t, formatMoney, formatMonthLabel } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const [chosenMonth, setChosenMonth] = useState<MonthKey | null>(null)

  const columns = monthTrends.map((trend) => buildColumn(trend, summaries, selectedCategory))
  // Ohne Auswahl der neueste Monat, auch wenn der gewählte nicht mehr im Zeitraum liegt
  const selectedColumn = columns.find(({ month }) => month === chosenMonth) ?? columns[columns.length - 1]
  const mostExpensive = columns.reduce((highest, column) => (column.expense > highest.expense ? column : highest))
  const title = selectedCategory
    ? t.trend.categoryPerMonth(selectedCategory.category?.name ?? t.common.uncategorized)
    : t.trend.expensesPerMonth

  return (
    <section ref={ref} className="card scroll-mt-4 lg:col-span-2" aria-label={title}>
      <div className="-mt-2 mb-3 flex min-h-11 items-center justify-between gap-3">
        <h2 className="font-semibold">{title}</h2>
        {selectedCategory ? (
          <button
            onClick={onShowAllCategories}
            className="-mr-2 min-h-11 shrink-0 rounded-xl px-2 text-sm font-medium text-indigo-600 dark:text-indigo-400"
          >
            {t.trend.showAll}
          </button>
        ) : (
          <span className="text-muted flex items-center gap-1.5 text-xs">
            <span aria-hidden className="h-0.5 w-4 bg-emerald-600 dark:bg-emerald-400" />
            {t.common.incomes}
          </span>
        )}
      </div>
      <MonthlyChart label={title} columns={columns} selectedMonth={selectedColumn.month} onSelectMonth={setChosenMonth} />
      <MonthDetails column={selectedColumn} onOpenMonth={() => onOpenMonth(selectedColumn.month)} />
      {mostExpensive.expense > 0 && (
        <button
          onClick={() => setChosenMonth(mostExpensive.month)}
          className="text-muted -mx-2 -mb-2 mt-1 min-h-11 rounded-xl px-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800/50"
        >
          <RichText
            text={t.trend.mostExpensiveMonth(formatMonthLabel(mostExpensive.month), formatMoney(mostExpensive.expense, primaryCurrency))}
          />
        </button>
      )}
    </section>
  )
}
