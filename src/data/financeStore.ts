import { findDuplicateCategories } from '../domain/categoryDuplicates'
import { createDefaultCategories, DEFAULT_CATEGORY_NAMES } from '../domain/defaultCategories'
import {
  createSavingsBookingNote,
  findCategoryByName,
  SAVINGS_CATEGORY_TEMPLATES,
  type SavingsBookingDirection,
} from '../domain/savingsGoals'
import { createStableId } from '../domain/stableId'
import type { Category, FinanceData, SavingsGoal, Transaction } from '../domain/types'
import { applyChange, enqueueChange, isOutdated, type EntityChange } from './entityChange'
import { JsonStorage, type KeyValueStorage } from './jsonStorage'
import { OfflineError, type RemoteRepository } from './remoteRepository'

export type SyncStatus = 'localOnly' | 'syncing' | 'synced' | 'offline' | 'error'

export interface FinanceState extends FinanceData {
  isLoaded: boolean
  syncStatus: SyncStatus
  pendingChangeCount: number
  lastError: string | null
}

export type TransactionInput = Omit<Transaction, 'id' | 'updatedAt'> & { id?: string }
export type CategoryInput = Omit<Category, 'id' | 'updatedAt' | 'sortOrder'> & { id?: string; sortOrder?: number }
export type SavingsGoalInput = Omit<SavingsGoal, 'id' | 'updatedAt'> & { id?: string }

const EMPTY_DATA: FinanceData = { categories: [], transactions: [], savingsGoals: [] }
/** Datenbestand ohne Konto (nur auf diesem Gerät) */
export const LOCAL_CACHE_ID = 'local'
const createDataKey = (cacheId: string) => `monthwise:data:${cacheId}`
const RETRY_DELAY_MS = 15_000
const UPLOAD_BATCH_SIZE = 200

const getErrorMessage = (error: unknown) => (error instanceof Error ? error.message : String(error))

/**
 * Hält die Finanzdaten im Arbeitsspeicher und im Browser-Cache (offline-fähig) und
 * gleicht sie mit dem Server ab, falls ein RemoteRepository gesetzt ist.
 * Änderungen werden sofort lokal angezeigt und über eine Warteschlange hochgeladen.
 */
export class FinanceStore {
  private state: FinanceState = { ...EMPTY_DATA, isLoaded: false, syncStatus: 'localOnly', pendingChangeCount: 0, lastError: null }
  private readonly listeners = new Set<() => void>()
  private readonly storage: JsonStorage
  private repository: RemoteRepository | null = null
  private cacheId = LOCAL_CACHE_ID
  private pendingChanges: EntityChange[] = []
  private isUploading = false
  private retryTimer: ReturnType<typeof setTimeout> | undefined
  private unsubscribeRemote: (() => void) | undefined

  constructor(storage: KeyValueStorage) {
    this.storage = new JsonStorage(storage)
  }

  // ---- Lesen (für React: useSyncExternalStore) ----

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getState = () => this.state

  // ---- Lebenszyklus ----

  /** Startet mit dem Datenbestand von `cacheId` (z. B. Nutzer-ID). Ohne Repository bleibt alles lokal. */
  async start(repository: RemoteRepository | null, cacheId = LOCAL_CACHE_ID) {
    this.stop()
    this.repository = repository
    this.cacheId = cacheId
    this.pendingChanges = this.storage.read<EntityChange[]>(this.pendingChangesKey, [])
    const cachedData = this.readCachedData(this.dataKey)

    this.setState({
      ...(cachedData ?? EMPTY_DATA),
      isLoaded: cachedData !== null,
      syncStatus: repository ? 'syncing' : 'localOnly',
      pendingChangeCount: this.pendingChanges.length,
      lastError: null,
    })

    if (!repository) {
      if (!cachedData) this.replaceLocalData({ ...EMPTY_DATA, categories: createDefaultCategories() })
      this.setState({ isLoaded: true })
      return
    }

    this.adoptDataWithoutAccount()
    this.unsubscribeRemote = repository.subscribe(this.receiveRemoteChange, this.synchronize)
    await this.synchronize()
  }

  stop() {
    this.unsubscribeRemote?.()
    this.unsubscribeRemote = undefined
    this.repository = null
    clearTimeout(this.retryTimer)
  }

  /** Entfernt alle lokal gespeicherten Daten dieses Nutzers vom Gerät (z. B. beim Abmelden) */
  clearLocalData() {
    this.stop()
    this.storage.remove(this.dataKey)
    this.storage.remove(this.pendingChangesKey)
    this.pendingChanges = []
    this.setState({ ...EMPTY_DATA, isLoaded: false, pendingChangeCount: 0 })
  }

  /** Lädt ausstehende Änderungen hoch und holt danach den aktuellen Stand vom Server */
  synchronize = async () => {
    const repository = this.repository
    if (!repository) return
    clearTimeout(this.retryTimer)
    this.setState({ syncStatus: 'syncing', lastError: null })
    try {
      await this.uploadPendingChanges()
      const serverData = await repository.fetchAll()
      if (this.repository !== repository) return // inzwischen abgemeldet
      this.applyServerData(serverData)
      if (serverData.categories.length === 0) await this.seedDefaultCategories()
      this.mergeDuplicateCategories()
      await this.uploadPendingChanges()
      this.setState({ isLoaded: true })
      this.reportUploadResult()
    } catch (error) {
      this.handleSyncError(error)
    }
  }

  // ---- Schreiben ----

  saveTransaction(input: TransactionInput) {
    const record: Transaction = { ...input, id: input.id ?? crypto.randomUUID(), updatedAt: new Date().toISOString() }
    return this.commitChange({ type: 'upsert', entity: 'transactions', record })
  }

  /** Speichert viele Einträge auf einmal (z. B. CSV-Import) */
  saveTransactions(inputs: Array<Omit<TransactionInput, 'id'>>) {
    const now = new Date().toISOString()
    return this.commitChanges(
      inputs.map((input) => ({ type: 'upsert', entity: 'transactions', record: { ...input, id: crypto.randomUUID(), updatedAt: now } })),
    )
  }

  deleteTransaction(id: string) {
    return this.commitChange({ type: 'delete', entity: 'transactions', id })
  }

  /** Löscht mehrere Einträge in einem Schritt */
  deleteTransactions(ids: string[]) {
    return this.commitChanges(ids.map((id) => ({ type: 'delete', entity: 'transactions', id })))
  }

  saveCategory(input: CategoryInput) {
    const sortOrder = input.sortOrder ?? this.getNextCategorySortOrder()
    const record: Category = { ...input, sortOrder, id: input.id ?? crypto.randomUUID(), updatedAt: new Date().toISOString() }
    return this.commitChange({ type: 'upsert', entity: 'categories', record })
  }

  deleteCategory(id: string) {
    return this.commitChange({ type: 'delete', entity: 'categories', id })
  }

  saveSavingsGoal(input: SavingsGoalInput) {
    const record: SavingsGoal = { ...input, id: input.id ?? crypto.randomUUID(), updatedAt: new Date().toISOString() }
    return this.commitChange({ type: 'upsert', entity: 'savingsGoals', record })
  }

  deleteSavingsGoal(id: string) {
    return this.commitChange({ type: 'delete', entity: 'savingsGoals', id })
  }

  /**
   * Bucht einen Betrag für ein Sparziel als Eintrag, damit er in der Monatsübersicht erscheint.
   * Die Kategorie „Sparen“ bzw. „Aus Ersparnissen“ wird bei Bedarf angelegt.
   */
  async bookSavingsAmount(savingsGoal: SavingsGoal, amount: number, direction: SavingsBookingDirection, date: string) {
    const template = SAVINGS_CATEGORY_TEMPLATES[direction]
    const existingCategory = findCategoryByName(this.state.categories, template)
    const category: Category = existingCategory ?? {
      ...template,
      // Stabile ID: legen zwei Geräte die Kategorie gleichzeitig an, entsteht sie nur einmal
      id: await createStableId(`${this.cacheId}:savings-category:${template.name}`),
      monthlyBudget: null,
      sortOrder: this.getNextCategorySortOrder(),
      updatedAt: new Date().toISOString(),
    }
    const transaction: Transaction = {
      id: crypto.randomUUID(),
      kind: template.kind,
      amount,
      categoryId: category.id,
      date,
      note: createSavingsBookingNote(savingsGoal),
      savingsGoalId: savingsGoal.id,
      updatedAt: new Date().toISOString(),
    }
    return this.commitChanges([
      ...(existingCategory ? [] : [{ type: 'upsert', entity: 'categories', record: category } satisfies EntityChange]),
      { type: 'upsert', entity: 'transactions', record: transaction },
    ])
  }

  async deleteAccount() {
    if (!this.repository) throw new Error('Kein Konto verbunden')
    await this.repository.deleteAccount()
    this.clearLocalData()
  }

  // ---- intern ----

  private get dataKey() {
    return createDataKey(this.cacheId)
  }

  /** Ältere App-Versionen haben noch nicht alle Datenarten gespeichert, fehlende sind leer */
  private readCachedData(key: string): FinanceData | null {
    const cachedData = this.storage.read<Partial<FinanceData> | null>(key, null)
    return cachedData && { ...EMPTY_DATA, ...cachedData }
  }

  private get currentData(): FinanceData {
    const { categories, transactions, savingsGoals } = this.state
    return { categories, transactions, savingsGoals }
  }

  private get pendingChangesKey() {
    return `monthwise:pending:${this.cacheId}`
  }

  private setState(patch: Partial<FinanceState>) {
    this.state = { ...this.state, ...patch }
    this.listeners.forEach((listener) => listener())
  }

  private applyServerData(serverData: FinanceData) {
    // Noch nicht hochgeladene lokale Änderungen bleiben sichtbar
    this.replaceLocalData(this.pendingChanges.reduce(applyChange, serverData))
  }

  private applyLocally(change: EntityChange) {
    this.replaceLocalData(applyChange(this.currentData, change))
  }

  private replaceLocalData(data: FinanceData) {
    this.setState(data)
    this.storage.write(this.dataKey, data)
  }

  private receiveRemoteChange = (change: EntityChange) => {
    if (!isOutdated(change, this.currentData)) this.applyLocally(change)
  }

  private commitChange(change: EntityChange) {
    return this.commitChanges([change])
  }

  private async commitChanges(changes: EntityChange[]) {
    if (!this.repository) return this.applyLocalChanges(changes)
    this.queueLocalChanges(changes)
    await this.uploadAndReport()
  }

  private applyLocalChanges(changes: EntityChange[]) {
    this.replaceLocalData(changes.reduce(applyChange, this.currentData))
  }

  private async uploadAndReport() {
    this.setState({ lastError: null })
    try {
      await this.uploadPendingChanges()
      this.reportUploadResult()
    } catch (error) {
      this.handleSyncError(error)
    }
  }

  /** Abgelehnte Änderungen (lastError) bleiben als Sync-Fehler sichtbar */
  private reportUploadResult() {
    this.setState({ syncStatus: this.state.lastError ? 'error' : 'synced' })
  }

  private queueChange(change: EntityChange) {
    this.pendingChanges = enqueueChange(this.pendingChanges, change)
    this.persistPendingChanges()
  }

  private persistPendingChanges() {
    this.storage.write(this.pendingChangesKey, this.pendingChanges)
    this.setState({ pendingChangeCount: this.pendingChanges.length })
  }

  /**
   * Wer die App erst ohne Konto genutzt hat und sich dann anmeldet, behält seine Einträge und Sparziele:
   * Sie werden ins Konto übernommen und danach vom lokalen Speicher entfernt.
   * Gleichnamige Kategorien führt der anschließende Sync zusammen.
   */
  private adoptDataWithoutAccount() {
    const localDataKey = createDataKey(LOCAL_CACHE_ID)
    const localData = this.readCachedData(localDataKey)
    if (!localData) return
    this.storage.remove(localDataKey)
    if (localData.transactions.length === 0 && localData.savingsGoals.length === 0) return
    const now = new Date().toISOString()
    this.queueLocalChanges([
      ...localData.categories.map((category): EntityChange => ({
        type: 'upsert',
        entity: 'categories',
        record: { ...category, updatedAt: now },
      })),
      ...localData.transactions.map((transaction): EntityChange => ({
        type: 'upsert',
        entity: 'transactions',
        record: { ...transaction, updatedAt: now },
      })),
      ...localData.savingsGoals.map((savingsGoal): EntityChange => ({
        type: 'upsert',
        entity: 'savingsGoals',
        record: { ...savingsGoal, updatedAt: now },
      })),
    ])
  }

  /** Stabile IDs pro Konto: Melden sich zwei Geräte gleichzeitig zum ersten Mal an, entstehen keine Duplikate */
  private async seedDefaultCategories() {
    const ids = await Promise.all(DEFAULT_CATEGORY_NAMES.map((name) => createStableId(`${this.cacheId}:default-category:${name}`)))
    this.queueLocalChanges(createDefaultCategories(ids).map((record) => ({ type: 'upsert', entity: 'categories', record })))
  }

  /** Führt doppelte Kategorien zusammen: Einträge wandern zur verbleibenden Kategorie, danach wird das Duplikat gelöscht */
  private mergeDuplicateCategories() {
    const keptIdByDuplicateId = findDuplicateCategories(this.state.categories)
    if (keptIdByDuplicateId.size === 0) return
    const now = new Date().toISOString()
    const movedTransactions: EntityChange[] = this.state.transactions
      .filter((transaction) => transaction.categoryId && keptIdByDuplicateId.has(transaction.categoryId))
      .map((transaction) => ({
        type: 'upsert',
        entity: 'transactions',
        record: { ...transaction, categoryId: keptIdByDuplicateId.get(transaction.categoryId!)!, updatedAt: now },
      }))
    const keptCategoriesWithBudget: EntityChange[] = this.adoptBudgetsFromDuplicates(keptIdByDuplicateId, now)
    const deletedDuplicates: EntityChange[] = [...keptIdByDuplicateId.keys()].map((id) => ({ type: 'delete', entity: 'categories', id }))
    this.queueLocalChanges([...movedTransactions, ...keptCategoriesWithBudget, ...deletedDuplicates])
  }

  /** Hat nur das Duplikat ein Budget, übernimmt die verbleibende Kategorie es */
  private adoptBudgetsFromDuplicates(keptIdByDuplicateId: Map<string, string>, now: string): EntityChange[] {
    const categoriesById = new Map(this.state.categories.map((category) => [category.id, category]))
    const budgetByKeptId = new Map<string, number>()
    for (const [duplicateId, keptId] of keptIdByDuplicateId) {
      const duplicateBudget = categoriesById.get(duplicateId)?.monthlyBudget
      if (duplicateBudget != null && categoriesById.get(keptId)?.monthlyBudget == null) budgetByKeptId.set(keptId, duplicateBudget)
    }
    return [...budgetByKeptId].map(([keptId, monthlyBudget]) => ({
      type: 'upsert',
      entity: 'categories',
      record: { ...categoriesById.get(keptId)!, monthlyBudget, updatedAt: now },
    }))
  }

  /** Lokal anwenden und zum Hochladen vormerken (das Hochladen übernimmt der laufende Sync) */
  private queueLocalChanges(changes: EntityChange[]) {
    this.applyLocalChanges(changes)
    changes.forEach((change) => this.queueChange(change))
  }

  private async uploadPendingChanges() {
    if (!this.repository || this.isUploading) return
    this.isUploading = true
    try {
      while (this.pendingChanges.length > 0) {
        const batch = this.pendingChanges.slice(0, UPLOAD_BATCH_SIZE)
        await this.uploadBatch(batch)
        this.pendingChanges = this.pendingChanges.slice(batch.length)
        this.persistPendingChanges()
      }
    } finally {
      this.isUploading = false
    }
  }

  /** Lädt ein Paket hoch. Lehnt der Server es ab, wird einzeln wiederholt, damit nur die fehlerhafte Änderung verworfen wird. */
  private async uploadBatch(batch: EntityChange[]) {
    const repository = this.repository!
    try {
      await repository.applyChanges(batch)
    } catch (error) {
      if (error instanceof OfflineError || batch.length === 1) return this.handleRejectedChange(error)
      for (const change of batch) {
        try {
          await repository.applyChanges([change])
        } catch (singleError) {
          this.handleRejectedChange(singleError)
        }
      }
    }
  }

  private handleRejectedChange(error: unknown) {
    if (error instanceof OfflineError) throw error
    // Vom Server abgelehnt (z. B. ungültige Daten): verwerfen, damit die Warteschlange nicht blockiert
    this.setState({ lastError: getErrorMessage(error) })
  }

  private handleSyncError(error: unknown) {
    const isOffline = error instanceof OfflineError
    this.setState({ isLoaded: true, syncStatus: isOffline ? 'offline' : 'error', lastError: getErrorMessage(error) })
    clearTimeout(this.retryTimer)
    this.retryTimer = setTimeout(this.synchronize, RETRY_DELAY_MS)
  }

  private getNextCategorySortOrder() {
    return Math.max(-1, ...this.state.categories.map((category) => category.sortOrder)) + 1
  }
}
