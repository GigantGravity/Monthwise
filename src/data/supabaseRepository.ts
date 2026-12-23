import type { SupabaseClient } from '@supabase/supabase-js'
import type { EntityName, FinanceData } from '../domain/types'
import type { EntityChange } from './entityChange'
import { OfflineError, type RemoteRepository } from './remoteRepository'
import {
  TABLE_NAMES,
  categoryFromRow,
  categoryToRow,
  savingsGoalFromRow,
  savingsGoalToRow,
  transactionFromRow,
  transactionToRow,
  upsertChangeFromRow,
  userSettingsFromRow,
  userSettingsToRow,
  type CategoryRow,
  type SavingsGoalRow,
  type TransactionRow,
  type UserSettingsRow,
} from './supabaseRowMapping'

const NETWORK_ERROR_PATTERN = /failed to fetch|network|load failed|fetch failed/i

function toError(error: { message: string }): Error {
  return NETWORK_ERROR_PATTERN.test(error.message) || !navigator.onLine ? new OfflineError(error) : new Error(error.message)
}

export class SupabaseRepository implements RemoteRepository {
  constructor(
    private readonly client: SupabaseClient,
    private readonly userId: string,
  ) {}

  async fetchAll(): Promise<FinanceData> {
    const [categoryResult, transactionResult, savingsGoalResult, userSettingsResult] = await Promise.all([
      this.client.from(TABLE_NAMES.categories).select('*').order('sort'),
      this.client.from(TABLE_NAMES.transactions).select('*').order('date', { ascending: false }),
      this.client.from(TABLE_NAMES.savingsGoals).select('*'),
      this.client.from(TABLE_NAMES.userSettings).select('*'),
    ])
    for (const { error } of [categoryResult, transactionResult, savingsGoalResult, userSettingsResult]) if (error) throw toError(error)
    return {
      categories: (categoryResult.data as CategoryRow[]).map(categoryFromRow),
      transactions: (transactionResult.data as TransactionRow[]).map(transactionFromRow),
      savingsGoals: (savingsGoalResult.data as SavingsGoalRow[]).map(savingsGoalFromRow),
      userSettings: (userSettingsResult.data as UserSettingsRow[]).map(userSettingsFromRow),
    }
  }

  async applyChanges(changes: EntityChange[]): Promise<void> {
    const upsertsOf = <T extends EntityChange['entity']>(entity: T) =>
      changes.filter(
        (change): change is Extract<EntityChange, { type: 'upsert'; entity: T }> => change.type === 'upsert' && change.entity === entity,
      )
    const deletedIdsOf = (entity: EntityName) =>
      changes.flatMap((change) => (change.type === 'delete' && change.entity === entity ? [change.id] : []))

    // Reihenfolge wegen Fremdschlüssel: Kategorien und Sparziele vor Einträgen anlegen, Einträge zuerst löschen
    const categoryRows = upsertsOf('categories').map((change) => categoryToRow(change.record))
    const transactionRows = upsertsOf('transactions').map((change) => transactionToRow(change.record))
    const savingsGoalRows = upsertsOf('savingsGoals').map((change) => savingsGoalToRow(change.record))
    const userSettingsRows = upsertsOf('userSettings').map((change) => userSettingsToRow(change.record))
    if (userSettingsRows.length) await this.run(this.client.from(TABLE_NAMES.userSettings).upsert(userSettingsRows))
    if (categoryRows.length) await this.run(this.client.from(TABLE_NAMES.categories).upsert(categoryRows))
    if (savingsGoalRows.length) await this.run(this.client.from(TABLE_NAMES.savingsGoals).upsert(savingsGoalRows))
    if (transactionRows.length) await this.run(this.client.from(TABLE_NAMES.transactions).upsert(transactionRows))
    for (const entity of ['transactions', 'savingsGoals', 'categories'] as const) {
      const ids = deletedIdsOf(entity)
      if (ids.length) await this.run(this.client.from(TABLE_NAMES[entity]).delete().in('id', ids))
    }
  }

  private async run(request: PromiseLike<{ error: { message: string } | null }>) {
    const { error } = await request
    if (error) throw toError(error)
  }

  subscribe(onChange: (change: EntityChange) => void, onReconnect: () => void): () => void {
    const channel = this.client.channel(`finance-${this.userId}`)
    for (const entity of Object.keys(TABLE_NAMES) as EntityName[]) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table: TABLE_NAMES[entity], filter: `user_id=eq.${this.userId}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const deletedId = (payload.old as { id?: string }).id
            if (deletedId) onChange({ type: 'delete', entity, id: deletedId })
          } else {
            onChange(upsertChangeFromRow(entity, payload.new))
          }
        },
      )
    }
    channel.subscribe((status) => {
      // Nach (Wieder-)Verbindung alles neu laden, damit keine Änderung verpasst wird
      if (status === 'SUBSCRIBED') onReconnect()
    })
    return () => void this.client.removeChannel(channel)
  }

  async deleteAccount(): Promise<void> {
    const { error } = await this.client.rpc('delete_my_account')
    if (error) throw toError(error)
  }
}
