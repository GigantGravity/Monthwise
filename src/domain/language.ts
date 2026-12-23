export const LANGUAGES = ['de', 'en'] as const
export type Language = (typeof LANGUAGES)[number]

/** Bestimmt die Schreibweise von Zahlen, Beträgen und Daten */
export const LOCALES: Record<Language, string> = { de: 'de-DE', en: 'en-GB' }
