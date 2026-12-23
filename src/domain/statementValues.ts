import { stripCurrency } from './money'

/** Spaltenname vereinheitlichen: klein, nur Buchstaben ("Name Zahlungsbeteiligter" → "namezahlungsbeteiligter") */
export const normalizeHeader = (header: string) => header.toLowerCase().replace(/[^a-zäöüß]/g, '')

/** Index der ersten Spalte, deren Name in der Liste vorkommt (Liste nach Priorität sortiert), sonst -1 */
export function findColumnIndex(headers: string[], candidateNames: readonly string[]): number {
  const normalized = headers.map(normalizeHeader)
  for (const name of candidateNames) {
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
  let normalized = stripCurrency(value).replace(/^\+/, '')
  if (!normalized) return null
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
  note: string
  /** Zusatztext für die Kategorie-Erkennung (z. B. Verwendungszweck) */
  details: string
}
