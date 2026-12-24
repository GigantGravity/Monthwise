import { useState } from 'react'
import { createBackup } from '../../data/backup'
import { financeStore, useFinanceState } from '../../data/store'
import { buildTransactionsCsv } from '../../domain/csvExport'
import { getTodayISO } from '../../domain/date'
import { translateCategories } from '../../i18n/categoryNames'
import { useI18n } from '../../i18n/useI18n'
import { downloadTextFile } from '../../ui/downloadFile'
import { RestoreDialog } from './RestoreDialog'
import { SettingsRow, SettingsRows } from './SettingsRow'

/** Daten als Datei speichern und zurückholen */
export function DataSection() {
  const { t, language } = useI18n()
  const transactionCount = useFinanceState((state) => state.transactions.length)
  const [isRestoreOpen, setIsRestoreOpen] = useState(false)

  function exportAsCsv() {
    const { transactions, categories } = financeStore.getState()
    const labels = { columns: t.csvColumns, expense: t.common.expense, income: t.common.income }
    const csv = buildTransactionsCsv(transactions, translateCategories(categories, language), language, labels)
    downloadTextFile(`monthwise-${getTodayISO()}.csv`, csv, 'text/csv')
  }

  function exportBackup() {
    const backup = createBackup(financeStore.getState())
    downloadTextFile(`monthwise-${getTodayISO()}.json`, JSON.stringify(backup, null, 2), 'application/json')
  }

  return (
    <section className="space-y-2" aria-label={t.settings.data}>
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h2 className="font-semibold">{t.settings.data}</h2>
        <p className="text-muted text-sm">{t.settings.entriesStored(transactionCount)}</p>
      </div>
      <SettingsRows>
        <SettingsRow
          icon="chart"
          title={t.settings.exportCsv}
          hint={transactionCount > 0 ? t.settings.exportCsvHint : t.settings.nothingToExport}
          isDisabled={transactionCount === 0}
          onClick={exportAsCsv}
        />
        <SettingsRow icon="shield" title={t.settings.saveBackup} hint={t.settings.saveBackupHint} onClick={exportBackup} />
        <SettingsRow icon="refund" title={t.settings.restoreBackup} hint={t.settings.restoreHint} onClick={() => setIsRestoreOpen(true)} />
      </SettingsRows>
      {isRestoreOpen && <RestoreDialog onClose={() => setIsRestoreOpen(false)} />}
    </section>
  )
}
