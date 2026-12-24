import type { TransactionSearchCriteria } from '../../domain/transactionSearch'

/** Eingaben der Suche, Beträge noch so, wie sie eingetippt wurden */
export interface SearchFilters {
  text: string
  fromDate: string
  toDate: string
  minAmountText: string
  maxAmountText: string
}

export const EMPTY_SEARCH_FILTERS: SearchFilters = { text: '', fromDate: '', toDate: '', minAmountText: '', maxAmountText: '' }

export const createSearchCriteria = (
  { text, fromDate, toDate, minAmountText, maxAmountText }: SearchFilters,
  parseAmount: (input: string) => number | null,
): TransactionSearchCriteria => ({ text, fromDate, toDate, minAmount: parseAmount(minAmountText), maxAmount: parseAmount(maxAmountText) })

/** Aktive Filter neben dem Suchbegriff */
export const countActiveFilters = ({ fromDate, toDate, minAmountText, maxAmountText }: SearchFilters) =>
  [fromDate || toDate, minAmountText || maxAmountText].filter(Boolean).length
