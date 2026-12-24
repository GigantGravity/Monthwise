import { useState, type FormEvent } from 'react'
import { financeStore, useFinanceState, usePrimaryCurrency } from '../../data/store'
import { isSavingsGoalNameTaken, resolveSavingsGoalIcon, SAVINGS_GOAL_ICONS } from '../../domain/savingsGoals'
import type { SavingsGoal } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { haveValuesChanged } from '../../ui/formValues'
import { IconOption } from '../../ui/IconOption'
import { Sheet } from '../../ui/Sheet'
import { SavingsGoalField } from './SavingsGoalField'

const FORM_ID = 'savings-goal-form'

interface SavingsGoalFormProps {
  /** Ohne id = neues Sparziel */
  savingsGoal: Partial<SavingsGoal>
  onClose: () => void
}

export function SavingsGoalForm({ savingsGoal, onClose }: SavingsGoalFormProps) {
  const primaryCurrency = usePrimaryCurrency()
  const savingsGoals = useFinanceState((state) => state.savingsGoals)
  const { t, amountToInputText, parseAmount } = useI18n()
  const [initialValues] = useState(() => ({
    name: savingsGoal.name ?? '',
    icon: resolveSavingsGoalIcon(savingsGoal.icon ?? SAVINGS_GOAL_ICONS[0]),
    targetText: amountToInputText(savingsGoal.targetAmount),
    // 0 als leeres Feld, damit der Platzhalter steht
    savedText: amountToInputText(savingsGoal.savedAmount || null),
    targetDate: savingsGoal.targetDate ?? '',
  }))
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState<{ name?: string; target?: string; saved?: string }>({})

  function change(patch: Partial<typeof values>) {
    setValues((current) => ({ ...current, ...patch }))
    setErrors({})
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const name = values.name.trim()
    const targetAmount = parseAmount(values.targetText)
    const savedAmount = values.savedText.trim() ? parseAmount(values.savedText) : 0
    const isNameTaken = isSavingsGoalNameTaken(savingsGoals, name, savingsGoal.id)
    const newErrors = {
      name: !name ? t.goals.enterName : isNameTaken ? t.goals.nameTaken : undefined,
      target: !targetAmount ? t.goals.enterTarget : undefined,
      saved: savedAmount === null ? t.goals.enterSaved : undefined,
    }
    if (newErrors.name || !targetAmount || savedAmount === null) return setErrors(newErrors)
    const { icon, targetDate } = values
    void financeStore.saveSavingsGoal({ id: savingsGoal.id, name, icon, targetAmount, savedAmount, targetDate: targetDate || null })
    onClose()
  }

  function handleClose() {
    if (!haveValuesChanged(initialValues, values) || confirm(t.goals.confirmDiscard)) onClose()
  }

  function handleDelete() {
    if (savingsGoal.id && confirm(t.goals.confirmDelete(savingsGoal.name ?? ''))) {
      void financeStore.deleteSavingsGoal(savingsGoal.id)
      onClose()
    }
  }

  return (
    <Sheet
      title={savingsGoal.id ? t.goals.editGoal : t.goals.newGoal}
      onClose={handleClose}
      footer={
        <div className="flex gap-3">
          {savingsGoal.id && (
            <button type="button" onClick={handleDelete} className="btn-danger">
              {t.common.delete}
            </button>
          )}
          <button form={FORM_ID} className="btn-primary flex-1">
            {t.common.save}
          </button>
        </div>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="space-y-4 pb-4" noValidate>
        <SavingsGoalField
          label={t.common.name}
          placeholder={t.goals.nameExample}
          maxLength={40}
          value={values.name}
          onChange={(name) => change({ name })}
          error={errors.name}
        />
        <SavingsGoalField
          label={t.goals.target(primaryCurrency)}
          placeholder={t.goals.targetExample}
          inputMode="decimal"
          value={values.targetText}
          onChange={(targetText) => change({ targetText })}
          error={errors.target}
        />
        <SavingsGoalField
          label={t.goals.targetDate}
          type="date"
          value={values.targetDate}
          onChange={(targetDate) => change({ targetDate })}
          hint={t.goals.targetDateHint}
        />
        <SavingsGoalField
          label={t.goals.savedBefore(primaryCurrency)}
          placeholder="0"
          inputMode="decimal"
          value={values.savedText}
          onChange={(savedText) => change({ savedText })}
          error={errors.saved}
          hint={t.goals.savedBeforeHint}
        />
        <div>
          <p className="text-muted mb-1 text-sm font-medium">{t.common.icon}</p>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t.common.icon}>
            {SAVINGS_GOAL_ICONS.map((icon) => (
              <IconOption key={icon} icon={icon} isSelected={values.icon === icon} onSelect={() => change({ icon })} />
            ))}
          </div>
        </div>
      </form>
    </Sheet>
  )
}
