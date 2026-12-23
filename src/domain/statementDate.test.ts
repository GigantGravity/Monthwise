import { describe, expect, it } from 'vitest'
import { detectDateOrder, parseBankDate } from './statementDate'

describe('parseBankDate', () => {
  it.each([
    ['12.12.2026', '2026-12-12'],
    ['1.2.26', '2026-02-01'],
    ['2026-12-12', '2026-12-12'],
    ['2026-07-02 00:00:00.0', '2026-07-02'],
    ['03/04/2026', '2026-04-03'],
    ['03/04/26 10:15:00', '2026-04-03'],
    ['31 Dec 2026', '2026-12-31'],
    ['05-Sept-26', '2026-09-05'],
  ])('liest %s', (input, expected) => expect(parseBankDate(input)).toBe(expected))

  it('lehnt ungültige Werte ab', () => expect(parseBankDate('Umsatz')).toBeNull())

  it('liest US-Daten mit dem Monat zuerst', () => expect(parseBankDate('03/04/2026', 'monthFirst')).toBe('2026-03-04'))

  it('lehnt unmögliche Monate ab', () => expect(parseBankDate('12/31/2026', 'dayFirst')).toBeNull())
})

describe('detectDateOrder', () => {
  it('richtet sich nach einem Tag über 12, auch gegen die Währung', () => {
    expect(detectDateOrder(['03/04/2026', '25/04/2026'], false, 'USD')).toBe('dayFirst')
    expect(detectDateOrder(['03/04/2026', '04/25/2026'], false, 'GBP')).toBe('monthFirst')
  })

  it('nutzt bei mehrdeutigen Daten typische US-Spalten oder die Währung', () => {
    expect(detectDateOrder(['03/04/2026'], true, 'EUR')).toBe('monthFirst')
    expect(detectDateOrder(['03/04/2026'], false, 'USD')).toBe('monthFirst')
    expect(detectDateOrder(['03/04/2026'], false, 'GBP')).toBe('dayFirst')
  })
})
