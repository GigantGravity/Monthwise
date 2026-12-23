import { isCurrency, type Currency } from './currency'
import { detectDateOrder, parseBankDate } from './statementDate'
import { findColumnIndexes, normalizeHeader, parseSignedAmount, type StatementEntry } from './statementValues'

/** Spaltennamen verschiedener Banken (normalisiert: klein, nur Buchstaben), wichtigste zuerst */
const COLUMN_NAMES = {
  date: [
    'buchungstag',
    'buchungsdatum',
    'buchung',
    'bookingdate',
    'transactiondate',
    'transdate',
    'transaktionsdatum',
    'datum',
    'date',
    'completeddate',
    'bookedat',
    'posteddate',
    'postingdate',
    'valutadatum',
    'wertstellung',
    'einkaufsdatum',
    'purchasedate',
    'valuedate',
  ],
  payee: ['zahlungsempfängerin', 'zahlungsempfänger', 'empfänger', 'payeename'],
  payer: ['zahlungspflichtiger', 'auftraggeber', 'payername'],
  counterparty: [
    'begünstigterzahlungspflichtiger',
    'beguenstigterzahlungspflichtiger',
    'namezahlungsbeteiligter',
    'nameauftraggeberbegünstigter',
    'auftraggeberempfänger',
    'partnername',
    'namedespartners',
    'counterparty',
    'payee',
    'merchant',
    'merchantname',
    'name',
  ],
  description: [
    'transactiondescription',
    'activityname',
    'description',
    'beschreibung',
    'avisierungstext',
    'notificationtext',
    'buchungsdetails',
    'bookingdetails',
    'text',
    'memo',
  ],
  bookingText: ['buchungstext', 'umsatzart', 'transactiontype', 'type', 'subcategory'],
  purpose: ['verwendungszweck', 'zahlungszweck', 'paymentreference', 'reference', 'umsatztext', 'buchungstext', 'buchungsinformation'],
  currency: ['währung', 'waehrung', 'whg', 'currency', 'ccy', 'debitcurrency', 'creditcurrency'],
  status: ['status', 'state', 'statetype'],
  fee: ['fee'],
} as const

/** Bei diesen Spalten steht oft die Währung im Namen ("Belastung CHF", "Amount (GBP)"), sie zählt beim Vergleich nicht */
const AMOUNT_COLUMN_NAMES = {
  amount: ['betrag', 'amount', 'umsatz', 'betraginsoll', 'transaktionsbetrag', 'transactionamount', 'creditdebitamount', 'value'],
  debit: ['belastung', 'lastschrift', 'debit', 'debitamount', 'paidout', 'moneyout', 'withdrawal', 'withdrawals'],
  credit: ['gutschrift', 'credit', 'creditamount', 'paidin', 'moneyin', 'deposit', 'deposits'],
} as const

type ColumnRole = keyof typeof COLUMN_NAMES | keyof typeof AMOUNT_COLUMN_NAMES
type Columns = Record<ColumnRole, number[]>

/** Spalten, die nur US-Banken nutzen: Datum im Format Monat/Tag/Jahr */
const US_COLUMN_NAMES = ['postdate', 'posteddate', 'postingdate', 'transdate', 'runningbal', 'runningbalance', 'checkorslip']

/** Kreditkarten, die Ausgaben als positive Beträge schreiben: American Express, Discover, Swisscard, Cornèrcard, Viseca/Migros Bank */
const POSITIVE_CHARGE_HEADERS = [
  ['cardmember'],
  ['transdate', 'postdate'],
  ['kartennummer', 'debitkredit'],
  ['cardnumber', 'debitcredit'],
  ['karte', 'währung', 'betrag', 'status'],
  ['card', 'currency', 'amount', 'status'],
  ['merchantname', 'statetype'],
]

/** Vorgemerkte Umsätze können sich noch ändern und kämen mit der Buchung ein zweites Mal, abgelehnte zählen gar nicht */
const NOT_BOOKED_PATTERN = /pend|vorgemerkt|revert|declin|fail|cancel/i

const CURRENCY_SYMBOLS: Record<string, Currency> = { '€': 'EUR', '£': 'GBP', $: 'USD' }

function findColumns(headers: string[]): Columns {
  const withoutCurrency = headers.map((header) => normalizeHeader(header).replace(/(in)?(eur|usd|gbp|chf)$/, ''))
  const find = (names: Record<string, readonly string[]>, searchedHeaders: string[]) =>
    Object.entries(names).map(([role, columnNames]) => [role, findColumnIndexes(searchedHeaders, columnNames)])
  const columns = Object.fromEntries([...find(COLUMN_NAMES, headers), ...find(AMOUNT_COLUMN_NAMES, withoutCurrency)]) as Columns
  // UBS: "Description" ist der Kontoname, der Empfänger steht in "Description 1"
  const firstNumbered = headers.findIndex((header) => /^(description|beschreibung) ?1$/i.test(header))
  return firstNumbered < 0 ? columns : { ...columns, description: [firstNumbered, ...columns.description] }
}

const hasSeparateDirections = ({ debit, credit }: Columns) => debit.length > 0 && credit.length > 0

export function isBankHeader(row: string[]): boolean {
  const columns = findColumns(row)
  return columns.date.length > 0 && (columns.amount.length > 0 || hasSeparateDirections(columns))
}

/** null: Die Richtung ist durch getrennte Spalten eindeutig */
export function detectPositiveCharges(headers: string[]): boolean | null {
  if (hasSeparateDirections(findColumns(headers))) return null
  const normalized = headers.map(normalizeHeader)
  return POSITIVE_CHARGE_HEADERS.some((names) => names.every((name) => normalized.includes(name)))
}

/** "Belastung CHF", "Amount (GBP)" oder "£12.50" → Währung */
function findCurrencyIn(text: string | undefined): Currency | null {
  const match = text?.match(/\b(EUR|USD|GBP|CHF)\b|[€£$]/)?.[0]
  if (!match) return null
  return isCurrency(match) ? match : CURRENCY_SYMBOLS[match]
}

export interface BankEntries {
  entries: StatementEntry[]
  /** Umsätze in Währungen, die die App nicht kennt */
  unsupportedCurrencyCount: number
  /** Mindestens ein Umsatz ohne Währungsangabe, dafür gilt die Währung des Kontos */
  isCurrencyMissing: boolean
}

export function readBankEntries(
  headers: string[],
  dataRows: string[][],
  accountCurrency: Currency,
  hasPositiveCharges: boolean,
): BankEntries {
  const columns = findColumns(headers)
  // Manche Banken füllen je nach Umsatz verschiedene Spalten, deshalb zählt die erste mit Inhalt
  const cellOf = (row: string[], role: ColumnRole) => columns[role].map((index) => row[index]).find(Boolean) ?? ''
  const headerCurrency = findCurrencyIn(headers[(hasSeparateDirections(columns) ? columns.debit : columns.amount)[0]])
  const hasUSColumns = findColumnIndexes(headers, US_COLUMN_NAMES).length > 0
  const dateCells = dataRows.flatMap((row) => columns.date.map((index) => row[index] ?? ''))
  const cellCurrencies = new Set(dataRows.map((row) => cellOf(row, 'currency').toUpperCase()).filter(isCurrency))
  const fileCurrency = headerCurrency ?? (cellCurrencies.size === 1 ? [...cellCurrencies][0] : null)
  const dateOrder = detectDateOrder(dateCells, hasUSColumns, fileCurrency ?? accountCurrency)

  const readAmount = (row: string[]) => {
    // Getrennte Spalten gehen vor: "Betrag" kann daneben in der Originalwährung und ohne Vorzeichen stehen
    if (hasSeparateDirections(columns)) {
      // Belastungen stehen je nach Bank mit oder ohne Minus in ihrer Spalte
      const debit = parseSignedAmount(cellOf(row, 'debit'))
      return debit ? -Math.abs(debit) : Math.abs(parseSignedAmount(cellOf(row, 'credit')) ?? 0)
    }
    const amount = parseSignedAmount(cellOf(row, 'amount')) ?? 0
    const fee = parseSignedAmount(cellOf(row, 'fee')) ?? 0
    return Math.round(((hasPositiveCharges ? -amount : amount) - fee) * 100) / 100
  }

  const entries: StatementEntry[] = []
  let unsupportedCurrencyCount = 0
  let isCurrencyMissing = false
  for (const row of dataRows) {
    const date = columns.date.map((index) => parseBankDate(row[index] ?? '', dateOrder)).find(Boolean)
    const signedAmount = readAmount(row)
    if (!date || !signedAmount || NOT_BOOKED_PATTERN.test(cellOf(row, 'status'))) continue
    const amountText = cellOf(row, 'debit') || cellOf(row, 'credit') || cellOf(row, 'amount')
    const statedCurrency = cellOf(row, 'currency').toUpperCase() || headerCurrency || findCurrencyIn(amountText)
    const currency = statedCurrency || accountCurrency
    if (!statedCurrency) isCurrencyMissing = true
    const knownCurrency = CURRENCY_SYMBOLS[currency] ?? currency
    if (!isCurrency(knownCurrency)) {
      unsupportedCurrencyCount++
      continue
    }
    // DKB und Wise trennen Empfänger (bei Ausgaben) und Zahlungspflichtige (bei Einnahmen)
    const directionalParty = cellOf(row, signedAmount < 0 ? 'payee' : 'payer')
    const [description, purpose] = [cellOf(row, 'description'), cellOf(row, 'purpose')]
    entries.push({
      date,
      signedAmount,
      currency: knownCurrency,
      note: directionalParty || cellOf(row, 'counterparty') || description || purpose,
      // Die Art der Buchung (z. B. "Auszahlung GAA") steht oft nur im Buchungstext
      details: [cellOf(row, 'bookingText'), description, purpose].filter(Boolean).join(' '),
    })
  }
  return { entries, unsupportedCurrencyCount, isCurrencyMissing }
}

/**
 * Einige Banken (z. B. HSBC UK, Wells Fargo) exportieren ohne Kopfzeile. Erkannt werden solche Dateien nur, wenn sie eindeutig sind:
 * Datum in der ersten Spalte und genau eine Spalte mit Beträgen. Die Beschreibung ist die Spalte mit dem meisten Text.
 */
export function createMissingHeader(rows: string[][]): string[] | null {
  if (!rows.every((row) => parseBankDate(row[0], 'dayFirst') || parseBankDate(row[0], 'monthFirst'))) return null
  const columnIndexes = rows[0].map((_cell, index) => index).slice(1)
  const amountColumns = columnIndexes.filter((index) => rows.every((row) => /^[^a-z]*\d[.,]\d{2}$/i.test(row[index] ?? '')))
  if (amountColumns.length !== 1) return null
  const countText = (index: number) => rows.reduce((sum, row) => sum + (row[index] ?? '').replace(/[^\p{L}]/gu, '').length, 0)
  const [descriptionColumn] = columnIndexes.filter((index) => index !== amountColumns[0]).sort((a, b) => countText(b) - countText(a))
  return rows[0].map((_cell, index) => {
    if (index === 0) return 'Date'
    if (index === amountColumns[0]) return 'Amount'
    return index === descriptionColumn ? 'Description' : ''
  })
}
