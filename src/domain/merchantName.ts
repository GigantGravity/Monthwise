/** Wörter, die bei Banken und Zahlungsdiensten wechseln oder nichts über den Händler aussagen */
const IGNORED_WORDS = new Set([
  // Rechtsformen
  'gmbh',
  'mbh',
  'ag',
  'se',
  'kg',
  'co',
  'ug',
  'ohg',
  'ek',
  'ltd',
  'inc',
  'llc',
  'plc',
  'corp',
  'sarl',
  's',
  'a',
  'r',
  'l',
  'sca',
  'cie',
  'et',
  // Zusätze aus Kontoauszügen und Zahlungsdiensten
  'purchase',
  'payment',
  'payments',
  'zahlung',
  'kartenzahlung',
  'card',
  'debit',
  'contactless',
  'lastschrift',
  'sagt',
  'danke',
  'filiale',
  'online',
  'www',
  // Länder- und Domain-Endungen
  'eu',
  'europe',
  'de',
  'com',
  'net',
  'org',
  'gb',
  'uk',
  'ch',
  'usa',
  'lu',
])

/**
 * Macht aus einem Empfängernamen einen Vergleichsschlüssel für denselben Händler:
 * "STEAM PURCHASE 4711", "Steam" und "steam.com" werden alle zu "steam".
 * Bleibt nichts übrig, wird der vereinfachte Originaltext genutzt.
 */
export function createMerchantKey(name: string): string {
  const words = name
    .toLowerCase()
    .split(/[^a-zäöüß0-9]+/)
    .filter((word) => word.length > 1 && !/\d/.test(word) && !IGNORED_WORDS.has(word)) // Einzelbuchstaben z. B. aus "S.a.r.l."
  return words.length > 0 ? words.join(' ') : name.toLowerCase().replace(/\s+/g, ' ').trim()
}
