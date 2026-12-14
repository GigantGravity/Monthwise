import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { FinanceData } from '../domain/types'
import { buildCategory, buildSavingsGoal, buildTransaction } from '../testing/factories'
import { applyChange, type EntityChange } from './entityChange'
import { FinanceStore } from './financeStore'
import { OfflineError, type RemoteRepository } from './remoteRepository'

/** Server im Arbeitsspeicher, der sich offline schalten lässt */
class FakeRepository implements RemoteRepository {
  data: FinanceData = { categories: [buildCategory()], transactions: [], savingsGoals: [] }
  isOffline = false
  pushRemoteChange: (change: EntityChange) => void = () => {}

  async fetchAll() {
    this.failIfOffline()
    return structuredClone(this.data)
  }

  uploadedBatchSizes: number[] = []

  async applyChanges(changes: EntityChange[]) {
    this.failIfOffline()
    this.uploadedBatchSizes.push(changes.length)
    this.data = changes.reduce(applyChange, this.data)
  }

  subscribe(onChange: (change: EntityChange) => void) {
    this.pushRemoteChange = onChange
    return () => {}
  }

  async deleteAccount() {
    this.data = { categories: [], transactions: [], savingsGoals: [] }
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

const transactionInput = { kind: 'expense' as const, amount: 12.5, categoryId: null, date: '2026-12-12', note: 'Rewe', savingsGoalId: null }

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
    repository.data = { categories: [], transactions: [], savingsGoals: [] }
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

  it('speichert viele Einträge auf einmal und lädt sie in Paketen hoch', async () => {
    await store.start(repository, 'user-1')
    repository.uploadedBatchSizes = []
    await store.saveTransactions(Array.from({ length: 450 }, () => transactionInput))

    expect(store.getState().transactions).toHaveLength(450)
    expect(repository.data.transactions).toHaveLength(450)
    expect(repository.uploadedBatchSizes).toEqual([200, 200, 50])
  })

  it('legt auf zwei Geräten gleichzeitig die Standardkategorien nur einmal an', async () => {
    repository.data = { categories: [], transactions: [], savingsGoals: [] }
    const secondDevice = new FinanceStore(createMemoryStorage())

    await Promise.all([store.start(repository, 'user-1'), secondDevice.start(repository, 'user-1')])
    await store.synchronize()

    const names = repository.data.categories.map((category) => category.name)
    expect(names).toContain('Wohnen')
    expect(new Set(names).size).toBe(names.length)
    expect(store.getState().categories).toHaveLength(names.length)
  })

  it('führt doppelte Kategorien zusammen, ohne Einträge zu verlieren', async () => {
    const housing = buildCategory({ id: 'a', name: 'Wohnen', sortOrder: 0 })
    const housingCopy = buildCategory({ id: 'b', name: 'Wohnen', sortOrder: 0, monthlyBudget: 900 })
    const rent = buildTransaction({ categoryId: 'b', note: 'Miete' })
    repository.data = { categories: [housing, housingCopy], transactions: [rent], savingsGoals: [] }

    await store.start(repository, 'user-1')

    expect(repository.data.categories).toEqual([expect.objectContaining({ id: 'a', monthlyBudget: 900 })])
    expect(repository.data.transactions).toEqual([expect.objectContaining({ id: rent.id, categoryId: 'a' })])
    expect(store.getState()).toMatchObject({ pendingChangeCount: 0, syncStatus: 'synced' })
  })

  it('übernimmt beim Anmelden die Einträge, die ohne Konto angelegt wurden', async () => {
    await store.start(null)
    const localHousing = store.getState().categories.find((category) => category.name === 'Wohnen')!
    await store.saveTransaction({ ...transactionInput, categoryId: localHousing.id, note: 'Miete' })
    const accountHousing = buildCategory({ name: 'Wohnen', sortOrder: -1 })
    repository.data = { categories: [accountHousing], transactions: [], savingsGoals: [] }

    await store.start(repository, 'user-1')

    expect(repository.data.transactions).toEqual([expect.objectContaining({ note: 'Miete', categoryId: accountHousing.id })])
    expect(repository.data.categories.filter((category) => category.name === 'Wohnen')).toHaveLength(1)
    expect(storage.getItem('monthwise:data:local')).toBeNull()
  })

  it('übernimmt ohne lokale Einträge nichts ins Konto', async () => {
    await store.start(null)
    await store.start(repository, 'user-1')
    expect(repository.data.categories).toHaveLength(1)
  })

  it('löscht mehrere Einträge in einem Schritt', async () => {
    await store.start(repository, 'user-1')
    await store.saveTransactions([transactionInput, transactionInput, transactionInput])
    const [first, second, third] = store.getState().transactions
    repository.uploadedBatchSizes.length = 0

    await store.deleteTransactions([first.id, second.id])

    expect(store.getState().transactions.map((transaction) => transaction.id)).toEqual([third.id])
    expect(repository.data.transactions.map((transaction) => transaction.id)).toEqual([third.id])
    expect(repository.uploadedBatchSizes).toEqual([2])
  })

  it('verwirft bei einer Ablehnung durch den Server nur die fehlerhafte Änderung', async () => {
    await store.start(repository, 'user-1')
    const originalApplyChanges = repository.applyChanges.bind(repository)
    repository.applyChanges = async (changes) => {
      if (changes.some((change) => change.type === 'upsert' && change.entity === 'transactions' && change.record.amount < 0)) {
        throw new Error('amount must be positive')
      }
      return originalApplyChanges(changes)
    }
    await store.saveTransactions([transactionInput, { ...transactionInput, amount: -1 }, transactionInput])

    expect(repository.data.transactions).toHaveLength(2)
    expect(store.getState()).toMatchObject({ pendingChangeCount: 0, lastError: 'amount must be positive' })
  })

  it('speichert Sparziele und lädt sie hoch', async () => {
    await store.start(repository, 'user-1')
    await store.saveSavingsGoal({ name: 'Urlaub', icon: '🏖️', targetAmount: 1500, savedAmount: 200 })
    const [savingsGoal] = store.getState().savingsGoals
    await store.saveSavingsGoal({ ...savingsGoal, savedAmount: 250 })

    expect(repository.data.savingsGoals).toEqual([expect.objectContaining({ id: savingsGoal.id, savedAmount: 250 })])

    await store.deleteSavingsGoal(savingsGoal.id)
    expect(repository.data.savingsGoals).toEqual([])
  })

  it('bucht Beträge für ein Sparziel als Einträge und legt die Kategorie nur einmal an', async () => {
    await store.start(repository, 'user-1')
    await store.saveSavingsGoal({ name: 'Urlaub', icon: '🏖️', targetAmount: 1500, savedAmount: 0 })
    const [savingsGoal] = store.getState().savingsGoals

    await store.bookSavingsAmount(savingsGoal, 50, 'deposit', '2026-12-12')
    await store.bookSavingsAmount(savingsGoal, 30, 'deposit', '2026-12-13')
    await store.bookSavingsAmount(savingsGoal, 20, 'withdrawal', '2026-12-14')

    const bookings = repository.data.transactions.map(({ kind, amount, note, savingsGoalId }) => ({ kind, amount, note, savingsGoalId }))
    expect(bookings).toEqual([
      { kind: 'expense', amount: 50, note: 'Sparziel: Urlaub', savingsGoalId: savingsGoal.id },
      { kind: 'expense', amount: 30, note: 'Sparziel: Urlaub', savingsGoalId: savingsGoal.id },
      { kind: 'income', amount: 20, note: 'Sparziel: Urlaub', savingsGoalId: savingsGoal.id },
    ])
    const savingCategories = repository.data.categories.filter((category) => category.icon === 'piggy-bank')
    expect(savingCategories.map(({ name, kind }) => ({ name, kind }))).toEqual([
      { name: 'Sparen', kind: 'expense' },
      { name: 'Aus Ersparnissen', kind: 'income' },
    ])
  })

  it('liest gespeicherte Daten älterer Versionen ohne Sparziele', async () => {
    storage.setItem('monthwise:data:local', JSON.stringify({ categories: [buildCategory()], transactions: [] }))
    await store.start(null)
    expect(store.getState().savingsGoals).toEqual([])
  })

  it('übernimmt beim Anmelden die Sparziele, die ohne Konto angelegt wurden', async () => {
    await store.start(null)
    await store.saveSavingsGoal({ name: 'Urlaub', icon: '🏖️', targetAmount: 1500, savedAmount: 300 })

    await store.start(repository, 'user-1')

    expect(repository.data.savingsGoals).toEqual([expect.objectContaining({ name: 'Urlaub', savedAmount: 300 })])
  })

  it('übernimmt Sparziele von anderen Geräten', async () => {
    await store.start(repository, 'user-1')
    const fromOtherDevice = buildSavingsGoal({ updatedAt: '2026-12-12T12:00:00Z' })
    repository.pushRemoteChange({ type: 'upsert', entity: 'savingsGoals', record: fromOtherDevice })
    expect(store.getState().savingsGoals).toEqual([fromOtherDevice])
  })

  it('entfernt beim Abmelden alle Daten vom Gerät', async () => {
    await store.start(repository, 'user-1')
    await store.saveTransaction(transactionInput)
    store.clearLocalData()

    expect(storage.getItem('monthwise:data:user-1')).toBeNull()
    expect(store.getState().transactions).toEqual([])
  })

  it('löscht beim Löschen des Kontos die Server- und Gerätedaten', async () => {
    await store.start(repository, 'user-1')
    await store.deleteAccount()

    expect(repository.data.categories).toEqual([])
    expect(storage.getItem('monthwise:data:user-1')).toBeNull()
  })
})
