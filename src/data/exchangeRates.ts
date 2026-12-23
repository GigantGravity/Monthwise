import type { ExchangeRates } from '../domain/exchangeRates'
import exchangeRates from './exchangeRates.json'

/** Kurse der EZB, mit der App ausgeliefert (siehe scripts/update-exchange-rates.mjs) und deshalb auch offline verfügbar */
export const EXCHANGE_RATES: ExchangeRates = exchangeRates
