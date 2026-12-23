import { useState, type FormEvent } from 'react'
import { financeStore, useFinanceState, usePrimaryCurrency } from '../../data/store'
import { CATEGORY_COLORS, findUsedColors, pickUnusedColor, resolveCategoryColor } from '../../domain/categoryColors'
import { CATEGORY_ICON_GROUPS, CATEGORY_ICON_LABELS, DEFAULT_CATEGORY_ICON, resolveCategoryIcon } from '../../domain/categoryIcons'
import { amountToInputText, parseAmount } from '../../domain/money'
import type { Category, EntryKind } from '../../domain/types'
import { CategoryIcon } from '../../ui/CategoryIcon'
import { ENTRY_KIND_OPTIONS, SegmentedControl } from '../../ui/SegmentedControl'
import { Sheet } from '../../ui/Sheet'

interface CategoryFormProps {
  /** Ohne id = neue Kategorie */
  category: Partial<Category>
  onClose: () => void
}

export function CategoryForm({ category, onClose }: CategoryFormProps) {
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
    void financeStore.saveCategory({ id: category.id, sortOrder: category.sortOrder, name: trimmedName, icon, color, kind, monthlyBudget })
    onClose()
  }

  function handleDelete() {
    if (category.id && confirm(`Kategorie „${category.name}" löschen? Einträge bleiben erhalten, aber ohne Kategorie.`)) {
      void financeStore.deleteCategory(category.id)
      onClose()
    }
  }

  return (
    <Sheet title={category.id ? 'Kategorie bearbeiten' : 'Neue Kategorie'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 pb-2">
        <div className="flex gap-3">
          <CategoryIcon category={{ icon }} size="large" />
          <input
            className="field"
            placeholder="Name"
            aria-label="Name"
            required
            maxLength={40}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>

        <SegmentedControl options={ENTRY_KIND_OPTIONS} value={kind} onChange={setKind} />

        <div className="max-h-64 space-y-3 overflow-y-auto p-1" role="radiogroup" aria-label="Symbol">
          {CATEGORY_ICON_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 text-xs font-medium text-slate-500">{group.label}</p>
              <div className="flex flex-wrap gap-1.5">
                {group.icons.map((iconOption) => (
                  <button
                    type="button"
                    key={iconOption}
                    role="radio"
                    aria-checked={icon === iconOption}
                    aria-label={CATEGORY_ICON_LABELS[iconOption]}
                    title={CATEGORY_ICON_LABELS[iconOption]}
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

        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Farbe">
          {CATEGORY_COLORS.map(({ value, label }) => {
            const isUsed = usedColors.has(value)
            return (
              <button
                type="button"
                key={value}
                role="radio"
                aria-checked={color === value}
                aria-label={isUsed ? `${label} (schon vergeben)` : label}
                title={isUsed ? `${label}, schon vergeben` : label}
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
            <span className="mb-1 block text-sm font-medium text-slate-500">Monatsbudget in {primaryCurrency} (optional)</span>
            <input
              className="field"
              inputMode="decimal"
              placeholder="z. B. 400"
              value={budgetText}
              onChange={(event) => setBudgetText(event.target.value)}
            />
          </label>
        )}

        <div className="flex gap-3">
          {category.id && (
            <button type="button" onClick={handleDelete} className="btn-danger">
              Löschen
            </button>
          )}
          <button className="btn-primary flex-1">Speichern</button>
        </div>
      </form>
    </Sheet>
  )
}
