import { useMemo, useState, type ChangeEvent } from 'react'
import { EXCHANGE_RATES } from '../../data/exchangeRates'
import { financeStore, useFinanceState, usePrimaryCurrency } from '../../data/store'
import { readBankStatement, type ImportCandidate } from '../../domain/bankStatementImport'
import type { Currency } from '../../domain/currency'
import { decodeCsvBytes } from '../../domain/csvParser'
import { formatShortDate } from '../../domain/date'
import { convertMoney } from '../../domain/exchangeRates'
import { formatMoney } from '../../domain/money'
import { CurrencySelect } from '../../ui/CurrencySelect'
import { Sheet } from '../../ui/Sheet'

interface ImportRow extends ImportCandidate {
  isSelected: boolean
  categoryId: string | null
}

/** Kontoauszug (CSV aus dem Online-Banking) einlesen, prüfen und importieren */
export function BankImportDialog({ onClose }: { onClose: () => void }) {
  const categories = useFinanceState((state) => state.categories)
  const primaryCurrency = usePrimaryCurrency()
  const [accountCurrency, setAccountCurrency] = useState<Currency>(primaryCurrency)
  const [rows, setRows] = useState<ImportRow[] | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [importedCount, setImportedCount] = useState<number | null>(null)

  async function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    const { categories: currentCategories, transactions } = financeStore.getState()
    const result = readBankStatement(decodeCsvBytes(await file.arrayBuffer()), currentCategories, transactions, accountCurrency)
    if (!result.ok) {
      setErrorMessage(result.message)
      setRows(null)
      return
    }
    setErrorMessage('')
    setRows(
      result.candidates.map((candidate) => ({
        ...candidate,
        isSelected: !candidate.isDuplicate && !candidate.isPayPalPayment && !candidate.isCashWithdrawal,
        categoryId: candidate.suggestedCategoryId,
      })),
    )
  }

  const updateRow = (index: number, patch: Partial<ImportRow>) =>
    setRows((current) => current && current.map((row, rowIndex) => (rowIndex === index ? { ...row, ...patch } : row)))

  async function handleImport() {
    if (!rows) return
    const selectedRows = rows.filter((row) => row.isSelected)
    await financeStore.saveTransactions(
      selectedRows.map(({ kind, amount, date, note, categoryId }) => ({
        kind,
        amount: convertMoney({ amount, currency: accountCurrency }, primaryCurrency, date, EXCHANGE_RATES),
        original: accountCurrency === primaryCurrency ? null : { amount, currency: accountCurrency },
        date,
        note,
        categoryId,
        savingsGoalId: null,
      })),
    )
    setImportedCount(selectedRows.length)
  }

  return (
    <Sheet title="Kontoauszug importieren" onClose={onClose} isWide>
      {importedCount !== null ? (
        <ImportSuccess count={importedCount} onClose={onClose} />
      ) : rows ? (
        <ImportPreview
          rows={rows}
          currency={accountCurrency}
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
  return (
    <div className="space-y-4 pb-2">
      <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-500">
        <li>
          Im Online-Banking die <b>Umsätze</b> öffnen und den Zeitraum wählen
        </li>
        <li>
          <b>Exportieren → CSV</b> wählen und die Datei speichern
        </li>
        <li>Die Datei hier auswählen. Du kannst vor dem Import alles prüfen.</li>
      </ol>
      <div>
        <p className="mb-1 text-sm font-medium text-slate-500">Währung des Kontos</p>
        <CurrencySelect label="Währung des Kontos" value={currency} onChange={onCurrencyChange} />
      </div>
      <label className="btn-primary w-full cursor-pointer">
        CSV-Datei auswählen
        <input type="file" accept=".csv,text/csv" className="sr-only" onChange={onFileSelected} aria-label="CSV-Datei" />
      </label>
      {errorMessage && (
        <p role="alert" className="rounded-2xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-400">
          {errorMessage}
        </p>
      )}
      <p className="text-xs text-slate-400">
        Funktioniert mit Volksbanken und Raiffeisenbanken, Sparkasse, ING, DKB, N26, PayPal und den meisten anderen Banken. Die Datei wird
        nur in deinem Browser gelesen und nicht hochgeladen. Gespeichert werden nur die Umsätze, die du importierst.
      </p>
    </div>
  )
}

interface ImportPreviewProps {
  rows: ImportRow[]
  /** Währung des Kontos, umgerechnet wird erst beim Import */
  currency: Currency
  categories: ReturnType<typeof financeStore.getState>['categories']
  onUpdateRow: (index: number, patch: Partial<ImportRow>) => void
  onImport: () => void
}

function ImportPreview({ rows, currency, categories, onUpdateRow, onImport }: ImportPreviewProps) {
  const selectedCount = rows.filter((row) => row.isSelected).length
  const duplicateCount = rows.filter((row) => row.isDuplicate).length
  const payPalCount = rows.filter((row) => row.isPayPalPayment && !row.isDuplicate).length
  const cashWithdrawalCount = rows.filter((row) => row.isCashWithdrawal && !row.isDuplicate).length
  const categoriesByKind = useMemo(
    () => ({
      expense: categories.filter((category) => category.kind === 'expense').sort((a, b) => a.sortOrder - b.sortOrder),
      income: categories.filter((category) => category.kind === 'income').sort((a, b) => a.sortOrder - b.sortOrder),
    }),
    [categories],
  )

  return (
    <div className="space-y-4 pb-2">
      <p className="text-sm text-slate-500" data-testid="import-summary">
        {rows.length} Umsätze gefunden
        {duplicateCount > 0 && ` · ${duplicateCount} bereits vorhanden (abgewählt)`}. Prüfe die Kategorien und passe sie bei Bedarf an.
      </p>
      {payPalCount > 0 && (
        <p className="rounded-2xl bg-sky-50 p-3 text-sm text-sky-800 dark:bg-sky-500/10 dark:text-sky-300" data-testid="paypal-hint">
          {payPalCount === 1 ? 'Eine Zahlung über PayPal ist' : `${payPalCount} Zahlungen über PayPal sind`} abgewählt. Importiere dafür die
          CSV aus PayPal (Aktivitäten → Herunterladen), dann siehst du die echten Händler und nichts wird doppelt gezählt.
        </p>
      )}
      {cashWithdrawalCount > 0 && (
        <p className="rounded-2xl bg-sky-50 p-3 text-sm text-sky-800 dark:bg-sky-500/10 dark:text-sky-300" data-testid="cash-hint">
          {cashWithdrawalCount === 1 ? 'Eine Bargeldabhebung ist' : `${cashWithdrawalCount} Bargeldabhebungen sind`} abgewählt. Abheben ist
          noch keine Ausgabe: Trag lieber ein, wofür du das Bargeld ausgibst, dann wird nichts doppelt gezählt.
        </p>
      )}

      <ul className="max-h-[50dvh] divide-y divide-slate-100 overflow-y-auto rounded-2xl ring-1 ring-black/5 dark:divide-slate-800 dark:ring-white/10">
        {rows.map((row, index) => (
          <li
            key={index}
            className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto] ${row.isSelected ? '' : 'opacity-50'}`}
          >
            <input
              type="checkbox"
              checked={row.isSelected}
              onChange={(event) => onUpdateRow(index, { isSelected: event.target.checked })}
              aria-label={`${row.note} übernehmen`}
              className="h-5 w-5 shrink-0 accent-indigo-600"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{row.note || 'Ohne Beschreibung'}</p>
              <p className="text-xs text-slate-500">
                {formatShortDate(row.date)}
                {row.isDuplicate
                  ? ' · bereits vorhanden'
                  : (row.isPayPalPayment && ' · über PayPal') || (row.isCashWithdrawal && ' · Bargeld abgehoben')}
              </p>
            </div>
            <span
              className={`text-right text-sm font-semibold tabular-nums sm:order-last sm:w-28 ${row.kind === 'income' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}
            >
              {row.kind === 'income' ? '+' : '−'}
              {formatMoney(row.amount, currency)}
            </span>
            <select
              value={row.categoryId ?? ''}
              onChange={(event) => onUpdateRow(index, { categoryId: event.target.value || null })}
              aria-label={`Kategorie für ${row.note}`}
              className="field col-span-2 col-start-2 px-2! py-1.5! text-sm! sm:col-span-1 sm:col-start-auto sm:w-48"
            >
              <option value="">Ohne Kategorie</option>
              {categoriesByKind[row.kind].map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>

      <button onClick={onImport} disabled={selectedCount === 0} className="btn-primary w-full">
        {selectedCount === 1 ? '1 Umsatz importieren' : `${selectedCount} Umsätze importieren`}
      </button>
    </div>
  )
}

function ImportSuccess({ count, onClose }: { count: number; onClose: () => void }) {
  return (
    <div className="space-y-4 pb-2 text-center">
      <p className="text-4xl">✅</p>
      <p role="status" className="font-medium">
        {count === 1 ? '1 Umsatz wurde importiert.' : `${count} Umsätze wurden importiert.`}
      </p>
      <button onClick={onClose} className="btn-primary w-full">
        Fertig
      </button>
    </div>
  )
}
