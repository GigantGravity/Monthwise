import { describe, expect, it } from 'vitest'
import { amountToInputText, formatMoney, formatPercent, parseAmount } from './money'

describe('parseAmount', () => {
  it.each([
    ['12', 12],
    ['12,5', 12.5],
    ['12.50', 12.5],
    ['1.234,56', 1234.56],
    ['1.500', 1500],
    ['1.500.000', 1500000],
    [' 9,99 € ', 9.99],
    ['0,005', 0.01],
    ['1,500', 1.5],
    ['$1,234.56', 1234.56],
    ['1,500,000', 1500000],
    ["CHF 1'500.50", 1500.5],
  ])('liest "%s" als %d', (input, expected) => {
    expect(parseAmount(input, 'de')).toBe(expected)
  })

  it.each([
    ['12.50', 12.5],
    ['12,50', 12.5],
    ['1,500', 1500],
    ['1.500', 1.5],
    ['1,234.56', 1234.56],
    ['1.234,56', 1234.56],
    ['1,500,000', 1500000],
  ])('liest "%s" nach englischer Schreibweise als %d', (input, expected) => {
    expect(parseAmount(input, 'en')).toBe(expected)
  })

  it.each(['', 'abc', '-5', '1,2,3', '1.2.3', '1.234.5'])('lehnt "%s" ab', (input) => {
    expect(parseAmount(input, 'de')).toBeNull()
    expect(parseAmount(input, 'en')).toBeNull()
  })
})

describe('formatPercent', () => {
  it('trennt Tausender und schreibt ein echtes Minus', () => {
    expect(formatPercent(640.22, 'de')).toMatch(/^64\.022\s%$/)
    expect(formatPercent(640.22, 'en')).toBe('64,022%')
    expect(formatPercent(-0.25, 'en')).toBe('−25%')
  })

  it('kennt keine negative Null', () => {
    expect(formatPercent(-0.001, 'en')).toBe('0%')
  })
})

describe('formatMoney', () => {
  it('schreibt negative Beträge mit echtem Minus', () => {
    expect(formatMoney(-1234.5, 'EUR', 'de')).toBe('−1.234,50\u00a0€')
    expect(formatMoney(-1234.5, 'GBP', 'en')).toBe('−£1,234.50')
  })

  // Intl nutzt ein geschütztes Leerzeichen
  it.each([
    ['EUR', '1.234,50\u00a0€'],
    ['USD', '1.234,50\u00a0$'],
    ['GBP', '1.234,50\u00a0£'],
    ['CHF', '1.234,50\u00a0CHF'],
  ] as const)('formatiert %s mit deutschem Zahlenformat', (currency, expected) => {
    expect(formatMoney(1234.5, currency, 'de')).toBe(expected)
  })

  it.each([
    ['EUR', '€1,234.50'],
    ['USD', '$1,234.50'],
    ['GBP', '£1,234.50'],
    ['CHF', 'CHF\u00a01,234.50'],
  ] as const)('formatiert %s mit englischem Zahlenformat', (currency, expected) => {
    expect(formatMoney(1234.5, currency, 'en')).toBe(expected)
  })
})

describe('amountToInputText', () => {
  it('nutzt das Dezimaltrennzeichen der Sprache', () => {
    expect(amountToInputText(12.5, 'de')).toBe('12,5')
    expect(amountToInputText(12.5, 'en')).toBe('12.5')
  })

  it('liefert für fehlende Beträge einen leeren Text', () => {
    expect(amountToInputText(null, 'de')).toBe('')
    expect(amountToInputText(undefined, 'de')).toBe('')
  })
})
