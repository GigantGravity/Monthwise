import { useMemo } from 'react'
import { groupCategoriesByArea } from '../../domain/categoryGroups'
import type { Category } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { CategoryIcon, getCategoryColor } from '../../ui/CategoryIcon'

interface CategoryPickerProps {
  categories: Category[]
  selectedCategoryId: string | null
  onSelect: (categoryId: string) => void
}

/** Kategorien nach Bereichen gruppiert, wie in der Symbolauswahl beim Anlegen einer Kategorie */
export function CategoryPicker({ categories, selectedCategoryId, onSelect }: CategoryPickerProps) {
  const { t } = useI18n()
  const categoryGroups = useMemo(() => groupCategoriesByArea(categories), [categories])

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-slate-500">{t.common.category}</legend>
      {/* Ab Tablet-Breite zwei Spalten, damit das Formular am Desktop ohne Scrollen passt */}
      <div className="space-y-2.5 sm:grid sm:grid-cols-2 sm:gap-x-4 sm:gap-y-2.5 sm:space-y-0">
        {categoryGroups.map((group) => (
          <div key={group.area} role="group" aria-label={t.areas[group.area]}>
            <p className="mb-1.5 text-xs font-medium text-slate-400">{t.areas[group.area]}</p>
            <div className="flex flex-wrap gap-2">
              {group.categories.map((category) => {
                const isSelected = selectedCategoryId === category.id
                return (
                  <button
                    type="button"
                    key={category.id}
                    aria-pressed={isSelected}
                    onClick={() => onSelect(category.id)}
                    className={`flex max-w-full items-center gap-1.5 rounded-full text-left py-1.5 pl-2.5 pr-3.5 text-sm font-medium ring-2 transition ${
                      isSelected ? 'ring-indigo-500' : 'bg-slate-50 ring-transparent dark:bg-slate-800/60'
                    }`}
                    style={isSelected ? { background: `${getCategoryColor(category)}22` } : undefined}
                  >
                    <CategoryIcon category={category} size="tiny" />
                    <span dir="auto" className="min-w-0 hyphens-auto wrap-anywhere">
                      {category.name}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </fieldset>
  )
}
