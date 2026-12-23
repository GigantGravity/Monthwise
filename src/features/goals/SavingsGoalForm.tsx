import { useState, type FormEvent } from 'react'
import { financeStore, usePrimaryCurrency } from '../../data/store'
import { amountToInputText, parseAmount } from '../../domain/money'
import { SAVINGS_GOAL_ICONS } from '../../domain/savingsGoals'
import type { SavingsGoal } from '../../domain/types'
import { Sheet } from '../../ui/Sheet'

interface SavingsGoalFormProps {
  /** Ohne id = neues Sparziel */
  savingsGoal: Partial<SavingsGoal>
  onClose: () => void
}

export function SavingsGoalForm({ savingsGoal, onClose }: SavingsGoalFormProps) {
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
    if (!trimmedName) return setValidationError('Bitte einen Namen eingeben.')
    if (!targetAmount) return setValidationError('Bitte einen gültigen Zielbetrag eingeben.')
    if (savedAmount === null) return setValidationError('Bitte einen gültigen gesparten Betrag eingeben.')
    void financeStore.saveSavingsGoal({ id: savingsGoal.id, name: trimmedName, icon, targetAmount, savedAmount })
    onClose()
  }

  function handleDelete() {
    if (
      savingsGoal.id &&
      confirm(`Sparziel „${savingsGoal.name}“ löschen? Gebuchte Beträge bleiben als Einträge in der Monatsübersicht erhalten.`)
    ) {
      void financeStore.deleteSavingsGoal(savingsGoal.id)
      onClose()
    }
  }

  return (
    <Sheet title={savingsGoal.id ? 'Sparziel bearbeiten' : 'Neues Sparziel'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4 pb-2" noValidate>
        <input
          className="field"
          placeholder="Name, z. B. Urlaub"
          aria-label="Name"
          maxLength={40}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />

        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Symbol">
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
          <AmountField label="Zielbetrag" placeholder="z. B. 1500" value={targetAmountText} onChange={setTargetAmountText} />
          <AmountField label="Vorher gespart" placeholder="0" value={savedAmountText} onChange={setSavedAmountText} />
        </div>
        <p className="text-xs text-slate-400">
          „Vorher gespart“ ist, was du schon vor der App zurückgelegt hast. Neue Beträge buchst du über „Betrag buchen“, sie erscheinen dann
          als Eintrag in der Monatsübersicht.
        </p>

        {validationError && (
          <p role="alert" className="text-sm text-rose-600">
            {validationError}
          </p>
        )}

        <div className="flex gap-3">
          {savingsGoal.id && (
            <button type="button" onClick={handleDelete} className="btn-danger">
              Löschen
            </button>
          )}
          <button className="btn-primary flex-1">Speichern</button>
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
  const primaryCurrency = usePrimaryCurrency()
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm font-medium text-slate-500">
        {label} ({primaryCurrency})
      </span>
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
