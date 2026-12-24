import { expect, test, type Page } from '@playwright/test'
import { AUTH_PORT } from '../playwright.config'

// Dieser Build hält Supabase für konfiguriert, deshalb erscheint die Anmeldeseite. Echte Anfragen gehen nirgendwohin.
test.use({ baseURL: `http://localhost:${AUTH_PORT}` })

async function openSignUp(page: Page) {
  await page.goto('/')
  await page.getByRole('radio', { name: 'Registrieren' }).click()
  await page.getByLabel('E-Mail').fill('test@example.com')
}

function catchSignUpRequests(page: Page) {
  const requests: string[] = []
  void page.route('**/auth/v1/signup**', async (route) => {
    requests.push(route.request().url())
    await route.fulfill({ json: { id: 'e2e-nutzer', email: 'test@example.com', aud: 'authenticated', role: 'authenticated' } })
  })
  return requests
}

const requirement = (page: Page, label: string) => page.getByRole('list', { name: 'Passwort-Anforderungen' }).getByText(label)

test('zeigt beim Registrieren live, welche Passwort-Anforderungen erfüllt sind', async ({ page }) => {
  await openSignUp(page)
  await page.getByLabel('Passwort', { exact: true }).fill('sommer')

  await expect(requirement(page, 'Ein Kleinbuchstabe (a–z)')).toContainText('(erfüllt)')
  await expect(requirement(page, 'Eine Zahl (0–9)')).toContainText('(fehlt noch)')

  await page.getByLabel('Passwort', { exact: true }).fill('Sommer2026')
  for (const label of ['Mindestens 8 Zeichen', 'Ein Großbuchstabe (A–Z)', 'Eine Zahl (0–9)']) {
    await expect(requirement(page, label)).toContainText('(erfüllt)')
  }
})

test('verhindert die Registrierung mit schwachem Passwort', async ({ page }) => {
  const signUpRequests = catchSignUpRequests(page)
  await openSignUp(page)
  const passwordField = page.getByLabel('Passwort', { exact: true })

  await passwordField.fill('sommerzeit')
  await page.getByRole('button', { name: 'Konto erstellen' }).click()
  await expect(page.getByRole('alert')).toHaveText('Dein Passwort erfüllt noch nicht alle Anforderungen.')
  await expect(passwordField).toBeFocused()
  expect(signUpRequests).toHaveLength(0)
})

test('führt nach der Registrierung ins Postfach und schickt die E-Mail auf Wunsch erneut', async ({ page }) => {
  const signUpRequests = catchSignUpRequests(page)
  const resendRequests: unknown[] = []
  await page.route('**/auth/v1/resend**', async (route) => {
    resendRequests.push(route.request().postDataJSON())
    await route.fulfill({ json: {} })
  })
  await openSignUp(page)

  await page.getByLabel('Passwort', { exact: true }).fill('Sommer2026')
  await page.getByRole('button', { name: 'Konto erstellen' }).click()

  await expect(page.getByRole('heading', { name: 'Schau in dein Postfach' })).toBeVisible()
  await expect(page.getByText('test@example.com')).toBeVisible()
  expect(signUpRequests).toHaveLength(1)

  await page.getByRole('button', { name: 'Erneut senden' }).click()
  await expect(page.getByText('Wir haben die E-Mail noch einmal angefordert.')).toBeVisible()
  expect(resendRequests).toEqual([expect.objectContaining({ type: 'signup', email: 'test@example.com' })])

  await page.getByRole('button', { name: 'Zurück zur Anmeldung' }).click()
  await expect(page.getByLabel('E-Mail')).toHaveValue('test@example.com')
})

test('zeigt beim Anmelden keine Passwort-Anforderungen', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByLabel('Passwort', { exact: true })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Passwort-Anforderungen' })).toHaveCount(0)
})

test('prüft die E-Mail-Adresse, bevor etwas abgeschickt wird', async ({ page }) => {
  const signUpRequests = catchSignUpRequests(page)
  await openSignUp(page)
  const emailField = page.getByLabel('E-Mail')

  await emailField.fill('max@example')
  await page.getByLabel('Passwort', { exact: true }).focus()
  const emailError = page.getByText('Bitte gib eine gültige E-Mail-Adresse ein')
  await expect(emailError).toBeVisible()
  await expect(emailField).toHaveAttribute('aria-invalid', 'true')

  await page.getByLabel('Passwort', { exact: true }).fill('Sommer2026')
  await page.getByRole('button', { name: 'Konto erstellen' }).click()
  await expect(emailField).toBeFocused()
  expect(signUpRequests).toHaveLength(0)

  await emailField.fill('max@example.com')
  await expect(emailError).toBeHidden()
})

test('Augen-Symbol zeigt das eingetippte Passwort an und verbirgt es wieder', async ({ page }) => {
  await openSignUp(page)
  const passwordField = page.getByLabel('Passwort', { exact: true })
  await passwordField.fill('Sommer2026')
  await expect(passwordField).toHaveAttribute('type', 'password')

  await page.getByRole('button', { name: 'Passwort anzeigen' }).click()
  await expect(passwordField).toHaveAttribute('type', 'text')
  await expect(passwordField).toHaveValue('Sommer2026')

  await page.getByRole('button', { name: 'Passwort verbergen' }).click()
  await expect(passwordField).toHaveAttribute('type', 'password')
})
