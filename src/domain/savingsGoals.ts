import type { SavingsGoal } from './types'

export const SAVINGS_GOAL_ICONS = ['🎯', '🏖️', '✈️', '🚗', '🏠', '💻', '📱', '🎁', '💍', '🎓', '🛟', '🐷']

export interface SavingsGoalProgress {
  /** 0..1, über 1 wenn mehr gespart als geplant */
  ratio: number
  /** Was noch fehlt, nie negativ */
  remaining: number
  isReached: boolean
}

export function calculateSavingsGoalProgress({ targetAmount, savedAmount }: Pick<SavingsGoal, 'targetAmount' | 'savedAmount'>) {
  return {
    ratio: targetAmount ? savedAmount / targetAmount : 0,
    remaining: Math.max(0, targetAmount - savedAmount),
    isReached: savedAmount >= targetAmount,
  } satisfies SavingsGoalProgress
}

/** Neuer Sparstand nach einer Einzahlung (negativ = Entnahme), auf Cent gerundet und nie unter 0 */
export const applyDeposit = (savedAmount: number, deposit: number) => Math.max(0, Math.round((savedAmount + deposit) * 100) / 100)

/** Alphabetisch, damit die Reihenfolge auf allen Geräten gleich ist */
export const sortSavingsGoals = (savingsGoals: SavingsGoal[]) => [...savingsGoals].sort((a, b) => a.name.localeCompare(b.name, 'de'))
