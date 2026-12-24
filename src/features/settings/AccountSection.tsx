import { signOut } from '../../data/auth'
import { financeStore, useFinanceState } from '../../data/store'
import { isCloudSyncEnabled } from '../../data/supabaseClient'
import { useI18n } from '../../i18n/useI18n'
import { RichText } from '../../ui/RichText'
import { SyncStatusBadge } from '../../ui/SyncStatusBadge'

interface AccountSectionProps {
  /** null = ohne Konto */
  email: string | null
  onSignInRequested: () => void
}

export function AccountSection({ email, onSignInRequested }: AccountSectionProps) {
  const { t } = useI18n()
  const syncStatus = useFinanceState((state) => state.syncStatus)
  const lastError = useFinanceState((state) => state.lastError)

  async function handleSignOut() {
    const { pendingChangeCount } = financeStore.getState()
    if (pendingChangeCount > 0 && !confirm(t.settings.confirmSignOut(pendingChangeCount))) return
    financeStore.clearLocalData()
    await signOut()
  }

  return (
    <section className="card space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">{t.settings.account}</h2>
        <SyncStatusBadge />
      </div>
      <p className="text-muted text-sm text-pretty wrap-anywhere">
        <RichText
          text={email ? t.settings.signedInAs(email) : isCloudSyncEnabled ? t.settings.withoutAccount : t.settings.localOnly}
          boldClassName="text-slate-900 dark:text-slate-100"
        />
      </p>
      {syncStatus === 'error' && lastError && (
        <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-400">{lastError}</p>
      )}
      {email && (
        <button onClick={() => void handleSignOut()} className="btn-ghost w-full">
          {t.settings.signOut}
        </button>
      )}
      {!email && isCloudSyncEnabled && (
        <button onClick={onSignInRequested} className="btn-ghost w-full">
          {t.settings.signInOrCreate}
        </button>
      )}
    </section>
  )
}
