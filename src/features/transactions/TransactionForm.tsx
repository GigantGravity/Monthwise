import { useMemo, useState, type FormEvent } from 'react'
import { financeStore, useFinanceState } from '../../data/store'
import { getDefaultEntryDate, type MonthKey } from '../../domain/date'
import { amountToInputText, parseAmount } from '../../domain/money'
import type { EntryKind, Transaction } from '../../domain/types'
import { ENTRY_KIND_OPTIONS, SegmentedControl } from '../../ui/SegmentedControl'
import { Sheet } from '../../ui/Sheet'
import { hasFinePointer } from '../../ui/deviceCapabilities'

interface TransactionFormProps {
  /** Leeres Objekt = neuer Eintrag */
  transaction: Partial<Transaction>
  displayedMonth: MonthKey
  onClose: () => void
}

export function TransactionForm({ transaction, displayedMonth, onClose }: TransactionFormProps) {
  const categories = useFinanceState((state) => state.categories)
  const isEditing = transaction.id !== undefined
  const [kind, setKind] = useState<EntryKind>(transaction.kind ?? 'expense')
  const [amountText, setAmountText] = useState(amountToInputText(transaction.amount))
  const [date, setDate] = useState(transaction.date ?? getDefaultEntryDate(displayedMonth))
  const [note, setNote] = useState(transaction.note ?? '')
  const [categoryId, setCategoryId] = useState<string | null>(transaction.categoryId ?? null)
  const [validationError, setValidationError] = useState('')

  const categoriesOfKind = useMemo(
    () => categories.filter((category) => category.kind === kind).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories, kind],
  )
  const selectedCategoryId = categoriesOfKind.some((category) => category.id === categoryId) ? categoryId : null

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const amount = parseAmount(amountText)
    if (!amount) return setValidationError('Bitte einen gültigen Betrag eingeben.')
    if (!selectedCategoryId) return setValidationError('Bitte eine Kategorie wählen.')
    void financeStore.saveTransaction({
      id: transaction.id,
      kind,
      amount,
      date,
      note: note.trim(),
      categoryId: selectedCategoryId,
      // Gebuchte Beträge eines Sparziels bleiben beim Bearbeiten mit dem Ziel verknüpft
      savingsGoalId: transaction.savingsGoalId ?? null,
    })
    onClose()
  }

  function handleDelete() {
    if (transaction.id && confirm('Diesen Eintrag löschen?')) {
      void financeStore.deleteTransaction(transaction.id)
      onClose()
    }
  }

  return (
    <Sheet title={isEditing ? 'Eintrag bearbeiten' : 'Neuer Eintrag'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 pb-2">
        <SegmentedControl options={ENTRY_KIND_OPTIONS} value={kind} onChange={setKind} />

        <div className="relative">
          <input
            // Auf dem Handy erst beim Antippen fokussieren, sonst öffnet sich die Tastatur sofort
            autoFocus={!isEditing && hasFinePointer()}
            inputMode="decimal"
            placeholder="0,00"
            aria-label="Betrag"
            value={amountText}
            onChange={(event) => {
              setAmountText(event.target.value)
              setValidationError('')
            }}
            className="field py-5 pr-12 text-center text-4xl! font-bold tracking-tight"
          />
          <span className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-2xl font-semibold text-slate-400">€</span>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-500">Kategorie</legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {categoriesOfKind.map((category) => {
              const isSelected = selectedCategoryId === category.id
              return (
                <button
                  type="button"
                  key={category.id}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setCategoryId(category.id)
                    setValidationError('')
                  }}
                  className={`flex flex-col items-center gap-1 rounded-2xl p-2.5 text-xs font-medium ring-2 transition ${
                    isSelected ? 'ring-indigo-500' : 'bg-slate-50 ring-transparent dark:bg-slate-800/60'
                  }`}
                  style={isSelected ? { background: `${category.color}22` } : undefined}
                >
                  <span className="text-2xl">{category.icon}</span>
                  <span className="line-clamp-1 w-full text-center">{category.name}</span>
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <label className="block min-w-0">
            <span className="mb-1 block text-sm font-medium text-slate-500">Datum</span>
            <input type="date" required className="field" value={date} onChange={(event) => setDate(event.target.value)} />
          </label>
          <label className="block min-w-0">
            <span className="mb-1 block text-sm font-medium text-slate-500">Notiz</span>
            <input
              className="field"
              placeholder="z. B. Rewe"
              maxLength={200}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
        </div>

        {validationError && (
          <p role="alert" className="text-sm text-rose-600">
            {validationError}
          </p>
        )}

        <div className="flex gap-3 pt-1">
          {isEditing && (
            <button type="button" onClick={handleDelete} className="btn-danger">
              Löschen
            </button>
          )}
          <button className="btn-primary flex-1">{isEditing ? 'Speichern' : 'Hinzufügen'}</button>
        </div>
      </form>
    </Sheet>
  )
}
