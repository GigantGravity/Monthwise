import { useState, type ReactNode } from 'react'
import type { MerchantGroup } from '../../domain/importGroups'
import { calculateTotals } from '../../domain/statistics'
import { useCategories, useI18n } from '../../i18n/useI18n'
import { Select } from '../../ui/Select'
import type { UpdateRows } from './ImportPreview'
import type { ImportRow } from './importRow'

/** Wert der Auswahl, wenn die Umsätze eines Händlers verschiedene Kategorien haben */
const MIXED_CATEGORIES = 'mixed'

interface MerchantGroupRowProps {
  group: MerchantGroup<ImportRow>
  onUpdateRows: UpdateRows
}

/** Ein Händler: Auswahl und Kategorie gelten für alle seine Umsätze, einzeln geht es nach dem Aufklappen */
export function MerchantGroupRow({ group, onUpdateRows }: MerchantGroupRowProps) {
  const { t, formatShortDate } = useI18n()
  const [isExpanded, setIsExpanded] = useState(false)
  const { items } = group
  const { note, date } = items[0].row
  const hasSeveral = items.length > 1
  const title = note || t.import.noDescription
  const toggleLabel = isExpanded ? t.import.hideEntries : t.import.showEntries(items.length)

  return (
    <li>
      <EntryRow items={items} title={title} label={title} onUpdateRows={onUpdateRows}>
        {hasSeveral ? (
          <button
            onClick={() => setIsExpanded((current) => !current)}
            aria-expanded={isExpanded}
            aria-label={`${toggleLabel}: ${title}`}
            className="-my-2 min-h-11 text-sm font-medium text-indigo-600 dark:text-indigo-400"
          >
            {toggleLabel}
          </button>
        ) : (
          <p className="text-muted text-sm">{formatShortDate(date)}</p>
        )}
      </EntryRow>
      {isExpanded && (
        <ul className="mb-3 ml-5 rounded-2xl bg-slate-50 px-2 sm:ml-11 dark:bg-white/5">
          {items.map((item) => {
            const day = formatShortDate(item.row.date)
            return (
              <li key={item.index}>
                <EntryRow items={[item]} title={day} label={`${title}, ${day}`} onUpdateRows={onUpdateRows} />
              </li>
            )
          })}
        </ul>
      )}
    </li>
  )
}

interface EntryRowProps {
  items: MerchantGroup<ImportRow>['items']
  title: string
  /** Eindeutiger Name für Screenreader */
  label: string
  onUpdateRows: UpdateRows
  children?: ReactNode
}

function EntryRow({ items, title, label, onUpdateRows, children }: EntryRowProps) {
  const { t, formatMoney } = useI18n()
  const categories = useCategories()
  const rows = items.map(({ row }) => row)
  const { kind, currency, categoryId } = rows[0]
  const isAnySelected = rows.some((row) => row.isSelected)
  const isEverySelected = rows.every((row) => row.isSelected)
  const hasOneCategory = rows.every((row) => row.categoryId === categoryId)
  const update = (patch: Partial<ImportRow>) =>
    onUpdateRows(
      items.map(({ index }) => index),
      patch,
    )

  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-1 py-2 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] sm:gap-x-3">
      <label className="-ml-3 grid h-11 w-11 cursor-pointer place-items-center">
        <input
          type="checkbox"
          ref={(checkbox) => {
            if (checkbox) checkbox.indeterminate = isAnySelected && !isEverySelected
          }}
          checked={isEverySelected}
          onChange={(event) => update({ isSelected: event.target.checked })}
          aria-label={t.import.include(label)}
          className="h-5 w-5 accent-indigo-600"
        />
      </label>
      <div className="min-w-0">
        <p className={`truncate font-medium ${isAnySelected ? '' : 'text-muted'}`}>{title}</p>
        {children}
      </div>
      <span
        className={`pl-2 text-right font-semibold tabular-nums sm:order-last sm:w-28 ${isAnySelected ? (kind === 'income' ? 'text-emerald-700 dark:text-emerald-400' : '') : 'text-muted'}`}
      >
        {kind === 'income' ? '+' : '−'}
        {formatMoney(calculateTotals(rows)[kind], currency)}
      </span>
      <Select
        value={hasOneCategory ? (categoryId ?? '') : MIXED_CATEGORIES}
        onChange={(event) => update({ categoryId: event.target.value || null })}
        aria-label={t.import.categoryFor(label)}
        wrapperClassName="col-span-2 col-start-2 mt-1 sm:col-span-1 sm:col-start-auto sm:mt-0 sm:w-56"
        className="min-h-11 py-2! pl-3!"
      >
        {!hasOneCategory && (
          <option value={MIXED_CATEGORIES} disabled>
            {t.import.mixedCategories}
          </option>
        )}
        <option value="">{t.common.uncategorized}</option>
        {categories
          .filter((category) => category.kind === kind)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
      </Select>
    </div>
  )
}
