import { useMemo, useState } from 'react'
import { useFinanceState, usePrimaryCurrency } from '../../data/store'
import { calculateSavedAmounts, sortSavingsGoals } from '../../domain/savingsGoals'
import type { SavingsGoal } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { RichText } from '../../ui/RichText'
import { SavingsGoalCard } from './SavingsGoalCard'
import { SavingsGoalDepositForm } from './SavingsGoalDepositForm'
import { SavingsGoalForm } from './SavingsGoalForm'

export function SavingsGoalsView() {
  const { t, formatMoney, formatMoneyRounded } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const savingsGoals = useFinanceState((state) => state.savingsGoals)
  const transactions = useFinanceState((state) => state.transactions)
  const savedAmounts = useMemo(() => calculateSavedAmounts(savingsGoals, transactions), [savingsGoals, transactions])
  const getSavedAmount = (savingsGoal: SavingsGoal) => savedAmounts.get(savingsGoal.id) ?? savingsGoal.savedAmount
  const sortedSavingsGoals = useMemo(() => sortSavingsGoals(savingsGoals), [savingsGoals])
  const [editedSavingsGoal, setEditedSavingsGoal] = useState<Partial<SavingsGoal> | null>(null)
  // Nur die ID merken, damit das Fenster immer den aktuellen Stand zeigt (z. B. nach Sync von einem anderen Gerät)
  const [depositSavingsGoalId, setDepositSavingsGoalId] = useState<string | null>(null)
  const depositSavingsGoal = savingsGoals.find((savingsGoal) => savingsGoal.id === depositSavingsGoalId)
  const totalSaved = savingsGoals.reduce((sum, savingsGoal) => sum + getSavedAmount(savingsGoal), 0)

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between pt-2">
        <h1 className="text-2xl font-bold">{t.goals.title}</h1>
        <button onClick={() => setEditedSavingsGoal({})} className="btn-ghost py-2! text-sm">
          {t.goals.add}
        </button>
      </header>

      {sortedSavingsGoals.length === 0 ? (
        <button
          onClick={() => setEditedSavingsGoal({})}
          className="card w-full text-center text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/50"
        >
          <p className="text-3xl">🐷</p>
          <p className="mt-2">{t.goals.empty(formatMoneyRounded(1500, primaryCurrency))}</p>
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">{t.goals.createFirst}</p>
        </button>
      ) : (
        <>
          {savingsGoals.length > 1 && (
            <p className="px-1 text-sm text-slate-500">
              <RichText
                text={t.goals.totalSaved(formatMoney(totalSaved, primaryCurrency))}
                boldClassName="text-slate-700 dark:text-slate-200"
              />
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sortedSavingsGoals.map((savingsGoal) => (
              <SavingsGoalCard
                key={savingsGoal.id}
                savingsGoal={savingsGoal}
                savedAmount={getSavedAmount(savingsGoal)}
                onEdit={() => setEditedSavingsGoal(savingsGoal)}
                onDeposit={() => setDepositSavingsGoalId(savingsGoal.id)}
              />
            ))}
          </div>
        </>
      )}

      {editedSavingsGoal && <SavingsGoalForm savingsGoal={editedSavingsGoal} onClose={() => setEditedSavingsGoal(null)} />}
      {depositSavingsGoal && (
        <SavingsGoalDepositForm
          savingsGoal={depositSavingsGoal}
          savedAmount={getSavedAmount(depositSavingsGoal)}
          onClose={() => setDepositSavingsGoalId(null)}
        />
      )}
    </div>
  )
}
