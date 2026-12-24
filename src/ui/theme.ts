import { useEffect, useState } from 'react'

export type ThemePreference = 'system' | 'light' | 'dark'

/** Gleicher Schlüssel und gleiche Farben wie im Skript in index.html (verhindert Aufblitzen beim Start) */
const THEME_STORAGE_KEY = 'monthwise:theme'
const BACKGROUND_COLORS = { light: '#f1f5f9', dark: '#0b0f17' }
const systemDarkQuery = () => window.matchMedia('(prefers-color-scheme: dark)')

export function readThemePreference(): ThemePreference {
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
  return stored === 'light' || stored === 'dark' ? stored : 'system'
}

function applyTheme(preference: ThemePreference) {
  const isDark = preference === 'dark' || (preference === 'system' && systemDarkQuery().matches)
  document.documentElement.classList.toggle('dark', isDark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BACKGROUND_COLORS[isDark ? 'dark' : 'light'])
}

/** Bei "system" auch dann mitwechseln, wenn das Gerät umschaltet, während die App offen ist (z. B. abends automatisch) */
export function followSystemTheme() {
  systemDarkQuery().addEventListener('change', () => applyTheme(readThemePreference()))
}

/** Gewählte Darstellung, wird auf dem Gerät gespeichert */
export function useThemePreference() {
  const [preference, setPreference] = useState(readThemePreference)

  useEffect(() => {
    applyTheme(preference)
    if (preference === 'system') window.localStorage.removeItem(THEME_STORAGE_KEY)
    else window.localStorage.setItem(THEME_STORAGE_KEY, preference)
  }, [preference])

  return [preference, setPreference] as const
}
