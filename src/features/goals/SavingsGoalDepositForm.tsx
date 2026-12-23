import { useState, type FormEvent } from 'react'
import { financeStore, usePrimaryCurrency } from '../../data/store'
import { getTodayISO } from '../../domain/date'
import { formatMoney, parseAmount } from '../../domain/money'
import { SAVINGS_CATEGORY_TEMPLATES, type SavingsBookingDirection } from '../../domain/savingsGoals'
import type { SavingsGoal } from '../../domain/types'
import { hasFinePointer } from '../../ui/deviceCapabilities'
import { SegmentedControl } from '../../ui/SegmentedControl'
import { Sheet } from '../../ui/Sheet'

const DIRECTION_OPTIONS: Array<{ value: SavingsBookingDirection; label: string }> = [
  { value: 'deposit', label: 'Einzahlen' },
  { value: 'withdrawal', label: 'Entnehmen' },
]

interface SavingsGoalDepositFormProps {
  savingsGoal: SavingsGoal
  savedAmount: number
  onClose: () => void
}

/** Betrag für ein Sparziel buchen: erscheint als Eintrag in der Monatsübersicht */
export function SavingsGoalDepositForm({ savingsGoal, savedAmount, onClose }: SavingsGoalDepositFormProps) {
  const primaryCurrency = usePrimaryCurrency()
  const [direction, setDirection] = useState<SavingsBookingDirection>('deposit')
  const [amountText, setAmountText] = useState('')
  const [validationError, setValidationError] = useState('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const amount = parseAmount(amountText)
    if (!amount) return setValidationError('Bitte einen gültigen Betrag eingeben.')
    if (direction === 'withdrawal' && amount > savedAmount) {
      return setValidationError(`Du kannst höchstens ${formatMoney(savedAmount, primaryCurrency)} entnehmen.`)
    }
    void financeStore.bookSavingsAmount(savingsGoal, amount, direction, getTodayISO())
    onClose()
  }

  return (
    <Sheet title={`${savingsGoal.icon} ${savingsGoal.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 pb-2">
        <p className="text-sm text-slate-500">Bisher gespart: {formatMoney(savedAmount, primaryCurrency)}</p>
        <SegmentedControl
          options={DIRECTION_OPTIONS}
          value={direction}
          onChange={(value) => {
            setDirection(value)
            setValidationError('')
          }}
        />
        <div className="relative">
          <input
            // Auf dem Handy erst beim Antippen fokussieren, sonst öffnet sich die Tastatur sofort
            autoFocus={hasFinePointer()}
            inputMode="decimal"
            placeholder="0,00"
            aria-label="Betrag"
            value={amountText}
            onChange={(event) => {
              setAmountText(event.target.value)
              setValidationError('')
            }}
            className="field px-16! py-4 text-center text-3xl! font-bold tracking-tight"
          />
          <span className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 font-semibold text-slate-500">
            {primaryCurrency}
          </span>
        </div>
        <p className="text-xs text-slate-400">
          Wird heute als {direction === 'deposit' ? 'Ausgabe' : 'Einnahme'} „{SAVINGS_CATEGORY_TEMPLATES[direction].name}“ in der
          Monatsübersicht eingetragen.
        </p>
        {validationError && (
          <p role="alert" className="text-sm text-rose-600">
            {validationError}
          </p>
        )}
        <button className="btn-primary w-full">{direction === 'deposit' ? 'Einzahlen' : 'Entnehmen'}</button>
      </form>
    </Sheet>
  )
}
