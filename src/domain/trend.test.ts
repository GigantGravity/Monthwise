import { describe, expect, it } from 'vitest'
import { buildTransaction } from '../testing/factories'
import { buildMonthTrends, calculateAverage, calculateAxisMax, findCompletedMonths } from './trend'

describe('buildMonthTrends', () => {
  it('summiert je Monat und Kategorie, auch für Monate ohne Einträge', () => {
    const trends = buildMonthTrends(
      [
        buildTransaction({ date: '2026-10-05', amount: 30, categoryId: 'food' }),
        buildTransaction({ date: '2026-10-09', amount: 20, categoryId: 'food' }),
        buildTransaction({ date: '2026-10-09', amount: 5, categoryId: null }),
        buildTransaction({ date: '2026-10-01', amount: 100, kind: 'income', categoryId: 'salary' }),
      ],
      ['2026-10', '2026-11'],
    )
    expect(trends[0]).toMatchObject({ month: '2026-10', expense: 55, income: 100 })
    expect([...trends[0].expenseByCategory]).toEqual([
      ['food', 50],
      ['uncategorized', 5],
    ])
    expect(trends[1]).toMatchObject({ month: '2026-11', expense: 0, income: 0 })
  })
})

describe('findCompletedMonths', () => {
  it('lässt den laufenden Monat und Monate ohne Einträge weg', () => {
    const trends = buildMonthTrends(
      [buildTransaction({ date: '2026-10-05' }), buildTransaction({ date: '2026-12-01' })],
      ['2026-10', '2026-11', '2026-12'],
    )
    expect(findCompletedMonths(trends, '2026-12').map(({ month }) => month)).toEqual(['2026-10'])
  })
})

describe('calculateAverage', () => {
  it('liefert ohne Werte null statt 0', () => {
    expect(calculateAverage([10, 20])).toBe(15)
    expect(calculateAverage([])).toBeNull()
  })
})

describe('calculateAxisMax', () => {
  it.each([
    [0, 10],
    [7, 10],
    [45, 50],
    [1000, 1000],
    [2960.18, 3000],
    [6100, 8000],
    [9500, 10000],
  ])('rundet %d auf %d auf', (highestValue, axisMax) => {
    expect(calculateAxisMax(highestValue)).toBe(axisMax)
  })
})
