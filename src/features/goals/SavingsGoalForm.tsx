import { useState, type FormEvent } from 'react'
import { financeStore, usePrimaryCurrency } from '../../data/store'
import { SAVINGS_GOAL_ICONS } from '../../domain/savingsGoals'
import type { SavingsGoal } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { Sheet } from '../../ui/Sheet'

interface SavingsGoalFormProps {
  /** Ohne id = neues Sparziel */
  savingsGoal: Partial<SavingsGoal>
  onClose: () => void
}

export function SavingsGoalForm({ savingsGoal, onClose }: SavingsGoalFormProps) {
  const primaryCurrency = usePrimaryCurrency()
  const { t, amountToInputText, parseAmount } = useI18n()
  const [name, setName] = useState(savingsGoal.name ?? '')
  const [icon, setIcon] = useState(savingsGoal.icon ?? SAVINGS_GOAL_ICONS[0])
  const [targetAmountText, setTargetAmountText] = useState(amountToInputText(savingsGoal.targetAmount))
  const [savedAmountText, setSavedAmountText] = useState(amountToInputText(savingsGoal.savedAmount))
  const [validationError, setValidationError] = useState('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmedName = name.trim()
    const targetAmount = parseAmount(targetAmountText)
    const savedAmount = savedAmountText.trim() ? parseAmount(savedAmountText) : 0
    if (!trimmedName) return setValidationError(t.goals.enterName)
    if (!targetAmount) return setValidationError(t.goals.enterTarget)
    if (savedAmount === null) return setValidationError(t.goals.enterSaved)
    void financeStore.saveSavingsGoal({ id: savingsGoal.id, name: trimmedName, icon, targetAmount, savedAmount })
    onClose()
  }

  function handleDelete() {
    if (savingsGoal.id && confirm(t.goals.confirmDelete(savingsGoal.name ?? ''))) {
      void financeStore.deleteSavingsGoal(savingsGoal.id)
      onClose()
    }
  }

  return (
    <Sheet title={savingsGoal.id ? t.goals.editGoal : t.goals.newGoal} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 pb-2" noValidate>
        <input
          className="field"
          placeholder={t.goals.nameExample}
          aria-label={t.common.name}
          maxLength={40}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />

        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t.common.icon}>
          {SAVINGS_GOAL_ICONS.map((iconOption) => (
            <button
              type="button"
              key={iconOption}
              role="radio"
              aria-checked={icon === iconOption}
              onClick={() => setIcon(iconOption)}
              className={`grid h-10 w-10 place-items-center rounded-xl text-xl ${
                icon === iconOption ? 'bg-indigo-100 ring-2 ring-indigo-500 dark:bg-indigo-500/20' : 'bg-slate-50 dark:bg-slate-800'
              }`}
            >
              {iconOption}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <AmountField
            label={t.goals.target(primaryCurrency)}
            placeholder={t.goals.targetExample}
            value={targetAmountText}
            onChange={setTargetAmountText}
          />
          <AmountField label={t.goals.savedBefore(primaryCurrency)} placeholder="0" value={savedAmountText} onChange={setSavedAmountText} />
        </div>
        <p className="text-xs text-slate-400">{t.goals.savedBeforeHint}</p>

        {validationError && (
          <p role="alert" className="text-sm text-rose-600">
            {validationError}
          </p>
        )}

        <div className="flex gap-3">
          {savingsGoal.id && (
            <button type="button" onClick={handleDelete} className="btn-danger">
              {t.common.delete}
            </button>
          )}
          <button className="btn-primary flex-1">{t.common.save}</button>
        </div>
      </form>
    </Sheet>
  )
}

interface AmountFieldProps {
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
}

function AmountField({ label, placeholder, value, onChange }: AmountFieldProps) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm font-medium text-slate-500">{label}</span>
      <input
        className="field"
        inputMode="decimal"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}
