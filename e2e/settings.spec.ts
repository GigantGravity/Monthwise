import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { AUTH_PORT } from '../playwright.config'
import { addEntry, entryList, monthExpenseTotal, openApp } from './helpers'

const openSettings = (page: Page) => page.getByRole('button', { name: /^(Mehr|Einstellungen)$/ }).click()
const openMonth = (page: Page) => page.getByRole('button', { name: /^(Monat|Monatsübersicht)$/ }).click()

async function deleteDeviceData(page: Page, word: string) {
  await page.getByRole('button', { name: 'Alle Daten auf diesem Gerät löschen' }).click()
  const dialog = page.getByRole('dialog', { name: 'Alle Daten auf diesem Gerät löschen' })
  await dialog.getByLabel('Tippe LÖSCHEN zur Bestätigung').fill(word)
  await dialog.getByRole('button', { name: 'Löschen' }).click()
  return dialog
}

test('Sicherung speichern, Daten löschen und wiederherstellen', async ({ page }) => {
  await openApp(page)
  await openSettings(page)
  await expect(page.getByRole('button', { name: /Einträge als Tabelle speichern/ })).toBeDisabled()
  await openMonth(page)
  await addEntry(page, { amount: '12,50', category: 'Lebensmittel', note: 'Markt' })
  await openSettings(page)
  await expect(page.getByText('1 Eintrag', { exact: true })).toBeVisible()

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /Sicherung speichern/ }).click()])
  const backup = await readFile(await download.path())

  // Ein falsches Wort löscht nichts und sagt, woran es liegt
  const deletion = await deleteDeviceData(page, 'ja')
  await expect(deletion.getByRole('alert')).toHaveText('Bitte genau LÖSCHEN eintippen.')
  await deletion.getByRole('button', { name: 'Abbrechen' }).click()
  await expect(page.getByText('1 Eintrag', { exact: true })).toBeVisible()
  await expect(await deleteDeviceData(page, 'löschen')).toBeHidden()
  await expect(page.getByText('Noch keine Einträge')).toBeVisible()

  await page.getByRole('button', { name: /Sicherung wiederherstellen/ }).click()
  const restore = page.getByRole('dialog', { name: 'Sicherung wiederherstellen' })
  const file = restore.getByLabel('Sicherungsdatei')
  await file.setInputFiles({ name: 'falsch.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') })
  await expect(restore.getByRole('alert')).toContainText('Es wurde nichts geändert.')
  await file.setInputFiles({ name: 'monthwise.json', mimeType: 'application/json', buffer: backup })
  await expect(restore).toContainText('1 neu von 1')
  await restore.getByRole('button', { name: 'Hinzufügen' }).click()
  await expect(restore.getByRole('status')).toContainText('Fertig')
  await restore.getByRole('button', { name: 'Fertig' }).click()

  await openMonth(page)
  await expect(monthExpenseTotal(page)).toHaveText('12,50 €')
  await expect(entryList(page).getByText('Lebensmittel')).toBeVisible()
  await page.reload()
  await expect(monthExpenseTotal(page)).toHaveText('12,50 €')
})

test.describe('mit Konto, aber ohne Verbindung', () => {
  test.use({ baseURL: `http://localhost:${AUTH_PORT}` })

  /** Erfundene Anmeldung, der Server ist nicht erreichbar */
  async function openSettingsSignedIn(page: Page) {
    const user = { id: '00000000-0000-4000-8000-00000000000a', email: 'test@example.com', aud: 'authenticated' }
    const expiresAt = Math.floor(Date.now() / 1000) + 36_000
    const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
    const session = {
      access_token: `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: user.id, exp: expiresAt })}.e2e`,
      refresh_token: 'e2e',
      token_type: 'bearer',
      expires_in: 36_000,
      expires_at: expiresAt,
      user,
    }
    const cachedData = { categories: [], transactions: [], savingsGoals: [], userSettings: [] }
    await page.route('http://127.0.0.1:54321/**', (route) => route.abort())
    await page.goto('/')
    await page.evaluate(
      ([sessionText, dataKey, dataText]) => {
        localStorage.setItem('sb-127-auth-token', sessionText)
        localStorage.setItem(dataKey, dataText)
      },
      [JSON.stringify(session), `monthwise:data:${user.id}`, JSON.stringify(cachedData)],
    )
    await page.reload()
    await openSettings(page)
    await expect(page.getByText('test@example.com')).toBeVisible()
  }

  test('Abmelden klappt auch offline und entfernt die Daten vom Gerät', async ({ page }) => {
    await openSettingsSignedIn(page)
    await page.getByRole('button', { name: 'Auf diesem Gerät abmelden' }).click()
    await expect(page.getByRole('radio', { name: 'Registrieren' })).toBeVisible()
    const keys = await page.evaluate(() => Object.keys(localStorage))
    // Ein leerer Bestand für die Nutzung ohne Konto (monthwise:data:local) darf da sein
    expect(keys.filter((key) => key.startsWith('sb-') || key.includes('00000000-0000-4000-8000-00000000000a'))).toEqual([])
  })

  test('Konto löschen meldet verständlich, wenn der Server nicht erreichbar ist', async ({ page }) => {
    await openSettingsSignedIn(page)
    await page.getByRole('button', { name: 'Konto und alle Daten löschen' }).click()
    const dialog = page.getByRole('dialog', { name: 'Konto und alle Daten löschen' })
    await dialog.getByLabel('Tippe LÖSCHEN zur Bestätigung').fill('LÖSCHEN')
    await dialog.getByRole('button', { name: 'Löschen' }).click()
    await expect(dialog.getByRole('alert')).toHaveText('Löschen fehlgeschlagen: Keine Verbindung zum Server.')
  })
})
