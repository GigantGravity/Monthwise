import type { Currency } from './currency'

/** Reihenfolge in Daten mit Schrägstrich: 03/04/2026 ist der 3. April (dayFirst) oder in den USA der 4. März (monthFirst) */
export type DateOrder = 'dayFirst' | 'monthFirst'

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const SLASH_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})(?!\d)/

function toISODate(year: string, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  return `${year.length === 2 ? `20${year}` : year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/** "12.12.2026", "12-12-2026", "2026-12-12", "12/12/2026" oder "12 Dec 2026" → "2026-12-12". Eine Uhrzeit dahinter wird ignoriert. */
export function parseBankDate(value: string, order: DateOrder = 'dayFirst'): string | null {
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return toISODate(iso[1], Number(iso[2]), Number(iso[3]))
  const dayFirst = value.match(/^(\d{1,2})[.-](\d{1,2})[.-](\d{4}|\d{2})$/)
  if (dayFirst) return toISODate(dayFirst[3], Number(dayFirst[2]), Number(dayFirst[1]))
  const slash = value.match(SLASH_DATE)
  if (slash) {
    const [first, second] = [Number(slash[1]), Number(slash[2])]
    return order === 'dayFirst' ? toISODate(slash[3], second, first) : toISODate(slash[3], first, second)
  }
  const named = value.match(/^(\d{1,2})[ -]([a-z]{3})[a-z]*[ -](\d{4}|\d{2})$/i)
  return named ? toISODate(named[3], MONTHS.indexOf(named[2].toLowerCase()) + 1, Number(named[1])) : null
}

/** Ein Tag über 12 verrät die Reihenfolge der ganzen Datei. Sonst entscheiden typische US-Spalten und die Währung. */
export function detectDateOrder(dates: string[], hasUSColumns: boolean, currency: Currency): DateOrder {
  for (const date of dates) {
    const slash = date.match(SLASH_DATE)
    if (slash && Number(slash[1]) > 12) return 'dayFirst'
    if (slash && Number(slash[2]) > 12) return 'monthFirst'
  }
  return hasUSColumns || currency === 'USD' ? 'monthFirst' : 'dayFirst'
}
