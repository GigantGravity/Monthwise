import { financeStore, useFinanceState } from '../data/store'
import type { SyncStatus } from '../data/financeStore'
import { useI18n } from '../i18n/useI18n'

const DOT_CLASS_NAMES: Record<SyncStatus, string> = {
  localOnly: 'bg-slate-400',
  syncing: 'bg-amber-400 animate-pulse',
  synced: 'bg-emerald-500',
  offline: 'bg-slate-400',
  error: 'bg-rose-500',
}

export function SyncStatusBadge() {
  const { t } = useI18n()
  const syncStatus = useFinanceState((state) => state.syncStatus)
  const pendingChangeCount = useFinanceState((state) => state.pendingChangeCount)
  const label = t.sync.status[syncStatus]
  const pendingSuffix = syncStatus === 'offline' && pendingChangeCount ? t.sync.pending(pendingChangeCount) : ''

  return (
    <button
      onClick={() => void financeStore.synchronize()}
      title={`${label}${pendingSuffix} · ${t.sync.tapToSync}`}
      aria-label={label + pendingSuffix}
      // Tippfläche 44 px hoch, ohne dass die Anzeige größer aussieht
      className="relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/70 px-2.5 py-1 text-xs text-slate-500 after:absolute after:-inset-y-2.5 after:inset-x-0 ring-1 ring-black/5 dark:bg-slate-900/70 dark:ring-white/10"
    >
      <span className={`h-2 w-2 rounded-full ${DOT_CLASS_NAMES[syncStatus]}`} />
      <span>{label + pendingSuffix}</span>
    </button>
  )
}
