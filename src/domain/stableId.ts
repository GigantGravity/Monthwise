/**
 * Erzeugt aus einem Text immer dieselbe UUID (SHA-256, als UUID Version 8 formatiert).
 * So legen mehrere Geräte für dasselbe Konto identische IDs an statt doppelter Einträge.
 */
export async function createStableId(seed: string): Promise<string> {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(seed)))
  hash[6] = (hash[6] & 0x0f) | 0x80 // Version 8
  hash[8] = (hash[8] & 0x3f) | 0x80 // Variante RFC 9562
  const hex = Array.from(hash.slice(0, 16), (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`
}
