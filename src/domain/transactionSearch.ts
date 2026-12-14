import type { Category, Transaction } from './types'

export interface TransactionSearchCriteria {
  /** Suchwörter für Notiz und Kategoriename, alle müssen vorkommen */
  text: string
  minAmount: number | null
  maxAmount: number | null
  /** ISO-Datum YYYY-MM-DD, jeweils einschließlich */
  fromDate: string
  toDate: string
}

const normalizeText = (text: string) => text.toLocaleLowerCase('de-DE').trim()

export const hasSearchCriteria = ({ text, minAmount, maxAmount, fromDate, toDate }: TransactionSearchCriteria) =>
  normalizeText(text) !== '' || minAmount !== null || maxAmount !== null || fromDate !== '' || toDate !== ''

/** Durchsucht alle Einträge nach Text, Betragsspanne und Zeitraum */
export function searchTransactions(
  transactions: Transaction[],
  categories: Category[],
  criteria: TransactionSearchCriteria,
): Transaction[] {
  const searchWords = normalizeText(criteria.text).split(/\s+/).filter(Boolean)
  const categoryNamesById = new Map(categories.map((category) => [category.id, category.name]))
  const { minAmount, maxAmount, fromDate, toDate } = criteria

  return transactions.filter((transaction) => {
    if (minAmount !== null && transaction.amount < minAmount) return false
    if (maxAmount !== null && transaction.amount > maxAmount) return false
    if (fromDate && transaction.date < fromDate) return false
    if (toDate && transaction.date > toDate) return false
    if (searchWords.length === 0) return true
    const searchableText = normalizeText(`${transaction.note} ${categoryNamesById.get(transaction.categoryId ?? '') ?? ''}`)
    return searchWords.every((word) => searchableText.includes(word))
  })
}
