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
  ])('liest "%s" als %d', (input, expected) => {
    expect(parseAmount(input)).toBe(expected)
  })

  it.each(['', 'abc', '-5', '1,2,3'])('lehnt "%s" ab', (input) => {
    expect(parseAmount(input)).toBeNull()
  })
})

describe('formatMoney', () => {
  it('formatiert in Euro mit deutschem Zahlenformat', () => {
    expect(formatMoney(1234.5)).toBe('1.234,50\u00a0€') // Intl nutzt ein geschütztes Leerzeichen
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
