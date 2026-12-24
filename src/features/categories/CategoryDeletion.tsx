import { useState } from 'react'
import { financeStore } from '../../data/store'
import { useCategories, useI18n } from '../../i18n/useI18n'
import { Select } from '../../ui/Select'
import { Sheet } from '../../ui/Sheet'

interface CategoryDeletionProps {
  categoryId: string
  entryCount: number
  onCancel: () => void
  onClose: () => void
}

/** Rückfrage vor dem Löschen: Die Einträge können in eine andere Kategorie umziehen */
export function CategoryDeletion({ categoryId, entryCount, onCancel, onClose }: CategoryDeletionProps) {
  const { t } = useI18n()
  const categories = useCategories()
  const [replacementId, setReplacementId] = useState('')
  const deletedCategory = categories.find((category) => category.id === categoryId)
  const replacements = categories
    .filter((category) => category.kind === deletedCategory?.kind && category.id !== categoryId)
    .sort((a, b) => a.sortOrder - b.sortOrder)

  function handleDelete() {
    void financeStore.deleteCategory(categoryId, replacementId || null)
    onClose()
  }

  return (
    <Sheet title={t.categories.deleteTitle(deletedCategory?.name ?? '')} onClose={onCancel}>
      <div className="space-y-4 pb-2">
        <p className="text-muted text-sm text-pretty">{t.categories.deleteHint(entryCount)}</p>
        {entryCount > 0 && (
          <label className="block">
            <span className="mb-1 block text-sm font-medium">{t.categories.moveEntriesTo}</span>
            <Select value={replacementId} onChange={(event) => setReplacementId(event.target.value)}>
              <option value="">{t.common.uncategorized}</option>
              {replacements.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </label>
        )}
        <div className="flex gap-3">
          <button onClick={onCancel} className="btn-ghost flex-1">
            {t.common.cancel}
          </button>
          <button onClick={handleDelete} className="btn-danger flex-1">
            {t.common.delete}
          </button>
        </div>
      </div>
    </Sheet>
  )
}
