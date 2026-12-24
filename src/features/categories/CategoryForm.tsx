import { useState, type FormEvent } from 'react'
import { financeStore, useFinanceState, usePrimaryCurrency } from '../../data/store'
import { findUsedColors, pickUnusedColor, resolveCategoryColor } from '../../domain/categoryColors'
import { isCategoryNameTaken } from '../../domain/categoryDuplicates'
import { DEFAULT_CATEGORY_ICON, resolveCategoryIcon } from '../../domain/categoryIcons'
import type { Category, EntryKind } from '../../domain/types'
import { toStoredCategoryName } from '../../i18n/categoryNames'
import { useCategories, useI18n } from '../../i18n/useI18n'
import { CategoryIcon } from '../../ui/CategoryIcon'
import { EntryKindControl } from '../../ui/EntryKindControl'
import { Sheet } from '../../ui/Sheet'
import { CategoryAppearanceFields } from './CategoryAppearanceFields'
import { CategoryDeletion } from './CategoryDeletion'
import { FieldError } from './FieldError'

const FORM_ID = 'category-form'
const [NAME_ERROR_ID, BUDGET_ERROR_ID] = ['category-name-error', 'category-budget-error']

interface CategoryFormProps {
  /** Ohne id = neue Kategorie */
  category: Partial<Category>
  onClose: () => void
}

export function CategoryForm({ category, onClose }: CategoryFormProps) {
  const { t, language, amountToInputText, parseAmount } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const storedCategories = useFinanceState((state) => state.categories)
  const displayedCategories = useCategories()
  const entryCount = useFinanceState(
    (state) => state.transactions.filter(({ categoryId }) => categoryId && categoryId === category.id).length,
  )
  const [initialValues] = useState(() => {
    const kind: EntryKind = category.kind ?? 'expense'
    return {
      name: category.name ?? '',
      kind,
      icon: resolveCategoryIcon(category.icon ?? DEFAULT_CATEGORY_ICON),
      // Neue Kategorien bekommen eine noch freie Farbe, damit sie sich im Diagramm klar abheben
      color: category.color ? resolveCategoryColor(category.color) : pickUnusedColor(storedCategories, kind),
      budgetText: amountToInputText(category.monthlyBudget),
    }
  })
  const [values, setValues] = useState(initialValues)
  const [isAppearanceOpen, setIsAppearanceOpen] = useState(!category.id)
  const [isDeleting, setIsDeleting] = useState(false)
  const [errors, setErrors] = useState<{ name?: string; budget?: string }>({})
  const { name, kind, icon, color, budgetText } = values

  function change(patch: Partial<typeof values>) {
    setValues((current) => ({ ...current, ...patch }))
    setErrors({})
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmedName = name.trim()
    const storedName = toStoredCategoryName({ name: trimmedName, kind }, language)
    const monthlyBudget = kind === 'expense' && budgetText.trim() ? parseAmount(budgetText) : 0
    // Standardkategorien heißen gespeichert anders als angezeigt, beides darf nicht doppelt sein
    const isNameTaken =
      isCategoryNameTaken(displayedCategories, { id: category.id, kind, name: trimmedName }) ||
      isCategoryNameTaken(storedCategories, { id: category.id, kind, name: storedName })
    const newErrors = {
      name: !trimmedName ? t.categories.nameMissing : isNameTaken ? t.categories.nameTaken : undefined,
      budget: monthlyBudget === null ? t.common.invalidAmount : undefined,
    }
    if (newErrors.name || newErrors.budget) return setErrors(newErrors)
    void financeStore.saveCategory({
      id: category.id,
      sortOrder: category.sortOrder,
      name: storedName,
      icon,
      color,
      kind,
      monthlyBudget: monthlyBudget || null,
    })
    onClose()
  }

  function handleClose() {
    const hasChanges = Object.keys(initialValues).some(
      (key) => values[key as keyof typeof values] !== initialValues[key as keyof typeof values],
    )
    if (!hasChanges || confirm(t.categories.confirmDiscard)) onClose()
  }

  if (isDeleting && category.id) {
    return <CategoryDeletion categoryId={category.id} entryCount={entryCount} onCancel={() => setIsDeleting(false)} onClose={onClose} />
  }
  return (
    <Sheet
      title={category.id ? t.categories.editCategory : t.categories.newCategory}
      onClose={handleClose}
      footer={
        <div className="flex gap-3">
          {category.id && (
            <button type="button" onClick={() => setIsDeleting(true)} className="btn-danger">
              {t.common.delete}
            </button>
          )}
          <button form={FORM_ID} className="btn-primary flex-1">
            {t.common.save}
          </button>
        </div>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="space-y-4 pb-4">
        <div>
          <div className="flex gap-3">
            <CategoryIcon category={{ icon }} size="large" />
            <input
              className="field"
              placeholder={t.common.name}
              aria-label={t.common.name}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name && NAME_ERROR_ID}
              maxLength={40}
              value={name}
              onChange={(event) => change({ name: event.target.value })}
            />
          </div>
          {errors.name && <FieldError id={NAME_ERROR_ID}>{errors.name}</FieldError>}
        </div>

        {/* Einträge behalten ihre Art, sonst stünden Ausgaben plötzlich in einer Einnahmen-Kategorie */}
        {entryCount === 0 ? (
          <EntryKindControl value={kind} onChange={(newKind) => change({ kind: newKind })} />
        ) : (
          <p className="text-muted text-sm text-pretty">{t.categories.kindFixed(t.common[kind], entryCount)}</p>
        )}

        {kind === 'expense' && (
          <div>
            <label className="block">
              <span className="text-muted mb-1 block text-sm font-medium">{t.categories.monthlyBudget(primaryCurrency)}</span>
              <input
                className="field"
                inputMode="decimal"
                placeholder={t.categories.budgetExample}
                aria-invalid={!!errors.budget}
                aria-describedby={errors.budget && BUDGET_ERROR_ID}
                value={budgetText}
                onChange={(event) => change({ budgetText: event.target.value })}
              />
            </label>
            {errors.budget && <FieldError id={BUDGET_ERROR_ID}>{errors.budget}</FieldError>}
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsAppearanceOpen((current) => !current)}
          aria-expanded={isAppearanceOpen}
          className="flex min-h-11 w-full items-center gap-2 text-left text-sm font-medium text-indigo-600 dark:text-indigo-400"
        >
          <span aria-hidden className="h-4 w-4 rounded-full" style={{ background: color }} />
          {isAppearanceOpen ? t.categories.hideAppearance : t.categories.changeAppearance}
        </button>
        {isAppearanceOpen && (
          <CategoryAppearanceFields
            icon={icon}
            onIconChange={(newIcon) => change({ icon: newIcon })}
            color={color}
            onColorChange={(newColor) => change({ color: newColor })}
            usedColors={findUsedColors(storedCategories, kind, category.id)}
          />
        )}
      </form>
    </Sheet>
  )
}
