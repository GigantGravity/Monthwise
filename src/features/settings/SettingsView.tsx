import { useState } from 'react'
import { signOut } from '../../data/auth'
import { financeStore, useFinanceState } from '../../data/store'
import { isCloudSyncEnabled } from '../../data/supabaseClient'
import { buildTransactionsCsv } from '../../domain/csvExport'
import { getTodayISO } from '../../domain/date'
import { getPrimaryCurrency } from '../../domain/primaryCurrency'
import { downloadTextFile } from '../../ui/downloadFile'
import { SegmentedControl } from '../../ui/SegmentedControl'
import { SyncStatusBadge } from '../../ui/SyncStatusBadge'
import { useThemePreference, type ThemePreference } from '../../ui/theme'
import { BankImportDialog } from '../import/BankImportDialog'
import { CurrencySection } from './CurrencySection'

const isInstalledAsApp = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

function exportAsCsv() {
  const { transactions, categories } = financeStore.getState()
  downloadTextFile(`monthwise-${getTodayISO()}.csv`, buildTransactionsCsv(transactions, categories), 'text/csv')
}

function exportAsJson() {
  const { transactions, categories, savingsGoals, userSettings } = financeStore.getState()
  const data = { categories, transactions, savingsGoals, primaryCurrency: getPrimaryCurrency(userSettings) }
  downloadTextFile(`monthwise-${getTodayISO()}.json`, JSON.stringify(data, null, 2), 'application/json')
}

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string }> = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Hell' },
  { value: 'dark', label: 'Dunkel' },
]

async function signOutAndClearDevice() {
  const { pendingChangeCount } = financeStore.getState()
  if (
    pendingChangeCount > 0 &&
    !confirm(`${pendingChangeCount} Änderungen sind noch nicht hochgeladen und gehen verloren. Trotzdem abmelden?`)
  )
    return
  financeStore.clearLocalData()
  await signOut()
}

async function deleteAccountPermanently() {
  const confirmation = prompt(
    'Konto und ALLE Daten endgültig löschen? Das kann nicht rückgängig gemacht werden.\n\nTippe LÖSCHEN zur Bestätigung.',
  )
  if (confirmation !== 'LÖSCHEN') return
  try {
    await financeStore.deleteAccount()
    await signOut()
  } catch (error) {
    alert(`Löschen fehlgeschlagen: ${error instanceof Error ? error.message : error}`)
  }
}

interface SettingsViewProps {
  email: string | null
  /** Aus dem Modus ohne Konto zur Anmeldung wechseln */
  onSignInRequested: () => void
  /** Auf dem Handy liegen die Kategorien hier unter „Mehr“ */
  onOpenCategories: () => void
}

export function SettingsView({ email, onSignInRequested, onOpenCategories }: SettingsViewProps) {
  const transactionCount = useFinanceState((state) => state.transactions.length)
  const syncStatus = useFinanceState((state) => state.syncStatus)
  const lastError = useFinanceState((state) => state.lastError)
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [themePreference, setThemePreference] = useThemePreference()

  return (
    <div className="space-y-4">
      <h1 className="pt-2 text-2xl font-bold">
        <span className="lg:hidden">Mehr</span>
        <span className="hidden lg:inline">Einstellungen</span>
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
              <span className="block font-semibold">Kategorien & Budgets</span>
              <span className="block text-sm text-slate-500">Kategorien anlegen und Monatsbudgets festlegen</span>
            </span>
            <span aria-hidden className="text-xl text-slate-400">
              ›
            </span>
          </button>
          <section className="card space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Konto & Synchronisierung</h2>
              <SyncStatusBadge alwaysShowLabel />
            </div>
            {email ? (
              <>
                <p className="text-sm text-slate-500">
                  Angemeldet als <b className="text-slate-700 dark:text-slate-200">{email}</b>. Melde dich auf deinen anderen Geräten mit
                  demselben Konto an, Änderungen erscheinen dort automatisch.
                </p>
                {syncStatus === 'error' && lastError && (
                  <p className="rounded-xl bg-rose-50 p-2 text-xs text-rose-600 dark:bg-rose-500/10">{lastError}</p>
                )}
                <button onClick={() => void signOutAndClearDevice()} className="btn-ghost w-full">
                  Abmelden
                </button>
              </>
            ) : isCloudSyncEnabled ? (
              <>
                <p className="text-sm text-slate-500">
                  Du nutzt die App <b>ohne Konto</b>, deine Daten sind nur auf diesem Gerät. Mit einem Konto synchronisieren sie zwischen
                  Computer und iPhone. Deine bisherigen Einträge werden dabei übernommen.
                </p>
                <button onClick={onSignInRequested} className="btn-ghost w-full">
                  Anmelden oder Konto erstellen
                </button>
              </>
            ) : (
              <p className="text-sm text-slate-500">
                Die App läuft gerade <b>nur lokal in diesem Browser</b>. Damit deine Daten zwischen Computer und iPhone synchronisieren,
                verbinde Supabase (siehe README).
              </p>
            )}
          </section>

          {!isInstalledAsApp() && (
            <section className="card space-y-2 lg:hidden">
              <h2 className="font-semibold">📲 Als App auf dem iPhone</h2>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-500">
                <li>
                  Diese Seite in <b>Safari</b> öffnen
                </li>
                <li>
                  Auf <b>Teilen</b> tippen (Quadrat mit Pfeil)
                </li>
                <li>
                  <b>„Zum Home-Bildschirm"</b> wählen
                </li>
              </ol>
            </section>
          )}

          <CurrencySection />

          <section className="card space-y-3">
            <h2 className="font-semibold">Darstellung</h2>
            <SegmentedControl options={THEME_OPTIONS} value={themePreference} onChange={setThemePreference} />
            <p className="text-xs text-slate-400">„System“ folgt der Einstellung deines Geräts.</p>
          </section>
        </div>
        <div className="space-y-4 lg:space-y-6">
          <section className="card space-y-3">
            <h2 className="font-semibold">Deine Daten</h2>
            <p className="text-sm text-slate-500">{transactionCount} Einträge gespeichert.</p>
            <button onClick={() => setIsImportOpen(true)} className="btn-primary w-full">
              Kontoauszug importieren (CSV)
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={exportAsCsv} className="btn-ghost">
                CSV (Excel)
              </button>
              <button onClick={exportAsJson} className="btn-ghost">
                JSON (komplett)
              </button>
            </div>
            {email && (
              <button onClick={() => void deleteAccountPermanently()} className="btn-danger w-full">
                Konto und alle Daten löschen
              </button>
            )}
          </section>

          <section className="card space-y-2 text-sm text-slate-500">
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">Datenschutz</h2>
            <p>
              Gespeichert werden nur deine E-Mail-Adresse und die Einträge, die du selbst anlegst. Die Daten liegen verschlüsselt übertragen
              bei Supabase (Server in der EU) und sind nur für dich sichtbar. Es gibt kein Tracking, keine Werbung und keine Weitergabe an
              Dritte.
            </p>
            <p>Du kannst deine Daten jederzeit exportieren oder dein Konto samt allen Daten löschen.</p>
          </section>
        </div>
      </div>

      {isImportOpen && <BankImportDialog onClose={() => setIsImportOpen(false)} />}
      <p className="pb-4 text-center text-xs text-slate-400">Monthwise · v{__APP_VERSION__}</p>
    </div>
  )
}
