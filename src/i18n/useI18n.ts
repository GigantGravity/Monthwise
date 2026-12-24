import { useMemo, useSyncExternalStore } from 'react'
import { useFinanceState } from '../data/store'
import type { Currency } from '../domain/currency'
import { formatDayLabel, formatFullDate, formatMonthLabel, formatShortDate, formatShortMonthLabel, type MonthKey } from '../domain/date'
import type { Language } from '../domain/language'
import { amountToInputText, formatMoney, formatMoneyRounded, formatPercent, formatRate, parseAmount } from '../domain/money'
import type { Category } from '../domain/types'
import { translateCategories } from './categoryNames'
import { de, type Translations } from './de'
import { en } from './en'
import { getLanguage, getLanguagePreference, subscribeToLanguage } from './language'

/** Texte und Formatierung in einer Sprache */
const createI18n = (language: Language, t: Translations) => ({
  language,
  t,
  formatMoney: (amount: number, currency: Currency) => formatMoney(amount, currency, language),
  formatMoneyRounded: (amount: number, currency: Currency) => formatMoneyRounded(amount, currency, language),
  formatPercent: (ratio: number) => formatPercent(ratio, language),
  formatRate: (rate: number) => formatRate(rate, language),
  parseAmount: (input: string) => parseAmount(input, language),
  amountToInputText: (amount: number | null | undefined) => amountToInputText(amount, language),
  formatMonthLabel: (month: MonthKey) => formatMonthLabel(month, language),
  formatShortMonthLabel: (month: MonthKey) => formatShortMonthLabel(month, language),
  formatDayLabel: (isoDate: string) => formatDayLabel(isoDate, language),
  formatShortDate: (isoDate: string) => formatShortDate(isoDate, language),
  formatFullDate: (isoDate: string) => formatFullDate(isoDate, language),
})

const I18N = { de: createI18n('de', de), en: createI18n('en', en) }

/** Einziger Zugang der Oberfläche zu Texten, Zahlen- und Datumsformaten */
export const useI18n = () => I18N[useSyncExternalStore(subscribeToLanguage, getLanguage)]

export const useLanguagePreference = () => useSyncExternalStore(subscribeToLanguage, getLanguagePreference)

/** Kategorien mit übersetzten Namen. In der Oberfläche statt `useFinanceState((state) => state.categories)` verwenden. */
export function useCategories(): Category[] {
  const { language } = useI18n()
  const categories = useFinanceState((state) => state.categories)
  return useMemo(() => translateCategories(categories, language), [categories, language])
}
