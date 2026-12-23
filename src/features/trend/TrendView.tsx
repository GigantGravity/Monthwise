import { useMemo, useRef, useState } from 'react'
import { useFinanceState, usePrimaryCurrency } from '../../data/store'
import { getCurrentMonthKey, listMonthsUntil, type MonthKey } from '../../domain/date'
import { excludeSavings } from '../../domain/savingsGoals'
import { calculateSavingsRate, calculateTotals, splitLargestCategories, summarizeByCategory } from '../../domain/statistics'
import { buildMonthTrends, calculateAverage, findCompletedMonths } from '../../domain/trend'
import { useCategories, useI18n } from '../../i18n/useI18n'
import { SegmentedControl } from '../../ui/SegmentedControl'
import { BankImportDialog } from '../import/BankImportDialog'
import { FirstEntriesCard } from '../import/FirstEntriesCard'
import { TrendCategoryList } from './TrendCategoryList'
import { TrendChartCard } from './TrendChartCard'

const RANGES_IN_MONTHS = [6, 12, 24]

interface TrendViewProps {
  rangeInMonths: number
  onRangeChange: (rangeInMonths: number) => void
  onOpenMonth: (month: MonthKey) => void
  onAddEntry: () => void
}

export function TrendView({ rangeInMonths, onRangeChange, onOpenMonth, onAddEntry }: TrendViewProps) {
  const { t, formatMoney, formatPercent } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const transactions = useFinanceState((state) => state.transactions)
  // Sparkategorien werden an ihrem gespeicherten, nicht am übersetzten Namen erkannt
  const storedCategories = useFinanceState((state) => state.categories)
  const categories = useCategories()
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [areOthersShown, setAreOthersShown] = useState(false)
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const chartRef = useRef<HTMLElement>(null)

  const currentMonth = getCurrentMonthKey()
  const trend = useMemo(() => {
    const months = new Set(listMonthsUntil(currentMonth, rangeInMonths))
    const transactionsInRange = transactions.filter(({ date }) => months.has(date.slice(0, 7)))
    const monthTrends = buildMonthTrends(transactionsInRange, [...months])
    const completedTrends = findCompletedMonths(monthTrends, currentMonth)
    const completedMonths = new Set(completedTrends.map(({ month }) => month))
    const completedTransactions = transactionsInRange.filter(({ date }) => completedMonths.has(date.slice(0, 7)))
    return {
      monthTrends,
      completedTrends,
      summaries: summarizeByCategory(transactionsInRange, categories),
      averageExpense: calculateAverage(completedTrends.map(({ expense }) => expense)),
      savingsRate: calculateSavingsRate(calculateTotals(excludeSavings(completedTransactions, storedCategories))),
      hasEntries: transactionsInRange.length > 0,
    }
  }, [transactions, categories, storedCategories, currentMonth, rangeInMonths])

  const split = splitLargestCategories(trend.summaries)
  const areAllShown = areOthersShown && split.others.length > 0
  const { main, others } = areAllShown ? { main: trend.summaries, others: [] } : split

  function toggleCategory(categoryId: string) {
    setSelectedCategoryId((current) => (current === categoryId ? null : categoryId))
    // Am Handy steht das Diagramm über der Liste, ohne Scrollen sähe man die Änderung nicht
    chartRef.current?.scrollIntoView({ block: 'nearest' })
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold">{t.trend.title}</h1>
        <div className="sm:w-80">
          <SegmentedControl
            label={t.trend.rangeLabel}
            options={RANGES_IN_MONTHS.map((months) => ({ value: String(months), label: t.trend.range(months) }))}
            value={String(rangeInMonths)}
            onChange={(value) => onRangeChange(Number(value))}
          />
        </div>
      </header>

      {trend.hasEntries ? (
        <>
          <section className="card" aria-label={t.trend.averages}>
            <dl className="flex gap-8">
              <Figure
                label={t.trend.averageExpenses}
                value={trend.averageExpense === null ? '–' : formatMoney(trend.averageExpense, primaryCurrency)}
              />
              <Figure label={t.trend.savingsRate} value={trend.savingsRate === null ? '–' : formatPercent(trend.savingsRate)} />
            </dl>
            <p className="text-muted mt-2 text-xs">{t.trend.averagesHint}</p>
          </section>
          <div className="space-y-4 lg:grid lg:grid-cols-3 lg:items-start lg:gap-6 lg:space-y-0">
            <TrendChartCard
              ref={chartRef}
              monthTrends={trend.monthTrends}
              summaries={main}
              selectedCategory={trend.summaries.find(({ id }) => id === selectedCategoryId) ?? null}
              onShowAllCategories={() => setSelectedCategoryId(null)}
              onOpenMonth={onOpenMonth}
            />
            {trend.summaries.length > 0 && (
              <TrendCategoryList
                summaries={main}
                others={others}
                areOthersShown={areAllShown}
                onToggleOthers={() => setAreOthersShown((current) => !current)}
                selectedCategoryId={selectedCategoryId}
                onToggleCategory={toggleCategory}
                calculateMonthlyAverage={(categoryId) =>
                  calculateAverage(trend.completedTrends.map(({ expenseByCategory }) => expenseByCategory.get(categoryId) ?? 0))
                }
              />
            )}
          </div>
        </>
      ) : (
        <FirstEntriesCard title={t.trend.empty} hint={t.trend.emptyHint} onImport={() => setIsImportOpen(true)} onAddEntry={onAddEntry} />
      )}
      {isImportOpen && <BankImportDialog onClose={() => setIsImportOpen(false)} onOpenMonth={onOpenMonth} />}
    </div>
  )
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted text-xs">{label}</dt>
      <dd className="text-xl font-bold tabular-nums">{value}</dd>
    </div>
  )
}
