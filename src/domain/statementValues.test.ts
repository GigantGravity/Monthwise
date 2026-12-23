import { describe, expect, it } from 'vitest'
import { parseSignedAmount } from './statementValues'

describe('parseSignedAmount', () => {
  it.each([
    ['-1.234,56', -1234.56],
    ['2.800,00', 2800],
    ['-12.5', -12.5],
    ['+1,234.50', 1234.5],
    ['-9,99 €', -9.99],
    ["-1'350.00", -1350],
    ['£1,500', 1500],
    ['1.500', 1500],
  ])('liest %s', (input, expected) => expect(parseSignedAmount(input)).toBe(expected))
})
