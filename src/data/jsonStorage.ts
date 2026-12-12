/** Minimale Schnittstelle von localStorage, damit Tests einen Speicher im Arbeitsspeicher nutzen können */
export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export class JsonStorage {
  constructor(private readonly storage: KeyValueStorage) {}

  read<T>(key: string, fallback: T): T {
    try {
      const raw = this.storage.getItem(key)
      return raw === null ? fallback : (JSON.parse(raw) as T)
    } catch {
      return fallback
    }
  }

  write(key: string, value: unknown) {
    this.storage.setItem(key, JSON.stringify(value))
  }

  remove(key: string) {
    this.storage.removeItem(key)
  }
}
