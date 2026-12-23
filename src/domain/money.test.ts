import { describe, expect, it } from 'vitest'
import { amountToInputText, formatMoney, parseAmount } from './money'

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
    expect(parseAmount(input)).toBe(expected)
  })

  it.each(['', 'abc', '-5', '1,2,3', '1.2.3', '1.234.5'])('lehnt "%s" ab', (input) => {
    expect(parseAmount(input)).toBeNull()
  })
})

describe('formatMoney', () => {
  // Intl nutzt ein geschütztes Leerzeichen
  it.each([
    ['EUR', '1.234,50\u00a0€'],
    ['USD', '1.234,50\u00a0$'],
    ['GBP', '1.234,50\u00a0£'],
    ['CHF', '1.234,50\u00a0CHF'],
  ] as const)('formatiert %s mit deutschem Zahlenformat', (currency, expected) => {
    expect(formatMoney(1234.5, currency)).toBe(expected)
  })
})

describe('amountToInputText', () => {
  it('nutzt das Komma als Dezimaltrennzeichen', () => {
    expect(amountToInputText(12.5)).toBe('12,5')
  })

  it('liefert für fehlende Beträge einen leeren Text', () => {
    expect(amountToInputText(null)).toBe('')
    expect(amountToInputText(undefined)).toBe('')
  })
})
