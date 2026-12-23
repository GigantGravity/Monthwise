import { describe, expect, it } from 'vitest'
import { buildCategory, buildSavingsGoal, buildTransaction } from '../testing/factories'
import { calculateSavedAmounts, calculateSavingsGoalProgress, excludeSavings, findCategoryByName, sortSavingsGoals } from './savingsGoals'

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

  it('meldet ein erreichtes Ziel, auch wenn mehr gespart wurde', () => {
    expect(calculateSavingsGoalProgress(1500, 1600)).toEqual({ ratio: 1600 / 1500, remaining: 0, isReached: true })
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
  it('sortiert alphabetisch mit deutschen Umlauten', () => {
    const goals = [buildSavingsGoal({ name: 'Urlaub' }), buildSavingsGoal({ name: 'Auto' }), buildSavingsGoal({ name: 'Ärztin' })]
    expect(sortSavingsGoals(goals).map((goal) => goal.name)).toEqual(['Ärztin', 'Auto', 'Urlaub'])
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
