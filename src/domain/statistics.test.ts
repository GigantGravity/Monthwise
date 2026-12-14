import { describe, expect, it } from 'vitest'
import { buildCategory, buildTransaction } from '../testing/factories'
import {
  UNCATEGORIZED_ID,
  calculateBudgetStatus,
  calculateChangeRatio,
  calculateSavingsRate,
  calculateTotals,
  filterByMonth,
  findBudgetAlerts,
  groupByDay,
  summarizeByCategory,
} from './statistics'

describe('filterByMonth', () => {
  it('behält nur Einträge des Monats', () => {
    const december = buildTransaction({ date: '2026-12-31' })
    const november = buildTransaction({ date: '2026-11-30' })
    expect(filterByMonth([december, november], '2026-12')).toEqual([december])
  })
})

describe('calculateTotals', () => {
  it('summiert Ausgaben und Einnahmen getrennt', () => {
    const totals = calculateTotals([
      buildTransaction({ kind: 'expense', amount: 30 }),
      buildTransaction({ kind: 'expense', amount: 20 }),
      buildTransaction({ kind: 'income', amount: 100 }),
    ])
    expect(totals).toEqual({ expense: 50, income: 100, balance: 50 })
  })
})

describe('summarizeByCategory', () => {
  const food = buildCategory({ name: 'Lebensmittel' })
  const rent = buildCategory({ name: 'Wohnen' })

  it('summiert pro Kategorie, sortiert nach Betrag und berechnet Anteile', () => {
    const summaries = summarizeByCategory(
      [
        buildTransaction({ categoryId: food.id, amount: 25 }),
        buildTransaction({ categoryId: food.id, amount: 25 }),
        buildTransaction({ categoryId: rent.id, amount: 150 }),
        buildTransaction({ categoryId: rent.id, amount: 999, kind: 'income' }),
      ],
      [food, rent],
    )
    expect(summaries.map(({ category, total, count, share }) => ({ name: category?.name, total, count, share }))).toEqual([
      { name: 'Wohnen', total: 150, count: 1, share: 0.75 },
      { name: 'Lebensmittel', total: 50, count: 2, share: 0.25 },
    ])
  })

  it('fasst Einträge ohne oder mit gelöschter Kategorie zusammen', () => {
    const [summary] = summarizeByCategory([buildTransaction({ categoryId: null }), buildTransaction({ categoryId: 'deleted' })], [])
    expect(summary.id).toBe(UNCATEGORIZED_ID)
    expect(summary.count).toBe(1)
  })
})

describe('groupByDay', () => {
  it('sortiert neueste Tage und zuletzt geänderte Einträge zuerst', () => {
    const older = buildTransaction({ date: '2026-12-01' })
    const earlier = buildTransaction({ date: '2026-12-05', updatedAt: '2026-12-05T08:00:00Z' })
    const later = buildTransaction({ date: '2026-12-05', updatedAt: '2026-12-05T09:00:00Z' })
    expect(groupByDay([older, earlier, later])).toEqual([
      ['2026-12-05', [later, earlier]],
      ['2026-12-01', [older]],
    ])
  })
})

describe('calculateChangeRatio', () => {
  it('berechnet die relative Veränderung', () => {
    expect(calculateChangeRatio(150, 100)).toBe(0.5)
  })

  it('liefert null ohne Vergleichswert', () => {
    expect(calculateChangeRatio(150, 0)).toBeNull()
  })
})

describe('calculateSavingsRate', () => {
  it('berechnet den gesparten Anteil der Einnahmen', () => {
    expect(calculateSavingsRate({ income: 2000, expense: 1500 })).toBe(0.25)
  })

  it('liefert null ohne Einnahmen', () => {
    expect(calculateSavingsRate({ income: 0, expense: 100 })).toBeNull()
  })
})

describe('calculateBudgetStatus', () => {
  it('liefert null ohne Budget', () => {
    expect(calculateBudgetStatus(100, null)).toBeNull()
  })

  it('meldet Restbetrag und Überschreitung', () => {
    expect(calculateBudgetStatus(300, 400)).toEqual({ usedRatio: 0.75, remaining: 100, isWarning: false, isExceeded: false })
    expect(calculateBudgetStatus(500, 400)).toEqual({ usedRatio: 1.25, remaining: -100, isWarning: false, isExceeded: true })
  })

  it('warnt ab 80 % des Budgets', () => {
    expect(calculateBudgetStatus(319.99, 400)?.isWarning).toBe(false)
    expect(calculateBudgetStatus(320, 400)?.isWarning).toBe(true)
    expect(calculateBudgetStatus(400, 400)).toMatchObject({ isWarning: true, isExceeded: false })
  })
})

describe('findBudgetAlerts', () => {
  it('meldet nur fast aufgebrauchte und überschrittene Budgets, am stärksten ausgeschöpfte zuerst', () => {
    const food = buildCategory({ name: 'Lebensmittel', monthlyBudget: 100 })
    const leisure = buildCategory({ name: 'Freizeit', monthlyBudget: 100 })
    const shopping = buildCategory({ name: 'Shopping', monthlyBudget: 100 })
    const rent = buildCategory({ name: 'Wohnen', monthlyBudget: null })
    const summaries = summarizeByCategory(
      [
        buildTransaction({ categoryId: food.id, amount: 85 }),
        buildTransaction({ categoryId: leisure.id, amount: 120 }),
        buildTransaction({ categoryId: shopping.id, amount: 50 }),
        buildTransaction({ categoryId: rent.id, amount: 900 }),
      ],
      [food, leisure, shopping, rent],
    )
    expect(findBudgetAlerts(summaries).map(({ summary, status }) => [summary.category?.name, status.isExceeded])).toEqual([
      ['Freizeit', true],
      ['Lebensmittel', false],
    ])
  })
})
