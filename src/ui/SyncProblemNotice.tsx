import { useState } from 'react'
import type { SyncStatus } from '../data/financeStore'
import { financeStore, useFinanceState } from '../data/store'
import { useI18n } from '../i18n/useI18n'

/** Meldet Probleme beim Synchronisieren in Worten. Läuft alles, erscheint nichts. */
export function SyncProblemNotice() {
  const { t } = useI18n()
  const syncStatus = useFinanceState((state) => state.syncStatus)
  // Während eines neuen Versuchs bleibt die Meldung stehen, sonst springt die Seite bei jeder Wiederholung
  const [settledStatus, setSettledStatus] = useState<SyncStatus>(syncStatus)
  if (syncStatus !== 'syncing' && syncStatus !== settledStatus) setSettledStatus(syncStatus)
  const problem = settledStatus === 'offline' || settledStatus === 'error' ? settledStatus : null

  return (
    // Der Rahmen ist immer da, sonst lesen Screenreader die neue Meldung nicht vor
    <div role="status">
      {problem && (
        <div
          className={`flex items-center justify-between gap-2 rounded-2xl py-1 pl-4 pr-1 text-sm ${
            problem === 'error'
              ? 'bg-rose-50 text-rose-800 dark:bg-rose-500/10 dark:text-rose-300'
              : 'bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
          }`}
        >
          <span className="py-1">{t.sync.problems[problem]}</span>
          <button
            onClick={() => void financeStore.synchronize()}
            disabled={syncStatus === 'syncing'}
            className="min-h-11 shrink-0 rounded-xl px-3 font-semibold hover:bg-black/5 disabled:opacity-60 dark:hover:bg-white/10"
          >
            {t.sync.retry}
          </button>
        </div>
      )}
    </div>
  )
}
