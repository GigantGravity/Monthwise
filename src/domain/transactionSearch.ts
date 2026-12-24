import { toISODate } from './date'
import type { Language } from './language'
import { parseAmount, stripCurrency } from './money'
import { groupByDay } from './statistics'
import type { Category, FinanceData, Transaction } from './types'

export interface TransactionSearchCriteria {
  /** Suchwörter für Notiz, Kategorie, Sparziel und Betrag, alle müssen vorkommen */
  text: string
  minAmount: number | null
  maxAmount: number | null
  /** ISO-Datum YYYY-MM-DD, jeweils einschließlich */
  fromDate: string
  toDate: string
}

const removeAccents = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '')

/** Beide üblichen Schreibweisen, damit „Müller“ auch mit „muller“ und „mueller“ gefunden wird */
function createSpellings(text: string): string[] {
  const lowerCased = text.toLocaleLowerCase('de-DE').normalize('NFC').replaceAll('ß', 'ss')
  const withWrittenOutUmlauts = lowerCased.replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue')
  return [removeAccents(lowerCased), removeAccents(withWrittenOutUmlauts)]
}

/** Einzelne Währungsangaben zählen nicht, damit auch „12,50 €“ gefunden wird */
const splitIntoWords = (text: string) => text.split(/\s+/).filter((word) => stripCurrency(word) !== '')

/** „46“ passt auch zu 46,12, „46,1“ nur zu 46,10 */
function createAmountMatcher(word: string, language: Language): (amount: number) => boolean {
  const searchedAmount = parseAmount(word, language)
  if (searchedAmount === null) return () => false
  const hasCents = /[.,]\d{1,2}$/.test(stripCurrency(word))
  return (amount) => (hasCents ? Math.round(amount * 100) === Math.round(searchedAmount * 100) : Math.trunc(amount) === searchedAmount)
}

export const hasSearchCriteria = ({ text, minAmount, maxAmount, fromDate, toDate }: TransactionSearchCriteria) =>
  splitIntoWords(text).length > 0 || minAmount !== null || maxAmount !== null || fromDate !== '' || toDate !== ''

/** Durchsucht alle Einträge nach Text, Betragsspanne und Zeitraum */
export function searchTransactions(
  { transactions, categories, savingsGoals }: Pick<FinanceData, 'transactions' | 'categories' | 'savingsGoals'>,
  criteria: TransactionSearchCriteria,
  language: Language,
): Transaction[] {
  const searchWords = splitIntoWords(criteria.text).map((word) => ({
    spellings: createSpellings(word),
    matchesAmount: createAmountMatcher(word, language),
  }))
  const namesById = new Map([...categories, ...savingsGoals].map(({ id, name }) => [id, name]))
  const getName = (id: string | null) => (id && namesById.get(id)) ?? ''
  const { minAmount, maxAmount, fromDate, toDate } = criteria

  return transactions.filter((transaction) => {
    if (minAmount !== null && transaction.amount < minAmount) return false
    if (maxAmount !== null && transaction.amount > maxAmount) return false
    if (fromDate && transaction.date < fromDate) return false
    if (toDate && transaction.date > toDate) return false
    if (searchWords.length === 0) return true
    const { note, categoryId, savingsGoalId, amount, original } = transaction
    const searchableSpellings = createSpellings(`${note} ${getName(categoryId)} ${getName(savingsGoalId)}`)
    return searchWords.every(
      ({ spellings, matchesAmount }) =>
        spellings.some((spelling, index) => searchableSpellings[index].includes(spelling)) ||
        matchesAmount(amount) ||
        (original !== null && matchesAmount(original.amount)),
    )
  })
}

/** Die neuesten Einträge, mindestens `minimumCount`. Tage bleiben vollständig, sonst wäre ihre Summe falsch. */
export function takeNewestDays(transactions: Transaction[], minimumCount: number): Transaction[] {
  if (transactions.length <= minimumCount) return transactions
  const newest: Transaction[] = []
  for (const [, dayTransactions] of groupByDay(transactions)) {
    if (newest.length >= minimumCount) break
    newest.push(...dayTransactions)
  }
  return newest
}

/** Kategorien mit den meisten Einträgen zuerst, solche ohne Einträge fehlen */
export function findFrequentCategories(transactions: Transaction[], categories: Category[], count: number): Category[] {
  const entryCounts = new Map<string | null, number>()
  for (const { categoryId } of transactions) entryCounts.set(categoryId, (entryCounts.get(categoryId) ?? 0) + 1)
  const getCount = ({ id }: Category) => entryCounts.get(id) ?? 0
  return categories
    .filter((category) => getCount(category) > 0)
    .sort((a, b) => getCount(b) - getCount(a))
    .slice(0, count)
}

export type SearchPeriodId = 'thisMonth' | 'thisYear' | 'lastYear'

export interface SearchPeriod {
  id: SearchPeriodId
  fromDate: string
  toDate: string
}

/** Häufige Zeiträume zum Antippen */
export function createSearchPeriods(today: Date): SearchPeriod[] {
  const year = today.getFullYear()
  const createYear = (id: SearchPeriodId, wantedYear: number) => ({ id, fromDate: `${wantedYear}-01-01`, toDate: `${wantedYear}-12-31` })
  return [
    {
      id: 'thisMonth',
      fromDate: toISODate(new Date(year, today.getMonth(), 1)),
      toDate: toISODate(new Date(year, today.getMonth() + 1, 0)),
    },
    createYear('thisYear', year),
    createYear('lastYear', year - 1),
  ]
}
