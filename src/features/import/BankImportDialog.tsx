import { useState, type ChangeEvent } from 'react'
import { EXCHANGE_RATES } from '../../data/exchangeRates'
import { financeStore, usePrimaryCurrency } from '../../data/store'
import { readBankStatement } from '../../domain/bankStatementImport'
import type { Currency } from '../../domain/currency'
import { decodeCsvBytes } from '../../domain/csvParser'
import { convertMoney } from '../../domain/exchangeRates'
import { useCategories, useI18n } from '../../i18n/useI18n'
import { CurrencySelect } from '../../ui/CurrencySelect'
import { RichText } from '../../ui/RichText'
import { Sheet } from '../../ui/Sheet'
import { ImportPreview, type ImportRow } from './ImportPreview'

interface LoadedStatement {
  /** Zum erneuten Lesen, wenn die Vorzeichen umgeschaltet werden */
  csvText: string
  rows: ImportRow[]
  hasPositiveCharges: boolean | null
  unsupportedCurrencyCount: number
}

/** Kontoauszug (CSV aus dem Online-Banking) einlesen, prüfen und importieren */
export function BankImportDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n()
  const categories = useCategories()
  const primaryCurrency = usePrimaryCurrency()
  const [accountCurrency, setAccountCurrency] = useState<Currency>(primaryCurrency)
  const [statement, setStatement] = useState<LoadedStatement | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [importedCount, setImportedCount] = useState<number | null>(null)

  function loadStatement(csvText: string, chosenPositiveCharges?: boolean) {
    const { categories: storedCategories, transactions } = financeStore.getState()
    const result = readBankStatement(csvText, storedCategories, transactions, accountCurrency, chosenPositiveCharges)
    if (!result.ok) {
      setErrorMessage(t.import.errors[result.error])
      setStatement(null)
      return
    }
    setErrorMessage('')
    setStatement({
      csvText,
      hasPositiveCharges: result.hasPositiveCharges,
      unsupportedCurrencyCount: result.unsupportedCurrencyCount,
      rows: result.candidates.map((candidate) => ({
        ...candidate,
        isSelected: !candidate.isDuplicate && !candidate.isPayPalPayment && !candidate.isCashWithdrawal && !candidate.isCardBillPayment,
        categoryId: candidate.suggestedCategoryId,
      })),
    })
  }

  async function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) loadStatement(decodeCsvBytes(await file.arrayBuffer()))
  }

  const updateRow = (index: number, patch: Partial<ImportRow>) =>
    setStatement(
      (current) => current && { ...current, rows: current.rows.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)) },
    )

  async function handleImport() {
    if (!statement) return
    const selectedRows = statement.rows.filter((row) => row.isSelected)
    await financeStore.saveTransactions(
      selectedRows.map(({ kind, amount, currency, date, note, categoryId }) => ({
        kind,
        amount: convertMoney({ amount, currency }, primaryCurrency, date, EXCHANGE_RATES),
        original: currency === primaryCurrency ? null : { amount, currency },
        date,
        note,
        categoryId,
        savingsGoalId: null,
      })),
    )
    setImportedCount(selectedRows.length)
  }

  return (
    <Sheet title={t.import.title} onClose={onClose} isWide>
      {importedCount !== null ? (
        <ImportSuccess count={importedCount} onClose={onClose} />
      ) : statement ? (
        <ImportPreview
          rows={statement.rows}
          hasPositiveCharges={statement.hasPositiveCharges}
          onPositiveChargesChange={(hasPositiveCharges) => loadStatement(statement.csvText, hasPositiveCharges)}
          unsupportedCurrencyCount={statement.unsupportedCurrencyCount}
          categories={categories}
          onUpdateRow={updateRow}
          onImport={() => void handleImport()}
        />
      ) : (
        <FileSelection
          currency={accountCurrency}
          onCurrencyChange={setAccountCurrency}
          errorMessage={errorMessage}
          onFileSelected={(event) => void handleFileSelected(event)}
        />
      )}
    </Sheet>
  )
}

interface FileSelectionProps {
  currency: Currency
  onCurrencyChange: (currency: Currency) => void
  errorMessage: string
  onFileSelected: (event: ChangeEvent<HTMLInputElement>) => void
}

function FileSelection({ currency, onCurrencyChange, errorMessage, onFileSelected }: FileSelectionProps) {
  const { t } = useI18n()
  return (
    <div className="space-y-4 pb-2">
      <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-500">
        {t.import.steps.map((step) => (
          <li key={step}>
            <RichText text={step} />
          </li>
        ))}
      </ol>
      <div>
        <p className="mb-1 text-sm font-medium text-slate-500">{t.import.accountCurrency}</p>
        <CurrencySelect label={t.import.accountCurrency} value={currency} onChange={onCurrencyChange} />
        <p className="mt-1 text-xs text-slate-400">{t.import.accountCurrencyHint}</p>
      </div>
      <label className="btn-primary w-full cursor-pointer">
        {t.import.chooseFile}
        <input type="file" accept=".csv,text/csv" className="sr-only" onChange={onFileSelected} aria-label={t.import.file} />
      </label>
      {errorMessage && (
        <p role="alert" className="rounded-2xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-400">
          {errorMessage}
        </p>
      )}
      <p className="text-xs text-slate-400">{t.import.supportedBanks}</p>
    </div>
  )
}

function ImportSuccess({ count, onClose }: { count: number; onClose: () => void }) {
  const { t } = useI18n()
  return (
    <div className="space-y-4 pb-2 text-center">
      <p className="text-4xl">✅</p>
      <p role="status" className="font-medium">
        {t.import.success(count)}
      </p>
      <button onClick={onClose} className="btn-primary w-full">
        {t.common.done}
      </button>
    </div>
  )
}
