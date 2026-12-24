import { CATEGORY_ICONS, DEFAULT_CATEGORY_ICON, resolveCategoryIcon } from '../domain/categoryIcons'
import { isCurrency, type Currency } from '../domain/currency'
import { getPrimaryCurrency } from '../domain/primaryCurrency'
import { findCategoryByName, isSameName, resolveSavingsGoalIcon } from '../domain/savingsGoals'
import { USER_SETTINGS_ID, type FinanceData } from '../domain/types'
import { completeCachedData } from './currencyDefaults'
import type { EntityChange } from './entityChange'

/** Inhalt der Sicherungsdatei */
export interface Backup extends Pick<FinanceData, 'categories' | 'transactions' | 'savingsGoals'> {
  primaryCurrency: Currency
}

export const createBackup = ({ categories, transactions, savingsGoals, userSettings }: FinanceData): Backup => ({
  categories,
  transactions,
  savingsGoals,
  primaryCurrency: getPrimaryCurrency(userSettings),
})

// ---- Lesen: Die Datei kann beliebig verändert sein, deshalb gelten dieselben Grenzen wie in der Datenbank ----

type Fields = Record<string, unknown>
const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value)
const isListOfFields = (value: unknown): value is Fields[] => Array.isArray(value) && value.every(isFields)

const isId = (value: unknown) => typeof value === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)
const isName = (value: unknown) => typeof value === 'string' && value.trim() !== '' && value.length <= 40
const isKind = (value: unknown) => value === 'expense' || value === 'income'
const isAmount = (value: unknown) => typeof value === 'number' && value >= 0 && value < 1_000_000_000
const isCurrencyCode = (value: unknown) => typeof value === 'string' && isCurrency(value)
const isColor = (value: unknown) => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)

function isDate(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const time = Date.parse(`${value}T00:00:00Z`)
  // 30. Februar würde sonst zum 2. März
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value)
}

const isCategory = (fields: Fields) =>
  isId(fields.id) &&
  isName(fields.name) &&
  isKind(fields.kind) &&
  isColor(fields.color) &&
  typeof fields.icon === 'string' &&
  (fields.monthlyBudget === null || isAmount(fields.monthlyBudget)) &&
  isCurrencyCode(fields.budgetCurrency) &&
  Number.isInteger(fields.sortOrder)

const isTransaction = (fields: Fields) =>
  isId(fields.id) &&
  isKind(fields.kind) &&
  isAmount(fields.amount) &&
  isCurrencyCode(fields.currency) &&
  (fields.original === null ||
    (isFields(fields.original) && isAmount(fields.original.amount) && isCurrencyCode(fields.original.currency))) &&
  isDate(fields.date) &&
  typeof fields.note === 'string' &&
  fields.note.length <= 200

const isSavingsGoal = (fields: Fields) =>
  isId(fields.id) &&
  isName(fields.name) &&
  typeof fields.icon === 'string' &&
  isAmount(fields.targetAmount) &&
  fields.targetAmount !== 0 &&
  isAmount(fields.savedAmount) &&
  isCurrencyCode(fields.currency) &&
  (fields.targetDate === null || isDate(fields.targetDate))

const toKnownIcon = (icon: string) => (CATEGORY_ICONS.includes(icon) ? icon : DEFAULT_CATEGORY_ICON)

/** Liest eine Sicherungsdatei. null, wenn sie nicht aus Monthwise stammt oder beschädigt ist. */
export function parseBackup(text: string): Backup | null {
  let content: unknown
  try {
    content = JSON.parse(text)
  } catch {
    return null
  }
  if (!isFields(content)) return null
  const { categories, transactions, savingsGoals = [], primaryCurrency = 'EUR' } = content
  if (!isListOfFields(categories) || !isListOfFields(transactions) || !isListOfFields(savingsGoals)) return null
  if (typeof primaryCurrency !== 'string' || !isCurrency(primaryCurrency)) return null

  // Ältere Sicherungen haben noch nicht alle Felder. Erst danach steht fest, dass die Typen stimmen.
  const data = completeCachedData({ categories, transactions, savingsGoals, userSettings: [] } as unknown as FinanceData)
  const isValid = (records: object[], isRecord: (fields: Fields) => boolean) => records.every((record) => isRecord(record as Fields))
  if (!isValid(data.categories, isCategory) || !isValid(data.transactions, isTransaction) || !isValid(data.savingsGoals, isSavingsGoal)) {
    return null
  }
  return {
    primaryCurrency,
    categories: data.categories.map((category) => ({ ...category, icon: toKnownIcon(resolveCategoryIcon(category.icon)) })),
    transactions: data.transactions,
    savingsGoals: data.savingsGoals.map((goal) => ({ ...goal, icon: toKnownIcon(resolveSavingsGoalIcon(goal.icon)) })),
  }
}

// ---- Wiederherstellen ----

interface RecordWithId {
  id: string
}

/** Ordnet jeder ID der Sicherung den vorhandenen oder neuen Datensatz zu und liefert, was fehlt */
async function findMissing<T extends RecordWithId>(
  existing: T[],
  saved: T[],
  createId: (id: string) => Promise<string>,
  findSame: (record: T) => T | undefined = () => undefined,
) {
  const existingIds = new Set(existing.map(({ id }) => id))
  const targetIds = new Map<string, string>()
  const missing: T[] = []
  for (const record of saved) {
    const same = existingIds.has(record.id) ? record : findSame(record)
    const id = same?.id ?? (await createId(record.id))
    targetIds.set(record.id, id)
    if (!existingIds.has(id)) missing.push({ ...record, id })
  }
  return { targetIds, missing }
}

/**
 * Änderungen, die Fehlendes aus der Sicherung ergänzen. Vorhandenes bleibt, wie es ist.
 * `createId` vergibt die ID für einen fehlenden Datensatz und muss für dieselbe ID immer dasselbe liefern,
 * damit zweimaliges Wiederherstellen nichts verdoppelt.
 */
export async function planRestore(
  current: FinanceData,
  backup: Backup,
  createId: (id: string) => Promise<string>,
): Promise<EntityChange[]> {
  const updatedAt = new Date().toISOString()
  const categories = await findMissing(current.categories, backup.categories, createId, (category) =>
    findCategoryByName(current.categories, category),
  )
  const savingsGoals = await findMissing(current.savingsGoals, backup.savingsGoals, createId, (goal) =>
    current.savingsGoals.find((existing) => isSameName(existing.name, goal.name)),
  )
  const transactions = await findMissing(current.transactions, backup.transactions, createId)

  // Wer schon Einträge hat, behält seine Währung
  const isEmpty = current.transactions.length === 0 && current.savingsGoals.length === 0
  const isCurrencyRestored = isEmpty && getPrimaryCurrency(current.userSettings) !== backup.primaryCurrency
  const findTarget = (targetIds: Map<string, string>, id: string | null) => (id && targetIds.get(id)) ?? null
  return [
    ...(isCurrencyRestored
      ? [
          {
            type: 'upsert',
            entity: 'userSettings',
            record: { id: USER_SETTINGS_ID, primaryCurrency: backup.primaryCurrency, updatedAt },
          } satisfies EntityChange,
        ]
      : []),
    ...categories.missing.map((record): EntityChange => ({ type: 'upsert', entity: 'categories', record: { ...record, updatedAt } })),
    ...savingsGoals.missing.map((record): EntityChange => ({ type: 'upsert', entity: 'savingsGoals', record: { ...record, updatedAt } })),
    ...transactions.missing.map((record): EntityChange => ({
      type: 'upsert',
      entity: 'transactions',
      record: {
        ...record,
        categoryId: findTarget(categories.targetIds, record.categoryId),
        savingsGoalId: findTarget(savingsGoals.targetIds, record.savingsGoalId),
        updatedAt,
      },
    })),
  ]
}
