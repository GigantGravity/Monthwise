import { useState, type FormEvent } from 'react'
import { financeStore } from '../../data/store'
import { formatMoney, parseAmount } from '../../domain/money'
import { applyDeposit } from '../../domain/savingsGoals'
import type { SavingsGoal } from '../../domain/types'
import { hasFinePointer } from '../../ui/deviceCapabilities'
import { SegmentedControl } from '../../ui/SegmentedControl'
import { Sheet } from '../../ui/Sheet'

type DepositDirection = 'deposit' | 'withdrawal'

const DIRECTION_OPTIONS: Array<{ value: DepositDirection; label: string }> = [
  { value: 'deposit', label: 'Einzahlen' },
  { value: 'withdrawal', label: 'Entnehmen' },
]

interface SavingsGoalDepositFormProps {
  savingsGoal: SavingsGoal
  onClose: () => void
}

/** Betrag zu einem Sparziel hinzufügen oder wieder herausnehmen */
export function SavingsGoalDepositForm({ savingsGoal, onClose }: SavingsGoalDepositFormProps) {
  const [direction, setDirection] = useState<DepositDirection>('deposit')
  const [amountText, setAmountText] = useState('')
  const [validationError, setValidationError] = useState('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const amount = parseAmount(amountText)
    if (!amount) return setValidationError('Bitte einen gültigen Betrag eingeben.')
    const savedAmount = applyDeposit(savingsGoal.savedAmount, direction === 'deposit' ? amount : -amount)
    void financeStore.saveSavingsGoal({ ...savingsGoal, savedAmount })
    onClose()
  }

  return (
    <Sheet title={`${savingsGoal.icon} ${savingsGoal.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 pb-2">
        <p className="text-sm text-slate-500">Bisher gespart: {formatMoney(savingsGoal.savedAmount)}</p>
        <SegmentedControl options={DIRECTION_OPTIONS} value={direction} onChange={setDirection} />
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
            className="field py-4 pr-12 text-center text-3xl! font-bold tracking-tight"
          />
          <span className="pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 text-xl font-semibold text-slate-400">€</span>
        </div>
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
