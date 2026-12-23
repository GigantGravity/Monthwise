import { LANGUAGES, type Language } from '../domain/language'

export type LanguagePreference = 'system' | Language

const LANGUAGE_STORAGE_KEY = 'monthwise:language'
const listeners = new Set<() => void>()

const isLanguage = (value: string | null): value is Language => LANGUAGES.some((language) => language === value)

/** Deutsch für deutschsprachige Browser, sonst Englisch */
export const detectLanguage = (browserLanguage: string): Language => (/^de\b/i.test(browserLanguage) ? 'de' : 'en')

function readPreference(): LanguagePreference {
  const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
  return isLanguage(stored) ? stored : 'system'
}

let preference: LanguagePreference | undefined

/** Gilt nur für dieses Gerät, wie die Darstellung */
export function getLanguagePreference(): LanguagePreference {
  preference ??= readPreference()
  return preference
}

export function getLanguage(): Language {
  const current = getLanguagePreference()
  return current === 'system' ? detectLanguage(navigator.language) : current
}

/** Für Screenreader, Silbentrennung und die Übersetzungsfunktion des Browsers */
export function applyDocumentLanguage() {
  document.documentElement.lang = getLanguage()
}

export function setLanguagePreference(newPreference: LanguagePreference) {
  preference = newPreference
  if (newPreference === 'system') window.localStorage.removeItem(LANGUAGE_STORAGE_KEY)
  else window.localStorage.setItem(LANGUAGE_STORAGE_KEY, newPreference)
  applyDocumentLanguage()
  listeners.forEach((listener) => listener())
}

export function subscribeToLanguage(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
