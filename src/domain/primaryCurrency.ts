import { DEFAULT_CURRENCY, type Currency, type Money } from './currency'
import { convertMoney, type ExchangeRates } from './exchangeRates'
import type { Category, FinanceData, SavingsGoal, Transaction, UserSettings } from './types'

export const getPrimaryCurrency = (userSettings: UserSettings[]): Currency => userSettings[0]?.primaryCurrency ?? DEFAULT_CURRENCY

/** Der eingegebene Betrag: bei Fremdwährung das Original, sonst der Betrag selbst */
export const getEnteredMoney = ({ amount, currency, original }: Pick<Transaction, 'amount' | 'currency' | 'original'>): Money =>
  original ?? { amount, currency }

/**
 * Eintrag in der Primärwährung. Umgerechnet wird immer vom eingegebenen Betrag mit dem Kurs vom Tag des Eintrags,
 * damit sich vergangene Monate nicht nachträglich ändern.
 */
function convertTransaction(transaction: Transaction, primaryCurrency: Currency, rates: ExchangeRates): Transaction {
  if (transaction.currency === primaryCurrency) return transaction
  const entered = getEnteredMoney(transaction)
  return {
    ...transaction,
    amount: convertMoney(entered, primaryCurrency, transaction.date, rates),
    currency: primaryCurrency,
    original: entered.currency === primaryCurrency ? null : entered,
  }
}

function convertCategory(category: Category, primaryCurrency: Currency, today: string, rates: ExchangeRates): Category {
  const { monthlyBudget, budgetCurrency } = category
  if (budgetCurrency === primaryCurrency) return category
  return {
    ...category,
    monthlyBudget: monthlyBudget && convertMoney({ amount: monthlyBudget, currency: budgetCurrency }, primaryCurrency, today, rates),
    budgetCurrency: primaryCurrency,
  }
}

function convertSavingsGoal(savingsGoal: SavingsGoal, primaryCurrency: Currency, today: string, rates: ExchangeRates): SavingsGoal {
  const { targetAmount, savedAmount, currency } = savingsGoal
  if (currency === primaryCurrency) return savingsGoal
  return {
    ...savingsGoal,
    targetAmount: convertMoney({ amount: targetAmount, currency }, primaryCurrency, today, rates),
    savedAmount: convertMoney({ amount: savedAmount, currency }, primaryCurrency, today, rates),
    currency: primaryCurrency,
  }
}

/** Alle Beträge in der Primärwährung, damit Summen, Budgets und Sparziele einfach addiert werden können */
export function convertToPrimaryCurrency(data: FinanceData, today: string, rates: ExchangeRates): FinanceData {
  const primaryCurrency = getPrimaryCurrency(data.userSettings)
  return {
    ...data,
    categories: data.categories.map((category) => convertCategory(category, primaryCurrency, today, rates)),
    transactions: data.transactions.map((transaction) => convertTransaction(transaction, primaryCurrency, rates)),
    savingsGoals: data.savingsGoals.map((savingsGoal) => convertSavingsGoal(savingsGoal, primaryCurrency, today, rates)),
  }
}
