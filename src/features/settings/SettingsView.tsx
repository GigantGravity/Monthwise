import { useState } from 'react'
import { signOut } from '../../data/auth'
import { financeStore, useFinanceState } from '../../data/store'
import { isCloudSyncEnabled } from '../../data/supabaseClient'
import { buildTransactionsCsv } from '../../domain/csvExport'
import { getTodayISO, type MonthKey } from '../../domain/date'
import type { Language } from '../../domain/language'
import { getPrimaryCurrency } from '../../domain/primaryCurrency'
import { downloadTextFile } from '../../ui/downloadFile'
import { RichText } from '../../ui/RichText'
import { SegmentedControl } from '../../ui/SegmentedControl'
import { SyncStatusBadge } from '../../ui/SyncStatusBadge'
import { useThemePreference } from '../../ui/theme'
import { BankImportDialog } from '../import/BankImportDialog'
import { CurrencySection } from './CurrencySection'
import { LanguageSection } from './LanguageSection'
import { translateCategories } from '../../i18n/categoryNames'
import type { Translations } from '../../i18n/de'
import { useI18n } from '../../i18n/useI18n'

const isInstalledAsApp = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

function exportAsCsv(t: Translations, language: Language) {
  const { transactions, categories } = financeStore.getState()
  const labels = { columns: t.csvColumns, expense: t.common.expense, income: t.common.income }
  const csv = buildTransactionsCsv(transactions, translateCategories(categories, language), language, labels)
  downloadTextFile(`monthwise-${getTodayISO()}.csv`, csv, 'text/csv')
}

function exportAsJson() {
  const { transactions, categories, savingsGoals, userSettings } = financeStore.getState()
  const data = { categories, transactions, savingsGoals, primaryCurrency: getPrimaryCurrency(userSettings) }
  downloadTextFile(`monthwise-${getTodayISO()}.json`, JSON.stringify(data, null, 2), 'application/json')
}

async function signOutAndClearDevice(t: Translations) {
  const { pendingChangeCount } = financeStore.getState()
  if (pendingChangeCount > 0 && !confirm(t.settings.confirmSignOut(pendingChangeCount))) return
  financeStore.clearLocalData()
  await signOut()
}

async function deleteAccountPermanently(t: Translations) {
  if (prompt(t.settings.deleteAccountPrompt) !== t.settings.deleteAccountWord) return
  try {
    await financeStore.deleteAccount()
    await signOut()
  } catch (error) {
    alert(t.settings.deleteFailed(error instanceof Error ? error.message : String(error)))
  }
}

interface SettingsViewProps {
  email: string | null
  /** Aus dem Modus ohne Konto zur Anmeldung wechseln */
  onSignInRequested: () => void
  /** Auf dem Handy liegen die Kategorien hier unter „Mehr“ */
  onOpenCategories: () => void
  onOpenMonth: (month: MonthKey) => void
}

export function SettingsView({ email, onSignInRequested, onOpenCategories, onOpenMonth }: SettingsViewProps) {
  const { t, language } = useI18n()
  const transactionCount = useFinanceState((state) => state.transactions.length)
  const syncStatus = useFinanceState((state) => state.syncStatus)
  const lastError = useFinanceState((state) => state.lastError)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [themePreference, setThemePreference] = useThemePreference()

  return (
    <div className="space-y-4">
      <h1 className="pt-2 text-2xl font-bold">
        <span className="lg:hidden">{t.navigation.more}</span>
        <span className="hidden lg:inline">{t.navigation.settings}</span>
      </h1>
      {/* Am Desktop zwei Spalten, auf dem Handy untereinander */}
      <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
        <div className="space-y-4 lg:space-y-6">
          <button
            onClick={onOpenCategories}
            className="card flex w-full items-center gap-3 text-left hover:bg-slate-50 lg:hidden dark:hover:bg-slate-800/50"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-xl dark:bg-indigo-500/15">🗂️</span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{t.settings.categoriesTitle}</span>
              <span className="block text-sm text-slate-500">{t.settings.categoriesHint}</span>
            </span>
            <span aria-hidden className="text-xl text-slate-400">
              ›
            </span>
          </button>
          <section className="card space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">{t.settings.account}</h2>
              <SyncStatusBadge />
            </div>
            {email ? (
              <>
                <p className="text-sm text-slate-500">
                  <RichText text={t.settings.signedInAs(email)} boldClassName="text-slate-700 dark:text-slate-200" />
                </p>
                {syncStatus === 'error' && lastError && (
                  <p className="rounded-xl bg-rose-50 p-2 text-xs text-rose-600 dark:bg-rose-500/10">{lastError}</p>
                )}
                <button onClick={() => void signOutAndClearDevice(t)} className="btn-ghost w-full">
                  {t.settings.signOut}
                </button>
              </>
            ) : isCloudSyncEnabled ? (
              <>
                <p className="text-sm text-slate-500">
                  <RichText text={t.settings.withoutAccount} />
                </p>
                <button onClick={onSignInRequested} className="btn-ghost w-full">
                  {t.settings.signInOrCreate}
                </button>
              </>
            ) : (
              <p className="text-sm text-slate-500">
                <RichText text={t.settings.localOnly} />
              </p>
            )}
          </section>

          {!isInstalledAsApp() && (
            <section className="card space-y-2 lg:hidden">
              <h2 className="font-semibold">📲 {t.settings.installTitle}</h2>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-500">
                {t.settings.installSteps.map((step) => (
                  <li key={step}>
                    <RichText text={step} />
                  </li>
                ))}
              </ol>
            </section>
          )}

          <CurrencySection />

          <LanguageSection />

          <section className="card space-y-3" aria-label={t.settings.appearance}>
            <h2 className="font-semibold">{t.settings.appearance}</h2>
            <SegmentedControl
              options={[
                { value: 'system', label: t.settings.system },
                { value: 'light', label: t.settings.light },
                { value: 'dark', label: t.settings.dark },
              ]}
              value={themePreference}
              onChange={setThemePreference}
            />
            <p className="text-xs text-slate-400">{t.settings.appearanceHint}</p>
          </section>
        </div>
        <div className="space-y-4 lg:space-y-6">
          <section className="card space-y-3">
            <h2 className="font-semibold">{t.settings.data}</h2>
            <p className="text-sm text-slate-500">{t.settings.entriesStored(transactionCount)}</p>
            <button onClick={() => setIsImportOpen(true)} className="btn-primary w-full">
              {t.settings.importStatement}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => exportAsCsv(t, language)} className="btn-ghost">
                {t.settings.exportCsv}
              </button>
              <button onClick={exportAsJson} className="btn-ghost">
                {t.settings.exportJson}
              </button>
            </div>
            {email && (
              <button onClick={() => void deleteAccountPermanently(t)} className="btn-danger w-full">
                {t.settings.deleteAccount}
              </button>
            )}
          </section>

          <section className="card space-y-2 text-sm text-slate-500">
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">{t.settings.privacy}</h2>
            {t.settings.privacyText.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </section>
        </div>
      </div>

      {isImportOpen && <BankImportDialog onClose={() => setIsImportOpen(false)} onOpenMonth={onOpenMonth} />}
      <p className="pb-4 text-center text-xs text-slate-400">Monthwise · v{__APP_VERSION__}</p>
    </div>
  )
}
