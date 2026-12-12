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

export function applyTheme(preference: ThemePreference) {
  const isDark = preference === 'dark' || (preference === 'system' && systemDarkQuery().matches)
  document.documentElement.classList.toggle('dark', isDark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BACKGROUND_COLORS[isDark ? 'dark' : 'light'])
}

/** Gewählte Darstellung; bei "system" wird Änderungen der Systemeinstellung gefolgt */
export function useThemePreference() {
  const [preference, setPreference] = useState(readThemePreference)

  useEffect(() => {
    applyTheme(preference)
    if (preference === 'system') window.localStorage.removeItem(THEME_STORAGE_KEY)
    else window.localStorage.setItem(THEME_STORAGE_KEY, preference)
    if (preference !== 'system') return
    const query = systemDarkQuery()
    const followSystem = () => applyTheme('system')
    query.addEventListener('change', followSystem)
    return () => query.removeEventListener('change', followSystem)
  }, [preference])

  return [preference, setPreference] as const
}
