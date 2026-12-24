import { findFrequentCategories } from '../../domain/transactionSearch'
import type { Category, Transaction } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { CategoryIcon } from '../../ui/CategoryIcon'

const SUGGESTION_COUNT = 6

interface SearchStartProps {
  transactions: Transaction[]
  categories: Category[]
  onSearch: (text: string) => void
}

/** Vor der ersten Eingabe: was die Suche kann und Vorschläge zum Antippen */
export function SearchStart({ transactions, categories, onSearch }: SearchStartProps) {
  const { t } = useI18n()
  const suggestions = findFrequentCategories(transactions, categories, SUGGESTION_COUNT)
  return (
    <section className="card space-y-3">
      <p className="text-muted text-sm text-pretty">{t.search.start}</p>
      {suggestions.length > 0 && (
        <>
          <h2 className="font-semibold">{t.search.frequentCategories}</h2>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((category) => (
              <button
                key={category.id}
                onClick={() => onSearch(category.name)}
                className="flex min-h-11 max-w-full items-center gap-2 rounded-2xl bg-slate-100 py-1 pr-4 pl-2 text-sm font-medium hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                <CategoryIcon category={category} size="tiny" />
                <span className="truncate">{category.name}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
