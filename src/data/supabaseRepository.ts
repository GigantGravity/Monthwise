import type { SupabaseClient } from '@supabase/supabase-js'
import type { EntityName, FinanceData } from '../domain/types'
import type { EntityChange } from './entityChange'
import { OfflineError, type RemoteRepository } from './remoteRepository'
import {
  TABLE_NAMES,
  categoryFromRow,
  categoryToRow,
  transactionFromRow,
  transactionToRow,
  type CategoryRow,
  type TransactionRow,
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
    const [categoryResult, transactionResult] = await Promise.all([
      this.client.from(TABLE_NAMES.categories).select('*').order('sort'),
      this.client.from(TABLE_NAMES.transactions).select('*').order('date', { ascending: false }),
    ])
    if (categoryResult.error) throw toError(categoryResult.error)
    if (transactionResult.error) throw toError(transactionResult.error)
    return {
      categories: (categoryResult.data as CategoryRow[]).map(categoryFromRow),
      transactions: (transactionResult.data as TransactionRow[]).map(transactionFromRow),
    }
  }

  async applyChange(change: EntityChange): Promise<void> {
    const table = this.client.from(TABLE_NAMES[change.entity])
    let result
    if (change.type === 'delete') result = await table.delete().eq('id', change.id)
    else if (change.entity === 'categories') result = await table.upsert(categoryToRow(change.record))
    else result = await table.upsert(transactionToRow(change.record))
    if (result.error) throw toError(result.error)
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
          } else if (entity === 'categories') {
            onChange({ type: 'upsert', entity, record: categoryFromRow(payload.new as CategoryRow) })
          } else {
            onChange({ type: 'upsert', entity, record: transactionFromRow(payload.new as TransactionRow) })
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
