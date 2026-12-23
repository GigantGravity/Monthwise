import { useMemo, useState, type FormEvent } from 'react'
import { EXCHANGE_RATES } from '../../data/exchangeRates'
import { financeStore, useFinanceState, usePrimaryCurrency } from '../../data/store'
import type { Currency } from '../../domain/currency'
import { getDefaultEntryDate, type MonthKey } from '../../domain/date'
import { convertMoney, findExchangeRate } from '../../domain/exchangeRates'
import { amountToInputText, parseAmount } from '../../domain/money'
import type { EntryKind, Transaction } from '../../domain/types'
import { CurrencySelect } from '../../ui/CurrencySelect'
import { ENTRY_KIND_OPTIONS, SegmentedControl } from '../../ui/SegmentedControl'
import { Sheet } from '../../ui/Sheet'
import { hasFinePointer } from '../../ui/deviceCapabilities'
import { CategoryPicker } from './CategoryPicker'
import { ConvertedAmountField } from './ConvertedAmountField'

interface TransactionFormProps {
  /** Leeres Objekt = neuer Eintrag */
  transaction: Partial<Transaction>
  displayedMonth: MonthKey
  onClose: () => void
}

/** Weicht der gespeicherte Betrag vom Tageskurs ab (z. B. von Hand angepasst), bleibt er beim Bearbeiten erhalten */
function findCorrectedAmountText({ amount, currency, original, date }: Partial<Transaction>): string | null {
  if (amount === undefined || !currency || !original || !date) return null
  return convertMoney(original, currency, date, EXCHANGE_RATES) === amount ? null : amountToInputText(amount)
}

export function TransactionForm({ transaction, displayedMonth, onClose }: TransactionFormProps) {
  const categories = useFinanceState((state) => state.categories)
  const isEditing = transaction.id !== undefined
  const [kind, setKind] = useState<EntryKind>(transaction.kind ?? 'expense')
  const primaryCurrency = usePrimaryCurrency()
  const [currency, setCurrency] = useState<Currency>(transaction.original?.currency ?? primaryCurrency)
  const [amountText, setAmountText] = useState(amountToInputText(transaction.original?.amount ?? transaction.amount))
  const [date, setDate] = useState(transaction.date ?? getDefaultEntryDate(displayedMonth))
  const [note, setNote] = useState(transaction.note ?? '')
  const [categoryId, setCategoryId] = useState<string | null>(transaction.categoryId ?? null)
  /** Von Hand angepasster umgerechneter Betrag, null = Tageskurs */
  const [correctedText, setCorrectedText] = useState(() => findCorrectedAmountText(transaction))
  const [validationError, setValidationError] = useState('')

  const categoriesOfKind = useMemo(() => categories.filter((category) => category.kind === kind), [categories, kind])
  const selectedCategoryId = categoriesOfKind.some((category) => category.id === categoryId) ? categoryId : null

  const isForeignCurrency = currency !== primaryCurrency
  const enteredAmount = parseAmount(amountText)
  const calculatedAmount =
    enteredAmount === null ? null : convertMoney({ amount: enteredAmount, currency }, primaryCurrency, date, EXCHANGE_RATES)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const amount = isForeignCurrency && correctedText !== null ? parseAmount(correctedText) : calculatedAmount
    if (!enteredAmount) return setValidationError('Bitte einen gültigen Betrag eingeben.')
    if (!amount) return setValidationError(`Bitte einen gültigen umgerechneten Betrag in ${primaryCurrency} eingeben.`)
    if (!selectedCategoryId) return setValidationError('Bitte eine Kategorie wählen.')
    void financeStore.saveTransaction({
      id: transaction.id,
      kind,
      amount,
      original: isForeignCurrency ? { amount: enteredAmount, currency } : null,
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

        <div className="flex gap-2">
          <input
            // Auf dem Handy erst beim Antippen fokussieren, sonst öffnet sich die Tastatur sofort
            autoFocus={!isEditing && hasFinePointer()}
            inputMode="decimal"
            placeholder="0,00"
            aria-label="Betrag"
            value={amountText}
            onChange={(event) => {
              setAmountText(event.target.value)
              setCorrectedText(null)
              setValidationError('')
            }}
            className="field flex-1 py-5 text-center text-4xl! font-bold tracking-tight"
          />
          <CurrencySelect
            isCompact
            label="Währung"
            value={currency}
            onChange={(newCurrency) => {
              setCurrency(newCurrency)
              setCorrectedText(null)
            }}
          />
        </div>

        {isForeignCurrency && (
          <ConvertedAmountField
            from={currency}
            to={primaryCurrency}
            exchangeRate={findExchangeRate(currency, primaryCurrency, date, EXCHANGE_RATES)}
            value={correctedText ?? amountToInputText(calculatedAmount)}
            isCorrected={correctedText !== null}
            onChange={(value) => {
              setCorrectedText(value)
              setValidationError('')
            }}
            onReset={() => setCorrectedText(null)}
          />
        )}

        <CategoryPicker
          categories={categoriesOfKind}
          selectedCategoryId={selectedCategoryId}
          onSelect={(newCategoryId) => {
            setCategoryId(newCategoryId)
            setValidationError('')
          }}
        />

        <div className="grid grid-cols-2 gap-3">
          <label className="block min-w-0">
            <span className="mb-1 block text-sm font-medium text-slate-500">Datum</span>
            <input
              type="date"
              required
              className="field"
              value={date}
              onChange={(event) => {
                setDate(event.target.value)
                setCorrectedText(null)
              }}
            />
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
