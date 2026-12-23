import { usePrimaryCurrency } from '../../data/store'
import { OTHER_CATEGORIES_COLOR } from '../../domain/categoryColors'
import type { CategorySummary } from '../../domain/statistics'
import { useI18n } from '../../i18n/useI18n'
import { CategoryIcon, getCategoryColor } from '../../ui/CategoryIcon'

interface TrendCategoryListProps {
  summaries: CategorySummary[]
  /** Kleine Kategorien, die hinter einem Knopf zusammengefasst sind */
  others: CategorySummary[]
  areOthersShown: boolean
  onToggleOthers: () => void
  selectedCategoryId: string | null
  onToggleCategory: (categoryId: string) => void
  /** Durchschnitt der abgeschlossenen Monate, null = noch keiner */
  calculateMonthlyAverage: (categoryId: string) => number | null
}

/** Größte Kategorien im Zeitraum. Ein Tipp zeigt ihre Entwicklung im Diagramm. */
export function TrendCategoryList(props: TrendCategoryListProps) {
  const { summaries, others, areOthersShown, onToggleOthers, selectedCategoryId, onToggleCategory, calculateMonthlyAverage } = props
  const { t, formatMoney, formatPercent } = useI18n()
  const primaryCurrency = usePrimaryCurrency()

  return (
    <section className="card" aria-label={t.trend.categories}>
      <h2 className="font-semibold">{t.trend.categories}</h2>
      <p className="text-muted mb-2 text-xs">{t.trend.categoriesHint}</p>
      <ul className="-mx-2">
        {summaries.map(({ id, category, total, share }) => {
          const monthlyAverage = calculateMonthlyAverage(id)
          return (
            <li key={id}>
              <button
                onClick={() => onToggleCategory(id)}
                aria-pressed={id === selectedCategoryId}
                className="flex w-full items-center gap-3 rounded-2xl p-2 text-left transition hover:bg-slate-50 aria-pressed:bg-slate-100 dark:hover:bg-slate-800/50 dark:aria-pressed:bg-slate-800"
              >
                <CategoryIcon category={category} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    {/* Verbindet die Zeile mit ihrem Stück im Diagramm */}
                    <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: getCategoryColor(category) }} />
                    <span className="min-w-0 flex-1 truncate font-medium">{category?.name ?? t.common.uncategorized}</span>
                    <span className="font-semibold tabular-nums">{formatMoney(total, primaryCurrency)}</span>
                  </span>
                  <span className="text-muted flex justify-between gap-2 text-xs">
                    <span>{t.month.shareOfExpenses(formatPercent(share))}</span>
                    {monthlyAverage !== null && (
                      <span className="tabular-nums">{t.trend.perMonth(formatMoney(monthlyAverage, primaryCurrency))}</span>
                    )}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {(others.length > 0 || areOthersShown) && (
        <button
          onClick={onToggleOthers}
          aria-expanded={areOthersShown}
          className="-mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center gap-2 rounded-2xl px-2 text-left text-sm font-medium text-indigo-600 hover:bg-slate-50 dark:text-indigo-400 dark:hover:bg-slate-800/50"
        >
          {areOthersShown ? (
            t.month.showFewer
          ) : (
            <>
              <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: OTHER_CATEGORIES_COLOR }} />
              <span className="flex-1">{t.month.showOthers(others.length)}</span>
              <span className="tabular-nums">
                {formatMoney(
                  others.reduce((sum, { total }) => sum + total, 0),
                  primaryCurrency,
                )}
              </span>
            </>
          )}
        </button>
      )}
    </section>
  )
}
