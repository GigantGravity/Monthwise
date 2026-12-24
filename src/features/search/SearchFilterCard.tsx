import { useState } from 'react'
import { createSearchPeriods, type TransactionSearchCriteria } from '../../domain/transactionSearch'
import { useI18n } from '../../i18n/useI18n'
import { hasFinePointer } from '../../ui/deviceCapabilities'
import { SearchFilterFields } from './SearchFilterFields'
import { EMPTY_SEARCH_FILTERS, countActiveFilters, type SearchFilters } from './searchFilters'

const FIELDS_ID = 'search-filter-fields'

interface SearchFilterCardProps {
  filters: SearchFilters
  criteria: TransactionSearchCriteria
  onChange: (changes: Partial<SearchFilters>) => void
}

/** Suchfeld und Filter. Am Smartphone sind die genauen Filter eingeklappt, damit die Treffer sichtbar bleiben. */
export function SearchFilterCard({ filters, criteria, onChange }: SearchFilterCardProps) {
  const { t } = useI18n()
  const [areFieldsOpen, setAreFieldsOpen] = useState(false)
  const activeFilterCount = countActiveFilters(filters)

  return (
    <section className="card space-y-3 lg:sticky lg:top-8" aria-label={t.search.filters}>
      <input
        type="search"
        // Auf dem Handy erst beim Antippen fokussieren, sonst öffnet sich die Tastatur sofort
        autoFocus={hasFinePointer()}
        className="field"
        placeholder={t.search.termExample}
        aria-label={t.search.term}
        // Händlernamen nicht „korrigieren“
        autoCorrect="off"
        enterKeyHint="search"
        value={filters.text}
        onChange={(event) => onChange({ text: event.target.value })}
        // Gesucht wird schon beim Tippen. „Suchen“ schließt am Handy nur die Tastatur, damit die Treffer sichtbar sind.
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !hasFinePointer()) event.currentTarget.blur()
        }}
      />
      <div className="flex gap-1.5">
        {createSearchPeriods(new Date()).map(({ id, fromDate, toDate }) => {
          const isActive = filters.fromDate === fromDate && filters.toDate === toDate
          return (
            <button
              key={id}
              aria-pressed={isActive}
              onClick={() => onChange(isActive ? { fromDate: '', toDate: '' } : { fromDate, toDate })}
              className={`min-h-11 flex-1 rounded-xl px-1 text-sm font-medium whitespace-nowrap ${
                isActive ? 'bg-indigo-600 text-white' : 'text-muted bg-slate-100 dark:bg-slate-800'
              }`}
            >
              {t.search.periods[id]}
            </button>
          )
        })}
      </div>
      <div className="-my-1 flex justify-between gap-3 text-sm font-medium text-indigo-600 dark:text-indigo-400">
        <button
          onClick={() => setAreFieldsOpen(!areFieldsOpen)}
          aria-expanded={areFieldsOpen}
          aria-controls={FIELDS_ID}
          className="min-h-11 lg:hidden"
        >
          {t.search.moreFilters}
          {activeFilterCount > 0 && ` (${activeFilterCount})`} <span aria-hidden>{areFieldsOpen ? '▴' : '▾'}</span>
        </button>
        {(filters.text || activeFilterCount > 0) && (
          <button onClick={() => onChange(EMPTY_SEARCH_FILTERS)} className="min-h-11 lg:order-last">
            {t.search.reset}
          </button>
        )}
      </div>
      <div id={FIELDS_ID} className={areFieldsOpen ? '' : 'hidden lg:block'}>
        <SearchFilterFields filters={filters} criteria={criteria} onChange={onChange} />
      </div>
    </section>
  )
}
