import type { FinanceData } from '../domain/types'
import type { EntityChange } from './entityChange'

/** Server ist nicht erreichbar: Änderungen bleiben in der Warteschlange und werden später erneut gesendet */
export class OfflineError extends Error {
  constructor(cause?: unknown) {
    super('Keine Verbindung zum Server', { cause })
    this.name = 'OfflineError'
  }
}

/** Speicherort der Daten auf dem Server. Der FinanceStore kennt nur diese Schnittstelle, nicht Supabase. */
export interface RemoteRepository {
  fetchAll(): Promise<FinanceData>
  /** Wendet mehrere Änderungen an (in einem Rutsch, damit große Importe schnell sind) */
  applyChanges(changes: EntityChange[]): Promise<void>
  /** Meldet Änderungen von anderen Geräten. `onReconnect` wird nach jedem (Wieder-)Verbinden aufgerufen. */
  subscribe(onChange: (change: EntityChange) => void, onReconnect: () => void): () => void
  deleteAccount(): Promise<void>
}
