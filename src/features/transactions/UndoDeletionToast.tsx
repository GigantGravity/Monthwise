import { useEffect } from 'react'
import { financeStore, useFinanceState } from '../../data/store'
import { useI18n } from '../../i18n/useI18n'

/** So lange (in Millisekunden) lässt sich das Löschen zurücknehmen */
const UNDO_DURATION = 10_000

/** Ersetzt die Rückfrage vor dem Löschen: Einträge verschwinden sofort und lassen sich kurz danach zurückholen */
export function UndoDeletionToast() {
  const { t } = useI18n()
  const deletedTransactions = useFinanceState((state) => state.deletedTransactions)

  useEffect(() => {
    if (deletedTransactions.length === 0) return
    const timer = setTimeout(() => financeStore.forgetDeletedTransactions(), UNDO_DURATION)
    return () => clearTimeout(timer)
  }, [deletedTransactions])

  return (
    // Der Rahmen ist immer da, sonst lesen Screenreader den neuen Inhalt nicht vor
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-28 z-50 flex justify-center lg:bottom-6"
      data-testid="undo-toast"
    >
      {deletedTransactions.length > 0 && (
        <div className="animate-fade pointer-events-auto flex items-center gap-2 rounded-2xl bg-slate-900 py-1 pl-4 pr-1 text-sm text-white shadow-lg dark:bg-slate-100 dark:text-slate-900">
          <span>{t.entries.deleted(deletedTransactions.length)}</span>
          <button
            onClick={() => void financeStore.restoreDeletedTransactions()}
            className="min-h-11 rounded-xl px-3 font-semibold text-indigo-300 hover:bg-white/10 dark:text-indigo-700 dark:hover:bg-black/5"
          >
            {t.entries.undo}
          </button>
        </div>
      )}
    </div>
  )
}
