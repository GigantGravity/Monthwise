import { useState, type FormEvent } from 'react'
import { financeStore, usePrimaryCurrency } from '../../data/store'
import { getTodayISO } from '../../domain/date'
import { calculateSavingsGoalProgress, SAVINGS_CATEGORY_TEMPLATES, type SavingsBookingDirection } from '../../domain/savingsGoals'
import type { SavingsGoal } from '../../domain/types'
import { translateCategoryName } from '../../i18n/categoryNames'
import { useI18n } from '../../i18n/useI18n'
import { hasFinePointer } from '../../ui/deviceCapabilities'
import { FieldError } from '../../ui/FieldError'
import { SegmentedControl } from '../../ui/SegmentedControl'
import { Sheet } from '../../ui/Sheet'

const FORM_ID = 'savings-booking-form'
const [AMOUNT_ERROR_ID, DATE_ERROR_ID] = ['savings-booking-amount-error', 'savings-booking-date-error']

interface SavingsGoalDepositFormProps {
  savingsGoal: SavingsGoal
  savedAmount: number
  /** Bekommt die ID des neuen Eintrags, um ihn zurücknehmen zu können */
  onBooked: (transactionId: string) => void
  onClose: () => void
}

/** Betrag für ein Sparziel buchen: erscheint als Eintrag in der Monatsübersicht */
export function SavingsGoalDepositForm({ savingsGoal, savedAmount, onBooked, onClose }: SavingsGoalDepositFormProps) {
  const { t, language, formatMoney, parseAmount } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const [direction, setDirection] = useState<SavingsBookingDirection>('deposit')
  const [amountText, setAmountText] = useState('')
  const [date, setDate] = useState(getTodayISO)
  const [errors, setErrors] = useState<{ amount?: string; date?: string }>({})

  const isDeposit = direction === 'deposit'
  const categoryName = translateCategoryName(SAVINGS_CATEGORY_TEMPLATES[direction], language)
  const { remaining, isReached } = calculateSavingsGoalProgress(savingsGoal.targetAmount, savedAmount)
  const savedText = formatMoney(savedAmount, primaryCurrency)

  function validateAmount(amount: number | null) {
    if (!amount) return t.common.invalidAmount
    if (isDeposit || amount <= savedAmount) return undefined
    return savedAmount > 0 ? t.goals.maxWithdrawal(savedText) : t.goals.nothingToWithdraw
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const amount = parseAmount(amountText)
    const newErrors = {
      amount: validateAmount(amount),
      // In der Zukunft wäre das Geld noch gar nicht zurückgelegt
      date: !date || date > getTodayISO() ? t.goals.invalidBookingDate : undefined,
    }
    if (!amount || newErrors.amount || newErrors.date) return setErrors(newErrors)
    const id = crypto.randomUUID()
    void financeStore.bookSavingsAmount(savingsGoal, { id, amount, direction, date, note: t.goals.bookingNote(savingsGoal.name) })
    onBooked(id)
    onClose()
  }

  return (
    <Sheet
      title={savingsGoal.name}
      onClose={onClose}
      footer={
        <button form={FORM_ID} className="btn-primary w-full">
          {isDeposit ? t.goals.deposit : t.goals.withdraw}
        </button>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="space-y-4 pb-4">
        <p className="text-muted text-sm tabular-nums">
          {isReached ? t.goals.savedSoFar(savedText) : t.goals.savedAndRemaining(savedText, formatMoney(remaining, primaryCurrency))}
        </p>
        <SegmentedControl
          label={t.goals.book}
          options={[
            { value: 'deposit', label: t.goals.deposit },
            { value: 'withdrawal', label: t.goals.withdraw },
          ]}
          value={direction}
          onChange={(value) => {
            setDirection(value)
            setErrors({})
          }}
        />
        <div>
          <div className="relative">
            <input
              // Auf dem Handy erst beim Antippen fokussieren, sonst öffnet sich die Tastatur sofort
              autoFocus={hasFinePointer()}
              inputMode="decimal"
              placeholder={t.common.zeroAmount}
              aria-label={t.common.amount}
              aria-invalid={!!errors.amount}
              aria-describedby={errors.amount && AMOUNT_ERROR_ID}
              value={amountText}
              onChange={(event) => {
                setAmountText(event.target.value)
                setErrors({})
              }}
              className="field px-16! py-4 text-center text-3xl! font-bold tracking-tight"
            />
            <span className="text-muted pointer-events-none absolute right-5 top-1/2 -translate-y-1/2 font-semibold">
              {primaryCurrency}
            </span>
          </div>
          {errors.amount && <FieldError id={AMOUNT_ERROR_ID}>{errors.amount}</FieldError>}
        </div>
        <div>
          <label className="block">
            <span className="text-muted mb-1 block text-sm font-medium">{t.common.date}</span>
            <input
              type="date"
              className="field"
              max={getTodayISO()}
              aria-invalid={!!errors.date}
              aria-describedby={errors.date && DATE_ERROR_ID}
              value={date}
              onChange={(event) => {
                setDate(event.target.value)
                setErrors({})
              }}
            />
          </label>
          {errors.date && <FieldError id={DATE_ERROR_ID}>{errors.date}</FieldError>}
        </div>
        <p className="text-muted text-sm text-pretty">
          {isDeposit ? t.goals.depositHint(categoryName) : t.goals.withdrawalHint(categoryName)}
        </p>
      </form>
    </Sheet>
  )
}
