import { isCashWithdrawal } from './cashWithdrawal'
import { createCategorySuggester, normalizeForMatching } from './categorySuggestion'
import { DEFAULT_CURRENCY, type Currency, type Money } from './currency'
import { parseCsv } from './csvParser'
import { isPayPalActivityHeader, readPayPalEntries } from './payPalActivity'
import { findColumnIndex, parseBankDate, parseSignedAmount, type StatementEntry } from './statementValues'
import { getEnteredMoney } from './primaryCurrency'
import type { Category, EntryKind, Transaction } from './types'

export interface ImportCandidate {
  date: string
  kind: EntryKind
  amount: number
  note: string
  suggestedCategoryId: string | null
  /** Gleicher Umsatz ist schon gespeichert (z. B. bei erneutem Import desselben Zeitraums) */
  isDuplicate: boolean
  /** Abbuchung durch PayPal im Bankauszug: die Einzelheiten kommen aus dem PayPal-Import */
  isPayPalPayment: boolean
  /** Abhebung am Geldautomaten: Bargeld ist noch nicht ausgegeben, Barkäufe werden einzeln eingetragen */
  isCashWithdrawal: boolean
}

export { parseBankDate, parseSignedAmount }

export type BankStatementResult = { ok: true; candidates: ImportCandidate[] } | { ok: false; message: string }

const MAX_NOTE_LENGTH = 200

/** Spaltennamen verschiedener Banken (normalisiert: klein, nur Buchstaben), wichtigste zuerst */
const COLUMN_NAMES = {
  date: ['buchungstag', 'buchungsdatum', 'buchung', 'bookingdate', 'datum', 'date', 'valutadatum', 'wertstellung'],
  amount: ['betrag', 'betrageur', 'amounteur', 'amount', 'umsatz', 'betraginsoll', 'umsatzineur'],
  payee: ['zahlungsempfängerin', 'zahlungsempfänger', 'empfänger'],
  payer: ['zahlungspflichtiger', 'auftraggeber'],
  counterparty: [
    'begünstigterzahlungspflichtiger',
    'beguenstigterzahlungspflichtiger',
    'namezahlungsbeteiligter',
    'auftraggeberempfänger',
    'partnername',
    'payee',
    'name',
  ],
  bookingText: ['buchungstext', 'umsatzart', 'transactiontype'],
  purpose: ['verwendungszweck', 'paymentreference', 'buchungstext', 'buchungsinformation'],
}
type ColumnRole = keyof typeof COLUMN_NAMES

const findColumn = (headers: string[], role: ColumnRole) => findColumnIndex(headers, COLUMN_NAMES[role])

const createDuplicateKey = (date: string, kind: EntryKind, { amount, currency }: Money, note: string) =>
  `${date}|${kind}|${amount.toFixed(2)}|${currency}|${normalizeForMatching(note)}`

/**
 * Liest einen Kontoauszug (CSV aus dem Online-Banking) oder die PayPal-Aktivitäten und bereitet die Umsätze für den Import vor.
 * Die Beträge bleiben in der Währung des Kontos.
 */
export function readBankStatement(
  csvText: string,
  categories: Category[],
  existingTransactions: Transaction[],
  accountCurrency: Currency = DEFAULT_CURRENCY,
): BankStatementResult {
  const rows = parseCsv(csvText)
  const headerIndex = rows.findIndex(
    (row) => isPayPalActivityHeader(row) || (findColumn(row, 'date') >= 0 && findColumn(row, 'amount') >= 0),
  )
  if (headerIndex < 0) {
    return { ok: false, message: 'In der Datei wurden keine Spalten für Datum und Betrag gefunden. Ist es ein Kontoauszug im CSV-Format?' }
  }

  const headers = rows[headerIndex]
  const dataRows = rows.slice(headerIndex + 1)
  const isPayPalFile = isPayPalActivityHeader(headers)
  const entries = isPayPalFile ? readPayPalEntries(headers, dataRows, accountCurrency) : readBankEntries(headers, dataRows)
  const candidates = createCandidates(entries, categories, existingTransactions, accountCurrency, !isPayPalFile)

  if (candidates.length === 0) return { ok: false, message: 'Die Datei enthält keine Umsätze.' }
  return { ok: true, candidates: candidates.sort((a, b) => b.date.localeCompare(a.date)) }
}

function readBankEntries(headers: string[], dataRows: string[][]): StatementEntry[] {
  const columns = Object.fromEntries(
    (Object.keys(COLUMN_NAMES) as ColumnRole[]).map((role) => [role, findColumn(headers, role)]),
  ) as Record<ColumnRole, number>
  const cellOf = (row: string[], role: ColumnRole) => (columns[role] >= 0 ? (row[columns[role]] ?? '') : '')

  const entries: StatementEntry[] = []
  for (const row of dataRows) {
    const date = parseBankDate(cellOf(row, 'date'))
    const signedAmount = parseSignedAmount(cellOf(row, 'amount'))
    if (!date || !signedAmount) continue
    // DKB trennt Empfänger (bei Ausgaben) und Zahlungspflichtige (bei Einnahmen)
    const directionalParty = signedAmount < 0 ? cellOf(row, 'payee') : cellOf(row, 'payer')
    const purpose = cellOf(row, 'purpose')
    // Die Art der Buchung (z. B. "Auszahlung GAA") steht oft nur im Buchungstext
    const details = [cellOf(row, 'bookingText'), purpose].filter(Boolean).join(' ')
    entries.push({ date, signedAmount, note: directionalParty || cellOf(row, 'counterparty') || purpose, details })
  }
  return entries
}

function createCandidates(
  entries: StatementEntry[],
  categories: Category[],
  existingTransactions: Transaction[],
  accountCurrency: Currency,
  isBankStatement: boolean,
): ImportCandidate[] {
  const suggestCategoryId = createCategorySuggester(categories, existingTransactions)
  const existingKeys = new Set(
    existingTransactions.map((transaction) =>
      createDuplicateKey(transaction.date, transaction.kind, getEnteredMoney(transaction), transaction.note),
    ),
  )

  return entries.map(({ date, signedAmount, note: fullNote, details }) => {
    const kind: EntryKind = signedAmount < 0 ? 'expense' : 'income'
    const amount = Math.abs(signedAmount)
    const note = fullNote.slice(0, MAX_NOTE_LENGTH)
    const duplicateKey = createDuplicateKey(date, kind, { amount, currency: accountCurrency }, note)
    const isDuplicate = existingKeys.has(duplicateKey)
    existingKeys.add(duplicateKey) // identische Zeilen innerhalb derselben Datei nur einmal
    return {
      date,
      kind,
      amount,
      note,
      suggestedCategoryId: suggestCategoryId(kind, note, details),
      isDuplicate,
      isPayPalPayment: isBankStatement && kind === 'expense' && normalizeForMatching(note).includes('paypal'),
      isCashWithdrawal: isBankStatement && kind === 'expense' && isCashWithdrawal(`${note} ${details}`),
    }
  })
}
