import { useState, type FormEvent } from 'react'
import { financeStore, usePrimaryCurrency } from '../../data/store'
import { getTodayISO } from '../../domain/date'
import { SAVINGS_CATEGORY_TEMPLATES, type SavingsBookingDirection } from '../../domain/savingsGoals'
import type { SavingsGoal } from '../../domain/types'
import { translateCategoryName } from '../../i18n/categoryNames'
import { useI18n } from '../../i18n/useI18n'
import { hasFinePointer } from '../../ui/deviceCapabilities'
import { SegmentedControl } from '../../ui/SegmentedControl'
import { Sheet } from '../../ui/Sheet'

interface SavingsGoalDepositFormProps {
  savingsGoal: SavingsGoal
  savedAmount: number
  onClose: () => void
}

/** Betrag für ein Sparziel buchen: erscheint als Eintrag in der Monatsübersicht */
export function SavingsGoalDepositForm({ savingsGoal, savedAmount, onClose }: SavingsGoalDepositFormProps) {
  const { t, language, formatMoney, parseAmount } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const [direction, setDirection] = useState<SavingsBookingDirection>('deposit')
  const [amountText, setAmountText] = useState('')
  const [validationError, setValidationError] = useState('')

  const categoryName = translateCategoryName(SAVINGS_CATEGORY_TEMPLATES[direction], language)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const amount = parseAmount(amountText)
    if (!amount) return setValidationError(t.common.invalidAmount)
    if (direction === 'withdrawal' && amount > savedAmount) {
      return setValidationError(t.goals.maxWithdrawal(formatMoney(savedAmount, primaryCurrency)))
    }
    void financeStore.bookSavingsAmount(savingsGoal, amount, direction, getTodayISO(), t.goals.bookingNote(savingsGoal.name))
    onClose()
  }

  return (
    <Sheet title={`${savingsGoal.icon} ${savingsGoal.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 pb-2">
        <p className="text-sm text-slate-500">{t.goals.savedSoFar(formatMoney(savedAmount, primaryCurrency))}</p>
        <SegmentedControl
          options={[
            { value: 'deposit', label: t.goals.deposit },
            { value: 'withdrawal', label: t.goals.withdraw },
          ]}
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
            placeholder={t.common.zeroAmount}
            aria-label={t.common.amount}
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
          {direction === 'deposit' ? t.goals.depositHint(categoryName) : t.goals.withdrawalHint(categoryName)}
        </p>
        {validationError && (
          <p role="alert" className="text-sm text-rose-600">
            {validationError}
          </p>
        )}
        <button className="btn-primary w-full">{direction === 'deposit' ? t.goals.deposit : t.goals.withdraw}</button>
      </form>
    </Sheet>
  )
}
