import { createCategorySuggester, normalizeForMatching } from './categorySuggestion'
import { parseCsv } from './csvParser'
import type { Category, EntryKind, Transaction } from './types'

export interface ImportCandidate {
  date: string
  kind: EntryKind
  amount: number
  note: string
  suggestedCategoryId: string | null
  /** Gleicher Umsatz ist schon gespeichert (z. B. bei erneutem Import desselben Zeitraums) */
  isDuplicate: boolean
}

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
  purpose: ['verwendungszweck', 'paymentreference', 'buchungstext', 'buchungsinformation'],
}
type ColumnRole = keyof typeof COLUMN_NAMES

const normalizeHeader = (header: string) => header.toLowerCase().replace(/[^a-zäöüß]/g, '')

function findColumn(headers: string[], role: ColumnRole): number {
  const normalized = headers.map(normalizeHeader)
  for (const name of COLUMN_NAMES[role]) {
    const index = normalized.indexOf(name)
    if (index >= 0) return index
  }
  return -1
}

/** "12.12.2026", "12.12.26" oder "2026-12-12" → "2026-12-12" */
export function parseBankDate(value: string): string | null {
  const german = value.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/)
  if (german) {
    const [, day, month, year] = german
    const fullYear = year.length === 2 ? `20${year}` : year
    return `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
  }
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return iso ? `${iso[1]}-${iso[2]}-${iso[3]}` : null
}

/** "-1.234,56", "1234.56", "-12,50 €" → Zahl mit Vorzeichen */
export function parseSignedAmount(value: string): number | null {
  let normalized = value.replace(/\s|€|EUR/gi, '').replace(/^\+/, '')
  if (!normalized) return null
  const lastComma = normalized.lastIndexOf(',')
  const lastDot = normalized.lastIndexOf('.')
  if (lastComma > lastDot) normalized = normalized.replace(/\./g, '').replace(',', '.')
  else normalized = normalized.replace(/,/g, '')
  const amount = Number(normalized)
  return Number.isFinite(amount) ? Math.round(amount * 100) / 100 : null
}

const createDuplicateKey = (date: string, kind: EntryKind, amount: number, note: string) =>
  `${date}|${kind}|${amount.toFixed(2)}|${normalizeForMatching(note)}`

/** Liest einen Kontoauszug (CSV aus dem Online-Banking) und bereitet die Umsätze für den Import vor */
export function readBankStatement(csvText: string, categories: Category[], existingTransactions: Transaction[]): BankStatementResult {
  const rows = parseCsv(csvText)
  const headerIndex = rows.findIndex((row) => findColumn(row, 'date') >= 0 && findColumn(row, 'amount') >= 0)
  if (headerIndex < 0) {
    return { ok: false, message: 'In der Datei wurden keine Spalten für Datum und Betrag gefunden. Ist es ein Kontoauszug im CSV-Format?' }
  }

  const headers = rows[headerIndex]
  const columns = Object.fromEntries(
    (Object.keys(COLUMN_NAMES) as ColumnRole[]).map((role) => [role, findColumn(headers, role)]),
  ) as Record<ColumnRole, number>
  const cellOf = (row: string[], role: ColumnRole) => (columns[role] >= 0 ? (row[columns[role]] ?? '') : '')

  const suggestCategoryId = createCategorySuggester(categories, existingTransactions)
  const existingKeys = new Set(
    existingTransactions.map((transaction) => createDuplicateKey(transaction.date, transaction.kind, transaction.amount, transaction.note)),
  )

  const candidates: ImportCandidate[] = []
  for (const row of rows.slice(headerIndex + 1)) {
    const date = parseBankDate(cellOf(row, 'date'))
    const signedAmount = parseSignedAmount(cellOf(row, 'amount'))
    if (!date || signedAmount === null || signedAmount === 0) continue

    const kind: EntryKind = signedAmount < 0 ? 'expense' : 'income'
    const amount = Math.abs(signedAmount)
    // DKB trennt Empfänger (bei Ausgaben) und Zahlungspflichtige (bei Einnahmen)
    const directionalParty = kind === 'expense' ? cellOf(row, 'payee') : cellOf(row, 'payer')
    const purpose = cellOf(row, 'purpose')
    const note = (directionalParty || cellOf(row, 'counterparty') || purpose).slice(0, MAX_NOTE_LENGTH)
    const duplicateKey = createDuplicateKey(date, kind, amount, note)

    candidates.push({
      date,
      kind,
      amount,
      note,
      suggestedCategoryId: suggestCategoryId(kind, note, purpose),
      isDuplicate: existingKeys.has(duplicateKey),
    })
    existingKeys.add(duplicateKey) // identische Zeilen innerhalb derselben Datei nur einmal
  }

  if (candidates.length === 0) return { ok: false, message: 'Die Datei enthält keine Umsätze.' }
  return { ok: true, candidates: candidates.sort((a, b) => b.date.localeCompare(a.date)) }
}
