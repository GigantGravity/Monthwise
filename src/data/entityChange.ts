import type { Category, EntityName, FinanceData, SavingsGoal, Transaction, UserSettings } from '../domain/types'

/** Eine Änderung an einem Datensatz: lokal (wartet auf Upload) oder vom Server empfangen */
export type EntityChange =
  | { type: 'upsert'; entity: 'categories'; record: Category }
  | { type: 'upsert'; entity: 'transactions'; record: Transaction }
  | { type: 'upsert'; entity: 'savingsGoals'; record: SavingsGoal }
  | { type: 'upsert'; entity: 'userSettings'; record: UserSettings }
  | { type: 'delete'; entity: EntityName; id: string }

export const getChangedRecordId = (change: EntityChange) => (change.type === 'delete' ? change.id : change.record.id)

function upsertById<T extends { id: string }>(records: T[], record: T): T[] {
  const exists = records.some((existing) => existing.id === record.id)
  return exists ? records.map((existing) => (existing.id === record.id ? record : existing)) : [...records, record]
}

/** Wendet eine Änderung auf den Datenbestand an (unveränderlich, gibt neuen Bestand zurück) */
export function applyChange(data: FinanceData, change: EntityChange): FinanceData {
  if (change.type === 'upsert') {
    switch (change.entity) {
      case 'categories':
        return { ...data, categories: upsertById(data.categories, change.record) }
      case 'transactions':
        return { ...data, transactions: upsertById(data.transactions, change.record) }
      case 'savingsGoals':
        return { ...data, savingsGoals: upsertById(data.savingsGoals, change.record) }
      case 'userSettings':
        return { ...data, userSettings: upsertById(data.userSettings, change.record) }
    }
  }
  const withoutDeleted = <T extends { id: string }>(records: T[]) => records.filter((record) => record.id !== change.id)
  if (change.entity === 'transactions') return { ...data, transactions: withoutDeleted(data.transactions) }
  if (change.entity === 'userSettings') return { ...data, userSettings: withoutDeleted(data.userSettings) }
  if (change.entity === 'savingsGoals') {
    // Gebuchte Beträge bleiben als Einträge erhalten, gehören aber zu keinem Ziel mehr (wie in der Datenbank)
    return {
      ...data,
      savingsGoals: withoutDeleted(data.savingsGoals),
      transactions: data.transactions.map((transaction) =>
        transaction.savingsGoalId === change.id ? { ...transaction, savingsGoalId: null } : transaction,
      ),
    }
  }
  // Gelöschte Kategorie: Einträge bleiben erhalten, verlieren aber ihre Kategorie (wie in der Datenbank)
  return {
    ...data,
    categories: withoutDeleted(data.categories),
    transactions: data.transactions.map((transaction) =>
      transaction.categoryId === change.id ? { ...transaction, categoryId: null } : transaction,
    ),
  }
}

/** Neue Änderung anhängen; ältere, noch nicht hochgeladene Änderungen am selben Datensatz sind damit überholt */
export function enqueueChange(queue: EntityChange[], change: EntityChange): EntityChange[] {
  const recordId = getChangedRecordId(change)
  return [...queue.filter((queued) => getChangedRecordId(queued) !== recordId), change]
}

/** Ist die empfangene Server-Version älter als die lokale? Dann ignorieren (last write wins). */
export function isOutdated(change: EntityChange, data: FinanceData): boolean {
  if (change.type === 'delete') return false
  const records: Array<{ id: string; updatedAt: string }> = data[change.entity]
  const local = records.find((record) => record.id === change.record.id)
  return !!local && local.updatedAt > change.record.updatedAt
}
