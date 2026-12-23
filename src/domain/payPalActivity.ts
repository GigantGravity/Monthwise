import type { Currency } from './currency'
import { detectDateOrder, parseBankDate } from './statementDate'
import { findColumnIndex, parseSignedAmount, type StatementEntry } from './statementValues'

/** Spalten der PayPal-Dateien "Aktivitäten herunterladen" und "Kontoauszug" (deutsch und englisch, normalisiert) */
const COLUMN_NAMES = {
  date: ['datum', 'date'],
  name: ['name'],
  type: ['typ', 'type', 'beschreibung', 'description'],
  currency: ['währung', 'currency'],
  gross: ['brutto', 'gross'],
  balanceImpact: ['auswirkungaufguthaben', 'balanceimpact'],
  transactionId: ['transaktionscode', 'transactionid'],
  relatedTransactionId: ['zugehörigertransaktionscode', 'referencetxnid'],
  itemTitle: ['artikelbezeichnung', 'itemtitle'],
} as const
type PayPalColumn = keyof typeof COLUMN_NAMES

/** "Memo"-Zeilen (Vormerkungen) verändern das Guthaben nicht */
const MEMO_IMPACT = 'memo'
/** Geld zwischen Bankkonto und PayPal: kein Kauf, sondern nur die Finanzierung eines anderen Umsatzes */
const FUNDING_TYPE_KEYWORDS = ['bankgutschrift', 'einzahlung', 'abbuchung', 'deposit', 'withdrawal', 'transfer', 'kontosperre', 'hold']
const CURRENCY_CONVERSION_KEYWORDS = ['währungsumrechnung', 'currency conversion']

const containsAny = (text: string, keywords: string[]) => keywords.some((keyword) => text.includes(keyword))

/** Erkennt die Kopfzeile der PayPal-Aktivitäten */
export function isPayPalActivityHeader(headers: string[]): boolean {
  const hasColumn = (names: readonly string[]) => findColumnIndex(headers, names) >= 0
  return hasColumn(COLUMN_NAMES.date) && hasColumn(COLUMN_NAMES.gross) && hasColumn(COLUMN_NAMES.transactionId)
}

/**
 * Liest die PayPal-Aktivitäten. Übernommen werden Käufe, Zahlungen und Erstattungen in der Währung des Kontos.
 * Bankgutschriften (PayPal holt das Geld vom Girokonto) werden übersprungen, sonst würde jeder Kauf
 * als Ausgabe und Einnahme zugleich erscheinen. Bei Käufen in Fremdwährung zählt die Seite der Umrechnung in der Kontowährung.
 */
export function readPayPalEntries(headers: string[], dataRows: string[][], accountCurrency: Currency): StatementEntry[] {
  const columnIndex = Object.fromEntries(
    (Object.keys(COLUMN_NAMES) as PayPalColumn[]).map((column) => [column, findColumnIndex(headers, COLUMN_NAMES[column])]),
  ) as Record<PayPalColumn, number>
  const cellOf = (row: string[], column: PayPalColumn) => (columnIndex[column] >= 0 ? (row[columnIndex[column]] ?? '').trim() : '')

  // Umrechnungs- und Gutschriftzeilen tragen keinen Namen, verweisen aber auf den eigentlichen Umsatz
  const nameByTransactionId = new Map<string, string>()
  for (const row of dataRows) {
    const name = cellOf(row, 'name')
    if (name) nameByTransactionId.set(cellOf(row, 'transactionId'), name)
  }

  const dateOrder = detectDateOrder(
    dataRows.map((row) => cellOf(row, 'date')),
    false,
    accountCurrency,
  )
  const entries: StatementEntry[] = []
  for (const row of dataRows) {
    const type = cellOf(row, 'type').toLowerCase()
    const isConversion = containsAny(type, CURRENCY_CONVERSION_KEYWORDS)
    const date = parseBankDate(cellOf(row, 'date'), dateOrder)
    const signedAmount = parseSignedAmount(cellOf(row, 'gross'))
    if (!date || !signedAmount) continue
    if (cellOf(row, 'balanceImpact').toLowerCase() === MEMO_IMPACT) continue
    if (cellOf(row, 'currency').toUpperCase() !== accountCurrency) continue
    if (isConversion ? signedAmount > 0 : containsAny(type, FUNDING_TYPE_KEYWORDS)) continue

    const relatedName = nameByTransactionId.get(cellOf(row, 'relatedTransactionId'))
    entries.push({
      date,
      signedAmount,
      currency: accountCurrency,
      note: cellOf(row, 'name') || relatedName || cellOf(row, 'type'),
      details: [cellOf(row, 'itemTitle'), cellOf(row, 'type')].filter(Boolean).join(' '),
    })
  }
  return entries
}
