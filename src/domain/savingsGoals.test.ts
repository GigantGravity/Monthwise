import { describe, expect, it } from 'vitest'
import { buildCategory, buildSavingsGoal, buildTransaction } from '../testing/factories'
import {
  calculateSavedAmounts,
  calculateSavingsGoalProgress,
  calculateSavingsPlan,
  excludeSavings,
  findCategoryByName,
  findSavingsGoalBookings,
  isSavingsGoalNameTaken,
  resolveSavingsGoalIcon,
  SAVINGS_GOAL_ICONS,
  sortSavingsGoals,
} from './savingsGoals'

describe('calculateSavedAmounts', () => {
  it('rechnet zum Startbetrag Einzahlungen hinzu und zieht Entnahmen ab, auf den Cent genau', () => {
    const vacation = buildSavingsGoal({ savedAmount: 100 })
    const laptop = buildSavingsGoal({ savedAmount: 0 })
    const savedAmounts = calculateSavedAmounts(
      [vacation, laptop],
      [
        buildTransaction({ savingsGoalId: vacation.id, kind: 'expense', amount: 0.1 }),
        buildTransaction({ savingsGoalId: vacation.id, kind: 'expense', amount: 0.2 }),
        buildTransaction({ savingsGoalId: vacation.id, kind: 'income', amount: 30 }),
        buildTransaction({ savingsGoalId: null, amount: 999 }),
        buildTransaction({ savingsGoalId: 'deleted-goal', amount: 999 }),
      ],
    )
    expect(savedAmounts.get(vacation.id)).toBe(70.3)
    expect(savedAmounts.get(laptop.id)).toBe(0)
  })
})

describe('calculateSavingsGoalProgress', () => {
  it('berechnet Fortschritt und fehlenden Betrag', () => {
    expect(calculateSavingsGoalProgress(1500, 450)).toEqual({ ratio: 0.3, remaining: 1050, isReached: false })
  })

  it('zeigt keinen negativen Fortschritt, wenn mehr entnommen als eingezahlt wurde', () =>
    expect(calculateSavingsGoalProgress(900, -60)).toEqual({ ratio: 0, remaining: 960, isReached: false }))

  it('meldet ein erreichtes Ziel, auch wenn mehr gespart wurde', () => {
    expect(calculateSavingsGoalProgress(1500, 1600)).toEqual({ ratio: 1600 / 1500, remaining: 0, isReached: true })
  })
})

describe('findSavingsGoalBookings', () => {
  it('liefert nur Buchungen des Ziels, neueste zuerst', () => {
    const older = buildTransaction({ savingsGoalId: 'vacation', date: '2026-11-01' })
    const newer = buildTransaction({ savingsGoalId: 'vacation', date: '2026-12-01' })
    const others = [buildTransaction({ savingsGoalId: 'laptop' }), buildTransaction()]
    expect(findSavingsGoalBookings([older, ...others, newer], 'vacation')).toEqual([newer, older])
  })
})

describe('findCategoryByName', () => {
  it('findet eine Kategorie gleicher Art unabhängig von Groß- und Kleinschreibung', () => {
    const saving = buildCategory({ name: ' sparen ', kind: 'expense' })
    const categories = [buildCategory({ name: 'Sparen', kind: 'income' }), saving]
    expect(findCategoryByName(categories, { name: 'Sparen', kind: 'expense' })).toBe(saving)
    expect(findCategoryByName(categories, { name: 'Urlaub', kind: 'expense' })).toBeUndefined()
  })
})

describe('sortSavingsGoals', () => {
  it('stellt offene Ziele mit frühem Zieldatum voran und erreichte ans Ende', () => {
    const goals = [
      buildSavingsGoal({ name: 'Auto erreicht', targetAmount: 100, savedAmount: 100 }),
      buildSavingsGoal({ name: 'Urlaub' }),
      buildSavingsGoal({ name: 'Ärztin' }),
      buildSavingsGoal({ name: 'Zelt', targetDate: '2027-03-01' }),
    ]
    const sorted = sortSavingsGoals(goals, calculateSavedAmounts(goals, []))
    expect(sorted.map((goal) => goal.name)).toEqual(['Zelt', 'Ärztin', 'Urlaub', 'Auto erreicht'])
  })
})

describe('calculateSavingsPlan', () => {
  it('verteilt den fehlenden Betrag aufgerundet auf die Monate bis zum Ziel', () => {
    expect(calculateSavingsPlan(1050, '2027-07-15', '2026-12-24')).toEqual({ monthlyAmount: 150 })
    expect(calculateSavingsPlan(800, '2027-07-15', '2026-12-24')).toEqual({ monthlyAmount: 115 })
  })

  it('verlangt im letzten Monat den ganzen Rest', () =>
    expect(calculateSavingsPlan(80, '2026-12-31', '2026-12-24')).toEqual({ monthlyAmount: 80 }))

  it('meldet ein verstrichenes Zieldatum', () =>
    expect(calculateSavingsPlan(80, '2026-12-23', '2026-12-24')).toEqual({ monthlyAmount: null }))

  it('entfällt ohne Zieldatum und bei erreichtem Ziel', () => {
    expect(calculateSavingsPlan(80, null, '2026-12-24')).toBeNull()
    expect(calculateSavingsPlan(0, '2027-07-15', '2026-12-24')).toBeNull()
  })
})

describe('Symbole der Sparziele', () => {
  it('ordnen alte Emojis zu, 📱 als Handy', () => {
    const legacyIcons = ['🎯', '🏖️', '✈️', '🚗', '🏠', '💻', '📱', '🎁', '💍', '🎓', '🛟', '🐷']
    expect(legacyIcons.map(resolveSavingsGoalIcon)).toEqual(SAVINGS_GOAL_ICONS)
  })
})

describe('isSavingsGoalNameTaken', () => {
  it('erkennt gleiche Namen, aber nicht den eigenen', () => {
    const goal = buildSavingsGoal({ name: 'Laptop' })
    expect(isSavingsGoalNameTaken([goal], ' laptop ')).toBe(true)
    expect(isSavingsGoalNameTaken([goal], 'Laptop', goal.id)).toBe(false)
  })
})

describe('excludeSavings', () => {
  it('lässt Buchungen auf Sparziele und in Sparkategorien weg, auch wenn das Ziel gelöscht ist', () => {
    const savings = buildCategory({ name: 'Sparen', kind: 'expense' })
    const withdrawals = buildCategory({ name: 'Aus Ersparnissen', kind: 'income' })
    const food = buildTransaction({ categoryId: 'food' })
    const uncategorized = buildTransaction({ categoryId: null })
    const transactions = [
      food,
      uncategorized,
      buildTransaction({ savingsGoalId: 'vacation' }),
      buildTransaction({ categoryId: savings.id }),
      buildTransaction({ categoryId: withdrawals.id, kind: 'income' }),
    ]
    expect(excludeSavings(transactions, [savings, withdrawals])).toEqual([food, uncategorized])
  })
})
