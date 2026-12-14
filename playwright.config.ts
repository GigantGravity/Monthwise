import { defineConfig, devices } from '@playwright/test'

const PORT = 4173
/** Zweiter Build mit (vorgetäuschtem) Supabase, damit die Anmeldeseite erscheint */
export const AUTH_PORT = 4174

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
    trace: 'retain-on-failure',
  },
  projects: [
    // Nutzt das installierte Google Chrome (lokal und auf GitHub-Runnern vorhanden), kein Browser-Download nötig
    { name: 'iPhone-Größe', use: { ...devices['iPhone 15'], defaultBrowserType: 'chromium', channel: 'chrome' } },
    { name: 'Desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
  ],
  webServer: [
    {
      command: `npx vite build --mode e2e && npx vite preview --port ${PORT} --strictPort`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: `npx vite build --mode e2e-auth --outDir dist-e2e-auth && npx vite preview --outDir dist-e2e-auth --port ${AUTH_PORT} --strictPort --bypass-lock`,
      url: `http://localhost:${AUTH_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
})
