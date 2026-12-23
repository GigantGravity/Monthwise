import { describe, expect, it } from 'vitest'
import { TEST_RATES } from '../testing/factories'
import { convertMoney, findExchangeRate } from './exchangeRates'

describe('findExchangeRate', () => {
  it('nimmt den Kurs vom Tag des Eintrags', () => {
    expect(findExchangeRate('EUR', 'USD', '2026-12-02', TEST_RATES)).toEqual({ rate: 1.25, date: '2026-12-02' })
  })

  it('nimmt am Wochenende den letzten Kurs davor', () => {
    expect(findExchangeRate('EUR', 'USD', '2026-12-06', TEST_RATES).date).toBe('2026-12-04')
  })

  it('nimmt für neuere Tage den letzten und für ältere den ersten bekannten Kurs', () => {
    expect(findExchangeRate('EUR', 'USD', '2027-05-01', TEST_RATES).date).toBe('2026-12-07')
    expect(findExchangeRate('EUR', 'USD', '1999-05-01', TEST_RATES).date).toBe('2026-12-01')
  })
})

describe('convertMoney', () => {
  it('rechnet in Euro, aus Euro und zwischen zwei Fremdwährungen um', () => {
    expect(convertMoney({ amount: 50, currency: 'USD' }, 'EUR', '2026-12-02', TEST_RATES)).toBe(40)
    expect(convertMoney({ amount: 40, currency: 'EUR' }, 'USD', '2026-12-02', TEST_RATES)).toBe(50)
    expect(convertMoney({ amount: 50, currency: 'USD' }, 'GBP', '2026-12-02', TEST_RATES)).toBe(32)
  })

  it('rundet auf Cent und lässt gleiche Währungen unverändert', () => {
    expect(convertMoney({ amount: 9.99, currency: 'USD' }, 'EUR', '2026-12-01', TEST_RATES)).toBe(8.33)
    expect(convertMoney({ amount: 9.99, currency: 'USD' }, 'USD', '2026-12-01', TEST_RATES)).toBe(9.99)
  })
})
