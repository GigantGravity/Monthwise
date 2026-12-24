type UUID = ReturnType<Crypto['randomUUID']>

/** Zufällige UUID (Version 4) nur mit `getRandomValues`, das es auch ohne https gibt */
export function createRandomUUID(): UUID {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40 // Version 4
  bytes[8] = (bytes[8] & 0x3f) | 0x80 // Variante RFC 9562
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/**
 * Nur für den Entwicklungsserver: Über die WLAN-Adresse (http) fehlt im Browser `crypto.randomUUID`,
 * die App bliebe am Smartphone beim Laden hängen. Veröffentlicht läuft sie über https und braucht das nicht.
 */
export function enableLanTesting() {
  // Laut Typen immer vorhanden, ohne https aber nicht
  const availableCrypto: Partial<Crypto> = crypto
  if (!availableCrypto.randomUUID) crypto.randomUUID = createRandomUUID
}
