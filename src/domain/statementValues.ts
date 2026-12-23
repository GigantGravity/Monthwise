import type { Currency } from './currency'
import { stripCurrency } from './money'

/** Spaltenname vereinheitlichen: klein, nur Buchstaben ("Name Zahlungsbeteiligter" → "namezahlungsbeteiligter") */
export const normalizeHeader = (header: string) => header.toLowerCase().replace(/[^a-zäöüß]/g, '')

/** Alle Spalten, deren Name in der Liste vorkommt, in der Reihenfolge der Liste */
export function findColumnIndexes(headers: string[], candidateNames: readonly string[]): number[] {
  const normalized = headers.map(normalizeHeader)
  return candidateNames.flatMap((name) => normalized.flatMap((header, index) => (header === name ? [index] : [])))
}

/** Index der wichtigsten passenden Spalte, sonst -1 */
export const findColumnIndex = (headers: string[], candidateNames: readonly string[]): number =>
  findColumnIndexes(headers, candidateNames)[0] ?? -1

/** "-1.234,56", "1234.56", "-12,50 €" → Zahl mit Vorzeichen */
export function parseSignedAmount(value: string): number | null {
  let normalized = stripCurrency(value).replace(/^\+/, '')
  if (!normalized) return null
  // Drei Ziffern am Ende sind immer Tausender, Beträge haben höchstens zwei Nachkommastellen
  if (/^-?\d{1,3}([.,]\d{3})+$/.test(normalized)) return Number(normalized.replace(/[.,]/g, ''))
  const lastComma = normalized.lastIndexOf(',')
  const lastDot = normalized.lastIndexOf('.')
  if (lastComma > lastDot) normalized = normalized.replace(/\./g, '').replace(',', '.')
  else normalized = normalized.replace(/,/g, '')
  const amount = Number(normalized)
  return Number.isFinite(amount) ? Math.round(amount * 100) / 100 : null
}

/** Ein Umsatz, wie er in einer Datei steht, bevor er zum Import-Vorschlag wird */
export interface StatementEntry {
  date: string
  /** negativ = Ausgabe, positiv = Einnahme */
  signedAmount: number
  currency: Currency
  note: string
  /** Zusatztext für die Kategorie-Erkennung (z. B. Verwendungszweck) */
  details: string
}
