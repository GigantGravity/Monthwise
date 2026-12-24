import { financeStore, useFinanceState } from '../../data/store'
import { useI18n } from '../../i18n/useI18n'
import { UndoToast } from '../../ui/UndoToast'

const restoreDeletedTransactions = () => void financeStore.restoreDeletedTransactions()
const forgetDeletedTransactions = () => financeStore.forgetDeletedTransactions()

/** Ersetzt die Rückfrage vor dem Löschen: Einträge verschwinden sofort und lassen sich kurz danach zurückholen */
export function UndoDeletionToast() {
  const { t } = useI18n()
  const deletedCount = useFinanceState((state) => state.deletedTransactions.length)
  return (
    <UndoToast
      message={deletedCount > 0 ? t.entries.deleted(deletedCount) : null}
      onUndo={restoreDeletedTransactions}
      onExpire={forgetDeletedTransactions}
    />
  )
}
