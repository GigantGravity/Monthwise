import { useState, type FormEvent } from 'react'
import { financeStore, useFinanceState, usePrimaryCurrency } from '../../data/store'
import { CATEGORY_COLORS, findUsedColors, pickUnusedColor, resolveCategoryColor } from '../../domain/categoryColors'
import { CATEGORY_ICON_GROUPS, DEFAULT_CATEGORY_ICON, resolveCategoryIcon } from '../../domain/categoryIcons'
import type { Category, EntryKind } from '../../domain/types'
import { toStoredCategoryName } from '../../i18n/categoryNames'
import { useI18n } from '../../i18n/useI18n'
import { CategoryIcon } from '../../ui/CategoryIcon'
import { EntryKindControl } from '../../ui/EntryKindControl'
import { Sheet } from '../../ui/Sheet'

interface CategoryFormProps {
  /** Ohne id = neue Kategorie */
  category: Partial<Category>
  onClose: () => void
}

export function CategoryForm({ category, onClose }: CategoryFormProps) {
  const { t, language, amountToInputText, parseAmount } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const [name, setName] = useState(category.name ?? '')
  const [icon, setIcon] = useState(resolveCategoryIcon(category.icon ?? DEFAULT_CATEGORY_ICON))
  const categories = useFinanceState((state) => state.categories)
  const [kind, setKind] = useState<EntryKind>(category.kind ?? 'expense')
  // Neue Kategorien bekommen eine noch freie Farbe, damit sie sich im Diagramm klar abheben
  const [color, setColor] = useState(() => (category.color ? resolveCategoryColor(category.color) : pickUnusedColor(categories, kind)))
  const usedColors = findUsedColors(categories, kind, category.id)
  const [budgetText, setBudgetText] = useState(amountToInputText(category.monthlyBudget))

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) return
    const monthlyBudget = kind === 'expense' ? parseAmount(budgetText) || null : null
    void financeStore.saveCategory({
      id: category.id,
      sortOrder: category.sortOrder,
      name: toStoredCategoryName({ name: trimmedName, kind }, language),
      icon,
      color,
      kind,
      monthlyBudget,
    })
    onClose()
  }

  function handleDelete() {
    if (category.id && confirm(t.categories.confirmDelete(category.name ?? ''))) {
      void financeStore.deleteCategory(category.id)
      onClose()
    }
  }

  return (
    <Sheet title={category.id ? t.categories.editCategory : t.categories.newCategory} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 pb-2">
        <div className="flex gap-3">
          <CategoryIcon category={{ icon }} size="large" />
          <input
            className="field"
            placeholder={t.common.name}
            aria-label={t.common.name}
            required
            maxLength={40}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <EntryKindControl value={kind} onChange={setKind} />

        <div className="max-h-64 space-y-3 overflow-y-auto p-1" role="radiogroup" aria-label={t.common.icon}>
          {CATEGORY_ICON_GROUPS.map((group) => (
            <div key={group.area}>
              <p className="mb-1.5 text-xs font-medium text-slate-500">{t.areas[group.area]}</p>
              <div className="flex flex-wrap gap-1.5">
                {group.icons.map((iconOption) => (
                  <button
                    type="button"
                    key={iconOption}
                    role="radio"
                    aria-checked={icon === iconOption}
                    aria-label={t.icons[iconOption]}
                    title={t.icons[iconOption]}
                    onClick={() => setIcon(iconOption)}
                    className={`grid h-12 w-12 place-items-center rounded-xl ${
                      icon === iconOption ? 'bg-indigo-100 ring-2 ring-indigo-500 dark:bg-indigo-500/20' : 'bg-slate-50 dark:bg-slate-800'
                    }`}
                  >
                    <CategoryIcon category={{ icon: iconOption }} size="small" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.common.color}>
          {CATEGORY_COLORS.map(({ value, name: colorName }) => {
            const colorLabel = t.colors[colorName]
            const isUsed = usedColors.has(value)
            return (
              <button
                type="button"
                key={value}
                role="radio"
                aria-checked={color === value}
                aria-label={isUsed ? t.categories.colorTaken(colorLabel) : colorLabel}
                title={isUsed ? t.categories.colorTaken(colorLabel) : colorLabel}
                onClick={() => setColor(value)}
                className={`grid h-8 w-8 place-items-center rounded-full ${color === value ? 'ring-2 ring-slate-400 ring-offset-2 dark:ring-offset-slate-900' : ''}`}
                style={{ background: value }}
              >
                {/* Vergebene Farben sind wählbar, aber markiert: jede Kategorie soll möglichst eine eigene Farbe haben */}
                {isUsed && <span className="h-2 w-2 rounded-full bg-white/90 ring-1 ring-slate-900/30" aria-hidden="true" />}
              </button>
            )
          })}
        </div>

        {kind === 'expense' && (
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-500">{t.categories.monthlyBudget(primaryCurrency)}</span>
            <input
              className="field"
              inputMode="decimal"
              placeholder={t.categories.budgetExample}
              value={budgetText}
              onChange={(event) => setBudgetText(event.target.value)}
            />
          </label>
        )}

        <div className="flex gap-3">
          {category.id && (
            <button type="button" onClick={handleDelete} className="btn-danger">
              {t.common.delete}
            </button>
          )}
          <button className="btn-primary flex-1">{t.common.save}</button>
        </div>
      </form>
    </Sheet>
  )
}
