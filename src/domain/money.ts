import type { Currency } from './currency'
import { LOCALES, type Language } from './language'

/** Intl-Formatierer sind teuer in der Erzeugung, deshalb je Sprache und Währung nur einmal */
const formatters = new Map<string, Intl.NumberFormat>()

function getFormatter(currency: Currency, language: Language, maximumFractionDigits?: number) {
  const key = `${language}:${currency}:${maximumFractionDigits}`
  const formatter =
    formatters.get(key) ??
    new Intl.NumberFormat(LOCALES[language], { style: 'currency', currency, currencyDisplay: 'narrowSymbol', maximumFractionDigits })
  formatters.set(key, formatter)
  return formatter
}

export const roundToCents = (amount: number) => Math.round(amount * 100) / 100

/** Intl schreibt negative Zahlen mit einem kurzen Bindestrich, in der App steht überall ein echtes Minus */
const withMinusSign = (text: string) => text.replace('-', '−')

export const formatMoney = (amount: number, currency: Currency, language: Language) =>
  withMinusSign(getFormatter(currency, language).format(amount))
export const formatMoneyRounded = (amount: number, currency: Currency, language: Language) =>
  withMinusSign(getFormatter(currency, language, 0).format(amount))
export const formatPercent = (ratio: number, language: Language) => {
  // || 0: sonst würde aus einer kleinen negativen Zahl „−0 %“
  const percent = Math.round(ratio * 100) || 0
  return `${withMinusSign(percent.toLocaleString(LOCALES[language]))}${language === 'de' ? ' ' : ''}%`
}

/** Kurs mit vier Nachkommastellen, z. B. "0,9351" */
export const formatRate = (rate: number, language: Language) =>
  rate.toLocaleString(LOCALES[language], { minimumFractionDigits: 4, maximumFractionDigits: 4 })

/** Zeichen, die neben der Zahl stehen dürfen: Leerzeichen, Währung und der Schweizer Tausender-Apostroph */
const IGNORED_CHARACTERS = /[\s€$£'’]|EUR|USD|GBP|CHF/gi

export const stripCurrency = (input: string) => input.replace(IGNORED_CHARACTERS, '')

const DECIMAL_SEPARATORS: Record<Language, ',' | '.'> = { de: ',', en: '.' }

/** Tausendertrennzeichen stehen vor genau drei Ziffern, der Dezimalteil folgt nach dem jeweils anderen Zeichen */
const THOUSANDS_PATTERNS = {
  '.': { any: /^\d{1,3}(\.\d{3})+(,\d*)?$/, unambiguous: /^\d{1,3}(\.\d{3})+,\d*$|^\d{1,3}(\.\d{3}){2,}$/ },
  ',': { any: /^\d{1,3}(,\d{3})+(\.\d*)?$/, unambiguous: /^\d{1,3}(,\d{3})+\.\d*$|^\d{1,3}(,\d{3}){2,}$/ },
}

/**
 * Wandelt Eingaben wie "12,50", "12.5", "1.234,56 €" oder "$1,234.56" in eine Zahl um. Ungültig → null.
 * Nur bei mehrdeutigen Eingaben entscheidet die Sprache: "1.500" ist auf Deutsch 1500, auf Englisch 1,5.
 */
export function parseAmount(input: string, language: Language): number | null {
  let normalized = stripCurrency(input)
  if (!normalized) return null
  const usualThousands = DECIMAL_SEPARATORS[language] === ',' ? '.' : ','
  const otherThousands = DECIMAL_SEPARATORS[language]
  if (THOUSANDS_PATTERNS[usualThousands].any.test(normalized)) normalized = normalized.replaceAll(usualThousands, '')
  else if (THOUSANDS_PATTERNS[otherThousands].unambiguous.test(normalized)) normalized = normalized.replaceAll(otherThousands, '')
  const amount = Number(normalized.replace(',', '.'))
  if (!Number.isFinite(amount) || amount < 0) return null
  return roundToCents(amount)
}

/** Zahl → Text für ein Eingabefeld, z. B. 12.5 → "12,5" */
export const amountToInputText = (amount: number | null | undefined, language: Language) =>
  amount == null ? '' : String(amount).replace('.', DECIMAL_SEPARATORS[language])
