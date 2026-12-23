import { createMissingHeader, detectPositiveCharges, isBankHeader, readBankEntries } from './bankEntries'
import { isCardBillPayment } from './cardBill'
import { isCashWithdrawal } from './cashWithdrawal'
import { createCategorySuggester, normalizeForMatching } from './categorySuggestion'
import { DEFAULT_CURRENCY, type Currency, type Money } from './currency'
import { parseCsv } from './csvParser'
import { isPayPalActivityHeader, readPayPalEntries } from './payPalActivity'
import type { StatementEntry } from './statementValues'
import { getEnteredMoney } from './primaryCurrency'
import type { Category, EntryKind, Transaction } from './types'

export interface ImportCandidate {
  date: string
  kind: EntryKind
  amount: number
  currency: Currency
  note: string
  suggestedCategoryId: string | null
  /** Gleicher Umsatz ist schon gespeichert (z. B. bei erneutem Import desselben Zeitraums) */
  isDuplicate: boolean
  /** Abbuchung durch PayPal im Bankauszug: die Einzelheiten kommen aus dem PayPal-Import */
  isPayPalPayment: boolean
  /** Abhebung am Geldautomaten: Bargeld ist noch nicht ausgegeben, Barkäufe werden einzeln eingetragen */
  isCashWithdrawal: boolean
  /** Ausgleich der Kreditkarte: Ausgaben sind die einzelnen Käufe im Kartenauszug */
  isCardBillPayment: boolean
}

export type BankStatementError = 'missingColumns' | 'noEntries' | 'unsupportedCurrency'
export type BankStatementResult =
  | {
      ok: true
      candidates: ImportCandidate[]
      /** Ausgaben stehen als positive Beträge in der Datei. null: Die Richtung ist eindeutig. */
      hasPositiveCharges: boolean | null
      unsupportedCurrencyCount: number
    }
  | { ok: false; error: BankStatementError }

const MAX_NOTE_LENGTH = 200

const createDuplicateKey = (date: string, kind: EntryKind, { amount, currency }: Money, note: string) =>
  `${date}|${kind}|${amount.toFixed(2)}|${currency}|${normalizeForMatching(note)}`

/**
 * Liest einen Kontoauszug (CSV aus dem Online-Banking) oder die PayPal-Aktivitäten und bereitet die Umsätze für den Import vor.
 * `accountCurrency` gilt, wenn in der Datei keine Währung steht. `chosenPositiveCharges` übergeht die Erkennung der Vorzeichen.
 */
export function readBankStatement(
  csvText: string,
  categories: Category[],
  existingTransactions: Transaction[],
  accountCurrency: Currency = DEFAULT_CURRENCY,
  chosenPositiveCharges?: boolean,
): BankStatementResult {
  const rows = parseCsv(csvText)
  const headerIndex = rows.findIndex((row) => isPayPalActivityHeader(row) || isBankHeader(row))
  const headers = rows[headerIndex] ?? (rows.length > 0 ? createMissingHeader(rows) : null)
  if (!headers) return { ok: false, error: 'missingColumns' }

  const dataRows = rows.slice(headerIndex + 1)
  const isPayPalFile = isPayPalActivityHeader(headers)
  const detectedPositiveCharges = isPayPalFile ? null : detectPositiveCharges(headers)
  const hasPositiveCharges = detectedPositiveCharges === null ? null : (chosenPositiveCharges ?? detectedPositiveCharges)
  const { entries, unsupportedCurrencyCount } = isPayPalFile
    ? { entries: readPayPalEntries(headers, dataRows, accountCurrency), unsupportedCurrencyCount: 0 }
    : readBankEntries(headers, dataRows, accountCurrency, hasPositiveCharges ?? false)

  if (entries.length === 0) return { ok: false, error: unsupportedCurrencyCount > 0 ? 'unsupportedCurrency' : 'noEntries' }
  const candidates = createCandidates(entries, categories, existingTransactions, !isPayPalFile, hasPositiveCharges ?? false)
  return {
    ok: true,
    candidates: candidates.sort((a, b) => b.date.localeCompare(a.date)),
    hasPositiveCharges,
    unsupportedCurrencyCount,
  }
}

function createCandidates(
  entries: StatementEntry[],
  categories: Category[],
  existingTransactions: Transaction[],
  isBankStatement: boolean,
  isCardStatement: boolean,
): ImportCandidate[] {
  const suggestCategoryId = createCategorySuggester(categories, existingTransactions)
  const existingKeys = new Set(
    existingTransactions.map((transaction) =>
      createDuplicateKey(transaction.date, transaction.kind, getEnteredMoney(transaction), transaction.note),
    ),
  )

  return entries.map(({ date, signedAmount, currency, note: fullNote, details }) => {
    const kind: EntryKind = signedAmount < 0 ? 'expense' : 'income'
    const amount = Math.abs(signedAmount)
    const note = fullNote.replace(/\s+/g, ' ').slice(0, MAX_NOTE_LENGTH)
    const duplicateKey = createDuplicateKey(date, kind, { amount, currency }, note)
    const isDuplicate = existingKeys.has(duplicateKey)
    existingKeys.add(duplicateKey) // identische Zeilen innerhalb derselben Datei nur einmal
    return {
      date,
      kind,
      amount,
      currency,
      note,
      suggestedCategoryId: suggestCategoryId(kind, note, details),
      isDuplicate,
      isPayPalPayment: isBankStatement && kind === 'expense' && normalizeForMatching(note).includes('paypal'),
      isCashWithdrawal: isBankStatement && kind === 'expense' && isCashWithdrawal(`${note} ${details}`),
      isCardBillPayment: isBankStatement && isCardBillPayment(kind, note, details, isCardStatement),
    }
  })
}
