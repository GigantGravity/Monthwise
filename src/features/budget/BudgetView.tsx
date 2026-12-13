import type { MonthKey } from '../../domain/date'
import { CategoriesView } from '../categories/CategoriesView'
import { SavingsGoalsSection } from '../goals/SavingsGoalsSection'

/** Alles zum Planen an einem Ort: Sparziele und Kategorien mit Monatsbudget */
export function BudgetView({ month }: { month: MonthKey }) {
  return (
    <div className="space-y-8">
      <h1 className="sr-only">Budget und Sparziele</h1>
      <SavingsGoalsSection />
      <CategoriesView month={month} />
    </div>
  )
}
