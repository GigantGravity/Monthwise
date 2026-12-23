import type { Currency, Money } from './currency'
import { roundToCents } from './money'

/** Referenzkurse der EZB: Wert von 1 Euro je Bankarbeitstag. Alle Listen sind gleich lang, `dates` ist aufsteigend sortiert. */
export type ExchangeRates = { dates: string[] } & Record<Exclude<Currency, 'EUR'>, number[]>

/** Position des letzten Kurses bis einschließlich `date` (Wochenende, Feiertag, Zukunft). Vor dem ersten Kurs gilt der erste. */
function findRateIndex(dates: string[], date: string): number {
  let low = 0
  let high = dates.length - 1
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (dates[middle] <= date) low = middle
    else high = middle - 1
  }
  return low
}

export interface DatedRate {
  /** Was eine Einheit der Ausgangswährung in der Zielwährung wert ist */
  rate: number
  /** Tag, von dem der Kurs stammt */
  date: string
}

export function findExchangeRate(from: Currency, to: Currency, date: string, rates: ExchangeRates): DatedRate {
  const index = findRateIndex(rates.dates, date)
  const valueOfOneEuro = (currency: Currency) => (currency === 'EUR' ? 1 : rates[currency][index])
  return { rate: valueOfOneEuro(to) / valueOfOneEuro(from), date: rates.dates[index] }
}

/** Rechnet mit dem Kurs vom angegebenen Tag um, gerundet auf Cent */
export function convertMoney({ amount, currency }: Money, to: Currency, date: string, rates: ExchangeRates): number {
  return currency === to ? amount : roundToCents(amount * findExchangeRate(currency, to, date, rates).rate)
}
