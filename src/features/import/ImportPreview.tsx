import { useMemo, type ReactNode } from 'react'
import type { ImportCandidate } from '../../domain/bankStatementImport'
import type { Category, EntryKind } from '../../domain/types'
import { useI18n } from '../../i18n/useI18n'

export interface ImportRow extends ImportCandidate {
  isSelected: boolean
  categoryId: string | null
}

interface ImportPreviewProps {
  rows: ImportRow[]
  /** null: Die Richtung ist eindeutig, der Schalter entfällt */
  hasPositiveCharges: boolean | null
  onPositiveChargesChange: (hasPositiveCharges: boolean) => void
  unsupportedCurrencyCount: number
  categories: Category[]
  onUpdateRow: (index: number, patch: Partial<ImportRow>) => void
  onImport: () => void
}

export function ImportPreview({
  rows,
  hasPositiveCharges,
  onPositiveChargesChange,
  unsupportedCurrencyCount,
  categories,
  onUpdateRow,
  onImport,
}: ImportPreviewProps) {
  const { t, formatMoney, formatShortDate } = useI18n()
  const selectedCount = rows.filter((row) => row.isSelected).length
  const duplicateCount = rows.filter((row) => row.isDuplicate).length
  const payPalCount = rows.filter((row) => row.isPayPalPayment && !row.isDuplicate).length
  const cashWithdrawalCount = rows.filter((row) => row.isCashWithdrawal && !row.isDuplicate).length
  const countCardBills = (kind: EntryKind) => rows.filter((row) => row.isCardBillPayment && row.kind === kind && !row.isDuplicate).length
  const cardBillCount = countCardBills('expense')
  const cardCreditCount = countCardBills('income')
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
        {t.import.summary(rows.length, duplicateCount)}
      </p>
      {payPalCount > 0 && <Hint testId="paypal-hint">{t.import.payPalHint(payPalCount)}</Hint>}
      {cashWithdrawalCount > 0 && <Hint testId="cash-hint">{t.import.cashHint(cashWithdrawalCount)}</Hint>}
      {cardBillCount > 0 && <Hint testId="card-bill-hint">{t.import.cardBillHint(cardBillCount)}</Hint>}
      {cardCreditCount > 0 && <Hint testId="card-credit-hint">{t.import.cardCreditHint(cardCreditCount)}</Hint>}
      {unsupportedCurrencyCount > 0 && <Hint testId="currency-hint">{t.import.unsupportedCurrencyHint(unsupportedCurrencyCount)}</Hint>}
      {hasPositiveCharges !== null && (
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={hasPositiveCharges}
            onChange={(event) => onPositiveChargesChange(event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-indigo-600"
          />
          <span>
            <span className="block font-medium">{t.import.positiveCharges}</span>
            <span className="block text-xs text-slate-500">{t.import.positiveChargesHint}</span>
          </span>
        </label>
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
              aria-label={t.import.include(row.note)}
              className="h-5 w-5 shrink-0 accent-indigo-600"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{row.note || t.import.noDescription}</p>
              <p className="text-xs text-slate-500">
                {formatShortDate(row.date)}
                {row.isDuplicate
                  ? ` · ${t.import.duplicate}`
                  : (row.isPayPalPayment && ` · ${t.import.viaPayPal}`) ||
                    (row.isCashWithdrawal && ` · ${t.import.cashWithdrawal}`) ||
                    (row.isCardBillPayment && ` · ${t.import.cardBill}`)}
              </p>
            </div>
            <span
              className={`text-right text-sm font-semibold tabular-nums sm:order-last sm:w-28 ${row.kind === 'income' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}
            >
              {row.kind === 'income' ? '+' : '−'}
              {formatMoney(row.amount, row.currency)}
            </span>
            <select
              value={row.categoryId ?? ''}
              onChange={(event) => onUpdateRow(index, { categoryId: event.target.value || null })}
              aria-label={t.import.categoryFor(row.note)}
              className="field col-span-2 col-start-2 px-2! py-1.5! text-sm! sm:col-span-1 sm:col-start-auto sm:w-48"
            >
              <option value="">{t.common.uncategorized}</option>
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
        {t.import.submit(selectedCount)}
      </button>
    </div>
  )
}

function Hint({ testId, children }: { testId: string; children: ReactNode }) {
  return (
    <p className="rounded-2xl bg-sky-50 p-3 text-sm text-sky-800 dark:bg-sky-500/10 dark:text-sky-300" data-testid={testId}>
      {children}
    </p>
  )
}
