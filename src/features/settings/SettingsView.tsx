import { useState } from 'react'
import type { MonthKey } from '../../domain/date'
import { useI18n } from '../../i18n/useI18n'
import { BankImportDialog } from '../import/BankImportDialog'
import { AccountSection } from './AccountSection'
import { AppearanceSection } from './AppearanceSection'
import { CurrencySection } from './CurrencySection'
import { DataSection } from './DataSection'
import { DeletionSection } from './DeletionSection'
import { InstallSection } from './InstallSection'
import { LanguageSection } from './LanguageSection'
import { PrivacySection } from './PrivacySection'
import { SettingsRow, SettingsRows } from './SettingsRow'

interface SettingsViewProps {
  /** null = ohne Konto */
  email: string | null
  /** Aus dem Modus ohne Konto zur Anmeldung wechseln */
  onSignInRequested: () => void
  /** Auf dem Handy liegen die Kategorien hier unter „Mehr“ */
  onOpenCategories: () => void
  onOpenMonth: (month: MonthKey) => void
}

export function SettingsView({ email, onSignInRequested, onOpenCategories, onOpenMonth }: SettingsViewProps) {
  const { t } = useI18n()
  const [isImportOpen, setIsImportOpen] = useState(false)
  const hasAccount = email !== null

  return (
    <div className="space-y-4">
      <h1 className="pt-2 text-2xl font-bold">
        <span className="lg:hidden">{t.navigation.more}</span>
        <span className="hidden lg:inline">{t.navigation.settings}</span>
      </h1>
      {/* Am Desktop zwei Spalten, auf dem Handy untereinander: Häufiges zuerst, Löschen zuletzt */}
      <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6 lg:space-y-0">
        <div className="space-y-4 lg:space-y-6">
          <SettingsRows>
            <SettingsRow
              icon="price-tag"
              title={t.settings.categoriesTitle}
              hint={t.settings.categoriesHint}
              onClick={onOpenCategories}
              className="lg:hidden"
            />
            <SettingsRow
              icon="receipt"
              title={t.settings.importStatement}
              hint={t.settings.importHint}
              onClick={() => setIsImportOpen(true)}
            />
          </SettingsRows>
          <AccountSection email={email} onSignInRequested={onSignInRequested} />
          <div className="card divide-y divide-slate-200 dark:divide-slate-800">
            <CurrencySection />
            <LanguageSection />
            <AppearanceSection />
          </div>
        </div>
        <div className="space-y-4 lg:space-y-6">
          <DataSection />
          <InstallSection />
          <PrivacySection hasAccount={hasAccount} />
          <DeletionSection hasAccount={hasAccount} />
        </div>
      </div>

      {isImportOpen && <BankImportDialog onClose={() => setIsImportOpen(false)} onOpenMonth={onOpenMonth} />}
      <p className="text-muted pb-4 text-center text-xs">Monthwise · v{__APP_VERSION__}</p>
    </div>
  )
}
