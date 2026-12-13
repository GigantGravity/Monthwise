import { useMemo, useState } from 'react'
import { useFinanceState } from '../../data/store'
import { formatMoney } from '../../domain/money'
import { sortSavingsGoals } from '../../domain/savingsGoals'
import type { SavingsGoal } from '../../domain/types'
import { SavingsGoalCard } from './SavingsGoalCard'
import { SavingsGoalDepositForm } from './SavingsGoalDepositForm'
import { SavingsGoalForm } from './SavingsGoalForm'

export function SavingsGoalsSection() {
  const savingsGoals = useFinanceState((state) => state.savingsGoals)
  const sortedSavingsGoals = useMemo(() => sortSavingsGoals(savingsGoals), [savingsGoals])
  const [editedSavingsGoal, setEditedSavingsGoal] = useState<Partial<SavingsGoal> | null>(null)
  // Nur die ID merken, damit das Fenster immer den aktuellen Stand zeigt (z. B. nach Sync von einem anderen Gerät)
  const [depositSavingsGoalId, setDepositSavingsGoalId] = useState<string | null>(null)
  const depositSavingsGoal = savingsGoals.find((savingsGoal) => savingsGoal.id === depositSavingsGoalId)
  const totalSaved = savingsGoals.reduce((sum, savingsGoal) => sum + savingsGoal.savedAmount, 0)

  return (
    <section className="space-y-4" aria-labelledby="savings-goals-heading">
      <header className="flex items-center justify-between pt-2">
        <h2 id="savings-goals-heading" className="text-2xl font-bold">
          Sparziele
        </h2>
        <button onClick={() => setEditedSavingsGoal({})} className="btn-ghost py-2! text-sm">
          + Neues Ziel
        </button>
      </header>

      {sortedSavingsGoals.length === 0 ? (
        <button
          onClick={() => setEditedSavingsGoal({})}
          className="card w-full text-center text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800/50"
        >
          <p className="text-3xl">🐷</p>
          <p className="mt-2">Spare auf etwas hin, z. B. „Urlaub 1.500 €“.</p>
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Erstes Sparziel anlegen</p>
        </button>
      ) : (
        <>
          {savingsGoals.length > 1 && (
            <p className="px-1 text-sm text-slate-500">
              Insgesamt gespart: <b className="text-slate-700 dark:text-slate-200">{formatMoney(totalSaved)}</b>
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sortedSavingsGoals.map((savingsGoal) => (
              <SavingsGoalCard
                key={savingsGoal.id}
                savingsGoal={savingsGoal}
                onEdit={() => setEditedSavingsGoal(savingsGoal)}
                onDeposit={() => setDepositSavingsGoalId(savingsGoal.id)}
              />
            ))}
          </div>
        </>
      )}

      {editedSavingsGoal && <SavingsGoalForm savingsGoal={editedSavingsGoal} onClose={() => setEditedSavingsGoal(null)} />}
      {depositSavingsGoal && <SavingsGoalDepositForm savingsGoal={depositSavingsGoal} onClose={() => setDepositSavingsGoalId(null)} />}
    </section>
  )
}
