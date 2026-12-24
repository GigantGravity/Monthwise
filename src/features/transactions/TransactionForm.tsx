import { useMemo, useState, type FormEvent } from 'react'
import { EXCHANGE_RATES } from '../../data/exchangeRates'
import { financeStore, useFinanceState, usePrimaryCurrency } from '../../data/store'
import type { Currency } from '../../domain/currency'
import { getDefaultEntryDate, type MonthKey } from '../../domain/date'
import { convertMoney, findExchangeRate } from '../../domain/exchangeRates'
import type { EntryKind, Transaction } from '../../domain/types'
import { useCategories, useI18n } from '../../i18n/useI18n'
import { CurrencySelect } from '../../ui/CurrencySelect'
import { EntryKindControl } from '../../ui/EntryKindControl'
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
function findCorrectedAmount({ amount, currency, original, date }: Partial<Transaction>): number | null {
  if (amount === undefined || !currency || !original || !date) return null
  return convertMoney(original, currency, date, EXCHANGE_RATES) === amount ? null : amount
}

export function TransactionForm({ transaction, displayedMonth, onClose }: TransactionFormProps) {
  const { t, parseAmount, amountToInputText } = useI18n()
  const categories = useCategories()
  const isEditing = transaction.id !== undefined
  const savingsGoal = useFinanceState((state) => state.savingsGoals.find(({ id }) => id === transaction.savingsGoalId))
  const [kind, setKind] = useState<EntryKind>(transaction.kind ?? 'expense')
  const primaryCurrency = usePrimaryCurrency()
  const [currency, setCurrency] = useState<Currency>(transaction.original?.currency ?? primaryCurrency)
  const [amountText, setAmountText] = useState(amountToInputText(transaction.original?.amount ?? transaction.amount))
  const [date, setDate] = useState(transaction.date ?? getDefaultEntryDate(displayedMonth))
  const [note, setNote] = useState(transaction.note ?? '')
  const [categoryId, setCategoryId] = useState<string | null>(transaction.categoryId ?? null)
  /** Von Hand angepasster umgerechneter Betrag, null = Tageskurs */
  const [correctedText, setCorrectedText] = useState<string | null>(() => {
    const correctedAmount = findCorrectedAmount(transaction)
    return correctedAmount === null ? null : amountToInputText(correctedAmount)
  })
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
    if (!enteredAmount) return setValidationError(t.common.invalidAmount)
    if (!amount) return setValidationError(t.entries.invalidConvertedAmount(primaryCurrency))
    if (!selectedCategoryId) return setValidationError(t.entries.chooseCategory)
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
    if (transaction.id) void financeStore.deleteTransactions([transaction.id])
    onClose()
  }

  return (
    <Sheet title={isEditing ? t.entries.editEntry : t.entries.newEntry} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 pb-2">
        {/* Mit der Art würde aus einer Einzahlung eine Entnahme, der Stand des Ziels wäre falsch */}
        {savingsGoal ? (
          <p className="text-muted text-sm text-pretty">
            {kind === 'expense' ? t.goals.depositFor(savingsGoal.name) : t.goals.withdrawalFrom(savingsGoal.name)}
          </p>
        ) : (
          <EntryKindControl value={kind} onChange={setKind} />
        )}

        <div className="flex gap-2">
          <input
            // Auf dem Handy erst beim Antippen fokussieren, sonst öffnet sich die Tastatur sofort
            autoFocus={!isEditing && hasFinePointer()}
            inputMode="decimal"
            placeholder={t.common.zeroAmount}
            aria-label={t.common.amount}
            value={amountText}
            onChange={(event) => {
              setAmountText(event.target.value)
              setCorrectedText(null)
              setValidationError('')
            }}
            className="field flex-1 py-5 text-center text-4xl! font-bold tracking-tight placeholder:text-slate-500!"
          />
          <CurrencySelect
            isCompact
            label={t.common.currency}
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
            <span className="mb-1 block text-sm font-medium text-slate-500">{t.common.date}</span>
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
            <span className="mb-1 block text-sm font-medium text-slate-500">{t.common.note}</span>
            <input
              className="field"
              placeholder={t.common.noteExample}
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
              {t.common.delete}
            </button>
          )}
          <button className="btn-primary flex-1">{isEditing ? t.common.save : t.common.add}</button>
        </div>
      </form>
    </Sheet>
  )
}
