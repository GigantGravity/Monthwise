import { useState } from 'react'
import { usePrimaryCurrency } from '../../data/store'
import { calculateTotals, splitCategorySummaries, type CategorySummary, type MonthComparison } from '../../domain/statistics'
import type { Transaction } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { CategoryList } from './CategoryList'
import { MonthSummary } from './MonthSummary'
import { SpendingRing } from './SpendingRing'

interface MonthOverviewCardProps {
  /** Einträge des Monats */
  transactions: Transaction[]
  summaries: CategorySummary[]
  comparison: MonthComparison | null
  onSelectTransaction: (transaction: Transaction) => void
}

/** Beantwortet „Wofür geht mein Geld weg?“: Ring und Kategorien gehören zusammen und teilen sich Auswahl und Farben */
export function MonthOverviewCard({ transactions, summaries, comparison, onSelectTransaction }: MonthOverviewCardProps) {
  const { t, formatMoney } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const [openCategoryKey, setOpenCategoryKey] = useState<string | null>(null)
  const [areOthersShown, setAreOthersShown] = useState(false)

  const totals = calculateTotals(transactions)
  const split = splitCategorySummaries(summaries)
  const areAllShown = areOthersShown && split.others.length > 0
  const { main, others } = areAllShown ? { main: summaries, others: [] } : split
  const selection = {
    openCategoryKey,
    onToggleCategory: (categoryKey: string) => setOpenCategoryKey((current) => (current === categoryKey ? null : categoryKey)),
    onToggleOthers: () => setAreOthersShown((current) => !current),
  }

  return (
    <div className="card">
      <MonthSummary
        totals={totals}
        comparison={comparison}
        ring={
          <SpendingRing
            label={t.common.expenses}
            amount={formatMoney(totals.expense, primaryCurrency)}
            summaries={main}
            othersTotal={others.reduce((sum, summary) => sum + summary.total, 0)}
            {...selection}
          />
        }
      />
      {summaries.length > 0 && (
        <CategoryList
          summaries={main}
          others={others}
          areOthersShown={areAllShown}
          transactions={transactions}
          onSelectTransaction={onSelectTransaction}
          {...selection}
        />
      )}
    </div>
  )
}
