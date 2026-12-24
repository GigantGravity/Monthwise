import { describe, expect, it } from 'vitest'
import { buildCategory, buildTransaction } from '../testing/factories'
import {
  UNCATEGORIZED_ID,
  calculateBudgetStatus,
  calculateChangeRatio,
  compareWithPreviousMonth,
  splitCategorySummaries,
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

describe('compareWithPreviousMonth', () => {
  const transactions = [
    buildTransaction({ date: '2026-11-05', amount: 100 }),
    buildTransaction({ date: '2026-11-25', amount: 300 }),
    buildTransaction({ date: '2026-12-03', amount: 150 }),
    buildTransaction({ date: '2026-12-28', amount: 50 }),
  ]

  it('vergleicht den laufenden Monat nur bis zum heutigen Tag', () => {
    expect(compareWithPreviousMonth(transactions, '2026-12', new Date(2026, 11, 10))).toEqual({
      previousMonth: '2026-11',
      changeRatio: 0.5,
      isMuchMore: false,
      untilDay: 10,
    })
  })

  it('vergleicht abgeschlossene Monate und den letzten Tag mit dem ganzen Vormonat', () => {
    const expected = { previousMonth: '2026-11', changeRatio: -0.5, isMuchMore: false, untilDay: null }
    expect(compareWithPreviousMonth(transactions, '2026-12', new Date(2027, 0, 3))).toEqual(expected)
    expect(compareWithPreviousMonth(transactions, '2026-12', new Date(2026, 11, 31))).toEqual(expected)
  })

  it('erkennt, wenn der Vormonat für eine Prozentzahl zu klein war', () => {
    const compare = (amount: number) =>
      compareWithPreviousMonth(
        [buildTransaction({ date: '2026-11-05', amount: 10 }), buildTransaction({ date: '2026-12-03', amount })],
        '2026-12',
        new Date(2027, 0, 3),
      )
    expect(compare(109)).toMatchObject({ isMuchMore: false })
    expect(compare(110)).toMatchObject({ isMuchMore: true })
  })

  it('liefert null ohne Vergleichswert und für künftige Monate', () => {
    expect(compareWithPreviousMonth(transactions, '2026-12', new Date(2026, 11, 4))).toBeNull()
    expect(compareWithPreviousMonth(transactions, '2027-01', new Date(2026, 11, 10))).toBeNull()
  })
})

describe('splitCategorySummaries', () => {
  const buildSummaries = (count: number, budgetOfLast: number | null = null) =>
    Array.from({ length: count }, (_, index) => ({
      id: String(index),
      category: buildCategory({ monthlyBudget: index === count - 1 ? budgetOfLast : null }),
      total: 100 - index,
      count: 1,
      share: 0.1,
    }))
  const getIds = (summaries: { id: string }[]) => summaries.map(({ id }) => id).join('')

  it('zeigt die fünf größten Kategorien und fasst den Rest zusammen', () => {
    const { main, others } = splitCategorySummaries(buildSummaries(8))
    expect([getIds(main), getIds(others)]).toEqual(['01234', '567'])
  })

  it('zeigt Kategorien mit Budget-Warnung immer', () => {
    const { main, others } = splitCategorySummaries(buildSummaries(8, 10))
    expect([getIds(main), getIds(others)]).toEqual(['012347', '56'])
  })

  it('fasst eine einzelne Kategorie nicht zusammen', () => expect(splitCategorySummaries(buildSummaries(6)).others).toEqual([]))
})
