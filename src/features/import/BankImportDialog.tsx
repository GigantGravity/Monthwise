import { useState } from 'react'
import { EXCHANGE_RATES } from '../../data/exchangeRates'
import { financeStore, usePrimaryCurrency } from '../../data/store'
import { readBankStatement, type BankStatementResult } from '../../domain/bankStatementImport'
import { decodeCsvBytes } from '../../domain/csvParser'
import type { Currency } from '../../domain/currency'
import type { MonthKey } from '../../domain/date'
import { convertMoney } from '../../domain/exchangeRates'
import { useI18n } from '../../i18n/useI18n'
import { Sheet } from '../../ui/Sheet'
import { ImportPreview } from './ImportPreview'
import { ImportResult, type ImportedEntry } from './ImportResult'
import { createImportRow, isRowEdited, keepEdits, type ImportRow } from './importRow'
import { StatementFilePicker } from './StatementFilePicker'

export interface LoadedStatement extends Omit<Extract<BankStatementResult, { ok: true }>, 'ok' | 'candidates'> {
  /** Zum erneuten Lesen, wenn Währung oder Vorzeichen umgestellt werden */
  csvText: string
  rows: ImportRow[]
}

export interface ReadingOptions {
  currency?: Currency
  hasPositiveCharges?: boolean
}

interface BankImportDialogProps {
  onClose: () => void
  onOpenMonth: (month: MonthKey) => void
}

/** Kontoauszug (CSV aus dem Online-Banking) einlesen, prüfen und importieren */
export function BankImportDialog({ onClose, onOpenMonth }: BankImportDialogProps) {
  const { t } = useI18n()
  const primaryCurrency = usePrimaryCurrency()
  const [statement, setStatement] = useState<LoadedStatement | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [importedEntries, setImportedEntries] = useState<ImportedEntry[] | null>(null)

  function loadStatement(csvText: string, options: ReadingOptions = {}, previousRows: ImportRow[] = []) {
    const { categories, transactions } = financeStore.getState()
    const { currency = primaryCurrency, hasPositiveCharges } = options
    const result = readBankStatement(csvText, categories, transactions, currency, hasPositiveCharges)
    setErrorMessage(result.ok ? '' : t.import.errors[result.error])
    setStatement(result.ok ? { ...result, csvText, rows: keepEdits(result.candidates.map(createImportRow), previousRows) } : null)
  }

  function updateRows(indexes: number[], patch: Partial<ImportRow>) {
    const updatedIndexes = new Set(indexes)
    setStatement(
      (current) =>
        current && { ...current, rows: current.rows.map((row, index) => (updatedIndexes.has(index) ? { ...row, ...patch } : row)) },
    )
  }

  function importRows() {
    if (!statement) return
    const entries = statement.rows
      .filter((row) => row.isSelected)
      .map(({ kind, amount, currency, date, note, categoryId }) => ({
        id: crypto.randomUUID(),
        kind,
        amount: convertMoney({ amount, currency }, primaryCurrency, date, EXCHANGE_RATES),
        original: currency === primaryCurrency ? null : { amount, currency },
        date,
        note,
        categoryId,
        savingsGoalId: null,
      }))
    // Lokal ist alles sofort gespeichert, auf das Hochladen muss niemand warten
    void financeStore.saveTransactions(entries)
    setImportedEntries(entries)
  }

  function undoImport() {
    void financeStore.undoCreation(importedEntries?.map((entry) => entry.id) ?? [])
    setImportedEntries(null)
  }

  const canDiscardEdits = () => importedEntries !== null || !statement?.rows.some(isRowEdited) || confirm(t.import.confirmDiscard)
  const selectedCount = statement?.rows.filter((row) => row.isSelected).length ?? 0

  if (importedEntries) {
    return (
      <Sheet title={t.import.title} onClose={onClose}>
        <ImportResult
          entries={importedEntries}
          onOpenMonth={(month) => {
            onClose()
            onOpenMonth(month)
          }}
          onUndo={undoImport}
        />
      </Sheet>
    )
  }
  return (
    <Sheet
      title={t.import.title}
      onClose={onClose}
      canClose={canDiscardEdits}
      isWide
      footer={
        statement && (
          <button onClick={importRows} disabled={selectedCount === 0} className="btn-primary w-full">
            {t.import.submit(selectedCount)}
          </button>
        )
      }
    >
      {statement ? (
        <ImportPreview
          statement={statement}
          onReadingChange={(options) => loadStatement(statement.csvText, options, statement.rows)}
          onUpdateRows={updateRows}
          onChooseOtherFile={() => canDiscardEdits() && setStatement(null)}
        />
      ) : (
        <StatementFilePicker
          errorMessage={errorMessage}
          onFileSelected={(file) => void file.arrayBuffer().then((bytes) => loadStatement(decodeCsvBytes(bytes)))}
        />
      )}
    </Sheet>
  )
}
