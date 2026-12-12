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

/** Die letzten `count` Monate bis einschließlich `lastMonth`, älteste zuerst */
export const listMonthsUntil = (lastMonth: MonthKey, count: number): MonthKey[] =>
  Array.from({ length: count }, (_, index) => shiftMonth(lastMonth, index - count + 1))

export const formatMonthLabel = (monthKey: MonthKey) =>
  parseMonthKey(monthKey).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })

export const formatShortMonthLabel = (monthKey: MonthKey) =>
  parseMonthKey(monthKey).toLocaleDateString('de-DE', { month: 'short' }).replace('.', '')

export function formatDayLabel(isoDate: string, today: Date = new Date()) {
  if (isoDate === toISODate(today)) return 'Heute'
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
  if (isoDate === toISODate(yesterday)) return 'Gestern'
  return parseISODate(isoDate).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
}

/** Standard-Datum für einen neuen Eintrag: heute, oder der 1. des angezeigten (vergangenen) Monats */
export function getDefaultEntryDate(displayedMonth: MonthKey, today: Date = new Date()) {
  const todayISO = toISODate(today)
  return todayISO.startsWith(displayedMonth) ? todayISO : `${displayedMonth}-01`
}

/** Kurzes Datum, z. B. "Di., 1. Dez." */
export const formatShortDate = (isoDate: string) =>
  parseISODate(isoDate).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'short' })
