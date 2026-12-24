import { expect, test, type Page } from '@playwright/test'
import { AUTH_PORT } from '../playwright.config'

// Dieser Build hält Supabase für konfiguriert. Die Antworten des Servers sind hier nachgestellt.
test.use({ baseURL: `http://localhost:${AUTH_PORT}` })

const USER = { id: '00000000-0000-4000-8000-00000000000a', email: 'test@example.com', aud: 'authenticated', role: 'authenticated' }

async function submitSignIn(page: Page) {
  await page.getByLabel('E-Mail').fill(USER.email)
  await page.getByLabel('Passwort', { exact: true }).fill('Sommer2026')
  await page.getByRole('button', { name: 'Anmelden' }).click()
}

const answerSignIn = (page: Page, status: number, code: string) =>
  page.route('**/auth/v1/token**', (route) => route.fulfill({ status, json: { error_code: code, msg: 'Meldung auf Englisch' } }))

test('meldet eine fehlende Verbindung verständlich', async ({ page }) => {
  await page.route('**/auth/v1/**', (route) => route.abort())
  await page.goto('/')
  await submitSignIn(page)
  await expect(page.getByRole('alert')).toHaveText(
    'Der Server ist nicht erreichbar. Prüfe deine Internetverbindung und versuche es noch einmal.',
  )
})

test('meldet zu viele Versuche verständlich', async ({ page }) => {
  await answerSignIn(page, 429, 'over_request_rate_limit')
  await page.goto('/')
  await submitSignIn(page)
  await expect(page.getByRole('alert')).toContainText('Zu viele Versuche in kurzer Zeit.')
})

test('bietet bei unbestätigter Adresse eine neue Bestätigungs-Mail an', async ({ page }) => {
  await answerSignIn(page, 400, 'email_not_confirmed')
  await page.route('**/auth/v1/resend**', (route) => route.fulfill({ json: {} }))
  await page.goto('/')
  await submitSignIn(page)
  await expect(page.getByRole('alert')).toContainText('Bitte bestätige zuerst deine E-Mail-Adresse')
  await page.getByRole('button', { name: 'Bestätigungs-Mail erneut senden' }).click()
  await expect(page.getByRole('heading', { name: 'Schau in dein Postfach' })).toBeVisible()
})

test('erklärt einen abgelaufenen Link, aber nur einmal', async ({ page }) => {
  await page.goto('/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired')
  await expect(page.getByRole('status')).toContainText('Dieser Link ist abgelaufen oder wurde schon benutzt.')
  await page.reload()
  await expect(page.getByLabel('E-Mail')).toBeVisible()
  await expect(page.getByText('Dieser Link ist abgelaufen')).toBeHidden()
})

test('Passwort vergessen: Link per E-Mail anfordern', async ({ page }) => {
  const requests: string[] = []
  await page.route('**/auth/v1/recover**', async (route) => {
    requests.push((route.request().postDataJSON() as { email: string }).email)
    await route.fulfill({ json: {} })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Passwort vergessen?' }).click()
  await page.getByRole('button', { name: 'Link anfordern' }).click()
  await expect(page.getByRole('alert')).toContainText('Bitte gib eine gültige E-Mail-Adresse ein')
  await page.getByLabel('E-Mail').fill(USER.email)
  await page.getByRole('button', { name: 'Link anfordern' }).click()
  await expect(page.getByRole('heading', { name: 'Schau in dein Postfach' })).toBeVisible()
  expect(requests).toEqual([USER.email])
})

test('Link zum Zurücksetzen: neues Passwort festlegen und weiter zur App', async ({ page }) => {
  const savedPasswords: string[] = []
  await page.route('**/rest/v1/**', (route) => route.fulfill({ json: [] }))
  await page.route('**/auth/v1/user**', async (route) => {
    if (route.request().method() === 'PUT') savedPasswords.push((route.request().postDataJSON() as { password: string }).password)
    await route.fulfill({ json: USER })
  })
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const expiresAt = Math.floor(Date.now() / 1000) + 3600
  const accessToken = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: USER.id, exp: expiresAt })}.e2e`
  await page.goto(`/#access_token=${accessToken}&refresh_token=e2e&token_type=bearer&expires_in=3600&expires_at=${expiresAt}&type=recovery`)

  const passwordField = page.getByLabel('Neues Passwort')
  await expect(page.getByText(USER.email)).toBeVisible()
  await passwordField.fill('kurz')
  await page.getByRole('button', { name: 'Passwort speichern' }).click()
  await expect(page.getByRole('alert')).toHaveText('Dein Passwort erfüllt noch nicht alle Anforderungen.')
  expect(savedPasswords).toEqual([])

  await passwordField.fill('Winter2026')
  await page.getByRole('button', { name: 'Passwort speichern' }).click()
  await expect(page.getByRole('heading', { name: 'Passwort geändert' })).toBeVisible()
  expect(savedPasswords).toEqual(['Winter2026'])

  await page.getByRole('button', { name: 'Weiter zur App' }).click()
  await expect(page.getByRole('button', { name: /^(Monat|Monatsübersicht)$/ })).toBeVisible()
  // Nach dem Neuladen geht es normal weiter
  await page.reload()
  await expect(page.getByRole('button', { name: /^(Monat|Monatsübersicht)$/ })).toBeVisible()
})
