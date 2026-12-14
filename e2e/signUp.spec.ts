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
  await page.getByLabel('Passwort wiederholen').fill('Sommer2026')
  for (const label of ['Mindestens 8 Zeichen', 'Ein Großbuchstabe (A–Z)', 'Eine Zahl (0–9)', 'Beide Passwörter stimmen überein']) {
    await expect(requirement(page, label)).toContainText('(erfüllt)')
  }
})

test('verhindert die Registrierung mit schwachem oder nicht bestätigtem Passwort', async ({ page }) => {
  const signUpRequests = catchSignUpRequests(page)
  await openSignUp(page)

  await page.getByLabel('Passwort', { exact: true }).fill('sommerzeit')
  await page.getByLabel('Passwort wiederholen').fill('sommerzeit')
  await page.getByRole('button', { name: 'Konto erstellen' }).click()
  await expect(page.getByRole('status')).toHaveText('Dein Passwort erfüllt noch nicht alle Anforderungen.')

  await page.getByLabel('Passwort', { exact: true }).fill('Sommer2026')
  await page.getByLabel('Passwort wiederholen').fill('Sommer2025')
  await page.getByRole('button', { name: 'Konto erstellen' }).click()
  await expect(page.getByRole('status')).toHaveText('Die Passwörter stimmen nicht überein.')

  expect(signUpRequests).toHaveLength(0)
})

test('registriert mit sicherem, bestätigtem Passwort', async ({ page }) => {
  const signUpRequests = catchSignUpRequests(page)
  await openSignUp(page)

  await page.getByLabel('Passwort', { exact: true }).fill('Sommer2026')
  await page.getByLabel('Passwort wiederholen').fill('Sommer2026')
  await page.getByRole('button', { name: 'Konto erstellen' }).click()

  await expect(page.getByRole('status')).toContainText('Bestätige deine E-Mail')
  expect(signUpRequests).toHaveLength(1)
})

test('fragt beim Anmelden nur ein Passwort ab', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByLabel('Passwort', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Passwort wiederholen')).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'Passwort-Anforderungen' })).toHaveCount(0)
})
