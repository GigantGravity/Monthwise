import { financeStore, useFinanceState } from '../data/store'
import type { SyncStatus } from '../data/financeStore'

const STATUS_STYLES: Record<SyncStatus, { dotClassName: string; label: string }> = {
  localOnly: { dotClassName: 'bg-slate-400', label: 'Nur auf diesem Gerät' },
  syncing: { dotClassName: 'bg-amber-400 animate-pulse', label: 'Synchronisiere…' },
  synced: { dotClassName: 'bg-emerald-500', label: 'Synchronisiert' },
  offline: { dotClassName: 'bg-slate-400', label: 'Offline' },
  error: { dotClassName: 'bg-rose-500', label: 'Sync-Fehler' },
}

/** Auf schmalen Bildschirmen nur der Punkt, außer `alwaysShowLabel` ist gesetzt */
export function SyncStatusBadge({ alwaysShowLabel = false }: { alwaysShowLabel?: boolean }) {
  const syncStatus = useFinanceState((state) => state.syncStatus)
  const pendingChangeCount = useFinanceState((state) => state.pendingChangeCount)
  const { dotClassName, label } = STATUS_STYLES[syncStatus]
  const pendingSuffix = syncStatus === 'offline' && pendingChangeCount ? ` · ${pendingChangeCount} ausstehend` : ''

  return (
    <button
      onClick={() => void financeStore.synchronize()}
      title={`${label}${pendingSuffix} · Tippen zum Synchronisieren`}
      aria-label={label + pendingSuffix}
      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/70 p-2 text-xs sm:px-2.5 sm:py-1 text-slate-500 ring-1 ring-black/5 dark:bg-slate-900/70 dark:ring-white/10"
    >
      <span className={`h-2 w-2 rounded-full ${dotClassName}`} />
      <span className={alwaysShowLabel ? '' : 'hidden sm:inline'}>{label + pendingSuffix}</span>
    </button>
  )
}
