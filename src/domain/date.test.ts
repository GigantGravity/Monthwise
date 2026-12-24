import { describe, expect, it } from 'vitest'
import { formatDayLabel, formatShortMonthLabel, getDefaultEntryDate, listMonthsUntil, shiftMonth, toMonthKey } from './date'

describe('shiftMonth', () => {
  it('wechselt über Jahresgrenzen', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
  })
})

describe('listMonthsUntil', () => {
  it('liefert die letzten Monate, älteste zuerst', () => {
    expect(listMonthsUntil('2026-02', 3)).toEqual(['2025-12', '2026-01', '2026-02'])
  })
})

describe('toMonthKey', () => {
  it('füllt einstellige Monate mit 0 auf', () => {
    expect(toMonthKey(new Date(2026, 2, 15))).toBe('2026-03')
  })
})

describe('formatDayLabel', () => {
  const today = new Date(2026, 11, 12)

  it('zeigt "Heute" und "Gestern"', () => {
    expect(formatDayLabel('2026-12-12', 'de', today)).toBe('Heute')
    expect(formatDayLabel('2026-12-11', 'de', today)).toBe('Gestern')
  })

  it('zeigt ältere Tage mit Wochentag', () => {
    expect(formatDayLabel('2026-12-01', 'de', today)).toBe('Dienstag, 1. Dezember')
  })

  it('nennt das Jahr, wenn es nicht das laufende ist', () => {
    expect(formatDayLabel('2025-03-08', 'de', today)).toBe('Samstag, 8. März 2025')
    expect(formatDayLabel('2025-03-08', 'en', today)).toMatch(/^Saturday,? 8 March 2025$/)
  })

  it('kürzt den September auf drei Buchstaben', () => expect(formatShortMonthLabel('2026-09', 'en')).toBe('Sep'))

  it('schreibt Tage auf Englisch', () => {
    expect(formatDayLabel('2026-12-12', 'en', today)).toBe('Today')
    expect(formatDayLabel('2026-12-11', 'en', today)).toBe('Yesterday')
    expect(formatDayLabel('2026-12-01', 'en', today)).toMatch(/^Tuesday,? 1 December$/)
  })
})

describe('getDefaultEntryDate', () => {
  const today = new Date(2026, 11, 12)

  it('nimmt heute, wenn der aktuelle Monat angezeigt wird', () => {
    expect(getDefaultEntryDate('2026-12', today)).toBe('2026-12-12')
  })

  it('nimmt den Monatsersten, wenn ein anderer Monat angezeigt wird', () => {
    expect(getDefaultEntryDate('2026-10', today)).toBe('2026-10-01')
  })
})
