import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FinanceData } from '../domain/types'
import { buildCategory, buildTransaction } from '../testing/factories'
import { applyChange, type EntityChange } from './entityChange'
import { FinanceStore } from './financeStore'
import { OfflineError, type RemoteRepository } from './remoteRepository'

/** Server im Arbeitsspeicher, der sich offline schalten lässt */
class FakeRepository implements RemoteRepository {
  data: FinanceData = { categories: [buildCategory()], transactions: [] }
  isOffline = false
  pushRemoteChange: (change: EntityChange) => void = () => {}

  async fetchAll() {
    this.failIfOffline()
    return structuredClone(this.data)
  }

  async applyChange(change: EntityChange) {
    this.failIfOffline()
    this.data = applyChange(this.data, change)
  }

  subscribe(onChange: (change: EntityChange) => void) {
    this.pushRemoteChange = onChange
    return () => {}
  }

  async deleteAccount() {
    this.data = { categories: [], transactions: [] }
  }

  private failIfOffline() {
    if (this.isOffline) throw new OfflineError()
  }
}

const createMemoryStorage = () => {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  }
}

const transactionInput = { kind: 'expense' as const, amount: 12.5, categoryId: null, date: '2026-12-12', note: 'Rewe' }

describe('FinanceStore', () => {
  let repository: FakeRepository
  let storage: ReturnType<typeof createMemoryStorage>
  let store: FinanceStore

  beforeEach(() => {
    vi.useFakeTimers()
    repository = new FakeRepository()
    storage = createMemoryStorage()
    store = new FinanceStore(storage)
  })

  afterEach(() => {
    store.stop()
    vi.useRealTimers()
  })

  it('legt ohne Server Standard-Kategorien an und speichert lokal', async () => {
    await store.start(null)
    await store.saveTransaction(transactionInput)

    expect(store.getState().syncStatus).toBe('localOnly')
    expect(store.getState().categories.length).toBeGreaterThan(5)

    const reloadedStore = new FinanceStore(storage)
    await reloadedStore.start(null)
    expect(reloadedStore.getState().transactions).toHaveLength(1)
  })

  it('lädt die Daten vom Server und lädt Änderungen hoch', async () => {
    await store.start(repository, 'user-1')
    await store.saveTransaction(transactionInput)

    expect(store.getState().syncStatus).toBe('synced')
    expect(repository.data.transactions).toEqual(store.getState().transactions)
  })

  it('legt beim ersten Login Standard-Kategorien auf dem Server an', async () => {
    repository.data = { categories: [], transactions: [] }
    await store.start(repository, 'user-1')
    expect(repository.data.categories.length).toBeGreaterThan(5)
  })

  it('merkt sich Änderungen offline und lädt sie später hoch', async () => {
    await store.start(repository, 'user-1')
    repository.isOffline = true
    await store.saveTransaction(transactionInput)

    expect(store.getState()).toMatchObject({ syncStatus: 'offline', pendingChangeCount: 1 })
    expect(store.getState().transactions).toHaveLength(1)
    expect(repository.data.transactions).toHaveLength(0)

    repository.isOffline = false
    await store.synchronize()

    expect(store.getState()).toMatchObject({ syncStatus: 'synced', pendingChangeCount: 0 })
    expect(repository.data.transactions).toHaveLength(1)
  })

  it('übernimmt Änderungen von anderen Geräten, aber keine veralteten', async () => {
    await store.start(repository, 'user-1')
    const fromOtherDevice = buildTransaction({ updatedAt: '2026-12-12T12:00:00Z' })

    repository.pushRemoteChange({ type: 'upsert', entity: 'transactions', record: fromOtherDevice })
    repository.pushRemoteChange({
      type: 'upsert',
      entity: 'transactions',
      record: { ...fromOtherDevice, amount: 1, updatedAt: '2026-12-12T11:00:00Z' },
    })

    expect(store.getState().transactions).toEqual([fromOtherDevice])
  })

  it('entfernt beim Abmelden alle Daten vom Gerät', async () => {
    await store.start(repository, 'user-1')
    await store.saveTransaction(transactionInput)
    store.clearLocalData()

    expect(storage.getItem('finanzblick:data:user-1')).toBeNull()
    expect(store.getState().transactions).toEqual([])
  })

  it('löscht beim Löschen des Kontos die Server- und Gerätedaten', async () => {
    await store.start(repository, 'user-1')
    await store.deleteAccount()

    expect(repository.data.categories).toEqual([])
    expect(storage.getItem('finanzblick:data:user-1')).toBeNull()
  })
})
