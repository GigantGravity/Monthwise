import { useEffect, useState } from 'react'
import { financeStore, useFinanceState } from '../../data/store'
import { useI18n } from '../../i18n/useI18n'

/** So lange (in Millisekunden) lässt sich das Löschen zurücknehmen */
const UNDO_DURATION = 10_000

/** Ersetzt die Rückfrage vor dem Löschen: Einträge verschwinden sofort und lassen sich kurz danach zurückholen */
export function UndoDeletionToast() {
  const hasDeletedTransactions = useFinanceState((state) => state.deletedTransactions.length > 0)
  return (
    // Der Rahmen ist immer da, sonst lesen Screenreader den neuen Inhalt nicht vor.
    // Im Auswahlmodus rückt der Hinweis über die Leiste mit dem Löschen-Knopf.
    <div
      role="status"
      className="pointer-events-none fixed inset-x-4 bottom-28 z-50 flex justify-center group-has-data-selection-bar/app:bottom-48 lg:bottom-6 lg:group-has-data-selection-bar/app:bottom-28"
      data-testid="undo-toast"
    >
      {hasDeletedTransactions && <UndoDeletion />}
    </div>
  )
}

function UndoDeletion() {
  const { t } = useI18n()
  const deletedTransactions = useFinanceState((state) => state.deletedTransactions)
  /** Wer den Hinweis gerade bedient, soll nicht gegen die Zeit arbeiten */
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    if (isPaused) return
    const timer = setTimeout(() => financeStore.forgetDeletedTransactions(), UNDO_DURATION)
    return () => clearTimeout(timer)
  }, [deletedTransactions, isPaused])

  // Der Knopf steht am Ende der Seite, per Tabulator wäre er kaum rechtzeitig erreichbar
  useEffect(() => {
    function undoOnShortcut(event: KeyboardEvent) {
      const isUndo = (event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z'
      const isTyping = event.target instanceof Element && event.target.matches('input, textarea, select')
      if (!isUndo || isTyping) return
      event.preventDefault()
      void financeStore.restoreDeletedTransactions()
    }
    window.addEventListener('keydown', undoOnShortcut)
    return () => window.removeEventListener('keydown', undoOnShortcut)
  }, [])

  return (
    <div
      onPointerEnter={() => setIsPaused(true)}
      onPointerLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="animate-fade pointer-events-auto flex items-center gap-2 rounded-2xl bg-slate-900 py-1 pl-4 pr-1 text-sm text-white shadow-lg dark:bg-slate-100 dark:text-slate-900"
    >
      <span>{t.entries.deleted(deletedTransactions.length)}</span>
      <button
        onClick={() => void financeStore.restoreDeletedTransactions()}
        aria-keyshortcuts="Control+Z Meta+Z"
        className="min-h-11 rounded-xl px-3 font-semibold text-indigo-300 hover:bg-white/10 dark:text-indigo-700 dark:hover:bg-black/5"
      >
        {t.entries.undo}
      </button>
    </div>
  )
}
