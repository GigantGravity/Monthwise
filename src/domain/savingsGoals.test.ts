import { describe, expect, it } from 'vitest'
import { buildSavingsGoal } from '../testing/factories'
import { applyDeposit, calculateSavingsGoalProgress, sortSavingsGoals } from './savingsGoals'

describe('calculateSavingsGoalProgress', () => {
  it('berechnet Fortschritt und fehlenden Betrag', () => {
    expect(calculateSavingsGoalProgress({ targetAmount: 1500, savedAmount: 450 })).toEqual({
      ratio: 0.3,
      remaining: 1050,
      isReached: false,
    })
  })

  it('meldet ein erreichtes Ziel, auch wenn mehr gespart wurde', () => {
    expect(calculateSavingsGoalProgress({ targetAmount: 1500, savedAmount: 1600 })).toEqual({
      ratio: 1600 / 1500,
      remaining: 0,
      isReached: true,
    })
  })
})

describe('applyDeposit', () => {
  it('rechnet auf den Cent genau', () => {
    expect(applyDeposit(0.1, 0.2)).toBe(0.3)
  })

  it('entnimmt Geld, aber nie mehr als gespart wurde', () => {
    expect(applyDeposit(100, -30)).toBe(70)
    expect(applyDeposit(100, -130)).toBe(0)
  })
})

describe('sortSavingsGoals', () => {
  it('sortiert alphabetisch mit deutschen Umlauten', () => {
    const names = sortSavingsGoals([
      buildSavingsGoal({ name: 'Urlaub' }),
      buildSavingsGoal({ name: 'Auto' }),
      buildSavingsGoal({ name: 'Ärztin' }),
    ]).map((goal) => goal.name)
    expect(names).toEqual(['Ärztin', 'Auto', 'Urlaub'])
  })
})
