import type { Currency } from './currency'

const NUMBER_LOCALE = 'de-DE'

/** Intl-Formatierer sind teuer in der Erzeugung, deshalb je Währung nur einmal */
const formatters = new Map<string, Intl.NumberFormat>()

function getFormatter(currency: Currency, maximumFractionDigits?: number) {
  const key = `${currency}:${maximumFractionDigits}`
  const formatter = formatters.get(key) ?? new Intl.NumberFormat(NUMBER_LOCALE, { style: 'currency', currency, maximumFractionDigits })
  formatters.set(key, formatter)
  return formatter
}

export const roundToCents = (amount: number) => Math.round(amount * 100) / 100

export const formatMoney = (amount: number, currency: Currency) => getFormatter(currency).format(amount)
export const formatMoneyRounded = (amount: number, currency: Currency) => getFormatter(currency, 0).format(amount)
export const formatPercent = (ratio: number) => `${Math.round(ratio * 100)} %`

/** Kurs mit vier Nachkommastellen, z. B. "0,9351" */
export const formatRate = (rate: number) => rate.toLocaleString(NUMBER_LOCALE, { minimumFractionDigits: 4, maximumFractionDigits: 4 })

/** Zeichen, die neben der Zahl stehen dürfen: Leerzeichen, Währung und der Schweizer Tausender-Apostroph */
const IGNORED_CHARACTERS = /[\s€$£'’]|EUR|USD|GBP|CHF/gi

export const stripCurrency = (input: string) => input.replace(IGNORED_CHARACTERS, '')

/** Tausendertrennzeichen stehen vor genau drei Ziffern, der Dezimalteil folgt nach dem jeweils anderen Zeichen */
const DOT_THOUSANDS_PATTERN = /^\d{1,3}(\.\d{3})+(,\d*)?$/
const COMMA_THOUSANDS_PATTERN = /^\d{1,3}(,\d{3})+\.\d*$|^\d{1,3}(,\d{3}){2,}$/

/**
 * Wandelt Eingaben wie "12,50", "12.5", "1.500", "1.234,56 €" oder "$1,234.56" in eine Zahl um. Ungültig → null.
 * Mehrdeutige Eingaben gelten nach deutscher Schreibweise: "1.500" ist 1500, "1,500" ist 1,5.
 */
export function parseAmount(input: string): number | null {
  let normalized = stripCurrency(input)
  if (!normalized) return null
  if (COMMA_THOUSANDS_PATTERN.test(normalized)) normalized = normalized.replace(/,/g, '')
  else if (DOT_THOUSANDS_PATTERN.test(normalized)) normalized = normalized.replace(/\./g, '')
  const amount = Number(normalized.replace(',', '.'))
  if (!Number.isFinite(amount) || amount < 0) return null
  return roundToCents(amount)
}

/** Zahl → Text für ein Eingabefeld, z. B. 12.5 → "12,5" */
export const amountToInputText = (amount: number | null | undefined) => (amount == null ? '' : String(amount).replace('.', ','))
