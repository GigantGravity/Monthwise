import { LOCALES, type Language } from './language'

/** Monat im Format YYYY-MM */
export type MonthKey = string

const padTwoDigits = (value: number) => String(value).padStart(2, '0')

export const toISODate = (date: Date) => `${date.getFullYear()}-${padTwoDigits(date.getMonth() + 1)}-${padTwoDigits(date.getDate())}`

export const toMonthKey = (date: Date): MonthKey => `${date.getFullYear()}-${padTwoDigits(date.getMonth() + 1)}`

export const getTodayISO = () => toISODate(new Date())
export const getCurrentMonthKey = () => toMonthKey(new Date())

function parseMonthKey(monthKey: MonthKey) {
  const [year, month] = monthKey.split('-').map(Number)
  return new Date(year, month - 1, 1)
}

function parseISODate(isoDate: string) {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function shiftMonth(monthKey: MonthKey, offset: number): MonthKey {
  const date = parseMonthKey(monthKey)
  return toMonthKey(new Date(date.getFullYear(), date.getMonth() + offset, 1))
}

/** Ganze Kalendermonate von `from` bis `to`, z. B. 2 von Dezember bis Februar */
export function countMonthsBetween(from: MonthKey, to: MonthKey): number {
  const [start, end] = [parseMonthKey(from), parseMonthKey(to)]
  return (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth()
}

/** Die letzten `count` Monate bis einschließlich `lastMonth`, älteste zuerst */
export const listMonthsUntil = (lastMonth: MonthKey, count: number): MonthKey[] =>
  Array.from({ length: count }, (_, index) => shiftMonth(lastMonth, index - count + 1))

export const formatMonthLabel = (monthKey: MonthKey, language: Language) =>
  parseMonthKey(monthKey).toLocaleDateString(LOCALES[language], { month: 'long', year: 'numeric' })

export const formatShortMonthLabel = (monthKey: MonthKey, language: Language) =>
  parseMonthKey(monthKey).toLocaleDateString(LOCALES[language], { month: 'short' }).replace('Sept', 'Sep').replace('.', '')

/** "Heute" bzw. "Gestern" in der jeweiligen Sprache */
function formatRelativeDay(offset: number, language: Language) {
  const label = new Intl.RelativeTimeFormat(LOCALES[language], { numeric: 'auto' }).format(offset, 'day')
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function formatDayLabel(isoDate: string, language: Language, today: Date = new Date()) {
  if (isoDate === toISODate(today)) return formatRelativeDay(0, language)
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (isoDate === toISODate(yesterday)) return formatRelativeDay(-1, language)
  const date = parseISODate(isoDate)
  // Nur in anderen Jahren nötig, dort aber wichtig, z. B. bei der Suche über mehrere Jahre
  const year = date.getFullYear() === today.getFullYear() ? undefined : 'numeric'
  return date.toLocaleDateString(LOCALES[language], { weekday: 'long', day: 'numeric', month: 'long', year })
}

/** Standard-Datum für einen neuen Eintrag: heute, oder der 1. des angezeigten (vergangenen) Monats */
export function getDefaultEntryDate(displayedMonth: MonthKey, today: Date = new Date()) {
  const todayISO = toISODate(today)
  return todayISO.startsWith(displayedMonth) ? todayISO : `${displayedMonth}-01`
}

/** Kurzes Datum, z. B. "Di., 1. Dez." */
export const formatShortDate = (isoDate: string, language: Language) =>
  parseISODate(isoDate).toLocaleDateString(LOCALES[language], { weekday: 'short', day: 'numeric', month: 'short' })

/** Datum mit Jahr, z. B. "1. Dezember 2026" */
export const formatFullDate = (isoDate: string, language: Language) =>
  parseISODate(isoDate).toLocaleDateString(LOCALES[language], { day: 'numeric', month: 'long', year: 'numeric' })
