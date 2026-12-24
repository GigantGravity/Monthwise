import { useCallback, useMemo, useState } from 'react'
import { financeStore, useFinanceState, usePrimaryCurrency } from '../../data/store'
import { calculateSavedAmounts, sortSavingsGoals } from '../../domain/savingsGoals'
import type { SavingsGoal, Transaction } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'
import { CategoryIcon } from '../../ui/CategoryIcon'
import { RichText } from '../../ui/RichText'
import { UndoToast } from '../../ui/UndoToast'
import { SavingsGoalCard } from './SavingsGoalCard'
import { SavingsGoalDepositForm } from './SavingsGoalDepositForm'
import { SavingsGoalForm } from './SavingsGoalForm'

interface SavingsGoalsViewProps {
  onEditTransaction: (transaction: Transaction) => void
}

export function SavingsGoalsView({ onEditTransaction }: SavingsGoalsViewProps) {
  const { t, formatMoney } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const savingsGoals = useFinanceState((state) => state.savingsGoals)
  const transactions = useFinanceState((state) => state.transactions)
  const savedAmounts = useMemo(() => calculateSavedAmounts(savingsGoals, transactions), [savingsGoals, transactions])
  const getSavedAmount = (savingsGoal: SavingsGoal) => savedAmounts.get(savingsGoal.id) ?? savingsGoal.savedAmount
  const sortedSavingsGoals = useMemo(() => sortSavingsGoals(savingsGoals, savedAmounts), [savingsGoals, savedAmounts])
  const [editedSavingsGoal, setEditedSavingsGoal] = useState<Partial<SavingsGoal> | null>(null)
  // Nur die ID merken, damit das Fenster immer den aktuellen Stand zeigt (z. B. nach Sync von einem anderen Gerät)
  const [depositSavingsGoalId, setDepositSavingsGoalId] = useState<string | null>(null)
  const depositSavingsGoal = savingsGoals.find((savingsGoal) => savingsGoal.id === depositSavingsGoalId)
  const totalSaved = savingsGoals.reduce((sum, savingsGoal) => sum + getSavedAmount(savingsGoal), 0)

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between gap-2 pt-2">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">{t.goals.title}</h1>
          {savingsGoals.length > 1 && (
            <p className="text-muted text-sm tabular-nums">
              <RichText
                text={t.goals.totalSaved(formatMoney(totalSaved, primaryCurrency))}
                boldClassName="text-slate-900 dark:text-slate-100"
              />
            </p>
          )}
        </div>
        {savingsGoals.length > 0 && (
          <button
            onClick={() => setEditedSavingsGoal({})}
            className="btn-ghost min-h-11 shrink-0 bg-white! py-2! text-sm shadow-sm ring-1 ring-black/5 dark:bg-slate-800! dark:ring-white/10"
          >
            {t.goals.add}
          </button>
        )}
      </header>

      {savingsGoals.length === 0 ? (
        <EmptySavingsGoals onCreate={() => setEditedSavingsGoal({})} />
      ) : (
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sortedSavingsGoals.map((savingsGoal) => (
            <SavingsGoalCard
              key={savingsGoal.id}
              savingsGoal={savingsGoal}
              savedAmount={getSavedAmount(savingsGoal)}
              onEdit={() => setEditedSavingsGoal(savingsGoal)}
              onDeposit={() => setDepositSavingsGoalId(savingsGoal.id)}
              onEditTransaction={onEditTransaction}
            />
          ))}
        </div>
      )}

      <SavingsBooking
        savingsGoal={depositSavingsGoal}
        savedAmount={depositSavingsGoal ? getSavedAmount(depositSavingsGoal) : 0}
        onClose={() => setDepositSavingsGoalId(null)}
      />
      {/* Nach dem Hinweis, damit das Fenster ihn verdeckt und nicht umgekehrt */}
      {editedSavingsGoal && <SavingsGoalForm savingsGoal={editedSavingsGoal} onClose={() => setEditedSavingsGoal(null)} />}
    </div>
  )
}

function EmptySavingsGoals({ onCreate }: { onCreate: () => void }) {
  const { t, formatMoneyRounded } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  return (
    <section className="card flex flex-col items-center gap-3 py-8 text-center">
      <CategoryIcon category={{ icon: 'piggy-bank' }} size="large" />
      <h2 className="text-lg font-bold">{t.goals.emptyTitle}</h2>
      <p className="text-muted max-w-sm text-pretty">{t.goals.empty(formatMoneyRounded(1500, primaryCurrency))}</p>
      <button onClick={onCreate} className="btn-primary mt-2">
        {t.goals.createFirst}
      </button>
    </section>
  )
}

interface SavingsBookingProps {
  /** undefined = Fenster zu */
  savingsGoal: SavingsGoal | undefined
  savedAmount: number
  onClose: () => void
}

/** Buchungsfenster und danach der Hinweis mit „Rückgängig“ */
function SavingsBooking({ savingsGoal, savedAmount, onClose }: SavingsBookingProps) {
  const { t, formatMoney } = useI18n()
  const [bookedId, setBookedId] = useState<string | null>(null)
  const booked = useFinanceState((state) => state.transactions.find(({ id }) => id === bookedId))
  // Beide Hinweise stehen an derselben Stelle, der fürs Löschen geht vor
  const hasDeletedTransactions = useFinanceState((state) => state.deletedTransactions.length > 0)
  const forgetBooking = useCallback(() => setBookedId(null), [])

  function undoBooking() {
    if (bookedId) void financeStore.undoCreation([bookedId])
    forgetBooking()
  }

  const isVisible = booked && !hasDeletedTransactions
  return (
    <>
      <UndoToast
        key={bookedId}
        message={
          isVisible ? t.goals[booked.kind === 'expense' ? 'deposited' : 'withdrawn'](formatMoney(booked.amount, booked.currency)) : null
        }
        onUndo={undoBooking}
        onExpire={forgetBooking}
      />
      {savingsGoal && (
        <SavingsGoalDepositForm savingsGoal={savingsGoal} savedAmount={savedAmount} onBooked={setBookedId} onClose={onClose} />
      )}
    </>
  )
}
